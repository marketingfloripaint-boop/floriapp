/* =====================================================================
   FLORIAPP · DATOS POR DEFECTO
   ---------------------------------------------------------------------
   Este archivo es el "contenido" de la app. Puedes editarlo a mano o
   desde el Panel de administración dentro de la app (⚙️ > Exportar)
   y pegar aquí el JSON exportado.
   Todos los datos de ejemplo (direcciones, teléfonos, precios) son
   PROVISIONALES: reemplázalos por los reales de Floripaint.
   ===================================================================== */
window.FLORI_DEFAULT = {
  version: 3,   // súbelo cuando cambies este archivo para que los teléfonos tomen los cambios

  empresa: {
    nombre: "Floripaint",
    usuario: "floripaint",            // perfil principal y único (reservado)
    eslogan: "¡Todo bajo un mismo nombre!",
    descripcion: "Fabricantes y distribuidores de pinturas para el hogar, la construcción y la industria.",
    whatsapp: "584140000000",          // WhatsApp Business clientes (formato internacional, sin +)
    whatsappMayoristas: "584240000000",// WhatsApp exclusivo mayoristas
    emailMayoristas: "mayoristas@floripaint.com",
    instagram: "floripaint",
    web: "https://floripaint.com",
    colorPrimario: "#00B89E",
    colorSecundario: "#E7004C",
    pinAdmin: "1234",                  // ¡cámbialo en el panel!
    metaPixelId: "",                   // ID del píxel de Meta (ej. 123456789012345)
    googleMapsApiKey: "",              // opcional, para traer reseñas reales de Google
    inventarioApiUrl: "",              // futuro: endpoint con stock real por sucursal
    supabaseUrl: "https://vbphateggzcwswuegntj.supabase.co",                // servidor: Project URL de Supabase (ver README)
    supabaseAnonKey: "sb_publishable_NVMLYrsX2eHKI6bfZ2RDkg_cJTTjsOg",              // servidor: anon public key de Supabase
    loginOutlook: false                                                       // true = mostrar "Continuar con Outlook" (requiere el proveedor Azure activo en Supabase)
  },

  sedes: [
    {
      id: "principal",
      nombre: "Floripaint Sede Principal",
      direccion: "Av. Principal, Local 1 (dirección provisional)",
      ciudad: "Caracas",
      lat: 10.4806, lng: -66.9036,
      telefono: "+58 212 000 0000",
      whatsapp: "584140000000",
      descripcion: "Tienda principal con centro de mezcla de colores y asesoría técnica.",
      horario: [
        { dia: "Lunes a Viernes", horas: "8:00 a. m. – 6:00 p. m." },
        { dia: "Sábado", horas: "8:00 a. m. – 2:00 p. m." },
        { dia: "Domingo", horas: "Cerrado" }
      ],
      fotos: [],
      googleBusinessUrl: "",            // enlace de tu perfil de Google Business
      googlePlaceId: "",
      rating: 4.8,
      resenas: [
        { autor: "María G.", estrellas: 5, texto: "Excelente atención y me ayudaron a escoger el color perfecto." },
        { autor: "José R.", estrellas: 5, texto: "Buen precio en cuñetes y la pintura rinde muchísimo." }
      ]
    },
    {
      id: "valencia",
      nombre: "Floripaint Valencia",
      direccion: "Av. Bolívar Norte (dirección provisional)",
      ciudad: "Valencia",
      lat: 10.1620, lng: -68.0077,
      telefono: "+58 241 000 0000",
      whatsapp: "584140000001",
      descripcion: "Sucursal con despacho a contratistas y ferreterías.",
      horario: [
        { dia: "Lunes a Viernes", horas: "8:00 a. m. – 5:30 p. m." },
        { dia: "Sábado", horas: "8:30 a. m. – 1:00 p. m." },
        { dia: "Domingo", horas: "Cerrado" }
      ],
      fotos: [],
      googleBusinessUrl: "",
      googlePlaceId: "",
      rating: 4.7,
      resenas: [
        { autor: "Ferretería El Tornillo", estrellas: 5, texto: "Despacho rápido para nuestros pedidos al mayor." }
      ]
    },
    {
      id: "maracaibo",
      nombre: "Floripaint Maracaibo",
      direccion: "Av. 5 de Julio (dirección provisional)",
      ciudad: "Maracaibo",
      lat: 10.6544, lng: -71.6338,
      telefono: "+58 261 000 0000",
      whatsapp: "584140000002",
      descripcion: "Pinturas para exteriores resistentes al sol y la humedad.",
      horario: [
        { dia: "Lunes a Sábado", horas: "8:00 a. m. – 5:00 p. m." },
        { dia: "Domingo", horas: "Cerrado" }
      ],
      fotos: [],
      googleBusinessUrl: "",
      googlePlaceId: "",
      rating: 4.6,
      resenas: []
    }
  ],

  /* rendimiento = m² por galón por mano.  1 cuñete = 5 galones (editable) */
  galonesPorCunete: 5,
  productos: [
    {
      id: "caucho-premium",
      nombre: "Caucho Premium Interior/Exterior",
      categoria: "Caucho",
      descripcion: "Pintura de caucho lavable, alto poder cubriente y acabado mate.",
      rendimiento: 40,
      manosRecomendadas: 2,
      precioGalon: 28, precioCunete: 125,
      precioMayorGalon: 23, precioMayorCunete: 105,
      ficha: {
        acabado: "Mate", uso: "Interior y exterior", base: "Agua (acrílica)",
        secadoTacto: "30 minutos", secadoRepinte: "2 horas",
        dilucion: "10–15 % con agua", aplicacion: "Brocha, rodillo o pistola",
        superficies: "Frisos, bloques, drywall, concreto",
        lavabilidad: "Alta", pdf: ""
      },
      stock: { principal: "disponible", valencia: "disponible", maracaibo: "pocas" }
    },
    {
      id: "caucho-economico",
      nombre: "Caucho Económico Tipo B",
      categoria: "Caucho",
      descripcion: "Ideal para obras y grandes superficies interiores.",
      rendimiento: 30,
      manosRecomendadas: 2,
      precioGalon: 16, precioCunete: 70,
      precioMayorGalon: 13, precioMayorCunete: 58,
      ficha: {
        acabado: "Mate", uso: "Interior", base: "Agua",
        secadoTacto: "40 minutos", secadoRepinte: "3 horas",
        dilucion: "15–20 % con agua", aplicacion: "Brocha o rodillo",
        superficies: "Frisos y paredes interiores", lavabilidad: "Media", pdf: ""
      },
      stock: { principal: "disponible", valencia: "agotado", maracaibo: "disponible" }
    },
    {
      id: "caucho-tipo-c",
      nombre: "Caucho Tipo C",
      categoria: "Caucho",
      descripcion: "Pintura básica para mantenimiento y grandes superficies interiores.",
      rendimiento: 25,
      manosRecomendadas: 2,
      precioGalon: 12, precioCunete: 52,
      precioMayorGalon: 10, precioMayorCunete: 44,
      ficha: {
        acabado: "Mate", uso: "Interior", base: "Agua",
        secadoTacto: "45 minutos", secadoRepinte: "3 horas",
        dilucion: "15–20 % con agua", aplicacion: "Brocha o rodillo",
        superficies: "Paredes interiores, techos", lavabilidad: "Baja", pdf: ""
      },
      stock: { principal: "disponible", valencia: "disponible", maracaibo: "agotado" }
    },
    {
      id: "esmalte-sintetico",
      nombre: "Esmalte Sintético Brillante",
      categoria: "Esmalte",
      descripcion: "Para metal y madera. Alto brillo y protección anticorrosiva.",
      rendimiento: 35,
      manosRecomendadas: 2,
      precioGalon: 32, precioCunete: 150,
      precioMayorGalon: 27, precioMayorCunete: 128,
      ficha: {
        acabado: "Brillante", uso: "Interior y exterior", base: "Solvente (alquídica)",
        secadoTacto: "4 horas", secadoRepinte: "12 horas",
        dilucion: "5–10 % con thinner", aplicacion: "Brocha, rodillo o pistola",
        superficies: "Metal, madera, rejas, puertas", lavabilidad: "Muy alta", pdf: ""
      },
      stock: { principal: "disponible", valencia: "pocas", maracaibo: "disponible" }
    },
    {
      id: "impermeabilizante",
      nombre: "Impermeabilizante Techos 5 Años",
      categoria: "Impermeabilizante",
      descripcion: "Membrana elastomérica para techos y platabandas.",
      rendimiento: 12,
      manosRecomendadas: 3,
      precioGalon: 30, precioCunete: 140,
      precioMayorGalon: 25, precioMayorCunete: 118,
      ficha: {
        acabado: "Satinado elástico", uso: "Exterior (techos)", base: "Agua (elastomérica)",
        secadoTacto: "1 hora", secadoRepinte: "4 horas",
        dilucion: "Primera mano 20 % con agua, siguientes sin diluir",
        aplicacion: "Brocha o rodillo", superficies: "Platabandas, techos de concreto, mantos",
        lavabilidad: "—", pdf: ""
      },
      stock: { principal: "disponible", valencia: "disponible", maracaibo: "disponible" }
    },
    {
      id: "fondo-sellador",
      nombre: "Fondo Sellador Acrílico",
      categoria: "Fondo",
      descripcion: "Prepara y sella la superficie antes de pintar. Ahorra pintura de acabado.",
      rendimiento: 45,
      manosRecomendadas: 1,
      precioGalon: 18, precioCunete: 80,
      precioMayorGalon: 15, precioMayorCunete: 67,
      ficha: {
        acabado: "Mate", uso: "Interior y exterior", base: "Agua",
        secadoTacto: "30 minutos", secadoRepinte: "2 horas",
        dilucion: "Hasta 20 % con agua", aplicacion: "Brocha o rodillo",
        superficies: "Frisos nuevos, drywall, concreto", lavabilidad: "—", pdf: ""
      },
      stock: { principal: "disponible", valencia: "disponible", maracaibo: "pocas" }
    }
  ],

  /* Cartas de colores por tipo de producto (nombres y tonos de EJEMPLO).
     producto = id del producto en la lista de arriba (para calcular y cotizar). */
  cartas: [
    { id: "tipo-a", nombre: "Caucho Tipo A", producto: "caucho-premium",
      descripcion: "Máxima cobertura y lavabilidad. Interior y exterior.",
      colores: [
        { nombre: "Blanco Nube", hex: "#F4F1EA" }, { nombre: "Arena del Caribe", hex: "#E3CFA6" },
        { nombre: "Durazno", hex: "#F2B48C" }, { nombre: "Terracota", hex: "#C8603D" },
        { nombre: "Rojo Floripaint", hex: "#E7004C" }, { nombre: "Mostaza", hex: "#D9A21B" },
        { nombre: "Amarillo Sol", hex: "#F5D547" }, { nombre: "Verde Salvia", hex: "#9DB59A" },
        { nombre: "Verde Selva", hex: "#2F6B4F" }, { nombre: "Menta", hex: "#B8E2D2" },
        { nombre: "Turquesa Floripaint", hex: "#00B89E" }, { nombre: "Azul Cielo", hex: "#9CC9E8" },
        { nombre: "Azul Marino", hex: "#1F3A5F" }, { nombre: "Lavanda", hex: "#B9A7D6" },
        { nombre: "Rosa Palo", hex: "#E8B7BE" }, { nombre: "Gris Perla", hex: "#C9CBCC" },
        { nombre: "Gris Grafito", hex: "#4A4E55" }, { nombre: "Negro Ébano", hex: "#1E1E1E" }
      ] },
    { id: "tipo-b", nombre: "Caucho Tipo B", producto: "caucho-economico",
      descripcion: "Rendidor y económico para interiores y obras.",
      colores: [
        { nombre: "Blanco Hueso", hex: "#EFE9DC" }, { nombre: "Marfil", hex: "#F3E7C9" },
        { nombre: "Beige Colonial", hex: "#D8C3A0" }, { nombre: "Melón", hex: "#F4B183" },
        { nombre: "Salmón", hex: "#EE9A8A" }, { nombre: "Amarillo Pollito", hex: "#F7DC6F" },
        { nombre: "Verde Pistacho", hex: "#C5DCA0" }, { nombre: "Verde Agua", hex: "#A8DCCF" },
        { nombre: "Celeste", hex: "#AED6F1" }, { nombre: "Lila", hex: "#D2B4DE" },
        { nombre: "Gris Nube", hex: "#D5D8DC" }, { nombre: "Ladrillo", hex: "#B5563A" }
      ] },
    { id: "tipo-c", nombre: "Caucho Tipo C", producto: "caucho-tipo-c",
      descripcion: "Colores básicos para mantenimiento y grandes áreas.",
      colores: [
        { nombre: "Blanco", hex: "#F7F7F5" }, { nombre: "Crema", hex: "#F1E4C3" },
        { nombre: "Amarillo", hex: "#F2C94C" }, { nombre: "Verde Claro", hex: "#A9CFA4" },
        { nombre: "Azul Claro", hex: "#9BC1E0" }, { nombre: "Gris", hex: "#B9BBBD" },
        { nombre: "Rosado", hex: "#F0B8C4" }, { nombre: "Ocre", hex: "#C9933F" }
      ] },
    { id: "esmalte", nombre: "Esmalte", producto: "esmalte-sintetico",
      descripcion: "Brillante, para rejas, puertas, metal y madera.",
      colores: [
        { nombre: "Blanco Brillante", hex: "#FAFAFA" }, { nombre: "Negro Brillante", hex: "#141414" },
        { nombre: "Rojo Bermellón", hex: "#D62718" }, { nombre: "Azul Real", hex: "#1F4E9C" },
        { nombre: "Verde Bandera", hex: "#1E7B3C" }, { nombre: "Amarillo Caterpillar", hex: "#F2B705" },
        { nombre: "Naranja", hex: "#EE7523" }, { nombre: "Marrón Chocolate", hex: "#5A3A26" },
        { nombre: "Gris Plata", hex: "#A7ABB0" }, { nombre: "Aluminio", hex: "#C3C7CB" },
        { nombre: "Turquesa", hex: "#00A79D" }, { nombre: "Vinotinto", hex: "#6E1423" }
      ] },
    { id: "impermeabilizante", nombre: "Impermeabilizante", producto: "impermeabilizante",
      descripcion: "Para techos y platabandas.",
      colores: [
        { nombre: "Blanco Térmico", hex: "#F5F5F2" }, { nombre: "Rojo Teja", hex: "#A9432D" },
        { nombre: "Gris Concreto", hex: "#8E9196" }, { nombre: "Verde Techo", hex: "#4F7B5A" },
        { nombre: "Terracota", hex: "#B9643F" }
      ] }
  ],

  /* Niveles de cliente según compras acumuladas (en USD) */
  niveles: [
    { nombre: "Bronce", minimo: 0,    icono: "🥉", beneficio: "Acumulas puntos en cada compra." },
    { nombre: "Plata",  minimo: 200,  icono: "🥈", beneficio: "5 % de descuento en tu próxima compra." },
    { nombre: "Oro",    minimo: 1000, icono: "🥇", beneficio: "8 % de descuento y asesoría de color gratis." },
    { nombre: "Diamante", minimo: 5000, icono: "💎", beneficio: "12 % de descuento, despacho prioritario y regalos." }
  ],

  mayoristas: {
    codigoAcceso: "MAYOR2026",   // código que Floripaint entrega a ferreterías/contratistas aprobados
    pedidoMinimoUSD: 300,
    nota: "Precios al mayor válidos para ferreterías, distribuidores y contratistas registrados."
  },

  /* Conocimiento inicial del asistente virtual. Aprende con el uso (ver Panel > Asistente). */
  asistente: [
    { preguntas: ["cuanta pintura necesito", "cuantos galones", "calcular pintura", "rendimiento"],
      respuesta: "Usa la calculadora: escribe los metros de tu pared y te digo cuántos galones o cuñetes necesitas.", ir: "calculadora" },
    { preguntas: ["donde estan", "donde queda", "donde quedan", "sucursal", "direccion", "tienda", "tienda cerca", "ubicacion", "sede"],
      respuesta: "Aquí tienes todas nuestras sedes en el mapa, con horario y cómo llegar.", ir: "sedes" },
    { preguntas: ["probar color", "simular", "como se ve", "ver mi pared", "cambiar color"],
      respuesta: "En el Simulador puedes tocar una pared y elegir el color. ¡También puedes subir una foto de tu casa!", ir: "simulador" },
    { preguntas: ["mayor", "ferreteria", "contratista", "precio al mayor", "distribuidor"],
      respuesta: "Los pedidos al mayor van por el canal de Mayoristas, separado del chat de clientes.", ir: "mayoristas" },
    { preguntas: ["horario", "a que hora abren", "abren el domingo"],
      respuesta: "Cada sede tiene su horario en la sección Sedes. En general abrimos de lunes a sábado.", ir: "sedes" },
    { preguntas: ["hablar con alguien", "asesor", "whatsapp", "contacto", "humano"],
      respuesta: "Te comunico con un asesor por WhatsApp Business.", ir: "whatsapp" },
    { preguntas: ["vender", "ser vendedor", "revendedor", "verificado"],
      respuesta: "Para ser vendedor verificado debes enviar tu documento de identidad desde tu Perfil > Ser vendedor.", ir: "perfil" },
    { preguntas: ["nivel", "puntos", "descuento", "beneficios"],
      respuesta: "Tu nivel sube según tus compras: Bronce, Plata, Oro y Diamante. Míralo en tu Perfil.", ir: "perfil" },
    { preguntas: ["ficha tecnica", "secado", "diluir", "dilucion"],
      respuesta: "Cada producto tiene su ficha técnica en el Catálogo (secado, dilución, superficies).", ir: "catalogo" }
  ]
};
