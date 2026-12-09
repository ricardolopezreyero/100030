// RLR · 100030 · Mil productos en 30 minutos · CapitalTorreon
// Ricardo López Reyero. Una sola página: catálogo de 1,000, dictado de listas, listas inteligentes, carrito
// que invita a más (y a más personas), direcciones, facturación y un pago de demostración que no sale del navegador.
"use strict";
const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR · firma y candado

// ───────────────────────── RLR · utilidades
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MXN = (n) => "$" + (Math.round(n * 100) / 100).toLocaleString("es-MX", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const uid = () => Math.random().toString(36).slice(2, 9);
const ahora = () => Date.now();

let CAT = [], PAS = [], TIENDA = { minutos: 30, envio: 29, envioGratisDesde: 599, ciudades: [] };
let COT = null; // cotización del motor: la cuota de entrega cambia con la hora y la demanda; vale 10 minutos
const PORID = new Map();

// ───────────────────────── RLR · estado (las claves c30_* viajan con la cuenta de CapitalTorreon)
let carrito = LS.get("c30_carrito", {});            // { id: cantidad }
let dirs = LS.get("c30_dirs", { lista: [], sel: null });
let fact = LS.get("c30_fact", { lista: [], sel: null, quiere: false });
let listas = LS.get("c30_listas", []);              // [{ id, n, items: { id: q } }]
let pedidos = LS.get("c30_pedidos", []);            // los últimos 25
let ajustes = LS.get("c30_ajustes", { tam: 1 });
let sala = LS.get("c30_sala", null);                // carrito compartido: { codigo, quien }
const guardar = {
  carrito() { LS.set("c30_carrito", carrito); },
  dirs() { LS.set("c30_dirs", dirs); },
  fact() { LS.set("c30_fact", fact); },
  listas() { LS.set("c30_listas", listas); },
  pedidos() { LS.set("c30_pedidos", pedidos.slice(0, 25)); },
  ajustes() { LS.set("c30_ajustes", ajustes); },
};
const recargarEstado = () => {
  carrito = LS.get("c30_carrito", {}); dirs = LS.get("c30_dirs", { lista: [], sel: null }); fact = LS.get("c30_fact", { lista: [], sel: null, quiere: false });
  listas = LS.get("c30_listas", []); pedidos = LS.get("c30_pedidos", []); ajustes = LS.get("c30_ajustes", { tam: 1 });
  miRef = LS.get("c30_ref", null);
};

// ───────────────────────── RLR · catálogo
const esKg = (p) => (p.b & 8) === 8;
const pasoDe = (p) => (esKg(p) ? 0.5 : 1);
const fmtQ = (p, q) => (esKg(p) ? (q % 1 ? q.toFixed(1) : q) + " kg" : String(q));
const icDe = (p) => PAS[p.pas]?.ic || "🛒";

// Palabras: minúsculas, sin acentos, en singular, para buscar y entender lo que se dicta
const VACIAS = new Set("de del la el los las un una unos unas por favor quiero necesito me mi traes trae dame y tambien mas otro otra al a en con que porfa ponme pon agrega agregame comprar compra para tipo".split(" "));
const raiz = (w) => {
  if (w.length > 4 && /ces$/.test(w)) return w.slice(0, -3) + "z";
  if (w.length > 4 && /[^aeiou]es$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && /s$/.test(w)) return w.slice(0, -1);
  return w;
};
const palabras = (s) => norm(s).replace(/[^a-z0-9ñ%]+/g, " ").split(" ").filter(Boolean);
const claves = (s) => palabras(s).filter((w) => !VACIAS.has(w)).map(raiz);
// Lo que la gente dice por la marca o por costumbre → cómo se llama aquí
const SINONIMOS = [
  [/\bcoca(s)?( cola)?\b/g, "refresco de cola"], [/\bpapel (higienico|sanitario)\b/g, "papel de baño"], [/\bkleenex\b/g, "pañuelos desechables"],
  [/\b(pinol|fabuloso)\b/g, "limpiador de pisos"], [/\bcloralex\b/g, "cloro"], [/\bnutella\b/g, "crema de avellana"], [/\bmaseca\b/g, "harina de maiz"],
  [/\bjabon (de|para) (trastes|platos)\b/g, "lavatrastes"], [/\bpanales\b/g, "pañal"], [/\bjitomates?\b/g, "jitomate"], [/\bbolillos?\b/g, "bolillo"],
  [/\b(sabritas)\b/g, "papas fritas"], [/\bgarrafones?\b/g, "garrafon"], [/\bblanqueador\b/g, "cloro"], [/\bcurita(s)?\b/g, "curitas"],
  [/\bpaletas? de hielo\b/g, "paletas de fruta"], [/\bcarne para asar\b/g, "aguja norteña para asar"], [/\bcarne molida\b/g, "molida de res"],
  [/\bpollo\b(?! (entero|rostizado|deshebrado))/g, "pollo"], [/\bsuavitel\b/g, "suavizante"], [/\bdetergente\b(?!\s+(para|en|liquido|hipoalergenico))/g, "detergente liquido para ropa"], [/\bkaro\b/g, "miel de maple"], [/\bherdez\b/g, ""], [/\blala\b/g, ""],
];
const sinonimos = (s) => { let t = " " + norm(s) + " "; for (const [r, x] of SINONIMOS) t = t.replace(r, x); return t.trim(); };

function cargarCatalogo(j) {
  PAS = j.pasillos; PASV = (j.orden || PAS.map((x) => x.id)).map((i) => PAS[i]).filter(Boolean);
  CAT = j.p.map(([id, n, pr, pas, precio, b, marca, zona, ubic, cont, medidas, peso, rot, hora]) => ({ id, n, pr, pas, precio, b, marca, zona, ubic, cont, medidas, peso, rot: rot || 0, hora: hora || "c", k: claves(n + " " + (b & 8 ? "" : pr) + " " + (marca || "")), kn: norm(n) }));
  CAT.forEach((p) => PORID.set(p.id, p));
  // Peso de cada palabra: las raras valen más (así «deslactosada» pesa más que «leche»)
  const df = new Map(); CAT.forEach((p) => new Set(p.k).forEach((w) => df.set(w, (df.get(w) || 0) + 1)));
  PESO = (w) => Math.log(1 + CAT.length / (df.get(w) || 1));
}
let PESO = () => 1, PASV = [];
// RLR · «Lo más pedido»: lo que más rota, pesado por la hora (mañana desayuno, tarde comida, noche cerveza y botana);
// máximo 5 por pasillo para que no sea pura fruta. Hoy es la rotación estimada del catálogo; con pedidos reales, se cambia.
function masPedido(n = 24) {
  const h = new Date().getHours(), franja = h >= 6 && h < 12 ? "m" : h >= 12 && h < 18 ? "t" : "n", por = new Map(), nombres = new Set();
  return CAT.map((p) => [p, p.rot * (p.hora === franja ? 1.6 : p.hora === "c" ? 1.15 : 0.75)]).sort((a, b) => b[1] - a[1])
    .filter(([p]) => { if (nombres.has(p.n)) return false; const k = por.get(p.pas) || 0; if (k >= 5) return false; por.set(p.pas, k + 1); nombres.add(p.n); return true; }).slice(0, n).map((x) => x[0]);
}
const porNombre = (nombre, pres) => CAT.find((p) => p.n === nombre && (!pres || p.pr === pres)) || CAT.find((p) => p.n.startsWith(nombre));

// Puntaje de un producto para una búsqueda; estricto = todas las palabras deben aparecer
function puntaje(p, qk, estricto) {
  let s = 0, hits = 0;
  for (const w of qk) {
    let mejor = 0;
    for (const t of p.k) {
      if (t === w) { mejor = 3; break; }
      if (w.length >= 3 && t.startsWith(w)) mejor = Math.max(mejor, 2.2);
      else if (w.length >= 4 && t.includes(w)) mejor = Math.max(mejor, 1.2);
      else if (t.length >= 4 && w.startsWith(t)) mejor = Math.max(mejor, 1.6);
    }
    if (mejor) { hits++; s += mejor * PESO(w); } else if (estricto) return 0;
  }
  if (!hits) return 0;
  if (!estricto && hits / qk.length < 0.5) return 0;
  if (p.k[0] && qk[0] && p.k[0].startsWith(qk[0])) s += 2;
  if (p.b & 1) s += 0.8;
  return s - p.id * 0.0004; // a igualdad, gana lo de más rotación (va primero en su pasillo)
}
function buscar(texto, estricto = true, max = 120) {
  const qk = claves(sinonimos(texto)); if (!qk.length) return [];
  return CAT.map((p) => [p, puntaje(p, qk, estricto)]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, max).map((x) => x[0]);
}

// ───────────────────────── RLR · entender una lista dictada o escrita
const NUMS = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, veinte: 20, veinticuatro: 24, treinta: 30, cuarenta: 40, cien: 100 };
const UNIDADES = /^(kilo|kilos|kg|kilogramo|kilogramos|litro|litros|lt|l|paquete|paquetes|pieza|piezas|pza|pzas|lata|latas|bolsa|bolsas|botella|botellas|caja|cajas|bote|botes|frasco|frascos|orden|ordenes|charola|charolas|manojo|manojos|rollo|rollos|sobre|sobres|vaso|vasos)$/;
function partirLista(texto) {
  return norm(texto).replace(/\by medi([oa])\b/g, " medi$1").replace(/\b(y tambien|tambien|ademas|luego|despues)\b/g, ",").replace(/\s+y\s+(?=(un|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|medio|media|\d))/g, ",")
    .split(/[,;\n]+|\.(?!\d)|\s+y\s+/).map((x) => x.trim()).filter((x) => x.length > 1);
}
function entender(trozo) {
  let ws = palabras(trozo), q = null, kilos = false, piezas = null;
  const out = [];
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i];
    if (/^\d+$/.test(w) && i > 0 && !VACIAS.has(ws[i - 1]) && !(ws[i - 1] in NUMS) && !UNIDADES.test(ws[i - 1]) && !/^\d/.test(ws[i - 1])) { out.push(w); continue; } // «etapa 4»: es parte del nombre
    if (/^\d+([.,]\d+)?$/.test(w)) { const n = parseFloat(w.replace(",", ".")); if (q === null) q = n; else piezas = n; continue; }
    if (w in NUMS && (i + 1 < ws.length) && (UNIDADES.test(ws[i + 1]) || ws[i + 1] === "docena" || ws[i + 1] === "docenas" || !(ws[i + 1] in NUMS))) { if (q === null) q = NUMS[w]; else piezas = NUMS[w]; continue; }
    if (w === "medio" || w === "media") { q = q === null ? (i > 0 && UNIDADES.test(ws[i - 1]) ? 1.5 : 0.5) : q + 0.5; continue; }
    if (w === "docena" || w === "docenas") { piezas = 12 * (q || 1); q = null; continue; }
    if (UNIDADES.test(w)) { if (/^(kilo|kilos|kg|kilogramo|kilogramos)$/.test(w)) kilos = true; continue; }
    out.push(w);
  }
  const resto = out.join(" ");
  const cands = buscar(resto, false, 6);
  if (!cands.length) return { dijo: trozo, cands: [], p: null, q: 1 };
  let p = cands[0];
  // «huevo de 30», «papel de 12 rollos», «agua de 2 litros»: si el número está en la presentación, es esa presentación
  const num = piezas ?? q;
  if (num) {
    const fam = buscar(resto, false, 40).filter((x) => x.k[0] === p.k[0]);
    const exacta = fam.find((x) => new RegExp("(^|\\D)" + String(num).replace(".", "\\.") + "(\\D|$)").test(x.pr) && !esKg(x));
    if (exacta) { p = exacta; if (piezas === null || q === num) q = null; }
    else if (q === null && piezas !== null) q = piezas; // «una docena de bolillos» → 12
  }
  let cant = q ?? 1;
  if (!esKg(p)) cant = Math.max(1, Math.round(cant)); else cant = Math.max(0.5, Math.round(cant * 2) / 2);
  const lista = [p, ...cands.filter((x) => x !== p)].slice(0, 6);
  return { dijo: trozo, cands: lista, p, q: cant };
}

// ───────────────────────── RLR · carrito
const qDe = (id) => carrito[id] || 0;
const lineas = () => Object.entries(carrito).map(([id, q]) => ({ p: PORID.get(+id), q })).filter((x) => x.p && x.q > 0);
const subtotal = () => lineas().reduce((s, x) => s + x.p.precio * x.q, 0);
const programado = () => !!pago.cuando && pago.cuando !== "ya";
const envioDe = (sub) => {
  if (sub === 0 || sub >= TIENDA.envioGratisDesde) return 0;
  if (programado() || COT?.inmediata === false) return COT?.programada ?? 19;
  return COT?.cuota ?? TIENDA.envio;
};
// RLR · Motor: pide la cuota al servidor (con los precios del catálogo y lo básico que nunca sube). Si cambia, se repinta.
let tCuota = 0;
function pedirCuota(ya) {
  clearTimeout(tCuota);
  tCuota = setTimeout(async () => {
    try {
      const r = await fetch("/api/cuota", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: lineas().map(({ p, q }) => [p.id, q]), cuando: programado() ? "prog" : "ya" }) });
      if (!r.ok) return; const c = await r.json(); const antes = COT ? [COT.cuota, COT.programada, COT.motivo, COT.eta, COT.paso].join() : ""; COT = c;
      if (antes !== [c.cuota, c.programada, c.motivo, c.eta, c.paso].join()) { pintarCarrito(true); if (hojaAbierta === "pago") refrescarTotalesPago(); }
    } catch {}
  }, ya ? 0 : 500);
}
const motivoCuota = (sub, env) => (COT && env && !programado() && COT.motivo ? `<div class="motivo">${esc(COT.motivo)}.${COT.programada < env ? " Programado cuesta " + MXN(COT.programada) + "." : ""} Desde ${MXN(TIENDA.envioGratisDesde)} el envío es gratis.</div>` : "");
const minutosEnvio = () => (COT && COT.paso >= 2 && !programado() ? "unos " + COT.eta : TIENDA.minutos);
const piezasEn = () => lineas().reduce((s, x) => s + (esKg(x.p) ? 1 : x.q), 0);
function ponerQ(id, q, silencio) {
  const p = PORID.get(+id); if (!p) return;
  q = Math.max(0, Math.round(q * 2) / 2); if (!esKg(p)) q = Math.round(q);
  if (q > 0) carrito[id] = q; else delete carrito[id];
  guardar.carrito();
  if (sala) salaEnviar(id, q);
  pintarControles(id); pintarCarrito();
  if (!silencio && q > 0) vibrar();
}
const sumar = (id, d) => { const p = PORID.get(+id); ponerQ(id, qDe(id) + d * pasoDe(p)); };
function agregarVarios(items, desde) {
  let n = 0; for (const [id, q] of items) { if (!PORID.get(+id) || q <= 0) continue; carrito[id] = (carrito[id] || 0) + q; n++; if (sala) salaEnviar(id, carrito[id]); }
  guardar.carrito(); pintarTodosControles(); pintarCarrito();
  avisar(`${n} ${n === 1 ? "producto agregado" : "productos agregados"}${desde ? " de " + desde : ""}`, "Ver carrito", abrirCarrito);
  vibrar();
}
const vibrar = () => { try { navigator.vibrate && navigator.vibrate(12); } catch {} };

// ───────────────────────── RLR · pintar tarjetas
function controlHTML(p, claro) {
  const q = qDe(p.id);
  if (!q) return `<button class="agregar" data-a="mas" data-id="${p.id}" aria-label="Agregar ${esc(p.n)}">+ Agregar</button>`;
  return `<div class="paso${claro ? " claro" : ""}"><button data-a="menos" data-id="${p.id}" aria-label="Quitar uno">−</button><span>${fmtQ(p, q)}</span><button data-a="mas" data-id="${p.id}" aria-label="Agregar uno más">+</button></div>`;
}
function tarjeta(p) {
  const q = qDe(p.id);
  return `<article class="art${q ? " en" : ""}" data-art="${p.id}">
<button class="compartirArt" data-a="compartir" data-id="${p.id}" aria-label="Compartir ${esc(p.n)}" title="Compartir">${ICO_COMPARTIR}</button>
<div class="fotoArt" data-a="ficha" data-id="${p.id}"><img src="/fotos/m/${p.id}.webp" alt="" loading="lazy" decoding="async" width="360" height="360" onload="this.parentNode.classList.add('con')" onerror="this.remove()"><span><span class="emo">${icDe(p)}</span>Foto del artículo<span class="px">1000 × 1000</span></span></div>
<h3><button class="nomArt" data-a="ficha" data-id="${p.id}">${esc(p.n)}</button></h3><div class="pres">${esc(esKg(p) ? "por kilo" : p.pr)}${p.marca ? " · " + esc(p.marca) : ""}</div>
<div class="fila"><span class="precio">${MXN(p.precio)}${esKg(p) ? "<small>/kg</small>" : ""}</span><span class="ctl" data-ctl="${p.id}">${controlHTML(p)}</span></div></article>`;
}
function pintarControles(id) {
  const p = PORID.get(+id), q = qDe(id);
  $$(`[data-ctl="${id}"]`).forEach((el) => { el.innerHTML = controlHTML(p); });
  $$(`[data-art="${id}"]`).forEach((el) => el.classList.toggle("en", q > 0));
}
function pintarTodosControles() { $$("[data-ctl]").forEach((el) => { const id = el.dataset.ctl; el.innerHTML = controlHTML(PORID.get(+id)); el.closest(".art")?.classList.toggle("en", qDe(id) > 0); }); }

function pintarChips() {
  $("#chips").innerHTML = `<button class="chip" data-a="pasillo" data-pas="top" title="Lo que más se pide a esta hora"><span>⭐</span>Lo más pedido</button>` +
    PASV.map((s) => `<button class="chip" data-a="pasillo" data-pas="${s.id}" title="${CAT.filter((p) => p.pas === s.id).length} productos"><span>${s.ic}</span>${esc(s.c)}</button>`).join("");
}
function pintarSecciones() {
  $("#secciones").innerHTML = `<section class="seccion" id="pasillo-top" data-pas="top"><h2 class="tit"><span class="ic">⭐</span>Lo más pedido</h2>
<div class="rejilla">${masPedido().map(tarjeta).join("")}</div></section>` + PASV.map((s) => `<section class="seccion" id="pasillo-${s.id}" data-pas="${s.id}"><h2 class="tit"><span class="ic">${s.ic}</span>${esc(s.n)}<small>${CAT.filter((p) => p.pas === s.id).length} productos</small></h2>
<div class="rejilla">${CAT.filter((p) => p.pas === s.id).map(tarjeta).join("")}</div></section>`).join("");
  altoSecciones();
}
// RLR · cada pasillo apartado mide lo que medirá: el scroll no brinca al irse pintando
function altoSecciones() {
  const r = $("#secciones .rejilla"), t = r && r.querySelector(".art"); if (!t || !t.offsetHeight) return;
  const cols = getComputedStyle(r).gridTemplateColumns.split(" ").length || 2, fila = t.offsetHeight + 10;
  $$("#secciones .seccion").forEach((s) => { const n = s.querySelectorAll(".art").length; s.style.containIntrinsicSize = `auto ${60 + Math.ceil(n / cols) * fila}px`; });
}

// ───────────────────────── RLR · listas inteligentes (precargadas)
const L = (nombre, q = 1, pres) => [nombre, q, pres];
const LISTAS_CASA = [
  { id: "semana", ic: "🧺", n: "Despensa de la semana", d: "Lo básico para una familia de cuatro", it: [L("Plátano Tabasco", 1.5), L("Manzana roja"), L("Limón sin semilla"), L("Aguacate hass"), L("Jitomate saladet", 1.5), L("Cebolla blanca"), L("Papa blanca"), L("Zanahoria"), L("Calabacita"), L("Lechuga romana"), L("Huevo blanco", 1, "30 pzas"), L("Leche entera", 4), L("Yogur natural sin azúcar"), L("Queso panela"), L("Tortilla de maíz nixtamalizado", 2), L("Pan de caja integral 100 %"), L("Pechuga de pollo sin piel"), L("Molida de res 90/10"), L("Arroz blanco"), L("Frijol pinto"), L("Aceite de oliva extra virgen", 1, "500 ml"), L("Agua purificada en garrafón", 2), L("Papel de baño", 1, "12 rollos")] },
  { id: "desayuno", ic: "🍳", n: "Desayuno", d: "Huevo, café, fruta y pan para la semana", it: [L("Huevo blanco", 1, "18 pzas"), L("Leche deslactosada", 2), L("Pan de caja integral 100 %"), L("Mantequilla sin sal"), L("Café molido"), L("Avena en hojuela entera"), L("Plátano Tabasco"), L("Fresa"), L("Yogur griego natural sin azúcar"), L("Granola sin azúcar añadida"), L("Jugo de naranja recién exprimido"), L("Miel de abeja pura"), L("Crema de cacahuate natural (solo cacahuate)")] },
  { id: "asada", ic: "🔥", n: "Carne asada", d: "Para el sábado: carne, carbón, salsas y hielo", it: [L("Aguja norteña para asar", 2), L("Arrachera natural"), L("Salchicha para asar"), L("Tortilla de harina", 2, "10 pzas"), L("Tortilla de maíz nixtamalizado"), L("Cebollita cambray", 2), L("Limón sin semilla"), L("Aguacate hass"), L("Salsa casera martajada del día"), L("Guacamole del día"), L("Frijoles de la olla listos (sin manteca)"), L("Carbón vegetal", 1, "8 kg"), L("Encendedor de carbón"), L("Sal de grano para asar"), L("Cerveza clara", 1, "12 × 355 ml"), L("Agua mineral", 2, "2 L"), L("Hielo en cubo", 1, "5 kg"), L("Platos desechables biodegradables"), L("Servilletas", 1, "500 pzas")] },
  { id: "lunch", ic: "🎒", n: "Lunch escolar", d: "Cinco días de lonche sin pensarle", it: [L("Pan de caja integral 100 %"), L("Jamón de pavo natural bajo en sodio"), L("Queso panela"), L("Manzana roja"), L("Mandarina"), L("Pepino"), L("Jugo infantil sin azúcar añadida", 1), L("Yogur para niños sin azúcar añadida", 2), L("Galleta de arroz inflado"), L("Barra de nuez y semillas sin azúcar añadida", 5), L("Agua purificada", 5, "600 ml"), L("Bolsas para sándwich")] },
  { id: "limpieza", ic: "🧽", n: "Limpieza del mes", d: "Casa, cocina, baño y ropa", it: [L("Cloro", 1, "3.75 L"), L("Limpiador multiusos", 1, "1 L"), L("Limpiador de pisos con aroma", 2), L("Lavatrastes líquido", 2, "750 ml"), L("Esponja con fibra"), L("Detergente líquido para ropa", 1, "5 L"), L("Suavizante de telas"), L("Bolsas para basura grandes", 2), L("Bolsas para basura medianas"), L("Papel de baño", 1, "32 rollos"), L("Toallas de papel para cocina", 1, "6 rollos"), L("Limpiador para baño"), L("Limpiador de vidrios"), L("Desinfectante en aerosol"), L("Guantes de látex para limpieza"), L("Trapo de microfibra")] },
  { id: "bebe", ic: "🍼", n: "Bebé", d: "Pañales, toallitas, fórmula y papillas", it: [L("Pañal etapa 3", 2), L("Toallitas húmedas para bebé", 3), L("Crema para rozaduras"), L("Fórmula infantil etapa 2"), L("Papilla de fruta sin azúcar añadida", 6), L("Puré de fruta en bolsita", 6), L("Champú para bebé"), L("Jabón líquido para bebé"), L("Suero oral pediátrico", 2), L("Agua para bebé", 4)] },
  { id: "botiquin", ic: "🩹", n: "Botiquín de casa", d: "Lo que conviene tener antes de necesitarlo", it: [L("Paracetamol 500 mg"), L("Ibuprofeno 400 mg"), L("Antigripal"), L("Antihistamínico (loratadina)"), L("Antiácido masticable"), L("Sal de uvas"), L("Suero oral", 2), L("Curitas surtidas"), L("Gasas estériles"), L("Alcohol etílico 70 %"), L("Termómetro digital"), L("Gel antibacterial", 1, "500 ml"), L("Cubrebocas"), L("Venda elástica")] },
  { id: "fiesta", ic: "🎉", n: "Reunión en casa", d: "Botana, bebidas, hielo y desechables", it: [L("Papas fritas", 2), L("Totopos de maíz horneados con sal", 2), L("Guacamole del día"), L("Salsa casera martajada del día"), L("Cacahuate japonés"), L("Charola de quesos y carnes frías"), L("Refresco de cola", 2, "2.5 L"), L("Agua mineral", 2, "2 L"), L("Cerveza clara en lata"), L("Hielo en cubo", 2, "5 kg"), L("Vasos desechables biodegradables", 2), L("Platos desechables biodegradables"), L("Servilletas", 1, "500 pzas")] },
  { id: "perro", ic: "🐶", n: "Perro", d: "Croquetas, premios y bolsitas", it: [L("Croquetas para perro adulto", 1, "15 kg"), L("Premios para perro"), L("Alimento húmedo para perro", 6), L("Bolsas para heces biodegradables"), L("Hueso de carnaza")] },
  { id: "gato", ic: "🐱", n: "Gato", d: "Croquetas, sobres y arena", it: [L("Croquetas para gato adulto"), L("Alimento húmedo para gato", 12), L("Arena para gato")] },
  { id: "vivir", ic: "🌿", n: "Para vivir más y mejor", d: "Lo que suma a la longevidad", it: [L("Filete de salmón"), L("Sardina en aceite de oliva", 3), L("Aguacate hass"), L("Arándano azul", 2), L("Espinaca"), L("Brócoli", 2), L("Nuez pecana de la Comarca Lagunera en mitades"), L("Almendra natural"), L("Aceite de oliva extra virgen", 1, "500 ml"), L("Lenteja"), L("Frijol negro"), L("Avena en hojuela entera"), L("Yogur griego natural sin azúcar"), L("Kéfir natural"), L("Chía"), L("Té verde"), L("Chocolate amargo 85 % cacao"), L("Huevo de gallina libre")] },
];
const resolverLista = (it) => it.map(([n, q, pres]) => { const p = porNombre(n, pres); return p ? [p.id, q] : null; }).filter(Boolean);
function loDeSiempre() {
  const f = new Map();
  pedidos.slice(0, 10).forEach((o, i) => o.items.forEach(([id, q]) => { const x = f.get(id) || { n: 0, q, i }; x.n++; if (i <= x.i) { x.q = q; x.i = i; } f.set(id, x); }));
  return [...f.entries()].sort((a, b) => b[1].n - a[1].n || a[1].i - b[1].i).slice(0, 40).map(([id, x]) => [id, x.q]);
}
function todasLasListas() {
  const out = [];
  if (pedidos.length) out.push({ id: "siempre", ic: "🔁", n: "Lo de siempre", d: "Lo que más pides, con tus cantidades", items: loDeSiempre(), casa: true });
  listas.forEach((l) => out.push({ id: l.id, ic: "📝", n: l.n, d: "Tu lista", items: Object.entries(l.items).map(([id, q]) => [+id, q]), propia: true }));
  LISTAS_CASA.forEach((l) => out.push({ id: l.id, ic: l.ic, n: l.n, d: l.d, items: resolverLista(l.it), casa: true }));
  return out;
}
const totalDe = (items) => items.reduce((s, [id, q]) => s + (PORID.get(+id)?.precio || 0) * q, 0);
function pintarListas() {
  $("#listas").innerHTML = todasLasListas().map((l) => `<button class="lista${l.propia ? " propia" : ""}" data-a="lista" data-lista="${esc(l.id)}" title="${esc(l.d)}">
<span class="ic">${l.ic}</span><b>${esc(l.n)}</b><span class="pie2"><span>${l.items.length} productos</span><em>${MXN(totalDe(l.items))}</em></span></button>`).join("") +
    `<button class="lista nueva" data-a="nuevaLista" title="Arma tu carrito y guárdalo como lista; o dicta una."><span class="ic">＋</span><b>Crear mi lista</b></button>`;
}

// ───────────────────────── RLR · bienvenida y pedido en curso
function pedidoEnCurso() { const o = pedidos[0]; return o && ahora() - o.t < (TIENDA.minutos + 10) * 60000 ? o : null; }
function pintarBienvenida() {
  const q = window.LoginCT?.quien?.(), o = pedidoEnCurso(), nombre = q?.name ? q.name.split(" ")[0] : "";
  if (o) {
    const faltan = Math.max(0, Math.ceil((o.t + TIENDA.minutos * 60000 - ahora()) / 60000));
    $("#bienvenida").innerHTML = `<div class="reloj">${faltan ? faltan + " min" : "¡Llegó!"}<small>${faltan ? "para que llegue" : "Tu pedido"}</small></div><div><h1>${faltan ? "Tu pedido va en camino" : "Tu pedido ya está en tu puerta"}</h1><p>Folio ${esc(o.folio)} · ${MXN(o.tot)} · ${esc(o.dir?.alias || "")}</p></div><button class="btnB chico" data-a="seguir" data-folio="${esc(o.folio)}">Ver seguimiento</button>`;
    return;
  }
  $("#bienvenida").innerHTML = ""; // RLR · sin pedido en curso, la tienda arranca directo: sin anuncio arriba
}
setInterval(() => { if (!$("#vistaInicio").hidden) pintarBienvenida(); }, 20000);

// ───────────────────────── RLR · búsqueda y dictado
// Lo que piden y no tenemos: se anota (solo el texto) cuando la persona deja de escribir 2.5 s, para cambiar
// los productos que no se mueven por los que sí se buscan.
const faltaPend = {}; let faltaT = 0;
function anotarFalta(o, textos) {
  faltaPend[o] = textos; clearTimeout(faltaT);
  faltaT = setTimeout(() => { for (const [k, t] of Object.entries(faltaPend)) { if (t.length) fetch("/api/falta", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ o: k, t }), keepalive: true }).catch(() => {}); delete faltaPend[k]; } }, 2500);
}
let dictado = null;
// RLR · Resultados agrupados por pasillo: cada grupo con su etiqueta (🍎 Frutas · 2) para que no salga todo revuelto
// («plat» → plátanos en Frutas, platos en Papel y desechables). Arriba, las etiquetas de los pasillos encontrados;
// y en la barra de pasillos se marcan los que tienen resultados.
function pintarResultados(ps, agrupar = true) {
  const g = new Map(); ps.forEach((p) => { if (!g.has(p.pas)) g.set(p.pas, []); g.get(p.pas).push(p); });
  marcarPasillosCon(agrupar ? [...g.keys()] : []);
  if (!agrupar || !ps.length) { $("#buscaRes").innerHTML = `<div class="rejilla">${ps.map(tarjeta).join("")}</div>`; return; }
  $("#buscaRes").innerHTML = (g.size < 2 ? "" : `<nav class="pasHay" aria-label="Pasillos con resultados">${[...g].map(([id, xs]) => `<button class="pasHayB" data-a="aGrupo" data-pas="${id}"><span>${PAS[id]?.ic || ""}</span>${esc(PAS[id]?.c || "")}<b>${xs.length}</b></button>`).join("")}</nav>`) +
    [...g].map(([id, xs]) => `<section class="grupoBusca" id="grupo-${id}"><h3 class="etqPas"><span>${PAS[id]?.ic || ""}</span>${esc(PAS[id]?.n || "")}<small>${xs.length}</small></h3><div class="rejilla">${xs.map(tarjeta).join("")}</div></section>`).join("");
}
function marcarPasillosCon(ids) { const s = new Set(ids.map(String)); $$("#chips .chip[data-pas]").forEach((c) => c.classList.toggle("hay", s.has(c.dataset.pas))); } // { oido, lineas: [{dijo, cands, sel, q, on}] }
function alBuscar() {
  const t = $("#q").value.trim();
  $("#qLimpiar").hidden = !t;
  if (!t) { dictado = null; mostrarInicio(); return; }
  const trozos = partirLista(t);
  if (trozos.length >= 2) prepararDictado(t, false); else { dictado = null; $("#dictadoBloque").hidden = true; }
  const res = buscar(trozos.length >= 2 ? trozos[trozos.length - 1] : t, true);
  const res2 = res.length ? res : buscar(t, false, 60);
  if (trozos.length < 2) anotarFalta("busca", res.length ? [] : [t]);
  $("#vistaInicio").hidden = true; $("#vistaBusca").hidden = false;
  $("#buscaTit").innerHTML = res2.length ? `${res2.length} ${res2.length === 1 ? "producto" : "productos"} <small>para «${esc(trozos.length >= 2 ? trozos[trozos.length - 1] : t)}»</small>` : `No lo tenemos <small>Manejamos 1,000 productos; prueba con otra palabra o mira los pasillos.</small>`;
  pintarResultados(res2);
  marcarChip(null);
}
function prepararDictado(texto, porVoz) {
  const trozos = partirLista(texto);
  const ls = trozos.map(entender).map((x) => ({ dijo: x.dijo, cands: x.cands, sel: x.p?.id || null, q: x.q, on: !!x.p }));
  dictado = { oido: texto, lineas: ls, porVoz };
  anotarFalta("dicta", ls.filter((l) => !l.cands.length).map((l) => l.dijo));
  pintarDictado();
}
function pintarDictado() {
  const b = $("#dictadoBloque"); if (!dictado) { b.hidden = true; return; }
  const ok = dictado.lineas.filter((l) => l.on && l.sel);
  const total = ok.reduce((s, l) => s + PORID.get(l.sel).precio * l.q, 0);
  b.hidden = false;
  b.innerHTML = `<h3>${dictado.foto ? "Esto leí en tu lista" : dictado.porVoz ? "Esto escuché" : "¿Agregamos tu lista?"}</h3><p class="oido">${dictado.foto ? esc(dictado.oido) : "«" + esc(dictado.oido) + "»"}</p>` +
    dictado.lineas.map((l, i) => {
      const p = l.sel && PORID.get(l.sel);
      if (!l.cands.length) return dictado.foto ? `<div class="linea"><span></span><div><div class="nada"><b>No lo tenemos:</b> ${esc(l.dijo)}</div></div><span></span></div>` : `<div class="linea"><span></span><div><div class="nada">No encontré «${esc(l.dijo)}»</div><div class="dijo">Prueba con otra palabra en el buscador.</div></div><span></span></div>`;
      return `<div class="linea"><input type="checkbox" data-a="dOn" data-i="${i}" ${l.on ? "checked" : ""} aria-label="Incluir"><div><select data-a="dSel" data-i="${i}" aria-label="Producto">${l.cands.map((c) => `<option value="${c.id}" ${c.id === l.sel ? "selected" : ""}>${esc(c.n)} · ${esc(esKg(c) ? "kg" : c.pr)} · ${MXN(c.precio)}</option>`).join("")}</select><div class="dijo">${dictado.foto ? "Escribiste" : "Dijiste"}: «${esc(l.dijo)}»</div></div>
<div class="paso claro"><button data-a="dMenos" data-i="${i}" aria-label="Menos">−</button><span>${fmtQ(p, l.q)}</span><button data-a="dMas" data-i="${i}" aria-label="Más">+</button></div></div>`;
    }).join("") +
    `<div class="acciones" style="flex-direction:row;flex-wrap:wrap"><button class="btnB" data-a="dAgregar" ${ok.length ? "" : "disabled"} style="flex:1">Agregar ${ok.length} al carrito · ${MXN(total)}</button><button class="btnB borde chico" data-a="dGuardar" ${ok.length ? "" : "disabled"}>Guardar como lista</button></div>`;
}

// Dictado con la voz (Chrome, Edge, Safari); si no hay, el micrófono del teclado del teléfono también escribe aquí
let reco = null, oyendo = false;
function dictar() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $("#q").focus(); avisar("Usa el micrófono de tu teclado y di tu lista: «dos kilos de plátano, leche y huevo»"); return; }
  if (oyendo) { reco?.stop(); return; }
  reco = new SR(); reco.lang = "es-MX"; reco.interimResults = true; reco.continuous = true;
  let final = "";
  reco.onresult = (e) => {
    let parcial = "";
    for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) final += (final ? ", " : "") + r[0].transcript.trim(); else parcial += r[0].transcript; }
    $("#q").value = (final + (parcial ? (final ? ", " : "") + parcial : "")).trim();
  };
  reco.onend = () => { oyendo = false; $("#mic").classList.remove("oyendo"); $("#mic").setAttribute("aria-label", "Dictar mi lista"); const t = $("#q").value.trim(); if (t) { alBuscar(); prepararDictado(t, true); $("#q").blur(); window.scrollTo({ top: 0, behavior: "smooth" }); } };
  reco.onerror = (e) => { if (e.error === "not-allowed") avisar("Para dictar, permite el micrófono en tu navegador."); };
  oyendo = true; $("#mic").classList.add("oyendo"); $("#mic").setAttribute("aria-label", "Terminar de dictar"); $("#q").value = ""; $("#q").placeholder = "Te escucho… di tu lista y toca otra vez para terminar";
  try { reco.start(); } catch { oyendo = false; }
  setTimeout(() => { $("#q").placeholder = "Busca o dicta tu lista: «2 kilos de plátano, leche y huevo»"; }, 9000);
}

function mostrarInicio() { marcarPasillosCon([]); $("#vistaInicio").hidden = false; $("#vistaBusca").hidden = true; $("#dictadoBloque").hidden = true; pintarBienvenida(); }
function verNuncaFalta() {
  $("#q").value = ""; $("#qLimpiar").hidden = true; dictado = null; $("#dictadoBloque").hidden = true;
  $("#vistaInicio").hidden = true; $("#vistaBusca").hidden = false;
  const r = CAT.filter((p) => p.b & 1);
  $("#buscaTit").innerHTML = `⭐ Lo que nunca falta <small>${r.length} productos de alta rotación, en orden de pasillo</small>`;
  pintarResultados(r, false); marcarChip("nunca"); window.scrollTo({ top: 0 });
}
function irPasillo(id) {
  if ($("#vistaInicio").hidden) { $("#q").value = ""; $("#qLimpiar").hidden = true; mostrarInicio(); }
  const el = $("#pasillo-" + id); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  marcarChip(id); ajustes.pas = id; guardar.ajustes();
}
function marcarChip(id) {
  $$(".chip").forEach((c) => c.classList.toggle("activo", id === "nunca" ? c.dataset.a === "nunca" : id !== null && c.dataset.pas == id));
  // RLR · solo se mueve la barra de chips (scrollIntoView frenaba el scroll de la página en iPhone)
  const a = $(".chip.activo"), b = $("#chips"); if (a && b) b.scrollTo({ left: a.offsetLeft - (b.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
}
// El chip del pasillo que se ve se ilumina solo
let ultimoChip = null;
const espia = new IntersectionObserver((es) => {
  // RLR · hasta arriba la barra de pasillos se queda quieta: así se ve completa al entrar
  if (scrollY < 150) { if (ultimoChip) { ultimoChip = null; marcarChip(null); $("#chips").scrollTo({ left: 0, behavior: "smooth" }); } return; }
  for (const e of es) if (e.isIntersecting && !$("#vistaInicio").hidden) { const id = e.target.dataset.pas; if (id !== ultimoChip) { ultimoChip = id; marcarChip(id); } } }, { rootMargin: "-45% 0px -50% 0px" });

// ───────────────────────── RLR · «¿Se te olvidó?»: complementos, lo de siempre y lo que nunca falta
const COMPLEMENTOS = [
  [/espagueti|pasta corta|lasana|fideo/, ["Salsa para pasta de tomate natural", "Queso parmesano rallado", "Pan de masa madre"]],
  [/aguja|arrachera|diezmillo|costilla de res|salchicha para asar|rib eye|sirloin/, ["Tortilla de harina", "Carbón vegetal", "Cebollita cambray", "Limón sin semilla", "Salsa casera martajada del día", "Guacamole del día", "Cerveza clara", "Hielo en cubo", "Encendedor de carbón"]],
  [/^cafe/, ["Filtros para cafetera", "Leche deslactosada", "Sustituto de crema para café"]],
  [/cereal|granola|muesli|avena/, ["Leche entera", "Plátano Tabasco", "Fresa"]],
  [/panal/, ["Toallitas húmedas para bebé", "Crema para rozaduras"]],
  [/croquetas para perro|croquetas para cachorro/, ["Premios para perro", "Bolsas para heces biodegradables", "Alimento húmedo para perro"]],
  [/croquetas para gat/, ["Arena para gato", "Alimento húmedo para gato"]],
  [/tortilla de maiz|tostada|totopo/, ["Salsa verde lista", "Aguacate hass", "Queso Oaxaca", "Crema ácida"]],
  [/hot cakes/, ["Miel de maple para hot cakes", "Mantequilla sin sal", "Huevo blanco"]],
  [/pan de caja|bolillo|telera/, ["Jamón de pavo natural bajo en sodio", "Queso panela", "Mayonesa", "Aguacate hass"]],
  [/cerveza/, ["Hielo en cubo", "Limón sin semilla", "Cacahuate japonés", "Chile en polvo con limón (tipo Tajín)", "Clamato"]],
  [/tequila|mezcal|ron|vodka|whisky|ginebra|sotol/, ["Agua mineral", "Hielo en cubo", "Limón sin semilla", "Refresco de toronja", "Agua quina"]],
  [/lechuga|espinaca|arugula|mezcla de lechugas/, ["Vinagreta de aceite de oliva", "Aguacate hass", "Jitomate cherry", "Queso feta"]],
  [/pechuga de pollo|muslo|pollo entero/, ["Arroz blanco", "Calabacita", "Limón sin semilla", "Verdura picada para caldo"]],
  [/salmon|tilapia|robalo|huachinango|camaron/, ["Limón sin semilla", "Espárrago", "Arroz integral", "Salsa de soya baja en sodio"]],
  [/detergente/, ["Suavizante de telas", "Quitamanchas"]],
  [/lavatrastes/, ["Esponja con fibra", "Fibra para teflón"]],
  [/papas fritas|frituras/, ["Guacamole del día", "Salsa casera martajada del día", "Agua mineral"]],
  [/huevo/, ["Tortilla de maíz nixtamalizado", "Salsa verde lista", "Jamón de pavo natural bajo en sodio"]],
  [/leche/, ["Cereal de hojuela de maíz", "Galletas María", "Pan de caja integral 100 %"]],
];
const BASICOS = ["Huevo blanco", "Leche entera", "Tortilla de maíz nixtamalizado", "Plátano Tabasco", "Agua purificada en garrafón", "Papel de baño", "Jitomate saladet", "Cebolla blanca", "Limón sin semilla", "Aguacate hass", "Pan de caja integral 100 %", "Bolillo", "Bolsas para basura medianas", "Hielo en cubo"];
function sugerencias(max = 12) {
  const en = new Set(Object.keys(carrito).map(Number)), out = [], ya = new Set();
  const mete = (p) => { if (p && !en.has(p.id) && !ya.has(p.id)) { ya.add(p.id); out.push(p); } };
  for (const { p } of lineas()) for (const [r, xs] of COMPLEMENTOS) if (r.test(p.kn)) xs.forEach((n) => mete(porNombre(n)));
  loDeSiempre().forEach(([id]) => mete(PORID.get(+id)));
  BASICOS.forEach((n) => mete(porNombre(n)));
  return out.slice(0, max);
}

// ───────────────────────── RLR · el carrito (lateral en computadora, hoja en el teléfono)
function carritoHTML(enHoja) {
  const ls = lineas(), sub = subtotal(), env = envioDe(sub), falta = Math.max(0, TIENDA.envioGratisDesde - sub);
  let h = "";
  if (sala) h += `<div class="compartido"><b>🤝 Carrito compartido · código ${esc(sala.codigo)}</b>Lo que agreguen ${salaGente.length > 1 ? "las " + salaGente.length + " personas" : "quienes invites"} aparece aquí en vivo. <button class="liga" data-a="invitar">Invitar a otra persona</button> · <button class="liga" data-a="salirSala">Salir</button></div>`;
  if (!enHoja) h += `<div class="carCab"><h2>Tu carrito</h2><small>${ls.length ? piezasEn() + " artículos" : ""}</small></div>`;
  if (!ls.length) {
    h += `<p class="vacio">Tu carrito está vacío.</p>`;
  } else {
    h += ls.map(({ p, q }) => `<div class="renglon"><span class="mini" aria-hidden="true"><img src="/fotos/m/${p.id}.webp" alt="" loading="lazy" onerror="this.remove()">${icDe(p)}</span><div><b>${esc(p.n)}</b><small>${esc(esKg(p) ? MXN(p.precio) + "/kg" : p.pr + " · " + MXN(p.precio))}</small>${sala && salaPor[p.id] ? `<div class="por">Lo puso ${esc(salaPor[p.id])}</div>` : ""}</div>
<div class="der"><span class="monto">${MXN(p.precio * q)}</span><span data-ctl="${p.id}">${controlHTML(p, true)}</span></div></div>`).join("");
    h += sub >= TIENDA.envioGratisDesde ? `<div class="envioBarra listo">🎉 Tu envío es gratis</div>`
      : `<div class="envioBarra">Te faltan <b>${MXN(falta)}</b> para el envío gratis<div class="pista"><i style="width:${Math.min(100, (sub / TIENDA.envioGratisDesde) * 100)}%"></i></div></div>`;
    h += `<div class="totales"><div><span>Productos</span><span>${MXN(sub)}</span></div><div><span>${programado() ? "Envío programado" : "Envío en " + minutosEnvio() + " min"}</span><span>${env ? MXN(env) : "Gratis"}</span></div><div class="gran"><span>Total</span><span>${MXN(sub + env)}</span></div></div>` + motivoCuota(sub, env);
    if (!enHoja) h += `<div class="acciones"><button class="btnB" data-a="pagar">Pagar · ${MXN(sub + env)}</button></div>`;
  }
  const sug = ls.length ? sugerencias() : []; // RLR · con el carrito vacío no sugerimos nada: cero ruido
  if (sug.length) h += `<div class="olvido"><h3>${ls.length ? "¿Se te olvidó?" : "Lo que más se pide"}</h3><div class="tira">${sug.map(tarjeta).join("")}</div></div>`;
  h += `<div class="acciones">${ls.length ? `<button class="btnB borde chico" data-a="guardarLista">Guardar como lista</button>` : ""}${sala ? "" : `<button class="btnB borde chico" data-a="invitar">🤝 Invitar a alguien a este carrito</button>`}${ls.length ? `<button class="btnB borde chico" data-a="vaciar">Vaciar carrito</button>` : ""}</div>`;
  return h;
}
function pintarCarrito(deCuota) {
  if (!deCuota) pedirCuota();
  const sub = subtotal(), env = envioDe(sub), n = piezasEn();
  $("#lateral").innerHTML = carritoHTML(false);
  const bc = $("#barraCarrito"); bc.hidden = !n && !sala;
  $("#bcN").textContent = n; $("#bcTotal").textContent = MXN(sub + env);
  $("#bcEnvio").textContent = !n ? "Carrito compartido" : sub >= TIENDA.envioGratisDesde ? "Envío gratis" : `Faltan ${MXN(TIENDA.envioGratisDesde - sub)} para envío gratis`;
  if (hojaAbierta === "carrito") { $("#hojaCuerpo").innerHTML = carritoHTML(true); pieCarrito(); }
  if (!$("#vistaInicio").hidden) { /* totales de listas no cambian con el carrito */ }
}
function pieCarrito() {
  const sub = subtotal();
  $("#hojaPie").innerHTML = sub ? `<button class="btnB" data-a="pagar">Pagar · ${MXN(sub + envioDe(sub))}</button>` : `<button class="btnB negro" data-a="cerrar">Seguir comprando</button>`;
}
function abrirCarrito() { if (matchMedia("(min-width:1100px)").matches) { $("#lateral").scrollTop = 0; return; } abrirHoja("carrito", "Tu carrito", carritoHTML(true)); pieCarrito(); }

// ───────────────────────── RLR · hojas
let hojaAbierta = null, focoAntes = null;
function abrirHoja(id, titulo, cuerpo, ancha) {
  focoAntes = document.activeElement;
  hojaAbierta = id; $("#hojaTit").textContent = titulo; $("#hojaCuerpo").innerHTML = cuerpo; $("#hojaPie").innerHTML = "";
  $("#hoja").classList.toggle("ancha", !!ancha); $("#hoja").hidden = false; $("#velo").hidden = false; $("#hojaCuerpo").scrollTop = 0;
  document.body.style.overflow = "hidden"; setTimeout(() => $("#hojaCerrar").focus(), 30);
}
const TITULO_TIENDA = "100030 · Mil productos, en tu casa en 30 minutos";
function cerrarHoja() { if (location.pathname.startsWith("/p/")) { history.replaceState(null, "", "/" + location.hash); document.title = TITULO_TIENDA; } hojaAbierta = null; $("#hoja").hidden = true; $("#velo").hidden = true; document.body.style.overflow = ""; clearInterval(relojSeguir); focoAntes?.focus?.(); }
let avisoT = 0;
function avisar(txt, boton, fn) {
  const a = $("#aviso"); a.innerHTML = `<span>${esc(txt)}</span>${boton ? `<button type="button">${esc(boton)}</button>` : ""}`; a.hidden = false;
  if (boton) a.querySelector("button").onclick = () => { a.hidden = true; fn(); };
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, 4200);
}

// ───────────────────────── RLR · una lista abierta: se ajusta antes de agregar
let listaAbierta = null; // { id, n, items:[[id,q,on]], propia }
function abrirLista(id) {
  const l = todasLasListas().find((x) => x.id === id); if (!l) return;
  listaAbierta = { id: l.id, n: l.n, propia: !!l.propia, items: l.items.map(([pid, q]) => [+pid, q, true]) };
  abrirHoja("lista", l.ic + " " + l.n, "", false); pintarLista();
}
function pintarLista() {
  const L2 = listaAbierta, on = L2.items.filter((x) => x[2]), tot = on.reduce((s, [id, q]) => s + PORID.get(id).precio * q, 0);
  $("#hojaCuerpo").innerHTML = (L2.id === "siempre" ? `<p class="vacio">Armada con tus últimos pedidos: lo que más repites, con la cantidad de la última vez.</p>` : "") +
    L2.items.map(([id, q, ok], i) => { const p = PORID.get(id); return `<div class="linea"><input type="checkbox" data-a="lOn" data-i="${i}" ${ok ? "checked" : ""} aria-label="Incluir ${esc(p.n)}"><div><b style="font-size:14.5px">${esc(p.n)}</b><div class="dijo">${esc(esKg(p) ? MXN(p.precio) + " por kilo" : p.pr + " · " + MXN(p.precio))}${qDe(id) ? " · ya tienes " + fmtQ(p, qDe(id)) : ""}</div></div>
<div class="paso claro"><button data-a="lMenos" data-i="${i}" aria-label="Menos">−</button><span>${fmtQ(p, q)}</span><button data-a="lMas" data-i="${i}" aria-label="Más">+</button></div></div>`; }).join("");
  $("#hojaPie").innerHTML = `<button class="btnB" data-a="lAgregar" ${on.length ? "" : "disabled"}>Agregar ${on.length} al carrito · ${MXN(tot)}</button>` +
    (L2.propia ? `<button class="btnB borde chico" data-a="lGuardar">Guardar cambios</button><button class="btnB borde chico" data-a="lBorrar">Borrar lista</button>` : "");
}

function guardarComoLista(items, sugerido) {
  abrirHoja("nombreLista", "Guardar como lista", `<div class="campo"><label for="nomL">¿Cómo se llama tu lista?</label><input id="nomL" maxlength="40" value="${esc(sugerido || "")}" placeholder="Ej. Súper del viernes"></div><p class="vacio">${items.length} productos. Aparecerá arriba, en «Listas inteligentes», y viaja con tu cuenta.</p>`);
  $("#hojaPie").innerHTML = `<button class="btnB" data-a="nomOk">Guardar lista</button>`;
  $("#hojaPie").dataset.items = JSON.stringify(items);
  setTimeout(() => $("#nomL")?.focus(), 60);
}

// ───────────────────────── RLR · direcciones (solo en ciudades habilitadas)
const ciudadesOn = () => TIENDA.ciudades.filter((c) => c.on);
const dirActual = () => dirs.lista.find((d) => d.id === dirs.sel) || null;
function pintarDestino() {
  const d = dirActual();
  $("#destinoTx").textContent = d ? `${d.alias} · ${d.calle}` : "Elige tu dirección";
  const cs = ciudadesOn().map((c) => c.n);
  $("#pieCiudades").textContent = cs.length > 1 ? cs.slice(0, -1).join(", ") + " y " + cs[cs.length - 1] : cs[0] || "";
}
function formDireccion(d = {}) {
  return `<div class="campo"><label for="fAlias">Nombre de la dirección</label><input id="fAlias" maxlength="30" placeholder="Casa, Oficina, Mamá…" value="${esc(d.alias || "")}"></div>
<div class="campo"><label for="fCalle">Calle y número</label><input id="fCalle" autocomplete="address-line1" maxlength="90" value="${esc(d.calle || "")}" placeholder="Av. Juárez 1234"></div>
<div class="dos"><div class="campo"><label for="fInt">Interior <span class="ayuda">(opcional)</span></label><input id="fInt" autocomplete="address-line2" maxlength="30" value="${esc(d.int || "")}"></div>
<div class="campo"><label for="fCP">Código postal</label><input id="fCP" inputmode="numeric" autocomplete="postal-code" maxlength="5" value="${esc(d.cp || "")}"></div></div>
<div class="campo"><label for="fCol">Colonia</label><input id="fCol" maxlength="60" value="${esc(d.col || "")}"></div>
<div class="campo"><label for="fCiudad">Ciudad</label><select id="fCiudad">${TIENDA.ciudades.map((c) => `<option value="${esc(c.n)}" ${c.n === (d.ciudad || ciudadesOn()[0]?.n) ? "selected" : ""}>${esc(c.n)}, ${esc(c.e)}${c.on ? "" : " · Próximamente"}</option>`).join("")}</select><span class="ayuda">Hoy entregamos en ${esc(ciudadesOn().map((c) => c.n).join(", "))}. Vamos abriendo ciudades.</span></div>
<div id="fFuera"></div>
<div class="campo"><label for="fRef">Referencias para encontrarte</label><input id="fRef" maxlength="120" value="${esc(d.ref || "")}" placeholder="Portón negro, frente al parque"></div>
<div class="dos"><div class="campo"><label for="fRecibe">¿Quién recibe?</label><input id="fRecibe" autocomplete="name" maxlength="60" value="${esc(d.recibe || window.LoginCT?.quien?.()?.name || "")}"></div>
<div class="campo"><label for="fTel">Celular (10 dígitos)</label><input id="fTel" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="14" value="${esc(d.tel || "")}"></div></div>
<div class="error" id="fError" hidden></div><input type="hidden" id="fId" value="${esc(d.id || "")}">`;
}
function revisarCiudad() {
  const c = TIENDA.ciudades.find((x) => x.n === $("#fCiudad")?.value), f = $("#fFuera"); if (!f) return;
  f.innerHTML = c && !c.on ? `<div class="demo"><b>Todavía no llegamos a ${esc(c.n)}.</b>Déjanos tu correo o celular y te avisamos el día que abramos ahí.<div class="dos" style="margin-top:8px"><input id="fAvisame" class="campoAv" style="border:1.5px solid var(--borde2);border-radius:12px;padding:10px;font-size:16px" placeholder="Correo o celular"><button class="btnB chico" data-a="avisame">Avísame</button></div></div>` : "";
}
function leerDireccion() {
  const v = (id) => ($("#" + id)?.value || "").trim();
  const d = { id: v("fId") || uid(), alias: v("fAlias") || "Casa", calle: v("fCalle"), int: v("fInt"), cp: v("fCP"), col: v("fCol"), ciudad: v("fCiudad"), ref: v("fRef"), recibe: v("fRecibe"), tel: v("fTel").replace(/\D/g, "") };
  const c = TIENDA.ciudades.find((x) => x.n === d.ciudad);
  const err = !d.calle ? "Escribe la calle y el número." : !/^\d{5}$/.test(d.cp) ? "El código postal lleva 5 números." : !d.col ? "Escribe la colonia." : !c?.on ? `Todavía no entregamos en ${d.ciudad}.` : !d.recibe ? "¿Quién recibe?" : d.tel.length !== 10 ? "El celular lleva 10 dígitos." : "";
  if (err) { const e = $("#fError"); e.textContent = err; e.hidden = false; return null; }
  return d;
}
function guardarDireccion(d) {
  const i = dirs.lista.findIndex((x) => x.id === d.id); if (i >= 0) dirs.lista[i] = d; else dirs.lista.push(d);
  dirs.sel = d.id; guardar.dirs(); pintarDestino(); pintarBienvenida();
}
function abrirDirecciones(volverA) {
  const lista = dirs.lista.map((d) => `<label class="opcion${d.id === dirs.sel ? " sel" : ""}"><input type="radio" name="dirSel" value="${esc(d.id)}" ${d.id === dirs.sel ? "checked" : ""} data-a="dirSel"><span><b>${esc(d.alias)}</b><small>${esc(d.calle)}${d.int ? " int. " + esc(d.int) : ""}, ${esc(d.col)}, ${esc(d.ciudad)} · CP ${esc(d.cp)}</small></span><span class="acc"><button class="liga" data-a="dirEditar" data-id="${esc(d.id)}">Editar</button></span></label>`).join("");
  abrirHoja("direcciones", "¿A dónde te lo llevamos?", (lista || `<p class="vacio">Aún no tienes direcciones. Agrega la primera; queda guardada para la próxima.</p>`) + `<div class="bloque" id="dirNueva" ${lista ? "hidden" : ""}><h3>Nueva dirección</h3>${formDireccion()}</div>`);
  $("#hojaPie").innerHTML = lista ? `<button class="btnB borde" data-a="dirMostrarNueva">＋ Agregar dirección</button><button class="btnB" data-a="dirListo" data-volver="${volverA || ""}">Listo</button>` : `<button class="btnB" data-a="dirGuardar" data-volver="${volverA || ""}">Guardar dirección</button>`;
  revisarCiudad();
}

// ───────────────────────── RLR · datos de facturación (CFDI 4.0)
const REGIMENES = [["601", "General de Ley Personas Morales"], ["603", "Personas Morales con Fines no Lucrativos"], ["605", "Sueldos y Salarios"], ["606", "Arrendamiento"], ["612", "Personas Físicas con Actividades Empresariales y Profesionales"], ["616", "Sin obligaciones fiscales"], ["621", "Incorporación Fiscal"], ["625", "Plataformas Tecnológicas"], ["626", "Régimen Simplificado de Confianza (RESICO)"]];
const USOS = [["G03", "Gastos en general"], ["G01", "Adquisición de mercancías"], ["S01", "Sin efectos fiscales"]];
function formFactura(f = {}) {
  return `<div class="dos"><div class="campo"><label for="xRfc">RFC</label><input id="xRfc" maxlength="13" style="text-transform:uppercase" value="${esc(f.rfc || "")}" placeholder="XAXX010101000"></div>
<div class="campo"><label for="xCP">Código postal fiscal</label><input id="xCP" inputmode="numeric" maxlength="5" value="${esc(f.cp || "")}"></div></div>
<div class="campo"><label for="xRazon">Nombre o razón social <span class="ayuda">(como en tu constancia, sin «S.A. de C.V.»)</span></label><input id="xRazon" maxlength="120" value="${esc(f.razon || "")}"></div>
<div class="campo"><label for="xReg">Régimen fiscal</label><select id="xReg">${REGIMENES.map(([c, n]) => `<option value="${c}" ${c === (f.reg || "612") ? "selected" : ""}>${c} · ${esc(n)}</option>`).join("")}</select></div>
<div class="dos"><div class="campo"><label for="xUso">Uso del CFDI</label><select id="xUso">${USOS.map(([c, n]) => `<option value="${c}" ${c === (f.uso || "G03") ? "selected" : ""}>${c} · ${esc(n)}</option>`).join("")}</select></div>
<div class="campo"><label for="xCorreo">Correo para la factura</label><input id="xCorreo" type="email" inputmode="email" maxlength="80" value="${esc(f.correo || window.LoginCT?.quien?.()?.email || "")}"></div></div>
<div class="error" id="xError" hidden></div><input type="hidden" id="xId" value="${esc(f.id || "")}">`;
}
function leerFactura() {
  const v = (id) => ($("#" + id)?.value || "").trim();
  const f = { id: v("xId") || uid(), rfc: v("xRfc").toUpperCase().replace(/\s/g, ""), cp: v("xCP"), razon: v("xRazon").toUpperCase(), reg: v("xReg"), uso: v("xUso"), correo: v("xCorreo") };
  const err = !/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/.test(f.rfc) ? "Revisa el RFC: 12 caracteres (empresa) o 13 (persona)." : !/^\d{5}$/.test(f.cp) ? "El código postal fiscal lleva 5 números." : !f.razon ? "Escribe el nombre o la razón social." : !/^\S+@\S+\.\S+$/.test(f.correo) ? "Escribe un correo válido para mandarte la factura." : "";
  if (err) { const e = $("#xError"); e.textContent = err; e.hidden = false; return null; }
  return f;
}
function guardarFactura(f) { const i = fact.lista.findIndex((x) => x.id === f.id); if (i >= 0) fact.lista[i] = f; else fact.lista.push(f); fact.sel = f.id; guardar.fact(); }

// ───────────────────────── RLR · pagar: entrega → factura → pago (demostración)
let pago = { paso: 1, cuando: "ya", notas: "", invitado: false };
function abrirPago() {
  if (!lineas().length) { avisar("Tu carrito está vacío"); return; }
  pago = { ...pago, paso: 1 }; if (COT?.inmediata === false && pago.cuando === "ya") pago.cuando = horarios()[0]; pedirCuota(true); abrirHoja("pago", "Pagar", "", false); pintarPago();
}
function pasosHTML() { const n = ["Entrega", "Factura", "Pago"]; return `<div class="paso3">${n.map((x, i) => `<span class="${i + 1 < pago.paso ? "ya" : i + 1 === pago.paso ? "aqui" : ""}">${i + 1}. ${x}</span>`).join("")}</div>`; }
function resumenHTML() { const sub = subtotal(), env = envioDe(sub); return `<div class="resumen"><div class="totales"><div><span>${piezasEn()} artículos</span><span>${MXN(sub)}</span></div><div><span>Envío</span><span>${env ? MXN(env) : "Gratis"}</span></div><div class="gran"><span>Total</span><span>${MXN(sub + env)}</span></div></div>${motivoCuota(sub, env)}</div>`; }
// Cuando cambia la cuota con la hoja de pago abierta: solo se cambian los totales (no se borra lo que se está escribiendo)
function refrescarTotalesPago() {
  const r = $("#hojaCuerpo .resumen"); if (r) r.outerHTML = resumenHTML();
  const b = $("#btnPagar"); if (b && !b.disabled) b.textContent = "Pagar " + MXN(subtotal() + envioDe(subtotal()));
  if (pago.paso === 1) { const ya = $("#cuandoYa"), pr = $("#cuandoProg"); if (ya) ya.innerHTML = textoYa(); if (pr) pr.innerHTML = textoProg(); }
}
function textoYa() { const sub = subtotal(), g = sub >= TIENDA.envioGratisDesde; if (COT?.inmediata === false) return "Ahora hay demasiados pedidos: por unos minutos solo programado"; return `Llega en ${COT && COT.paso >= 2 ? "unos " + COT.eta + " minutos (al seguir, aceptas esa hora)" : TIENDA.minutos + " minutos o menos"} · envío ${g ? "gratis" : MXN(COT?.cuota ?? TIENDA.envio)}`; }
function textoProg() { const g = subtotal() >= TIENDA.envioGratisDesde; return `Elige el día y la hora · envío ${g ? "gratis" : MXN(COT?.programada ?? 19)}`; }
function pintarPago() {
  const q = window.LoginCT?.quien?.(), sub = subtotal(), tot = sub + envioDe(sub);
  let h = pasosHTML(), pie = "";
  if (pago.paso === 1) {
    if (!q && !pago.invitado) h += `<div class="invita"><b>Entra con tu cuenta de CapitalTorreon</b><br>Tus direcciones, datos de factura, listas y pedidos quedan guardados y te siguen a cualquier teléfono o computadora.<div class="acciones"><button class="btnB negro chico" data-a="entrar">Entrar con Google</button><button class="btnB borde chico" data-a="invitado">Seguir como invitado</button></div></div>`;
    const ds = dirs.lista;
    h += `<div class="bloque"><h3>¿A dónde? <button class="liga" data-a="dirMostrarNueva2">＋ Nueva</button></h3>` + (ds.length ? ds.map((d) => `<label class="opcion${d.id === dirs.sel ? " sel" : ""}"><input type="radio" name="pDir" value="${esc(d.id)}" ${d.id === dirs.sel ? "checked" : ""} data-a="pDir"><span><b>${esc(d.alias)} · recibe ${esc(d.recibe)}</b><small>${esc(d.calle)}${d.int ? " int. " + esc(d.int) : ""}, ${esc(d.col)}, ${esc(d.ciudad)} · CP ${esc(d.cp)} · ${esc(d.tel)}</small></span></label>`).join("") : "") +
      `<div id="pNueva" ${ds.length ? "hidden" : ""}>${formDireccion()}</div></div>`;
    h += `<div class="bloque"><h3>¿Cuándo?</h3><label class="opcion${pago.cuando === "ya" ? " sel" : ""}"><input type="radio" name="pCuando" value="ya" data-a="pCuando" ${pago.cuando === "ya" ? "checked" : ""}><span><b>Lo antes posible</b><small id="cuandoYa">${textoYa()}</small></span></label>` +
      `<label class="opcion${pago.cuando !== "ya" ? " sel" : ""}"><input type="radio" name="pCuando" value="prog" data-a="pCuando" ${pago.cuando !== "ya" ? "checked" : ""}><span><b>Programar</b><small id="cuandoProg">${textoProg()}</small></span></label>` +
      (pago.cuando !== "ya" ? `<div class="campo"><select id="pHora">${horarios().map((x) => `<option ${x === pago.cuando ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></div>` : "") +
      `<div class="campo"><label for="pNotas">Nota para quien entrega <span class="ayuda">(opcional)</span></label><input id="pNotas" maxlength="140" value="${esc(pago.notas)}" placeholder="Toca el timbre dos veces"></div></div>`;
    h += resumenHTML(); pie = `<button class="btnB" data-a="p1">Seguir · factura</button>`;
  } else if (pago.paso === 2) {
    h += `<div class="bloque"><h3>¿Necesitas factura?</h3><label class="opcion${!fact.quiere ? " sel" : ""}"><input type="radio" name="pFac" value="no" data-a="pFac" ${!fact.quiere ? "checked" : ""}><span><b>No, gracias</b><small>Te llega el ticket por correo</small></span></label><label class="opcion${fact.quiere ? " sel" : ""}"><input type="radio" name="pFac" value="si" data-a="pFac" ${fact.quiere ? "checked" : ""}><span><b>Sí, quiero factura</b><small>CFDI 4.0, llega a tu correo al entregar</small></span></label></div>`;
    if (fact.quiere) {
      h += `<div class="bloque"><h3>Datos de facturación ${fact.lista.length ? `<button class="liga" data-a="facNueva">＋ Nuevos</button>` : ""}</h3>` + fact.lista.map((f) => `<label class="opcion${f.id === fact.sel ? " sel" : ""}"><input type="radio" name="pFacSel" value="${esc(f.id)}" data-a="pFacSel" ${f.id === fact.sel ? "checked" : ""}><span><b>${esc(f.rfc)} · ${esc(f.razon)}</b><small>Régimen ${esc(f.reg)} · ${esc(f.uso)} · CP ${esc(f.cp)} · ${esc(f.correo)}</small></span></label>`).join("") +
        `<div id="facForm" ${fact.lista.length ? "hidden" : ""}>${formFactura()}</div></div>`;
    }
    h += resumenHTML(); pie = `<button class="btnB borde chico" data-a="pAtras">Atrás</button><button class="btnB" data-a="p2">Seguir · pago</button>`;
  } else {
    h += `<div class="demo"><b>Modo demostración: no se cobra nada.</b>Todavía no conectamos el cobro. Usa la tarjeta de prueba 4242 4242 4242 4242; ningún dato de tarjeta sale de tu navegador.</div>
<div class="tarjetaVis"><small>Tarjeta de prueba</small><div id="tvNum">•••• •••• •••• ••••</div><div style="display:flex;justify-content:space-between"><small id="tvNom">NOMBRE</small><small id="tvExp">MM/AA</small></div></div>
<button class="btnB borde chico" data-a="tarjetaPrueba" style="width:100%;margin-bottom:12px">Llenar con la tarjeta de prueba</button>
<div class="campo"><label for="cNum">Número de tarjeta</label><input id="cNum" inputmode="numeric" autocomplete="off" maxlength="19" placeholder="4242 4242 4242 4242" data-a="cIn"></div>
<div class="tres"><div class="campo"><label for="cNom">Nombre en la tarjeta</label><input id="cNom" autocomplete="off" maxlength="40" data-a="cIn"></div><div class="campo"><label for="cExp">Vence</label><input id="cExp" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="MM/AA" data-a="cIn"></div><div class="campo"><label for="cCvv">CVV</label><input id="cCvv" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="123"></div></div>
<div class="error" id="cError" hidden></div>` + resumenHTML();
    pie = `<button class="btnB borde chico" data-a="pAtras">Atrás</button><button class="btnB" data-a="p3" id="btnPagar">Pagar ${MXN(tot)}</button>`;
  }
  $("#hojaCuerpo").innerHTML = h; $("#hojaPie").innerHTML = pie; $("#hojaCuerpo").scrollTop = 0;
  if (pago.paso === 1) revisarCiudad();
}
function horarios() {
  const out = [], d = new Date(); d.setMinutes(0, 0, 0);
  for (let i = 2; out.length < 24; i++) { const x = new Date(d.getTime() + i * 3600000); const h = x.getHours(); if (h < 8 || h > 21) continue; out.push(`${x.toDateString() === new Date().toDateString() ? "Hoy" : "Mañana"} ${String(h).padStart(2, "0")}:00 – ${String(h + 1).padStart(2, "0")}:00`); }
  return out;
}
function pagoPaso1() {
  if (!$("#pNueva").hidden) { const d = leerDireccion(); if (!d) return; guardarDireccion(d); }
  if (!dirActual()) { avisar("Elige o agrega la dirección de entrega"); return; }
  pago.notas = ($("#pNotas")?.value || "").trim(); if (pago.cuando !== "ya") pago.cuando = $("#pHora")?.value || pago.cuando;
  pago.paso = 2; pintarPago();
}
function pagoPaso2() {
  if (fact.quiere) {
    const form = $("#facForm");
    if (form && !form.hidden) { const f = leerFactura(); if (!f) return; guardarFactura(f); }
    if (!fact.lista.find((x) => x.id === fact.sel)) { avisar("Elige o captura tus datos de facturación"); return; }
  }
  guardar.fact(); pago.paso = 3; pintarPago();
}
const soloDig = (s) => String(s || "").replace(/\D/g, "");
const TARJETA_PRUEBA = "4242424242424242";
async function pagoPaso3() {
  const num = soloDig($("#cNum").value), exp = $("#cExp").value.trim(), cvv = soloDig($("#cCvv").value), nom = $("#cNom").value.trim();
  const [mm, aa] = exp.split("/").map((x) => parseInt(x, 10)); const hoy = new Date(), vence = new Date(2000 + (aa || 0), mm || 0, 1);
  const err = num !== TARJETA_PRUEBA ? "En esta demostración solo funciona la tarjeta de prueba 4242 4242 4242 4242. No escribas una tarjeta real." : !(mm >= 1 && mm <= 12) || vence <= hoy ? "Revisa la fecha de vencimiento (MM/AA, en el futuro)." : cvv.length < 3 ? "El CVV lleva 3 números." : !nom ? "Escribe el nombre como viene en la tarjeta." : "";
  if (err) { const e = $("#cError"); e.textContent = err; e.hidden = false; return; }
  // Lo que se escribió de la tarjeta se borra aquí mismo: nunca se guarda ni se envía.
  ["cNum", "cExp", "cCvv", "cNom"].forEach((id) => { $("#" + id).value = ""; });
  const b = $("#btnPagar"); b.disabled = true; b.textContent = "Procesando pago de prueba…";
  await new Promise((r) => setTimeout(r, 1400));
  const pedido = await crearPedido();
  cerrarHoja(); abrirSeguimiento(pedido.folio);
}
// RLR · Punto de integración del cobro real: aquí se pedirá la liga de pago a Cobro SuperLeads (motor Orkesta Pay)
// con el total y el folio; al volver con el pago confirmado se crea el pedido. Hoy el pago es de demostración.
async function crearPedido() {
  const sub = subtotal(), env = envioDe(sub), d = dirActual(), f = fact.quiere ? fact.lista.find((x) => x.id === fact.sel) : null;
  const folio = "C30-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
  const pedido = { folio, t: ahora(), items: lineas().map(({ p, q }) => [p.id, q, p.precio]), sub, env, tot: sub + env, dir: d, cuando: pago.cuando, notas: pago.notas, fac: f ? { rfc: f.rfc, razon: f.razon, reg: f.reg, uso: f.uso, cp: f.cp, correo: f.correo } : null, pago: "demo", cot: COT ? { envio: env, nivel: COT.nivel, t: COT.t, vence: COT.vence } : null };
  pedidos.unshift(pedido); guardar.pedidos();
  try { await fetch("/api/pedido", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...pedido, ref: refDelPedido(), pase: window.LoginCT?.pase?.() || "" }) }); } catch {}
  carrito = {}; guardar.carrito();
  if (sala) { salaPagueYo = true; try { await fetch("/api/sala/" + sala.codigo, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ pagado: folio, quien: sala.quien }) }); } catch {} salaSalir(true); salaPagueYo = false; }
  pintarTodosControles(); pintarCarrito(); pintarListas(); pintarBienvenida();
  return pedido;
}

// ───────────────────────── RLR · seguimiento (simulado: 30 minutos de punta a punta)
let relojSeguir = 0;
const ETAPAS = [["Recibimos tu pedido", 0], ["Surtiendo tus productos", 1], ["En camino a tu casa", 12], ["Entregado", 30]];
function abrirSeguimiento(folio) {
  const o = pedidos.find((x) => x.folio === folio); if (!o) return;
  abrirHoja("seguir", "Tu pedido " + o.folio, ""); pintarSeguimiento(o);
  clearInterval(relojSeguir); relojSeguir = setInterval(() => { if (hojaAbierta === "seguir") pintarSeguimiento(o); else clearInterval(relojSeguir); }, 1000);
}
function pintarSeguimiento(o) {
  const min = (ahora() - o.t) / 60000, total = TIENDA.minutos, faltan = Math.max(0, total - min);
  const mm = Math.floor(faltan), ss = Math.floor((faltan - mm) * 60);
  const et = ETAPAS.map(([n, m], i) => { const sig = ETAPAS[i + 1]?.[1] ?? Infinity, c = min >= m && (min < sig || i === ETAPAS.length - 1) ? (i === ETAPAS.length - 1 ? "ya" : "ahora") : min >= sig ? "ya" : ""; const hora = new Date(o.t + m * 60000).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }); return `<div class="etapa ${c}"><i>${c === "ya" ? "✓" : i + 1}</i><div><b>${n}</b><small>${c ? (c === "ya" ? "Listo · " : "Ahora · ") + hora : "Aprox. " + hora}</small></div><span></span></div>`; }).join("");
  $("#hojaCuerpo").innerHTML = (faltan > 0 ? `<div class="cuentaAtras">${mm}:${String(ss).padStart(2, "0")}</div><p>para que llegue a ${esc(o.dir?.alias || "tu casa")}</p>` : `<div class="cuentaAtras">¡Llegó! 🎉</div><p>Gracias por tu compra</p>`) +
    `<div class="demo"><b>Seguimiento de demostración.</b>Las etapas avanzan solas con el reloj, como lo harán con el equipo de reparto.</div><div class="seguir">${et}</div>` +
    `<div class="bloque"><h3>Resumen</h3><div style="font-size:14px;color:var(--su)">${esc(o.dir?.calle || "")}, ${esc(o.dir?.col || "")}, ${esc(o.dir?.ciudad || "")}<br>${o.cuando === "ya" ? "Lo antes posible" : esc(o.cuando)}${o.notas ? " · " + esc(o.notas) : ""}${o.fac ? "<br>Factura a " + esc(o.fac.rfc) + " · " + esc(o.fac.correo) : ""}</div>
<div class="totales"><div><span>${o.items.length} productos</span><span>${MXN(o.sub)}</span></div><div><span>Envío</span><span>${o.env ? MXN(o.env) : "Gratis"}</span></div><div class="gran"><span>Pagado (demostración)</span><span>${MXN(o.tot)}</span></div></div></div>`;
  $("#hojaPie").innerHTML = `<button class="btnB borde chico" data-a="repetir" data-folio="${esc(o.folio)}">Volver a pedir lo mismo</button><button class="btnB" data-a="cerrar">Seguir comprando</button>`;
}

// ───────────────────────── RLR · mi cuenta
let pestana = "pedidos";
function abrirCuenta(p) {
  if (p) pestana = p;
  abrirHoja("cuenta", "Mi cuenta", "", true); pintarCuenta();
}
function pintarCuenta() {
  const q = window.LoginCT?.quien?.();
  const tabs = [["pedidos", "Pedidos"], ["listas", "Mis listas"], ["invita", "Invita"], ["dirs", "Direcciones"], ["fact", "Facturación"], ["app", "Ajustes"]];
  let h = `<div class="pestanas">${tabs.map(([k, n]) => `<button data-a="tab" data-tab="${k}" class="${k === pestana ? "activo" : ""}">${n}</button>`).join("")}</div>`;
  if (!q) h += `<div class="invita">Estás sin cuenta: todo se guarda en este equipo. <button class="liga" data-a="entrar">Entra con Google</button> y te sigue a cualquier lado.</div>`;
  if (pestana === "pedidos") {
    h += pedidos.length ? pedidos.map((o) => `<div class="pedido"><div class="cabP"><b>${esc(o.folio)}</b><b>${MXN(o.tot)}</b></div><small>${new Date(o.t).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" })} · ${o.items.length} productos · ${esc(o.dir?.alias || "")}</small><div class="acciones" style="flex-direction:row;flex-wrap:wrap"><button class="btnB chico" data-a="repetir" data-folio="${esc(o.folio)}">Volver a pedir</button><button class="btnB borde chico" data-a="seguir" data-folio="${esc(o.folio)}">Ver seguimiento</button></div></div>`).join("") : `<p class="vacio">Aún no tienes pedidos. Cuando pidas, aquí podrás repetirlos con un toque.</p>`;
  } else if (pestana === "listas") {
    h += listas.length ? listas.map((l) => `<div class="pedido"><div class="cabP"><b>📝 ${esc(l.n)}</b><b>${MXN(totalDe(Object.entries(l.items)))}</b></div><small>${Object.keys(l.items).length} productos</small><div class="acciones" style="flex-direction:row"><button class="btnB chico" data-a="lista" data-lista="${esc(l.id)}">Abrir</button></div></div>`).join("") : `<p class="vacio">Arma tu carrito y toca «Guardar como lista», o dicta una lista y guárdala. Tus listas aparecen arriba en «Listas inteligentes».</p>`;
  } else if (pestana === "invita") {
    h += invitaHTML();
  } else if (pestana === "dirs") {
    h += dirs.lista.map((d) => `<div class="pedido"><div class="cabP"><b>${esc(d.alias)}${d.id === dirs.sel ? " · la de siempre" : ""}</b><span><button class="liga" data-a="dirEditar" data-id="${esc(d.id)}">Editar</button> · <button class="liga" data-a="dirBorrar" data-id="${esc(d.id)}">Borrar</button></span></div><small>${esc(d.calle)}${d.int ? " int. " + esc(d.int) : ""}, ${esc(d.col)}, ${esc(d.ciudad)} · CP ${esc(d.cp)} · recibe ${esc(d.recibe)} · ${esc(d.tel)}</small></div>`).join("") + `<button class="btnB borde chico" data-a="destino">＋ Agregar dirección</button>`;
  } else if (pestana === "fact") {
    h += fact.lista.map((f) => `<div class="pedido"><div class="cabP"><b>${esc(f.rfc)}</b><span><button class="liga" data-a="facEditar" data-id="${esc(f.id)}">Editar</button> · <button class="liga" data-a="facBorrar" data-id="${esc(f.id)}">Borrar</button></span></div><small>${esc(f.razon)} · Régimen ${esc(f.reg)} · ${esc(f.uso)} · CP ${esc(f.cp)} · ${esc(f.correo)}</small></div>`).join("") +
      `<div class="bloque" id="facCuenta" ${fact.lista.length ? "hidden" : ""}><h3>Datos de facturación</h3>${formFactura()}<button class="btnB chico" data-a="facGuardarCuenta">Guardar datos</button></div>${fact.lista.length ? `<button class="btnB borde chico" data-a="facNuevaCuenta">＋ Agregar otro RFC</button>` : ""}`;
  } else {
    h += `<div class="bloque"><h3>Tamaño del texto</h3><div class="acciones" style="flex-direction:row"><button class="btnB borde chico" data-a="aMenos">A− Más chico</button><button class="btnB borde chico" data-a="aMas">A+ Más grande</button></div></div>
<div class="bloque"><h3>Instalar como app</h3><p class="vacio">${esIOS() ? "En iPhone: toca Compartir y luego «Agregar a pantalla de inicio»." : "Queda en tu pantalla de inicio como cualquier app, sin tiendas."}</p>${instalarEvt ? `<button class="btnB chico" data-a="instalar">Instalar 100030</button>` : ""}</div>
<div class="bloque"><h3>Tus datos</h3><p class="vacio">Tus direcciones, listas, datos de factura y pedidos se guardan en este equipo${q ? " y en tu cuenta de CapitalTorreon" : ""}. Nunca guardamos datos de tarjeta.</p></div>`;
  }
  $("#hojaCuerpo").innerHTML = h; $("#hojaPie").innerHTML = "";
  if (pestana === "invita") pintarInvita();
}
const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent);

// ───────────────────────── RLR · carrito compartido: invitar a más personas a llenar el mismo carrito
let salaGente = [], salaPor = {}, salaV = 0, salaT = 0, salaPend = 0, salaPagueYo = false;
async function salaCrear() {
  const quien = window.LoginCT?.quien?.()?.name?.split(" ")[0] || "Yo";
  try {
    const r = await (await fetch("/api/sala", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ items: carrito, quien }) })).json();
    if (!r.codigo) throw 0;
    sala = { codigo: r.codigo, quien }; LS.set("c30_sala", sala); salaAplicar(r); salaSondeo(); pintarCarrito(); return true;
  } catch { avisar("No se pudo crear el carrito compartido; revisa tu conexión."); return false; }
}
async function invitar() {
  if (!sala && !(await salaCrear())) return;
  const liga = location.origin + "/c/" + sala.codigo, txt = `Te invito a mi carrito de 100030: agrega lo que haga falta y llega en ${TIENDA.minutos} min. ${liga}`;
  abrirHoja("invitar", "Invitar a este carrito", `<p>Quien abra esta liga agrega a <b>este mismo carrito</b>, en vivo. Tú pagas al final (o quien quiera).</p>
<div class="campo"><label for="ligaSala">Liga del carrito · código ${esc(sala.codigo)}</label><input id="ligaSala" readonly value="${esc(liga)}"></div>
<div class="acciones"><a class="btnB" href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Mandar por WhatsApp</a><button class="btnB borde" data-a="copiarLiga">Copiar liga</button>${navigator.share ? `<button class="btnB borde" data-a="compartirLiga">Compartir…</button>` : ""}</div>`);
}
function salaAplicar(r) {
  if (!r || typeof r.v !== "number" || r.v < salaV) return;
  salaV = r.v; salaGente = r.gente || []; salaPor = {};
  if (r.pagado && !salaPagueYo) { const x = r.pagado; salaSalir(true); carrito = {}; guardar.carrito(); pintarTodosControles(); pintarCarrito(); avisar(`${x.quien} ya pidió este carrito (folio ${x.folio}). Llega en ${TIENDA.minutos} min.`); return; }
  if (Date.now() - salaPend < 1500) return; // hay un cambio propio en camino: no lo pises
  const nuevo = {}; for (const [id, x] of Object.entries(r.items || {})) if (x.q > 0) { nuevo[id] = x.q; salaPor[id] = x.por; }
  const cambio = JSON.stringify(nuevo) !== JSON.stringify(carrito);
  carrito = nuevo; guardar.carrito(); if (cambio) { pintarTodosControles(); } pintarCarrito();
}
async function salaEnviar(id, q) {
  if (!sala) return; salaPend = Date.now();
  try { const r = await (await fetch("/api/sala/" + sala.codigo, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: +id, q, quien: sala.quien }) })).json(); salaPend = 0; salaAplicar(r); } catch {}
}
async function salaLeer() { if (!sala || document.hidden) return; try { const r = await (await fetch("/api/sala/" + sala.codigo, { cache: "no-store" })).json(); if (r.error === "no") { salaSalir(true); avisar("Ese carrito compartido ya cerró."); return; } salaAplicar(r); } catch {} }
function salaSondeo() { clearInterval(salaT); if (sala) { salaLeer(); salaT = setInterval(salaLeer, 3000); } }
function salaSalir(silencio) { clearInterval(salaT); sala = null; salaGente = []; salaPor = {}; salaV = 0; localStorage.removeItem("c30_sala"); pintarCarrito(); if (!silencio) avisar("Saliste del carrito compartido; lo que había se queda en tu carrito."); }
async function salaUnirse(codigo) {
  const nombre = (window.LoginCT?.quien?.()?.name || "").split(" ")[0];
  abrirHoja("unirse", "Te invitaron a un carrito", `<p>Lo que agregues aparece en el carrito de quien te invitó, en vivo. Llega en ${TIENDA.minutos} minutos.</p><div class="campo"><label for="tuNombre">¿Cómo te llamas?</label><input id="tuNombre" maxlength="24" value="${esc(nombre)}" placeholder="Para que sepan quién agregó qué"></div>`);
  $("#hojaPie").innerHTML = `<button class="btnB" data-a="unirme" data-codigo="${esc(codigo)}">Entrar al carrito</button>`;
}

// ───────────────────────── RLR · texto más grande o más chico (para leer sin entrecerrar los ojos)
const TAMS = [0.9, 1, 1.12, 1.27, 1.45];
function ponerTam(d) { let i = TAMS.indexOf(ajustes.tam || 1); if (i < 0) i = 1; i = Math.max(0, Math.min(TAMS.length - 1, i + d)); ajustes.tam = TAMS[i]; guardar.ajustes(); aplicarTam(); }
const aplicarTam = () => document.documentElement.style.setProperty("--tam", ajustes.tam || 1);

// ───────────────────────── RLR · compartir productos y referidos
// Cada persona tiene un código (viaja con su cuenta). Toda liga que comparte lo lleva: /p/123-platano-tabasco?r=K7QM3X.
// Quien llega por ahí queda ligado a ese código (primer toque, vigenciaDias de tienda.json) y su pedido cuenta para quien
// lo invitó. El servidor (src/referidos.js) guarda quién refirió a quién; panel de la casa en /referidos.
const ICO_COMPARTIR = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>`;
let miRef = LS.get("c30_ref", null);                 // { codigo, llave, conCuenta } · viaja con la cuenta
let vino = LS.get("c30_vino", null);                 // { codigo, t, p } · quién me trajo (primer toque)
const VID = LS.get("c30_vid", null) || (() => { const v = (uid() + uid()).replace(/[^a-z0-9]/g, "").slice(0, 12); LS.set("c30_vid", v); return v; })();
const CODIGO_RE = /^[A-HJ-NP-Z2-9]{6}$/;
const diasRef = () => TIENDA.referidos?.vigenciaDias || 30;
const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
const ligaProducto = (p, cod) => `${location.origin}/p/${p.id}-${slug(p.n)}${cod ? "?r=" + cod : ""}`;
const ligaTienda = (cod) => `${location.origin}/${cod ? "?r=" + cod : ""}`;
async function asegurarCodigo() {
  const pase = window.LoginCT?.pase?.() || "", nombre = window.LoginCT?.quien?.()?.name || "";
  if (miRef?.codigo && (miRef.conCuenta || !pase)) return miRef.codigo;
  try {
    const r = await (await fetch("/api/ref/codigo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo: miRef?.codigo, llave: miRef?.llave, nombre, pase }) })).json();
    if (CODIGO_RE.test(r.codigo || "")) { miRef = { codigo: r.codigo, llave: r.llave, conCuenta: !!pase }; LS.set("c30_ref", miRef); }
  } catch {}
  return miRef?.codigo || "";
}
function refDelPedido() {
  const r = { vid: VID };
  if (vino && vino.codigo !== miRef?.codigo && ahora() - vino.t < diasRef() * 864e5) r.codigo = vino.codigo;
  return r;
}
// Llegó por una liga: ?r=CODIGO lo liga a quien invitó; /p/ID abre la ficha del producto
function llegada() {
  const qs = new URLSearchParams(location.search), r = (qs.get("r") || "").toUpperCase();
  const mp = location.pathname.match(/^\/p\/(\d{1,4})/), pid = mp ? +mp[1] : 0;
  if (CODIGO_RE.test(r) && r !== miRef?.codigo) {
    if (!vino || ahora() - vino.t > diasRef() * 864e5) { vino = { codigo: r, t: ahora(), p: pid }; LS.set("c30_vino", vino); }
    fetch("/api/ref/visita", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo: r, vid: VID, producto: pid, pase: window.LoginCT?.pase?.() || "" }) })
      .then((x) => x.json()).then((j) => { if (j.quien && vino?.codigo === r) avisar(`${j.quien} te invitó a 100030 · llega en ${TIENDA.minutos} min`); }).catch(() => {});
  }
  if (qs.has("r")) { qs.delete("r"); history.replaceState(null, "", location.pathname + (qs.toString() ? "?" + qs : "") + location.hash); }
  if (pid && PORID.get(pid)) abrirFicha(pid);
}
function abrirFicha(id) {
  const p = PORID.get(+id); if (!p) return;
  abrirHoja("ficha", `${icDe(p)} ${PAS[p.pas]?.n || "Producto"}`, `<div class="fichaP">
<div class="fotoArt grande"><img src="/fotos/${p.id}.jpg" alt="${esc(p.n)}" width="1000" height="1000" decoding="async" onload="this.parentNode.classList.add('con')" onerror="this.remove()"><span><span class="emo">${icDe(p)}</span>Foto del artículo<span class="px">1000 × 1000</span></span></div>
<div class="fichaTxt"><h2>${esc(p.n)}</h2><div class="pres">${esc(esKg(p) ? "Por kilo · lo pesamos al surtir" : p.pr)}${p.marca ? " · " + esc(p.marca) : ""}</div>
<div class="precioG">${MXN(p.precio)}${esKg(p) ? "<small>/kg</small>" : ""}</div><span class="ctl" data-ctl="${p.id}">${controlHTML(p)}</span>
<p class="vacio">Llega a tu casa en ${TIENDA.minutos} minutos.${p.b & 1 ? " De lo que nunca debe faltar." : ""}</p></div></div>`);
  $("#hojaPie").innerHTML = `<button class="btnB borde" data-a="compartir" data-id="${p.id}">${ICO_COMPARTIR} Compartir</button><button class="btnB" data-a="cerrar">Seguir comprando</button>`;
  history.replaceState(null, "", `/p/${p.id}-${slug(p.n)}${location.hash}`); document.title = `${p.n} · 100030`;
}
function hojaCompartir(titulo, texto, url, explica) {
  abrirHoja("compartir", titulo, `<p>${explica}</p>
<div class="campo"><label for="ligaSala">Tu liga</label><input id="ligaSala" readonly value="${esc(url)}"></div>
<div class="acciones"><a class="btnB" href="https://wa.me/?text=${encodeURIComponent(texto + " " + url)}" target="_blank" rel="noopener">Mandar por WhatsApp</a><button class="btnB borde" data-a="copiarLiga">Copiar liga</button>${navigator.share ? `<button class="btnB borde" data-a="compartirLiga" data-t="${esc(titulo)}">Compartir…</button>` : ""}</div>`);
}
async function compartirProducto(id) {
  const p = PORID.get(+id); if (!p) return;
  const cod = await asegurarCodigo(), url = ligaProducto(p, cod);
  const texto = `${p.n}${esKg(p) ? "" : " " + p.pr}, ${MXN(p.precio)}${esKg(p) ? " el kilo" : ""} en 100030: llega a tu casa en ${TIENDA.minutos} minutos.`;
  if (navigator.share && matchMedia("(pointer:coarse)").matches) { try { await navigator.share({ title: p.n + " · 100030", text: texto, url }); return; } catch (e) { if (e?.name === "AbortError") return; } }
  hojaCompartir("Compartir " + p.n, texto, url, cod ? `La liga abre este producto y lleva tu código <b>${esc(cod)}</b>: así sabemos que tú invitaste a quien llegue por ahí.` : "La liga abre este producto directo.");
}
async function compartirTienda() {
  const cod = await asegurarCodigo(), url = ligaTienda(cod);
  hojaCompartir("Invitar a 100030", `Pido el súper en 100030: mil productos, en tu casa en ${TIENDA.minutos} minutos.`, url, `Tu liga lleva tu código <b>${esc(cod)}</b>. Quien llegue por ahí queda ligado a ti ${diasRef()} días y sus pedidos cuentan para ti.`);
}
function invitaHTML() {
  const cod = miRef?.codigo || "", pr = TIENDA.referidos?.premios;
  return `<div class="bloque"><h3>Tu código de invitación</h3><div class="codigoRef">${esc(cod || "······")}</div>
<p class="vacio">Comparte cualquier producto con el botón ${ICO_COMPARTIR} de su ficha, o tu liga de 100030. Todas llevan tu código: quien llegue por ahí queda ligado a ti ${diasRef()} días y sus pedidos cuentan para ti.</p>
<div class="acciones" style="flex-direction:row;flex-wrap:wrap"><button class="btnB chico" data-a="invitaTienda">Invitar a 100030</button></div></div>
${pr?.activo ? `<div class="bloque"><h3>Premios</h3><p class="vacio">Quien invitas: ${esc(pr.invitado)}.<br>Tú: ${esc(pr.quienInvita)}.</p></div>` : ""}
<div class="bloque" id="refNumeros"><h3>Lo que llevas</h3><p class="vacio">${cod ? "Cargando…" : "Tu código se crea la primera vez que compartes."}</p></div>`;
}
async function pintarInvita() {
  const antes = miRef?.codigo; const cod = await asegurarCodigo();
  if (hojaAbierta !== "cuenta" || pestana !== "invita") return;
  if (cod !== antes) { pintarCuenta(); return; }
  if (!cod) return;
  try {
    const r = await (await fetch("/api/ref/mio", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ codigo: cod, llave: miRef.llave }) })).json();
    if (r.error || !$("#refNumeros")) return;
    const g = (r.gente || []).slice(0, 30).map((x) => `<li><b>${esc(x.quien)}</b> · llegó el ${new Date(x.t).toLocaleDateString("es-MX", { day: "numeric", month: "short" })}${x.pedidos ? ` · <span class="ok">${x.pedidos} ${x.pedidos === 1 ? "pedido" : "pedidos"}</span>` : ""}</li>`).join("");
    $("#refNumeros").innerHTML = `<h3>Lo que llevas</h3><div class="refNums"><div><b>${r.personas}</b><small>personas llegaron por ti</small></div><div><b>${r.pedidos}</b><small>pedidos</small></div><div><b>${MXN(r.ventas)}</b><small>en compras</small></div></div>${g ? `<ul class="refGente">${g}</ul>` : `<p class="vacio">Aún nadie llega por tu liga. Comparte un producto que te guste.</p>`}`;
  } catch {}
}

// ───────────────────────── RLR · clics (uno solo para toda la página)
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-a]"); if (!b) return;
  const a = b.dataset.a, id = b.dataset.id, i = +b.dataset.i;
  if (b.tagName === "INPUT" && b.type !== "radio" && b.type !== "checkbox") return;
  switch (a) {
    case "mas": sumar(id, 1); break;
    case "menos": sumar(id, -1); break;
    case "nunca": verNuncaFalta(); break;
    case "pasillo": irPasillo(b.dataset.pas); break;
    case "aGrupo": $("#grupo-" + b.dataset.pas)?.scrollIntoView({ behavior: "smooth", block: "start" }); break;
    case "lista": abrirLista(b.dataset.lista); break;
    case "nuevaLista": if (lineas().length) guardarComoLista(lineas().map(({ p, q }) => [p.id, q])); else { $("#q").focus(); avisar("Dicta o escribe tu lista separada por comas y luego toca «Guardar como lista»."); } break;
    case "lOn": listaAbierta.items[i][2] = b.checked; pintarLista(); break;
    case "lMas": case "lMenos": { const it = listaAbierta.items[i], p = PORID.get(it[0]); it[1] = Math.max(pasoDe(p), it[1] + (a === "lMas" ? 1 : -1) * pasoDe(p)); pintarLista(); break; }
    case "lAgregar": { const it = listaAbierta.items.filter((x) => x[2]).map(([pid, q]) => [pid, q]); const n = listaAbierta.n; cerrarHoja(); agregarVarios(it, "«" + n + "»"); break; }
    case "lGuardar": { const l = listas.find((x) => x.id === listaAbierta.id); if (l) { l.items = Object.fromEntries(listaAbierta.items.filter((x) => x[2]).map(([pid, q]) => [pid, q])); guardar.listas(); pintarListas(); avisar("Lista guardada"); } break; }
    case "lBorrar": listas = listas.filter((x) => x.id !== listaAbierta.id); guardar.listas(); pintarListas(); cerrarHoja(); avisar("Lista borrada"); break;
    case "guardarLista": guardarComoLista(lineas().map(({ p, q }) => [p.id, q])); break;
    case "nomOk": { const n = ($("#nomL").value || "").trim() || "Mi lista"; const items = JSON.parse($("#hojaPie").dataset.items || "[]"); listas.unshift({ id: "l" + uid(), n, items: Object.fromEntries(items) }); guardar.listas(); pintarListas(); cerrarHoja(); avisar(`Lista «${n}» guardada`); break; }
    case "dOn": dictado.lineas[i].on = b.checked; pintarDictado(); break;
    case "dMas": case "dMenos": { const l = dictado.lineas[i], p = PORID.get(l.sel); l.q = Math.max(pasoDe(p), l.q + (a === "dMas" ? 1 : -1) * pasoDe(p)); pintarDictado(); break; }
    case "dAgregar": { const it = dictado.lineas.filter((l) => l.on && l.sel).map((l) => [l.sel, l.q]); agregarVarios(it, "tu lista"); $("#q").value = ""; dictado = null; mostrarInicio(); $("#qLimpiar").hidden = true; break; }
    case "dGuardar": guardarComoLista(dictado.lineas.filter((l) => l.on && l.sel).map((l) => [l.sel, l.q])); break;
    case "pagar": abrirPago(); break;
    case "vaciar": if (confirm("¿Vaciar el carrito?")) { for (const k of Object.keys(carrito)) { if (sala) salaEnviar(k, 0); } carrito = {}; guardar.carrito(); pintarTodosControles(); pintarCarrito(); } break;
    case "cerrar": cerrarHoja(); break;
    case "destino": abrirDirecciones(); break;
    case "dirSel": dirs.sel = b.value; guardar.dirs(); pintarDestino(); $$(".opcion").forEach((o) => o.classList.toggle("sel", o.contains(b))); break;
    case "dirMostrarNueva": $("#dirNueva").hidden = false; $("#hojaPie").innerHTML = `<button class="btnB" data-a="dirGuardar">Guardar dirección</button>`; revisarCiudad(); $("#fCalle")?.focus(); break;
    case "dirGuardar": { const d = leerDireccion(); if (!d) return; guardarDireccion(d); if (hojaAbierta === "cuenta") pintarCuenta(); else cerrarHoja(); avisar("Dirección guardada: " + d.alias); break; }
    case "dirListo": cerrarHoja(); break;
    case "dirEditar": { const d = dirs.lista.find((x) => x.id === id); abrirHoja("direcciones", "Editar dirección", formDireccion(d)); $("#hojaPie").innerHTML = `<button class="btnB" data-a="dirGuardar">Guardar cambios</button>`; revisarCiudad(); break; }
    case "dirBorrar": if (confirm("¿Borrar esta dirección?")) { dirs.lista = dirs.lista.filter((x) => x.id !== id); if (dirs.sel === id) dirs.sel = dirs.lista[0]?.id || null; guardar.dirs(); pintarDestino(); pintarCuenta(); } break;
    case "avisame": { const v = ($("#fAvisame")?.value || "").trim(); if (!v) return; try { await fetch("/api/avisame", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ciudad: $("#fCiudad").value, contacto: v }) }); } catch {} $("#fFuera").innerHTML = `<div class="demo"><b>¡Listo!</b>Te avisamos cuando abramos en ${esc($("#fCiudad").value)}.</div>`; break; }
    case "entrar": window.LoginCT ? LoginCT.entrar() : avisar("El inicio de sesión está cargando; intenta en un segundo."); break;
    case "invitado": pago.invitado = true; pintarPago(); break;
    case "dirMostrarNueva2": $("#pNueva").hidden = false; revisarCiudad(); $("#fCalle")?.focus(); break;
    case "pDir": dirs.sel = b.value; guardar.dirs(); pintarDestino(); $$('[name="pDir"]').forEach((r) => r.closest(".opcion").classList.toggle("sel", r.checked)); break;
    case "pCuando": pago.notas = ($("#pNotas")?.value || "").trim(); pago.cuando = b.value === "ya" && COT?.inmediata !== false ? "ya" : horarios()[0]; pintarPago(); pintarCarrito(); break;
    case "p1": pagoPaso1(); break;
    case "pFac": fact.quiere = b.value === "si"; guardar.fact(); pintarPago(); break;
    case "pFacSel": fact.sel = b.value; guardar.fact(); $$('[name="pFacSel"]').forEach((r) => r.closest(".opcion").classList.toggle("sel", r.checked)); break;
    case "facNueva": $("#facForm").hidden = false; $("#xRfc")?.focus(); break;
    case "p2": pagoPaso2(); break;
    case "pAtras": pago.paso = Math.max(1, pago.paso - 1); pintarPago(); break;
    case "tarjetaPrueba": $("#cNum").value = "4242 4242 4242 4242"; $("#cExp").value = "12/" + String((new Date().getFullYear() + 3) % 100).padStart(2, "0"); $("#cCvv").value = "123"; $("#cNom").value = (window.LoginCT?.quien?.()?.name || dirActual()?.recibe || "Cliente de prueba").toUpperCase(); tarjetaVis(); $("#cError").hidden = true; break;
    case "p3": pagoPaso3(); break;
    case "seguir": abrirSeguimiento(b.dataset.folio); break;
    case "repetir": { const o = pedidos.find((x) => x.folio === b.dataset.folio); if (o) { cerrarHoja(); agregarVarios(o.items.map(([pid, q]) => [pid, q]), "tu pedido " + o.folio); } break; }
    case "tab": pestana = b.dataset.tab; pintarCuenta(); break;
    case "facEditar": { const f = fact.lista.find((x) => x.id === id); $("#hojaCuerpo").innerHTML = `<div class="bloque"><h3>Editar datos de facturación</h3>${formFactura(f)}<button class="btnB chico" data-a="facGuardarCuenta">Guardar datos</button></div>`; break; }
    case "facBorrar": if (confirm("¿Borrar estos datos de facturación?")) { fact.lista = fact.lista.filter((x) => x.id !== id); if (fact.sel === id) fact.sel = fact.lista[0]?.id || null; guardar.fact(); pintarCuenta(); } break;
    case "facNuevaCuenta": $("#facCuenta").hidden = false; $("#xRfc")?.focus(); break;
    case "facGuardarCuenta": { const f = leerFactura(); if (!f) return; guardarFactura(f); pintarCuenta(); avisar("Datos de facturación guardados"); break; }
    case "aMenos": ponerTam(-1); break;
    case "aMas": ponerTam(1); break;
    case "instalar": instalarEvt?.prompt(); break;
    case "invitar": invitar(); break;
    case "ficha": abrirFicha(id); break;
    case "compartir": compartirProducto(id); break;
    case "invitaTienda": compartirTienda(); break;
    case "salirSala": salaSalir(); break;
    case "copiarLiga": try { await navigator.clipboard.writeText($("#ligaSala").value); avisar("Liga copiada"); } catch { $("#ligaSala").select(); } break;
    case "compartirLiga": try { await navigator.share({ title: b.dataset.t || "Mi carrito de 100030", url: $("#ligaSala").value }); } catch {} break;
    case "unirme": { const cod = b.dataset.codigo, quien = ($("#tuNombre").value || "").trim() || "Invitado"; try { const r = await (await fetch("/api/sala/" + cod, { cache: "no-store" })).json(); if (r.error) throw 0; const mio = { ...carrito }; sala = { codigo: cod, quien }; LS.set("c30_sala", sala); salaV = 0; salaAplicar(r); for (const [pid, q] of Object.entries(mio)) if (!r.items?.[pid]) { carrito[pid] = q; salaEnviar(pid, q); } guardar.carrito(); pintarTodosControles(); pintarCarrito(); salaSondeo(); history.replaceState(null, "", "/"); cerrarHoja(); avisar("Ya estás en el carrito compartido", "Ver", abrirCarrito); } catch { avisar("Ese carrito ya no existe o el código está mal."); } break; }
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.a === "dSel") { const l = dictado.lineas[+t.dataset.i], p = PORID.get(+t.value); l.sel = +t.value; if (!esKg(p)) l.q = Math.max(1, Math.round(l.q)); pintarDictado(); }
  if (t.id === "fCiudad") revisarCiudad();
});
document.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "cNum") { const d = soloDig(t.value).slice(0, 16); t.value = d.replace(/(.{4})/g, "$1 ").trim(); tarjetaVis(); }
  if (t.id === "cExp") { const d = soloDig(t.value).slice(0, 4); t.value = d.length > 2 ? d.slice(0, 2) + "/" + d.slice(2) : d; tarjetaVis(); }
  if (t.id === "cNom") tarjetaVis();
});
function tarjetaVis() { const n = soloDig($("#cNum")?.value).padEnd(16, "•"); $("#tvNum").textContent = n.replace(/(.{4})/g, "$1 ").trim(); $("#tvNom").textContent = ($("#cNom").value || "NOMBRE").toUpperCase(); $("#tvExp").textContent = $("#cExp").value || "MM/AA"; }

// ───────────────────────── RLR · arranque
let instalarEvt = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); instalarEvt = e; });
async function arrancar() {
  aplicarTam();
  const [cat, tienda] = await Promise.all([fetch("/catalogo.json?v=2").then((r) => r.json()), fetch("/tienda.json?v=3").then((r) => r.json()).catch(() => TIENDA)]);
  TIENDA = { ...TIENDA, ...tienda }; $("#minLema").textContent = TIENDA.minutos;
  cargarCatalogo(cat);
  pintarChips(); pintarSecciones(); pintarListas(); pintarDestino(); pintarBienvenida(); pintarCarrito();
  $$(".seccion").forEach((s) => espia.observe(s));
  const alto = () => document.documentElement.style.setProperty("--alto-cab", $("#cab").offsetHeight + "px"); alto(); addEventListener("resize", alto);
  let tq = 0; $("#q").addEventListener("input", () => { clearTimeout(tq); tq = setTimeout(alBuscar, 90); });
  $("#q").addEventListener("keydown", (e) => { if (e.key === "Enter") { const t = $("#q").value.trim(); if (partirLista(t).length >= 2) prepararDictado(t, false); $("#q").blur(); } });
  $("#qLimpiar").onclick = () => { $("#q").value = ""; alBuscar(); $("#q").focus(); };
  if (matchMedia("(max-width:600px)").matches) $("#q").placeholder = "Busca o dicta tu lista";
  $("#mic").onclick = dictar; $("#foto").onclick = () => $("#fotoLista").click(); $("#fotoLista").onchange = leerFoto; $("#btnDestino").onclick = () => abrirDirecciones(); $("#btnCuenta").onclick = () => abrirCuenta();
  $("#aMenos").onclick = () => ponerTam(-1); $("#aMas").onclick = () => ponerTam(1);
  $("#barraCarrito").onclick = abrirCarrito; $("#hojaCerrar").onclick = cerrarHoja; $("#velo").onclick = cerrarHoja;
  addEventListener("keydown", (e) => { if (e.key === "Escape" && hojaAbierta) cerrarHoja(); if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); $("#q").focus(); } });
  // Lo que viene de la cuenta (otro equipo) se aplica en vivo, sin recargar
  const enganchar = () => {
    if (!window.LoginCT) return false;
    LoginCT.alPrefs?.(() => { recargarEstado(); aplicarTam(); pintarTodosControles(); pintarCarrito(); pintarListas(); pintarDestino(); pintarBienvenida(); });
    LoginCT.al?.(() => { pintarBienvenida(); if (hojaAbierta === "pago") pintarPago(); });
    return true;
  };
  if (!enganchar()) { let n = 0; const t = setInterval(() => { if (enganchar() || ++n > 40) clearInterval(t); }, 250); }
  llegada();
  // Liga de carrito compartido: /c/CODIGO
  const m = location.pathname.match(/^\/c\/([A-Z0-9]{4,8})$/i);
  if (m) salaUnirse(m[1].toUpperCase()); else if (sala) salaSondeo();
  if (new URLSearchParams(location.search).get("pagar") === "1" && lineas().length) abrirPago();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  setInterval(() => { if (!document.hidden) pedirCuota(true); }, 120000); // la cuota se mueve con la hora y la demanda
}
// ───────────────────────── RLR · Lista por foto: la lista escrita a mano contra los 1,000 productos
// Lo que tenemos se marca para el carrito; lo que no, se dice claro: «No lo tenemos».
async function achicarFoto(f) {
  try {
    const bm = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bm.width, bm.height));
    const c = document.createElement("canvas"); c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k);
    c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
    return await new Promise((ok) => c.toBlob((b) => ok(b || f), "image/jpeg", 0.85));
  } catch { return f; }
}
async function leerFoto(e) {
  const f = e.target.files && e.target.files[0]; e.target.value = ""; if (!f) return;
  const boton = $("#foto"), b = $("#dictadoBloque");
  $("#vistaInicio").hidden = true; $("#vistaBusca").hidden = false; $("#buscaTit").textContent = ""; $("#buscaRes").innerHTML = ""; marcarChip(null);
  boton.setAttribute("aria-busy", "true"); dictado = null;
  b.hidden = false; b.innerHTML = `<h3>Leyendo tu lista…</h3><p class="oido">La comparamos con nuestros 1,000 productos. Tarda unos segundos.</p>`;
  window.scrollTo({ top: 0, behavior: "smooth" });
  try {
    const fd = new FormData(); fd.append("foto", await achicarFoto(f), "lista.jpg");
    const r = await fetch("/api/lista-foto", { method: "POST", body: fd }), d = await r.json().catch(() => ({}));
    if (!r.ok || !d.ok) throw new Error(d.error || "No pudimos leer la foto. Intenta otra vez.");
    if (!d.renglones.length) throw new Error("No encontramos una lista en la foto. Prueba con más luz y la hoja completa.");
    const lineas = d.renglones.map((x) => {
      const p = x.id && PORID.get(x.id), cands = p ? [p, ...x.opciones.map((o) => PORID.get(o)).filter(Boolean)] : [];
      return { dijo: x.escrito, cands, sel: p ? p.id : null, q: x.cantidad, on: !!p };
    });
    const si = lineas.filter((l) => l.sel).length, no = lineas.length - si;
    dictado = { oido: `${lineas.length} ${lineas.length === 1 ? "renglón" : "renglones"} · ${si} ${si === 1 ? "lo" : "los"} tenemos${no ? ` · ${no} no ${no === 1 ? "lo" : "los"} tenemos` : ""}`, lineas, porVoz: false, foto: true };
    pintarDictado();
  } catch (err) {
    b.innerHTML = `<h3>No pudimos leer tu foto</h3><p class="oido">${esc(err.message)}</p>`;
  } finally { boton.removeAttribute("aria-busy"); }
}

arrancar();
// RLR · Ricardo López Reyero · fin
