// RLR · 100030 · pruebas del motor: cuota, pagos, rutas y los casos del simulador. Ricardo López Reyero.
// Correr: npm run probar
import { test } from "node:test";
import assert from "node:assert/strict";
import { cotizar, cotizarAhora, esBasico, momento, presion, bono, proteger, pagoRepartidor, pagoSurtidor, garantiaTurno, despachar, parejasParaSurtir, planear } from "../src/motor/index.js";
import { simular } from "../src/motor/simular.js";

const mo = (presion, extra = {}) => ({ presion, eta: 20, paso: 0, inmediata: true, ...extra });

test("la cuota sigue la presión: $19 / $29 / $39 / $49 y nunca pasa del tope", () => {
  assert.equal(cotizar({ momento: mo(0.3), subtotal: 200 }).envio, 19);
  assert.equal(cotizar({ momento: mo(0.6), subtotal: 200 }).envio, 29);
  assert.equal(cotizar({ momento: mo(0.8), subtotal: 200 }).envio, 39);
  assert.equal(cotizar({ momento: mo(1.0), subtotal: 200 }).envio, 49);
  assert.equal(cotizar({ momento: mo(9), subtotal: 200 }).envio, 49);
});

test("lo básico nunca sube: con agua, medicinas o pañales la cuota se queda en $29", () => {
  const c = cotizar({ momento: mo(1.2), subtotal: 200, hayBasico: true });
  assert.equal(c.envio, 29); assert.match(c.motivo, /básico/);
  assert.equal(cotizar({ momento: mo(0.3), subtotal: 200, hayBasico: true }).envio, 19); // si está más barato, se cobra lo barato
  assert.ok(esBasico({ n: "Paracetamol 500 mg", pasillo: 35 }));
  assert.ok(esBasico({ n: "Pañal etapa 4", pasillo: 34 }));
  assert.ok(esBasico({ n: "Agua purificada en garrafón", pasillo: 5 }));
  assert.ok(!esBasico({ n: "Cerveza clara", pasillo: 25 }));
});

test("programado siempre cuesta $19 y el envío gratis desde $599 se respeta en cualquier presión", () => {
  assert.equal(cotizar({ momento: mo(1.2), subtotal: 200, cuando: "Hoy 18:00 – 19:00" }).envio, 19);
  const g = cotizar({ momento: mo(1.2), subtotal: 650 }); assert.equal(g.envio, 0); assert.ok(g.gratis);
});

test("la cotización vale 10 minutos (lo que se ve antes de pagar es lo que se cobra)", () => {
  const c = cotizar({ momento: mo(0.6), subtotal: 100, t: 1000 }); assert.equal(c.vence - c.t, 600000);
});

test("presión y bono: el bono empieza en 75 % y topa en +60 %", () => {
  assert.equal(bono(0.5), 1); assert.equal(bono(0.75), 1); assert.equal(bono(1), 1.4); assert.equal(bono(3), 1.6);
  assert.ok(presion({ pedidosHora: 22, repartidores: 4 }) > 1); // 20:00 con 4 repartidores: más trabajo que motos
});

test("cuando no alcanza, la promesa se protege en orden y nunca se promete lo que no se cumple", () => {
  assert.equal(proteger(0.4).paso, 0);
  assert.equal(proteger(0.96).paso >= 1, true);
  const p = proteger(1.3); assert.equal(p.paso, 4); assert.equal(p.inmediata, false);
  const c = cotizar({ momento: { presion: 1.3, ...p }, subtotal: 200 }); assert.equal(c.envio, 19); assert.equal(c.inmediata, false); // solo programado
  for (const r of [0.2, 0.5, 0.8, 0.9]) assert.ok(proteger(r).eta <= 30 || proteger(r).paso >= 2);
});

test("momento a las 20:00 con el plan de turnos sube la cuota a $39 con bono", () => {
  const c = cotizarAhora({ hora: 20, subtotal: 300 });
  assert.equal(c.envio, 39); assert.equal(c.nivel, "alta");
  assert.equal(cotizarAhora({ hora: 7, subtotal: 300 }).envio, 19);
  assert.ok(momento({ hora: 20 }).bono > 1);
});

test("repartidor: un pedido de $150 a 3.5 km paga $40.50, no $4.50 como con el % puro", () => {
  const p = pagoRepartidor({ paradas: [{ ticket: 150, km: 3.5 }] });
  assert.equal(p.total, 40.5); assert.equal(p.renglones[0].porcentaje, 4.5);
  assert.match(p.explica[0], /\$22 \+ \$14 por km/);
});

test("repartidor: la segunda parada paga $15, el bono multiplica y la propina va completa", () => {
  const p = pagoRepartidor({ paradas: [{ ticket: 500, km: 2 }, { ticket: 300, km: 1, propina: 20 }], bono: 1.4 });
  assert.equal(p.renglones[0].total, 63);
  assert.equal(p.renglones[1].parada, 15); assert.equal(p.renglones[1].propina, 20);
  assert.equal(p.renglones[1].total, Math.round(((15 + 4 + 9) * 1.4 + 20) * 100) / 100);
  assert.equal(pagoRepartidor({ paradas: [{ ticket: 100, km: 1 }], bono: 5 }).bono, 1.6);
});

test("garantía del turno: se completa hasta el mínimo por hora", () => {
  assert.deepEqual(garantiaTurno({ ganado: 300, horas: 4, minimoHora: 110 }), { piso: 440, ganado: 300, complemento: 140, total: 440 });
  assert.equal(garantiaTurno({ ganado: 600, horas: 4, minimoHora: 110 }).complemento, 0);
});

test("surtidor: $0.80 por artículo + $6 por pedido; con error, ese pedido no paga variable", () => {
  assert.equal(pagoSurtidor({ articulos: 12 }).total, 15.6);
  assert.equal(pagoSurtidor({ articulos: 12, bono: 1.5 }).total, 23.4);
  assert.equal(pagoSurtidor({ articulos: 12, errores: 1 }).total, 0);
});

test("rutas: dos pedidos cercanos salen juntos en una moto; uno lejano en dirección contraria no", () => {
  const ped = [
    { id: "a", t0: 0, listo: 4, x: 2, y: 0 },
    { id: "b", t0: 1, listo: 4, x: 2.3, y: 0.3 },
    { id: "c", t0: 2, listo: 4, x: -3, y: 0 },
  ];
  const r = despachar({ pedidos: ped, repartidores: [{ id: "m1", libre: 0 }, { id: "m2", libre: 2 }], ahora: 4 });
  assert.deepEqual(r.asignaciones[0].pedidos.sort(), ["a", "b"]);
  assert.equal(r.asignaciones[0].repartidor, "m1"); // el que lleva más tiempo esperando sale primero
  assert.deepEqual(r.asignaciones[1].pedidos, ["c"]);
  assert.equal(despachar({ pedidos: ped, repartidores: [{ id: "m1", libre: 0 }], ahora: 4, lotes: false }).asignaciones[0].pedidos.length, 1);
});

test("rutas: nunca junta si con eso alguno llega tarde, y nunca más de 2 por moto", () => {
  const viejo = [{ id: "a", t0: -16, listo: 0, x: 3, y: 0 }, { id: "b", t0: -16, listo: 0, x: 0, y: 3 }]; // juntos, el segundo llega en el minuto 41
  const r = despachar({ pedidos: viejo, repartidores: [{ id: "m1", libre: 0 }], ahora: 0 });
  assert.deepEqual(r.asignaciones[0].pedidos, ["a"]);
  const muchos = Array.from({ length: 5 }, (_, i) => ({ id: "p" + i, t0: 0, listo: 0, x: 1 + i * 0.05, y: 0 }));
  assert.equal(despachar({ pedidos: muchos, repartidores: [{ id: "m1", libre: 0 }], ahora: 0 }).asignaciones[0].pedidos.length, 2);
  assert.equal(despachar({ pedidos: muchos, repartidores: [{ id: "a1", libre: 0, vehiculo: "auto" }], ahora: 0 }).asignaciones[0].pedidos.length, 4);
});

test("rutas: un pedido pesado (garrafones) espera un auto y no frena a los demás", () => {
  const ped = [{ id: "g", t0: 0, listo: 0, x: 1, y: 0, peso_g: 40000 }, { id: "s", t0: 1, listo: 0, x: 0, y: 1 }];
  const r = despachar({ pedidos: ped, repartidores: [{ id: "m1", libre: 0 }], ahora: 1 });
  assert.deepEqual(r.asignaciones.map((a) => a.pedidos), [["s"]]); assert.deepEqual(r.pendientes, ["g"]);
});

test("rutas: con lat/lng (Torreón) la distancia sale en km por calle", () => {
  const p = planear([{ lat: 25.5428, lng: -103.4068 }], { ahora: 0, origen: { lat: 25.5428, lng: -103.4268 } });
  assert.ok(p.km[0] > 2.5 && p.km[0] < 3); // ~2 km en línea recta × 1.35
});

test("surtido sincronizado: los que saldrán juntos se surten en el mismo carrito", () => {
  const g = parejasParaSurtir({ pedidos: [{ id: "a", t0: 0, x: 2, y: 0 }, { id: "c", t0: 0.5, x: -3, y: 0 }, { id: "b", t0: 1, x: 2.2, y: 0.2 }], ahora: 1 });
  assert.deepEqual(g.map((x) => x.sort()), [["a", "b"], ["c"]]);
});

test("simulador: pico de las 20:00 con 4 repartidores, el dinámico cumple los 30 minutos y el fijo no", () => {
  for (const semilla of [1, 2, 3]) {
    const d = simular({ hora: 20, repartidores: 4, dinamico: true, semilla }), f = simular({ hora: 20, repartidores: 4, dinamico: false, semilla });
    assert.ok(d.aTiempo >= 0.95, `dinámico ${d.aTiempo}`); assert.ok(f.aTiempo < 0.5, `fijo ${f.aTiempo}`);
    assert.ok(d.promedio < f.promedio); assert.equal(d.cuota, 49); assert.ok(d.repartidores > 4);
  }
});

test("simulador: juntar hasta 2 pedidos por moto sube los pedidos a tiempo", () => {
  let con = 0, sin = 0;
  for (const semilla of [4, 5, 6]) { con += simular({ hora: 19, repartidores: 6, dinamico: false, lotes: true, semilla }).aTiempo; sin += simular({ hora: 19, repartidores: 6, dinamico: false, lotes: false, semilla }).aTiempo; }
  assert.ok(con > sin, `con ${con / 3} sin ${sin / 3}`);
});
// RLR · fin
