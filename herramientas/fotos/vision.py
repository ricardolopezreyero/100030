# RLR · Paso 3b: juez visual. CLIP (corre en la Mac) mira cada candidata y dice si de verdad es el producto,
# comparándola contra distractores (personas, dibujos, documentos, platillos, plantas, otros objetos).
# Correr con ~/Code/100030/.venv-fotos/bin/python
import json, os, concurrent.futures as cf
import torch, open_clip
from PIL import Image
import re
from evaluar import RAIZ, CAND, PROD, bajar, abrir
PASP = {k: v[3] for k, v in PROD.items()}
CONS = json.load(open(f"{RAIZ}/datos/fotos/consultas.json"))
VIS = f"{RAIZ}/datos/fotos/vision.json"
DIS = ["a photo of a person", "a cooked meal served on a plate", "a glass of a drink", "a store shelf full of products", "a drawing or illustration", "a document, poster or screenshot with text", "a landscape or a building",
       "an animal", "a cooked dish on a plate", "a plant growing in the ground or a tree", "a market stall with many different products",
       "a phone or an electronic device", "clothing", "a logo"]
dev = "mps" if torch.backends.mps.is_available() else "cpu"
modelo, _, prep = open_clip.create_model_and_transforms("ViT-B-32", pretrained="laion2b_s34b_b79k", device=dev); modelo.eval()
tok = open_clip.get_tokenizer("ViT-B-32")
@torch.no_grad()
def textos(ts): e = modelo.encode_text(tok(ts).to(dev)); return e / e.norm(dim=-1, keepdim=True)
TD = textos(DIS)
def cargar(url):
    try: return prep(abrir(bajar(url)))
    except Exception: return None
if __name__ == "__main__":
    cand = json.load(open(CAND)); vis = json.load(open(VIS)) if os.path.exists(VIS) else {}
    pend = [k for k, v in cand.items() if v and (k not in vis or len(vis[k]) != len(v) or any(x and len(x) < 3 for x in vis[k]))]
    print("productos por mirar:", len(pend), flush=True)
    with cf.ThreadPoolExecutor(16) as ex:
        for n, k in enumerate(pend):
            c = CONS[k]; tp = textos([f"a product photo of {c.get('v') or c['en']}", f"{c.get('v') or c['en']} isolated on a white background", f"a photo of {c['en']}"])
            ims = list(ex.map(lambda x: cargar(x["eval"]), cand[k]))
            ok = [i for i, im in enumerate(ims) if im is not None]; res = [None] * len(ims)
            if ok:
                with torch.no_grad():
                    e = modelo.encode_image(torch.stack([ims[i] for i in ok]).to(dev)); e = e / e.norm(dim=-1, keepdim=True)
                    sp = (e @ tp.T).max(dim=1).values; sd = e @ TD.T
                    logits = torch.cat([sp[:, None], sd], dim=1) * 100; p = logits.softmax(dim=1)[:, 0]
                pas = PASP[k]; quita = []
                if pas in (9,) or re.search(r"rostizad|caldo|guisad|listo|lista|preparad", PROD[k][1], re.I): quita += [1, 8]   # comida lista: el platillo ES el producto
                if pas in (5, 19, 20, 25) or re.search(r"jugo|agua|bebida|licuado|café|té ", PROD[k][1], re.I): quita += [2]       # bebidas: el vaso ES el producto
                if quita: sd = sd.clone(); sd[:, quita] = -1
                mg = sp - sd.max(dim=1).values  # margen contra el distractor más parecido (platillo, persona, texto…)
                for j, i in enumerate(ok): res[i] = [round(float(sp[j]), 4), round(float(p[j]), 3), round(float(mg[j]), 4)]
            vis[k] = res
            if n % 25 == 0: print("vistos:", len(vis), flush=True); json.dump(vis, open(VIS, "w"))
    json.dump(vis, open(VIS, "w")); print("vistos:", len(vis))
