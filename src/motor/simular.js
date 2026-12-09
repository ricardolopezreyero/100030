// RLR · 100030 · Motor · simulador: el mismo despachador, la misma cuota y el mismo pago que corren en la tienda,
// con pedidos al azar (semilla fija para poder repetir). Sirve para pruebas y para decidir turnos. Ricardo López Reyero.
import { CURVA, RADIO_KM, MIN_SURTIDO, PROMESA, presion, bono, repartidoresConBono } from "./presion.js";
import { nivelDe } from "./precio.js";
import { despachar } from "./rutas.js";
import { pagoRepartidor } from "./pago.js";
export const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

export function azar(semilla = 1) { let a = semilla >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Reglas del modo: dinámico mueve cuota, bono y repartidores; fijo deja $29 y los repartidores con turno. */
export function reglas({ hora, repartidores, dinamico, lotes, curva = CURVA }) {
  const lam0 = curva[hora] ?? 2, rho = presion({ pedidosHora: lam0, repartidores, lotes });
  if (!dinamico) return { cuota: 29, bono: 1, repartidores, pedidosHora: lam0, presion: rho };
  const cuota = nivelDe(rho).cuota, m = bono(rho);
  return { cuota, bono: m, repartidores: repartidoresConBono(repartidores, m), pedidosHora: lam0 * Math.sqrt(29 / cuota), presion: rho };
}

export function simular({ hora = 20, repartidores = 4, dinamico = true, lotes = true, minutos = 180, calentar = 30, semilla = 7, ticket = 550, paso = 0.05 } = {}) {
  const rnd = azar(semilla), R = reglas({ hora, repartidores, dinamico, lotes });
  const reps = Array.from({ length: R.repartidores }, (_, i) => ({ id: "r" + i, libre: 0, vehiculo: "moto" }));
  let cola = [], hechos = [], id = 0, pagado = 0;
  for (let t = 0; t < calentar + minutos; t += paso) {
    if (rnd() < (R.pedidosHora / 60) * paso) {
      const a = rnd() * 2 * Math.PI, r = RADIO_KM * Math.sqrt(rnd());
      cola.push({ id: "p" + ++id, t0: t, listo: t + MIN_SURTIDO, x: r * Math.cos(a), y: r * Math.sin(a), ticket: ticket * (0.5 + rnd()) });
    }
    const { asignaciones } = despachar({ pedidos: cola, repartidores: reps, ahora: t, lotes });
    for (const as of asignaciones) {
      const ps = as.pedidos.map((pid) => cola.find((p) => p.id === pid));
      reps.find((x) => x.id === as.repartidor).libre = as.fin;
      const pago = pagoRepartidor({ paradas: ps.map((p, i) => ({ ticket: p.ticket, km: as.km[i] })), bono: R.bono });
      if (t >= calentar) pagado += pago.total;
      for (const p of ps) hechos.push({ ...p, entrega: as.eta[p.id] });
      cola = cola.filter((p) => !as.pedidos.includes(p.id));
    }
  }
  const medidos = hechos.filter((p) => p.t0 >= calentar && p.t0 < calentar + minutos);
  const tarde = cola.filter((p) => p.t0 >= calentar).length; // los que ni salieron cuentan como tarde
  const n = medidos.length + tarde, min = medidos.map((p) => p.entrega - p.t0);
  return {
    ...R, pedidos: n,
    aTiempo: n ? (min.filter((m) => m <= PROMESA).length / n) : 1,
    promedio: min.length ? min.reduce((s, m) => s + m, 0) / min.length : 0,
    pagoHoraRepartidor: pagado / R.repartidores / (minutos / 60),
  };
}
// RLR · fin
