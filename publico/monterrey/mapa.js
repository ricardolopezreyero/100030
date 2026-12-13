// RLR · 100030 · Monterrey en 30 minutos · mapa de bodegas y zonas
(function () {
  "use strict";
  var OG = document.documentElement.classList.contains("og");
  var fmt = function (n) { return n.toLocaleString("es-MX"); };
  var col = function (k) { return k === 0 ? "#f7931a" : "hsl(" + Math.round((k * 137.508 + 200) % 360) + " 62% 46%)"; };

  fetch("/monterrey/plan.json?v=1").then(function (r) { return r.json(); }).then(function (P) {
    var B = P.bodegas, total = P.total, cub = P.cub;
    document.getElementById("sub").textContent =
      B.length + " bodegas para llegar en 30 minutos a " + Math.round(cub / total * 100) + " % de la zona metropolitana. La primera abre en " + B[0].nombre + ".";
    var og = document.getElementById("ogSub");
    if (og) og.textContent = B.length + " bodegas · " + Math.round(cub / total * 100) + " % de la ciudad · la primera en " + B[0].nombre;
    document.getElementById("cifras").innerHTML =
      "<div><b>" + B.length + "</b><span>bodegas en total</span></div>" +
      "<div><b>" + (cub / 1e6).toFixed(1).replace(".", ".") + " M</b><span>personas a 30 min</span></div>" +
      "<div><b>" + fmt(B[0].pob) + "</b><span>en la zona 1</span></div>" +
      "<div><b>" + P.T + " min</b><span>de manejo, sin tráfico</span></div>";

    var mapa = L.map("mapa", { zoomControl: !OG, attributionControl: true, scrollWheelZoom: false, preferCanvas: true, zoomSnap: 0.25 });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · población: Kontur'
    }).addTo(mapa);

    var h = P.paso / 2, hl = h / Math.cos(25.7 * Math.PI / 180) * 1.0;
    var capas = B.map(function () { return L.layerGroup().addTo(mapa); });
    var fuera = L.layerGroup().addTo(mapa);
    var maxp = 0; P.celdas.forEach(function (c) { if (c[2] > maxp) maxp = c[2]; });
    P.celdas.forEach(function (c) {
      var z = c[3], op = 0.18 + 0.5 * Math.sqrt(c[2] / maxp);
      var r = L.rectangle([[c[0] - h, c[1] - h], [c[0] + h, c[1] + h]], {
        stroke: false, fillColor: z < 0 ? "#8a919c" : col(z), fillOpacity: z < 0 ? 0.25 : op, interactive: false
      });
      (z < 0 ? fuera : capas[z]).addLayer(r);
    });

    var pins = B.map(function (b, k) {
      var icon = L.divIcon({ className: "", html: '<div class="pin' + (k === 0 ? " primera" : "") + '" style="background:' + col(k) + '">' + (k + 1) + "</div>", iconSize: k === 0 ? [44, 44] : [30, 30], iconAnchor: k === 0 ? [22, 22] : [15, 15] });
      var m = L.marker([b.lat, b.lng], { icon: icon, zIndexOffset: k === 0 ? 1000 : 0, keyboard: true, title: "Bodega " + (k + 1) + " · " + b.nombre }).addTo(mapa);
      m.bindTooltip("<b>" + (k + 1) + ". " + b.nombre + "</b><small>" + b.municipio + " · " + fmt(b.pob) + " personas</small>", { className: "etq", direction: "top", offset: [0, k === 0 ? -20 : -14], permanent: OG && k === 0 });
      return m;
    });

    var todo = L.latLngBounds(P.celdas.filter(function (c) { return c[3] >= 0; }).map(function (c) { return [c[0], c[1]]; }));
    mapa.fitBounds(todo, { padding: OG ? [6, 6] : [8, 8] });

    var lista = document.getElementById("lista");
    lista.innerHTML = B.map(function (b, k) {
      return '<li class="' + (k === 0 ? "primera" : "") + '"><button type="button" data-k="' + k + '"><span class="num" style="background:' + col(k) + (k === 0 ? ";color:#1a1203" : "") + '">' + (k + 1) + '</span><span class="nom">' + b.nombre + "<small>" + b.municipio + (k === 0 ? " · abre primero" : "") + '</small></span><span class="pob">' + fmt(b.pob) + "</span></button></li>";
    }).join("");
    lista.addEventListener("click", function (e) {
      var bt = e.target.closest("button[data-k]"); if (!bt) return;
      var k = +bt.dataset.k, b = B[k];
      ver(k === 0 && solo ? "primera" : "todas");
      mapa.flyTo([b.lat, b.lng], 13, { duration: 0.6 });
      pins[k].openTooltip();
      if (innerWidth <= 900) document.getElementById("mapa").scrollIntoView({ behavior: "smooth" });
    });

    var solo = false;
    function ver(modo) {
      solo = modo === "primera";
      document.getElementById("verTodas").setAttribute("aria-pressed", String(!solo));
      document.getElementById("verPrimera").setAttribute("aria-pressed", String(solo));
      capas.forEach(function (c, k) { if (solo && k > 0) mapa.removeLayer(c); else if (!mapa.hasLayer(c)) c.addTo(mapa); });
      pins.forEach(function (p, k) { if (solo && k > 0) mapa.removeLayer(p); else if (!mapa.hasLayer(p)) p.addTo(mapa); });
      if (solo) mapa.removeLayer(fuera); else if (!mapa.hasLayer(fuera)) fuera.addTo(mapa);
    }
    document.getElementById("verTodas").onclick = function () { ver("todas"); mapa.flyToBounds(todo, { padding: [16, 16], duration: 0.6 }); };
    document.getElementById("verPrimera").onclick = function () {
      ver("primera");
      var z0 = P.celdas.filter(function (c) { return c[3] === 0; }).map(function (c) { return [c[0], c[1]]; });
      mapa.flyToBounds(L.latLngBounds(z0), { padding: [20, 20], duration: 0.6 }); pins[0].openTooltip();
    };
    if (/[?&]ver=primera/.test(location.search)) document.getElementById("verPrimera").click();

    var tb = document.getElementById("tablaZonas");
    if (tb) tb.innerHTML = B.map(function (b, k) {
      return "<tr><td>" + (k + 1) + "</td><td><b>" + b.nombre + "</b><br><span style=\"color:#5d6470\">" + b.municipio + "</span></td><td>" + b.alcanza + '</td><td class="n">' + fmt(b.pob) + "</td></tr>";
    }).join("") + '<tr><td></td><td><b>Total</b></td><td></td><td class="n">' + fmt(cub) + "</td></tr>";
    document.querySelectorAll("[data-dato]").forEach(function (el) {
      var d = el.dataset.dato;
      el.textContent = d === "n" ? B.length : d === "pct" ? Math.round(cub / total * 100) + " %" : d === "z1" ? fmt(B[0].pob) : d === "cub" ? fmt(cub) : d === "total" ? fmt(total) : "";
    });
    window.__listo = true;
  });
})();
