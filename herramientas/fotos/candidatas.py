# RLR · Paso 2: junta hasta 20 fotos candidatas por producto, solo de bancos con licencia que permite uso comercial y
# modificación: Wikimedia Commons, Openverse (Flickr y otros) y Open Food Facts (empaques reales, CC BY-SA).
import json, os, re, time, threading, html, urllib.request, urllib.parse, concurrent.futures as cf
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
CONS = json.load(open(f"{RAIZ}/datos/fotos/consultas.json"))
SALIDA = f"{RAIZ}/datos/fotos/candidatas.json"
UA = {"user-agent": "CatalogoFotos/1.0 (herramienta de catalogo de un supermercado; consultas en serie)"}
COMIDA = set(range(0, 26)) - {10}  # pasillos de comida y bebida (Open Food Facts); congelados también:
COMIDA |= {10}
CAT = json.load(open(f"{RAIZ}/publico/catalogo.json", encoding="utf-8"))
PAS = {p[0]: p[3] for p in CAT["p"]}

CM_LOCK = threading.Lock(); CM_T = [0.0]; CM_PAUSA = [0.0]
def get(url, intentos=4):
    for i in range(intentos):
        try:
            if "wikimedia.org" in url:  # Wikimedia pide consultas en serie: una a la vez, ~1 por segundo
                if time.time() < CM_PAUSA[0]: raise RuntimeError("commons en pausa")
                with CM_LOCK:
                    espera = CM_T[0] + 1.0 - time.time()
                    if espera > 0: time.sleep(espera)
                    CM_T[0] = time.time()
                    with urllib.request.urlopen(urllib.request.Request(url + "&maxlag=5", headers=UA), timeout=40) as r: return json.load(r)
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                ra = e.headers.get("retry-after"); espera = int(ra) if ra and ra.isdigit() else 30 * (i + 1)
                print("  429 de", url.split("/")[2], "espero", espera, flush=True)
                if "wikimedia.org" in url:
                    CM_PAUSA[0] = time.time() + 900; raise RuntimeError("commons 429, pausa 15 min")
                time.sleep(espera); continue
            if i == intentos - 1: raise
        except Exception:
            if i == intentos - 1: raise
            time.sleep(2 * (i + 1))

LIBRE = re.compile(r"^(public domain|pd|cc0|cc[ -]?zero|cc by(-sa)?( \d\.\d)?|cc-by(-sa)?(-\d\.\d)?|attribution|no restrictions)", re.I)
def limpio(t): return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t or ""))).strip()[:120]

def commons(q, n):
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "format": "json", "generator": "search",
        "gsrsearch": q + " filetype:bitmap", "gsrnamespace": 6, "gsrlimit": n, "prop": "imageinfo", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": 330})
    d = get(u); out = []
    for p in sorted((d.get("query") or {}).get("pages", {}).values(), key=lambda x: x.get("index", 99)):
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {})
        lic = md.get("LicenseShortName", {}).get("value", "")
        if not LIBRE.match(lic) or re.search(r"NC|ND", lic) or ii.get("mime") not in ("image/jpeg", "image/png", "image/webp"): continue
        w, h = ii.get("width", 0), ii.get("height", 0)
        full = ii["url"] if w <= 1280 else re.sub(r"/\d+px-", "/1280px-", ii["thumburl"])
        out.append({"src": "commons", "eval": ii["thumburl"], "full": full, "w": w, "h": h, "titulo": p["title"][5:].rsplit(".", 1)[0],
                    "desc": limpio(md.get("ImageDescription", {}).get("value", ""))[:100], "lic": lic, "autor": limpio(md.get("Artist", {}).get("value", "")), "pagina": ii.get("descriptionurl", "")})
    return out

OV_LOCK = threading.Lock(); OV_T = [0.0]
def openverse(q, n):
    with OV_LOCK:  # 100/min de ráfaga, 1000/día sin cuenta
        espera = OV_T[0] + 0.75 - time.time()
        if espera > 0: time.sleep(espera)
        OV_T[0] = time.time()
    u = "https://api.openverse.org/v1/images/?" + urllib.parse.urlencode({"q": q, "license_type": "commercial,modification", "page_size": n, "mature": "false"})
    d = get(u); out = []
    for r in d.get("results", []):
        if r.get("license") in ("nc", "nd") or not r.get("url"): continue
        url = r["url"]; ev = url
        m = re.match(r"(https://upload\.wikimedia\.org/wikipedia/commons)/(\w/\w\w)/([^/?]+)$", url)
        if m and re.search(r"\.(jpe?g|png|webp)$", url, re.I):
            ev = f"{m[1]}/thumb/{m[2]}/{m[3]}/330px-{m[3]}"; url = url if (r.get("width") or 0) <= 1280 else f"{m[1]}/thumb/{m[2]}/{m[3]}/1280px-{m[3]}"
        elif "wikimedia" in url: continue
        out.append({"src": "openverse:" + r.get("source", ""), "eval": ev, "full": url, "w": r.get("width") or 0, "h": r.get("height") or 0,
                    "titulo": limpio(r.get("title")), "desc": ", ".join(t["name"] for t in (r.get("tags") or [])[:8])[:100], "lic": "CC " + r["license"].upper() + " " + (r.get("license_version") or ""),
                    "autor": limpio(r.get("creator")), "pagina": r.get("foreign_landing_url", "")})
    return out

def off(q, n):
    u = "https://search.openfoodfacts.org/search?" + urllib.parse.urlencode({"q": q, "page_size": n * 2, "fields": "code,product_name,brands,image_front_url"})
    d = get(u); out = []
    for h in d.get("hits", []):
        im = h.get("image_front_url")
        if not im: continue
        out.append({"src": "openfoodfacts", "eval": im, "full": re.sub(r"\.400\.jpg$", ".full.jpg", im), "w": 0, "h": 0,
                    "titulo": limpio(h.get("product_name")), "desc": ", ".join(b.split(":")[-1] for b in h.get("brands") or [])[:60],
                    "lic": "CC BY-SA 3.0", "autor": "Colaboradores de Open Food Facts", "pagina": f"https://world.openfoodfacts.org/product/{h['code']}"})
        if len(out) >= n: break
    return out

def producto(pid):
    c = CONS[pid]; res = []; err = []
    for f, args in ((openverse, (c["en"], 20)), (commons, (c["en"] + " white background", 10)),
                    *(((off, (c["es"], 6)),) if c.get("empacado") and PAS[int(pid)] in COMIDA else ())):
        try: res += f(*args)
        except Exception as e:
            if "pausa" not in str(e): err.append(f"{f.__name__}: {e}")
    vistos, uno = set(), []
    for x in res:
        k = re.sub(r"^.*/|\W", "", x["full"].split("?")[0])[-60:]
        if k in vistos: continue
        vistos.add(k); uno.append(x)
    return pid, uno[:26], err

if __name__ == "__main__":
    hecho = json.load(open(SALIDA)) if os.path.exists(SALIDA) else {}
    falta = [k for k in CONS if k not in hecho or not hecho[k]]
    with cf.ThreadPoolExecutor(6) as ex:
        for i, (pid, xs, err) in enumerate(ex.map(producto, falta)):
            hecho[pid] = xs
            if err: print(pid, err[:2])
            if i % 25 == 0:
                print("candidatas:", len(hecho), time.strftime("%H:%M:%S"), flush=True); json.dump(hecho, open(SALIDA, "w"), ensure_ascii=False)
    json.dump(hecho, open(SALIDA, "w"), ensure_ascii=False)
    n = [len(v) for v in hecho.values()]
    print("productos:", len(n), "promedio:", sum(n) / len(n), "sin candidatas:", sum(1 for x in n if x == 0))
