# VISOR NAYARITA — Portal completo (v3)

Novedades de esta versión respecto a la anterior:
- El sitio público ya NO muestra el feed incrustado de Facebook: solo un botón
  para abrir tu página. Se ve como un sitio de noticias normal.
- Las publicaciones de tu página de Facebook se importan SOLAS como noticias,
  una vez por hora (y también puedes forzarlo con un botón en el panel).
- Eres el ÚNICO administrador: el usuario y la contraseña ya no se guardan en
  el navegador ni en ningún archivo del sitio, sino en Netlify, de forma segura.
- Se corrigió un hueco de seguridad de la versión anterior: antes, cualquier
  persona que revisara el código del sitio podía copiar la clave de Supabase
  y crear/editar/borrar noticias sin pasar por tu panel. Ahora esa clave
  pública solo puede LEER; crear, editar y borrar solo se puede a través de
  tu panel, con tu usuario y contraseña.

Por estos cambios, esta versión ya no se publica arrastrando la carpeta a
Netlify: se publica conectando una cuenta de GitHub (gratis) con Netlify.
Solo lo haces una vez; después, para actualizar el sitio, subes los archivos
nuevos a GitHub y Netlify lo publica solo.

---

## 1) SUBIR LA CARPETA A GITHUB (una sola vez)

1. Crea una cuenta gratis en **github.com** si no tienes una.
2. Botón verde **"New"** para crear un repositorio. Nómbralo `visor-nayarita`,
   márcalo como privado o público (como prefieras) y crea el repositorio.
3. Dentro del repositorio, botón **"Add file" → "Upload files"**.
4. Arrastra TODOS los archivos y carpetas de este paquete (incluida la
   carpeta `netlify` completa, con `functions` adentro) y confirma "Commit".

## 2) CONECTAR EL REPOSITORIO CON NETLIFY

1. Entra a **netlify.com** y crea cuenta (puedes usar tu cuenta de GitHub).
2. **"Add new site" → "Import an existing project" → "Deploy with GitHub"**.
3. Elige el repositorio `visor-nayarita`. Deja la configuración por defecto
   (Netlify detecta `netlify.toml` solo) y dale **"Deploy"**.
4. En unos minutos tendrás tu sitio en una dirección tipo `tunombre.netlify.app`.
   Para tu dominio propio: **Domain settings → Add custom domain**.

## 3) VARIABLES DE ENTORNO EN NETLIFY (aquí vive tu contraseña del panel)

En tu sitio dentro de Netlify: **Site configuration → Environment variables
→ Add a variable**. Agrega estas seis:

| Variable | Qué poner |
|---|---|
| ADMIN_USER | El usuario con el que entrarás al panel (ej. `franco`) |
| ADMIN_PASSWORD | Tu contraseña del panel (elige una segura) |
| TOKEN_SECRET | Una frase larga inventada por ti, ej. 40 caracteres al azar |
| SUPABASE_URL | La URL de tu proyecto Supabase (paso 4) |
| SUPABASE_SERVICE_KEY | La "service_role key" de Supabase (paso 4, ¡NUNCA la "anon"!) |
| FB_PAGE_ID / FB_PAGE_TOKEN | Ver paso 5 |

Después de agregar variables, ve a **Deploys → Trigger deploy → Deploy site**
para que el sitio las tome en cuenta.

## 4) SUPABASE (donde viven las noticias)

1. Entra a **supabase.com** → "Start your project" (gratis) → crea un
   proyecto, ponle `visornayarita`.
2. **SQL Editor → New query**, pega esto y ejecuta:

```sql
create table public.noticias (
  id text primary key,
  titulo text not null,
  seccion text not null,
  fecha date not null,
  publicado_en timestamptz default now(),
  imagen text,
  resumen text,
  contenido text,
  vistas bigint default 0,
  fuente text default 'manual',
  permalink text,
  tipo_media text,
  creado_en timestamptz default now()
);

alter table public.noticias enable row level security;
create policy "lectura_publica" on public.noticias for select using (true);
```

   Nota: a propósito NO se crean políticas de escritura para el público.
   Crear, editar, borrar y sincronizar con Facebook solo lo pueden hacer las
   funciones de Netlify, que usan una clave especial que se salta esta
   protección (la "service_role key"). Así el sitio queda de solo lectura
   para cualquier visitante.

3. En **Project Settings → API**, copia:
   - **Project URL** → pégala en `config.js` (`CONFIG.supabase.url`) y
     también como variable `SUPABASE_URL` en Netlify.
   - **anon public key** → pégala en `config.js` (`CONFIG.supabase.anonKey`).
     Esta sí es pública, pero ahora solo sirve para leer.
   - **service_role key** → pégala SOLO en Netlify, como `SUPABASE_SERVICE_KEY`.
     Nunca la pongas en `config.js` ni la subas a GitHub en ningún archivo
     del sitio: quien la tenga puede saltarse todas las protecciones.
4. Sube a GitHub el `config.js` ya editado con la URL y la anon key.

## 5) CONECTAR TU PÁGINA DE FACEBOOK (para la sincronización automática)

Esto se hace una sola vez. Como la página es tuya, no necesitas pedirle
permiso a Meta ni pasar por una revisión: basta con crear una app de
desarrollador para ti mismo.

1. Entra a **developers.facebook.com** → "My Apps" → "Create App" → elige
   el tipo "Business" → dale un nombre, ej. "Visor Nayarita Sync".
2. Dentro de la app, ve a **Herramientas → Graph API Explorer**.
3. Arriba a la derecha, en "Facebook App", asegúrate que esté seleccionada
   tu app nueva. En "User or Page", elige tu página (Visor Nayarita).
4. En permisos, agrega `pages_read_engagement` y `pages_show_list`, y genera
   el token de acceso.
5. Ese token dura poco; para uno de larga duración: pega tu token en el
   **Access Token Debugger** (developers.facebook.com/tools/debug/accesstoken)
   y usa el botón "Extend Access Token". Copia el token extendido.
6. Ese token extendido es tu **FB_PAGE_TOKEN**. Tu **FB_PAGE_ID** es el
   número de tu página (aparece en "Configuración de la página → Acerca de",
   o pidiéndolo en Graph API Explorer con `/me?fields=id` estando tu página
   seleccionada).
7. Pega ambos como variables de entorno en Netlify (paso 3) y vuelve a
   desplegar el sitio.

**Cómo funciona después de esto:** cada hora, el sitio revisa tu página de
Facebook y crea una noticia por cada publicación nueva que encuentra (texto,
imagen o video). No duplica publicaciones ya importadas, y no modifica una
noticia que ya hayas editado a mano en el panel, aunque cambies el post
original en Facebook. Las noticias importadas caen en la sección "General";
puedes reclasificarlas a la sección correcta desde el panel cuando quieras.
También puedes forzar la sincronización en cualquier momento con el botón
"↻ Sincronizar Facebook" dentro del panel.

Limitación a tener en cuenta: el token de Facebook puede expirar cada
tantos meses (Meta a veces lo invalida por cambios de contraseña o
seguridad de tu cuenta). Si un día la sincronización deja de traer
publicaciones nuevas, repite los pasos 2 a 5 para generar un token nuevo.

## 6) USAR EL PANEL

1. Ve a `tusitio.netlify.app/admin.html`.
2. Entra con el usuario y la contraseña que pusiste en `ADMIN_USER` /
   `ADMIN_PASSWORD` (paso 3).
3. Desde ahí puedes: sincronizar con Facebook a mano, crear noticias propias,
   editar (incluida la sección), eliminar, y ver estadísticas.

## 7) SIGUIENTE ETAPA (opcional, cuando quieras crecer)

- Guardar las fotos en Supabase Storage en vez de como base64, para admitir
  imágenes más grandes.
- Boletín por correo, comentarios, publicación programada.
- Si algún día sumas más editores, cambiar el login actual (usuario único)
  por Supabase Auth con una cuenta por persona.

---

Hecho con ❤️ para el periodismo independiente de Nayarit.
