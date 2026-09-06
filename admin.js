/* ============================================================
   VISOR NAYARITA · Panel de administración
   El usuario y la contraseña viven en Netlify (variables de
   entorno), NUNCA en este archivo ni en el navegador. El login
   y toda escritura (crear/editar/eliminar) pasan por funciones
   seguras en /netlify/functions/, protegidas con esas variables.
   La LECTURA de noticias sigue yendo directo a Supabase (o a
   LocalStorage en modo demo, sin Supabase configurado).
   ============================================================ */
(function(){
"use strict";
const $ = id => document.getElementById(id);
const supabaseOn = !!(CONFIG.supabase.url && CONFIG.supabase.anonKey);

/* ---------- Sesión ---------- */
function getToken(){ return sessionStorage.getItem("vn_admin_token") || ""; }
function setToken(t){ sessionStorage.setItem("vn_admin_token", t); }
function loggedIn(){ return !!getToken(); }
function logout(){ sessionStorage.removeItem("vn_admin_token"); showLogin(); }

/* ---------- Datos (solo demostración sin Supabase) ---------- */
const defaults = [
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

async function supabaseFetch(path, opts){
  opts = opts || {};
  const res = await fetch(CONFIG.supabase.url + path, {
    method: opts.method || "GET",
    headers: {
      "apikey": CONFIG.supabase.anonKey,
      "Authorization": "Bearer " + CONFIG.supabase.anonKey,
      "Content-Type": "application/json",
      ...(opts.headers||{})
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  if(!res.ok) throw new Error("Base de datos (" + res.status + ")");
  return res.status === 204 ? null : res.json();
}

// Llama a las funciones protegidas de Netlify (crear/editar/eliminar)
async function funcionSegura(path, opts){
  opts = opts || {};
  const res = await fetch(path, {
    method: opts.method || "GET",
    headers: {
      "Authorization": "Bearer " + getToken(),
      "Content-Type": "application/json"
    },
    body: opts.body ? JSON.stringify(opts.body) : undefined
  });
  const datos = await res.json().catch(()=>({}));
  if(res.status === 401){ logout(); throw new Error("Tu sesión expiró. Vuelve a entrar."); }
  if(!res.ok) throw new Error(datos.error || ("Error " + res.status));
  return datos;
}

async function getNews(){
  if(supabaseOn) return supabaseFetch("/rest/v1/noticias?select=*&order=publicado_en.desc.nullslast,fecha.desc");
  return JSON.parse(localStorage.getItem("vn_news") || "null") || defaults;
}
async function saveNewsLocal(lista){
  localStorage.setItem("vn_news", JSON.stringify(lista));
}

/* ---------- Utilidades ---------- */
function esc(s){
  return String(s==null?"":s).replace(/[&<>"']/g, m => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]));
}

/* ---------- Pantallas ---------- */
function showLogin(){
  $("panelScreen").hidden = true;
  $("loginScreen").hidden = false;
  $("loginHint").textContent = "Introduce el usuario y la contraseña del panel para administrar el portal.";
}
function showPanel(){
  $("loginScreen").hidden = true;
  $("panelScreen").hidden = false;
  $("modeBadge").textContent = supabaseOn
    ? "Modo nube (Supabase): las noticias se comparten entre todos los dispositivos y se sincronizan con Facebook."
    : "Modo demo (este navegador): activa Supabase en config.js para publicar de verdad y sincronizar con Facebook.";
  renderStats();
  renderList();
}

/* ---------- Login ---------- */
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  const usuario = $("loginUser").value.trim();
  const password = $("loginPass").value;
  $("loginError").hidden = true;
  $("loginBtn").disabled = true;
  try{
    const res = await fetch("/.netlify/functions/login", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify({usuario, password})
    });
    const datos = await res.json().catch(()=>({}));
    if(!res.ok){
      $("loginError").textContent = datos.error || "Usuario o contraseña incorrectos.";
      $("loginError").hidden = false;
      return;
    }
    setToken(datos.token);
    showPanel();
  }catch(err){
    $("loginError").textContent = "No se pudo conectar con el panel: " + err.message;
    $("loginError").hidden = false;
  }finally{
    $("loginBtn").disabled = false;
  }
});
$("logoutBtn").addEventListener("click", logout);

/* ---------- Sincronizar con Facebook ---------- */
const syncBtn = $("syncBtn");
if(syncBtn){
  syncBtn.addEventListener("click", async () => {
    syncBtn.disabled = true;
    const original = syncBtn.textContent;
    syncBtn.textContent = "Sincronizando…";
    try{
      const res = await fetch("/.netlify/functions/sync-facebook");
      const datos = await res.json().catch(()=>({}));
      if(!res.ok) throw new Error(datos.error || ("Error " + res.status));
      alert(datos.importadas > 0
        ? "Se importaron " + datos.importadas + " publicación(es) nueva(s) de Facebook."
        : "No hay publicaciones nuevas en Facebook por ahora.");
      renderList(); renderStats();
    }catch(err){
      alert("No se pudo sincronizar con Facebook: " + err.message);
    }finally{
      syncBtn.disabled = false;
      syncBtn.textContent = original;
    }
  });
}

/* ---------- Categorías ---------- */
function llenarCategorias(){
  $("section").innerHTML = CONFIG.categorias.map(c => `<option>${esc(c)}</option>`).join("");
}

/* ---------- Formulario ---------- */
$("newBtn").addEventListener("click", () => {
  $("newsForm").hidden = false;
  $("formTitle").textContent = "Nueva noticia";
  $("newsForm").reset();
  $("editId").value = "";
  $("date").value = new Date().toISOString().slice(0,10);
  $("newsForm").scrollIntoView({behavior:"smooth"});
});
$("cancelBtn").addEventListener("click", () => { $("newsForm").hidden = true; });

// Subir foto desde el dispositivo → se convierte a base64
$("fileInput").addEventListener("change", e => {
  const file = e.target.files[0];
  if(!file) return;
  if(file.size > 1.5 * 1024 * 1024){
    alert("La foto es muy grande (máx. ~1.5 MB). Usa una URL de imagen o comprime la foto.");
    e.target.value = ""; return;
  }
  const r = new FileReader();
  r.onload = () => { $("image").value = r.result; $("fileHint").textContent = "¡Foto lista para guardar!"; };
  r.readAsDataURL(file);
});

$("newsForm").addEventListener("submit", async e => {
  e.preventDefault();
  const id = $("editId").value || (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString());
  const fecha = $("date").value;
  const item = {
    id,
    titulo: $("title").value.trim(),
    seccion: $("section").value,
    fecha,
    publicado_en: new Date(fecha + "T12:00:00").toISOString(),
    imagen: $("image").value.trim(),
    resumen: $("summary").value.trim(),
    contenido: $("content").value.trim(),
    fuente: "manual"
  };

  try{
    if(supabaseOn){
      await funcionSegura("/.netlify/functions/noticias", {method:"POST", body:item});
    } else {
      const lista = await getNews();
      item.vistas = (lista.find(x=>x.id===id)||{}).vistas || 0;
      const i = lista.findIndex(x=>x.id===id);
      if(i >= 0) lista[i] = item; else lista.unshift(item);
      await saveNewsLocal(lista);
    }
    $("newsForm").hidden = true;
    $("newsForm").reset();
    renderList(); renderStats();
  }catch(err){
    alert("No se pudo guardar: " + err.message);
  }
});

/* ---------- Lista ---------- */
async function renderList(){
  const lista = await getNews().catch(()=>[]);
  $("listCount").textContent = "(" + lista.length + ")";
  $("adminNews").innerHTML = lista.map(n => `
    <div class="admin-item">
      <div>
        <h3>${esc(n.titulo)}</h3>
        <small>${esc(n.seccion)} · ${esc(n.fecha)}${n.fuente === "facebook" ? " · <span class=\"tag-fb\">Facebook</span>" : ""}</small>
        <span class="views">· ${n.vistas||0} vistas</span>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button onclick="window.editar('${esc(n.id)}')">Editar</button>
        <button class="danger" onclick="window.borrar('${esc(n.id)}')">Eliminar</button>
      </div>
    </div>`).join("") || '<p class="muted">Aún no hay noticias. Crea la primera o sincroniza con Facebook.</p>';
}

async function editar(id){
  const lista = await getNews().catch(()=>[]);
  const n = lista.find(x=>String(x.id)===String(id));
  if(!n) return;
  $("editId").value = n.id;
  $("title").value = n.titulo;
  $("section").value = n.seccion;
  $("date").value = n.fecha;
  $("image").value = n.imagen || "";
  $("summary").value = n.resumen || "";
  $("content").value = n.contenido || "";
  $("formTitle").textContent = "Editar noticia";
  $("newsForm").hidden = false;
  $("newsForm").scrollIntoView({behavior:"smooth"});
}

async function borrar(id){
  if(!confirm("¿Seguro que quieres eliminar esta noticia?")) return;
  try{
    if(supabaseOn){
      await funcionSegura("/.netlify/functions/noticias?id=" + encodeURIComponent(id), {method:"DELETE"});
    } else {
      const lista = await getNews();
      await saveNewsLocal(lista.filter(x=>String(x.id)!==String(id)));
    }
    renderList(); renderStats();
  }catch(err){ alert("No se pudo eliminar: " + err.message); }
}
window.editar = editar;
window.borrar = borrar;

/* ---------- Estadísticas ---------- */
async function renderStats(){
  const lista = await getNews().catch(()=>[]);
  const total = lista.length;
  const vistas = lista.reduce((a,n)=>a+(n.vistas||0),0);
  const porCategoria = CONFIG.categorias.map(c => ({
    c, n: lista.filter(x=>x.seccion===c).length
  })).sort((a,b)=>b.n-a.n);
  const top = [...lista].sort((a,b)=>(b.vistas||0)-(a.vistas||0))[0];
  const maxCat = Math.max(1, ...porCategoria.map(x=>x.n));

  $("stats").innerHTML = `
    <div class="stat-card"><b>${total}</b><span>Noticias publicadas</span></div>
    <div class="stat-card"><b>${vistas}</b><span>Vistas registradas</span></div>
    <div class="stat-card"><b>${porCategoria[0] ? porCategoria[0].c : "—"}</b><span>Sección más activa</span></div>
    <div class="stat-card"><b>${top && top.titulo ? top.titulo.slice(0,22) : "—"}</b><span>Más leída · ${top?(top.vistas||0)+" vistas":""}</span></div>
    <div class="stat-card" style="grid-column:1/-1">
      <span>Noticias por sección</span>
      ${porCategoria.map(x => `
        <div style="margin-top:10px">
          <small style="font-weight:700">${esc(x.c)} · ${x.n}</small>
          <div class="bar"><i style="width:${Math.round(x.n/maxCat*100)}%"></i></div>
        </div>`).join("")}
    </div>`;
}

/* ---------- Inicio ---------- */
llenarCategorias();
if(loggedIn()) showPanel(); else showLogin();
})();
