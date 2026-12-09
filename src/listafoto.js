// RLR · Lista por foto: alguien le toma foto a su lista escrita a mano y la leemos contra los 1,000 productos.
// Lo que tenemos se pone en el carrito; lo que no tenemos se dice con claridad: «ese no lo tenemos».
// POST /api/lista-foto (multipart, campo «foto») → { ok, renglones: [{ escrito, id, cantidad, opciones }] }
import Anthropic from "@anthropic-ai/sdk";

const MODELO = "claude-opus-5-5";
const MAX_BYTES = 6 * 1024 * 1024;
const TIPOS = { "image/jpeg": 1, "image/png": 1, "image/webp": 1, "image/gif": 1 };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

// El catálogo como texto fijo (siempre igual, byte por byte) para que quede en caché entre fotos
let TEXTO = null;
function catalogoTexto(cat) {
  if (TEXTO) return TEXTO;
  const filas = [...cat.values()].sort((a, b) => a[0] - b[0]).map(([id, n, pr, , , , marca]) => `${id} | ${n} | ${pr || ""}${marca ? " | " + marca : ""}`);
  TEXTO = `CATÁLOGO DE LA TIENDA (exactamente ${filas.length} productos; formato: id | nombre | presentación | marca; «kg» = se vende por kilo)\n` + filas.join("\n");
  return TEXTO;
}

const INSTRUCCIONES = `Eres quien surte en un súper de Torreón, México, con exactamente 1,000 productos. Te llega la foto de una lista del súper, casi siempre escrita a mano, en español mexicano, a veces con faltas de ortografía, abreviaturas o marcas ("coca", "maseca", "papel de baño").

Lee cada renglón de la lista en el orden en que está escrito y relaciónalo con UN producto del catálogo:
- id: el producto del catálogo que mejor corresponde a lo que la persona quiso decir. Si pidió una marca que no tenemos pero sí el mismo producto genérico, elige el más parecido. Si en el catálogo no hay nada que sirva para eso, id = 0 (no lo tenemos). Nunca inventes un id que no esté en el catálogo.
- opciones: hasta 3 ids más del catálogo que también podrían ser lo que pidió (otra presentación, otra marca). Vacío si no hay o si id = 0.
- cantidad: si el producto se vende por kilo («kg»), la cantidad en kilos (½ kilo = 0.5; si no dice, 1). Si no, el número de piezas o paquetes de esa presentación (si no dice, 1). "Una docena de huevos" con presentación de 12 piezas = 1.
- escrito: el renglón tal como lo leíste, corto y legible (corrige solo lo indispensable).

Ignora tachones, títulos ("lista", "súper"), fechas y cuentas. Si la foto no es una lista o no se lee nada, regresa renglones vacío.`;

const ESQUEMA = {
  type: "object",
  properties: {
    renglones: {
      type: "array",
      items: {
        type: "object",
        properties: {
          escrito: { type: "string" },
          id: { type: "integer" },
          cantidad: { type: "number" },
          opciones: { type: "array", items: { type: "integer" } },
        },
        required: ["escrito", "id", "cantidad", "opciones"],
        additionalProperties: false,
      },
    },
  },
  required: ["renglones"],
  additionalProperties: false,
};

async function llave(env) {
  if (env.ANTHROPIC && typeof env.ANTHROPIC.get === "function") { try { return await env.ANTHROPIC.get(); } catch { return env.ANTHROPIC_API_KEY || null; } }
  return env.ANTHROPIC_API_KEY || null;
}

function base64(buf) {
  const b = new Uint8Array(buf); let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function leerListaFoto(req, env, cat, registro) {
  if (req.method !== "POST") return json({ error: "Usa POST" }, 405);
  const ip = req.headers.get("cf-connecting-ip") || "local";
  if (!(await registro.cupoDe("lf:" + ip, 20))) return json({ error: "Ya leímos muchas fotos desde esta conexión. Intenta en una hora o escribe tu lista." }, 429);
  let foto;
  try { foto = (await req.formData()).get("foto"); } catch { return json({ error: "No llegó la foto." }, 400); }
  if (!foto || typeof foto === "string") return json({ error: "No llegó la foto." }, 400);
  if (!TIPOS[foto.type]) return json({ error: "Manda la foto en JPG, PNG o WEBP." }, 415);
  if (foto.size > MAX_BYTES) return json({ error: "La foto pesa demasiado (máximo 6 MB)." }, 413);

  const apiKey = await llave(env);
  if (!apiKey) return json({ error: "La lectura de fotos no está encendida todavía." }, 503);
  const client = new Anthropic({ apiKey });

  let r;
  try {
    r = await client.beta.messages.create({
      model: MODELO,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: ESQUEMA } },
      system: [
        { type: "text", text: INSTRUCCIONES },
        { type: "text", text: catalogoTexto(cat), cache_control: { type: "ephemeral", ttl: "1h" } },
      ],
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: foto.type, data: base64(await foto.arrayBuffer()) } },
          { type: "text", text: "Esta es mi lista del súper. Léela renglón por renglón y relaciónala con el catálogo." },
        ],
      }],
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "Estamos leyendo muchas fotos. Intenta en un minuto." }, 503);
    if (e instanceof Anthropic.APIError) { console.error("lista-foto", e.status, e.message); return json({ error: "No pudimos leer la foto. Intenta otra vez." }, 502); }
    console.error("lista-foto", e); return json({ error: "No pudimos leer la foto. Intenta otra vez." }, 502);
  }
  if (r.stop_reason === "refusal") return json({ error: "No pudimos leer esa foto." }, 422);
  const t = r.content.find((b) => b.type === "text");
  let d; try { d = JSON.parse(t?.text || ""); } catch { return json({ error: "No pudimos leer la foto. Intenta otra vez." }, 502); }

  // Solo ids que existen; cantidades sensatas
  const renglones = (d.renglones || []).slice(0, 80).map((x) => {
    const p = cat.get(x.id) || null, kg = p && p[2] === "kg";
    let q = Number(x.cantidad) || 1; q = kg ? Math.min(20, Math.max(0.25, Math.round(q * 4) / 4)) : Math.min(50, Math.max(1, Math.round(q)));
    return { escrito: String(x.escrito || "").slice(0, 80), id: p ? p[0] : null, cantidad: p ? q : 1, opciones: p ? (x.opciones || []).filter((o) => o !== p[0] && cat.has(o)).slice(0, 3) : [] };
  }).filter((x) => x.escrito);
  const nada = renglones.filter((x) => !x.id).map((x) => x.escrito.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60)).filter((x) => x.length >= 2).slice(0, 12);
  if (nada.length) await registro.falta(nada, "foto").catch(() => {});
  console.log("lista-foto", JSON.stringify({ n: renglones.length, si: renglones.filter((x) => x.id).length, uso: r.usage }));
  return json({ ok: true, renglones });
}
