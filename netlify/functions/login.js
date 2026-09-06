/* ============================================================
   VISOR NAYARITA · Login del panel de administración
   Valida usuario y contraseña contra variables de entorno de
   Netlify (nunca contra un archivo del sitio) y devuelve un
   token firmado que el navegador usará para crear/editar/
   eliminar noticias. El token dura 8 horas.

   Variables de entorno necesarias (Netlify → Site settings →
   Environment variables):
     ADMIN_USER      → tu usuario para entrar al panel
     ADMIN_PASSWORD  → tu contraseña para entrar al panel
     TOKEN_SECRET    → una frase larga y aleatoria, solo para firmar
                        el token (invéntala una vez, no la compartas)
   ============================================================ */
const crypto = require("crypto");

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: JSON.stringify({ error: "Método no permitido" }) };
  }

  const { ADMIN_USER, ADMIN_PASSWORD, TOKEN_SECRET } = process.env;
  if (!ADMIN_USER || !ADMIN_PASSWORD || !TOKEN_SECRET) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: "El panel no está configurado todavía: faltan variables de entorno en Netlify (ADMIN_USER, ADMIN_PASSWORD, TOKEN_SECRET)." })
    };
  }

  let usuario, password;
  try {
    ({ usuario, password } = JSON.parse(event.body || "{}"));
  } catch (e) {
    return { statusCode: 400, body: JSON.stringify({ error: "Solicitud inválida." }) };
  }

  if (usuario !== ADMIN_USER || password !== ADMIN_PASSWORD) {
    return { statusCode: 401, body: JSON.stringify({ error: "Usuario o contraseña incorrectos." }) };
  }

  const payload = JSON.stringify({ u: usuario, exp: Date.now() + 8 * 60 * 60 * 1000 });
  const payloadB64 = Buffer.from(payload).toString("base64");
  const firma = crypto.createHmac("sha256", TOKEN_SECRET).update(payloadB64).digest("hex");
  const token = payloadB64 + "." + firma;

  return { statusCode: 200, body: JSON.stringify({ token }) };
};
