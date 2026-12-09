# RLR · Paso 1b: DeepSeek escribe, en lotes de 40, cómo se VE cada producto en inglés y sin ambigüedad (para el juez visual).
import json, os, concurrent.futures as cf, ds
from consultas import CAT, PAS, SALIDA
SIS = """For each Mexican grocery product (id | name | size | aisle) write how a catalog photo of it LOOKS, in English, 4 to 9 words,
unambiguous (e.g. "zarzamora" -> "fresh blackberry fruits", "tuna" -> "prickly pear cactus fruits", "plátano macho" -> "green plantain bananas",
"chile pasilla" -> "dried dark pasilla chili peppers", "papel de baño" -> "rolls of white toilet paper", "leche" -> "carton of milk").
Return JSON {"r":[{"id":..,"v":".."}]}."""
cons = json.load(open(SALIDA))
def lote(xs):
    r = ds.pedir(SIS, "\n".join(f"{p[0]} | {p[1]} | {p[2]} | {PAS[p[3]]}" for p in xs))["r"]
    return {str(x["id"]): x["v"] for x in r}
falta = [p for p in CAT["p"] if not cons[str(p[0])].get("v")]
with cf.ThreadPoolExecutor(6) as ex:
    for r in ex.map(lote, [falta[i:i + 40] for i in range(0, len(falta), 40)]):
        for k, v in r.items():
            if k in cons: cons[k]["v"] = v
json.dump(cons, open(SALIDA, "w"), ensure_ascii=False, indent=0)
print("con descripción:", sum(1 for c in cons.values() if c.get("v")), [cons[k]["v"] for k in ("20", "29", "35", "48", "500")])
