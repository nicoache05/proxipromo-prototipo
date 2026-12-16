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
//  PLANES PARA NEGOCIOS · PRECIOS DE EJEMPLO (no son precios reales)
//  Referencia: un café en Loja gasta menos de 200 USD/mes en publicidad.
// ============================================================
window.PROXI_PLANES = {
  basico: {
    nombre: "Básico", precio: 15, promosDia: 1, alcance: 30,
    ia: false, programar: false, estadisticas: false, destacado: false, soporte: false,
    beneficios: ["1 promoción al día", "Alcance de 30 m"]
  },
  medio: {
    nombre: "Medio", precio: 35, promosDia: 3, alcance: 100, recomendado: true,
    ia: true, programar: true, estadisticas: false, destacado: false, soporte: false,
    beneficios: ["3 promociones al día", "Alcance de 100 m", "Asistente de IA que redacta la promo", "Programación de horario"]
  },
  premium: {
    nombre: "Premium", precio: 69, promosDia: 10, alcance: 300,
    ia: true, programar: true, estadisticas: true, destacado: true, soporte: true,
    beneficios: ["Hasta 10 promociones al día", "Alcance de 300 m", "Asistente de IA", "Programación de horario",
                 "Estadísticas de vistas y canjes", "Aparición destacada en la lista", "Soporte prioritario"]
  }
};

// ============================================================
//  PROMOCIONES DE EJEMPLO (locales ficticios o genéricos de Loja)
//  Se muestran cada día a los estudiantes, marcadas como "Ejemplo".
// ============================================================
window.PROXI_EJEMPLOS = [
  { id: "ej1", local: "Café de la Esquina",     tipo: "Cafetería",     oferta: "Café americano + pan de yuca a $1,50",   inicio: "07:00", fin: "10:00", distancia: 25,  codigo: "PROXI-1203" },
  { id: "ej2", local: "El Café de la Casa",     tipo: "Cafetería",     oferta: "2x1 en capuchinos",                      inicio: "15:00", fin: "18:00", distancia: 80,  codigo: "PROXI-4821" },
  { id: "ej3", local: "Burger Express Centro",  tipo: "Comida rápida", oferta: "Combo hamburguesa + papas a $3,99",      inicio: "11:00", fin: "14:00", distancia: 150, codigo: "PROXI-3376" },
  { id: "ej4", local: "Pizzería del Parque",    tipo: "Comida rápida", oferta: "Porción de pizza + gaseosa a $2,50",     inicio: "17:00", fin: "21:00", distancia: 240, codigo: "PROXI-5590" },
  { id: "ej5", local: "Salchipapas del Barrio", tipo: "Comida rápida", oferta: "20% de descuento en salchipapa mediana", inicio: "19:00", fin: "23:00", distancia: 28,  codigo: "PROXI-7714" }
];
