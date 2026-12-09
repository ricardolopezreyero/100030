// RLR · Proxy temporal del motor de fotos de 100030: deja que el script local use DeepSeek sin sacar la llave de la bóveda.
export default {
  async fetch(req, env) {
    if (req.method !== "POST" || req.headers.get("x-clave") !== env.CLAVE) return new Response("no", { status: 403 });
    const llave = await env.DEEPSEEK_API_KEY.get();
    const r = await fetch("https://api.deepseek.com/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${llave}` }, body: await req.text() });
    return new Response(r.body, { status: r.status, headers: { "content-type": "application/json" } });
  },
};
