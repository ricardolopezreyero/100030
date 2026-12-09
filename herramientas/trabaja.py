# RLR · 100030 · genera las páginas para trabajar con nosotros (publico/trabaja/*.html). Ricardo López Reyero.
# Uso: python3 -I herramientas/trabaja.py   ·   Los montos salen del motor (src/motor/pago.js): si cambian allá, cámbialos aquí.
import json, pathlib
RAIZ = pathlib.Path(__file__).resolve().parent.parent / "publico" / "trabaja"
SITIO = "https://100030.capitaltorreon.com"
V = "1"

def cabeza(titulo, desc, ruta, og, alt, extra=""):
    return f"""<!DOCTYPE html>
<!-- RLR · 100030 · Trabaja con nosotros · CapitalTorreon · Ricardo López Reyero -->
<html lang="es-MX">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{titulo}</title>
<meta name="description" content="{desc}">
<meta name="author" content="Ricardo López Reyero">
<meta name="rev" content="181218">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/icono-192.png" type="image/png">
<link rel="apple-touch-icon" href="/icono-180.png">
<link rel="canonical" href="{SITIO}{ruta}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="100030 · CapitalTorreon">
<meta property="og:locale" content="es_MX">
<meta property="og:title" content="{titulo}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{SITIO}{ruta}">
<meta property="og:image" content="{SITIO}/trabaja/{og}?v={V}">
<meta property="og:image:secure_url" content="{SITIO}/trabaja/{og}?v={V}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{alt}">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/trabaja/trabaja.css?v={V}">
{extra}</head>
<body>
"""

def menu(actual):
    items = [("/trabaja/", "Trabaja con nosotros", "inicio"), ("/trabaja/bodega", "Bodega", "bodega"), ("/trabaja/reparto", "Reparto", "reparto")]
    ligas = "".join(f'<a href="{u}"{" aria-current=page" if k == actual else ""}>{t}</a>' for u, t, k in items)
    return f"""<header class="cab"><div class="envol"><a class="logo" href="/" aria-label="100030, ir a la tienda">1000<i>30</i></a><nav aria-label="Puestos">{ligas}</nav></div></header>
"""

PIE = """<footer class="pie"><div class="envol"><p><b>100030</b> · Mil productos, en tu casa en 30 minutos. Torreón, Gómez Palacio y Lerdo. Un servicio de CapitalTorreon.</p><p><a href="/">Ir a la tienda</a> · <a href="/trabaja/">Trabaja con nosotros</a></p></div></footer>
<script src="/trabaja/trabaja.js?v=""" + V + """" defer></script>
</body>
</html>
"""

def forma(puesto, nombre_puesto):
    return f"""<form class="forma" id="solicitud" action="/api/solicitud" method="post" enctype="multipart/form-data" aria-label="Solicitud para {nombre_puesto}" novalidate>
<input type="hidden" name="puesto" value="{puesto}">
<div class="campo"><label for="nombre">Nombre completo</label><input id="nombre" name="nombre" autocomplete="name" required maxlength="80" placeholder="Nombre y apellidos"></div>
<div class="campo"><label for="correo">Correo</label><input id="correo" name="correo" type="email" autocomplete="email" inputmode="email" required maxlength="120" placeholder="tu@correo.com"></div>
<div class="campo"><label for="celular">Celular (WhatsApp)</label><input id="celular" name="celular" type="tel" autocomplete="tel-national" inputmode="tel" required maxlength="18" placeholder="871 123 4567"><small>10 dígitos. Por aquí te escribimos.</small></div>
<div class="campo"><label for="cv">Currículum</label><input id="cv" name="cv" type="file" required accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.heic,.webp,application/pdf,image/*"><small>PDF, Word o una foto clara. Hasta 5 MB.</small></div>
<button class="btn" type="submit">Enviar mi solicitud</button>
<p class="aviso">Los cuatro datos son obligatorios. Los usamos solo para revisar tu solicitud y contactarte; no se venden ni se comparten. Si quieres que borremos tus datos, pídelo cuando te contactemos.</p>
</form>
"""

def jobposting(titulo, desc, ruta):
    d = {"@context": "https://schema.org", "@type": "JobPosting", "title": titulo, "description": desc, "datePosted": "2026-12-09",
         "employmentType": ["FULL_TIME", "PART_TIME"], "directApply": True, "url": SITIO + ruta,
         "hiringOrganization": {"@type": "Organization", "name": "100030 · CapitalTorreon", "sameAs": SITIO},
         "jobLocation": {"@type": "Place", "address": {"@type": "PostalAddress", "addressLocality": "Torreón", "addressRegion": "Coahuila", "addressCountry": "MX"}},
         "potentialAction": {"@type": "ApplyAction", "target": {"@type": "EntryPoint", "urlTemplate": SITIO + ruta + "#solicitud", "httpMethod": "POST", "encodingType": "multipart/form-data"}}}
    return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + "</script>\n"

JUSTO = """<section class="banda gris"><div class="envol dos">
<div><h2>Un modelo justo: aquí ganamos todos</h2>
<p>El cliente recibe rápido y bien, y quien hace el trabajo gana más cuando hace más. Por eso pagamos poco fijo y <b>mucho variable</b>, siempre con un piso: nadie que cumpla su turno gana menos de lo justo.</p>
<p>Cuando hay más pedidos, pagamos más. El bono de hora pico sube <b>antes</b> de que falte gente, no después.</p></div>
<div><h2>Sabes por qué ganaste lo que ganaste</h2>
<p>En tu teléfono ves cada peso con su desglose: qué pedido, qué distancia, qué bono y por qué. Nada de cuentas escondidas.</p>
<p class="nota">Los montos de esta página son los de arranque. Te los confirmamos por escrito antes de tu primer turno, con prestaciones de ley.</p></div>
</div></section>
"""

def pagina_bodega():
    t = "Trabaja en la bodega de 100030: sueldo fijo y un variable que crece con tu esfuerzo"
    desc = "Surte y empaca pedidos en la bodega de 100030 en Torreón. Sueldo base con prestaciones más $0.80 por artículo y $6 por pedido, con bono de hora pico de hasta +60 %. Deja tus datos y tu currículum."
    h = cabeza("Bodega · Trabaja con 100030", desc, "/trabaja/bodega", "og-bodega.jpg", "Trabaja en la bodega de 100030: fijo más variable alto", jobposting("Surtido y empaque en bodega", desc, "/trabaja/bodega"))
    h += menu("bodega")
    h += """<main>
<section class="heroe"><div class="envol">
<span class="eti">📦 Bodega · Torreón</span>
<h1>Surte pedidos con nosotros: <em>sueldo fijo y un variable que crece</em> con tu esfuerzo</h1>
<p class="lead">En 100030 llevamos 1,000 productos a las casas en 30 minutos. Estamos formando el equipo de arranque de la bodega: quienes surten y empacan cada pedido para que salga completo, bien acomodado y a tiempo.</p>
<a class="btn" href="#aplicar">Quiero aplicar</a>
</div></section>
<section class="banda gris"><div class="envol">
<h2>Cómo ganas</h2>
<div class="gana">
<div class="fijo"><b>Sueldo base</b><span>Fijo, nunca menor al salario mínimo, con prestaciones de ley</span></div>
<div><b>$0.80</b><span>por cada artículo surtido sin errores</span></div>
<div><b>$6</b><span>por cada pedido cerrado</span></div>
<div><b>hasta +60 %</b><span>de bono sobre tu variable en horas pico</span></div>
</div>
<div class="ejemplo"><h3>Ejemplo: un pedido de 12 artículos</h3><table>
<tr><td>12 artículos × $0.80</td><td>$9.60</td></tr>
<tr><td>Pedido cerrado</td><td>$6.00</td></tr>
<tr class="tot"><td>Variable de ese pedido</td><td>$15.60</td></tr>
<tr><td>En hora pico (+60 %)</td><td>$24.96</td></tr>
</table><p class="nota" style="margin:8px 0 0">Esto es encima de tu sueldo base, pedido tras pedido.</p></div>
</div></section>
<section class="banda"><div class="envol">
<h2>Cómo es el trabajo</h2>
<ol class="pasos">
<li><b>Recorrido en orden.</b> La lista te lleva por la bodega en una sola vuelta: primero lo pesado, luego los pasillos, y al final lo frío y lo congelado.</li>
<li><b>Cada producto tiene su lugar.</b> La ubicación viene en la lista; no hay que buscar.</li>
<li><b>Empacas con cuidado.</b> Lo frío junto, lo delicado arriba, nada aplastado.</li>
<li><b>Entregas en la salida.</b> El repartidor ya está esperando; el pedido sale en minutos.</li>
</ol>
<p class="nota" style="margin-top:16px">Si un cliente reporta un error en un pedido, ese pedido no paga variable. Así cuidamos al cliente y al compañero que lo entrega.</p>
</div></section>
""" + JUSTO + """<section class="banda" id="aplicar"><div class="envol dos">
<div><h2>Déjanos tus datos</h2><p>Solo cuatro: nombre, correo, celular y tu currículum. Si tu perfil encaja, te escribimos por WhatsApp para platicar.</p>
<p><b>Lo que buscamos:</b> cuidado con el producto, orden, puntualidad y buena actitud cuando hay muchos pedidos.</p></div>
""" + forma("bodega", "bodega") + """</div></section>
</main>
""" + PIE
    return h

def pagina_reparto():
    t = "Reparte con 100030: un piso garantizado y un variable alto por cada pedido"
    desc = "Haz viajes y entrega pedidos de 100030 en Torreón. $22 por parada, $4 por km y 3 % del pedido, bono de hora pico de hasta +60 %, 100 % de tus propinas y ganancia mínima garantizada en tus turnos."
    h = cabeza("Reparto · Trabaja con 100030", desc, "/trabaja/reparto", "og-reparto.jpg", "Reparte con 100030: piso garantizado más variable alto", jobposting("Reparto de pedidos", desc, "/trabaja/reparto"))
    h += menu("reparto")
    h += """<main>
<section class="heroe"><div class="envol">
<span class="eti">🛵 Reparto · Torreón</span>
<h1>Reparte con nosotros: <em>un piso garantizado y un variable alto</em> por cada pedido</h1>
<p class="lead">En 100030 llevamos 1,000 productos a las casas en 30 minutos. Buscamos repartidores para hacer los viajes y mover producto de la bodega a cada casa, en rutas cortas y bien armadas.</p>
<a class="btn" href="#aplicar">Quiero aplicar</a>
</div></section>
<section class="banda gris"><div class="envol">
<h2>Cómo ganas</h2>
<div class="gana">
<div class="fijo"><b>Piso garantizado</b><span>Apartas tu turno y lo cumples: si lo que ganaste no llega al mínimo del turno, lo completamos</span></div>
<div><b>$22</b><span>por parada ($15 la segunda parada de la misma ruta)</span></div>
<div><b>$4</b><span>por kilómetro</span></div>
<div><b>3 %</b><span>del valor de cada pedido que entregas</span></div>
<div><b>hasta +60 %</b><span>de bono en horas pico</span></div>
<div><b>100 %</b><span>de tus propinas, completas</span></div>
</div>
<div class="ejemplo"><h3>Ejemplo: un pedido de $550 a 2.3 km</h3><table>
<tr><td>Parada</td><td>$22.00</td></tr>
<tr><td>2.3 km × $4</td><td>$9.20</td></tr>
<tr><td>3 % de $550</td><td>$16.50</td></tr>
<tr class="tot"><td>Por ese pedido</td><td>$47.70</td></tr>
<tr><td>En hora pico (+60 %)</td><td>$76.32</td></tr>
</table><p class="nota" style="margin:8px 0 0">Más tu propina, que es toda tuya.</p></div>
</div></section>
<section class="banda"><div class="envol">
<h2>Cómo funciona</h2>
<ol class="pasos">
<li><b>Apartas tus turnos</b> en la app. Los de hora pico pagan una ganancia mínima más alta.</li>
<li><b>Sales con 1 o 2 pedidos.</b> Nunca más de 2 en moto, y solo juntos si los dos llegan a tiempo.</li>
<li><b>Rutas cortas.</b> Entregamos dentro de unos 3.5 km de la bodega; la ruta ya viene armada.</li>
<li><b>Regresas a la bodega</b> y te formas para el siguiente. Sale primero quien lleva más tiempo esperando: el reparto es parejo.</li>
</ol>
<p class="nota" style="margin-top:16px">Los pedidos pesados (garrafones, bultos grandes) van en auto. La bodega se diseñó con una estación de descanso para repartidores, con bebedero y baño.</p>
</div></section>
""" + JUSTO + """<section class="banda" id="aplicar"><div class="envol dos">
<div><h2>Déjanos tus datos</h2><p>Solo cuatro: nombre, correo, celular y tu currículum. Si tu perfil encaja, te escribimos por WhatsApp para platicar.</p>
<p><b>Lo que buscamos:</b> puntualidad, manejo responsable, buen trato con el cliente y ganas de ganar más en las horas de más pedidos.</p></div>
""" + forma("reparto", "reparto") + """</div></section>
</main>
""" + PIE
    return h

def pagina_inicio():
    desc = "Trabaja en 100030, el súper de 1,000 productos en 30 minutos. Bodega o reparto: poco fijo, mucho variable y un piso garantizado. Aquí ganamos todos."
    h = cabeza("Trabaja con 100030 · Bodega y reparto", desc, "/trabaja/", "og-trabaja.jpg", "Trabaja con 100030: bodega y reparto")
    h += menu("inicio")
    h += """<main>
<section class="heroe"><div class="envol">
<span class="eti">Trabaja con nosotros · Torreón</span>
<h1>Aquí ganamos todos: <em>poco fijo, mucho variable</em> y un piso garantizado</h1>
<p class="lead">100030 lleva 1,000 productos a las casas en 30 minutos. Para cumplirlo necesitamos dos equipos: quienes surten la bodega y quienes hacen los viajes. Si te esfuerzas, ganas más.</p>
<div class="puestos">
<a class="puesto" href="/trabaja/bodega"><span class="ic">📦</span><b>Bodega</b><span>Surte y empaca pedidos. Sueldo base con prestaciones + $0.80 por artículo + $6 por pedido + bono de hora pico.</span><em>Ver y aplicar →</em></a>
<a class="puesto" href="/trabaja/reparto"><span class="ic">🛵</span><b>Reparto</b><span>Haz viajes y entrega. $22 por parada + $4 por km + 3 % del pedido + bono de hora pico + tus propinas, con piso garantizado.</span><em>Ver y aplicar →</em></a>
</div>
</div></section>
</main>
""" + JUSTO + PIE
    return h

def pagina_gracias():
    h = cabeza("Recibimos tu solicitud · 100030", "Gracias por aplicar a 100030.", "/trabaja/gracias", "og-trabaja.jpg", "Trabaja con 100030", '<meta name="robots" content="noindex">\n')
    h += menu("")
    h += """<main><section class="heroe"><div class="envol">
<div class="listo" role="status"><b>¡Recibimos tu solicitud!</b>Tu folio es <strong id="folio">—</strong>. Revisamos cada currículum con calma; si tu perfil encaja, te escribimos por WhatsApp al celular que nos dejaste.</div>
<p style="margin-top:18px"><a href="/trabaja/">Volver</a></p>
<script>document.getElementById("folio").textContent=(new URLSearchParams(location.search).get("folio")||"—").slice(0,20)</script>
</div></section></main>
""" + PIE
    return h

for nombre, html in [("index.html", pagina_inicio()), ("bodega.html", pagina_bodega()), ("reparto.html", pagina_reparto()), ("gracias.html", pagina_gracias())]:
    (RAIZ / nombre).write_text(html, encoding="utf-8")
print("✓ publico/trabaja: index, bodega, reparto, gracias")
