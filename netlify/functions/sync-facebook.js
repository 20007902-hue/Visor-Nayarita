/* ============================================================
   VISOR NAYARITA · Sincronización automática con Facebook
   Trae las publicaciones de tu página de Facebook y crea una
   noticia por cada publicación nueva (no duplica ni sobrescribe
   las que ya existen, así que tus ediciones manuales quedan a
   salvo). Se puede ejecutar:
     - sola, cada hora, gracias a netlify.toml (ver abajo)
     - a mano, con el botón "Sincronizar Facebook" del panel

   Variables de entorno necesarias:
     FB_PAGE_ID              → el ID numérico de tu página de Facebook
     FB_PAGE_TOKEN           → el "Page Access Token" de larga duración
     SUPABASE_URL            → la misma que en config.js
     SUPABASE_SERVICE_KEY    → la "service_role key" de Supabase
   Ver README.txt, sección 5, para obtener estos dos primeros valores.
   ============================================================ */

async function supabaseFetch(path, opts) {
  opts = opts || {};
  const res = await fetch(process.env.SUPABASE_URL + path, {
    method: opts.method || "GET",
    headers: {
      apikey: process.env.SUPABASE_SERVICE_KEY,
      Authorization: "Bearer " + process.env.SUPABASE_SERVICE_KEY,
      "Content-Type": "application/json",
      ...(opts.headers || {})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if (!res.ok) {
    const texto = await res.text();
    throw new Error("Supabase " + res.status + ": " + texto);
  }
  return res.status === 204 ? null : res.json();
}

function tituloDesdeMensaje(mensaje, fecha) {
  if (!mensaje) return "Publicación de Facebook · " + fecha;
  const linea = mensaje.split("\n")[0].trim();
  return linea.length > 90 ? linea.slice(0, 87) + "..." : linea;
}

exports.handler = async () => {
  try {
    const { FB_PAGE_ID, FB_PAGE_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_KEY } = process.env;
    if (!FB_PAGE_ID || !FB_PAGE_TOKEN) {
      return { statusCode: 500, body: JSON.stringify({ error: "Faltan FB_PAGE_ID o FB_PAGE_TOKEN en las variables de entorno de Netlify." }) };
    }
    if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
      return { statusCode: 500, body: JSON.stringify({ error: "Faltan SUPABASE_URL o SUPABASE_SERVICE_KEY en las variables de entorno de Netlify." }) };
    }

    const campos = "id,message,created_time,full_picture,permalink_url,attachments{media_type,url}";
    const url = `https://graph.facebook.com/v19.0/${FB_PAGE_ID}/posts?fields=${campos}&limit=25&access_token=${FB_PAGE_TOKEN}`;
    const res = await fetch(url);
    const datos = await res.json();
    if (datos.error) {
      return { statusCode: 500, body: JSON.stringify({ error: "Facebook: " + datos.error.message }) };
    }
    const posts = datos.data || [];
    if (!posts.length) return { statusCode: 200, body: JSON.stringify({ ok: true, importadas: 0 }) };

    const ids = posts.map(p => "fb_" + p.id);
    const idsParam = ids.map(encodeURIComponent).join(",");
    const existentes = await supabaseFetch("/rest/v1/noticias?select=id&id=in.(" + idsParam + ")");
    const existentesSet = new Set(existentes.map(e => e.id));

    const nuevas = posts.filter(p => !existentesSet.has("fb_" + p.id)).map(p => {
      const fecha = (p.created_time || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
      const attachment = (p.attachments && p.attachments.data && p.attachments.data[0]) || null;
      const esVideo = attachment && attachment.media_type === "video";
      return {
        id: "fb_" + p.id,
        titulo: tituloDesdeMensaje(p.message, fecha),
        seccion: "General",
        fecha,
        publicado_en: p.created_time || new Date().toISOString(),
        imagen: p.full_picture || "",
        resumen: (p.message || "").slice(0, 200),
        contenido: p.message || "",
        vistas: 0,
        fuente: "facebook",
        permalink: p.permalink_url || "",
        tipo_media: esVideo ? "video" : (p.full_picture ? "imagen" : "texto")
      };
    });

    if (nuevas.length) {
      await supabaseFetch("/rest/v1/noticias", { method: "POST", body: nuevas });
    }
    return { statusCode: 200, body: JSON.stringify({ ok: true, importadas: nuevas.length }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
