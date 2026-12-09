// RLR · 100030 · Motor · generador de rutas. Corre cada vez que entra un pedido, cada vez que uno queda listo y cada
// vez que regresa una moto. Máximo 2 pedidos por moto (4 por auto); solo junta si los dos siguen llegando en 30 min
// y la ruta ahorra al menos una cuarta parte del viaje del segundo. Ricardo López Reyero. Módulo puro.
import { PROMESA, MIN_POR_KM, VUELTA, MIN_SERVICIO, MIN_SURTIDO } from "./presion.js";
export const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

export const CAPACIDAD = { moto: 2, auto: 4 }, AHORRO_MIN = 0.25, PESO_AUTO_G = 15000;
export const BODEGA = { x: 0, y: 0 };

/**
 * Distancia por calle estimada en km: línea recta × 1.35. Acepta {lat,lng} o {x,y} en km.
 * Es la pieza que se cambia por un motor de rutas sobre las calles reales (OSRM con el mapa abierto) sin tocar lo demás:
 * cualquier función (a, b) => km sirve.
 */
export function lineaRecta(a, b) {
  if (a.lat != null && b.lat != null) {
    const R = 6371, rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h)) * VUELTA;
  }
  return Math.hypot(a.x - b.x, a.y - b.y) * VUELTA;
}

export const necesitaAuto = (p) => !!p.grande || (p.peso_g || 0) >= PESO_AUTO_G;

/** Recorre las paradas en orden desde la bodega y regresa. Tiempos en minutos. */
export function planear(paradas, { ahora, origen = BODEGA, distancia = lineaRecta, minPorKm = MIN_POR_KM }) {
  let t = ahora, p = origen;
  const eta = [], km = [];
  for (const o of paradas) { const d = distancia(p, o); km.push(d); t += d * minPorKm; eta.push(t); t += MIN_SERVICIO; p = o; }
  const regreso = distancia(p, origen);
  return { eta, km, regreso, fin: t + regreso * minPorKm };
}

const aTiempo = (paradas, plan) => paradas.every((x, i) => plan.eta[i] - x.t0 <= PROMESA);

/** Prueba meter q en cada lugar de la ruta y regresa la mejor opción que cumpla la promesa y ahorre lo suficiente. */
function mejorInsercion(ruta, q, op) {
  const base = planear(ruta, op), solo = planear([q], op);
  const viajeQ = solo.fin - op.ahora;
  let mejor = null;
  for (let i = 0; i <= ruta.length; i++) {
    const prueba = [...ruta.slice(0, i), q, ...ruta.slice(i)], pl = planear(prueba, op);
    const ahorro = (base.fin - op.ahora) + viajeQ - (pl.fin - op.ahora);
    if (aTiempo(prueba, pl) && ahorro >= AHORRO_MIN * viajeQ && (!mejor || pl.fin < mejor.plan.fin)) mejor = { ruta: prueba, plan: pl, ahorro };
  }
  return mejor;
}

/** Arma la ruta de un vehículo a partir del pedido más antiguo, juntando los que convengan. */
function armarRuta(o, candidatos, cap, op) {
  let ruta = [o];
  if (!op.lotes) return ruta;
  while (ruta.length < cap) {
    let elegido = null;
    for (const q of candidatos) {
      if (ruta.includes(q) || (necesitaAuto(q) && cap < CAPACIDAD.auto)) continue;
      const m = mejorInsercion(ruta, q, op);
      if (m && (!elegido || m.plan.fin < elegido.plan.fin)) elegido = { ...m, q };
    }
    if (!elegido) break;
    ruta = elegido.ruta;
  }
  return ruta;
}

/**
 * Asigna los pedidos listos a los repartidores libres.
 * @param {object} o
 *   pedidos: [{ id, t0 (minuto en que se hizo), listo (minuto en que quedó surtido), x,y | lat,lng, peso_g?, grande? }]
 *   repartidores: [{ id, libre (minuto desde que espera en la bodega), vehiculo: "moto" | "auto" }]
 *   ahora: minuto actual · lotes: juntar hasta 2 por moto (true) · distancia: (a,b) => km
 * @returns {{ asignaciones: {repartidor, vehiculo, pedidos, eta, km, fin}[], pendientes: string[] }}
 */
export function despachar({ pedidos, repartidores, ahora, lotes = true, origen = BODEGA, distancia = lineaRecta, minPorKm = MIN_POR_KM }) {
  const op = { ahora, origen, distancia, minPorKm, lotes };
  const listos = pedidos.filter((p) => p.listo <= ahora).sort((a, b) => a.t0 - b.t0);
  // En orden de llegada: la moto que lleva más tiempo esperando sale primero (reparto parejo)
  const libres = repartidores.filter((r) => r.libre <= ahora).sort((a, b) => a.libre - b.libre);
  const asignaciones = [];
  while (listos.length && libres.length) {
    const o = listos[0], grande = necesitaAuto(o);
    const ir = grande ? libres.findIndex((r) => r.vehiculo === "auto") : Math.max(0, libres.findIndex((r) => r.vehiculo !== "auto"));
    if (ir < 0) { listos.shift(); continue; } // espera un auto; los demás siguen saliendo
    const r = libres.splice(ir, 1)[0], cap = CAPACIDAD[r.vehiculo || "moto"] || 2;
    const ruta = armarRuta(o, listos.slice(1), cap, op), plan = planear(ruta, op);
    for (const x of ruta) listos.splice(listos.indexOf(x), 1);
    asignaciones.push({
      repartidor: r.id, vehiculo: r.vehiculo || "moto", pedidos: ruta.map((x) => x.id),
      eta: Object.fromEntries(ruta.map((x, i) => [x.id, plan.eta[i]])), km: ruta.map((x, i) => plan.km[i]), regreso: plan.regreso, fin: plan.fin,
    });
  }
  const asignados = new Set(asignaciones.flatMap((a) => a.pedidos));
  return { asignaciones, pendientes: pedidos.filter((p) => !asignados.has(p.id)).map((p) => p.id) };
}

/**
 * Surtido sincronizado: de los pedidos que acaban de entrar, cuáles conviene surtir juntos en el mismo carrito porque
 * van a salir en la misma moto. Usa la misma regla que despachar, suponiendo que salen al terminar el surtido.
 */
export function parejasParaSurtir({ pedidos, ahora, origen = BODEGA, distancia = lineaRecta, minPorKm = MIN_POR_KM }) {
  const cola = [...pedidos].sort((a, b) => a.t0 - b.t0), grupos = [], usados = new Set();
  const op = { ahora: ahora + MIN_SURTIDO, origen, distancia, minPorKm, lotes: true };
  for (const o of cola) {
    if (usados.has(o.id)) continue;
    const ruta = necesitaAuto(o) ? [o] : armarRuta(o, cola.filter((q) => !usados.has(q.id) && q !== o && !necesitaAuto(q)), CAPACIDAD.moto, op);
    ruta.forEach((x) => usados.add(x.id)); grupos.push(ruta.map((x) => x.id));
  }
  return grupos;
}
// RLR · fin
