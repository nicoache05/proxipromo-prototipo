// ============================================================
//  ProxiPromo · CONFIGURACIÓN DE LA OFERTA
//  Cambia aquí el texto de la oferta, el local, el horario y el código.
//  Es el ÚNICO lugar que hay que editar.
// ============================================================
window.PROXI_CONFIG = {
  local: "El Café de la Casa",
  ciudad: "Loja",
  oferta: "2x1 en capuchinos",      // Oferta de EJEMPLO (no es una promoción real)
  esEjemplo: true,                  // Muestra la etiqueta "Oferta de ejemplo"
  horaInicio: "15:00",              // Formato 24 h
  horaFin: "18:00",
  codigo: "PROXI-4821",
  horaMensaje: "9:00 a. m."         // Hora en la que "llega" el mensaje
};

// ============================================================
//  MODELO: los ESTUDIANTES usan la app gratis; los NEGOCIOS pagan.
//  Cuando un estudiante entra en el radio del plan del local,
//  le llega la notificación con la promo.
// ============================================================

// Punto de referencia del mapa (aprox. Parque Central de Loja).
// Las posiciones de los locales se dan en metros desde aquí: x = este, y = norte.
window.PROXI_MAPA = {
  centro: { lat: -3.99313, lng: -79.20422 },
  referencia: "Parque Central (ref.)"
};

// PLANES PARA NEGOCIOS · PRECIOS DE EJEMPLO (no son precios reales)
// Referencia: un café en Loja gasta menos de 200 USD/mes en publicidad.
window.PROXI_PLANES = {
  basico: {
    nombre: "Básico", precio: 15, promosSemana: 1, alcance: 30,
    ia: false, programar: false, estadisticas: false, destacado: false, soporte: false,
    beneficios: ["1 promoción por semana", "Avisa a estudiantes a 30 m de tu local"]
  },
  medio: {
    nombre: "Medio", precio: 35, promosSemana: 3, alcance: 100, recomendado: true,
    ia: true, programar: true, estadisticas: false, destacado: false, soporte: false,
    beneficios: ["3 promociones por semana", "Avisa a estudiantes a 100 m de tu local", "Asistente de IA que redacta la promo", "Programación de horario"]
  },
  premium: {
    nombre: "Premium", precio: 69, promosSemana: 5, alcance: 300,
    ia: true, programar: true, estadisticas: true, destacado: true, soporte: true,
    beneficios: ["5 promociones por semana", "Avisa a estudiantes a 300 m de tu local", "Asistente de IA", "Programación de horario",
                 "Estadísticas de avisos, vistas y canjes", "Aparición destacada en la lista", "Soporte prioritario"]
  }
};

// LOCALES DE EJEMPLO (ficticios o genéricos). Su promo se muestra todos los días.
// plan = radio de aviso · x, y = metros desde el punto de referencia.
window.PROXI_EJEMPLOS = [
  { id: "ej1", local: "Café de la Esquina",     tipo: "Cafetería",     plan: "basico",  x: -120, y:   80, oferta: "Café americano + pan de yuca a $1,50",   inicio: "07:00", fin: "10:00", codigo: "PROXI-1203" },
  { id: "ej2", local: "El Café de la Casa",     tipo: "Cafetería",     plan: "medio",   x:   60, y:   40, oferta: "2x1 en capuchinos",                      inicio: "15:00", fin: "18:00", codigo: "PROXI-4821" },
  { id: "ej3", local: "Burger Express Centro",  tipo: "Comida rápida", plan: "premium", x:  200, y: -150, oferta: "Combo hamburguesa + papas a $3,99",      inicio: "11:00", fin: "14:00", codigo: "PROXI-3376" },
  { id: "ej4", local: "Pizzería del Parque",    tipo: "Comida rápida", plan: "medio",   x: -180, y: -160, oferta: "Porción de pizza + gaseosa a $2,50",     inicio: "17:00", fin: "21:00", codigo: "PROXI-5590" },
  { id: "ej5", local: "Salchipapas del Barrio", tipo: "Comida rápida", plan: "basico",  x:   90, y:  210, oferta: "20% de descuento en salchipapa mediana", inicio: "19:00", fin: "23:00", codigo: "PROXI-7714" }
];

// Recorrido del simulador de caminata (metros desde la referencia).
window.PROXI_RUTA = [[-380, 300], [-120, 80], [90, 210], [60, 40], [200, -150], [-180, -160], [-380, -300]];
