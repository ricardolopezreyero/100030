# RLR · Hoja de contacto para revisar a ojo las fotos elegidas (no se publica).
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
from evaluar import RAIZ, PROD, ELEG
el = json.load(open(ELEG)); ids = [k for k in sorted(el, key=int)]
ini, n = int(sys.argv[1]), int(sys.argv[2]); solo = set(sys.argv[4].split(",")) if len(sys.argv) > 4 else None
ids = [k for k in ids if (k in solo if solo else int(k) >= ini)][:n]
T = 200; cols = 8; filas = (len(ids) + cols - 1) // cols
h = Image.new("RGB", (cols * T, filas * (T + 34)), "white"); d = ImageDraw.Draw(h)
f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 12)
for i, k in enumerate(ids):
    x, y = (i % cols) * T, (i // cols) * (T + 34)
    im = Image.open(f"{RAIZ}/publico/fotos/m/{k}.webp").resize((T - 8, T - 8)); h.paste(im, (x + 4, y + 4))
    e = el[k]; d.text((x + 4, y + T - 2), f"{k}:{e['i']} {PROD[k][1][:24]}", fill="black", font=f)
    d.text((x + 4, y + T + 13), f"r{e['rel']} p{e['vis'][1]:.2f} s{e['vis'][0]:.2f} f{e['fondo']:.2f} {e['src'][9:14] if ':' in e['src'] else e['src'][:5]} {e['aptas']}/{e['candidatas']}", fill="#777", font=f)
out = sys.argv[3]; h.save(out, quality=80); print(out)
