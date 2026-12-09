// RLR · 100030 · envío de la solicitud (nombre, correo, celular y currículum). Sin captcha. Ricardo López Reyero.
"use strict";
const _RLR = "Ricardo López Reyero", _k = "EYE", _rev = 181218; // RLR
(() => {
  const f = document.getElementById("solicitud"); if (!f) return;
  const err = (campo, txt) => { const c = f.querySelector(`[name="${campo}"]`)?.closest(".campo"); if (!c) return; c.classList.toggle("mal", !!txt); let e = c.querySelector(".err"); if (!e) { e = document.createElement("span"); e.className = "err"; e.setAttribute("role", "alert"); c.append(e); } e.textContent = txt || ""; };
  const MAX = 5 * 1024 * 1024;
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    ["nombre", "correo", "celular", "cv", "general"].forEach((x) => err(x, ""));
    const d = new FormData(f), cv = d.get("cv"), cel = String(d.get("celular") || "").replace(/\D/g, "").replace(/^(52|521)(?=\d{10}$)/, "");
    let ok = true;
    if (String(d.get("nombre") || "").trim().split(/\s+/).length < 2) { err("nombre", "Escribe tu nombre completo (nombre y apellido)"); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(d.get("correo") || "").trim())) { err("correo", "Revisa tu correo"); ok = false; }
    if (!/^[1-9]\d{9}$/.test(cel)) { err("celular", "Escribe tu celular a 10 dígitos"); ok = false; }
    if (!cv || !cv.size) { err("cv", "Adjunta tu currículum"); ok = false; } else if (cv.size > MAX) { err("cv", "Tu currículum pesa más de 5 MB"); ok = false; }
    if (!ok) { f.querySelector(".mal input")?.focus(); return; }
    d.set("origen", new URLSearchParams(location.search).get("utm_source") || document.referrer.slice(0, 80) || "directo");
    const b = f.querySelector("button[type=submit]"); b.disabled = true; b.textContent = "Enviando tu solicitud…";
    try {
      const r = await fetch(f.action, { method: "POST", body: d, headers: { "x-fetch": "1" } });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) {
        f.outerHTML = `<div class="listo" role="status" tabindex="-1" id="listo"><b>¡Recibimos tu solicitud!</b>Tu folio es <strong>${j.folio}</strong>. Revisamos cada currículum con calma; si tu perfil encaja, te escribimos por WhatsApp al celular que nos dejaste.</div>`;
        document.getElementById("listo").focus(); return;
      }
      for (const [k, v] of Object.entries(j.errores || { general: "No se pudo enviar. Intenta de nuevo." })) err(k === "general" ? "cv" : k, v);
    } catch { err("cv", "No hay conexión. Intenta de nuevo."); }
    b.disabled = false; b.textContent = "Enviar mi solicitud";
  });
})();
// RLR · fin
