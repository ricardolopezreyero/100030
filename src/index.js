// RLR · 100030 · Ricardo López Reyero · CapitalTorreon
// Un Worker: sirve la tienda (publico/), lleva los carritos compartidos (uno por código, en vivo) y guarda los
// pedidos y los «avísame cuando lleguen a mi ciudad».
import { DurableObject } from "cloudflare:workers";
import { verificarPase } from "./verificar.js";
import { atenderSolicitudes } from "./solicitudes.js";
import { leerListaFoto } from "./listafoto.js";
import { atenderReferidos, atribuirPedido, esAdmin } from "./referidos.js";
// Texto de lo que no tenemos: minúsculas, sin espacios de más, 2 a 60 letras, máximo 12 por envío
const limpiarFaltas = (t) => [...new Set((Array.isArray(t) ? t : [t]).map((x) => String(x || "").toLowerCase().replace(/[^\p{L}\p{N} %.,-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 60)).filter((x) => x.length >= 2))].slice(0, 12);
export { Referidos } from "./referidos.js";
import { momento, cotizar, esBasico, pagoSurtidor, TURNOS, CURVA, TARIFA, PASOS } from "./motor/index.js";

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
  async pedido(p) {
    await this.ctx.storage.put("p:" + p.folio, p);
    const k = "h:" + horaClave(Date.now()); await this.ctx.storage.put(k, ((await this.ctx.storage.get(k)) || 0) + 1); // pedidos por hora para el motor
    return true;
  }
  // Pedidos de los últimos 60 minutos (la hora en curso + la parte que falta de la anterior)
  async ultimaHora() {
    const t = Date.now(), f = (t % 3600000) / 3600000;
    const [a, b] = await Promise.all([this.ctx.storage.get("h:" + horaClave(t)), this.ctx.storage.get("h:" + horaClave(t - 3600000))]);
    return (a || 0) + (b || 0) * (1 - f);
  }
  // Solicitudes de trabajo (bodega y reparto): datos aquí, currículum en R2
  async solicitud(s) { await this.ctx.storage.put("s:" + String(9e15 - s.t).padStart(16, "0") + ":" + s.id, s); await this.ctx.storage.put("si:" + s.id, s.t + ":" + s.id); return true; }
  async solicitudes() { return [...(await this.ctx.storage.list({ prefix: "s:", limit: 1000 })).values()]; }
  async unaSolicitud(id) { const k = await this.ctx.storage.get("si:" + id); if (!k) return null; const [t] = k.split(":"); return (await this.ctx.storage.get("s:" + String(9e15 - Number(t)).padStart(16, "0") + ":" + id)) || null; }
  // Sin captcha: máximo 6 solicitudes por conexión por hora
  async cupoDe(k, max) { k = "qc:" + k + ":" + new Date().toISOString().slice(0, 13); const n = (await this.ctx.storage.get(k)) || 0; if (n >= max) return false; await this.ctx.storage.put(k, n + 1); return true; }
  async cupo(ip) { const k = "q:" + ip + ":" + new Date().toISOString().slice(0, 13), n = (await this.ctx.storage.get(k)) || 0; if (n >= 6) return false; await this.ctx.storage.put(k, n + 1); return true; }
  // RLR · Lo que piden y no tenemos (buscador, dictado y foto): solo el texto y cuántas veces, sin saber quién.
  // Es la lista para cambiar los productos que no se mueven por los que la gente sí busca (siempre 1,000).
  async falta(textos, origen) {
    for (const t of textos) { const k = "f:" + t, x = (await this.ctx.storage.get(k)) || { n: 0, o: {}, u: 0 }; x.n++; x.o[origen] = (x.o[origen] || 0) + 1; x.u = Date.now(); await this.ctx.storage.put(k, x); }
    return true;
  }
  async faltas() { return [...(await this.ctx.storage.list({ prefix: "f:", limit: 5000 })).entries()].map(([k, x]) => ({ t: k.slice(2), ...x })).sort((a, b) => b.n - a.n); }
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
// Auditoría GPT Astra 6.3 (12-dic-2026): la fila G (bebidas, bebidas vegetales, frutos secos, pan) está frente al frío,
// así que se recoge al volver de frutas y verduras y no a mitad del zigzag (en la ruta de ejemplo de Astra, de 92.8 a 74.6 m).
const FILA_G = new Set([5, 20, 22, 3]);
const rango = (x) => (x.zona === "seco" && !x.ubicacion && FILA_G.has(x.pasillo) ? 2.5 : rangoZona(x.zona));
let CATALOGO = null;
async function catalogo(env, u) { if (!CATALOGO) { const r = await env.ASSETS.fetch(new Request(new URL("/catalogo.json", u))); const j = await r.json(); CATALOGO = new Map(j.p.map((x) => [x[0], x])); } return CATALOGO; }
export function listaDeSurtido(items, cat) {
  const cmp = new Intl.Collator("es", { numeric: true }).compare;
  return items.map(([id, q]) => { const x = cat.get(Number(id)) || []; return { id: Number(id), q, n: x[1] || "", pr: x[2] || "", pasillo: x[3] ?? 99, zona: x[7] || "seco", ubicacion: x[8] || "", contenedor: x[9] || "", peso_g: x[11] ?? null }; })
    .sort((a, b) => (rango(a) - rango(b)) || (a.ubicacion && b.ubicacion ? cmp(a.ubicacion, b.ubicacion) : (a.ubicacion ? -1 : b.ubicacion ? 1 : 0)) || (rangoPasillo(a.pasillo) - rangoPasillo(b.pasillo)) || (a.id - b.id));
}
// RLR · Motor: la cuota de entrega se calcula aquí con los precios del catálogo (no con lo que mande el navegador)
const horaClave = (t) => new Date(t).toISOString().slice(0, 13);
const horaLocal = (zona) => Number(new Intl.DateTimeFormat("es-MX", { hour: "numeric", hourCycle: "h23", timeZone: zona || "America/Monterrey" }).format(new Date()));
let TIENDA = null;
async function tienda(env, u) { if (!TIENDA) { try { TIENDA = await (await env.ASSETS.fetch(new Request(new URL("/tienda.json", u)))).json(); } catch { TIENDA = {}; } } return TIENDA; }
async function cotizacion(env, u, items, cuando) {
  const [cat, ti, ult] = await Promise.all([catalogo(env, u), tienda(env, u), registro(env).ultimaHora().catch(() => 0)]);
  let sub = 0, hayBasico = false;
  for (const [id, q] of (Array.isArray(items) ? items : []).slice(0, 1000)) { const x = cat.get(Number(id)); const n = Number(q); if (!x || !(n > 0)) continue; sub += x[4] * n; if (esBasico({ n: x[1], pasillo: x[3] })) hayBasico = true; }
  const mo = momento({ hora: horaLocal(ti.motor?.zona), pedidosUltimaHora: ult, turnos: ti.motor?.turnos || TURNOS, curva: ti.motor?.curva || CURVA });
  return cotizar({ momento: mo, subtotal: Math.round(sub * 100) / 100, hayBasico, cuando: cuando === "ya" || !cuando ? "ya" : "prog", gratisDesde: ti.envioGratisDesde ?? 599 });
}
const sala = (env, codigo) => env.SALA.get(env.SALA.idFromName(codigo));
const registro = (env) => env.REGISTRO.get(env.REGISTRO.idFromName("casa"));
const vista = (s) => (s ? { v: s.v, items: s.items, gente: s.gente, pagado: s.pagado } : { error: "no" });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), ruta = u.pathname, m = req.method;
    if (ruta === "/api/salud") return json({ ok: 1, productos: 1000 });

    // Motor: cotización de la cuota de entrega (vale 10 minutos; lo que se ve antes de pagar es lo que se cobra)
    if (ruta === "/api/cuota") {
      let d = {}; if (m === "POST") { try { d = await req.json(); } catch { return json({ error: "datos" }, 400); } }
      return json(await cotizacion(env, u, d.items, d.cuando));
    }
    // Motor: el día completo, hora por hora, para el equipo (presión, cuota, bono y paso de protección)
    if (ruta === "/api/motor" && m === "GET") {
      const ti = await tienda(env, u), turnos = ti.motor?.turnos || TURNOS, curva = ti.motor?.curva || CURVA;
      const horas = Object.keys(curva).map((h) => { const mo = momento({ hora: +h, turnos, curva }); return { ...mo, cuota: cotizar({ momento: mo }).cuota }; });
      return json({ ahora: await cotizacion(env, u, [], "ya"), horas, tarifa: TARIFA, pasos: PASOS });
    }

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
      // Motor: la cuota que el cliente vio y aceptó se respeta; se guarda junto a la del momento y el variable del surtidor
      try {
        const cat = await catalogo(env, u), c = await cotizacion(env, u, p.items, p.cuando || "ya"), vio = d.cot && +d.cot.vence > Date.now() ? +d.cot.envio : null;
        p.motor = { nivel: c.nivel, presion: c.presion, bono: c.bono, cuotaAhora: c.envio, cuotaVista: vio, cobrado: p.env, respetada: vio === null || vio === p.env,
          surtidor: pagoSurtidor({ articulos: p.items.reduce((s, x) => s + (cat.get(Number(x[0]))?.[2] === "kg" ? 1 : Math.ceil(Number(x[1]) || 0)), 0), bono: c.bono }) };
      } catch {}
      // Referidos: si llegó por la liga de alguien, el pedido cuenta para esa persona (ver src/referidos.js)
      const ref = await atribuirPedido(env, u, d, p, quien, (await tienda(env, u)).referidos?.vigenciaDias);
      if (ref?.ok) p.ref = { codigo: ref.codigo, primero: ref.primero };
      await registro(env).pedido(p);
      return json({ ok: 1, folio: p.folio, motor: p.motor ? { nivel: p.motor.nivel, cobrado: p.motor.cobrado, respetada: p.motor.respetada, surtidor: p.motor.surtidor.total } : null, surtido: (p.surtido || []).map((x) => [x.zona, x.ubicacion, x.n, x.q]) });
    }
    if (ruta === "/api/avisame" && m === "POST") {
      let d; try { d = await req.json(); } catch { return json({ error: "datos" }, 400); }
      const a = { ciudad: String(d.ciudad || "").slice(0, 60), contacto: String(d.contacto || "").slice(0, 120), t: Date.now(), desde: req.cf?.city || "" };
      if (!a.contacto) return json({ error: "contacto" }, 400);
      await registro(env).avisame(a); return json({ ok: 1 });
    }
    if (ruta === "/api/falta" && m === "POST") {
      let d; try { d = await req.json(); } catch { return json({ error: "datos" }, 400); }
      const ts = limpiarFaltas(d.t), o = ["busca", "dicta"].includes(d.o) ? d.o : "busca";
      if (ts.length && (await registro(env).cupoDe("fa:" + (req.headers.get("cf-connecting-ip") || ""), 60))) await registro(env).falta(ts, o);
      return json({ ok: 1 });
    }
    if (ruta === "/api/falta" && m === "GET") { if (!(await esAdmin(req, env, u))) return json({ error: "solo la casa" }, 403); return json(await registro(env).faltas()); }
    // Solicitudes de trabajo (bodega y reparto)
    if (ruta === "/api/lista-foto") return leerListaFoto(req, env, await catalogo(env, u), registro(env));
    if (ruta.startsWith("/api/solicitud")) { const r = await atenderSolicitudes(req, env, u, registro(env)); if (r) return r; }
    // Referidos: código de cada persona, visitas por liga y panel de la casa
    if (ruta.startsWith("/api/ref")) { const r = await atenderReferidos(req, env, u); if (r) return r; }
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
    // Liga de un producto: /p/123-platano-tabasco?r=CODIGO → la tienda abre su ficha; WhatsApp ve su foto, nombre y precio
    const mp = ruta.match(/^\/p\/(\d{1,4})(?:-[a-z0-9-]*)?\/?$/);
    if (mp) {
      const x = (await catalogo(env, u)).get(Number(mp[1]));
      const r = await env.ASSETS.fetch(new Request(new URL("/", u), req));
      if (!x) return r;
      const precio = "$" + x[4].toLocaleString("es-MX", { minimumFractionDigits: x[4] % 1 ? 2 : 0 }) + (x[5] & 8 ? " el kilo" : "");
      const titulo = `${x[1]} · ${precio} · 100030`, desc = `${x[5] & 8 ? "Por kilo" : x[2]}. En tu casa en 30 minutos: mil productos de muy buenas marcas, a muy buenos precios.`;
      const foto = (await env.ASSETS.fetch(new Request(new URL(`/fotos/${x[0]}.jpg`, u), { method: "HEAD" }))).ok ? `${u.origin}/fotos/${x[0]}.jpg` : `${u.origin}/og.jpg?v=1`;
      const cuadrada = foto.includes("/fotos/");
      return new HTMLRewriter()
        .on('meta[property="og:title"]', { element: (e) => e.setAttribute("content", titulo) })
        .on('meta[property="og:description"]', { element: (e) => e.setAttribute("content", desc) })
        .on('meta[name="description"]', { element: (e) => e.setAttribute("content", desc) })
        .on('meta[property="og:url"]', { element: (e) => e.setAttribute("content", u.origin + ruta) })
        .on('meta[property="og:image"]', { element: (e) => e.setAttribute("content", foto) })
        .on('meta[property="og:image:secure_url"]', { element: (e) => e.setAttribute("content", foto) })
        .on('meta[property="og:image:alt"]', { element: (e) => e.setAttribute("content", x[1]) })
        .on('meta[property="og:image:width"]', { element: (e) => e.setAttribute("content", cuadrada ? "1000" : "1200") })
        .on('meta[property="og:image:height"]', { element: (e) => e.setAttribute("content", cuadrada ? "1000" : "630") })
        .on('meta[name="twitter:image"]', { element: (e) => e.setAttribute("content", foto) })
        .on('meta[name="twitter:title"]', { element: (e) => e.setAttribute("content", titulo) })
        .on("title", { element: (e) => e.setInnerContent(titulo) })
        .transform(r);
    }
    return env.ASSETS.fetch(req);
  },
};
// RLR · fin
