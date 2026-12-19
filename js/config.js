/**
 * js/config.js
 * Punto unico de configuracion de la version PUBLICA.
 * Si el diseno original se actualiza, basta con revisar este archivo
 * para volver a ocultar Administracion y Mapa en vivo.
 */

/* Secciones visibles (navRoute de cada ruta). Lo que no este aqui se oculta
   del menu, de los enlaces y de las rutas: un enlace antiguo va a Inicio. */
export const SECCIONES_PUBLICAS = [
  '/',
  '/jugadores',
  '/rankings',
  '/mundos',
  '/misiones',
  '/eventos',
  '/tienda',
  '/reglas',
  '/guias',
  '/wiki'
];

/* Secciones y funciones que se ven como diseno, pero aun no funcionan. */
export const SECCIONES_PROXIMAMENTE = ['/misiones', '/eventos', '/tienda'];
/* false = Tienda, Misiones, Eventos y Pedir TP no cambian puntos ni estado. */
export const ACCIONES_ACTIVAS = false;
export const TEXTO_PROXIMAMENTE = 'Próximamente';

/* Ruta de datos reales (relativa a index.html). */
export const RUTA_DATOS_REALES = 'data/servidor.json';

/* Ruta a la que se redirige cuando se pide una seccion oculta. */
export const RUTA_INICIO = '#/';

/* Punto de corte del menu lateral movil (igual que el media query del CSS). */
export const ANCHO_MENU_MOVIL = 960;

export function esSeccionPublica(navRoute) {
  return SECCIONES_PUBLICAS.includes(navRoute);
}

export function esProximamente(navRoute) {
  return SECCIONES_PROXIMAMENTE.includes(navRoute);
}
