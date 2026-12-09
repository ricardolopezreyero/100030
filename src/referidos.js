// RLR · 100030 · Referidos. Ricardo López Reyero.
// Cada persona tiene un código (6 letras) que viaja en las ligas que comparte: /p/123-platano?r=K7QM3X o /?r=K7QM3X.
// Quien llega por esa liga queda ligado a ese código (primer toque, vigente N días) y sus pedidos cuentan para quien
// lo invitó. Aquí vive el registro: códigos, visitas, personas y pedidos atribuidos. Panel privado: /referidos.
import { DurableObject } from "cloudflare:workers";
import { verificarPase } from "./verificar.js";
const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const LETRAS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const nuevoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => LETRAS[b % LETRAS.length]).join("");
const nuevaLlave = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");
export const codigoOk = (c) => /^[A-HJ-NP-Z2-9]{6}$/.test(String(c || ""));
const vidOk = (v) => /^[a-z0-9]{6,20}$/.test(String(v || ""));
const limpio = (s, n) => String(s || "").replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const pila = (n) => limpio(n, 40).split(" ")[0] || "";
const cuentaDe = (q) => (q ? { sub: String(q.sub || ""), email: String(q.email || "").toLowerCase(), name: limpio(q.name, 60) } : null);

export class Referidos extends DurableObject {
  // Da (o recupera) el código de una persona. Con cuenta: siempre el mismo código en todos sus equipos.
  async codigo({ codigo, llave, nombre, cuenta }) {
    const st = this.ctx.storage;
    if (cuenta?.sub) {
      const suyo = await st.get("a:" + cuenta.sub);
      if (suyo) { const c = await st.get("c:" + suyo); c.cuenta = cuenta; c.nombre = cuenta.name || c.nombre; await st.put("c:" + suyo, c); return { codigo: suyo, llave: c.llave }; }
    }
    if (codigoOk(codigo) && llave) {
      const c = await st.get("c:" + codigo);
      if (c && c.llave === llave) {
        if (cuenta?.sub && !c.cuenta) { c.cuenta = cuenta; c.nombre = cuenta.name || c.nombre; await st.put("c:" + codigo, c); await st.put("a:" + cuenta.sub, codigo); }
        else if (nombre && !c.cuenta) { c.nombre = limpio(nombre, 60); await st.put("c:" + codigo, c); }
        return { codigo, llave };
      }
    }
    let c; do c = nuevoCodigo(); while (await st.get("c:" + c));
    const reg = { codigo: c, llave: nuevaLlave(), nombre: limpio(cuenta?.name || nombre, 60), cuenta, t: Date.now(), visitas: 0, personas: 0, pedidos: 0, ventas: 0 };
    await st.put("c:" + c, reg); if (cuenta?.sub) await st.put("a:" + cuenta.sub, c);
    return { codigo: c, llave: reg.llave };
  }
  // Alguien abrió una liga con código. Primer toque: la persona queda con el primer código que la trajo.
  async visita({ codigo, vid, producto, cuenta }) {
    const st = this.ctx.storage, c = await st.get("c:" + codigo);
    if (!c || !vidOk(vid)) return { ok: 0 };
    if (cuenta?.sub && c.cuenta?.sub === cuenta.sub) return { ok: 0, propio: 1 };
    c.visitas++;
    const kv = "v:" + codigo + ":" + vid; let v = await st.get(kv);
    if (!v) { v = { codigo, vid, t: Date.now(), ult: Date.now(), n: 0, productos: [], cuenta: null, pedidos: 0, ventas: 0 }; c.personas++; }
    v.n++; v.ult = Date.now();
    if (producto && !v.productos.includes(producto) && v.productos.length < 20) v.productos.push(producto);
    if (cuenta && !v.cuenta) v.cuenta = cuenta;
    if (!(await st.get("p:" + vid))) await st.put("p:" + vid, { codigo, t: Date.now() }); // de quién es esta persona
    await st.put(kv, v); await st.put("c:" + codigo, c);
    return { ok: 1, quien: pila(c.nombre) };
  }
  // Un pedido que llegó con código: cuenta para quien invitó (una vez por folio; nunca el propio).
  async pedido({ codigo, vid, folio, tot, cuenta, vigenciaDias }) {
    const st = this.ctx.storage;
    if (await st.get("o:" + folio)) return { ok: 0 };
    const p = vidOk(vid) ? await st.get("p:" + vid) : null;
    const cod = p?.codigo || codigo; // manda el primer código que trajo a esta persona
    const c = codigoOk(cod) ? await st.get("c:" + cod) : null;
    if (!c) return { ok: 0 };
    if (cuenta?.sub && c.cuenta?.sub === cuenta.sub) return { ok: 0, propio: 1 };
    const desde = p?.t || Date.now();
    if (Date.now() - desde > (vigenciaDias || 30) * 86400000) return { ok: 0, vencido: 1 };
    const kv = "v:" + cod + ":" + vid; const v = (vidOk(vid) && (await st.get(kv))) || { codigo: cod, vid: vid || "?", t: Date.now(), ult: Date.now(), n: 0, productos: [], cuenta: null, pedidos: 0, ventas: 0 };
    const primero = v.pedidos === 0;
    v.pedidos++; v.ventas = Math.round((v.ventas + (+tot || 0)) * 100) / 100; v.ult = Date.now(); if (cuenta && !v.cuenta) v.cuenta = cuenta;
    c.pedidos++; c.ventas = Math.round((c.ventas + (+tot || 0)) * 100) / 100;
    await st.put("o:" + folio, { folio, codigo: cod, vid, tot: +tot || 0, t: Date.now(), cuenta, primero });
    if (vidOk(vid)) await st.put(kv, v);
    await st.put("c:" + cod, c);
    return { ok: 1, codigo: cod, primero };
  }
  // Lo que ve quien invita: sus números y a quién trajo (solo el nombre de pila; nunca correos de otros).
  async mio(codigo, llave) {
    const st = this.ctx.storage, c = await st.get("c:" + codigo);
    if (!c || c.llave !== llave) return null;
    const vs = [...(await st.list({ prefix: "v:" + codigo + ":" })).values()].sort((a, b) => b.ult - a.ult).slice(0, 100);
    return { codigo, visitas: c.visitas, personas: c.personas, pedidos: c.pedidos, ventas: c.ventas,
      gente: vs.map((v) => ({ quien: pila(v.cuenta?.name) || "Alguien", t: v.t, ult: v.ult, productos: v.productos.length, pedidos: v.pedidos })) };
  }
  // Panel de la casa: quién refirió a quién.
  async todo() {
    const st = this.ctx.storage;
    const cs = [...(await st.list({ prefix: "c:" })).values()].map(({ llave, ...c }) => c).sort((a, b) => b.pedidos - a.pedidos || b.personas - a.personas || b.t - a.t);
    const vs = [...(await st.list({ prefix: "v:", limit: 5000 })).values()].sort((a, b) => b.ult - a.ult);
    const os = [...(await st.list({ prefix: "o:", limit: 5000 })).values()].sort((a, b) => b.t - a.t);
    return { codigos: cs, visitas: vs, pedidos: os };
  }
}

const refs = (env) => env.REFERIDOS.get(env.REFERIDOS.idFromName("casa"));
const quienDe = async (pase, u) => (pase ? cuentaDe(await verificarPase(pase, u.hostname).catch(() => null)) : null);
export const esAdmin = async (req, env, u) => {
  const pase = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const q = pase ? await verificarPase(pase, u.hostname).catch(() => null) : null;
  const lista = String(env.ADMINS || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
  return q && lista.includes(String(q.email || "").toLowerCase()) ? q : null;
};

/** El pedido trae { ref: { codigo, vid } }: se atribuye a quien invitó. Nunca rompe el pedido. */
export async function atribuirPedido(env, u, d, p, cuenta, vigenciaDias) {
  try {
    const r = d.ref || {};
    if (!codigoOk(r.codigo) && !vidOk(r.vid)) return null;
    return await refs(env).pedido({ codigo: r.codigo, vid: r.vid, folio: p.folio, tot: p.tot, cuenta: cuentaDe(cuenta), vigenciaDias });
  } catch { return null; }
}

/** Atiende /api/ref/*. Regresa null si la ruta no es suya. */
export async function atenderReferidos(req, env, u) {
  const ruta = u.pathname, m = req.method;
  if (!ruta.startsWith("/api/ref")) return null;
  let d = {}; if (m === "POST") { try { d = await req.json(); } catch { return json({ error: "datos" }, 400); } }
  if (ruta === "/api/ref/codigo" && m === "POST") return json(await refs(env).codigo({ codigo: d.codigo, llave: String(d.llave || ""), nombre: d.nombre, cuenta: await quienDe(d.pase, u) }));
  if (ruta === "/api/ref/visita" && m === "POST") {
    if (!codigoOk(d.codigo)) return json({ ok: 0 });
    return json(await refs(env).visita({ codigo: d.codigo, vid: d.vid, producto: Number(d.producto) || 0, cuenta: await quienDe(d.pase, u) }));
  }
  if (ruta === "/api/ref/mio" && m === "POST") { const r = codigoOk(d.codigo) ? await refs(env).mio(d.codigo, String(d.llave || "")) : null; return r ? json(r) : json({ error: "no" }, 404); }
  if (ruta === "/api/ref/todo" && m === "GET") { if (!(await esAdmin(req, env, u))) return json({ error: "solo la casa" }, 403); return json(await refs(env).todo()); }
  return json({ error: "ruta" }, 404);
}
// RLR · fin
