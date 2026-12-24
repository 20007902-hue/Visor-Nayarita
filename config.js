// ============================================================
//  VISOR NAYARITA · Configuración central
//  Edita aquí todos los datos de tu medio.
// ============================================================
const CONFIG = {
  sitio: {
    nombre: "Visor Nayarita",
    eslogan: "Información que se ve, verdad que se comparte.",
    descripcion: "Medio de comunicación, plural, objetivo e imparcial del acontecer de Nayarit y del país.",
    // Deja vacío y se usará automáticamente la dirección donde esté publicado el sitio.
    url: ""
  },
  contacto: {
    email: "frago2009@hotmail.com",
    telefono: "311 136 4802",
    web: "www.visornayarita.com",
    // Cambia por la dirección REAL de tu Fanpage.
    facebook: "https://www.facebook.com/share/1bgKV1x8bL/"
  },
  categorias: ["General", "Seguridad", "Política", "Municipios", "Investigación", "Social", "Deportes"],
  // El usuario y la contraseña del panel YA NO se guardan aquí ni en el navegador:
  // viven como variables de entorno seguras en Netlify (ADMIN_USER / ADMIN_PASSWORD).
  // Así nadie puede verlas revisando el código del sitio. Ver README.txt, sección 3.
  supabase: {
    // Deja ambos en "" para MODO DEMO (las noticias se guardan solo en este navegador,
    // útil para probar el diseño). Para el sitio real, siempre debe estar configurado:
    // crea un proyecto en supabase.com y pega aquí la URL del proyecto y la
    // "anon public key" (esta sí es pública y solo permite LEER noticias). Ver README.txt
    url: "https://pfgguditpyznccmbjvob.supabase.co",
    anonKey: "sb_publishable_ilTKbDHMPER99UVgzmnglA_kBIAoXqv"
  }
};
