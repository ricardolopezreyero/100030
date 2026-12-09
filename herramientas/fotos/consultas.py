# RLR · Paso 1: DeepSeek escribe, en lotes de 40, cómo buscar la foto de cada uno de los 1,000 productos.
import json, os, concurrent.futures as cf, ds
RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
CAT = json.load(open(f"{RAIZ}/publico/catalogo.json", encoding="utf-8"))
PAS = {p["id"]: p["n"] for p in CAT["pasillos"]}
SALIDA = f"{RAIZ}/datos/fotos/consultas.json"
SIS = """Eres editor de fotografía de un súper en México. Para cada producto te doy id, nombre, presentación y pasillo.
Devuelve JSON {"r":[{"id":..,"en":"..","en2":"..","es":"..","empacado":true|false}]} con:
- en: búsqueda en inglés, 1 a 4 palabras, del objeto que se ve en la foto (genérico, sin marcas), p. ej. "banana", "milk carton", "toilet paper rolls", "dog kibble bag".
- en2: otra búsqueda en inglés distinta y más amplia (sinónimo o categoría), p. ej. "bananas bunch", "milk".
- es: búsqueda corta en español de México como aparece en la etiqueta del producto, p. ej. "leche deslactosada", "papel higiénico".
- empacado: true si el producto se vende en empaque comercial con etiqueta (lata, caja, bolsa, botella de marca); false si es fresco o a granel (fruta, verdura, carne por kilo, pan suelto, pieza)."""
def lote(xs):
    txt = "\n".join(f'{p[0]} | {p[1]} | {p[2]} | {PAS[p[3]]}' for p in xs)
    r = ds.pedir(SIS, "Productos:\n" + txt)["r"]
    return {int(x["id"]): x for x in r}
if __name__ == "__main__":
    os.makedirs(os.path.dirname(SALIDA), exist_ok=True)
    hecho = json.load(open(SALIDA)) if os.path.exists(SALIDA) else {}
    falta = [p for p in CAT["p"] if str(p[0]) not in hecho]
    lotes = [falta[i:i + 40] for i in range(0, len(falta), 40)]
    with cf.ThreadPoolExecutor(6) as ex:
        for r in ex.map(lote, lotes):
            for k, v in r.items(): hecho[str(k)] = v
            print("consultas:", len(hecho))
    json.dump(hecho, open(SALIDA, "w"), ensure_ascii=False, indent=0)
    print("faltan:", [p[0] for p in CAT["p"] if str(p[0]) not in hecho])
