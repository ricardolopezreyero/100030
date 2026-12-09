// RLR · 100030 · Ricardo López Reyero · CapitalTorreon
// Un Worker: sirve la tienda (publico/), lleva los carritos compartidos (uno por código, en vivo) y guarda los
// pedidos y los «avísame cuando lleguen a mi ciudad».
import { DurableObject } from "cloudflare:workers";
import { verificarPase } from "./verificar.js";

const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const codigoNuevo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => LETRAS[b % LETRAS.length]).join("");
const limpioNombre = (s) => String(s || "").replace(/[<>]/g, "").trim().slice(0, 24) || "Invitado";
const DIAS7 = 7 * 86400000;

// RLR · Un carrito compartido: todos los que tienen el código agregan al mismo carrito; cada cambio sube la versión
export class Sala extends DurableObject {
  async estado() { return (await this.ctx.storage.get("s")) || null; }
  async crear(items, quien) {
    const s = { v: 1, creado: Date.now(), items: {}, gente: [limpioNombre(quien)], pagado: null };
    for (const [id, q] of Object.entries(items || {}).slice(0, 1000)) { const n = Number(q); if (Number(id) >= 1 && Number(id) <= 1000 && n > 0 && n <= 999) s.items[id] = { q: n, por: s.gente[0] }; }
    await this.ctx.storage.put("s", s); await this.ctx.storage.setAlarm(Date.now() + DIAS7); return s;
  }
  async poner(id, q, quien) {
    const s = await this.estado(); if (!s) return null;
    id = Number(id); q = Math.max(0, Math.min(999, Math.round(Number(q) * 2) / 2 || 0));
    if (!(id >= 1 && id <= 1000)) return s;
    const p = limpioNombre(quien); if (!s.gente.includes(p) && s.gente.length < 30) s.gente.push(p);
    if (q > 0) s.items[id] = { q, por: s.items[id]?.por && s.items[id].q >= q ? s.items[id].por : p }; else delete s.items[id];
    s.v++; await this.ctx.storage.put("s", s); return s;
  }
  async pagar(folio, quien) { const s = await this.estado(); if (!s) return null; s.pagado = { folio: String(folio).slice(0, 30), quien: limpioNombre(quien), t: Date.now() }; s.v++; await this.ctx.storage.put("s", s); return s; }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

// RLR · El registro de la casa: pedidos (sin datos de tarjeta) y personas que esperan su ciudad
export class Registro extends DurableObject {
  async pedido(p) { await this.ctx.storage.put("p:" + p.folio, p); return true; }
  async avisame(a) { const k = "a:" + Date.now() + ":" + Math.random().toString(36).slice(2, 6); await this.ctx.storage.put(k, a); return true; }
}

// RLR · Lista de surtido: el orden en que se recorre la bodega una sola vez (ver docs/bodega). Por zona y, dentro de
// cada zona, por ubicación fija («3-E-07-2», «R-08-3») cuando ya exista; si no, por pasillo y producto.
// Bloque seco (limpieza, seco, farmacia, alcohol) = una sola parada, recorrida en el orden de pasillos del plano v2.
const ORDEN_ZONA = { bultos: 0, limpieza: 1, seco: 1, farmacia: 1, alcohol: 1, "frutas y verduras": 2, frio: 3, congelado: 4 };
// Mientras no haya ubicación: pasillo 1 (hogar…limpieza/lavandería) → pasillo 2 (higiene…botanas) → pasillo 3 (abarrotes) → fila G (bebidas, frutos secos, pan).
const ORDEN_PASILLO = [
  38, 37, 28, 29, 39, 40, 41, 26, 27,          // pasillo 1: ferretería y hogar, mascotas, papel, cocina, papelería, jardín, deporte, limpieza, lavandería
  30, 31, 33, 32, 34, 35, 36, 25, 24, 23,      // pasillo 2: higiene, bucal, piel y sol, femenino, bebés, farmacia, vitaminas, alcohol, dulces, botanas
  11, 12, 13, 8, 14, 15, 16, 17, 21, 18, 19,   // pasillo 3: arroz, leguminosas, latas, mariscos en lata, aceites, salsas, especias, chiles secos, harinas, desayuno, café
  5, 20, 22, 3,                                // fila G: agua y bebidas, bebidas vegetales, frutos secos, pan y tortillas
];
const rangoPasillo = (id) => { const i = ORDEN_PASILLO.indexOf(id); return i < 0 ? 100 + id : i; };
const rangoZona = (z) => ORDEN_ZONA[z] ?? 1;
let CATALOGO = null;
async function catalogo(env, u) { if (!CATALOGO) { const r = await env.ASSETS.fetch(new Request(new URL("/catalogo.json", u))); const j = await r.json(); CATALOGO = new Map(j.p.map((x) => [x[0], x])); } return CATALOGO; }
export function listaDeSurtido(items, cat) {
  const cmp = new Intl.Collator("es", { numeric: true }).compare;
  return items.map(([id, q]) => { const x = cat.get(Number(id)) || []; return { id: Number(id), q, n: x[1] || "", pr: x[2] || "", pasillo: x[3] ?? 99, zona: x[7] || "seco", ubicacion: x[8] || "", contenedor: x[9] || "", peso_g: x[11] ?? null }; })
    .sort((a, b) => (rangoZona(a.zona) - rangoZona(b.zona)) || (a.ubicacion && b.ubicacion ? cmp(a.ubicacion, b.ubicacion) : (a.ubicacion ? -1 : b.ubicacion ? 1 : 0)) || (rangoPasillo(a.pasillo) - rangoPasillo(b.pasillo)) || (a.id - b.id));
}
const sala = (env, codigo) => env.SALA.get(env.SALA.idFromName(codigo));
const registro = (env) => env.REGISTRO.get(env.REGISTRO.idFromName("casa"));
const vista = (s) => (s ? { v: s.v, items: s.items, gente: s.gente, pagado: s.pagado } : { error: "no" });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), ruta = u.pathname, m = req.method;
    if (ruta === "/api/salud") return json({ ok: 1, productos: 1000 });

    // Carrito compartido
    if (ruta === "/api/sala" && m === "POST") {
      let d; try { d = await req.json(); } catch { return json({ error: "datos" }, 400); }
      const codigo = codigoNuevo(); const s = await sala(env, codigo).crear(d.items, d.quien);
      return json({ codigo, ...vista(s) });
    }
    const ms = ruta.match(/^\/api\/sala\/([A-Z0-9]{4,8})$/);
    if (ms) {
      const st = sala(env, ms[1]);
      if (m === "GET") return json(vista(await st.estado()));
      if (m === "POST") {
        let d; try { d = await req.json(); } catch { return json({ error: "datos" }, 400); }
        if (d.pagado) return json(vista(await st.pagar(d.pagado, d.quien)));
        return json(vista(await st.poner(d.id, d.q, d.quien)));
      }
    }

    // Pedido (pago de demostración): se guarda para el equipo; nunca trae datos de tarjeta
    if (ruta === "/api/pedido" && m === "POST") {
      const t = await req.text(); if (t.length > 60000) return json({ error: "grande" }, 413);
      let d; try { d = JSON.parse(t); } catch { return json({ error: "datos" }, 400); }
      const quien = d.pase ? await verificarPase(d.pase, u.hostname).catch(() => null) : null;
      const p = { folio: String(d.folio || "").slice(0, 30), t: Date.now(), items: Array.isArray(d.items) ? d.items.slice(0, 1000) : [], sub: +d.sub || 0, env: +d.env || 0, tot: +d.tot || 0, dir: d.dir || null, cuando: String(d.cuando || "").slice(0, 60), notas: String(d.notas || "").slice(0, 200), fac: d.fac || null, pago: "demo", cuenta: quien ? { sub: quien.sub, email: quien.email, name: quien.name } : null, ciudad: req.cf?.city || "" };
      if (!/^C30-[\w-]+$/.test(p.folio)) return json({ error: "folio" }, 400);
      try { p.surtido = listaDeSurtido(p.items, await catalogo(env, u)); } catch {}
      await registro(env).pedido(p);
      return json({ ok: 1, folio: p.folio, surtido: (p.surtido || []).map((x) => [x.zona, x.ubicacion, x.n, x.q]) });
    }
    if (ruta === "/api/avisame" && m === "POST") {
      let d; try { d = await req.json(); } catch { return json({ error: "datos" }, 400); }
      const a = { ciudad: String(d.ciudad || "").slice(0, 60), contacto: String(d.contacto || "").slice(0, 120), t: Date.now(), desde: req.cf?.city || "" };
      if (!a.contacto) return json({ error: "contacto" }, 400);
      await registro(env).avisame(a); return json({ ok: 1 });
    }
    if (ruta.startsWith("/api/")) return json({ error: "ruta" }, 404);

    // Liga de carrito compartido: la misma página con su propia tarjeta para WhatsApp
    if (/^\/c\/[A-Za-z0-9]{4,8}$/.test(ruta)) {
      const r = await env.ASSETS.fetch(new Request(new URL("/", u), req));
      const titulo = "Te invitaron a un carrito de 100030", desc = "Agrega lo que haga falta al mismo carrito. Mil productos, en tu casa en 30 minutos.";
      return new HTMLRewriter()
        .on('meta[property="og:title"]', { element: (e) => e.setAttribute("content", titulo) })
        .on('meta[property="og:description"]', { element: (e) => e.setAttribute("content", desc) })
        .on('meta[property="og:url"]', { element: (e) => e.setAttribute("content", u.origin + ruta) })
        .on("title", { element: (e) => e.setInnerContent(titulo) })
        .transform(r);
    }
    return env.ASSETS.fetch(req);
  },
};
// RLR · fin
