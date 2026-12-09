# Referidos de 100030

<!-- RLR · Ricardo López Reyero -->

**En vivo:** cada ficha de https://100030.capitaltorreon.com tiene su botón de compartir · panel de la casa en [/referidos](https://100030.capitaltorreon.com/referidos) (entra con CapitalTorreon; solo los correos del secreto `ADMINS`).

## La idea

Cada persona tiene **un código de 6 letras** (por ejemplo `K7QM3X`). Toda liga que comparte desde la tienda lo lleva:

- Un producto: `https://100030.capitaltorreon.com/p/8-jitomate-saladet?r=K7QM3X`: abre la ficha de ese producto, y en WhatsApp se ve su foto, su nombre y su precio.
- La tienda: `https://100030.capitaltorreon.com/?r=K7QM3X` (botón «Invitar a 100030» en Mi cuenta → Invita).

Quien llega por una liga queda **ligado a ese código durante 30 días**. Gana el primer código que lo trajo, aunque después abra la liga de otra persona. Si pide en ese tiempo, el pedido cuenta para quien lo invitó. Nadie se refiere a sí mismo: tu propio código no cuenta en tus pedidos.

## Lo que se registra (src/referidos.js · Durable Object `Referidos`)

| Qué | Cuándo |
|---|---|
| Código de la persona (con su cuenta de CapitalTorreon si entró; si no, solo en su equipo hasta que entre) | La primera vez que comparte |
| Visita: quién invitó, quién llegó (su cuenta si la tiene, o un identificador anónimo del equipo), qué productos abrió y cuántas veces volvió | Cada vez que alguien abre una liga con código |
| Pedido referido: folio, total, quién invitó y quién compró, y si fue su primer pedido | Al pedir dentro de los 30 días |

- **Quien invita** ve en Mi cuenta → Invita: su código, cuántas personas llegaron por su liga, sus pedidos y el total de compras, con el nombre de pila de cada quien (nunca correos ajenos).
- **La casa** ve en /referidos quién invitó a quién, con nombre y correo cuando tienen cuenta, qué productos vieron y qué compraron.

## Premios (propuesta, apagados)

En `publico/tienda.json` → `referidos.premios` (hoy `activo: false`):

- **Quien llega:** envío gratis en su primer pedido.
- **Quien invita:** $50 de saldo por cada persona que haga su primer pedido.

Se prenden con `activo: true` cuando el cobro sea real (Orkesta). El registro ya marca qué pedido fue el **primero** de cada persona referida, así que se puede pagar el saldo hacia atrás desde el primer día.

## Ajustes

- Días de vigencia: `referidos.vigenciaDias` en `publico/tienda.json`.
- Las ligas sin código siguen funcionando: abren el producto y no atribuyen a nadie.
