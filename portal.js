(function () {
  "use strict";
  // Modelo: las PERSONAS usan la app gratis; los NEGOCIOS pagan un plan.
  // Cuando una persona entra en el radio del plan de un local, le llega la promo.
  var PLANES = window.PROXI_PLANES, EJEMPLOS = window.PROXI_EJEMPLOS, MAPA = window.PROXI_MAPA;
  var K = { sub: "pp_suscripcion", promos: "pp_promos", canjes: "pp_canjes", stats: "pp_stats", avisos: "pp_avisos", ubicOk: "pp_ubicacion_ok" };

  // ---------- Utilidades ----------
  function $(id) { return document.getElementById(id); }
  function get(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoy() { return iso(new Date()); }
  function lunesDe(fecha) { // fecha "YYYY-MM-DD" → lunes de esa semana
    var p = fecha.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return iso(d);
  }
  function domingoDe(fecha) { var p = lunesDe(fecha).split("-"), d = new Date(+p[0], +p[1] - 1, +p[2] + 6); return iso(d); }
  var DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
  function diaTxt(fecha) {
    if (fecha === hoy()) return "Hoy";
    var p = fecha.split("-"), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return DIAS[d.getDay()] + " " + d.getDate();
  }
  function minsAhora() { var d = new Date(); return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60; }
  function mins(hhmm) { var p = hhmm.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function fmt(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor((s % 3600) / 60)) + ":" + pad(s % 60);
  }
  function metros(m) { return m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(1).replace(".", ",") + " km"; }
  function toast(msg) {
    var t = $("toast"); t.textContent = msg; t.classList.remove("hidden");
    clearTimeout(toast.id); toast.id = setTimeout(function () { t.classList.add("hidden"); }, 2800);
  }
  function codigoNuevo() { return "PROXI-" + (1000 + Math.floor(Math.random() * 9000)); }

  // Coordenadas: todo se maneja en metros desde el punto de referencia (x = este, y = norte).
  var C = MAPA.centro, M_LAT = 110574, M_LNG = 111320 * Math.cos(C.lat * Math.PI / 180);
  function aMetros(lat, lng) { return { x: (lng - C.lng) * M_LNG, y: (lat - C.lat) * M_LAT }; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

  // ---------- Reloj ----------
  function reloj() { var d = new Date(); $("statusTime").textContent = d.getHours() + ":" + pad(d.getMinutes()); }
  reloj(); setInterval(reloj, 10000);

  // ---------- Datos ----------
  function propias() { return get(K.promos, []); }
  function promosDeHoy() {
    var ej = EJEMPLOS.map(function (e) {
      return Object.assign({ ejemplo: true, fecha: hoy(), alcance: PLANES[e.plan].alcance, destacado: !!PLANES[e.plan].destacado }, e);
    });
    return ej.concat(propias().filter(function (p) { return p.fecha === hoy(); }));
  }
  function buscar(id) { return promosDeHoy().filter(function (p) { return p.id === id; })[0]; }
  function estado(p) {
    var n = minsAhora();
    if (n < mins(p.inicio)) return "proxima";
    if (n >= mins(p.fin)) return "caducada";
    return "vigente";
  }
  function publicada(p) { return !p.publicar || minsAhora() >= mins(p.publicar); }
  function delDia(k) { return (get(k, {})[hoy()] || []); }
  function marcarDelDia(k, id) { var o = {}; o[hoy()] = delDia(k).concat(id); set(k, o); } // solo guarda el día de hoy
  function canjeado(id) { return delDia(K.canjes).indexOf(id) >= 0; }
  function avisado(id) { return delDia(K.avisos).indexOf(id) >= 0; }
  function sumarStat(id, campo) {
    var s = get(K.stats, {}); s[id] = s[id] || { avisos: 0, vistas: 0, canjes: 0 }; s[id][campo] = (s[id][campo] || 0) + 1; set(K.stats, s);
  }
  var ETQ = { vigente: "Vigente", proxima: "Más tarde", caducada: "Caducada" };

  // ============================================================
  //  MAPA (SVG en metros)
  // ============================================================
  var VW = 800, VH = 660;
  function dibujarMapa(svg, o) {
    // o: { centro:{x,y}, locales:[{x,y,alcance,plan,nombre,off}], yo:{x,y}|null }
    var cx = o.centro.x, cy = o.centro.y;
    svg.setAttribute("viewBox", (cx - VW / 2) + " " + (-cy - VH / 2) + " " + VW + " " + VH);
    var h = [];
    // cuadrícula de calles cada 100 m
    var x0 = Math.floor((cx - VW / 2) / 100) * 100, y0 = Math.floor((-cy - VH / 2) / 100) * 100;
    for (var gx = x0; gx <= cx + VW / 2; gx += 100) h.push('<line class="calle" x1="' + gx + '" y1="' + (-cy - VH) + '" x2="' + gx + '" y2="' + (-cy + VH) + '"/>');
    for (var gy = y0; gy <= -cy + VH / 2; gy += 100) h.push('<line class="calle" x1="' + (cx - VW) + '" y1="' + gy + '" x2="' + (cx + VW) + '" y2="' + gy + '"/>');
    h.push('<rect x="-40" y="-40" width="80" height="80" rx="8" fill="#cfe3c4"/><text class="ref" x="0" y="64" text-anchor="middle">' + esc(MAPA.referencia) + "</text>");
    o.locales.forEach(function (l) {
      h.push('<circle class="radio ' + (l.off ? "caducada" : l.plan) + '" cx="' + l.x + '" cy="' + (-l.y) + '" r="' + l.alcance + '"/>');
    });
    o.locales.forEach(function (l) {
      h.push('<circle class="pin" cx="' + l.x + '" cy="' + (-l.y) + '" r="12" fill="' + (l.off ? "#aaa" : "#e53935") + '"/>' +
        '<text class="lbl' + (l.off ? " off" : "") + '" x="' + l.x + '" y="' + (-l.y - 20) + '" text-anchor="middle">' + esc(l.nombre) + "</text>");
    });
    if (o.yo) {
      h.push('<circle class="yo-halo" cx="' + o.yo.x + '" cy="' + (-o.yo.y) + '" r="' + Math.max(28, o.yo.precision || 0) + '"/>' +
             '<circle class="yo" cx="' + o.yo.x + '" cy="' + (-o.yo.y) + '" r="14"/>');
    }
    svg.innerHTML = h.join("");
  }
  function puntoEnMapa(svg, ev) {
    var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    var p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return { x: p.x, y: -p.y };
  }

  // ============================================================
  //  UBICACIÓN DE LA PERSONA (GPS real del celular)
  //  Modo demo oculto (?demo=1): agrega "Simular que paso cerca" en cada promo,
  //  solo para presentar el aviso en clase sin tener que caminar.
  // ============================================================
  var DEMO = new URLSearchParams(location.search).get("demo") === "1";
  var yo = null, gpsWatch = null, gpsInfo = "", gpsError = false;

  function moverA(p) { yo = p; revisarCercania(); if (vistaActual === "promos") verLista(); }

  function iniciarGPS() {
    if (gpsWatch != null) return;
    if (!("geolocation" in navigator)) { gpsInfo = "Tu navegador no permite usar la ubicación."; gpsError = true; verLista(); return; }
    gpsInfo = ""; gpsError = false;
    gpsWatch = navigator.geolocation.watchPosition(function (pos) {
      set(K.ubicOk, true);
      var p = aMetros(pos.coords.latitude, pos.coords.longitude); p.precision = pos.coords.accuracy;
      gpsError = false; moverA(p);
    }, function (err) {
      gpsError = true; navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null;
      gpsInfo = err.code === 1 ? "No diste permiso de ubicación. Actívalo en la configuración del navegador para recibir avisos."
                               : "No pudimos obtener tu ubicación. Revisa que el GPS esté encendido.";
      if (err.code === 1) set(K.ubicOk, false);
      verLista();
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    verLista();
  }
  function activarTodo() {
    iniciarGPS();
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission().then(estadoBotonNotif);
  }

  // ============================================================
  //  NOTIFICACIÓN POR CERCANÍA
  // ============================================================
  function revisarCercania() {
    if (!yo) return;
    promosDeHoy().forEach(function (p) {
      if (!publicada(p) || estado(p) === "caducada" || avisado(p.id)) return;
      var d = dist(yo, p);
      if (d <= p.alcance) { marcarDelDia(K.avisos, p.id); sumarStat(p.id, "avisos"); notificar(p, d); }
    });
  }
  var notifTimer = null, notifId = null;
  function notificar(p, d) {
    var st = estado(p);
    var titulo = (p.destacado ? "⭐ " : "📍 ") + "Estás a " + metros(d) + " de " + p.local;
    var texto = emojiDe(p) + " " + p.oferta + " · " + (st === "vigente" ? "Válido hoy de " + p.inicio + " a " + p.fin : "Hoy desde las " + p.inicio + " hasta las " + p.fin);
    $("notifTitulo").textContent = titulo; $("notifTexto").textContent = texto;
    notifId = p.id;
    $("notif").classList.remove("hidden");
    clearTimeout(notifTimer); notifTimer = setTimeout(function () { $("notif").classList.add("hidden"); }, 9000);
    if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
    if ("Notification" in window && Notification.permission === "granted" && navigator.serviceWorker) {
      navigator.serviceWorker.ready.then(function (reg) {
        reg.showNotification(titulo, { body: texto, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: p.id, data: { url: "index.html#codigo/" + p.id } });
      }).catch(function () {});
    }
  }
  $("notif").addEventListener("click", function () {
    $("notif").classList.add("hidden");
    if (notifId) location.hash = "#codigo/" + notifId;
  });

  function estadoBotonNotif() {
    var b = $("btnNotif"), ok = "Notification" in window && Notification.permission === "granted";
    b.classList.toggle("on", ok);
    b.title = ok ? "Avisos activos" : "Activar avisos";
  }
  $("btnNotif").addEventListener("click", function () {
    if (!("Notification" in window)) { toast("Te mostraremos los avisos dentro de la app. En iPhone, instala la app para recibirlos como notificación."); return; }
    if (Notification.permission === "granted") { toast("🔔 Avisos activos: te avisamos cuando pases cerca de una cafetería con promo."); return; }
    if (Notification.permission === "denied") { toast("Los avisos están bloqueados. Actívalos en la configuración del navegador."); return; }
    Notification.requestPermission().then(function () { estadoBotonNotif(); if (Notification.permission === "granted") toast("🔔 ¡Listo! Te avisaremos."); });
  });

  // ---------- Router por hash ----------
  var timerId = null, listaId = null, vistaActual = "inicio";
  function ir() {
    var h = (location.hash || "#inicio").slice(1).split("/");
    var vista = h[0] === "estudiante" ? "promos" : h[0], arg = h[1]; // enlace antiguo
    clearInterval(timerId); clearInterval(listaId);
    if (vista === "panel" && !get(K.sub)) { location.hash = "#negocio"; return; }
    var el = $("v-" + vista) ? vista : "inicio";
    vistaActual = el;
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.toggle("active", s.id === "v-" + el); });
    var render = { negocio: verPlanes, pago: verPago, confirmado: verConfirmado, panel: verPanel, promos: entrarPromos, codigo: verCodigo, canjeado: verCanjeado }[el];
    if (render) render(arg);
    var sc = document.querySelector("#v-" + el + " .scroll"); if (sc && el !== "promos") sc.scrollTop = 0;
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
      p.promosSemana + (p.promosSemana === 1 ? " promoción" : " promociones") + " por semana · avisa a las personas a " + p.alcance + " m";
    if (sub && sub.negocio) $("pagoNegocio").value = sub.negocio;
  }
  $("formPago").addEventListener("submit", function (e) {
    e.preventDefault();
    var previa = get(K.sub) || {};
    var metodo = document.querySelector('input[name="metodo"]:checked').value;
    set(K.sub, { plan: planElegido, negocio: $("pagoNegocio").value.trim(), metodo: metodo, fecha: new Date().toISOString(),
                 ubicacion: previa.ubicacion || { x: -40, y: -60 } });
    location.hash = "#confirmado";
  });

  function verConfirmado() {
    var sub = get(K.sub); if (!sub) { location.hash = "#negocio"; return; }
    var p = PLANES[sub.plan];
    $("confTexto").innerHTML = "<strong>" + esc(sub.negocio) + "</strong> ya tiene el plan <strong>" + p.nombre +
      "</strong> ($" + p.precio + "/mes, precio de ejemplo). Método: " + esc(sub.metodo) + ".";
  }

  function promosDeLaSemana(fecha) {
    var l = lunesDe(fecha);
    return propias().filter(function (p) { return lunesDe(p.fecha) === l; });
  }

  function dibujarMapaNegocio() {
    var sub = get(K.sub), p = PLANES[sub.plan], u = sub.ubicacion;
    var otros = EJEMPLOS.map(function (e) { return { x: e.x, y: e.y, alcance: PLANES[e.plan].alcance, plan: e.plan, nombre: e.local, off: true }; });
    dibujarMapa($("mapaNegocio"), {
      centro: Math.hypot(u.x, u.y) > 300 ? u : { x: 0, y: 0 },
      locales: otros.concat([{ x: u.x, y: u.y, alcance: p.alcance, plan: sub.plan, nombre: sub.negocio || "Tu cafetería" }]),
      yo: null
    });
  }

  function verPanel() {
    var sub = get(K.sub), p = PLANES[sub.plan];
    if (!sub.ubicacion) { sub.ubicacion = { x: -40, y: -60 }; set(K.sub, sub); }
    $("panelPlan").innerHTML = "<strong>" + esc(sub.negocio) + "</strong><br>Plan " + p.nombre + " · avisa a las personas a " + p.alcance + " m de tu cafetería";
    if (!$("pLocal").value) $("pLocal").value = sub.negocio;
    if (!$("pFecha").value) $("pFecha").value = hoy();
    $("pFecha").min = hoy();
    dibujarMapaNegocio();
    $("ubicEstado").textContent = "Ubicación guardada" + (Math.hypot(sub.ubicacion.x, sub.ubicacion.y) > 1000
      ? " (a " + metros(Math.hypot(sub.ubicacion.x, sub.ubicacion.y)) + " del Parque Central)." : ".");

    var semana = promosDeLaSemana($("pFecha").value || hoy()), usadas = semana.length, lleno = usadas >= p.promosSemana;
    $("panelLimite").textContent = "Semana del " + diaTxt(lunesDe($("pFecha").value)).replace("Hoy", "lunes") + " al " + diaTxt(domingoDe($("pFecha").value)) +
      ": " + usadas + " de " + p.promosSemana + (p.promosSemana === 1 ? " promoción" : " promociones") +
      (lleno ? " · Llegaste al límite semanal de tu plan." : "");
    $("panelLimite").classList.toggle("full", lleno);
    $("btnPublicar").disabled = lleno;
    $("btnPublicar").textContent = lleno ? "Límite semanal alcanzado" : "Publicar promoción";

    $("btnIA").classList.toggle("hidden", !p.ia);
    $("iaBloqueo").classList.toggle("hidden", p.ia);
    if (!p.ia) $("iaNota").classList.add("hidden");
    $("wrapProgramar").classList.toggle("hidden", !p.programar);
    $("progBloqueo").classList.toggle("hidden", p.programar);
    $("soporte").classList.toggle("hidden", !p.soporte);
    $("promoError").classList.add("hidden");

    var stats = get(K.stats, {}), lunesHoy = lunesDe(hoy());
    var mias = propias().filter(function (m) { return m.fecha >= lunesHoy; }).sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
    $("misPromos").innerHTML = mias.length ? mias.map(function (m) {
      var esHoy = m.fecha === hoy(), st = esHoy ? estado(m) : (m.fecha < hoy() ? "caducada" : "proxima");
      var stTxt = esHoy && !publicada(m) && st !== "caducada" ? "Programada" : (esHoy ? ETQ[st] : m.fecha < hoy() ? "Pasada" : "Próxima");
      var s = stats[m.id] || {};
      return '<div class="mine"><div class="mine-top"><strong>' + esc(m.oferta) + '</strong>' +
        '<span class="estado ' + st + '">' + stTxt + "</span></div>" +
        "<span>" + diaTxt(m.fecha) + " · " + m.inicio + "–" + m.fin + " · código " + m.codigo + "</span>" +
        '<span class="hint">Avisa a las personas a ' + m.alcance + " m" + (m.publicar ? " · se publica a las " + m.publicar : "") + "</span>" +
        (p.estadisticas ? "<span>📊 Avisos: <strong>" + (s.avisos || 0) + "</strong> · Vistas: <strong>" + (s.vistas || 0) + "</strong> · Canjes: <strong>" + (s.canjes || 0) + "</strong></span>"
                        : '<span class="hint">Estadísticas de avisos, vistas y canjes: plan Premium.</span>') +
        '<button class="linklike" data-borrar="' + m.id + '">Eliminar</button></div>';
    }).join("") : '<p class="hint">Aún no tienes promociones esta semana.</p>';
  }
  $("pFecha").addEventListener("change", verPanel);

  $("mapaNegocio").addEventListener("click", function (e) {
    var sub = get(K.sub); sub.ubicacion = puntoEnMapa(this, e); set(K.sub, sub); verPanel();
  });
  $("btnUbicarGPS").addEventListener("click", function () {
    if (!("geolocation" in navigator)) { toast("Este navegador no permite usar la ubicación."); return; }
    $("ubicEstado").textContent = "Buscando tu ubicación… acepta el permiso.";
    navigator.geolocation.getCurrentPosition(function (pos) {
      var sub = get(K.sub); sub.ubicacion = aMetros(pos.coords.latitude, pos.coords.longitude); set(K.sub, sub);
      verPanel(); toast("Ubicación del local guardada con GPS (±" + Math.round(pos.coords.accuracy) + " m).");
    }, function (err) {
      $("ubicEstado").textContent = err.code === 1 ? "No diste permiso de ubicación." : "No se pudo obtener la ubicación.";
    }, { enableHighAccuracy: true, timeout: 20000 });
  });

  var IA_TEXTOS = [
    function (l, o) { return o ? "¡Hoy en " + l + "! " + o + ". Muestra tu código ProxiPromo en caja y aprovecha." : "¡Hoy en " + l + "! 2x1 en capuchinos. Ven con un amigo y muestra tu código en caja."; },
    function (l, o) { return o ? o + " solo por hoy en " + l + ". ¿Pasas por aquí? Estás a pasos." : "Café + postre del día a precio especial en " + l + ", solo hoy."; },
    function (l, o) { return o ? "Antojo resuelto: " + o + " en " + l + ". Válido solo hoy." : "Hora del café en " + l + ": 20% de descuento en bebidas frías mostrando tu código ProxiPromo."; }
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
    var fecha = $("pFecha").value, ini = $("pInicio").value, fin = $("pFin").value, pub = p.programar ? $("pPublicar").value : "";
    function fallo(m) { err.textContent = m; err.classList.remove("hidden"); }
    if (!fecha || fecha < hoy()) return fallo("Elige hoy o un día de esta semana en adelante.");
    if (promosDeLaSemana(fecha).length >= p.promosSemana) return fallo("Llegaste al límite de " + p.promosSemana + " promoción(es) por semana de tu plan.");
    if (mins(fin) <= mins(ini)) return fallo("La hora de fin debe ser después de la hora de inicio.");
    if (pub && mins(pub) >= mins(fin)) return fallo("La hora de publicación debe ser antes de que termine la oferta.");
    var todas = propias();
    todas.push({
      id: "m" + Date.now().toString(36), fecha: fecha, propia: true, destacado: !!p.destacado, plan: sub.plan, alcance: p.alcance,
      x: sub.ubicacion.x, y: sub.ubicacion.y, tipo: "Cafetería",
      local: $("pLocal").value.trim(), oferta: $("pOferta").value.trim(), inicio: ini, fin: fin, publicar: pub || null, codigo: codigoNuevo()
    });
    set(K.promos, todas);
    $("pOferta").value = ""; $("iaNota").classList.add("hidden"); delete $("btnIA").dataset.base;
    toast(fecha !== hoy() ? "Promoción guardada para el " + diaTxt(fecha) + "."
      : pub && mins(pub) > minsAhora() ? "Promoción programada para las " + pub + "."
      : "¡Publicada! Las personas que pasen a menos de " + p.alcance + " m recibirán el aviso.");
    verPanel();
  });

  $("misPromos").addEventListener("click", function (e) {
    var id = e.target.getAttribute("data-borrar"); if (!id) return;
    if (!confirm("¿Eliminar esta promoción?")) return;
    set(K.promos, propias().filter(function (p) { return p.id !== id; }));
    verPanel();
  });

  $("btnReset").addEventListener("click", function () {
    if (!confirm("¿Borrar suscripción, promociones, avisos y canjes de prueba de este dispositivo?")) return;
    Object.keys(K).forEach(function (k) { localStorage.removeItem(K[k]); });
    $("pLocal").value = ""; $("pagoNegocio").value = ""; $("pFecha").value = "";
    location.hash = "#inicio";
  });

  // ============================================================
  //  PERSONAS
  // ============================================================
  // Segmento: solo cafeterías. El emoji de la tarjeta se elige según la oferta.
  var filtro = "todas";
  var FILTROS = { todas: "☕ Todas", vigentes: "🟢 Vigentes ahora", destacadas: "⭐ Destacadas" };
  function emojiDe(p) {
    if (p.emoji) return p.emoji;
    var o = (p.oferta || "").toLowerCase();
    if (/torta|pastel|cheesecake|postre/.test(o)) return "🍰";
    if (/croissant|pan|empanada|sanduche|sándwich|humita|tamal/.test(o)) return "🥐";
    if (/frapp|helado|batido|smoothie|frío|frio/.test(o)) return "🥤";
    if (/galleta|brownie|cookie/.test(o)) return "🍪";
    return "☕";
  }

  function entrarPromos() {
    if (get(K.ubicOk, false)) iniciarGPS();
    estadoBotonNotif(); verLista();
  }

  var ORDEN = { vigente: 0, proxima: 1, caducada: 2 };
  var ETQ_P = { vigente: "🟢 Vigente", proxima: "⏰ Más tarde", caducada: "Terminó" };
  function tarjeta(p, d, cerca) {
    var st = estado(p);
    var aviso = !cerca && st !== "caducada" && d != null ? "Te avisamos a menos de " + p.alcance + " m · faltan " + metros(d - p.alcance) : "";
    return '<div class="pcard cat-cafe ' + st + (cerca ? " cerca" : "") + (p.destacado && st !== "caducada" ? " dest" : "") +
      '" data-id="' + p.id + '" role="button" tabindex="0">' +
      '<div class="pcard-img">' + emojiDe(p) + "</div>" +
      '<div class="pcard-body">' +
        '<div class="pcard-local"><span>' + esc(p.local) + "</span>" + (p.ejemplo ? '<span class="pill ej">Ejemplo</span>' : "") + "</div>" +
        '<div class="pcard-oferta">' + esc(p.oferta) + "</div>" +
        '<div class="pcard-meta">' +
          '<span class="pill ' + st + '">' + ETQ_P[st] + "</span>" +
          '<span class="pill hora">🕒 Válido hoy de ' + p.inicio + " a " + p.fin + "</span>" +
          (d != null ? '<span class="pill dist">📍 a ' + metros(d) + "</span>" : "") +
          (canjeado(p.id) ? '<span class="pill canj">✓ Canjeado</span>' : "") +
        "</div>" +
        (aviso ? '<div class="pcard-aviso">' + aviso + "</div>" : "") +
        (DEMO && !cerca && st !== "caducada" ? '<button class="demo-btn" data-demo="' + p.id + '">Simular que paso cerca</button>' : "") +
      "</div></div>";
  }

  function ordenar(a, b) {
    if (!!b.p.destacado !== !!a.p.destacado) return b.p.destacado ? 1 : -1;
    var ea = ORDEN[estado(a.p)], eb = ORDEN[estado(b.p)];
    if (ea !== eb) return ea - eb;
    if (a.d != null && b.d != null) return a.d - b.d;
    return mins(a.p.inicio) - mins(b.p.inicio);
  }

  function verLista() {
    if (vistaActual !== "promos") return;
    var todas = promosDeHoy().filter(publicada);
    $("cats").innerHTML = Object.keys(FILTROS).map(function (f) {
      return '<button class="cat' + (f === filtro ? " on" : "") + '" data-cat="' + f + '">' + FILTROS[f] + "</button>";
    }).join("");

    var activo = yo != null, buscando = gpsWatch != null && !activo;
    $("ubicPill").textContent = activo ? "📍 Ubicación activa" + (yo.precision ? " · ±" + Math.round(yo.precision) + " m" : "")
      : buscando ? "📍 Buscando tu ubicación…" : "📍 Activar ubicación";
    $("ubicPill").classList.toggle("ok", activo);
    $("activarCard").classList.toggle("hidden", activo || buscando);
    var lejosCentro = activo ? Math.hypot(yo.x, yo.y) : 0;
    var txt = gpsError ? gpsInfo : (lejosCentro > 2000 ? "Estás a " + metros(lejosCentro) + " del centro de Loja. Te avisaremos cuando pases cerca de una cafetería con promo." : "");
    $("ubicTexto").textContent = txt; $("ubicTexto").classList.toggle("hidden", !txt);

    var conD = todas.filter(function (p) { return filtro === "todas" || (filtro === "vigentes" ? estado(p) === "vigente" : !!p.destacado); })
                    .map(function (p) { return { p: p, d: activo ? dist(yo, p) : null }; });
    var term = conD.filter(function (o) { return estado(o.p) === "caducada"; });
    var act = conD.filter(function (o) { return estado(o.p) !== "caducada"; });
    function esCerca(o) { return (o.d != null && o.d <= o.p.alcance) || avisado(o.p.id); }
    var cerca = act.filter(esCerca).sort(ordenar);
    var resto = act.filter(function (o) { return !esCerca(o); }).sort(ordenar);

    $("secCerca").classList.toggle("hidden", !cerca.length);
    $("lista").innerHTML = cerca.map(function (o) { return tarjeta(o.p, o.d, true); }).join("");
    $("tituloMas").textContent = cerca.length ? "Más promos de hoy" : "Promos de hoy";
    $("listaLejos").innerHTML = resto.map(function (o) { return tarjeta(o.p, o.d, false); }).join("") ||
      '<p class="empty">No hay más promos activas hoy' + (filtro !== "todas" ? " con este filtro" : "") + ".</p>";
    $("secTerminadas").classList.toggle("hidden", !term.length);
    $("listaTerminadas").innerHTML = term.map(function (o) { return tarjeta(o.p, o.d, false); }).join("");
    clearInterval(listaId); listaId = setInterval(verLista, 30000);
  }

  $("cats").addEventListener("click", function (e) {
    var b = e.target.closest("[data-cat]"); if (!b) return;
    filtro = b.dataset.cat; verLista();
  });
  $("ubicPill").addEventListener("click", activarTodo);
  $("btnActivar").addEventListener("click", activarTodo);

  function abrirPromo(id) {
    var p = buscar(id); if (!p) return;
    if (estado(p) === "caducada") { toast("Esta promo ya terminó (era válida de " + p.inicio + " a " + p.fin + ")."); return; }
    if (!avisado(id) && (!yo || dist(yo, p) > p.alcance)) {
      toast(yo ? "Acércate a menos de " + p.alcance + " m de " + p.local + " y te llegará tu código." : "Activa tu ubicación: cuando pases cerca de " + p.local + " te llegará tu código.");
      return;
    }
    location.hash = "#codigo/" + id;
  }
  $("promosScroll").addEventListener("click", function (e) {
    var demo = e.target.closest("[data-demo]");
    if (demo) { var p = buscar(demo.dataset.demo); moverA({ x: p.x, y: p.y + Math.min(p.alcance * 0.6, 60) }); return; }
    var c = e.target.closest(".pcard"); if (c) abrirPromo(c.dataset.id);
  });

  function verCodigo(id) {
    var p = buscar(id); if (!p) { location.hash = "#promos"; return; }
    sumarStat(id, "vistas");
    $("cEmoji").textContent = emojiDe(p);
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
      marcarDelDia(K.canjes, id); sumarStat(id, "canjes");
      location.hash = "#canjeado/" + id;
    };
  }

  function verCanjeado(id) {
    var p = buscar(id); if (!p) { location.hash = "#promos"; return; }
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
