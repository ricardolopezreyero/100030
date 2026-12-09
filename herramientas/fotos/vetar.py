# RLR · revisión a ojo: python3 vetar.py 144 145 … → veta la foto elegida hoy de esos productos y sus copias
# (la misma foto suele venir varias veces: Openverse + Flickr + Commons); la siguiente apta toma su lugar.
import json, os, sys
from evaluar import ELEG, RAIZ, VIS, MET
VET = f"{RAIZ}/datos/fotos/vetadas.json"
el = json.load(open(ELEG)); vis = json.load(open(VIS)); met = json.load(open(MET))
vet = json.load(open(VET)) if os.path.exists(VET) else {}
def igual(k, i, j):
    a, b = vis[k][i], vis[k][j]; ma, mb = met.get(f"{k}:{i}", {}), met.get(f"{k}:{j}", {})
    return bool(a and b) and abs(a[0] - b[0]) < 0.03 and abs(ma.get("prop", 0) - mb.get("prop", 9)) < 0.1
todas = "--todas" in sys.argv   # sin foto hasta la segunda búsqueda: mejor el ícono que una foto que no es
for k in [a for a in sys.argv[1:] if not a.startswith("--")]:
    if todas: vet[k] = "todas"; continue
    if k not in el or vet.get(k) == "todas": continue
    i = el[k]["i"]; vet[k] = sorted(set(vet.get(k, []) + [j for j in range(len(vis[k])) if j == i or igual(k, i, j)]))
json.dump(vet, open(VET, "w"), indent=0); print("vetadas en", len(vet), "productos ·", sum(v == "todas" for v in vet.values()), "sin foto por ahora")
