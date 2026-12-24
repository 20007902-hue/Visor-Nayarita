/* ============================================================
   VISOR NAYARITA · Lógica del sitio público
   Funciona en dos modos:
   - MODO DEMO:      CONFIG.supabase.url vacío → LocalStorage
   - MODO SUPABASE:  URL y clave puestas → noticias en la nube
   ============================================================ */
(function(){
"use strict";

const demoNews = [
  {id:"1",titulo:"Visor Nayarita inicia una nueva etapa digital",seccion:"Institucional",
   fecha:"2026-09-06",imagen:"",vistas:0,
   resumen:"Noticias, investigación y análisis con una identidad renovada y un portal preparado para crecer.",
   contenido:"Visor Nayarita arranca una nueva etapa con un portal renovado, pensado para acercar la información a la ciudadanía nayarita.\n\nEste espacio nace con una vocación clara: informar con datos, contexto y una mirada periodística independiente.\n\nEn los próximos días estaremos sumando cobertura en todos los municipios, más herramientas digitales y una redacción comprometida con la verdad."},
  {id:"2",titulo:"La información local, más cerca de la ciudadanía",seccion:"Municipios",
   fecha:"2026-09-05",imagen:"",vistas:0,
   resumen:"Un espacio para conocer lo que ocurre en cada región de Nayarit.",
   contenido:"La cobertura municipal es una de las prioridades del proyecto. Cada región de Nayarit tiene historias que merecen contarse.\n\nDesde la costa hasta la sierra, el equipo de Visor Nayarita estará atento a lo que ocurre en cada localidad para llevar información verificada y oportuna."},
  {id:"3",titulo:"Investigación y análisis para entender la noticia",seccion:"Investigación",
   fecha:"2026-09-04",imagen:"",vistas:0,
   resumen:"Más contexto, más datos y una mirada periodística a los temas que importan.",
   contenido:"Una noticia no se entiende del todo sin contexto. Por eso, además de la información diaria, Visor Nayarita publica trabajos de investigación y análisis.\n\nDatos, documentos y fuentes contrastadas para explicar los temas que importan a Nayarit."}
];

/* ---------- Almacenamiento ---------- */
const supabaseOn = !!(CONFIG.supabase.url && CONFIG.supabase.anonKey);

async function supabaseFetch(path, opts){
  opts = opts || {};
  const res = await fetch(CONFIG.supabase.url + path, {
    method: opts.method || "GET",
    headers: {
      "apikey": CONFIG.supabase.anonKey,
      ...(CONFIG.supabase.anonKey.startsWith("sb_")?{}:{"Authorization":"Bearer "+CONFIG.supabase.anonKey}),),
      "Content-Type": "application/json",
      ...(opts.headers||{})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if(!res.ok) throw new Error("Error de base de datos (" + res.status + ")");
  return res.status === 204 ? null : res.json();
}

async function getNews(){
  if(supabaseOn){
    try{ const rows = await supabaseFetch("/rest/v1/noticias?select=id,fb_post_id,titulo,mensaje,imagen,enlace,seccion,publicado,created_at&publicado=eq.true&titulo=not.is.null&order=created_at.desc"); const news=(rows||[]).filter(r=>r.titulo&&String(r.titulo).trim()).map(r=>({id:String(r.id),titulo:r.titulo,seccion:r.seccion||"General",fecha:(r.created_at||"").slice(0,10),imagen:r.imagen||"",vistas:0,resumen:r.mensaje||"",contenido:r.mensaje||"",permalink:r.enlace||"",fuente:r.fb_post_id?"facebook":""})); if(news.length) return news; }catch(e){}
  }
  return JSON.parse(localStorage.getItem("vn_news") || "null") || demoNews;
}

async function getNewsById(id){
  const all = await getNews();
  return all.find(n => String(n.id) === String(id)) || null;
}

async function registrarVisita(id){
  try{
    if(false){
      const lista = await supabaseFetch("/rest/v1/noticias?select=vistas&id=eq." + encodeURIComponent(id));
      if(lista && lista[0]){
        const v = (lista[0].vistas||0) + 1;
        await supabaseFetch("/rest/v1/noticias?id=eq." + encodeURIComponent(id), {method:"PATCH", body:{vistas:v}});
      }
    } else {
      const vistas = JSON.parse(localStorage.getItem("vn_views") || "{}");
      vistas[id] = (vistas[id]||0) + 1;
      localStorage.setItem("vn_views", JSON.stringify(vistas));
    }
  }catch(e){ /* silencioso: no bloquear la lectura */ }
}

/* ---------- Utilidades ---------- */
function esc(s){
  return String(s==null?"":s).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}
function fmtFecha(f){
  if(!f) return "";
  const d = new Date(f + "T12:00:00");
  return d.toLocaleDateString("es-MX",{day:"2-digit",month:"long",year:"numeric"});
}
function params(){
  return new URLSearchParams(location.search);
}

/* ---------- Render del índice ---------- */
async function renderHome(){
  try{
    const news = await getNews();
    document.querySelector("#newsCount").textContent = news.length + " publicaciones";

    document.querySelector("#newsGrid").innerHTML = news.slice(0,9).map(n => `
      <a class="news-card" href="noticia.html?id=${encodeURIComponent(n.id)}">
        <div class="news-img" ${n.imagen ? `style="background-image:url('${esc(n.imagen)}')"` : ""}>${n.imagen ? "" : "VISOR NAYARITA"}</div>
        <div class="news-body">
          <span class="tag">${esc(n.seccion)}</span>
          <h3>${esc(n.titulo)}</h3>
          <p>${esc(n.resumen)}</p>
          <span class="date">${fmtFecha(n.fecha)}</span>
        </div>
      </a>`).join("") || '<p class="muted">Aún no hay publicaciones.</p>';

    const secciones = CONFIG.categorias;
    document.querySelector("#sectionGrid").innerHTML = secciones.map(s => `
      <a href="#ultima-hora"><b>${esc(s)}</b><span>Información de la sección ${esc(s)}</span></a>`).join("");
  }catch(e){
    document.querySelector("#newsGrid").innerHTML = '<p class="error-msg">No se pudo cargar la información: ' + esc(e.message) + '</p>';
  }

  // Datos de configuración
  const fb = document.querySelector("#facebookBtn");
  if(fb) fb.href = CONFIG.contacto.facebook;
  const cd = document.querySelector("#contactoDatos");
  if(cd) cd.innerHTML = `<p>${esc(CONFIG.contacto.email)}</p><p>${esc(CONFIG.contacto.telefono)}</p><p>${esc(CONFIG.contacto.web)}</p>`;
}

/* ---------- Render de una noticia ---------- */
async function renderArticle(){
  const id = params().get("id");
  const loading = document.querySelector("#articleLoading");
  const article = document.querySelector("#article");
  if(!id){ loading.textContent = "Falta el identificador de la noticia."; return; }

  try{
    const n = await getNewsById(id);
    if(!n){ loading.textContent = "Noticia no encontrada."; return; }
    loading.hidden = true;
    article.hidden = false;

    document.title = n.titulo + " | Visor Nayarita";
    document.querySelector("#aSection").textContent = n.seccion;
    document.querySelector("#aTitle").textContent = n.titulo;
    document.querySelector("#aDate").textContent = fmtFecha(n.fecha);
    document.querySelector("#aViews").textContent = (n.vistas||0) + " vistas";

    const img = document.querySelector("#aImage");
    if(n.tipo_media === "video" && n.permalink){
      img.innerHTML = `<iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(n.permalink)}&show_text=false" style="width:100%;aspect-ratio:16/9;border:0;overflow:hidden" allowfullscreen loading="lazy"></iframe>`;
    } else if(n.imagen){
      img.style.backgroundImage = "url('" + esc(n.imagen) + "')";
    } else {
      img.textContent = "VISOR NAYARITA";
    }

    const paras = String(n.contenido || n.resumen || "").split(/\n\s*\n/).filter(p=>p.trim());
    document.querySelector("#aBody").innerHTML = paras.map((p,i) =>
      `<p${i===0 && paras.length>1 ? ' class="lead-paragraph"' : ""}>${esc(p)}</p>`).join("")
      + (n.fuente === "facebook" && n.permalink ? `<p class="muted"><a href="${esc(n.permalink)}" target="_blank" rel="noopener">Ver publicación original en Facebook →</a></p>` : "");

    // Compartir
    const shareBtn = document.querySelector("#shareBtn");
    shareBtn.onclick = async () => {
      const url = location.href;
      if(navigator.share){
        try{ await navigator.share({title:n.titulo, text:n.resumen, url}); }catch(e){}
      } else {
        try{ await navigator.clipboard.writeText(url); shareBtn.textContent = "¡Enlace copiado!"; }
        catch(e){ window.prompt("Copia el enlace:", url); }
      }
    };

    // Vistas y relacionadas
    registrarVisita(n.id);
    const all = await getNews();
    const rel = all.filter(x => x.seccion === n.seccion && String(x.id) !== String(n.id)).slice(0,3);
    document.querySelector("#relatedGrid").innerHTML = rel.map(x => `
      <a class="news-card" href="noticia.html?id=${encodeURIComponent(x.id)}">
        <div class="news-img" ${x.imagen ? `style="background-image:url('${esc(x.imagen)}')"` : ""}>${x.imagen ? "" : "VISOR NAYARITA"}</div>
        <div class="news-body">
          <span class="tag">${esc(x.seccion)}</span>
          <h3>${esc(x.titulo)}</h3>
          <span class="date">${fmtFecha(x.fecha)}</span>
        </div>
      </a>`).join("") || '<p class="muted">No hay noticias relacionadas todavía.</p>';
  }catch(e){
    loading.textContent = "No se pudo cargar la noticia: " + e.message;
  }
}

/* ---------- Inicio ---------- */
document.querySelector("#year").textContent = new Date().getFullYear();
const cuerpo = document.body;
if(cuerpo.id === "home") renderHome();
if(cuerpo.id === "article") renderArticle();
})();
