// RLR · 100030 · Solicitudes de trabajo (bodega y reparto). Ricardo López Reyero.
// Recepción: los datos (nombre, correo, celular) van al registro de la casa (Durable Object «Registro», llave s:…)
// y el currículum al bucket R2 «super-100030-solicitudes» (binding CV). Sin captcha: lo pueden llenar personas y agentes.
// Ver las solicitudes: /solicitudes (entra con CapitalTorreon; solo los correos del secreto ADMINS).
import { verificarPase } from "./verificar.js";
const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR

export const PUESTOS = { bodega: "Bodega (surtido y empaque)", reparto: "Reparto (viajes y entregas)" };
const MAX_CV = 5 * 1024 * 1024;
const TIPOS = { "application/pdf": "pdf", "application/msword": "doc", "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx", "image/jpeg": "jpg", "image/png": "png", "image/heic": "heic", "image/webp": "webp" };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
const limpio = (s, n) => String(s || "").replace(/[<>\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/** Celular de México a 10 dígitos (acepta +52, 52, 044/045, espacios y guiones). */
export function celularMx(s) {
  let d = String(s || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
  else if (d.length === 13 && d.startsWith("521")) d = d.slice(3);
  else if (d.length === 13 && /^04[45]/.test(d)) d = d.slice(3);
  return /^[1-9]\d{9}$/.test(d) ? d : "";
}
export const correoOk = (s) => /^[^\s@]{1,64}@[^\s@]+\.[a-z]{2,}$/i.test(s) && s.length <= 120;

/** Revisa un envío; regresa { errores } o { datos }. */
export function revisar({ puesto, nombre, correo, celular, cv }) {
  const e = {};
  if (!PUESTOS[puesto]) e.puesto = "Elige bodega o reparto";
  const n = limpio(nombre, 80); if (n.length < 3 || !/\s/.test(n)) e.nombre = "Escribe tu nombre completo (nombre y apellido)";
  const c = limpio(correo, 120).toLowerCase(); if (!correoOk(c)) e.correo = "Revisa tu correo";
  const cel = celularMx(celular); if (!cel) e.celular = "Escribe tu celular a 10 dígitos";
  if (!cv || typeof cv === "string" || !cv.size) e.cv = "Adjunta tu currículum";
  else if (cv.size > MAX_CV) e.cv = "Tu currículum pesa más de 5 MB";
  else if (!TIPOS[cv.type] && !/\.(pdf|docx?|jpe?g|png|heic|webp)$/i.test(cv.name || "")) e.cv = "Sube tu currículum en PDF, Word o foto";
  return Object.keys(e).length ? { errores: e } : { datos: { puesto, nombre: n, correo: c, celular: cel } };
}

const esAdmin = async (req, env, u) => {
  const pase = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const q = pase ? await verificarPase(pase, u.hostname).catch(() => null) : null;
  const lista = String(env.ADMINS || "").toLowerCase().split(/[\s,]+/).filter(Boolean);
  return q && lista.includes(String(q.email || "").toLowerCase()) ? q : null;
};

/** Atiende /api/solicitud y /api/solicitudes. Regresa null si la ruta no es suya. */
export async function atenderSolicitudes(req, env, u, registro) {
  const ruta = u.pathname, m = req.method;
  if (ruta === "/api/solicitud" && m === "POST") {
    const porFetch = req.headers.get("x-fetch") === "1";
    const responder = (ok, d, s) => porFetch || !ok ? json(d, s) : Response.redirect(new URL("/trabaja/gracias?folio=" + encodeURIComponent(d.folio), u).toString(), 303);
    if (+(req.headers.get("content-length") || 0) > MAX_CV + 200000) return json({ error: "grande", errores: { cv: "Tu currículum pesa más de 5 MB" } }, 413);
    let f; try { f = await req.formData(); } catch { return json({ error: "datos" }, 400); }
    const r = revisar({ puesto: f.get("puesto"), nombre: f.get("nombre"), correo: f.get("correo"), celular: f.get("celular"), cv: f.get("cv") });
    if (r.errores) return json({ error: "revisar", errores: r.errores }, 422);
    const ip = req.headers.get("cf-connecting-ip") || "?";
    if (!(await registro.cupo(ip))) return json({ error: "muchas", errores: { general: "Recibimos muchas solicitudes desde esta conexión. Intenta en una hora." } }, 429);
    const cv = f.get("cv"), t = Date.now(), id = t.toString(36) + crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
    const ext = TIPOS[cv.type] || (cv.name.match(/\.([a-z0-9]{2,5})$/i)?.[1] || "bin").toLowerCase();
    const llave = `cv/${r.datos.puesto}/${new Date(t).toISOString().slice(0, 10)}/${id}.${ext}`;
    await env.CV.put(llave, cv.stream(), { httpMetadata: { contentType: cv.type || "application/octet-stream", contentDisposition: `attachment; filename="CV ${r.datos.nombre.replace(/"/g, "")}.${ext}"` }, customMetadata: { id, puesto: r.datos.puesto } });
    const folio = "T30-" + id.toUpperCase().slice(-6);
    await registro.solicitud({ id, folio, t, ...r.datos, cv: { llave, nombre: limpio(cv.name, 120), tipo: cv.type, bytes: cv.size }, ciudad: req.cf?.city || "", origen: limpio(f.get("origen"), 80) });
    return responder(true, { ok: 1, folio });
  }
  if (ruta === "/api/solicitudes" && m === "GET") {
    if (!(await esAdmin(req, env, u))) return json({ error: "permiso" }, 403);
    return json({ puestos: PUESTOS, solicitudes: await registro.solicitudes() });
  }
  const mcv = ruta.match(/^\/api\/solicitudes\/cv\/([a-z0-9]{6,20})$/);
  if (mcv && m === "GET") {
    if (!(await esAdmin(req, env, u))) return json({ error: "permiso" }, 403);
    const s = await registro.unaSolicitud(mcv[1]); if (!s) return json({ error: "no" }, 404);
    const o = await env.CV.get(s.cv.llave); if (!o) return json({ error: "no" }, 404);
    const h = new Headers(); o.writeHttpMetadata(h); h.set("cache-control", "private, no-store"); return new Response(o.body, { headers: h });
  }
  return null;
}
// RLR · fin
