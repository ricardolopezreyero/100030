# RLR · Paso 2b: segunda búsqueda para los productos que quedaron sin foto o con foto floja (fondo no blanco o poco
# segura): Openverse con la descripción visual («raw beef sirloin steak») y con «isolated». Respeta el cupo diario.
import json, os, sys, re
import candidatas as C
from evaluar import ELEG, CAND, RAIZ
VET = f"{RAIZ}/datos/fotos/vetadas.json"; vet = json.load(open(VET)) if os.path.exists(VET) else {}
cons, cand = C.CONS, json.load(open(CAND))
el = json.load(open(ELEG)) if os.path.exists(ELEG) else {}
def floja(k):
    e = el.get(k)
    return not e or e["fondo"] < 0.6 or e["puntaje"] < 12
tope = int(sys.argv[1]) if len(sys.argv) > 1 else 300
hechos = set(json.load(open(f"{C.RAIZ}/datos/fotos/segunda.json"))) if os.path.exists(f"{C.RAIZ}/datos/fotos/segunda.json") else set()
ks = [k for k in sorted(cand, key=int) if floja(k) and k not in hechos][:tope]
print("segunda búsqueda para", len(ks), flush=True)
for n, k in enumerate(ks):
    v = " ".join(cons[k].get("v", cons[k]["en"]).split()[:5])
    try: nuevas = C.openverse(v + " isolated", 14)
    except Exception as e: print(k, e); break
    try: nuevas += C.commons(v + " white background", 8)
    except Exception as e: print(k, "commons:", e)
    vistos = {re.sub(r"\W", "", x["full"])[-60:] for x in cand[k]}
    if vet.get(k) == "todas": vet[k] = list(range(len(cand[k])))   # las de antes siguen vetadas; las nuevas compiten
    cand[k] += [x for x in nuevas if re.sub(r"\W", "", x["full"])[-60:] not in vistos][:14]
    hechos.add(k)
    if n % 25 == 0: print("segunda:", n, flush=True); json.dump(cand, open(CAND, "w"), ensure_ascii=False); json.dump(sorted(hechos), open(f"{C.RAIZ}/datos/fotos/segunda.json", "w")); json.dump(vet, open(VET, "w"), indent=0)
json.dump(cand, open(CAND, "w"), ensure_ascii=False); json.dump(sorted(hechos), open(f"{C.RAIZ}/datos/fotos/segunda.json", "w"))
json.dump(vet, open(VET, "w"), indent=0); print("listo:", len(hechos))
