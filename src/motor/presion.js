// RLR · 100030 · Motor · presión: cuánto trabajo de entrega hay contra cuántas motos lo pueden hacer.
// Ricardo López Reyero. Módulo puro (sin Cloudflare): se prueba con node --test.
export const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

export const RADIO_KM = 3.5, MIN_POR_KM = 2.4, VUELTA = 1.35, MIN_SERVICIO = 2, MIN_SURTIDO = 4, PROMESA = 30;
// Viaje promedio de ida y vuelta dentro del radio (la distancia media a un punto del círculo es 2/3 del radio)
export const MIN_IDA = (2 / 3) * RADIO_KM * VUELTA * MIN_POR_KM;
export const MIN_VIAJE = 2 * MIN_IDA + MIN_SERVICIO;
export const FACTOR_LOTES = 0.78; // juntar hasta 2 pedidos por moto ahorra ~22 % del tiempo de calle

// Pedidos por hora esperados (supuesto para arrancar; se reemplaza con lo que se aprenda de los pedidos reales)
export const CURVA = { 7: 3, 8: 6, 9: 8, 10: 9, 11: 10, 12: 13, 13: 16, 14: 15, 15: 10, 16: 9, 17: 11, 18: 15, 19: 20, 20: 22, 21: 16, 22: 9, 23: 4 };
// Repartidores con turno apartado por hora (plan base; el bono de pico atrae a más)
export const TURNOS = { 7: 2, 8: 2, 9: 3, 10: 3, 11: 3, 12: 5, 13: 5, 14: 5, 15: 4, 16: 4, 17: 4, 18: 5, 19: 6, 20: 6, 21: 6, 22: 4, 23: 2 };

const lim = (x, a, b) => Math.min(b, Math.max(a, x));

/** Presión = minutos de calle que piden los pedidos de la hora ÷ minutos que dan los repartidores. 1 = al tope. */
export function presion({ pedidosHora, repartidores, lotes = true, minViaje = MIN_VIAJE }) {
  return (pedidosHora * minViaje * (lotes ? FACTOR_LOTES : 1)) / 60 / Math.max(1, repartidores);
}

/** Bono de pico para repartidores y surtidores: sube antes de que falten (desde 75 % de presión), tope +60 %. */
export function bono(rho) { return rho <= 0.75 ? 1 : Math.round(lim(1 + (rho - 0.75) * 1.6, 1, 1.6) * 100) / 100; }

/** Repartidores que se espera atraer con el bono (se conectan más cuando se paga más). */
export function repartidoresConBono(n, m, tope = 14) { return Math.min(tope, n + Math.round(n * (m - 1) * 1.2)); }

/** Minutos estimados de llegada para un pedido que entra ahora: surtido + espera de moto + ida. */
export function eta(rho) {
  const espera = rho < 1 ? (2 * rho) / (1 - rho) : 99;
  return Math.max(15, Math.round(MIN_SURTIDO + Math.min(espera, 99) + MIN_IDA));
}

/** Cuando la cuota y el bono no bastan, la promesa se protege en este orden. Nunca se promete lo que no se cumple. */
export const PASOS = [
  "Normal: llega en 30 minutos o menos",
  "Se ofrece la entrega programada más barata a quien no tiene prisa",
  "Se muestra la hora real de llegada (más de 30 min) y el cliente la acepta antes de pagar",
  "Se achica el radio de entrega hasta recuperarse",
  "Se pausan los pedidos para entrega inmediata (solo programados)",
];
export function proteger(rho) {
  const m = eta(rho);
  const paso = m > 60 ? 4 : m > 45 ? 3 : m > PROMESA ? 2 : rho >= 0.95 ? 1 : 0;
  return { paso, eta: Math.min(m, 90), accion: PASOS[paso], radioKm: paso >= 3 ? 2.5 : RADIO_KM, inmediata: paso < 4 };
}

/** Pedidos por hora que se esperan: lo mayor entre el pronóstico y lo que de verdad está entrando. */
export function demanda(hora, pedidosUltimaHora = 0, curva = CURVA) { return Math.max(curva[hora] ?? 2, pedidosUltimaHora || 0); }

/** Foto del momento: con esto se pone la cuota y el bono a la vez. */
export function momento({ hora, pedidosUltimaHora = 0, repartidores, curva = CURVA, turnos = TURNOS }) {
  const lam = demanda(hora, pedidosUltimaHora, curva), n = repartidores ?? turnos[hora] ?? 2;
  const rho = presion({ pedidosHora: lam, repartidores: n }), m = bono(rho);
  return { hora, pedidosHora: lam, repartidores: n, presion: Math.round(rho * 100) / 100, bono: m, repartidoresConBono: repartidoresConBono(n, m), ...proteger(rho) };
}
// RLR · fin
