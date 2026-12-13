# RLR · 100030 · Monterrey en 30 minutos · Ricardo López Reyero
# Tiempos reales desde puntos fijos de San Pedro (Valle Oriente y Del Valle) para escoger la bodega 1.
import json, math, time, subprocess
d = json.load(open("tiempos.json")); C = d["celdas"]
def km(a, b): return math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * math.cos(math.radians(25.7)))
P = {"Valle Oriente": (25.6449, -100.3220), "Gómez Morín y Vasconcelos": (25.6575, -100.3555), "Gómez Morín y Lázaro Cárdenas": (25.6480, -100.3560), "Del Valle (Río Missouri)": (25.6560, -100.3680)}
d["sp"] = []
for nom, s in P.items():
    cerca = sorted([j for j, c in enumerate(C) if km(s, c) <= 12], key=lambda j: km(s, C[j]))[:99]
    coords = f"{s[1]},{s[0]};" + ";".join(f"{C[j][1]},{C[j][0]}" for j in cerca)
    out = subprocess.run(["curl", "-s", "--max-time", "60", "-A", "100030-mapa/1.0", f"https://router.project-osrm.org/table/v1/driving/{coords}?sources=0&annotations=duration"], capture_output=True, text=True).stdout
    r = json.loads(out); time.sleep(1.5)
    i = len(d["cand"]); d["cand"].append([s[0], s[1], 0, nom]); d["sp"].append(i)
    d["t"][str(i)] = {str(j): round(t / 60, 1) for j, t in zip(cerca, r["durations"][0][1:]) if t is not None}
    for T in (12, 15): print(nom, T, sum(C[int(j)][2] for j, m in d["t"][str(i)].items() if m <= T))
json.dump(d, open("tiempos.json", "w"))
