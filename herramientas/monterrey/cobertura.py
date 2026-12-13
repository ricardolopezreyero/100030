# RLR · 100030 · Monterrey en 30 minutos · Ricardo López Reyero
# Elige las bodegas: la primera fija en San Pedro (Del Valle–Valle Oriente); el resto, la que más gente nueva cubre.
import json, math, sys
T = float(sys.argv[1]) if len(sys.argv) > 1 else 15.0     # minutos en coche a flujo libre
META = 0.97
d = json.load(open("tiempos.json"))
C, cand, t = d["celdas"], d["cand"], {int(k): {int(j): m for j, m in v.items()} for k, v in d["t"].items()}
total = sum(c[2] for c in C)
def cubre(i): return {j for j, m in t.get(i, {}).items() if m <= T}
def km(a, b): return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(25.7)))
SP = (25.652, -100.346)
cerca_sp = d.get("sp") or [i for i in t if km(cand[i], SP) <= 3.0]
primera = max(cerca_sp, key=lambda i: sum(C[j][2] for j in cubre(i)))
elegidas, cub = [primera], set(cubre(primera))
while True:
    pob = sum(C[j][2] for j in cub)
    if pob / total >= META: break
    mejor = max((i for i in t if i not in elegidas and i not in d.get("sp", [])), key=lambda i: sum(C[j][2] for j in cubre(i) - cub))
    gana = sum(C[j][2] for j in cubre(mejor) - cub)
    if gana < 20000: break
    elegidas.append(mejor); cub |= cubre(mejor)
pob = sum(C[j][2] for j in cub)
print(f"T={T} min · {len(elegidas)} bodegas · cubren {pob:,} de {total:,} ({pob/total:.1%})")
# zona de cada celda: la bodega más rápida
zona = {}
for j in range(len(C)):
    mej = min(((t[i].get(j, 999), k) for k, i in enumerate(elegidas)), default=(999, -1))
    zona[j] = mej[1] if mej[0] <= T else -1
for k, i in enumerate(elegidas):
    p = sum(C[j][2] for j in zona if zona[j] == k)
    print(k + 1, cand[i][:2], f"{p:,}")
json.dump({"T": T, "elegidas": [cand[i][:2] for i in elegidas], "idx": elegidas, "zona": zona, "cub": pob, "total": total}, open(f"plan_{int(T)}.json", "w"))
