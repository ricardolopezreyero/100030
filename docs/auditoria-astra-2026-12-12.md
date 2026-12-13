<!-- RLR · Ricardo López Reyero -->

> Auditoría externa hecha por **GPT Astra 6.3** el 12-dic-2026, con el repositorio en solo lectura y búsqueda web. Claude revisó sus afirmaciones y aplicó los cambios (Commit de este día).
>
> **Qué se aplicó:** 142 de sus 143 cambios de producto (el *Kéfir natural* se quedó porque está en la lista «Para vivir más y mejor», y por eso no entró el *Yakult*). 711 marcas: 4 que no eran marca o eran dudosas se dejaron vacías. En la bodega, la fila G (pan, bebidas y frutos secos) ahora se recoge al volver de frutas y verduras (`listaDeSurtido` en `src/index.js`). El atún en sobre ya cae en seco.
>
> **Comprobado:** la ruta dibujada en el plano v2 mide 70.65 m, no 65. El catálogo tiene 16 bultos, 98 frescos y 148 refrigerados, contra los 36, 81 y 162 del plano. El plano cuenta aparte unos 20 frescos delicados que van en el frío.
>
> **Ojo:** las marcas, precios y frecuencias nuevas son estimaciones de Astra, no datos de caja. Hay que confirmar con el proveedor el código de barras y la presentación antes de comprar. Sus ids empezaban en 0; aquí ya están convertidos a 1–1000. Los cambios viven en `datos/cambios.json` y las marcas en `datos/marcas.json`.

# 100030 | Qué mover antes de abrir

**Auditoría externa · Torreón, Gómez Palacio y Lerdo · 12 de diciembre de 2026**

**Conservaría el local y las 40 góndolas. Cambiaría la ruta y 143 lugares del catálogo, no todos de golpe.** El primer problema es que el surtidor puede pasar dos veces frente al mismo pan. El segundo: hay presupuesto para una báscula de baño, pero no para ofrecer una docena de huevo blanco convencional, pañales de adulto o pan francés lagunero.

## Qué comprar y qué dejar ir

`cambios.json` contiene **143 bajas por 143 altas**. Quedan 857 referencias intactas, 1,000 en total y los mismos 42 pasillos. Cada baja corresponde al alta de la misma posición. Las primeras 34 son las que propongo mantener siempre disponibles, una vez validado el proveedor. Dos son correcciones de empaque: no se pierde el pan blanco ni el integral.

| Pasillo | Hoy → propuesta | Decisión |
|---|---:|---|
| Vitaminas y suplementos | 30 → 13 | Dejar multivitamínico y opciones simples; retirar espirulina, colágeno y fórmulas especializadas. |
| Ferretería y hogar básico | 34 → 18 | Conservar pilas, focos comunes y cables; retirar equipo durable o que exige modelo exacto. |
| Deporte / jardín, alberca y asador | 13 → 2 / 20 → 11 | Sacar accesorios de raqueta y alberca; proteger carbón, mezquite y sal. |
| Salchichonería | 12 → 18 | Sustituir paté, serrano y chorizo español; sumar jamón convencional y salchicha familiar. |
| Cuidado femenino | 8 → 14 | Diferenciar absorción, talla y uso nocturno; no sólo agregar marcas. |
| Huevo y lácteos / agua y bebidas | 33 → 40 / 33 → 45 | Docena, leche familiar, crema chica, agua de litro y cola familiar sin azúcar. |
| Comida lista / pescados y mariscos | 22 → 16 / 20 → 14 | Menos charolas armadas y filetes especializados; más conservas y comidas sencillas. |

**La prueba es si se completa la comida.** Para el lonche: francés local, jamón Virginia, panela chica y jalapeño. Para la asada: mantener aguja, diezmillo, cebollita, hielo de 2 y 5 kg; agregar arrachera marinada, salchicha de 800 g, frijoles charros y mineral familiar. Para la noche: pañales de 14 piezas, toallas extralargas y sobres de alimento para mascotas. No agregaría tabaco: no completa estas compras y exige otro control de entrega.

Retiraría granada, higo, tuna y calabaza de Castilla por la dificultad de sostener oferta uniforme. No convertiría la cosecha de una variedad en promesa anual: para mango y mandarina, exigir continuidad antes de anunciarlos como permanentes. No agrego medicamentos. Retiro la crema antibiótica, la de hidrocortisona y el antigripal infantil sin fórmula precisa. No habilitar ningún medicamento restante sin verificar presentación, condición de venta sin receta y autorización aplicable.

### Cuánto confiar en el pronóstico

En `datos/catalogo-1000.csv` y `datos/rotacion.json`, los primeros 100 por frecuencia suman 37.1% del total. **135 de las 143 bajas** tienen frecuencia estimada de hasta 0.5 al mes. Pero todas las frecuencias suman 753.45 al mes por hogar; incluso el refresco de lima-limón iguala a la tortilla con 8. Úsenlas como ponderadores, no como ventas ni cantidades a comprar.

Las bajas suman 39.05 puntos de frecuencia y las altas 89.10, según mis supuestos. **Hay un costo:** al multiplicar frecuencia × precio × margen bruto, los lugares cambiados pasan de 1,472 a 730 puntos de margen; el índice del catálogo completo baja aproximadamente 5.6%. No son pesos ganados ni perdidos. Los suplementos caros pesan mucho en ese cálculo. Para justificar el cambio deben mejorar los pedidos completos, la recompra o la merma.

Probaría primero las 34 altas prioritarias, revisando aparte las bajas sanitarias desde el inicio. Después de 200 pedidos, comparar búsquedas sin resultado, faltantes, merma y margen por pedido después de surtido y reparto (`docs/acomodo.md`, `docs/motor.md`). No rotar por calendario ni confundir ventas trasladadas del paquete grande al chico con demanda nueva.

### Marcas y precios

Hay **573 sugerencias para productos que se conservan**. [Worldpanel, Brand Footprint México 2026](https://es.worldpanelbynumerator.com/insights/brand-footprint-mexico-2026-marcas-mas-elegidas) ubica a Coca-Cola, Lala y Bimbo al frente por elecciones de hogares en 2025. No prueba liderazgo por gramaje ni por ciudad. Las demás marcas son propuestas de compra, no un ranking. Confirmar código de barras, tamaño y abasto; no publicar una marca hasta tenerla. Para tortilla y lechuga se indica suministro local o sin marca.

Precios objetivo en MXN, estimados para diciembre. Ejemplos de referencia en línea → propuesta, sin exigir promoción ni asumir sucursal lagunera:

| Referencia | Precio visto → objetivo |
|---|---:|
| [Walmart, pan blanco 350 / 620 g](https://www.walmart.com.mx/content/abarrotes/120005) | $36 → $35 / $58 → $56 |
| [H‑E‑B, leche entera 1.8 L](https://www.heb.com.mx/2404?map=productClusterIds) | $52.90 → $51 |
| [H‑E‑B, jamón Virginia 290 g](https://www.heb.com.mx/salchichoneria/carnes-frias/jamones) / [salchicha para asar 800 g](https://www.heb.com.mx/carnes/embutidos?map=c%2Cc) | $59 → $57 / $83.90 → $81 |
| [H‑E‑B, cola sin azúcar 2.5 L](https://www.heb.com.mx/bebidas/refrescos?map=c%2Cc) / [toalla ultradelgada 12 piezas](https://www.heb.com.mx/cuidado-personal-y-belleza/higiene-femenina/toallas-femeninas) | $49.50 → $48 / $39 → $37 |
| [H‑E‑B, pañal adulto grande 10 piezas](https://www.heb.com.mx/farmacia/incontinencia?page=2) / [frijoles charros 560 g](https://www.heb.com.mx/arroz-frijol-y-semillas/frijol?page=3) | $185 → $179 / $25.90 → $25 |

Para el francés, [El Sol de La Laguna](https://oem.com.mx/elsoldelalaguna/local/el-frio-aumenta-las-ventas-y-el-precio-del-pan-en-torreon-27994268) reportó $13 y [Vanguardia](https://vanguardia.com.mx/coahuila/torreon/mes-patrio-eleva-hasta-40-ventas-de-pan-frances-en-torreon-EH23537012), $15. Probar $12 si el costo lo permite. Antes de comprar, cotizar el mismo empaque en dos tiendas de cada ciudad. Ningún precio, margen, hora o frecuencia nuevos es dato de caja.

## Bodega: quitar vueltas, no pasillos

El plano v2 (`docs/bodega/index.html`) dice 65 m. Sumando los segmentos de `ruta` en decímetros resultan **70.65 m**; el último cruza el muro en vez del vano. Tampoco hay una sola ubicación capturada. El plano cuenta 36 bultos, 81 frescos, 162 refrigerados y 42 artículos por kilo; el CSV trae **16, 98, 148 y 47**, respectivamente. No comprar contenedores por esos conteos del plano.

En `src/index.js`, `listaDeSurtido` empata limpieza, seco, farmacia y alcohol. Sin ubicaciones pasa por G antes de frutas, aunque G está frente al frío. **Recoger G al volver de fruta, intercalado por puerta**, y saltarse pasillos innecesarios. Destinar los tres módulos dobles próximos a cierre a básicos: B papel, C higiene, D botana, E–F despensa, G pan. Son hasta 72 posiciones: 6 caras × 4 repisas activas × 3 cajas. En toda la tienda son 840 teóricas, no 900 activas; las reglas actuales arrojan 719 referencias de anaquel tras los cambios. Medir volumen antes de asignar dobles frentes.

**Ejemplo reproducible, no promedio.** Agua 10 L, papel de 4 rollos, pasta dental, arroz, tortilla, plátano, leche y edamame. Simulación a 1 m/s, 8 s por artículo y 40 s de cierre. Para 12 y 15 se agregan artículos en las mismas paradas, sin filas ni pesaje adicional.

| Ruta | Metros | 8 artículos | 12 | 15 |
|---|---:|---:|---:|---:|
| Orden actual, zigzag completo | 92.8 | 3:17 | 3:49 | 4:13 |
| G al regreso | 74.6 | 2:59 | 3:31 | 3:55 |
| Además, básicos al frente | 56.6 | 2:41 | 3:13 | 3:37 |

Cuenta en metros sobre el dibujo, desde arriba a la izquierda: cierre a bultos y primer pasillo 6.7; tres largos de 11.2 entre x=3 y 14.2, más 6.8 transversales; fruta, frío y puerto 27.5 por el vano y=3.9. Ir antes por tortilla añade 2 × (12.1 − 3). Dos entradas cortas de 1.1 ida y vuelta sustituyen dos largos. Con 15 artículos quedan sólo 23 s de holgura. Cronometrar ambas rutas y exigir que 90% quede debajo de cuatro minutos por tamaño.

Conservar 15 puertas frías y 3 congeladas, crudos abajo y separados, congelado al final e hielo en cierre. Bultos abajo, químicos aparte. Cerveza de 12 y 24 latas figura como bulto: exigir control de acceso, permiso, horario y edad independientemente del peso. Botiquín bajo control separado. Para robots, primero registrar medidas, peso, caja y ubicación; después probar un carro en seco sin bloquear los cruces de 1.2 m.

**Antes de importar:** el JSON solicitado usa id = SKU − 1. `herramientas/catalogo.py` y `rotacion.json` usan 1–1,000. Sumar uno a cada id de baja y clave de marca, cotejar nombre y presentación original y pasar también la marca y rotación de cada alta. No reasignar carritos, fotos ni pedidos históricos al producto nuevo. Revisar la zona por etiqueta: el atún en sobre cae erróneamente en frío.
