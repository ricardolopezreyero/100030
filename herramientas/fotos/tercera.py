# RLR · Paso 2c: tercera búsqueda, solo para los productos que siguen SIN foto. Wikimedia Commons en serie y despacio
# (Openverse ya agotó su cupo del día) con tres formas de buscar: cómo se ve, el nombre en inglés y el nombre en español.
import json, os, sys, re, time
import candidatas as C
from evaluar import ELEG, CAND, RAIZ
VET = f"{RAIZ}/datos/fotos/vetadas.json"; vet = json.load(open(VET)) if os.path.exists(VET) else {}
HECHOS = f"{RAIZ}/datos/fotos/tercera.json"
cons, cand = C.CONS, json.load(open(CAND))
el = json.load(open(ELEG)) if os.path.exists(ELEG) else {}
hechos = set(json.load(open(HECHOS))) if os.path.exists(HECHOS) else set()
ks = [k for k in sorted(cand, key=int) if k not in el and k not in hechos]
print("tercera búsqueda para", len(ks), flush=True)
def guardar():
    json.dump(cand, open(CAND, "w"), ensure_ascii=False); json.dump(sorted(hechos), open(HECHOS, "w")); json.dump(vet, open(VET, "w"), indent=0)
def commons(q, n):
    for intento in range(3):
        C.CM_PAUSA[0] = 0
        try: return C.commons(q, n)
        except Exception as e:
            if "429" in str(e) or "pausa" in str(e): print("  commons 429, espero 90 s", flush=True); time.sleep(90); continue
            print(" ", k, e, flush=True); return []
    return []
for n, k in enumerate(ks):
    c = cons[k]; v = " ".join(c.get("v", c["en"]).split()[:6])
    nuevas = []
    for q, m in ((v, 10), (c["en"], 10), (c["es"], 6)):
        nuevas += commons(q, m); time.sleep(1.5)
    vistos = {re.sub(r"\W", "", x["full"])[-60:] for x in cand[k]}
    if vet.get(k) == "todas": vet[k] = list(range(len(cand[k])))   # las de antes siguen vetadas; las nuevas compiten
    uno = []
    for x in nuevas:
        h = re.sub(r"\W", "", x["full"])[-60:]
        if h not in vistos: vistos.add(h); uno.append(x)
    cand[k] += uno[:18]; hechos.add(k)
    if n % 20 == 0: print("tercera:", n, k, c["es"], "+", len(uno), time.strftime("%H:%M"), flush=True); guardar()
guardar(); print("listo:", len(hechos))
