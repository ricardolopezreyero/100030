# RLR · 100030 · Ricardo López Reyero
# Arma el catálogo de exactamente 1,000 productos a partir de la lista base (datos/base-982.csv):
# quita los servicios del mostrador, agrega 30 productos de alta rotación y pone precio a mano a cada uno.
# Uso: python3 herramientas/catalogo.py   → publico/catalogo.json y datos/catalogo-1000.csv
import csv, json, os, re, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_k, _rev = "EYE", 181218  # RLR

# Precios en MXN, en el mismo orden de la lista base, pasillo por pasillo (escritos a mano, un poco abajo del súper).
P = {
 "Frutas": [24,49,52,22,34,12,29,32,29,39,45,19,49,45,59,62,62,39,49,52,55,9,35,25,55,32,35,69,29,29,26,89,45,75],
 "Verduras y hortalizas": [26,32,9,29,29,18,29,22,22,29,32,25,29,29,35,19,19,17,49,39,25,69,42,72,42,45,39,9,25,35,25,15,22,35,59,25,25,19,19,19,19,35,55,12,15],
 "Hierbas frescas y chiles": [8,8,9,15,9,15,15,12,12,12,11,15,45,15,29,35,35,19,39,12],
 "Frutos secos, semillas y fruta deshidratada": [119,189,79,99,119,89,32,99,129,135,29,49,29,45,35,129,29,39,69,55,79,35,75,59,22],
 "Leguminosas": [39,42,39,45,25,39,32,35,39,25,22,32,24,26,25,25,55,65,49,69],
 "Arroz, pastas y granos enteros": [32,39,65,75,65,39,79,29,69,55,49,45,29,19,25,19,25,45,9,39,45,10],
 "Pan y tortillas": [24,25,29,35,29,29,32,52,48,69,75,3,4,39,45,42,59,35,22,9,45,32],
 "Huevo y lácteos": [59,92,75,55,27,27,29,29,39,95,22,28,19,39,42,55,55,129,45,89,19,39,35,59,45,45,49,35,39],
 "Quesos": [72,69,85,89,95,85,69,39,79,69,59,65,79,32,65,55],
 "Carnes y aves": [129,89,69,55,139,75,95,95,99,189,179,129,189,179,129,105,125,59,129,59,39,45,89],
 "Pescados y mariscos": [189,85,159,149,145,79,165,159,219,45,99,89,89,19,32,29,35,59,59,49],
 "Salchichonería": [55,69,65,89,45,59,59,45,45,89,45],
 "Congelados": [35,39,39,32,32,45,75,55,49,39,99,89,85,79,69,99,129,89,35,18,79,75,89],
 "Enlatados y conservas": [9,32,29,15,59,22,19,22,18,25,29,39,45,49,55,69,75,45,69,89,49,39,49,39,45,45,45,49],
 "Aceites, vinagres y grasas": [129,229,599,139,119,79,45,89,59,18,69,55,49,35],
 "Salsas, aderezos y condimentos": [29,45,25,55,69,45,85,45,45,45,29,19,45,35,75,35,35,39,39,59,55,75,55,39,79,95,65,65,59,49,49,45,22,35,45,45,89],
 "Especias y sazonadores": [35,15,59,59,35,59,35,35,29,22,35,35,35,35,35,49,45,35,25,45,15,25,25,35,25,29,45,45,69,69,69,19],
 "Azúcar, endulzantes, harinas y repostería": [32,39,25,19,119,65,129,89,169,129,25,35,22,45,179,39,55,32,25,25,75,75,59,29,15,22],
 "Desayuno": [75,79,69,59,75,75,39,75,149,89,39,55,49,45,49,39,699,649,329],
 "Café, té e infusiones": [179,129,149,139,99,39,35,39,35,189,29,29,45,39,35,59,69,69,59,59],
 "Agua y bebidas": [39,29,14,9,89,29,15,19,15,22,59,25,25,22,49,45,39,35,29,35,59,19,42,19,32,32,32,22,59],
 "Bebidas vegetales": [49,52,49,39,45,49,35,45],
 "Vinos, cervezas y licores": [289,349,159,189,189,249,109,209,125,109,55,109,389,449,549,499,289,279,399,249,489,19,49,45],
 "Botanas y antojos": [35,35,49,45,35,42,45,55,45,69,35,35,39,35,49,19,39,45,39,22,25],
 "Chocolates y dulces": [49,59,39,45,149,19,29,29,35,29,45,49],
 "Comida lista y para llevar": [99,95,55,59,109,89,169,69,79,45,89,75,39,99,49,65,55,75,85,179,249,59],
 "Bebés y niños": [189,199,219,239,259,279,289,219,159,49,489,449,389,329,69,22,22,25,49,19,89,79,79,65,129,99,219,149,39,59],
 "Vitaminas y suplementos": [199,229,199,179,279,159,99,149,169,89,349,399,289,159,129,99,189,349,189,429,349,329,189,329,249,239,249,169,199,169],
 "Botiquín y farmacia sin receta": [29,69,45,79,49,49,79,89,99,59,89,79,49,79,59,59,69,79,89,49,99,89,89,79,79,39,25,99,45,35,39,29,29,149,399,799,599,39,59,69,59,149,99],
 "Higiene personal": [45,49,49,89,99,99,99,65,39,69,69,75,129,79,199,69,129,89,99,59,49,35,45,59,39,35,129,79,199,35,25],
 "Cuidado bucal": [49,45,89,49,35,249,49,89,79,49],
 "Piel y sol": [289,249,159,229,89,49,199,159,129,79,119,89],
 "Cuidado femenino": [45,49,55,89,399,45,89,69],
 "Papel y desechables": [35,99,239,59,39,99,45,35,59,49,59,45,39,45,35,25,35,39],
 "Limpieza del hogar": [19,45,35,55,29,79,45,49,89,69,59,79,59,89,99,49,45,129,99,79,129,39,45,59,229,149,99,35,25,29,69,25,19,35,89,49,79,49,59,69,59],
 "Lavandería": [159,239,149,129,199,99,89,85,75,65,25,59,39,49,89],
 "Cocina: bolsas, envolturas y utensilios": [59,49,39,69,65,59,49,45,45,39,59,249,129,299,199,199,49,25,15,25,29,189],
 "Mascotas": [349,1099,379,219,399,49,69,59,299,189,19,159,89,99,199,249,279,129,79,89,59,49],
 "Ferretería y hogar básico": [79,79,89,59,499,39,49,45,79,79,199,39,149,189,199,399,149,129,25,45,25,45,35,89,199,179,69,129,89,129,149,299,449,69],
 "Papelería y escuela": [39,45,129,45,35,99,45,89,25,25,35,29,49,9,19,29,129,35,39],
 "Jardín, alberca y asador": [69,159,99,109,59,49,79,129,89,25,249,189,159,149,69,25,249,69,89,149],
 "Deporte y bienestar": [199,299,129,299,159,189,129,299,99,129,249,199,349],
}

# Los 30 que entran: (pasillo, producto, presentación, nunca falta, longevidad, con medida, precio)
NUEVOS = [
 ("Frutas","Plátano macho","kg","","","",29),
 ("Frutas","Uva roja sin semilla","500 g","","Sí","",49),
 ("Frutas","Jitomate bola","kg","","Sí","",32),
 ("Verduras y hortalizas","Papa cambray","kg","","","",39),
 ("Pan y tortillas","Masa de maíz para tortillas","1 kg","Sí","","",22),
 ("Pan y tortillas","Tortilla de harina grande para burrito","10 pzas","","","",45),
 ("Pan y tortillas","Croissant","4 pzas","","","Sí",69),
 ("Pan y tortillas","Pan de caja multigrano","680 g","","Sí","",55),
 ("Huevo y lácteos","Huevo rojo","18 pzas","","","",65),
 ("Huevo y lácteos","Leche sabor chocolate","6 × 250 ml","","","Sí",69),
 ("Huevo y lácteos","Yogur bebible de fresa","1 L","","","Sí",39),
 ("Huevo y lácteos","Margarina","225 g","","","Sí",29),
 ("Quesos","Queso doble crema","400 g","","","",79),
 ("Carnes y aves","Alitas de pollo","1 kg","","","",119),
 ("Carnes y aves","Aguja norteña para asar","kg","Sí","","",229),
 ("Carnes y aves","Chuleta ahumada","500 g","","","Sí",79),
 ("Carnes y aves","Costilla de res para asar","kg","","","Sí",219),
 ("Salchichonería","Salchicha para asar","500 g","","","Sí",69),
 ("Aceites, vinagres y grasas","Aceite vegetal comestible","1 L","Sí","","",39),
 ("Enlatados y conservas","Crema de champiñones condensada","lata 420 g","","","",32),
 ("Arroz, pastas y granos enteros","Sopa instantánea en vaso","pieza","","","Sí",15),
 ("Botanas y antojos","Galletas rellenas","6 pzas","","","Sí",39),
 ("Chocolates y dulces","Pastelito empaquetado","pieza","","","Sí",22),
 ("Agua y bebidas","Refresco de cola en lata","12 × 355 ml","","","Sí",149),
 ("Agua y bebidas","Refresco de lima-limón","600 ml","","","Sí",19),
 ("Agua y bebidas","Refresco de toronja","600 ml","","","Sí",19),
 ("Agua y bebidas","Agua mineral","12 × 355 ml","Sí","","",149),
 ("Vinos, cervezas y licores","Cerveza clara en lata","24 × 355 ml","Sí","","Sí",389),
 ("Botiquín y farmacia sin receta","Gel antibacterial de bolsillo","60 ml","","","",25),
 ("Limpieza del hogar","Toallitas húmedas antibacteriales","40 pzas","","","",45),
]

# Íconos por pasillo (las fotos llegan después; mientras, el cuadro «Foto del artículo»)
IC = {"Frutas":"🍎","Verduras y hortalizas":"🥦","Hierbas frescas y chiles":"🌶️","Frutos secos, semillas y fruta deshidratada":"🥜","Leguminosas":"🫘","Arroz, pastas y granos enteros":"🍚","Pan y tortillas":"🫓","Huevo y lácteos":"🥚","Quesos":"🧀","Carnes y aves":"🥩","Pescados y mariscos":"🐟","Salchichonería":"🥓","Congelados":"🧊","Enlatados y conservas":"🥫","Aceites, vinagres y grasas":"🫒","Salsas, aderezos y condimentos":"🫙","Especias y sazonadores":"🧂","Azúcar, endulzantes, harinas y repostería":"🍯","Desayuno":"🥣","Café, té e infusiones":"☕","Agua y bebidas":"💧","Bebidas vegetales":"🥛","Vinos, cervezas y licores":"🍷","Botanas y antojos":"🍿","Chocolates y dulces":"🍫","Comida lista y para llevar":"🍱","Bebés y niños":"🍼","Vitaminas y suplementos":"💊","Botiquín y farmacia sin receta":"🩹","Higiene personal":"🧴","Cuidado bucal":"🪥","Piel y sol":"☀️","Cuidado femenino":"🌸","Papel y desechables":"🧻","Limpieza del hogar":"🧽","Lavandería":"🧺","Cocina: bolsas, envolturas y utensilios":"🛍️","Mascotas":"🐾","Ferretería y hogar básico":"🔧","Papelería y escuela":"✏️","Jardín, alberca y asador":"🔥","Deporte y bienestar":"🎾"}

# Nombre corto de pasillo para los chips
CORTO = {"Frutos secos, semillas y fruta deshidratada":"Frutos secos y semillas","Arroz, pastas y granos enteros":"Arroz, pasta y granos","Azúcar, endulzantes, harinas y repostería":"Azúcar, harinas y repostería","Salsas, aderezos y condimentos":"Salsas y aderezos","Cocina: bolsas, envolturas y utensilios":"Bolsas y cocina","Botiquín y farmacia sin receta":"Botiquín y farmacia","Comida lista y para llevar":"Comida lista","Frutos secos":"Frutos secos"}

# Orden de pasillos: lo que más se compra primero (menos desplazamiento para llegar)
ORDEN = ["Frutas","Verduras y hortalizas","Huevo y lácteos","Pan y tortillas","Carnes y aves","Agua y bebidas","Quesos","Salchichonería","Pescados y mariscos","Comida lista y para llevar","Congelados","Arroz, pastas y granos enteros","Leguminosas","Enlatados y conservas","Aceites, vinagres y grasas","Salsas, aderezos y condimentos","Especias y sazonadores","Hierbas frescas y chiles","Desayuno","Café, té e infusiones","Bebidas vegetales","Azúcar, endulzantes, harinas y repostería","Frutos secos, semillas y fruta deshidratada","Botanas y antojos","Chocolates y dulces","Vinos, cervezas y licores","Limpieza del hogar","Lavandería","Papel y desechables","Cocina: bolsas, envolturas y utensilios","Higiene personal","Cuidado bucal","Cuidado femenino","Piel y sol","Bebés y niños","Botiquín y farmacia sin receta","Vitaminas y suplementos","Mascotas","Ferretería y hogar básico","Papelería y escuela","Jardín, alberca y asador","Deporte y bienestar"]

# Orden en que se VEN los pasillos en la tienda (dic-2026, revisión de acomodo): primero la canasta fresca de diario,
# luego lo que se pide «ya» (bebidas, cerveza, botana, comida lista, hielo), luego lo que se acaba en casa (bebé, farmacia,
# limpieza, papel, higiene, mascotas), después la despensa planeada y al final lo de vez en cuando. Los ids NO cambian:
# siguen saliendo de ORDEN (fotos, ligas compartidas, carritos y pedidos dependen de ellos).
ORDEN_VISTA = ["Frutas","Verduras y hortalizas","Hierbas frescas y chiles","Pan y tortillas","Huevo y lácteos","Quesos","Carnes y aves","Salchichonería","Pescados y mariscos",
 "Agua y bebidas","Vinos, cervezas y licores","Botanas y antojos","Chocolates y dulces","Comida lista y para llevar","Congelados",
 "Bebés y niños","Botiquín y farmacia sin receta","Limpieza del hogar","Papel y desechables","Lavandería","Higiene personal","Cuidado femenino","Cuidado bucal","Mascotas",
 "Salsas, aderezos y condimentos","Arroz, pastas y granos enteros","Leguminosas","Enlatados y conservas","Desayuno","Café, té e infusiones","Aceites, vinagres y grasas","Especias y sazonadores","Azúcar, endulzantes, harinas y repostería","Frutos secos, semillas y fruta deshidratada","Bebidas vegetales",
 "Vitaminas y suplementos","Piel y sol","Cocina: bolsas, envolturas y utensilios","Ferretería y hogar básico","Papelería y escuela","Jardín, alberca y asador","Deporte y bienestar"]
# Rotación estimada por producto (herramientas/acomodo/rotacion.py): f = veces al mes por hogar, h = hora (m/t/n/c).
# Dentro de cada pasillo se ve primero lo que más rota. Cuando haya pedidos reales, se reemplaza con lo real.
ROT = json.load(open(os.path.join(RAIZ, "datos/rotacion.json"))) if os.path.exists(os.path.join(RAIZ, "datos/rotacion.json")) else {}

# RLR · Cambios de surtido: el producto nuevo toma el número (id) del que sale, así ningún otro número se mueve
# (fotos, ligas compartidas, carritos y pedidos dependen de ellos). datos/cambios.json → {"<id>": {pasillo, producto,
# presentacion, precio, nunca_falta, marca, sale, razon}}. La rotación estimada del nuevo va en datos/rotacion.json.
_cam = os.path.join(RAIZ, "datos/cambios.json")
CAMBIOS = json.load(open(_cam, encoding="utf-8")) if os.path.exists(_cam) else {}
# Marca más vendida en México para cada id (la gente busca y dicta por marca). datos/marcas.json → {"<id>": "Marca"}
_mar = os.path.join(RAIZ, "datos/marcas.json")
MARCAS = json.load(open(_mar, encoding="utf-8")) if os.path.exists(_mar) else {}

# RLR · Bodega (lista para personas hoy y robots 24 h después): cada producto tiene una zona; la ubicación fija
# («3-E-07-2», «R-08-3»), el contenedor, las medidas (cm) y el peso (g) quedan como campos para llenarse al montar
# la bodega, sin migrar nada. Orden de surtido: bultos → seco (pasillos) → frutas y verduras → frío → congelado.
ZONAS = ["bultos", "limpieza", "farmacia", "alcohol", "seco", "frutas y verduras", "frio", "congelado"]
Z_PASILLO = {"Frutas": "frutas y verduras", "Verduras y hortalizas": "frutas y verduras", "Hierbas frescas y chiles": "frutas y verduras",
 "Huevo y lácteos": "frio", "Quesos": "frio", "Carnes y aves": "frio", "Pescados y mariscos": "frio", "Salchichonería": "frio", "Comida lista y para llevar": "frio", "Bebidas vegetales": "frio",
 "Congelados": "congelado", "Botiquín y farmacia sin receta": "farmacia", "Vitaminas y suplementos": "farmacia", "Cuidado femenino": "farmacia",
 "Vinos, cervezas y licores": "alcohol", "Limpieza del hogar": "limpieza", "Lavandería": "limpieza"}
BULTO = re.compile(r"(?<![\d.])(20 L|10 L|5 L|24 × |12 × 355|15 kg|10 kg|8 kg|5 kg|4 kg|32 rollos|paquete 24)")
def zona_de(pas, n, pr):
    if pas == "Congelados" or n.startswith("Hielo"): return "congelado"
    if BULTO.search(pr): return "bultos"
    if pas == "Vinos, cervezas y licores" and re.search(r"sin alcohol|Clamato|Sangrita|Agua quina", n): return "seco"
    if pas == "Pescados y mariscos" and re.search(r"lata|sobre|Anchoas", n + " " + pr): return "seco"
    if pas == "Hierbas frescas y chiles" and " seco" in n: return "seco"
    if pas in ("Agua y bebidas", "Desayuno", "Leguminosas", "Salsas, aderezos y condimentos", "Enlatados y conservas") and re.search(r"del día|recién exprimido|Kombucha|frío listo|Hummus|Tofu|Tempeh|Kéfir|Salsa (verde|roja) lista|Pico de gallo|Guacamole|Salsa casera|Pesto|Kimchi|Chucrut|Colágeno hidrolizado$", n): return "frio" if "Colágeno" not in n else "seco"
    if pas == "Leguminosas" and n.startswith("Edamame"): return "congelado"
    if n.startswith("Masa de maíz"): return "frio"
    return Z_PASILLO.get(pas, "seco")

def main():
    filas = list(csv.DictReader(open(os.path.join(RAIZ, "datos/base-982.csv"), encoding="utf-8-sig")))
    assert len(filas) == 982
    por = {}
    for f in filas:
        if f["Pasillo"] == "Servicios en el mostrador":
            continue
        por.setdefault(f["Pasillo"], []).append(f)
    assert set(ORDEN_VISTA) == set(ORDEN) and len(ORDEN_VISTA) == len(ORDEN)
    assert set(por) == set(P) == set(ORDEN), (set(por) ^ set(P), set(por) ^ set(ORDEN))
    prods = []
    for pas, lista in por.items():
        assert len(lista) == len(P[pas]), (pas, len(lista), len(P[pas]))
        for f, precio in zip(lista, P[pas]):
            nombre = f["Producto"].replace("de La Nogalera", "de la Comarca Lagunera")
            prods.append(dict(pas=pas, n=nombre, pr=f["Presentación"], f=f["Nunca debe faltar"] == "Sí", l=f["Suma a la longevidad"] == "Sí", m=f["Con medida"] == "Sí", p=precio, o=int(f["#"])))
    for i, (pas, n, pr, nf, lo, cm, precio) in enumerate(NUEVOS):
        prods.append(dict(pas=pas, n=n, pr=pr, f=nf == "Sí", l=lo == "Sí", m=cm == "Sí", p=precio, o=2000 + i))
    assert len(prods) == 1000, len(prods)
    # Dentro de cada pasillo: lo que nunca debe faltar primero, luego el orden original (así nacieron los ids 1–1000)
    prods.sort(key=lambda x: (ORDEN.index(x["pas"]), not x["f"], x["o"]))
    # Cambios de surtido: el nuevo ocupa el lugar (id) del que sale
    for k, c in CAMBIOS.items():
        i = int(k) - 1
        assert prods[i]["n"] == c["sale"], ("el id no coincide con lo que sale", k, prods[i]["n"], c["sale"])
        assert c["pasillo"] in ORDEN, ("pasillo desconocido", c)
        prods[i] = dict(pas=c["pasillo"], n=c["producto"], pr=c["presentacion"], f=bool(c.get("nunca_falta")), l=False, m=False, p=int(c["precio"]), o=prods[i]["o"])
    nombres = [(x["n"], x["pr"]) for x in prods]
    assert len(set(nombres)) == 1000, "hay repetidos"
    salida = []
    pasillos = [{"id": j, "n": n, "c": CORTO.get(n, n), "ic": IC[n]} for j, n in enumerate(ORDEN)]
    for i, x in enumerate(prods, 1):
        pid = ORDEN.index(x["pas"])
        # unidad: kg se vende por kilo (medios kilos); lo demás por pieza
        porkg = x["pr"] == "kg"
        # marca, zona, ubicación fija, contenedor, medidas [largo, ancho, alto] en cm, peso en g (vacíos hasta montar la bodega)
        r = ROT.get(str(i), {})
        salida.append([i, x["n"], x["pr"], pid, x["p"], (1 if x["f"] else 0) | (2 if x["l"] else 0) | (4 if x["m"] else 0) | (8 if porkg else 0), MARCAS.get(str(i), ""), zona_de(x["pas"], x["n"], x["pr"]), "", "", None, None, r.get("f", 0), r.get("h", "c")])
    assert len(salida) == 1000 and all(isinstance(s[4], int) and s[4] > 0 for s in salida)
    # Cómo se ve: pasillos en ORDEN_VISTA y, dentro de cada uno, lo que más rota primero (lo que nunca falta desempata)
    orden = [next(p["id"] for p in pasillos if p["n"] == n) for n in ORDEN_VISTA]
    vista = sorted(salida, key=lambda s: (orden.index(s[3]), -s[12], not s[5] & 1, s[0]))
    json.dump({"v": 2, "autor": "RLR", "campos": ["id", "nombre", "presentacion", "pasillo", "precio", "banderas", "marca", "zona", "ubicacion", "contenedor", "medidas_cm", "peso_g", "rotacion", "hora"], "zonas": ZONAS, "banderas": {"1": "nunca falta", "2": "longevidad", "4": "con medida", "8": "por kilo"}, "pasillos": pasillos, "orden": orden, "p": vista},
              open(os.path.join(RAIZ, "publico/catalogo.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(RAIZ, "datos/catalogo-1000.csv"), "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["SKU", "Pasillo", "Producto", "Presentación", "Marca", "Precio MXN", "Nunca debe faltar", "Suma a la longevidad", "Con medida", "Zona", "Ubicación", "Contenedor", "Largo cm", "Ancho cm", "Alto cm", "Peso g", "Rotación estimada (veces/mes por hogar)", "Hora fuerte"])
        for s in salida:
            w.writerow([f"C30-{s[0]:04d}", pasillos[s[3]]["n"], s[1], s[2], s[6], s[4], "Sí" if s[5] & 1 else "", "Sí" if s[5] & 2 else "", "Sí" if s[5] & 4 else "", s[7], s[8], s[9], "", "", "", "", s[12], {"m": "mañana", "t": "tarde", "n": "noche"}.get(s[13], "cualquiera")])
    import collections; print("zonas:", dict(collections.Counter(x[7] for x in salida)))
    print("productos:", len(salida), "pasillos:", len(pasillos), "nunca faltan:", sum(1 for s in salida if s[5] & 1), "ticket promedio por producto: $", round(sum(s[4] for s in salida) / 1000, 1))

if __name__ == "__main__":
    main()
