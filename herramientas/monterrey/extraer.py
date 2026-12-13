# RLR · 100030 · Monterrey en 30 minutos · Ricardo López Reyero
# Extrae hexágonos H3 (r8) con población del área metropolitana de Monterrey -> hex.json
import sqlite3, struct, math, json, sys
R = 20037508.342789244
def a3857(lat, lng): return lng * R / 180, math.log(math.tan((90 + lat) * math.pi / 360)) * R / math.pi
def alatlng(x, y): return math.degrees(2 * math.atan(math.exp(y / R * math.pi)) - math.pi / 2), x / R * 180
S, N, W, E = 25.40, 25.98, -100.75, -99.90
x0, y0 = a3857(S, W); x1, y1 = a3857(N, E)
c = sqlite3.connect(sys.argv[1])
tablas = [r[0] for r in c.execute("select name from sqlite_master where type='table' and name like 'rtree%node'")]
filas = c.execute("select geom, h3, population from population").fetchall()
out = []
for g, h3, pob in filas:
    flags = g[3]; env = (flags >> 1) & 7
    if env == 1:
        minx, maxx, miny, maxy = struct.unpack("<4d" if flags & 1 else ">4d", g[8:40]); x, y = (minx + maxx) / 2, (miny + maxy) / 2
    else:
        raise SystemExit("sin envolvente")
    if not (x0 <= x <= x1 and y0 <= y <= y1): continue
    lat, lng = alatlng(x, y)
    out.append([round(lat, 5), round(lng, 5), round(pob), h3])
json.dump(out, open(sys.argv[2], "w"))
print(len(out), "hexágonos", sum(o[2] for o in out), "personas")
