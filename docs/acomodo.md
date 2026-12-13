# Acomodo de la tienda y modelo de negocio · revisión 9-dic-2026

<!-- RLR · Ricardo López Reyero -->

Pregunta de Ricardo: ¿hay una mejor forma de acomodar los 1,000 productos para que se vayan más rápido?

**Base de los números.** Todavía no hay pedidos reales suficientes, así que la rotación es una **estimación** por producto: veces al mes que lo pide un hogar, urgencia, hora fuerte y margen típico en México. DeepSeek la hizo en lotes de 40 (`herramientas/acomodo/rotacion.py` → `datos/rotacion.json`). En cuanto haya pedidos, se reemplaza con lo real.

## Lo que encontré

1. **Pocos productos mueven casi todo.** Los 24 que más rotan son ~17 % de lo que se pide, los 100 primeros ~37 % y los 500 primeros ~81 %. Pero la tienda arrancaba con 42 pasillos en orden de categoría, sin una vitrina de lo que más se pide.
2. **Lo que más vende y más urge estaba hasta abajo.**

   | Pasillo | Lugar antes | Por qué sube |
   |---|---|---|
   | Bebés y niños | 35 | 3.º en ganancia; urgencia alta (pañales, fórmula) |
   | Botiquín y farmacia | 36 | El de más urgencia de los 42 |
   | Vinos, cervezas y licores | 26 | ~6 % de la venta; se pide «ya», sobre todo de noche |
   | Mascotas | 38 | ~4.5 % de la venta; croquetas con buen ticket |
   | Hierbas frescas y chiles | 18 | 7.º en pedidos; va junto con las verduras |
   | Limpieza del hogar | 27 | 11.º en pedidos |

   Y arriba estaban pasillos que se piden poco: Bebidas vegetales (42.º en pedidos, lugar 21), Aceites (37.º, lugar 15) y Especias (26.º, lugar 17).
3. **Dentro de cada pasillo**, el orden era «nunca falta» y luego el de la lista original. Ahora lo primero es lo que más rota.
4. **No sabíamos qué nos piden y no tenemos.** El buscador, el dictado y la foto de lista decían «No lo tenemos», pero no se anotaba en ningún lado. Esa es la mejor fuente para decidir qué entra a los 1,000.
5. **La cola casi no deja.** Los 100 productos que menos ganancia dejan suman ~2 % de la ganancia estimada. Son especias raras, endulzantes especiales, bebidas vegetales, tés, jardín y aparatos de salud. Cada lugar de los 1,000 tiene que ganarse su lugar.

## Lo que ya cambié (en la tienda)

- **«⭐ Lo más pedido»** es el primer pasillo y el primer chip. Son los 24 que más rotan, pesados por la hora:
  - En la mañana sube el desayuno (bolillo, leche, huevo).
  - En la tarde sube la comida (tortilla, carne, verdura).
  - En la noche suben la cerveza, el hielo y la botana.

  Hay máximo 5 por pasillo, para que no sea pura fruta. Es un pasillo más, con el mismo diseño, no un anuncio.
- **Nuevo orden de pasillos**, por cómo compra la gente en una app de 30 minutos:
  1. Canasta fresca de diario: frutas, verduras, hierbas y chiles, pan y tortillas, huevo y lácteos, quesos, carnes, salchichonería, pescados.
  2. Lo que se pide «ya»: bebidas, cerveza y licores, botanas, dulces, comida lista, congelados.
  3. Lo que se acaba en casa: bebés, farmacia, limpieza, papel, lavandería, higiene, femenino, bucal, mascotas.
  4. La despensa planeada: salsas, arroz, leguminosas, latas, desayuno, café, aceites, especias, harinas, frutos secos, bebidas vegetales.
  5. Lo de vez en cuando: vitaminas, piel y sol, cocina, ferretería, papelería, jardín, deporte.
- **Dentro de cada pasillo, lo que más rota primero.** Esto también ayuda al buscador y al dictado: cuando hay empate, gana lo que más se pide.
- **«Lo que piden y no tenemos»** queda anotado. Solo se guarda el texto y cuántas veces, nunca quién. Sale de:
  - el buscador, cuando la persona deja de escribir;
  - el dictado;
  - la foto de lista.

  Se ve en el panel `/referidos`, con la misma cuenta de la casa (`ADMINS`).
- **Los números de producto no cambiaron**, porque de ellos dependen las fotos, las ligas compartidas, los carritos y los pedidos. Solo cambió el orden en que se ven: `ORDEN_VISTA` en `herramientas/catalogo.py` y los campos `rotacion` y `hora` en `catalogo.json`.

## Recomendaciones de modelo (no aplicadas, para decidir)

1. **Cambio mensual de 20 a 50 productos.** Salen los de la cola que menos dejan y entran los que más aparecen en «Lo que piden y no tenemos». Siempre quedan 1,000 exactos. Así el catálogo se ajusta a Torreón y no a una lista de escritorio.
2. **Marcas.** Hoy la columna está vacía. La gente busca y dicta por marca («Lala», «Bimbo», «Coca»). Poner la marca de cada uno es lo que más sube la confianza y el hallazgo después de las fotos.
3. **Pedido chico.** Con los números del motor, la contribución de un pedido de $200 con cuota de $39 es de unos $25 a $30. Uno de $450 deja unos $65 a $70, y uno de $599 con envío gratis unos $55 a $60, antes de renta y gastos fijos. Ambos son estimados, con margen del 25 %. Conviene un cargo de pedido chico abajo de $149, o un pedido mínimo, para que el reparto no salga en pérdida.
4. **Rotación real.** En cuanto haya ~200 pedidos, «Lo más pedido» y el orden dentro de cada pasillo deben salir de lo que de verdad se vendió en la semana, no de la estimación. Los pedidos ya se guardan en el `Registro`.
5. **Hondura donde rota.** En lo que más se mueve (agua, refresco, cerveza, hielo, huevo, tortilla, pañales), conviene tener dos presentaciones: la chica para «ya» y la grande para la semana. Esos lugares se pueden sacar de la cola.

## Archivos

- `herramientas/acomodo/rotacion.py` → `datos/rotacion.json` (estimación por producto: `f` veces/mes, `u` urgencia, `h` hora, `g` margen %).
- `herramientas/catalogo.py`: `ORDEN_VISTA` y orden por rotación; el CSV trae «Rotación estimada» y «Hora fuerte».
- `publico/app.js`: `masPedido()`, chip y pasillo «Lo más pedido», `anotarFalta()`.
- `src/index.js`: `/api/falta` (POST anota, GET solo la casa) y `Registro.falta/faltas`; `src/listafoto.js` anota lo que la foto no encontró.

## Auditoría externa · GPT Astra 6.3 (12-dic-2026)

Ver `docs/auditoria-astra-2026-12-12.md`: 142 productos cambiados (cola de vitaminas, ferretería, deporte, jardín y gourmet → huevo, lácteos, salchichonería, refrescos, toallas femeninas, pañales, mascotas, botanas), 711 marcas y el surtido con la fila G al regreso de frutas y verduras.
