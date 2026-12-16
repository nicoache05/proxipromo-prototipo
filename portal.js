(function () {
  "use strict";
  var PLANES = window.PROXI_PLANES, EJEMPLOS = window.PROXI_EJEMPLOS;
  var K = { sub: "pp_suscripcion", promos: "pp_promos", canjes: "pp_canjes", stats: "pp_stats", radio: "pp_radio" };

  // ---------- Utilidades ----------
  function $(id) { return document.getElementById(id); }
  function get(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function hoy() { var d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function minsAhora() { var d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; }
  function mins(hhmm) { var p = hhmm.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function fmt(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor((s % 3600) / 60)) + ":" + pad(s % 60);
  }
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toast.id); toast.id = setTimeout(function () { t.classList.add("hidden"); }, 2600);
  }
  function codigoNuevo() { return "PROXI-" + (1000 + Math.floor(Math.random() * 9000)); }

  // ---------- Reloj ----------
  function reloj() { var d = new Date(); $("statusTime").textContent = d.getHours() + ":" + pad(d.getMinutes()); }
  reloj(); setInterval(reloj, 10000);

  // ---------- Datos ----------
  function misPromosHoy() { return get(K.promos, []).filter(function (p) { return p.fecha === hoy(); }); }
  function todasLasPromos() {
    var ej = EJEMPLOS.map(function (e) { return Object.assign({ ejemplo: true }, e); });
    return ej.concat(misPromosHoy());
  }
  function buscar(id) { return todasLasPromos().filter(function (p) { return p.id === id; })[0]; }
  function estado(p) {
    var n = minsAhora();
    if (n < mins(p.inicio)) return "proxima";
    if (n >= mins(p.fin)) return "caducada";
    return "vigente";
  }
  function publicada(p) { return !p.publicar || minsAhora() >= mins(p.publicar); }
  function canjeado(id) { return (get(K.canjes, {})[hoy()] || []).indexOf(id) >= 0; }
  function sumarStat(id, campo) {
    var s = get(K.stats, {}); s[id] = s[id] || { vistas: 0, canjes: 0 }; s[id][campo]++; set(K.stats, s);
  }
  var ETQ = { vigente: "Vigente", proxima: "Más tarde", caducada: "Caducada" };

  // ---------- Router por hash ----------
  var timerId = null, listaId = null;
  function ir() {
    var h = (location.hash || "#inicio").slice(1).split("/");
    var vista = h[0], arg = h[1];
    clearInterval(timerId); clearInterval(listaId);
    if (vista === "panel" && !get(K.sub)) { location.hash = "#negocio"; return; }
    var el = $("v-" + vista) ? vista : "inicio";
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.toggle("active", s.id === "v-" + el); });
    var render = { negocio: verPlanes, pago: verPago, confirmado: verConfirmado, panel: verPanel, estudiante: verLista, codigo: verCodigo, canjeado: verCanjeado }[el];
    if (render) render(arg);
    var sc = document.querySelector("#v-" + el + " .scroll"); if (sc) sc.scrollTop = 0;
  }
  window.addEventListener("hashchange", ir);

  // ============================================================
  //  NEGOCIOS
  // ============================================================
  function verPlanes() {
    var sub = get(K.sub);
    $("planes").innerHTML = Object.keys(PLANES).map(function (k) {
      var p = PLANES[k], actual = sub && sub.plan === k;
      return '<div class="plan' + (p.recomendado ? " rec" : "") + (actual ? " actual" : "") + '">' +
        (p.recomendado ? '<span class="plan-rec">Recomendado</span>' : "") +
        '<div class="plan-head"><span class="plan-name">' + p.nombre + '</span>' +
        '<span class="plan-price">$' + p.precio + ' <small>/mes</small></span></div>' +
        '<span class="plan-ex">Precio de ejemplo</span>' +
        "<ul>" + p.beneficios.map(function (b) { return "<li>" + b + "</li>"; }).join("") + "</ul>" +
        (actual ? '<span class="hint">✓ Tu plan actual</span>'
                : '<a class="btn ' + (p.recomendado ? "btn-primary" : "btn-secondary") + '" href="#pago/' + k + '">Suscribirme</a>') +
        "</div>";
    }).join("");
    $("irPanel").classList.toggle("hidden", !sub);
  }

  var planElegido = null;
  function verPago(k) {
    if (!PLANES[k]) { location.hash = "#negocio"; return; }
    planElegido = k;
    var p = PLANES[k], sub = get(K.sub);
    $("pagoResumen").innerHTML = "<strong>Plan " + p.nombre + "</strong> · $" + p.precio + " al mes (precio de ejemplo)<br>" +
      p.promosDia + (p.promosDia === 1 ? " promoción" : " promociones") + " al día · alcance de " + p.alcance + " m";
    if (sub && sub.negocio) $("pagoNegocio").value = sub.negocio;
  }
  $("formPago").addEventListener("submit", function (e) {
    e.preventDefault();
    var metodo = document.querySelector('input[name="metodo"]:checked').value;
    set(K.sub, { plan: planElegido, negocio: $("pagoNegocio").value.trim(), metodo: metodo, fecha: new Date().toISOString() });
    location.hash = "#confirmado";
  });

  function verConfirmado() {
    var sub = get(K.sub); if (!sub) { location.hash = "#negocio"; return; }
    var p = PLANES[sub.plan];
    $("confTexto").innerHTML = "<strong>" + esc(sub.negocio) + "</strong> ya tiene el plan <strong>" + p.nombre +
      "</strong> ($" + p.precio + "/mes, precio de ejemplo). Método: " + esc(sub.metodo) + ".";
  }

  function verPanel() {
    var sub = get(K.sub), p = PLANES[sub.plan], mias = misPromosHoy();
    $("panelPlan").innerHTML = "<strong>" + esc(sub.negocio) + "</strong><br>Plan " + p.nombre + " · alcance " + p.alcance + " m";
    if (!$("pLocal").value) $("pLocal").value = sub.negocio;

    var usadas = mias.length, lleno = usadas >= p.promosDia;
    $("panelLimite").textContent = "Promociones de hoy: " + usadas + " de " + p.promosDia +
      (lleno ? " · Llegaste al límite de tu plan." : "");
    $("panelLimite").classList.toggle("full", lleno);
    $("btnPublicar").disabled = lleno;
    $("btnPublicar").textContent = lleno ? "Límite del plan alcanzado" : "Publicar promoción";

    $("btnIA").classList.toggle("hidden", !p.ia);
    $("iaBloqueo").classList.toggle("hidden", p.ia);
    if (!p.ia) $("iaNota").classList.add("hidden");
    $("wrapProgramar").classList.toggle("hidden", !p.programar);
    $("progBloqueo").classList.toggle("hidden", p.programar);
    $("soporte").classList.toggle("hidden", !p.soporte);
    $("promoError").classList.add("hidden");

    var stats = get(K.stats, {});
    $("misPromos").innerHTML = mias.length ? mias.map(function (m) {
      var st = estado(m), s = stats[m.id] || { vistas: 0, canjes: 0 };
      var stTxt = (!publicada(m) && st !== "caducada") ? "Programada" : ETQ[st];
      if (stTxt === "Programada") st = "proxima";
      return '<div class="mine"><div class="mine-top"><strong>' + esc(m.oferta) + '</strong>' +
        '<span class="estado ' + st + '">' + stTxt + "</span></div>" +
        "<span>" + esc(m.local) + " · " + m.inicio + "–" + m.fin + " · código " + m.codigo + "</span>" +
        "<span class=\"hint\">Simulación: los estudiantes la ven a " + m.distancia + " m" +
        (m.publicar ? " · se publica a las " + m.publicar + (publicada(m) ? " (ya publicada)" : " (programada)") : "") + "</span>" +
        (p.estadisticas ? "<span>📊 Vistas: <strong>" + s.vistas + "</strong> · Canjes: <strong>" + s.canjes + "</strong></span>"
                        : '<span class="hint">Estadísticas de vistas y canjes: plan Premium.</span>') +
        '<button class="linklike" data-borrar="' + m.id + '">Eliminar</button></div>';
    }).join("") : '<p class="hint">Aún no has publicado promociones hoy.</p>';
  }

  var IA_TEXTOS = [
    function (l, o) { return o ? "¡Hoy en " + l + "! " + o + ". Muestra tu código ProxiPromo en caja y aprovecha." : "¡Hoy en " + l + "! 2x1 en tu bebida favorita. Ven con un amigo y muestra tu código en caja."; },
    function (l, o) { return o ? o + " solo por hoy en " + l + ". ¿Pausa entre clases? Te esperamos." : "Combo estudiante en " + l + ": bebida + snack a precio especial solo hoy."; },
    function (l, o) { return o ? "Antojo de la tarde resuelto: " + o + " en " + l + ". Válido solo hoy." : "Happy hour en " + l + ": 20% de descuento mostrando tu código ProxiPromo."; }
  ];
  var iaIdx = 0;
  $("btnIA").addEventListener("click", function () {
    var local = $("pLocal").value.trim() || "tu local";
    var base = (this.dataset.base != null && $("pOferta").value === this.dataset.ultimo) ? this.dataset.base : $("pOferta").value.trim().replace(/\.$/, "");
    var txt = IA_TEXTOS[iaIdx++ % IA_TEXTOS.length](local, base).slice(0, 140);
    this.dataset.base = base; this.dataset.ultimo = txt;
    $("pOferta").value = txt;
    $("iaNota").classList.remove("hidden");
  });

  $("formPromo").addEventListener("submit", function (e) {
    e.preventDefault();
    var sub = get(K.sub), p = PLANES[sub.plan], err = $("promoError");
    var ini = $("pInicio").value, fin = $("pFin").value, pub = p.programar ? $("pPublicar").value : "";
    function fallo(m) { err.textContent = m; err.classList.remove("hidden"); }
    if (misPromosHoy().length >= p.promosDia) return fallo("Llegaste al límite de " + p.promosDia + " promoción(es) al día de tu plan.");
    if (mins(fin) <= mins(ini)) return fallo("La hora de fin debe ser después de la hora de inicio.");
    if (pub && mins(pub) >= mins(fin)) return fallo("La hora de publicación debe ser antes de que termine la oferta.");
    var todas = get(K.promos, []);
    todas.push({
      id: "m" + Date.now().toString(36), fecha: hoy(), propia: true, destacado: !!p.destacado, plan: sub.plan,
      local: $("pLocal").value.trim(), oferta: $("pOferta").value.trim(), inicio: ini, fin: fin, publicar: pub || null,
      distancia: 10 + Math.floor(Math.random() * (p.alcance - 9)), codigo: codigoNuevo()
    });
    set(K.promos, todas);
    $("pOferta").value = ""; $("iaNota").classList.add("hidden"); delete $("btnIA").dataset.base;
    toast(pub && mins(pub) > minsAhora() ? "Promoción programada para las " + pub + "." : "¡Promoción publicada! Ya aparece en la sección estudiantes.");
    verPanel();
  });

  $("misPromos").addEventListener("click", function (e) {
    var id = e.target.getAttribute("data-borrar"); if (!id) return;
    if (!confirm("¿Eliminar esta promoción?")) return;
    set(K.promos, get(K.promos, []).filter(function (p) { return p.id !== id; }));
    verPanel();
  });

  $("btnReset").addEventListener("click", function () {
    if (!confirm("¿Borrar suscripción, promociones y canjes de prueba de este dispositivo?")) return;
    Object.keys(K).forEach(function (k) { localStorage.removeItem(K[k]); });
    $("pLocal").value = ""; $("pagoNegocio").value = "";
    location.hash = "#inicio";
  });

  // ============================================================
  //  ESTUDIANTES
  // ============================================================
  var ORDEN = { vigente: 0, proxima: 1, caducada: 2 };
  function verLista() {
    var radio = get(K.radio, 300);
    document.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", +c.dataset.radio === radio); });
    var items = todasLasPromos().filter(function (p) { return publicada(p) && p.distancia <= radio; });
    items.sort(function (a, b) {
      var ea = estado(a), eb = estado(b);
      if (ea === "caducada" || eb === "caducada") { if (ea !== eb) return ORDEN[ea] - ORDEN[eb]; }
      if (!!b.destacado !== !!a.destacado) return b.destacado ? 1 : -1;
      return ORDEN[ea] - ORDEN[eb] || a.distancia - b.distancia;
    });
    $("lista").innerHTML = items.length ? items.map(function (p) {
      var st = estado(p);
      return '<button class="promo ' + st + (p.destacado && st !== "caducada" ? " dest" : "") + '" data-id="' + p.id + '">' +
        '<div class="promo-top"><span class="promo-local">' + esc(p.local) + '</span>' +
        '<span class="estado ' + st + '">' + ETQ[st] + "</span></div>" +
        '<div class="promo-oferta">' + esc(p.oferta) + "</div>" +
        '<div class="promo-hours">🕒 Válido hoy de ' + p.inicio + " a " + p.fin + "</div>" +
        '<div class="promo-meta">📍 a ' + p.distancia + " m" +
        (p.ejemplo ? ' <span class="badge">Ejemplo</span>' : ' <span class="badge mia">Nueva</span>') +
        (p.destacado ? ' <span class="badge dest">⭐ Destacado</span>' : "") +
        (canjeado(p.id) ? ' <span class="badge canj">Canjeado</span>' : "") + "</div></button>";
    }).join("") : '<p class="empty">No hay promociones a menos de ' + radio + " m. Prueba con una distancia mayor.</p>";
    listaId = setInterval(verLista, 30000);
  }
  document.querySelector(".filters").addEventListener("click", function (e) {
    var r = e.target.getAttribute("data-radio"); if (!r) return;
    set(K.radio, +r); clearInterval(listaId); verLista();
  });
  $("lista").addEventListener("click", function (e) {
    var b = e.target.closest(".promo"); if (!b) return;
    var p = buscar(b.dataset.id);
    if (estado(p) === "caducada") { toast("Esta promoción ya caducó (era válida de " + p.inicio + " a " + p.fin + ")."); return; }
    location.hash = "#codigo/" + p.id;
  });

  function verCodigo(id) {
    var p = buscar(id); if (!p) { location.hash = "#estudiante"; return; }
    sumarStat(id, "vistas");
    $("cLocal").textContent = p.local; $("cOferta").textContent = p.oferta;
    $("cCodigo").textContent = p.codigo;
    $("cHorario").textContent = "Válido hoy de " + p.inicio + " a " + p.fin;
    function tick() {
      var st = estado(p), n = minsAhora(), btn = $("btnCanjee"), ya = canjeado(id);
      $("cBox").classList.toggle("off", st === "caducada");
      $("cLabel").textContent = st === "caducada" ? "Promoción caducada" : "Muéstralo en caja";
      if (st === "vigente") { $("cTimerLabel").textContent = "Tiempo restante"; $("cTimer").textContent = fmt((mins(p.fin) - n) * 60000); }
      else if (st === "proxima") { $("cTimerLabel").textContent = "Empieza en"; $("cTimer").textContent = fmt((mins(p.inicio) - n) * 60000); }
      else { $("cTimerLabel").textContent = "La oferta terminó"; $("cTimer").textContent = "00:00:00"; }
      btn.disabled = st !== "vigente" || ya;
      btn.textContent = ya ? "Ya canjeaste esta promo" : st === "proxima" ? "Disponible desde las " + p.inicio : st === "caducada" ? "Promoción caducada" : "Ya lo canjeé";
    }
    tick(); timerId = setInterval(tick, 1000);
    $("btnCanjee").onclick = function () {
      var c = get(K.canjes, {}); c[hoy()] = (c[hoy()] || []).concat(id); set(K.canjes, c);
      sumarStat(id, "canjes");
      location.hash = "#canjeado/" + id;
    };
  }

  function verCanjeado(id) {
    var p = buscar(id); if (!p) { location.hash = "#estudiante"; return; }
    $("kOferta").textContent = p.oferta; $("kLocal").textContent = p.local; $("kCodigo").textContent = p.codigo;
  }

  // ============================================================
  //  PWA: instalación
  // ============================================================
  var promptInstalar = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault(); promptInstalar = e; $("btnInstalar").classList.remove("hidden");
  });
  $("btnInstalar").addEventListener("click", function () {
    if (!promptInstalar) return;
    promptInstalar.prompt();
    promptInstalar.userChoice.then(function () { promptInstalar = null; $("btnInstalar").classList.add("hidden"); });
  });
  var standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if (/iphone|ipad|ipod/i.test(navigator.userAgent) && !standalone) $("iosHint").classList.remove("hidden");
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");

  ir();
})();
