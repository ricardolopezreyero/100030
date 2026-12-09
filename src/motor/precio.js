// RLR · 100030 · Motor · precio: los 1,000 productos tienen precio estable; lo que se mueve es la cuota de entrega.
// Ricardo López Reyero. Módulo puro.
import { momento } from "./presion.js";
export const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

export const NIVELES = [
  { nombre: "baja", hasta: 0.5, cuota: 19, motivo: "Hora tranquila: el envío está más barato" },
  { nombre: "normal", hasta: 0.75, cuota: 29, motivo: "" },
  { nombre: "alta", hasta: 0.95, cuota: 39, motivo: "Hay mucha demanda ahora" },
  { nombre: "pico", hasta: Infinity, cuota: 49, motivo: "Es la hora de más pedidos" },
];
export const TOPE = 49, CUOTA_BASICO = 29, CUOTA_PROGRAMADA = 19, VIGENCIA_MIN = 10;

// Lo básico nunca sube: agua, medicinas, pañales, fórmula y suero (pasillos 34 bebés y 35 farmacia, y por nombre)
const PASILLOS_BASICOS = new Set([34, 35]);
const NOMBRES_BASICOS = /^(agua (natural|purificada|simple)|suero|electrolitos orales|pañal|toallitas húmedas|fórmula|leche (de fórmula|infantil))/i;
export function esBasico(p) { return !!p && (PASILLOS_BASICOS.has(p.pasillo) || NOMBRES_BASICOS.test(p.n || "")); }

export function nivelDe(rho) { return NIVELES.find((x) => rho < x.hasta); }

/**
 * Cotiza el envío. La cuota que se ve antes de pagar es la que se cobra (vigencia de 10 minutos).
 * @param {object} o  { rho | momento, subtotal, hayBasico, cuando: "ya" | texto de horario, gratisDesde, t }
 */
export function cotizar({ momento: mo, subtotal = 0, hayBasico = false, cuando = "ya", gratisDesde = 599, t = Date.now() }) {
  const nv = nivelDe(mo.presion);
  let cuota = Math.min(TOPE, nv.cuota), motivo = nv.motivo;
  if (hayBasico && cuota > CUOTA_BASICO) { cuota = CUOTA_BASICO; motivo = "Lo básico nunca sube: tu envío queda en $" + CUOTA_BASICO; }
  const programada = CUOTA_PROGRAMADA, gratis = subtotal >= gratisDesde && subtotal > 0;
  const inmediata = mo.inmediata !== false;
  const aplica = gratis ? 0 : cuando === "ya" && inmediata ? cuota : programada;
  return {
    cuota, programada, envio: aplica, gratis, gratisDesde, nivel: nv.nombre, motivo,
    eta: mo.eta, paso: mo.paso, inmediata, aceptarEta: mo.paso >= 2, presion: mo.presion, bono: mo.bono ?? 1,
    t, vence: t + VIGENCIA_MIN * 60000,
  };
}

/** Atajo: hora + pedidos reales + repartidores → cotización. */
export function cotizarAhora({ hora, pedidosUltimaHora, repartidores, subtotal, hayBasico, cuando, gratisDesde, curva, turnos, t }) {
  return cotizar({ momento: momento({ hora, pedidosUltimaHora, repartidores, curva, turnos }), subtotal, hayBasico, cuando, gratisDesde, t });
}
// RLR · fin
