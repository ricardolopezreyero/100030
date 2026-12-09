# RLR · Paso 3: califica cada candidata y elige la mejor foto por producto.
#  a) DeepSeek (lotes de 8 productos, ~20 fotos cada uno) dice si la foto ES el producto, por título y descripción.
#  b) En local se mide la foto: qué tan blanco es el fondo (orilla), nitidez, resolución, proporción y que el
#     producto no quede ni perdido ni cortado.  Gana la más relevante y, entre ésas, la de mejor fondo y calidad.
import json, os, io, re, hashlib, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageOps
import ds
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
CAT = json.load(open(f"{RAIZ}/publico/catalogo.json", encoding="utf-8"))
PAS = {p["id"]: p["n"] for p in CAT["pasillos"]}
PROD = {str(p[0]): p for p in CAT["p"]}
CAND = f"{RAIZ}/datos/fotos/candidatas.json"
REL = f"{RAIZ}/datos/fotos/relevancia.json"
MET = f"{RAIZ}/datos/fotos/metricas.json"
ELEG = f"{RAIZ}/datos/fotos/elegidas.json"
CACHE = f"{RAIZ}/.cache/fotos"
UA = {"user-agent": "catalogo-fotos/1.0 (python-urllib)"}
os.makedirs(CACHE, exist_ok=True)

SIS = """Eres editor de fotografía de un súper en línea en México. Para cada producto te doy una lista numerada de fotos candidatas (fuente | título | descripción o etiquetas).
Califica CADA foto con un entero:
3 = la foto muestra justo ese producto (o uno equivalente) como objeto principal, tal como se vendería; sirve de foto de catálogo.
2 = muestra el producto pero con otras cosas, en contexto, o una variedad parecida; sirve si no hay nada mejor.
1 = relacionado pero NO es el producto (la planta, un platillo preparado, una tienda, otra presentación muy distinta, un logotipo).
0 = no tiene que ver, o muestra personas, animales comiendo, texto, diagramas o arte.
Los títulos pueden estar en cualquier idioma. Devuelve JSON {"r":{"<id producto>":[calificaciones en el mismo orden]}}."""

def relevancia():
    cand = json.load(open(CAND)); rel = json.load(open(REL)) if os.path.exists(REL) else {}
    falta = [k for k, v in cand.items() if v and (k not in rel or len(rel[k]) != len(v))]
    def lote(ks):
        txt = []
        for k in ks:
            p = PROD[k]; txt.append(f"## Producto {k}: {p[1]} · {p[2]} · pasillo {PAS[p[3]]}")
            txt += [f"{i}. {x['src']} | {x['titulo']} | {x['desc']}" for i, x in enumerate(cand[k])] + [f"(son {len(cand[k])} fotos: devuelve exactamente {len(cand[k])} calificaciones)"]
        r = ds.pedir(SIS, "\n".join(txt))["r"]
        return {k: [int(v) for v in r.get(k, [])] for k in ks}
    lotes = [falta[i:i + 8] for i in range(0, len(falta), 8)]
    with cf.ThreadPoolExecutor(8) as ex:
        for n, r in enumerate(ex.map(lote, lotes)):
            for k, v in r.items():
                n = len(cand[k])
                if v and abs(len(v) - n) <= 4: rel[k] = (v + [0] * n)[:n]  # si DeepSeek se salta alguna, cuenta como 0
            if n % 10 == 0: print("relevancia:", len(rel), flush=True); json.dump(rel, open(REL, "w"))
    json.dump(rel, open(REL, "w")); print("relevancia:", len(rel))

def bajar(url):
    f = f"{CACHE}/{hashlib.sha1(url.encode()).hexdigest()}.img"
    if not os.path.exists(f):
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r: data = r.read()
        open(f, "wb").write(data)
    return f

def abrir(f):
    im = Image.open(f); im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); fondo = Image.new("RGBA", im.size, (255, 255, 255, 255)); im = Image.alpha_composite(fondo, im)
    return im.convert("RGB")

def blanco(a):  # píxeles casi blancos y sin color
    return (a.min(axis=2) > 222) & ((a.max(axis=2).astype(int) - a.min(axis=2)) < 22)

def medir(x):
    try:
        im = abrir(bajar(x["eval"])); im.thumbnail((400, 400)); a = np.asarray(im)
        h, w = a.shape[:2]; b = max(2, int(min(h, w) * 0.05)); bl = blanco(a)
        orilla = np.concatenate([bl[:b].ravel(), bl[-b:].ravel(), bl[:, :b].ravel(), bl[:, -b:].ravel()])
        g = a.mean(axis=2); lap = np.abs(4 * g[1:-1, 1:-1] - g[:-2, 1:-1] - g[2:, 1:-1] - g[1:-1, :-2] - g[1:-1, 2:])
        lleno = 1 - bl.mean()
        # ¿el producto toca la orilla? (cortado)
        toca = 1 - min(bl[:b].mean(), bl[-b:].mean(), bl[:, :b].mean(), bl[:, -b:].mean())
        W, H = (x["w"] or w * 2, x["h"] or h * 2)
        return {"fondo": round(float(orilla.mean()), 3), "lleno": round(float(lleno), 3), "nitidez": round(float(lap.mean()), 2),
                "res": int(min(W, H)), "prop": round(max(W, H) / max(1, min(W, H)), 2), "toca": round(float(toca), 3)}
    except Exception as e:
        return {"error": str(e)[:80]}

def metricas():
    cand = json.load(open(CAND)); met = json.load(open(MET)) if os.path.exists(MET) else {}
    trabajos = [(k, i, x) for k, v in cand.items() for i, x in enumerate(v) if f"{k}:{i}" not in met]
    print("fotos por medir:", len(trabajos), flush=True)
    with cf.ThreadPoolExecutor(16) as ex:
        for n, ((k, i, _), m) in enumerate(zip(trabajos, ex.map(lambda t: medir(t[2]), trabajos))):
            met[f"{k}:{i}"] = m
            if n % 500 == 0: print("medidas:", n, flush=True); json.dump(met, open(MET, "w"))
    json.dump(met, open(MET, "w")); print("medidas:", len(met))

VIS = f"{RAIZ}/datos/fotos/vision.json"
def puntaje(r, m, v, flex=False):
    if "error" in m or not v: return -99
    sim, p, mg = (v + [0.05])[:3]
    if flex:  # segundo nivel, solo si no hubo ninguna buena: «una foto normal» que sí sea el producto (luego se revisa a ojo)
        if r < 2 or p < 0.3 or sim < 0.24 or mg < -0.03 or m["res"] < 200: return -50
        p, mg = max(p, 0.5), max(mg, 0)
    elif p < 0.5 or sim < 0.25 or r == 0 or mg < 0: return -50   # el juez visual no la reconoce como el producto
    if r == 1 and sim < 0.33: return -40              # el título dice otra cosa y la imagen no convence
    s = 4 * p + 20 * (sim - 0.22) + 40 * min(mg, 0.12) + 1.0 * r   # que sea el producto (y no un platillo, persona o anaquel)
    s += 6 * m["fondo"]                         # fondo blanco (lo que más pidió Ricardo)
    s += 1.5 * min(1, m["res"] / 1000)          # resolución
    s += 1.0 * min(1, m["nitidez"] / 12)        # nitidez
    s -= 1.2 * max(0, m["prop"] - 1.6)          # muy alargada
    if m["lleno"] < 0.06: s -= 3                # producto perdido
    if m["fondo"] > 0.6 and m["toca"] > 0.6: s -= 1  # fondo blanco pero cortado
    if m["res"] < 300: s -= 3
    return round(s, 2)

def elegir():
    cand = json.load(open(CAND)); rel = json.load(open(REL)); met = json.load(open(MET)); vis = json.load(open(VIS)); el = {}
    VET = f"{RAIZ}/datos/fotos/vetadas.json"   # revisión a ojo: { producto: [candidatas que NO son] }
    vet = json.load(open(VET)) if os.path.exists(VET) else {}
    for k, v in cand.items():
        if not (rel.get(k) and vis.get(k)): continue
        mejores = sorted(((puntaje(rel[k][i], met.get(f"{k}:{i}", {"error": 1}), vis[k][i]), i) for i in range(len(v))), reverse=True)
        aptas = [x for x in mejores if x[0] > 0 and vet.get(k) != "todas" and x[1] not in vet.get(k, [])]
        flex = False
        if not aptas and vet.get(k) != "todas":
            flex = True; aptas = sorted(x for x in ((puntaje(rel[k][i], met.get(f"{k}:{i}", {"error": 1}), vis[k][i], True), i) for i in range(len(v)))
                                        if x[0] > 0 and x[1] not in vet.get(k, []))[::-1]
        if aptas:
            s, i = aptas[0]; el[k] = {**v[i], "i": i, "flex": flex, "puntaje": s, "rel": rel[k][i], "vis": vis[k][i], **met[f"{k}:{i}"], "candidatas": len(v), "aptas": len(aptas)}
    json.dump(el, open(ELEG, "w"), ensure_ascii=False, indent=0)
    print("con foto:", len(el), "de", len(PROD), "· de segundo nivel:", sum(1 for x in el.values() if x["flex"]), "· fondo blanco (>0.8):", sum(1 for x in el.values() if x["fondo"] > 0.8))

if __name__ == "__main__":
    import sys
    for paso in sys.argv[1:] or ["relevancia", "metricas", "elegir"]: globals()[paso]()
