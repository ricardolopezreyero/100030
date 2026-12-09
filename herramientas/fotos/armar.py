# RLR · Paso 4: deja cada foto ganadora en 1000 × 1000 con fondo blanco (y una de 360 para las tarjetas),
# y escribe los créditos que piden las licencias (CC BY / BY-SA).
import json, os, html, concurrent.futures as cf
import numpy as np
from PIL import Image
from evaluar import RAIZ, ELEG, PROD, bajar, abrir, blanco
DEST = f"{RAIZ}/publico/fotos"; os.makedirs(f"{DEST}/m", exist_ok=True)

def cuadrar(im, fondo):
    a = np.asarray(im)
    if fondo > 0.55:
        nb = ~blanco(a); ys, xs = np.where(nb)
        if len(xs) > 50:
            x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            im = im.crop((x0, y0, x1, y1))
        w, h = im.size; lado = int(max(w, h) * 1.14)
        lienzo = Image.new("RGB", (lado, lado), (255, 255, 255)); lienzo.paste(im, ((lado - w) // 2, (lado - h) // 2)); return lienzo
    w, h = im.size; lado = min(w, h)
    return im.crop(((w - lado) // 2, (h - lado) // 2, (w - lado) // 2 + lado, (h - lado) // 2 + lado))

def uno(k, x):
    try:
        try: f = bajar(x["full"])
        except Exception: f = bajar(x["eval"])
        im = abrir(f); im.thumbnail((2000, 2000)); im = cuadrar(im, x["fondo"])
        im.resize((1000, 1000), Image.LANCZOS).save(f"{DEST}/{k}.jpg", "JPEG", quality=80, optimize=True, progressive=True)
        im.resize((360, 360), Image.LANCZOS).save(f"{DEST}/m/{k}.webp", "WEBP", quality=76, method=5)
        return k, None
    except Exception as e:
        return k, str(e)[:100]

if __name__ == "__main__":
    import sys
    el = json.load(open(ELEG)); solo = set(sys.argv[1:])
    trabajos = [(k, x) for k, x in el.items() if not solo or k in solo]
    with cf.ThreadPoolExecutor(10) as ex:
        errores = [r for r in ex.map(lambda t: uno(*t), trabajos) if r[1]]
    for k in errores: print("error", k)
    cred = {k: {"t": x["titulo"], "a": x["autor"][:80], "l": x["lic"].strip(), "u": x["pagina"], "s": x["src"].split(":")[0]} for k, x in el.items() if os.path.exists(f"{DEST}/{k}.jpg")}
    json.dump(cred, open(f"{DEST}/creditos.json", "w"), ensure_ascii=False)
    filas = "\n".join(f'<tr><td>{html.escape(PROD[k][1])}</td><td><a href="{html.escape(c["u"])}" rel="nofollow noopener" target="_blank">{html.escape(c["t"] or "foto")}</a></td><td>{html.escape(c["a"] or "—")}</td><td>{html.escape(c["l"])}</td></tr>'
                      for k, c in sorted(cred.items(), key=lambda t: int(t[0])))
    open(f"{RAIZ}/publico/creditos.html", "w").write(f"""<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="author" content="Ricardo López Reyero"><title>Créditos de fotos · 100030</title><link rel="icon" href="/icono-192.png">
<style>body{{font:15px/1.5 system-ui,sans-serif;margin:0;padding:24px;color:#14161a;max-width:1100px;margin:auto}}h1{{font-size:24px}}table{{border-collapse:collapse;width:100%;font-size:13px}}td,th{{border-bottom:1px solid #e6e8ec;padding:6px 8px;text-align:left;vertical-align:top}}a{{color:#b35f00}}</style></head>
<body><p><a href="/">← Volver a 100030</a></p><h1>Créditos de fotos</h1>
<p>Las fotos de los productos son representativas y vienen de bancos con licencias libres que permiten uso comercial: Wikimedia Commons, Openverse (Flickr y otros) y Open Food Facts. Se recortaron y se pusieron sobre fondo blanco en 1000 × 1000. Gracias a sus autores.</p>
<table><thead><tr><th>Producto</th><th>Foto original</th><th>Autor</th><th>Licencia</th></tr></thead><tbody>
{filas}
</tbody></table></body></html>""")
    print("fotos:", len(cred), "errores:", len(errores))
