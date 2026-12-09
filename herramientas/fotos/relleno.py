# RLR · Paso 5: ningún producto se queda en blanco. Los que no tienen foto aprobada llevan una tarjeta amarilla clara
# con el emoji que mejor lo dibuja (DeepSeek lo escoge, lotes de 40) y su nombre; así también se limpian fotos viejas.
import json, os, sys, unicodedata, concurrent.futures as cf
from PIL import Image, ImageDraw, ImageFont
import ds
from evaluar import RAIZ, ELEG, PROD, PAS
CAT = json.load(open(f"{RAIZ}/publico/catalogo.json", encoding="utf-8"))
ICP = {p["id"]: p["ic"] for p in CAT["pasillos"]}
EMO = f"{RAIZ}/datos/fotos/emojis.json"; DEST = f"{RAIZ}/publico/fotos"
FUE = "/System/Library/Fonts/Apple Color Emoji.ttc"; LETRA = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
SIS = """Para cada producto de un súper en México escoge UN solo emoji que lo dibuje lo más literal posible (velas de cumpleaños 🕯️, papel higiénico 🧻, salsa picante 🌶️, cereal 🥣, detergente 🧴, pila AA 🔋). Usa emojis estándar Unicode 13 o anteriores. Devuelve JSON {"e":{"<id>":"<emoji>"}}."""

def emojis(ks):
    e = json.load(open(EMO)) if os.path.exists(EMO) else {}
    falta = [k for k in ks if k not in e]
    lotes = [falta[i:i + 40] for i in range(0, len(falta), 40)]
    def uno(ls): return ds.pedir(SIS, "\n".join(f"{k}: {PROD[k][1]} ({PROD[k][2]}, pasillo {PAS[PROD[k][3]]})" for k in ls)).get("e", {})
    with cf.ThreadPoolExecutor(6) as ex:
        for r in ex.map(uno, lotes): e.update({k: v.strip() for k, v in r.items() if k in PROD and v.strip()})
    json.dump(e, open(EMO, "w"), ensure_ascii=False, indent=0); return e

FE = ImageFont.truetype(FUE, 160)
def pinta(emo):  # el emoji a 160 px (el tamaño nativo de la fuente); None si la fuente no lo tiene
    im = Image.new("RGBA", (220, 220), (0, 0, 0, 0)); ImageDraw.Draw(im).text((110, 110), emo, font=FE, embedded_color=True, anchor="mm")
    caja = im.getbbox()
    if not caja or im.crop(caja).convert("L").getextrema()[1] < 10: return None
    a = im.crop(caja); return a if a.width > 60 else None

AMARILLO = (255, 244, 204)
def tarjeta(k, emo):
    g = pinta(emo) or pinta(ICP.get(PROD[k][3], "🛒")) or pinta("🛒")
    gm = g.resize((g.width * 13 // 10, g.height * 13 // 10), Image.LANCZOS)
    m = Image.new("RGB", (360, 360), AMARILLO); m.paste(gm, ((360 - gm.width) // 2, (360 - gm.height) // 2), gm)
    m.save(f"{DEST}/m/{k}.webp", "WEBP", quality=82, method=5)
    G = Image.new("RGB", (1000, 1000), AMARILLO); gg = g.resize((g.width * 5 // 2, g.height * 5 // 2), Image.LANCZOS)
    G.paste(gg, ((1000 - gg.width) // 2, 400 - gg.height // 2), gg)
    d = ImageDraw.Draw(G); nom = PROD[k][1]; t = 56
    while t > 30 and d.textlength(nom, font=ImageFont.truetype(LETRA, t)) > 860: t -= 2
    f = ImageFont.truetype(LETRA, t); d.text((500, 760), nom, font=f, fill=(90, 70, 20), anchor="mm")
    G.save(f"{DEST}/{k}.jpg", "JPEG", quality=84, optimize=True, progressive=True)

if __name__ == "__main__":
    el = json.load(open(ELEG)); faltan = [k for k in PROD if k not in el]
    e = emojis(faltan)
    for k in faltan: tarjeta(k, e.get(k, ""))
    json.dump(sorted(faltan, key=int), open(f"{DEST}/relleno.json", "w"))
    print("tarjetas amarillas:", len(faltan), "· con foto:", len(el))
