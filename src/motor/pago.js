// RLR · 100030 · Motor · pago variable con piso. Cada peso viene con su desglose: el repartidor y el surtidor ven
// por qué ganaron lo que ganaron (transparencia del algoritmo). Ricardo López Reyero. Módulo puro.
export const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

export const TARIFA = {
  parada: 22,        // primera parada de la ruta
  segunda: 15,       // segunda parada: la moto ya iba en camino
  km: 4,             // por km de ida a cada parada (el regreso lo cubre la parada)
  pct: 0.03,         // 3 % del pedido: premia pedidos grandes y pesados
  articulo: 0.8,     // surtidor: por artículo surtido sin error
  pedidoSurtido: 6,  // surtidor: por pedido cerrado
  bonoMax: 1.6,
};
const r2 = (x) => Math.round(x * 100) / 100;

/**
 * Pago de una ruta (1 o 2 paradas en moto, hasta 4 en auto).
 * @param {{ paradas: {folio?:string, ticket:number, km:number, propina?:number}[], bono?: number, tarifa?: object }} o
 */
export function pagoRepartidor({ paradas, bono = 1, tarifa = TARIFA }) {
  const b = Math.min(tarifa.bonoMax, Math.max(1, bono));
  const renglones = paradas.map((p, i) => {
    const parada = i === 0 ? tarifa.parada : tarifa.segunda, km = r2(p.km * tarifa.km), porcentaje = r2(p.ticket * tarifa.pct);
    const antes = parada + km + porcentaje, extra = r2(antes * (b - 1)), propina = r2(p.propina || 0);
    return { folio: p.folio || "", parada, km, porcentaje, bono: extra, propina, total: r2(antes + extra + propina) };
  });
  const total = r2(renglones.reduce((s, x) => s + x.total, 0));
  const explica = renglones.map((x, i) => `Parada ${i + 1}: $${x.parada} + $${x.km} por km + $${x.porcentaje} (3 % del pedido)` + (x.bono ? ` + $${x.bono} de bono de pico` : "") + (x.propina ? ` + $${x.propina} de propina (completa)` : "") + ` = $${x.total}`);
  return { total, bono: b, renglones, explica };
}

/** Garantía del turno apartado: si lo ganado por pedidos no llega al mínimo por hora, se completa. */
export function garantiaTurno({ ganado, horas, minimoHora }) {
  const piso = r2(horas * minimoHora), complemento = r2(Math.max(0, piso - ganado));
  return { piso, ganado: r2(ganado), complemento, total: r2(ganado + complemento) };
}

/** Variable del surtidor (encima de su sueldo base, que nunca es menor al salario mínimo). Con error reportado, ese pedido no paga variable. */
export function pagoSurtidor({ articulos, errores = 0, bono = 1, tarifa = TARIFA }) {
  if (errores > 0) return { total: 0, articulos: 0, pedido: 0, bono: 0, explica: "Pedido con error reportado: no paga variable" };
  const b = Math.min(tarifa.bonoMax, Math.max(1, bono));
  const art = r2(articulos * tarifa.articulo), ped = tarifa.pedidoSurtido, extra = r2((art + ped) * (b - 1));
  return { total: r2(art + ped + extra), articulos: art, pedido: ped, bono: extra, explica: `${articulos} artículos × $${tarifa.articulo} + $${ped} por pedido` + (extra ? ` + $${extra} de bono de pico` : "") };
}
// RLR · fin
