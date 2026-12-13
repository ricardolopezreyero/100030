# RLR · 100030 · Monterrey en 30 minutos · Ricardo López Reyero
# Arma publico/monterrey/plan.json: bodegas con nombre de colonia y municipio (Nominatim, 1 por segundo, con caché)
# Después de correrlo, algunos nombres se corrigen a mano en plan.json (acentos y colonias conocidas de la zona 1).
import json, sys, time, subprocess, os, urllib.parse
T = sys.argv[1]; SAL = sys.argv[2]
plan = json.load(open(f"plan_{T}.json")); d = json.load(open("tiempos.json"))
C = d["celdas"]; zona = {int(k): v for k, v in plan["zona"].items()}
cache = json.load(open("geo.json")) if os.path.exists("geo.json") else {}
def geo(lat, lng):
    k = f"{lat:.4f},{lng:.4f}"
    if k not in cache:
        u = "https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=es&lat=%f&lon=%f" % (lat, lng)
        out = subprocess.run(["curl", "-s", "--max-time", "30", "-A", "100030-mapa/1.0", u], capture_output=True, text=True).stdout
        a = json.loads(out).get("address", {}); time.sleep(1.1)
        cache[k] = {"col": a.get("suburb") or a.get("neighbourhood") or a.get("quarter") or a.get("residential") or a.get("city_district") or "",
                    "mun": a.get("city") or a.get("town") or a.get("municipality") or a.get("county") or a.get("village") or ""}
        json.dump(cache, open("geo.json", "w"), ensure_ascii=False)
    return cache[k]
limpia = lambda s: s.replace("Colonia ", "").replace("Fraccionamiento ", "").strip()
bod = []
for k, (lat, lng) in enumerate(plan["elegidas"]):
    g = geo(lat, lng)
    mias = sorted([j for j in zona if zona[j] == k], key=lambda j: -C[j][2])
    cols = []
    for j in mias[:6]:
        n = limpia(geo(C[j][0], C[j][1])["col"])
        if n and n not in cols and n != limpia(g["col"]): cols.append(n)
        if len(cols) == 3: break
    bod.append({"lat": round(lat, 4), "lng": round(lng, 4), "nombre": limpia(g["col"]) or g["mun"], "municipio": g["mun"],
                "pob": sum(C[j][2] for j in mias), "alcanza": ", ".join(cols)})
    print(k + 1, bod[-1])
P = 0.0145
celdas = [[round(round(c[0] / P) * P, 4), round(round(c[1] / P) * P, 4), c[2], zona.get(j, -1)] for j, c in enumerate(C)]
json.dump({"T": plan["T"], "paso": 0.0145, "cub": plan["cub"], "total": plan["total"], "bodegas": bod, "celdas": celdas},
          open(SAL, "w"), ensure_ascii=False, separators=(",", ":"))
print("ok", os.path.getsize(SAL))
