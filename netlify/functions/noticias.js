/* ============================================================
   VISOR NAYARITA · Crear / editar / eliminar noticias
   Solo responde si viene un token válido (emitido por login.js).
   Usa la clave de SERVICIO de Supabase (SUPABASE_SERVICE_KEY),
   que nunca debe ponerse en config.js ni en ningún archivo del
   sitio público: solo vive aquí, como variable de entorno.

   Variables de entorno necesarias:
     TOKEN_SECRET          → la misma que usa login.js
     SUPABASE_URL           → la misma que en config.js
     SUPABASE_SERVICE_KEY   → la "service_role key" de Supabase
                               (Project Settings → API). ¡Nunca
                               la clave "anon"!
   ============================================================ */
const crypto = require("crypto");

function verificarToken(header) {
  if (!header) return false;
  const token = header.replace(/^Bearer\s+/i, "");
  const [payloadB64, firma] = token.split(".");
  if (!payloadB64 || !firma) return false;
  const esperada = crypto.createHmac("sha256", process.env.TOKEN_SECRET).update(payloadB64).digest("hex");
  if (esperada !== firma) return false;
  try {
    const payload = JSON.parse(Buffer.from(payloadB64, "base64").toString("utf8"));
    return payload.exp > Date.now();
  } catch (e) {
    return false;
  }
}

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

exports.handler = async (event) => {
  if (!verificarToken(event.headers.authorization)) {
    return { statusCode: 401, body: JSON.stringify({ error: "Sesión inválida o expirada. Vuelve a iniciar sesión." }) };
  }

  try {
    if (event.httpMethod === "POST") {
      const item = JSON.parse(event.body || "{}");
      if (!item.id) return { statusCode: 400, body: JSON.stringify({ error: "Falta el id de la noticia." }) };

      const existentes = await supabaseFetch("/rest/v1/noticias?id=eq." + encodeURIComponent(item.id) + "&select=id");
      if (existentes.length) {
        await supabaseFetch("/rest/v1/noticias?id=eq." + encodeURIComponent(item.id), { method: "PATCH", body: item });
      } else {
        await supabaseFetch("/rest/v1/noticias", { method: "POST", body: { ...item, vistas: item.vistas || 0 } });
      }
      return { statusCode: 200, body: JSON.stringify({ ok: true }) };
    }

    if (event.httpMethod === "DELETE") {
      const id = (event.queryStringParameters || {}).id;
      if (!id) return { statusCode: 400, body: JSON.stringify({ error: "Falta el id de la noticia." }) };
      await supabaseFetch("/rest/v1/noticias?id=eq." + encodeURIComponent(id), { method: "DELETE" });
      return { statusCode: 200, body: JSON.stringify({ ok: true }) };
    }

    return { statusCode: 405, body: JSON.stringify({ error: "Método no permitido" }) };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
};
