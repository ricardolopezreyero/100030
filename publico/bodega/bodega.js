// RLR · 100030 · La bodega en 3D (v3) · Ricardo López Reyero · CapitalTorreon
// Medidas en metros. x = largo del local (0 = atrás, 21.6 = frente), z = ancho (0 = muro del carril, 12.4 = fondo).
// Afuera, del lado z < 0: el carril de paso (z −4.6 a −1.2), la banqueta del despachador y la espera de repartidores.
import * as T from "/bodega/tres.js?v=1";

const cont = document.getElementById("escena");
const OG = document.documentElement.classList.contains("og");
const QUIETO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const MOVIL = matchMedia("(max-width: 640px), (pointer: coarse)").matches;

let renderer;
try {
  renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
} catch (e) {
  document.getElementById("aviso3d").style.display = "flex";
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOVIL ? 1.75 : 2));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !MOVIL;
renderer.shadowMap.type = T.PCFSoftShadowMap;
cont.prepend(renderer.domElement);

const etiquetas = new T.CSS2DRenderer();
Object.assign(etiquetas.domElement.style, { position: "absolute", inset: "0", pointerEvents: "none" });
cont.insertBefore(etiquetas.domElement, cont.querySelector(".titulo3d"));

const escena = new T.Scene();
escena.background = new T.Color(0xeef1f4);
escena.fog = new T.Fog(0xeef1f4, 70, 150);
const camara = new T.PerspectiveCamera(38, 1, 0.1, 400);
const control = new T.OrbitControls(camara, renderer.domElement);
control.enableDamping = true;
control.dampingFactor = 0.08;
control.maxPolarAngle = 1.48;
control.minDistance = 5;
control.maxDistance = 95;
control.autoRotateSpeed = 0.35;

// Luz
escena.add(new T.HemisphereLight(0xffffff, 0xd9cfbf, 1.55));
const sol = new T.DirectionalLight(0xfff6e8, 2.3);
sol.position.set(34, 42, -26);
sol.target.position.set(10, 0, 0);
sol.castShadow = true;
sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 140 });
sol.shadow.bias = -0.0004;
escena.add(sol, sol.target);

// Utilidades
const MATS = new Map();
function mat(color, extra = {}) {
  const k = color + JSON.stringify(extra);
  if (!MATS.has(k)) MATS.set(k, new T.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...extra }));
  return MATS.get(k);
}
function caja(x0, z0, w, d, h, m, y0 = 0, padre = escena) {
  const o = new T.Mesh(new T.BoxGeometry(w, h, d), typeof m === "number" ? mat(m) : m);
  o.position.set(x0 + w / 2, y0 + h / 2, z0 + d / 2);
  o.castShadow = o.receiveShadow = true;
  padre.add(o);
  return o;
}
function piso(x0, z0, w, d, m, y = 0.015) {
  const o = new T.Mesh(new T.PlaneGeometry(w, d), typeof m === "number" ? mat(m) : m);
  o.rotation.x = -Math.PI / 2;
  o.position.set(x0 + w / 2, y, z0 + d / 2);
  o.receiveShadow = true;
  escena.add(o);
  return o;
}
function cilindro(x, z, r, h, m, y0 = 0, seg = 20) {
  const o = new T.Mesh(new T.CylinderGeometry(r, r, h, seg), typeof m === "number" ? mat(m) : m);
  o.position.set(x, y0 + h / 2, z);
  o.castShadow = o.receiveShadow = true;
  escena.add(o);
  return o;
}
const NOMBRES = [];
function etiqueta(texto, sub, x, y, z, clase = "") {
  const d = document.createElement("div");
  d.className = "etq " + clase;
  d.textContent = texto;
  if (sub) { const s = document.createElement("small"); s.textContent = sub; d.appendChild(s); }
  const o = new T.CSS2DObject(d);
  o.position.set(x, y, z);
  escena.add(o);
  NOMBRES.push(o);
  return o;
}
function lienzo(w, h, pintar) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  pintar(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
let semilla = 181218;
const azar = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647);

// ───────── Terreno y calles
piso(-60, -60, 150, 130, 0xe6e1d6, 0);
piso(-9, -11, 37, 24, 0xd9d5cc, 0.004);
piso(-16, -40, 7, 90, 0x3e434a, 0.006);
piso(28, -40, 7, 90, 0x3e434a, 0.006);
for (let z = -38; z < 48; z += 4) { piso(-12.65, z, 0.3, 2, 0xf2f2f2, 0.01); piso(31.35, z, 0.3, 2, 0xf2f2f2, 0.01); }

// ───────── Edificio
caja(0, 0, 21.6, 12.4, 0.12, 0xf3f3f0, -0.12);
const ZONAS = [
  [0, 0, 3.6, 8.7, 0xd8dde3],      // recibo
  [0, 8.7, 3.6, 3.7, 0xcfe7c6],    // frutas y verduras
  [3.6, 0, 10, 7.1, 0xf4ecdc],     // seco
  [3.6, 7.1, 14, 1.6, 0xe9f1f8],   // pasillo frío
  [13.6, 0, 1.2, 7.1, 0xf0ebe2],   // cruce
  [3.6, 8.7, 11.6, 3.7, 0xd3e5f5], // cámara
  [15.2, 8.7, 2.4, 3.7, 0xbcd5ee], // congelado
  [13.6, 0, 8, 2.6, 0xffe4c2],     // cierre
  [14.8, 2.6, 2.8, 4.5, 0xe9dccb], // bultos
];
for (const [x, z, w, d, c] of ZONAS) piso(x, z, w, d, c, 0.012);

// Muros bajos (corte) y muros altos opcionales
const MURO = mat(0xfafaf8);
const muros = [[-0.2, 0, 0.2, 3], [-0.2, 6, 0.2, 6.6], [0, 12.4, 21.6, 0.2], [-0.2, -0.2, 13.8, 0.2]];
for (const [x, z, w, d] of muros) caja(x, z, w, d, 1.1, MURO);
const altos = new T.Group();
const VIDRIO_MURO = new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, roughness: 0.2, depthWrite: false });
for (const [x, z, w, d] of muros) caja(x, z, w, d, 3.9, VIDRIO_MURO, 1.1, altos);
caja(13.6, -0.2, 8, 0.2, 2.9, VIDRIO_MURO, 2.1, altos);
altos.visible = false;
escena.add(altos);
const marco = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(21.6, 5, 12.4)), new T.LineBasicMaterial({ color: 0x7d8696, transparent: true, opacity: 0.45 }));
marco.position.set(10.8, 2.5, 6.2);
escena.add(marco);

// Góndolas con anaqueles dibujados
const PALETA = ["#e4572e", "#f3a712", "#29335c", "#669bbc", "#a8c686", "#ffffff", "#c1121f", "#fdf0d5", "#2a9d8f", "#e9c46a", "#264653", "#f4a261"];
function texAnaquel(dorada) {
  return lienzo(256, 256, (g, w, h) => {
    g.fillStyle = "#c9ced6"; g.fillRect(0, 0, w, h);
    const rep = [18, 74, 130, 186];
    for (const y of rep) {
      let x = 6;
      while (x < w - 10) {
        const bw = 14 + azar() * 22, bh = 30 + azar() * 20;
        g.fillStyle = PALETA[Math.floor(azar() * PALETA.length)];
        g.fillRect(x, y + 50 - bh, bw - 3, bh);
        x += bw;
      }
      g.fillStyle = "#8a919c"; g.fillRect(0, y + 50, w, 6);
    }
    if (dorada) { g.fillStyle = "#f7931a"; g.fillRect(0, 0, w, 14); }
  });
}
const T_ANAQ = [texAnaquel(false), texAnaquel(false), texAnaquel(false)];
const T_DORADA = [texAnaquel(true), texAnaquel(true)];
const METAL = mat(0xb9bfc8, { roughness: 0.55, metalness: 0.3 });
const DORADO_TOPE = mat(0xf7931a, { roughness: 0.6 });
const FILAS = [[0, 0.5], [1.7, 1], [3.9, 1], [6.1, 1]];
FILAS.forEach(([z0, d], f) => {
  for (let i = 0; i < 10; i++) {
    const dorada = f > 0 && i >= 7;
    const tx = dorada ? T_DORADA[i % 2] : T_ANAQ[(i + f) % 3];
    const cara = new T.MeshStandardMaterial({ map: tx, roughness: 0.8 });
    const m = [METAL, METAL, dorada ? DORADO_TOPE : METAL, METAL, cara, cara];
    caja(3.6 + i + 0.02, z0, 0.96, d, 2.2, m);
  }
});

// Recibo: andén, báscula, estación de etiquetas y tarimas
caja(0.2, 3.2, 1.2, 2.6, 0.04, 0x9aa3ad);
caja(1.0, 6.7, 1.6, 0.8, 0.9, 0xffffff);
caja(1.3, 6.85, 0.45, 0.4, 0.28, 0x2b2f36, 0.9);
caja(1.95, 6.85, 0.5, 0.45, 0.02, 0xffffff, 0.9);
function tarima(x, z, alto) {
  caja(x, z, 1.2, 1.0, 0.14, 0xb08a5a);
  for (let i = 0; i < alto; i++) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) caja(x + 0.05 + a * 0.57, z + 0.05 + b * 0.47, 0.53, 0.43, 0.38, 0xc8a26b, 0.14 + i * 0.4);
}
tarima(1.9, 0.6, 3); tarima(1.9, 1.9, 2);
// Frutas y verduras: cajas inclinadas en tres paredes
const FRUTA = [0xf2c14e, 0xd7263d, 0x4caf50, 0xff8c42, 0x8bc34a, 0x6d4c41, 0xe53935, 0x2e7d32];
caja(0, 8.7, 3.6, 0.1, 2.4, mat(0xffffff, { transparent: true, opacity: 0.35, depthWrite: false }));
for (let i = 0; i < 6; i++) {
  caja(0.15, 9.0 + i * 0.55, 0.7, 0.5, 0.9, 0x9c7a54);
  caja(0.2, 9.05 + i * 0.55, 0.6, 0.4, 0.12, FRUTA[i % 8], 0.9);
  if (i < 5) { caja(0.6 + i * 0.6, 11.7, 0.55, 0.6, 0.9, 0x9c7a54); caja(0.65 + i * 0.6, 11.75, 0.45, 0.5, 0.12, FRUTA[(i + 3) % 8], 0.9); }
}
// Cámara refrigerada y congelado con puertas de cristal
caja(3.6, 8.9, 11.6, 3.5, 2.6, 0xdde9f5);
caja(15.2, 8.9, 2.4, 3.5, 2.6, 0xc5daf0);
caja(3.6, 8.9, 14, 3.5, 0.08, 0xffffff, 2.6);
const CRISTAL = new T.MeshStandardMaterial({ color: 0x8fc0e8, roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.6, emissive: 0x2a6fa8, emissiveIntensity: 0.15 });
for (let i = 0; i < 15; i++) caja(3.85 + i * 0.75, 8.78, 0.68, 0.12, 2.1, CRISTAL, 0.15);
for (let i = 0; i < 3; i++) caja(15.38 + i * 0.75, 8.78, 0.68, 0.12, 2.1, CRISTAL, 0.15);
// Bultos: garrafones y paquetes
for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) cilindro(15.2 + a * 0.38, 3.0 + b * 0.38, 0.16, 0.48, mat(0x6db3e6, { roughness: 0.2, transparent: true, opacity: 0.85 }));
for (let a = 0; a < 2; a++) for (let b = 0; b < 3; b++) caja(16.4 + a * 0.55, 2.9 + b * 0.5, 0.5, 0.45, 0.32 + (b % 2) * 0.3, [0xe4572e, 0xf3a712, 0x264653][b]);
tarima(15.2, 5.2, 2); tarima(16.4, 5.4, 1);
// Cierre: mesa, impresora de etiquetas y arcón de hielo
caja(14.2, 1.5, 7.0, 0.75, 0.92, 0xffffff);
caja(18.2, 1.65, 0.4, 0.35, 0.22, 0x2b2f36, 0.92);
caja(20.6, 1.6, 0.5, 0.5, 0.06, 0xf7931a, 0.92);
caja(13.75, 2.75, 1.0, 0.7, 0.9, 0xe8f3fb);
// ───────── Casa del equipo: 3 baños con regadera, vestidores, comedor, 2 cuartos de siesta y oficina
// Baños y vestidores dentro (x 17.6–21.7); pasillo del equipo (x 21.8–23.2); anexo hacia la calle (x 23.2–27.8).
// Puertas de 0.91 × 2.44 m (36 × 96 in, medida comercial); la del baño accesible de 1.07 m.
caja(21.6, -0.2, 6.4, 12.8, 0.12, 0xf3f3f0, -0.12);
for (const [x, z, w, d, c] of [
  [17.6, 2.6, 4.1, 5.4, 0xdde8ee],  // baños
  [17.6, 8.0, 4.1, 4.4, 0xece4d4],  // vestidores
  [21.8, -0.1, 1.4, 12.5, 0xefe3cf], // pasillo del equipo
  [23.2, -0.1, 4.6, 3.3, 0xe4e8ef], // oficina
  [23.2, 3.2, 4.6, 5.0, 0xead6b8],  // comedor
  [23.2, 8.2, 4.6, 4.2, 0xe2d8ec],  // siesta
]) piso(x, z, w, d, c, 0.013);
const MARCO_P = mat(0x4a505a, { roughness: 0.5 });
const ALTO_P = 2.44, ANCHO_P = 0.91;
function marcoPuerta(x, z, eje, a) {
  const t = 0.06;
  if (eje === "z") { caja(x - 0.06, z, 0.12, t, ALTO_P, MARCO_P); caja(x - 0.06, z + a - t, 0.12, t, ALTO_P, MARCO_P); caja(x - 0.06, z, 0.12, a, t, MARCO_P, ALTO_P); }
  else { caja(x, z - 0.06, t, 0.12, ALTO_P, MARCO_P); caja(x + a - t, z - 0.06, t, 0.12, ALTO_P, MARCO_P); caja(x, z - 0.06, a, 0.12, t, MARCO_P, ALTO_P); }
}
// muro a lo largo de un eje con huecos de puerta: p = inicio o [inicio, ancho]
function muro(eje, fijo, a0, a1, puertas = [], grueso = 0.1) {
  let a = a0;
  const tramo = (i, f) => { if (f - i < 0.01) return; eje === "z" ? caja(fijo - grueso / 2, i, grueso, f - i, 1.1, MURO) : caja(i, fijo - grueso / 2, f - i, grueso, 1.1, MURO); };
  for (const q of puertas.map((q) => (Array.isArray(q) ? q : [q, ANCHO_P])).sort((m, n) => m[0] - n[0])) { tramo(a, q[0]); marcoPuerta(fijo, q[0], eje, q[1]); a = q[0] + q[1]; }
  tramo(a, a1);
}
const VENTANA = new T.MeshStandardMaterial({ color: 0xa9d3f0, roughness: 0.1, transparent: true, opacity: 0.42, depthWrite: false });
function ventana(eje, fijo, a0, a1, oscura = false) {
  const m = oscura ? mat(0x3a3550) : VENTANA;
  eje === "z" ? caja(fijo - 0.03, a0, 0.06, a1 - a0, 1.2, m, 1.1) : caja(a0, fijo - 0.03, a1 - a0, 0.06, 1.2, m, 1.1);
}
// muros
muro("z", 17.6, 2.6, 12.4);                                       // contra el piso de la bodega
muro("x", 2.6, 17.6, 21.7);                                       // contra el cierre
muro("z", 21.7, 0, 12.4, [0.55, [2.95, 1.07], 5.0, 6.7, 8.5, 10.7]); // puertas al pasillo y al piso
for (const z of [4.6, 6.3, 8.0, 10.2]) muro("x", z, 17.6, 21.7);
muro("z", 23.2, 0, 12.4, [1.5, [4.3, 1.4], 8.6, 10.7]);
for (const z of [3.2, 8.2, 10.3]) muro("x", z, 23.2, 27.8);
muro("x", -0.1, 21.6, 28.0, [22.05], 0.2);                        // entrada del equipo
muro("x", 12.5, 21.6, 28.0, [], 0.2);
muro("z", 27.9, -0.1, 12.5, [], 0.2);
ventana("x", -0.1, 23.5, 27.6); ventana("z", 27.9, 0.3, 2.9);     // oficina: ve las bahías y la calle
ventana("z", 27.9, 3.6, 7.8);                                     // ventanal del comedor
ventana("z", 27.9, 8.7, 9.8, true); ventana("z", 27.9, 10.8, 11.9, true); // siesta con blackout
const altosEq = [[21.6, -0.2, 6.4, 0.2], [21.6, 12.4, 6.4, 0.2], [27.8, -0.2, 0.2, 12.8]];
for (const [x, z, w, d] of altosEq) caja(x, z, w, d, 2.1, VIDRIO_MURO, 1.1, altos);
caja(21.6, 0, 0.2, 12.6, 3.9, VIDRIO_MURO, 1.1, altos);
const marcoEq = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(6.4, 3.2, 12.8)), new T.LineBasicMaterial({ color: 0x7d8696, transparent: true, opacity: 0.4 }));
marcoEq.position.set(24.8, 1.6, 6.2);
escena.add(marcoEq);
// banqueta del equipo, separada del carril con bolardos
caja(23.2, -1.2, 4.8, 0.95, 0.15, 0xd7d6d0);
for (const bx of [23.6, 24.8, 26.0, 27.2]) cilindro(bx, -1.15, 0.09, 0.9, 0xf3c623);

const BLANCO = mat(0xffffff, { roughness: 0.35 }), ACERO = mat(0xc3c8cf, { roughness: 0.3, metalness: 0.6 });
const MADERA = mat(0xc49a6c), OSCURO = mat(0x2b2f36), ESPEJO = mat(0xd9ecf7, { roughness: 0.05, metalness: 0.8 });
const LOSETA_R = mat(0xbfd3dd);
function ganchos(x, z, eje, n = 2) { for (let i = 0; i < n; i++) eje === "z" ? caja(x, z + i * 0.18, 0.06, 0.04, 0.05, OSCURO, 1.62) : caja(x + i * 0.18, z, 0.04, 0.06, 0.05, OSCURO, 1.62); }
// baño: de la puerta (x 21.7) hacia dentro: lavabo con repisa y espejo, excusado, regadera al fondo
function bano(z0, z1, accesible) {
  const zc = (z0 + z1) / 2;
  piso(17.65, z0 + 0.05, 1.2, z1 - z0 - 0.1, LOSETA_R, 0.02);                     // regadera
  caja(17.65, z0 + 0.05, 1.22, 0.04, 2.0, mat(0xcfe8f5, { transparent: true, opacity: 0.35, depthWrite: false }), 0, escena).position.z = z1 - 0.07;
  cilindro(17.75, zc, 0.07, 0.03, ACERO, 2.0);
  caja(17.66, zc - 0.25, 0.32, 0.5, 0.05, MADERA, 0.45);                            // banca plegable
  caja(19.0, z0 + 0.12, 0.2, 0.42, 0.8, BLANCO); caja(19.2, z0 + 0.14, 0.62, 0.38, 0.42, BLANCO); // excusado
  caja(20.4, z1 - 0.5, 0.6, 0.44, 0.12, BLANCO, 0.78);                              // lavabo
  caja(20.4, z1 - 0.1, 0.6, 0.04, 0.85, ESPEJO, 1.05);                              // espejo
  caja(20.4, z1 - 0.62, 0.6, 0.12, 0.03, MADERA, 1.02);                             // repisa para celular y llaves
  cilindro(21.3, z1 - 0.3, 0.06, 0.25, OSCURO, 1.15);                               // jabón y toallas sin tocar
  ganchos(21.6, z0 + 0.15, "z", 2);
  if (accesible) {
    caja(18.9, z0 + 0.05, 0.9, 0.04, 0.04, ACERO, 0.75); caja(18.95, z0 + 0.62, 0.04, 0.04, 0.04, ACERO, 0.75);
    caja(18.85, z0 + 0.1, 0.04, 0.6, 0.04, ACERO, 0.95);
    const giro = new T.Mesh(new T.RingGeometry(0.7, 0.75, 40), mat(0x5aa9e6));
    giro.rotation.x = -Math.PI / 2; giro.position.set(20.0, 0.025, zc); escena.add(giro);
    caja(19.5, z0 + 0.05, 0.1, 0.04, 0.1, mat(0xe63946, { emissive: 0xe63946, emissiveIntensity: 0.4 }), 0.6); // botón de llamada
  }
}
bano(2.6, 4.6, true); bano(4.6, 6.3); bano(6.3, 8.0);
// vestidores: un locker de cuerpo completo por persona, banca, ganchos dobles, zapatera y espejo de cuerpo completo
function vestidor(z0, z1, color) {
  for (let i = 0; i < 11; i++) {
    caja(17.72 + i * 0.33, z0 + 0.06, 0.31, 0.45, 1.8, color);
    caja(17.72 + i * 0.33 + 0.24, z0 + 0.5, 0.04, 0.02, 0.04, mat(0x5fd38d, { emissive: 0x1f8a4c, emissiveIntensity: 0.5 }), 1.2); // contacto para cargar el celular
  }
  caja(18.2, (z0 + z1) / 2 - 0.05, 2.6, 0.38, 0.45, MADERA);
  caja(18.0, z1 - 0.12, 3.0, 0.05, 0.03, OSCURO, 1.6);
  for (let i = 0; i < 10; i++) caja(18.1 + i * 0.3, z1 - 0.2, 0.04, 0.1, 0.06, OSCURO, 1.55);
  caja(18.0, z1 - 0.4, 3.0, 0.32, 0.32, mat(0xd8cbb5));
  caja(17.66, z0 + 0.7, 0.03, 0.6, 1.7, ESPEJO, 0.25);
}
vestidor(8.0, 10.2, mat(0x7fb7be)); vestidor(10.2, 12.4, mat(0x9aa7c7));
// pasillo: checador, ganchos para impermeables, botiquín y bebedero al fondo
caja(23.08, 0.15, 0.08, 0.28, 0.36, OSCURO, 1.15);
ganchos(23.12, 0.6, "z", 4);
caja(21.8, 4.2, 0.12, 0.4, 0.4, mat(0xffffff), 1.3); caja(21.92, 4.37, 0.01, 0.06, 0.06, mat(0xe63946), 1.47);
cilindro(22.5, 12.15, 0.18, 1.0, 0x669bbc);
// oficina: dos escritorios de altura ajustable frente a la ventana y mesa redonda
for (const ex of [23.6, 25.5]) { caja(ex, 0.1, 1.4, 0.7, 0.05, MADERA, 0.74); caja(ex + 0.1, 0.15, 0.06, 0.6, 0.74, ACERO); caja(ex + 1.24, 0.15, 0.06, 0.6, 0.74, ACERO); caja(ex + 0.45, 0.2, 0.5, 0.04, 0.32, OSCURO, 0.82); cilindro(ex + 0.7, 1.1, 0.24, 0.48, 0x3d4451); }
cilindro(26.6, 2.25, 0.5, 0.74, BLANCO);
for (const [cx, cz] of [[25.8, 2.4], [27.2, 2.75], [26.8, 1.55]]) cilindro(cx, cz, 0.22, 0.46, 0x3d4451);
caja(23.4, 3.1, 1.6, 0.04, 0.9, BLANCO, 1.15);
// comedor: cocineta con tarja, 2 microondas, cafetera y refrigerador; mesa para 8, sillón y planta
caja(24.0, 3.27, 2.9, 0.6, 0.9, mat(0xf2efe9));
caja(24.5, 3.35, 0.5, 0.4, 0.03, mat(0x8d949e), 0.9);
caja(25.2, 3.3, 0.5, 0.38, 0.3, OSCURO, 0.9); caja(25.8, 3.3, 0.5, 0.38, 0.3, OSCURO, 0.9);
caja(26.5, 3.35, 0.25, 0.25, 0.35, mat(0xc1121f), 0.9);
caja(27.0, 3.27, 0.75, 0.7, 1.85, mat(0xdfe3e8));
caja(24.3, 5.3, 2.6, 0.95, 0.06, MADERA, 0.72);
for (let i = 0; i < 4; i++) { cilindro(24.65 + i * 0.63, 5.0, 0.2, 0.46, 0xe9c46a); cilindro(24.65 + i * 0.63, 6.55, 0.2, 0.46, 0xe9c46a); }
caja(24.2, 7.4, 2.2, 0.7, 0.42, mat(0x6d8fb0)); caja(24.2, 7.95, 2.2, 0.2, 0.8, mat(0x5f7f9f));
cilindro(27.4, 7.6, 0.22, 0.5, 0xb5651d); { const p = new T.Mesh(new T.SphereGeometry(0.42, 14, 10), mat(0x4caf50)); p.position.set(27.4, 0.95, 7.6); escena.add(p); }
ganchos(23.3, 3.5, "z", 3);
// siesta: cama, buró con luz cálida, blackout y letrero de ocupado; el segundo cuarto también es sala de lactancia
const LUZ_CALIDA = mat(0xffc98a, { emissive: 0xffb25c, emissiveIntensity: 0.9 });
function siesta(z0, ocupado, lactancia) {
  caja(25.6, z0 + 0.3, 2.0, 0.95, 0.45, mat(0xf4f6fb)); caja(27.15, z0 + 0.38, 0.4, 0.8, 0.12, mat(0xffffff), 0.45);
  caja(25.6, z0 + 0.3, 1.3, 0.97, 0.06, mat(0x8e7dbe), 0.45);
  caja(27.2, z0 + 1.35, 0.45, 0.4, 0.5, MADERA);
  const l = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), LUZ_CALIDA); l.position.set(27.42, 0.68, z0 + 1.55); escena.add(l);
  ganchos(23.3, z0 + 0.15, "z", 2);
  caja(23.12, z0 + 0.65, 0.05, 0.25, 0.1, mat(ocupado ? 0xe63946 : 0x5fd38d, { emissive: ocupado ? 0xe63946 : 0x1f8a4c, emissiveIntensity: 0.7 }), 2.55);
  if (lactancia) { caja(23.5, z0 + 1.1, 0.8, 0.8, 0.45, mat(0xb08fc7)); caja(23.5, z0 + 1.1, 0.2, 0.8, 0.85, mat(0x9d7bb8)); caja(24.5, z0 + 1.55, 0.45, 0.45, 0.85, BLANCO); }
}
siesta(8.2, true, false); siesta(10.3, false, true);
// gente del equipo en su casa
{ const dormido = persona(0x2a9d8f); dormido.rotation.z = -Math.PI / 2; dormido.position.set(25.95, 0.66, 8.78); }
for (const [px, pz, c] of [[25.28, 5.0, 0xf7931a], [25.91, 6.55, 0x2a9d8f]]) { const s = persona(c); s.position.set(px, -0.3, pz); }
{ const s = persona(0x3d5a80); s.position.set(24.3, -0.3, 1.1); }
// en el piso: pantalla de pedidos, cargadores de escáneres, bebedero y chamarras térmicas junto al frío
caja(17.48, 3.2, 0.06, 1.2, 0.7, 0x15171c, 1.3);
caja(17.4, 4.5, 0.15, 0.5, 0.3, OSCURO, 1.1);
for (let i = 0; i < 4; i++) caja(17.38, 4.56 + i * 0.11, 0.02, 0.05, 0.05, mat(0x5fd38d, { emissive: 0x1f8a4c, emissiveIntensity: 0.6 }), 1.3);
cilindro(17.3, 6.75, 0.16, 1.0, 0x669bbc);
caja(17.45, 7.25, 0.05, 1.3, 0.04, OSCURO, 1.85);
for (let i = 0; i < 5; i++) caja(17.3, 7.32 + i * 0.25, 0.22, 0.2, 0.75, mat(0x1d3557), 1.05);
// tapete antifatiga en el cierre y luz lineal sobre cada pasillo
piso(14.2, 0.6, 7.0, 0.8, 0x3b3f46, 0.02);
const LED = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dd, emissiveIntensity: 1.2 });
for (const z of [1.1, 3.3, 5.5, 7.9]) caja(3.6, z - 0.04, 10, 0.08, 0.05, LED, 4.7);
caja(14.2, 1.84, 7.0, 0.08, 0.05, LED, 3.4);
// ventiladores de techo grandes (HVLS) sobre las góndolas
const ventiladores = [];
for (const fx of [6.1, 11.1]) {
  const g = new T.Group(); g.position.set(fx, 4.55, 3.55);
  const eje = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.45, 8), OSCURO); eje.position.y = 0.22; g.add(eje);
  const cubo = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.12, 16), mat(0xf7931a)); g.add(cubo);
  for (let i = 0; i < 6; i++) { const a = new T.Mesh(new T.BoxGeometry(1.45, 0.025, 0.16), mat(0x9aa1ab, { metalness: 0.4, roughness: 0.4 })); a.position.x = 0.85; const b = new T.Group(); b.rotation.y = (i * Math.PI) / 3; b.add(a); g.add(b); }
  escena.add(g); ventiladores.push(g);
}

// ───────── Casilleros de dos caras en el muro del carril (24, numerados como los triángulos)
caja(13.6, -0.25, 8, 0.75, 0.6, 0xe9e9e6);
caja(13.6, -0.25, 8, 0.75, 0.3, 0xe9e9e6, 1.8);
caja(17.0, -0.25, 1.4, 0.75, 1.2, 0xe9e9e6, 0.6);
const T_NUM = new Map();
function texNumero(n) {
  if (!T_NUM.has(n)) T_NUM.set(n, lienzo(64, 64, (g) => { g.fillStyle = "#ffffff"; g.fillRect(0, 0, 64, 64); g.fillStyle = "#15171c"; g.font = "800 34px Inter,system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 32, 35); g.strokeStyle = "#9aa1ab"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 61, 61); }));
  return T_NUM.get(n);
}
const COLOR_CELDA = { vacio: 0xffffff, llenando: 0xffc56b, listo: 0x5fd38d };
const celdas = new Map();
for (let n = 1; n <= 24; n++) {
  const banco = n <= 12 ? 0 : 1, k = (n - 1) % 12, col = k % 6, fila = Math.floor(k / 6);
  const x = (banco ? 18.4 : 13.8) + col * 0.533 + 0.2665, y = fila ? 0.92 : 1.42;
  const m = new T.MeshStandardMaterial({ map: texNumero(n), color: COLOR_CELDA.vacio, roughness: 0.5, emissive: 0x000000 });
  const puerta = new T.Mesh(new T.BoxGeometry(0.5, 0.47, 0.05), m);
  puerta.position.set(x, y + 0.235 - 0.235, -0.27);
  puerta.castShadow = true;
  const cuerpo = new T.Mesh(new T.BoxGeometry(0.52, 0.49, 0.7), mat(0xd6d8dc));
  cuerpo.position.set(x, y, 0.1);
  escena.add(puerta, cuerpo);
  celdas.set(n, { n, x, y, puerta, m, estado: "vacio" });
}
function estadoCelda(n, e) {
  const c = celdas.get(n); c.estado = e;
  c.m.color.setHex(COLOR_CELDA[e]);
  c.m.emissive.setHex(e === "listo" ? 0x1f8a4c : e === "llenando" ? 0x7a4a00 : 0x000000);
  c.m.emissiveIntensity = e === "vacio" ? 0 : 0.35;
}

// ───────── Afuera: banqueta techada, carril de paso con dos bahías, espera de repartidores
caja(12.6, -1.2, 10.6, 0.95, 0.15, 0xd7d6d0);
piso(-9, -4.6, 37, 3.4, 0x474c54, 0.02);
const tCarril = lienzo(512, 64, (g, w, h) => {
  g.fillStyle = "rgba(0,0,0,0)"; g.clearRect(0, 0, w, h);
  g.fillStyle = "rgba(255,255,255,.85)";
  for (let i = 0; i < 4; i++) { const x = i * 128 + 40; g.beginPath(); g.moveTo(x, 12); g.lineTo(x + 34, 32); g.lineTo(x, 52); g.lineTo(x + 12, 32); g.closePath(); g.fill(); }
});
tCarril.wrapS = T.RepeatWrapping; tCarril.repeat.set(9, 1);
const flechas = piso(-9, -3.3, 37, 0.8, new T.MeshBasicMaterial({ map: tCarril, transparent: true, depthWrite: false }), 0.03);
piso(-9, -4.55, 37, 0.1, 0xf5f5f5, 0.03); piso(-9, -1.35, 21.6, 0.1, 0xf5f5f5, 0.03);
const BAHIAS_X = [15.2, 20.4];
for (const bx of BAHIAS_X) {
  piso(bx - 2.5, -4.4, 5, 0.08, 0xf7931a, 0.035); piso(bx - 2.5, -1.4, 5, 0.08, 0xf7931a, 0.035);
  piso(bx + 2.42, -4.4, 0.08, 3.08, 0xf7931a, 0.035); piso(bx - 2.5, -4.4, 0.08, 3.08, 0xf7931a, 0.035);
}
caja(-9, -5.0, 18, 0.4, 0.16, 0xc9c6bf); caja(12.6, -5.0, 15.4, 0.4, 0.16, 0xc9c6bf);
// techo del paso
const TECHO = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, transparent: true, opacity: 0.55, depthWrite: false, side: T.DoubleSide });
caja(12.6, -4.9, 10.8, 4.9, 0.08, TECHO, 3.6);
for (const px of [12.8, 17.8, 23.2]) cilindro(px, -4.8, 0.08, 3.6, 0x6b7280);
caja(12.6, -4.95, 10.8, 0.1, 0.5, 0xf7931a, 3.2);
// espera techada con baño y bebedero
piso(-5, -10.5, 16, 5.5, 0xcfc9bf, 0.025);
caja(-5, -10.5, 16, 5.5, 0.08, TECHO, 3.0);
for (const [px, pz] of [[-4.9, -10.4], [10.9, -10.4], [-4.9, -5.1], [10.9, -5.1], [3, -10.4], [3, -5.1]]) cilindro(px, pz, 0.08, 3.0, 0x6b7280);
for (let i = 0; i <= 5; i++) { piso(-1.95 + i * 1.05, -10.4, 0.05, 1.8, 0xffffff, 0.03); piso(-1.95 + i * 1.05, -7.4, 0.05, 1.8, 0xffffff, 0.03); }
for (let i = 0; i <= 3; i++) piso(3.3 + i * 2.6, -10.4, 0.06, 4.9, 0xffffff, 0.03);
caja(-4.9, -10.4, 2.8, 2.8, 2.5, 0xf4f1ea);
caja(-4.9, -10.4, 2.8, 2.8, 0.12, 0xf7931a, 2.5);
cilindro(-1.6, -9.6, 0.18, 1.0, 0x669bbc);
// camión de proveedor
caja(-7.8, 3.3, 5.2, 2.3, 2.6, 0xffffff, 0.45);
caja(-9.6, 3.4, 1.8, 2.1, 1.8, 0x5c6b7a, 0.45);
for (const [wx, wz] of [[-8.9, 3.3], [-8.9, 5.6], [-6.8, 3.3], [-6.8, 5.6], [-3.6, 3.3], [-3.6, 5.6]]) { const r = cilindro(wx, wz, 0.42, 0.3, 0x22252a, 0.42); r.rotation.x = Math.PI / 2; r.position.y = 0.42; }

// Cotas
function cota(a, b, texto, sub, clase) {
  const g = new T.BufferGeometry().setFromPoints([a, b]);
  escena.add(new T.Line(g, new T.LineBasicMaterial({ color: 0x5d6470 })));
  etiqueta(texto, sub, (a.x + b.x) / 2, (a.y + b.y) / 2 + 0.4, (a.z + b.z) / 2 + 0.6, clase);
}
cota(new T.Vector3(0, 0.05, 13.4), new T.Vector3(21.6, 0.05, 13.4), "21.6 × 12.4 m", "5 m de altura libre", "sec");
escena.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(22.6, 0.05, 0), new T.Vector3(22.6, 0.05, 12.4)]), new T.LineBasicMaterial({ color: 0x5d6470 })));

// Nombres
etiqueta("Recibo y etiquetas", null, 1.8, 2.8, 4.6, "sec");
etiqueta("Frutas y verduras", "10–12 °C", 1.8, 2.9, 10.4, "sec");
etiqueta("Góndolas", null, 6.8, 2.9, 3.5, "sec");
etiqueta("Zona dorada", "lo que más rota", 12.1, 2.75, 4.2, "ac");
etiqueta("Cámara refrigerada", "2–4 °C", 7.4, 3.3, 10.6, "sec");
etiqueta("Congelado", "−18 °C", 16.2, 3.3, 9.6, "sec");
etiqueta("Bultos", null, 16.2, 1.9, 4.6, "sec");
etiqueta("24 casilleros", "de dos caras", 17.7, 2.6, 1.2);
etiqueta("Casa del equipo", "comedor, siesta y oficina", 25.5, 3.4, 6.2);
etiqueta("3 baños", "con regadera", 19.6, 2.3, 5.3, "sec");
etiqueta("Vestidores", "un locker por persona", 19.8, 2.3, 11.4, "sec");
etiqueta("Siesta", "2 cuartos", 25.5, 2.2, 10.3, "sec");
etiqueta("Oficina", "ve las bahías", 25.5, 2.4, 1.4, "sec");
etiqueta("Entrada del equipo", null, 22.5, 1.5, -1.0, "sec");
etiqueta("Bahía 1", null, BAHIAS_X[0], 4.3, -2.9, "ac");
etiqueta("Bahía 2", null, BAHIAS_X[1], 4.3, -2.9, "ac");
etiqueta("Espera de repartidores", "baño y bebedero", 3, 3.6, -7.9);
etiqueta("Entrada al carril", null, -7.5, 1.0, -2.9, "sec");
etiqueta("Salida", null, 26.5, 1.0, -2.9, "sec");
etiqueta("Proveedores", "andén trasero", -5.4, 3.6, 4.5, "sec");

// ───────── Personas
function persona(chaleco) {
  const g = new T.Group();
  const cuerpo = new T.Mesh(new T.CapsuleGeometry(0.2, 0.75, 4, 10), mat(chaleco));
  cuerpo.position.y = 0.6; cuerpo.castShadow = true;
  const cabeza = new T.Mesh(new T.SphereGeometry(0.15, 14, 10), mat(0xd9a77c));
  cabeza.position.y = 1.32; cabeza.castShadow = true;
  const bolsa = new T.Mesh(new T.BoxGeometry(0.34, 0.26, 0.26), mat(0xf7931a));
  bolsa.position.set(0.28, 0.72, 0); bolsa.visible = false; bolsa.castShadow = true;
  g.add(cuerpo, cabeza, bolsa);
  g.userData.bolsa = bolsa;
  escena.add(g);
  return g;
}
// Camina por una lista de puntos {x, z, t (pausa), cb}
class Caminante {
  constructor(obj, x, z, vel) { this.obj = obj; this.vel = vel; this.ruta = []; this.espera = 0; obj.position.set(x, 0, z); this.fin = null; }
  ir(ruta, fin) { this.ruta = ruta; this.fin = fin; }
  get libre() { return !this.ruta.length && this.espera <= 0; }
  paso(dt) {
    if (this.espera > 0) { this.espera -= dt; if (this.espera <= 0 && this.alTerminarPausa) { const f = this.alTerminarPausa; this.alTerminarPausa = null; f(); } return; }
    const p = this.ruta[0];
    if (!p) { if (this.fin) { const f = this.fin; this.fin = null; f(); } return; }
    const o = this.obj.position, dx = p.x - o.x, dz = p.z - o.z, dist = Math.hypot(dx, dz), avance = this.vel * dt;
    if (dist > 0.001) this.obj.rotation.y = Math.atan2(-dz, dx);
    if (dist <= avance) {
      o.x = p.x; o.z = p.z; this.ruta.shift();
      if (p.t) { this.espera = p.t; this.alTerminarPausa = p.cb || null; } else if (p.cb) p.cb();
    } else { o.x += (dx / dist) * avance; o.z += (dz / dist) * avance; }
    this.obj.position.y = dist > 0.01 ? Math.abs(Math.sin(performance.now() / 120)) * 0.03 : 0;
  }
}

// ───────── Vehículos con su triángulo
const T_TRI = new Map();
function texTriangulo(n) {
  if (!T_TRI.has(n)) T_TRI.set(n, lienzo(128, 128, (g) => {
    g.beginPath(); g.moveTo(64, 8); g.lineTo(122, 116); g.lineTo(6, 116); g.closePath();
    g.fillStyle = "#f7931a"; g.fill(); g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = "#1a1203"; g.stroke();
    g.fillStyle = "#1a1203"; g.font = "900 50px Inter,system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.fillText(String(n), 64, 104);
  }));
  return T_TRI.get(n);
}
function rueda(r, x, z, padre) {
  const m = new T.Mesh(new T.CylinderGeometry(r, r, 0.14, 16), mat(0x1d2025));
  m.rotation.x = Math.PI / 2; m.position.set(x, r, z); m.castShadow = true; padre.add(m);
}
function moto(n) {
  const g = new T.Group();
  const cuerpo = new T.Mesh(new T.BoxGeometry(1.35, 0.32, 0.3), mat(0x2b2f36)); cuerpo.position.set(0, 0.55, 0);
  const caja_ = new T.Mesh(new T.BoxGeometry(0.46, 0.42, 0.46), mat(0xf7931a)); caja_.position.set(-0.48, 0.97, 0);
  const piloto = new T.Mesh(new T.CapsuleGeometry(0.18, 0.5, 4, 8), mat(0x3a5a40)); piloto.position.set(0.02, 1.12, 0);
  const casco = new T.Mesh(new T.SphereGeometry(0.16, 12, 10), mat(0x15171c)); casco.position.set(0.05, 1.62, 0);
  for (const o of [cuerpo, caja_, piloto, casco]) { o.castShadow = true; g.add(o); }
  rueda(0.27, 0.55, 0, g); rueda(0.27, -0.55, 0, g);
  return armar(g, n, 2.15, 1.5, "moto");
}
const COLORES_AUTO = [0xf2f2f2, 0xb3261e, 0x4a5568];
function auto(n, i) {
  const g = new T.Group();
  const cuerpo = new T.Mesh(new T.RoundedBoxGeometry(4.2, 0.72, 1.8, 3, 0.2), mat(COLORES_AUTO[i % 3], { roughness: 0.35, metalness: 0.25 })); cuerpo.position.y = 0.66;
  const cabina = new T.Mesh(new T.RoundedBoxGeometry(2.2, 0.6, 1.62, 3, 0.18), mat(0x2f3e4e, { roughness: 0.15, metalness: 0.3 })); cabina.position.set(-0.25, 1.25, 0);
  for (const o of [cuerpo, cabina]) { o.castShadow = true; g.add(o); }
  for (const [x, z] of [[1.35, 0.85], [1.35, -0.85], [-1.35, 0.85], [-1.35, -0.85]]) rueda(0.33, x, z, g);
  return armar(g, n, 2.5, 4.2, "auto");
}
function armar(g, n, alto, largo, tipo) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: texTriangulo(n), depthTest: false, transparent: true }));
  s.scale.set(0.95, 0.95, 1); s.position.y = alto; s.renderOrder = 10;
  const carga = new T.Mesh(new T.BoxGeometry(0.34, 0.26, 0.26), mat(0xf7931a)); carga.visible = false;
  carga.position.set(tipo === "moto" ? -0.48 : -1.4, tipo === "moto" ? 1.32 : 1.2, 0);
  g.add(s, carga);
  escena.add(g);
  return { obj: g, n, largo, tipo, carga, fase: "espera", ruta: [], x: 0, orden: null, bahia: -1, t: 0 };
}

// Lugares en la espera
const LUG_MOTO = [];
for (let i = 0; i < 5; i++) { LUG_MOTO.push([-1.42 + i * 1.05, -9.5]); LUG_MOTO.push([-1.42 + i * 1.05, -6.5]); }
const LUG_AUTO = [[4.6, -8.0], [7.2, -8.0], [9.8, -8.0]];
const vehiculos = [];
[3, 5, 7, 9, 12, 14, 16].forEach((n, i) => { const v = moto(n); v.lugar = LUG_MOTO[i]; vehiculos.push(v); });
[18, 21].forEach((n, i) => { const v = auto(n, i); v.lugar = LUG_AUTO[i]; vehiculos.push(v); });
for (const v of vehiculos) { v.obj.position.set(v.lugar[0], 0, v.lugar[1]); v.obj.rotation.y = -Math.PI / 2; }

const CARRIL_Z = -2.9, ENTRADA_X = 12.6, FIN_X = 30;
const bahias = BAHIAS_X.map((x) => ({ x, veh: null }));

// ───────── Pedidos y surtido en paralelo
const colas = { seco: [], frio: [] };
const listos = [];
let despachados = 0;
const contador = document.getElementById("despachados");

function nuevoPedido() {
  const libres = vehiculos.filter((v) => v.fase === "espera" && !v.orden);
  if (!libres.length || colas.seco.length + colas.frio.length > 4) return;
  const v = libres[Math.floor(azar() * libres.length)];
  const partes = new Set(["seco"]);
  if (azar() < 0.75) partes.add("frio");
  const o = { n: v.n, partes, hechas: new Set(), v };
  v.orden = o;
  for (const p of partes) colas[p].push(o);
}
function dejar(o, zona) {
  o.hechas.add(zona);
  if (o.hechas.size === o.partes.size) { estadoCelda(o.n, "listo"); listos.push(o); } else estadoCelda(o.n, "llenando");
}

const PASILLOS = [1.1, 3.3, 5.5, 7.9];
const CRUCE = 14.2;
function rutaSeco(c) {
  const k = 1 + Math.floor(azar() * 3), paradas = [];
  for (let i = 0; i < k; i++) {
    const z = PASILLOS[Math.floor(azar() * 4)];
    const x = azar() < 0.7 ? 10.8 + azar() * 2.6 : 4.2 + azar() * 6.2;
    paradas.push({ x, z });
  }
  paradas.sort((a, b) => a.z - b.z || b.x - a.x);
  const r = [{ x: CRUCE, z: 1.0 }];
  let zAct = null;
  for (const p of paradas) {
    if (p.z !== zAct) { if (zAct !== null) r.push({ x: CRUCE, z: zAct }); r.push({ x: CRUCE, z: p.z }); zAct = p.z; }
    r.push({ x: p.x, z: p.z, t: 0.45 });
  }
  r.push({ x: CRUCE, z: zAct }, { x: CRUCE, z: 1.0 }, { x: c.x, z: 0.95, t: 0.35 });
  return r;
}
function rutaFrio(c) {
  const r = [{ x: CRUCE, z: 1.0 }, { x: CRUCE, z: 7.9 }];
  const paradas = [];
  const k = 1 + Math.floor(azar() * 3);
  for (let i = 0; i < k; i++) paradas.push(azar() < 0.22 ? 15.6 + azar() * 1.6 : 4.2 + azar() * 10.6);
  paradas.sort((a, b) => b - a);
  for (const x of paradas) r.push({ x, z: 8.3, t: 0.45 });
  if (azar() < 0.55) r.push({ x: 2.6, z: 7.9 }, { x: 1.8, z: 9.0 }, { x: 1.8, z: 10.5, t: 0.5 }, { x: 1.8, z: 9.0 }, { x: 2.6, z: 7.9 });
  r.push({ x: CRUCE, z: 7.9 }, { x: CRUCE, z: 1.0 }, { x: c.x, z: 0.95, t: 0.35 });
  return r;
}
const surtidores = [
  { zona: "seco", c: new Caminante(persona(0xf7931a), 15, 1, 2.6), ruta: rutaSeco },
  { zona: "seco", c: new Caminante(persona(0xf7931a), 15.5, 1, 2.6), ruta: rutaSeco },
  { zona: "frio", c: new Caminante(persona(0x2a9d8f), 16, 1, 2.6), ruta: rutaFrio },
];
function atenderSurtidor(s) {
  if (!s.c.libre || s.c.fin || !colas[s.zona].length) return;
  const o = colas[s.zona].shift();
  const c = celdas.get(o.n);
  const r = s.ruta(c);
  r[1].cb = () => (s.c.obj.userData.bolsa.visible = true);
  r[r.length - 1].cb = () => { s.c.obj.userData.bolsa.visible = false; dejar(o, s.zona); };
  s.c.ir(r, () => {});
}

// Despachadores: uno por bahía, en la banqueta
const despachadores = bahias.map((b, i) => new Caminante(persona(0x1f8a4c), b.x + (i ? -1.2 : 1.2), -0.62, 1.8));
bahias.forEach((b, i) => (b.desp = despachadores[i]));

// Recibo: un compañero baja del camión, etiqueta y acomoda
const recibe = new Caminante(persona(0x6c7a89), 0.4, 4.4, 1.2);
function cicloRecibo() {
  const z = PASILLOS[Math.floor(azar() * 3)], x = 4.5 + azar() * 8;
  recibe.ir([
    { x: -0.6, z: 4.4, t: 1.2, cb: () => (recibe.obj.userData.bolsa.visible = true) },
    { x: 1.8, z: 6.3, t: 1.4 },
    { x: 3.2, z: z }, { x, z, t: 1.0, cb: () => (recibe.obj.userData.bolsa.visible = false) },
    { x: 3.2, z }, { x: 0.8, z: 4.4 },
  ], cicloRecibo);
}
cicloRecibo();

// ───────── Llamar al repartidor cuando su casillero está completo
function asignarBahia() {
  if (!bahias[1].veh && !bahias[0].veh) return 1;
  if (!bahias[0].veh) return 0;
  return -1;
}
function llamar() {
  if (!listos.length) return;
  const b = asignarBahia();
  if (b < 0) return;
  const o = listos.shift();
  const v = o.v;
  bahias[b].veh = v; v.bahia = b; v.fase = "aEntrada";
  const [lx, lz] = v.lugar;
  v.ruta = [{ x: lx, z: -5.3 }, { x: 10.4, z: -5.3 }, { x: ENTRADA_X, z: CARRIL_Z }];
}
function enCarril() { return vehiculos.filter((v) => v.fase === "aBahia" || v.fase === "cargando" || v.fase === "saliendo"); }

function moverVehiculo(v, dt) {
  const vel = v.tipo === "moto" ? 6 : 5;
  const o = v.obj.position;
  if (v.fase === "aEntrada" || v.fase === "regreso") {
    const p = v.ruta[0];
    if (!p) {
      if (v.fase === "aEntrada") {
        const estorbo = enCarril().some((w) => w.x - w.largo / 2 < ENTRADA_X + v.largo / 2 + 0.8);
        if (estorbo) return;
        v.fase = "aBahia"; v.x = ENTRADA_X; return;
      }
      v.fase = "espera"; v.obj.rotation.y = -Math.PI / 2; return;
    }
    const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), a = vel * 0.7 * dt;
    if (d > 0.001) v.obj.rotation.y = girar(v.obj.rotation.y, Math.atan2(-dz, dx), dt);
    if (d <= a) { o.x = p.x; o.z = p.z; v.ruta.shift(); } else { o.x += (dx / d) * a; o.z += (dz / d) * a; }
    return;
  }
  if (v.fase === "aBahia" || v.fase === "saliendo") {
    const delante = enCarril().filter((w) => w !== v && w.x > v.x).sort((a, b) => a.x - b.x)[0];
    const tope = delante ? delante.x - (delante.largo + v.largo) / 2 - 0.9 : Infinity;
    const meta = Math.min(v.fase === "aBahia" ? bahias[v.bahia].x : FIN_X + 2, tope);
    if (meta > v.x) v.x = Math.min(meta, v.x + Math.max(0.6, Math.min(vel, (meta - v.x) * 2.2)) * dt);
    o.set(v.x, 0, CARRIL_Z);
    v.obj.rotation.y = girar(v.obj.rotation.y, 0, dt);
    if (v.fase === "aBahia" && Math.abs(v.x - bahias[v.bahia].x) < 0.03) { v.fase = "cargando"; cargar(v); }
    if (v.fase === "saliendo" && v.x >= FIN_X) { v.fase = "ruta"; v.obj.visible = false; v.t = 6 + azar() * 8; v.carga.visible = false; }
    return;
  }
  if (v.fase === "ruta") {
    v.t -= dt;
    if (v.t <= 0) {
      v.obj.visible = true; v.fase = "regreso";
      o.set(-14, 0, -5.3);
      v.ruta = [{ x: v.lugar[0], z: -5.3 }, { x: v.lugar[0], z: v.lugar[1] }];
    }
  }
}
function girar(a, b, dt) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, dt * 8);
}
function cargar(v) {
  const b = bahias[v.bahia], d = b.desp, c = celdas.get(v.n), casa = { x: d.obj.position.x, z: d.obj.position.z };
  d.ir([
    { x: c.x, z: -0.55, t: 0.6, cb: () => { d.obj.userData.bolsa.visible = true; estadoCelda(v.n, "vacio"); c.puerta.rotation.y = -1.2; } },
    { x: b.x - (v.tipo === "moto" ? 0.5 : 1.4), z: -1.45, t: 0.7, cb: () => { d.obj.userData.bolsa.visible = false; v.carga.visible = true; c.puerta.rotation.y = 0; } },
    casa,
  ], () => {
    v.fase = "saliendo"; v.orden = null; b.veh = null;
    despachados++; contador.textContent = despachados;
  });
}

// ───────── Bucle
let reloj = 0, proxPedido = 0, corriendo = !QUIETO && !OG;
function simular(dt) {
  reloj += dt;
  if (reloj >= proxPedido) { nuevoPedido(); proxPedido = reloj + 1.6 + azar() * 1.8; }
  for (const s of surtidores) { atenderSurtidor(s); s.c.paso(dt); }
  llamar();
  for (const v of vehiculos) moverVehiculo(v, dt);
  for (const d of despachadores) d.paso(dt);
  recibe.paso(dt);
  tCarril.offset.x -= dt * 0.35;
  for (const v of ventiladores) v.rotation.y += dt * 1.1;
}
for (let i = 0; i < 600; i++) simular(0.1); // arranca con la bodega en movimiento

// Vistas
const VISTAS = {
  vuelo: { p: [4, 20, -24], t: [13.5, 0, 1.5], giro: true },
  equipo: { p: [30.5, 17, -1.5], t: [21.6, 0, 6.8] },
  arriba: { p: [13.2, 58, 1.2], t: [13.2, 0, 1.0] },
  paso: { p: [27.5, 5.2, -12.5], t: [17.4, 1.2, -1.6] },
  adentro: { p: [19.6, 7.2, 4.4], t: [7, 0.4, 4.4] },
};
let viaje = null;
function irA(nombre, inmediato) {
  const v = VISTAS[nombre];
  const factor = camara.aspect < 0.9 ? 1.55 : camara.aspect < 1.3 ? 1.2 : 1;
  const t = new T.Vector3(...v.t), p = new T.Vector3(...v.p).sub(t).multiplyScalar(nombre === "arriba" ? factor * 1.05 : factor).add(t);
  control.autoRotate = !!v.giro && corriendo;
  if (inmediato) { camara.position.copy(p); control.target.copy(t); control.update(); return; }
  viaje = { de: camara.position.clone(), deT: control.target.clone(), a: p, aT: t, k: 0 };
  document.querySelectorAll("[data-vista]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.vista === nombre));
}
let vista = "vuelo";
document.querySelectorAll("[data-vista]").forEach((b) => (b.onclick = () => { vista = b.dataset.vista; irA(vista); }));
control.addEventListener("start", () => { viaje = null; control.autoRotate = false; });

const bPlay = document.getElementById("play");
function pintarPlay() { bPlay.textContent = corriendo ? "Pausa" : "Reproducir"; bPlay.setAttribute("aria-pressed", corriendo); }
bPlay.onclick = () => { corriendo = !corriendo; control.autoRotate = corriendo && VISTAS[vista].giro; pintarPlay(); };
pintarPlay();
const bNom = document.getElementById("nombres");
bNom.onclick = () => { const on = bNom.getAttribute("aria-pressed") !== "true"; bNom.setAttribute("aria-pressed", on); cont.classList.toggle("sin-nombres", !on); };
const bMuros = document.getElementById("techo");
bMuros.onclick = () => { altos.visible = !altos.visible; bMuros.setAttribute("aria-pressed", altos.visible); };
if (OG) cont.classList.add("sin-nombres");

function medir() {
  const w = cont.clientWidth, h = cont.clientHeight;
  renderer.setSize(w, h, false);
  etiquetas.setSize(w, h);
  camara.aspect = w / h;
  camara.updateProjectionMatrix();
}
new ResizeObserver(() => { medir(); }).observe(cont);
medir();
const pedida = new URLSearchParams(location.search).get("vista");
if (VISTAS[pedida]) vista = pedida;
irA(vista, true);
document.querySelectorAll("[data-vista]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.vista === vista));
if (OG) { camara.position.set(5, 17, -24); control.target.set(15.5, 0, 3); control.update(); }

let visible = true;
new IntersectionObserver((e) => (visible = e[0].isIntersecting)).observe(cont);
let antes = performance.now();
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(0.05, (ahora - antes) / 1000); antes = ahora;
  if (!visible || document.hidden) return;
  if (corriendo) simular(dt);
  if (viaje) {
    viaje.k = Math.min(1, viaje.k + dt / 1.3);
    const e = viaje.k < 0.5 ? 2 * viaje.k * viaje.k : 1 - Math.pow(-2 * viaje.k + 2, 2) / 2;
    camara.position.lerpVectors(viaje.de, viaje.a, e);
    control.target.lerpVectors(viaje.deT, viaje.aT, e);
    if (viaje.k >= 1) viaje = null;
  }
  for (const c of celdas.values()) if (c.estado === "listo") c.m.emissiveIntensity = 0.3 + Math.sin(ahora / 260) * 0.2;
  const lejos = Math.max(26, camara.position.distanceTo(control.target) * 1.6);
  for (const o of NOMBRES) o.visible = camara.position.distanceTo(o.position) < lejos;
  control.update();
  renderer.render(escena, camara);
  etiquetas.render(escena, camara);
}
requestAnimationFrame(cuadro);
