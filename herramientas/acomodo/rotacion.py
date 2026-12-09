# RLR · Estimación (no datos reales) de cuánto se mueve cada uno de los 1,000: DeepSeek en lotes de 40.
# Sirve para acomodar la tienda mientras no haya pedidos suficientes; en cuanto los haya, manda lo real.
import json, os, sys, concurrent.futures as cf
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "../fotos")); import ds
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
CAT = json.load(open(f"{RAIZ}/publico/catalogo.json", encoding="utf-8"))
PAS = {p["id"]: p["n"] for p in CAT["pasillos"]}
SAL = f"{RAIZ}/datos/rotacion.json"
SIS = """Eres comprador de un súper con entrega en 30 minutos en Torreón, México (1,000 productos, precios un poco abajo del súper).
Para cada producto estima, como lo haría un comprador con experiencia en México:
- f: veces al mes que un hogar típico que usa la app lo pide (número con un decimal; 4 = cada semana, 0.3 = de vez en cuando).
- u: urgencia: 3 = se pide «ya» cuando se acaba o se antoja (hielo, cerveza, garrafón, pañales, medicina, tortillas), 2 = normal, 1 = se planea o puede esperar.
- h: a qué hora se pide más: "m" mañana (6-12), "t" tarde (12-18), "n" noche (18-24), "c" cualquiera.
- g: margen bruto típico en México para el detallista, en % (entero).
Devuelve JSON {"r":{"<id>":{"f":0,"u":0,"h":"c","g":0}}} con todos los ids."""
rot = json.load(open(SAL)) if os.path.exists(SAL) else {}
falta = [p for p in CAT["p"] if str(p[0]) not in rot]
def lote(ps):
    r = ds.pedir(SIS, "\n".join(f"{p[0]}: {p[1]} · {p[2]} · ${p[4]} · {PAS[p[3]]}" for p in ps))["r"]
    return {k: v for k, v in r.items() if isinstance(v, dict) and {"f", "u", "h", "g"} <= set(v)}
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(lote, [falta[i:i + 40] for i in range(0, len(falta), 40)]): rot.update(r)
json.dump(rot, open(SAL, "w"), ensure_ascii=False, indent=0); print("rotación:", len(rot), "de", len(CAT["p"]))
