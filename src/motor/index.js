// RLR · 100030 · Motor de despacho, precios y pagos. Primero los 30 minutos, después la ganancia.
// Ricardo López Reyero. Ver docs/motor.md.
export * from "./presion.js";
export { NIVELES, TOPE, CUOTA_BASICO, CUOTA_PROGRAMADA, esBasico, nivelDe, cotizar, cotizarAhora } from "./precio.js";
export { TARIFA, pagoRepartidor, garantiaTurno, pagoSurtidor } from "./pago.js";
export { CAPACIDAD, BODEGA, lineaRecta, planear, despachar, parejasParaSurtir, necesitaAuto } from "./rutas.js";
// RLR · fin
