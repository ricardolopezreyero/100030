# Motor de despacho, precios y pagos · 100030

<!-- RLR · Ricardo López Reyero -->

**Página con el simulador:** https://claude.ai/artifact/9JLKtXbCxvmbL2WpiLG5z2

**Regla número uno: primero los 30 minutos, después la ganancia.** El motor busca la mayor ganancia solo cuando la promesa de entrega ya está cumplida.

Código en `src/motor/`. Son módulos puros, sin Cloudflare, así que se prueban con `npm run probar`.

| Archivo | Qué hace |
|---|---|
| `presion.js` | Calcula la **presión**: los minutos de calle que piden los pedidos de la hora contra los minutos que dan los repartidores. También calcula el bono de pico, la hora real de llegada y los pasos para proteger la promesa. |
| `precio.js` | Calcula la **cuota de entrega**. Los 1,000 productos tienen precio estable; lo único que se mueve es la cuota. Lo básico nunca sube. |
| `pago.js` | Calcula el **pago variable con piso** del repartidor y del surtidor, con su desglose y la garantía del turno. |
| `rutas.js` | El **generador de rutas**: decide qué pedidos van juntos, qué repartidor sale y en qué orden se surten. |
| `simular.js` | Un simulador que usa el mismo despachador, la misma cuota y el mismo pago, con una semilla fija para poder repetir los resultados. |

## Cuota de entrega

| Presión | Cuota | Bono al repartidor y al surtidor |
|---|---|---|
| menos de 50 % | $19 | — |
| 50 % a 75 % | $29 | — |
| 75 % a 95 % | $39 | hasta +30 % |
| 95 % o más | $49 (tope) | hasta +60 % |

- **Lo básico nunca sube.** Si el carrito trae agua, medicinas, pañales, fórmula o suero (pasillos 34 y 35, o por nombre; hoy son 81 productos), la cuota se queda en $29 como máximo.
- **El programado siempre cuesta $19.**
- **El envío gratis desde $599 se respeta a cualquier hora.**
- **La cotización vale 10 minutos.** Si el cliente pagó dentro de ese plazo, se le cobra la cuota que vio antes de pagar. El pedido guarda las dos cuotas (`motor.cuotaVista` y `motor.cuotaAhora`) y si se respetó.

La presión sale de dos datos:

- **Pedidos por hora:** se usa lo mayor entre el pronóstico (`curva` en `publico/tienda.json`) y lo que de verdad entró en los últimos 60 minutos. El registro de la casa lleva un contador por hora.
- **Repartidores:** los que tienen turno apartado (`turnos` en `publico/tienda.json`, en hora de Torreón).

Con el plan de turnos de hoy, la cuota queda así:

- $19 a las 7:00 y a las 23:00.
- $39, con bono, a las 20:00.
- $29 el resto del día.

Para ver el día completo, consulta `GET /api/motor`.

## Cuándo el motor dice que no

Si la cuota y el bono no bastan, el motor protege la promesa en este orden:

1. Ofrece la entrega programada, más barata, a quien no tiene prisa.
2. Muestra la hora real de llegada, de más de 30 minutos. El cliente la acepta al seguir con su compra.
3. Achica el radio de entrega de 3.5 km a 2.5 km.
4. Pausa los pedidos para entrega inmediata y solo acepta programados.

Nunca promete 30 minutos si sabe que no va a cumplir.

## Pago

**Repartidor**, por pedido:

> $22 por parada ($15 la segunda parada de la ruta) + $4 por km de ida + 3 % del pedido, todo × el bono de pico, + 100 % de la propina

- Ejemplo: un pedido de $150 a 3.5 km paga **$40.50**. Con un porcentaje puro pagaría $4.50 y nadie lo querría llevar.
- **Garantía del turno:** si lo que el repartidor ganó por pedidos no llega al mínimo por hora del turno que apartó, se le completa.

**Surtidor**, por pedido, encima de su sueldo base (que nunca es menor al salario mínimo):

> $0.80 por artículo + $6 por pedido, todo × el bono de pico

- Si un cliente reporta un error en el pedido, ese pedido no paga variable.
- Cada pedido guarda el variable del surtidor en `motor.surtidor`.

Cada monto viene con su desglose (`explica`), para que quien trabaja vea por qué ganó lo que ganó.

## Rutas

El despachador (`despachar`) corre cada vez que entra un pedido, cada vez que uno queda listo y cada vez que regresa una moto.

- Una moto lleva máximo 2 pedidos y un auto máximo 4.
- Dos pedidos solo van juntos si los dos siguen llegando en 30 minutos y la ruta junta ahorra al menos el 25 % del viaje del segundo.
- Sale primero la moto que lleva más tiempo esperando.
- Los pedidos de 15 kg o más esperan un auto, sin frenar a los demás.
- **Surtido sincronizado** (`parejasParaSurtir`): los pedidos que van a salir en la misma moto se surten juntos, en el mismo carrito.
- **Distancias:** por ahora se calculan en línea recta × 1.35 (`lineaRecta`). Cualquier función `(a, b) => km` la reemplaza, como un motor de rutas por las calles reales de Torreón (OSRM con el mapa abierto).

## Lo que muestran las pruebas (`npm run probar`, 18 pruebas)

- **Pico de las 20:00 con 4 repartidores, simulado tres veces:**
  - Modo dinámico: entre el 98 % y el 100 % llega a tiempo, en ~11–12 minutos en promedio. La cuota sube a $49 y el bono atrae a 3 repartidores más.
  - Modo fijo: solo entre el 8 % y el 25 % llega a tiempo, en ~40–47 minutos en promedio.
- **A las 19:00 con 6 repartidores, en modo fijo:** juntar hasta 2 pedidos por moto sube los pedidos a tiempo de ~70 % a ~93 %.

## Pendiente

- **Coordenadas de cada dirección**, para que el despachador trabaje con pedidos reales. Hoy las direcciones no traen latitud ni longitud.
- **App del repartidor y del surtidor**, que les muestre su desglose y su garantía.
- **Cobro con Orkesta**, que cobra la cuota cotizada.
- **Revisión con un abogado laboral antes del primer turno.** El variable siempre va encima del salario mínimo y con IMSS. La reforma de 2025 sobre plataformas obliga a explicarle al repartidor cómo decide el algoritmo.
