# RLR · Llamadas a DeepSeek a través del proxy (la llave vive en la bóveda de Cloudflare).
import json, os, time, urllib.request
URL = "https://motor-fotos-100030.noisy-shape-4fc9.workers.dev"
CLAVE = open(os.path.join(os.path.dirname(__file__), ".clave")).read().strip()
def pedir(sistema, usuario, intentos=4):
    cuerpo = json.dumps({"model": "deepseek-chat", "temperature": 0.2, "response_format": {"type": "json_object"},
                         "messages": [{"role": "system", "content": sistema}, {"role": "user", "content": usuario}]}).encode()
    for i in range(intentos):
        try:
            req = urllib.request.Request(URL, data=cuerpo, headers={"content-type": "application/json", "x-clave": CLAVE, "user-agent": "catalogo-fotos/1.0"})
            with urllib.request.urlopen(req, timeout=180) as r:
                d = json.load(r)
            return json.loads(d["choices"][0]["message"]["content"])
        except Exception as e:
            print("  deepseek reintento", i + 1, e); time.sleep(3 * (i + 1))
    raise RuntimeError("deepseek falló")
