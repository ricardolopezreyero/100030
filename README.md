# 100030 · Mil productos, en tu casa en 30 minutos

**En vivo:** https://100030.capitaltorreon.com

<!-- RLR · Ricardo López Reyero -->

**Bodega: plano y necesidades** → [docs/bodega/index.html](docs/bodega/index.html) · [página publicada](https://claude.ai/artifact/WT7DHjZ6UeZkkio7SqjsJV)

**Trabaja con nosotros** → [/trabaja](https://100030.capitaltorreon.com/trabaja/) · [bodega](https://100030.capitaltorreon.com/trabaja/bodega) · [reparto](https://100030.capitaltorreon.com/trabaja/reparto) · solicitudes en [/solicitudes](https://100030.capitaltorreon.com/solicitudes) (entra con CapitalTorreon; solo los correos del secreto `ADMINS`). Datos al Registro, currículum al bucket R2 `super-100030-solicitudes`. Textos y montos: `herramientas/trabaja.py`; tarjetas de WhatsApp: `herramientas/og-trabaja.html`.

**Motor de despacho, precios y pagos** → [docs/motor.md](docs/motor.md) · [simulador](https://claude.ai/artifact/9JLKtXbCxvmbL2WpiLG5z2) · `src/motor/` · `npm run probar`

Un súper de **exactamente 1,000 productos**: los de más rotación en casa, de muy buenas marcas, siempre en las mismas presentaciones y a muy buenos precios. Entras, dictas lo que necesitas y llega en 30 minutos.

## Qué hace

- **Catálogo de 1,000** en 42 pasillos, ordenados para llegar con el menor número de toques: lo que más se compra primero y, dentro de cada pasillo, lo que «nunca debe faltar» arriba.
- **Dictado de listas** (voz en español de México, o el micrófono del teclado): «dos kilos de plátano, leche deslactosada, huevo de 30 y tortillas» → propone cada producto con su cantidad y se agrega todo de un toque. Entiende kilos, medios kilos, docenas, presentaciones («papel de 12 rollos») y nombres con número («pañales etapa 4»).
- **Listas inteligentes** precargadas (Despensa de la semana, Desayuno, Carne asada, Lunch escolar, Limpieza del mes, Bebé, Botiquín, Reunión, Perro, Gato, Para vivir más y mejor), **Lo de siempre** (sale de tus pedidos) y tus propias listas.
- **Carrito que invita a más**: «¿Se te olvidó?» con complementos, lo de siempre y lo básico; barra para el envío gratis; y **carrito compartido**: mandas una liga por WhatsApp y otras personas agregan al mismo carrito, en vivo.
- **Direcciones** solo en ciudades habilitadas; las demás dicen «Próximamente» y piden un «avísame».
- **Datos de facturación** (RFC, razón social, régimen, CP fiscal, uso del CFDI, correo).
- **Pago de demostración**: solo acepta la tarjeta de prueba 4242 4242 4242 4242; nada de la tarjeta sale del navegador. Luego, seguimiento de 30 minutos (Recibido → Surtiendo → En camino → Entregado).
- **Login de CapitalTorreon** (login.capitaltorreon.com): todo funciona sin cuenta; con cuenta, direcciones, facturación, listas, pedidos y carrito viajan a cualquier equipo.
- App instalable desde el navegador, A−/A+, tarjeta de WhatsApp propia (también para las ligas de carrito compartido).

## Lo que se cambia seguido

| Qué | Dónde |
|---|---|
| Ciudades habilitadas, envío gratis desde, minutos | `publico/tienda.json` |
| Turnos de repartidores por hora y pedidos esperados (mueven la cuota de entrega) | `motor` en `publico/tienda.json` |
| Cuota, bono, pago de repartidor y surtidor, reglas de rutas | `src/motor/` (ver [docs/motor.md](docs/motor.md)) |
| Productos y precios | `herramientas/catalogo.py` → `npm run catalogo` (regenera `publico/catalogo.json` y `datos/catalogo-1000.csv`) |
| Marcas | columna `marca` del catálogo (hoy vacía) |
| Fotos | cada tarjeta espera `/fotos/<id>.jpg` de 1000 × 1000 (una sola foto por producto) |
| Bodega: zona, ubicación fija («3-E-07-2», «R-08-3»), contenedor, medidas (cm) y peso (g) de cada producto | `herramientas/catalogo.py` (`zona_de`) y columnas del CSV; hoy solo la zona está llena |
| Listas inteligentes, complementos | `LISTAS_CASA` y `COMPLEMENTOS` en `publico/app.js` |

## Cobro (pendiente)

El pago es de demostración. El punto de integración está marcado en `crearPedido()` de `publico/app.js`: ahí se pedirá la liga de pago a **Cobro SuperLeads** (motor **Orkesta Pay**) y el pedido se creará al confirmarse el pago.

## Bodega (personas hoy, robots 24 h después)

Cada producto ya trae su **zona** (bultos, limpieza, seco, farmacia, alcohol, frutas y verduras, frío, congelado) y los campos vacíos de **ubicación fija, contenedor, medidas y peso**, para llenarlos al montar la bodega sin migrar nada. Cada pedido guarda su **lista de surtido** en el orden del recorrido: bultos → bloque seco (limpieza, seco, farmacia y alcohol como una sola parada) → frutas y verduras → frío → congelado. Dentro de cada parada va por ubicación cuando exista; mientras no, el bloque seco sigue el orden de pasillos del plano: pasillo 1 (hogar, mascotas, ferretería, papel, cocina, papelería, jardín, deporte, limpieza y lavandería) → pasillo 2 (higiene, bucal, piel y sol, femenino, bebés, farmacia, vitaminas, alcohol, dulces, botanas) → pasillo 3 (abarrotes) → fila G (bebidas, bebidas vegetales, frutos secos, pan y tortillas).

## Piezas

- Worker `super-100030` (cuenta CapitalTorreon `93695b…`), dominio `100030.capitaltorreon.com`.
- Durable Objects: `Sala` (un carrito compartido por código, se borra a los 7 días) y `Registro` (pedidos sin datos de tarjeta y avisos de ciudad).
- Login: `login.capitaltorreon.com/login.js` con `data-prefs` = `c30_carrito, c30_dirs, c30_fact, c30_listas, c30_pedidos, c30_ajustes`. Ver «El camino del login» en el repo `login-capitaltorreon`.

## Trabajar

```bash
npm install
npm run dev          # http://localhost:8830
npm run revisar      # 1,000 exactos, precios y nombres de listas
npm run desplegar    # revisa y publica
```
