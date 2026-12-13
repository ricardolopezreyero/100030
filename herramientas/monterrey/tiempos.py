# RLR · 100030 · Monterrey en 30 minutos · Ricardo López Reyero
# Tiempos en coche (OSRM, flujo libre) de cada sitio candidato a cada celda poblada de Monterrey.
# Celdas de ~1.6 km con su población (Kontur H3 r8). Candidatos: celdas urbanas cada ~3.2 km... y todas las celdas densas.
import json, math, time, subprocess, sys
hexes = json.load(open("hex.json"))
PASO = 0.0145  # ~1.6 km
celdas = {}
for lat, lng, pob, h in hexes:
    if pob < 50: continue
    k = (round(lat / PASO), round(lng / PASO))
    c = celdas.setdefault(k, [0, 0.0, 0.0])
    c[0] += pob; c[1] += lat * pob; c[2] += lng * pob
C = [[round(v[1] / v[0], 5), round(v[2] / v[0], 5), v[0]] for v in celdas.values() if v[0] >= 400]
C.sort(key=lambda c: -c[2])
print(len(C), "celdas con ≥400 personas,", sum(c[2] for c in C), "personas")
def km(a, b): return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(25.7)))
# candidatos: celdas con ≥5,000 personas (urbanas de verdad)
cand = [c for c in C if c[2] >= 5000]
print(len(cand), "candidatos")
res = {"celdas": C, "cand": cand, "t": {}}
try: res["t"] = json.load(open("tiempos.json"))["t"]
except Exception: pass
for i, s in enumerate(cand):
    if str(i) in res["t"]: continue
    cerca = sorted([j for j, c in enumerate(C) if km(s, c) <= 10], key=lambda j: km(s, C[j]))[:99]
    coords = ";".join(f"{s[1]},{s[0]}" for _ in [0]) + ";" + ";".join(f"{C[j][1]},{C[j][0]}" for j in cerca)
    url = f"https://router.project-osrm.org/table/v1/driving/{coords}?sources=0&annotations=duration"
    for intento in range(4):
        try:
            out = subprocess.run(["curl", "-s", "--max-time", "60", "-A", "100030-mapa/1.0", url], capture_output=True, text=True).stdout
            d = json.loads(out)
            if d.get("code") == "Ok": break
        except Exception as e:
            d = {"code": str(e)}
        time.sleep(3 * (intento + 1))
    if d.get("code") != "Ok": print("falló", i, d.get("code")); continue
    res["t"][str(i)] = {str(j): round(t / 60, 1) for j, t in zip(cerca, d["durations"][0][1:]) if t is not None}
    if i % 10 == 0:
        json.dump(res, open("tiempos.json", "w")); print(i, "listo", flush=True)
    time.sleep(1.1)
json.dump(res, open("tiempos.json", "w"))
print("fin", len(res["t"]))
