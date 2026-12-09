// RLR · 100030 · revisión antes de publicar: 1,000 productos exactos, precios válidos y que cada nombre usado
// en listas inteligentes, complementos y básicos exista en el catálogo. Ricardo López Reyero.
import { readFileSync } from "node:fs";
const cat = JSON.parse(readFileSync(new URL("../publico/catalogo.json", import.meta.url), "utf8"));
const app = readFileSync(new URL("../publico/app.js", import.meta.url), "utf8");
const fallas = [];
if (cat.p.length !== 1000) fallas.push(`El catálogo tiene ${cat.p.length} productos, no 1,000`);
const ids = new Set(cat.p.map((p) => p[0])); if (ids.size !== 1000) fallas.push("Hay ids repetidos");
for (const p of cat.p) if (!(Number.isInteger(p[4]) && p[4] > 0)) fallas.push("Precio inválido: " + p[1]);
const existe = (n, pres) => cat.p.some((p) => p[1] === n && (!pres || p[2] === pres)) || (!pres && cat.p.some((p) => p[1].startsWith(n)));
for (const m of app.matchAll(/L\("([^"]+)"(?:, [\d.]+)?(?:, "([^"]+)")?\)/g)) if (!existe(m[1], m[2])) fallas.push(`Lista: no existe «${m[1]}»${m[2] ? " (" + m[2] + ")" : ""}`);
const bloque = (ini, fin) => app.slice(app.indexOf(ini), app.indexOf(fin, app.indexOf(ini)));
for (const m of bloque("const COMPLEMENTOS", "];\nconst BASICOS").matchAll(/"([^"]+)"/g)) if (!existe(m[1])) fallas.push(`Complemento: no existe «${m[1]}»`);
for (const m of bloque("const BASICOS", "];").matchAll(/"([^"]+)"/g)) if (!existe(m[1])) fallas.push(`Básico: no existe «${m[1]}»`);
if (fallas.length) { console.error("✗ " + fallas.join("\n✗ ")); process.exit(1); }
console.log(`✓ 1,000 productos · ${cat.pasillos.length} pasillos · listas, complementos y básicos completos`);
