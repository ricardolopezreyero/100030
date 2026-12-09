# 100030 · Mil productos, en tu casa en 30 minutos

**En vivo:** https://100030.capitaltorreon.com

<!-- RLR · Ricardo López Reyero -->

**Bodega: plano y necesidades** → [docs/bodega/index.html](docs/bodega/index.html) · [página publicada](https://claude.ai/artifact/WT7DHjZ6UeZkkio7SqjsJV)

**Trabaja con nosotros** → [/trabaja](https://100030.capitaltorreon.com/trabaja/) · [bodega](https://100030.capitaltorreon.com/trabaja/bodega) · [reparto](https://100030.capitaltorreon.com/trabaja/reparto) · solicitudes en [/solicitudes](https://100030.capitaltorreon.com/solicitudes) (entra con CapitalTorreon; solo los correos del secreto `ADMINS`). Datos al Registro, currículum al bucket R2 `super-100030-solicitudes`. Textos y montos: `herramientas/trabaja.py`; tarjetas de WhatsApp: `herramientas/og-trabaja.html`.

**Compartir y referidos** → cada producto tiene su liga `/p/<id>-nombre?r=CODIGO` con tarjeta de WhatsApp (foto, precio). Cada persona tiene un código de 6 letras (pestaña «Invita» en Mi cuenta); primer toque gana por 30 días. Plan: [docs/referidos.md](docs/referidos.md) · quién refirió a quién: [/referidos](https://100030.capitaltorreon.com/referidos) (solo `ADMINS`) · código: `src/referidos.js`.

**Fotos** → motor en `herramientas/fotos/` (ver abajo) · créditos y licencias: [/creditos](https://100030.capitaltorreon.com/creditos)

**Acomodo de la tienda** → [docs/acomodo.md](docs/acomodo.md): «⭐ Lo más pedido» según la hora, pasillos por cómo se compra en 30 min, lo que más rota primero; lo que piden y no tenemos se ve en [/referidos](https://100030.capitaltorreon.com/referidos)

**Motor de despacho, precios y pagos** → [docs/motor.md](docs/motor.md) · [simulador](https://claude.ai/artifact/9JLKtXbCxvmbL2WpiLG5z2) · `src/motor/` · `npm run probar`

Un súper de **exactamente 1,000 productos**: los de más rotación en casa, de muy buenas marcas, siempre en las mismas presentaciones y a muy buenos precios. Entras, dictas lo que necesitas y llega en 30 minutos.

## Qué hace

- **Catálogo de 1,000** en 42 pasillos, con «⭐ Lo más pedido» primero (cambia con la hora) y los pasillos en el orden en que se compra en 30 minutos: fresco de diario, lo que se pide «ya», lo que se acaba en casa, la despensa y lo de vez en cuando. Dentro de cada pasillo, lo que más rota arriba.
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
| Fotos | `publico/fotos/<id>.jpg` (1000 × 1000, ficha y WhatsApp) y `publico/fotos/m/<id>.webp` (360, tarjetas); sin foto, la tarjeta muestra su ícono. Para quitar una foto que no es: `python3 herramientas/fotos/vetar.py <id>` y `./motor.sh` |
| Premios de referidos (hoy apagados) | `referidos.premios` en `publico/tienda.json` |
| Bodega: zona, ubicación fija («3-E-07-2», «R-08-3»), contenedor, medidas (cm) y peso (g) de cada producto | `herramientas/catalogo.py` (`zona_de`) y columnas del CSV; hoy solo la zona está llena |
| Orden de pasillos en la tienda (los ids no cambian) | `ORDEN_VISTA` en `herramientas/catalogo.py` → `npm run catalogo` |
| Rotación estimada por producto (orden dentro de cada pasillo y «Lo más pedido») | `python3 herramientas/acomodo/rotacion.py` → `datos/rotacion.json` |
| Listas inteligentes, complementos | `LISTAS_CASA` y `COMPLEMENTOS` en `publico/app.js` |

## Cobro (pendiente)

El pago es de demostración. El punto de integración está marcado en `crearPedido()` de `publico/app.js`: ahí se pedirá la liga de pago a **Cobro SuperLeads** (motor **Orkesta Pay**) y el pedido se creará al confirmarse el pago.

## Bodega (personas hoy, robots 24 h después)

Cada producto ya trae su **zona** (bultos, limpieza, seco, farmacia, alcohol, frutas y verduras, frío, congelado) y los campos vacíos de **ubicación fija, contenedor, medidas y peso**, para llenarlos al montar la bodega sin migrar nada. Cada pedido guarda su **lista de surtido** en el orden del recorrido: bultos → bloque seco (limpieza, seco, farmacia y alcohol como una sola parada) → frutas y verduras → frío → congelado. Dentro de cada parada va por ubicación cuando exista; mientras no, el bloque seco sigue el orden de pasillos del plano: pasillo 1 (hogar, mascotas, ferretería, papel, cocina, papelería, jardín, deporte, limpieza y lavandería) → pasillo 2 (higiene, bucal, piel y sol, femenino, bebés, farmacia, vitaminas, alcohol, dulces, botanas) → pasillo 3 (abarrotes) → fila G (bebidas, bebidas vegetales, frutos secos, pan y tortillas).

## Motor de fotos

`cd herramientas/fotos && ./motor.sh` (cada paso guarda lo hecho y retoma donde se quedó):

1. **DeepSeek** escribe cómo buscar cada producto y cómo se ve («raw beef sirloin steak»), en lotes de 40 (`consultas.py`, `visual.py`), a través del Worker temporal `motor-fotos-100030` (la llave vive en la bóveda; el Worker pide `x-clave` = `herramientas/fotos/.clave`, que no se sube).
2. **Candidatas**: ~16 por producto de Openverse (solo licencias que permiten uso comercial y modificación), Open Food Facts (empacados) y Wikimedia Commons cuando no limita (`candidatas.py`; `segunda.py` busca otra vez las flojas; `tercera.py` busca en Commons, en serie, las que siguen sin foto). Openverse sin cuenta: ~1,000 consultas al día.
3. **Evaluar**: DeepSeek califica si el título es el producto (lotes de 8); en la Mac se mide fondo blanco, nitidez, resolución y proporción; **CLIP** (`vision.py`, venv `.venv-fotos`) confirma que la imagen ES el producto y no un platillo, una persona, un anaquel o un dibujo. Gana la más segura con el fondo más blanco. Si ninguna pasa, entra un **segundo nivel** más flexible («una foto normal» que sí sea el producto), que también se revisa a ojo.
4. **Revisión a ojo**: `python3 hoja.py 0 64 hoja.jpg` arma hojas de contacto; `vetar.py <id>` quita la elegida y sus copias; `vetar.py --todas <id>` deja el producto sin foto hasta la próxima búsqueda (`datos/fotos/vetadas.json`).
5. **Armar**: 1000 × 1000 sobre blanco + 360 webp + `publico/fotos/creditos.json` (autor, licencia, liga) para la página de créditos.
6. **Relleno** (`relleno.py`): ningún producto se queda en blanco. Los que no tienen foto aprobada llevan una tarjeta **amarilla clara** con el emoji que lo dibuja (DeepSeek lo escoge, `datos/fotos/emojis.json`) y su nombre; la lista queda en `publico/fotos/relleno.json`. El amarillo avisa que ahí falta foto real.

Son fotos **representativas**, no de la marca exacta; cuando haya marcas y fotos propias, se reemplazan en `publico/fotos/` con el mismo nombre.

## Piezas

- Worker `super-100030` (cuenta CapitalTorreon `93695b…`), dominio `100030.capitaltorreon.com`.
- Durable Objects: `Sala` (un carrito compartido por código, se borra a los 7 días), `Registro` (pedidos sin datos de tarjeta y avisos de ciudad) y `Referidos` (códigos, visitas y pedidos atribuidos; nombres solo de pila).
- Login: `login.capitaltorreon.com/login.js` con `data-prefs` = `c30_carrito, c30_dirs, c30_fact, c30_listas, c30_pedidos, c30_ajustes, c30_ref`. Ver «El camino del login» en el repo `login-capitaltorreon`.

## Trabajar

```bash
npm install
npm run dev          # http://localhost:8830
npm run revisar      # 1,000 exactos, precios y nombres de listas
npm run desplegar    # revisa y publica
```
