(function () {
  "use strict";
  // Modelo: los ESTUDIANTES usan la app gratis; los NEGOCIOS pagan un plan.
  // Cuando el estudiante entra en el radio del plan de un local, le llega la promo.
  var PLANES = window.PROXI_PLANES, EJEMPLOS = window.PROXI_EJEMPLOS, MAPA = window.PROXI_MAPA, RUTA = window.PROXI_RUTA;
  var K = { sub: "pp_suscripcion", promos: "pp_promos", canjes: "pp_canjes", stats: "pp_stats", avisos: "pp_avisos", modo: "pp_modo" };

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
  //  UBICACIÓN DEL ESTUDIANTE: simulador o GPS real
  // ============================================================
  var yo = { x: RUTA[0][0], y: RUTA[0][1] }, modo = get(K.modo, "sim"), gpsWatch = null, gpsInfo = "";
  var caminando = null, rutaPos = 0; // rutaPos = metros recorridos

  function puntoRuta(d) {
    for (var i = 1; i < RUTA.length; i++) {
      var a = { x: RUTA[i - 1][0], y: RUTA[i - 1][1] }, b = { x: RUTA[i][0], y: RUTA[i][1] }, L = dist(a, b);
      if (d <= L) return { x: a.x + (b.x - a.x) * d / L, y: a.y + (b.y - a.y) * d / L };
      d -= L;
    }
    return null;
  }
  function caminar() {
    if (caminando) { pararCaminata(); return; }
    if (!puntoRuta(rutaPos + 1)) rutaPos = 0;
    $("btnCaminar").textContent = "⏸ Pausar";
    caminando = setInterval(function () {
      rutaPos += 6; // ~30 m/s (acelerado para la demo)
      var p = puntoRuta(rutaPos);
      if (!p) { pararCaminata(); toast("Fin del recorrido. Toca el mapa o vuelve a caminar."); return; }
      moverA(p);
    }, 200);
  }
  function pararCaminata() { clearInterval(caminando); caminando = null; $("btnCaminar").textContent = "▶ Caminar"; }

  function moverA(p) { yo = p; revisarCercania(); if (vistaActual === "estudiante") verLista(); }

  function ponerModo(m) {
    modo = m; set(K.modo, m); pararCaminata();
    if (gpsWatch != null) { navigator.geolocation.clearWatch(gpsWatch); gpsWatch = null; }
    if (m === "gps") {
      if (!("geolocation" in navigator)) { gpsInfo = "Este navegador no permite usar la ubicación."; verLista(); return; }
      gpsInfo = "Buscando tu ubicación… acepta el permiso de ubicación.";
      gpsWatch = navigator.geolocation.watchPosition(function (pos) {
        var p = aMetros(pos.coords.latitude, pos.coords.longitude);
        p.precision = pos.coords.accuracy;
        gpsInfo = "GPS activo · precisión ±" + Math.round(pos.coords.accuracy) + " m";
        moverA(p);
      }, function (err) {
        gpsInfo = err.code === 1 ? "No diste permiso de ubicación. Actívalo en el navegador o usa el simulador." : "No se pudo obtener la ubicación (" + err.message + ").";
        verLista();
      }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    }
    verLista();
  }

  // ============================================================
  //  NOTIFICACIÓN POR CERCANÍA
  // ============================================================
  function revisarCercania() {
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
    var texto = p.oferta + " · " + (st === "vigente" ? "Válido hoy de " + p.inicio + " a " + p.fin : "Hoy desde las " + p.inicio + " hasta las " + p.fin);
    $("notifTitulo").textContent = titulo; $("notifTexto").textContent = texto;
    notifId = p.id;
    $("notif").classList.remove("hidden");
    clearTimeout(notifTimer); notifTimer = setTimeout(function () { $("notif").classList.add("hidden"); }, 9000);
    if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
    if (caminando) pararCaminata(); // pausa la caminata para que se vea el aviso
    // Notificación del sistema (si se dio permiso)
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
    var b = $("btnNotif");
    if (!("Notification" in window)) { b.textContent = "🔔 Avisos en la app"; b.classList.add("on"); return; }
    var ok = Notification.permission === "granted";
    b.classList.toggle("on", ok);
    b.textContent = ok ? "🔔 Avisos activos" : Notification.permission === "denied" ? "🔕 Avisos bloqueados" : "🔔 Activar avisos";
  }
  $("btnNotif").addEventListener("click", function () {
    if (!("Notification" in window)) { toast("Este navegador solo muestra los avisos dentro de la app. En iPhone, instala la app primero."); return; }
    if (Notification.permission === "denied") { toast("Los avisos están bloqueados. Actívalos en la configuración del navegador."); return; }
    Notification.requestPermission().then(estadoBotonNotif);
  });

  // ---------- Router por hash ----------
  var timerId = null, listaId = null, vistaActual = "inicio";
  function ir() {
    var h = (location.hash || "#inicio").slice(1).split("/");
    var vista = h[0], arg = h[1];
    clearInterval(timerId); clearInterval(listaId);
    if (vista === "panel" && !get(K.sub)) { location.hash = "#negocio"; return; }
    var el = $("v-" + vista) ? vista : "inicio";
    if (el !== "estudiante" && el !== "codigo" && el !== "canjeado") pararCaminata();
    vistaActual = el;
    document.querySelectorAll(".screen").forEach(function (s) { s.classList.toggle("active", s.id === "v-" + el); });
    var render = { negocio: verPlanes, pago: verPago, confirmado: verConfirmado, panel: verPanel, estudiante: entrarEstudiante, codigo: verCodigo, canjeado: verCanjeado }[el];
    if (render) render(arg);
    var sc = document.querySelector("#v-" + el + " .scroll"); if (sc && el !== "estudiante") sc.scrollTop = 0;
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
      p.promosSemana + (p.promosSemana === 1 ? " promoción" : " promociones") + " por semana · avisa a estudiantes a " + p.alcance + " m";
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
      locales: otros.concat([{ x: u.x, y: u.y, alcance: p.alcance, plan: sub.plan, nombre: sub.negocio || "Tu local" }]),
      yo: null
    });
  }

  function verPanel() {
    var sub = get(K.sub), p = PLANES[sub.plan];
    if (!sub.ubicacion) { sub.ubicacion = { x: -40, y: -60 }; set(K.sub, sub); }
    $("panelPlan").innerHTML = "<strong>" + esc(sub.negocio) + "</strong><br>Plan " + p.nombre + " · avisa a estudiantes a " + p.alcance + " m de tu local";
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
        '<span class="hint">Avisa a estudiantes a ' + m.alcance + " m" + (m.publicar ? " · se publica a las " + m.publicar : "") + "</span>" +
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
    function (l, o) { return o ? "¡Hoy en " + l + "! " + o + ". Muestra tu código ProxiPromo en caja y aprovecha." : "¡Hoy en " + l + "! 2x1 en tu bebida favorita. Ven con un amigo y muestra tu código en caja."; },
    function (l, o) { return o ? o + " solo por hoy en " + l + ". ¿Pausa entre clases? Estás a pasos." : "Combo estudiante en " + l + ": bebida + snack a precio especial solo hoy."; },
    function (l, o) { return o ? "Antojo resuelto: " + o + " en " + l + ". Válido solo hoy." : "Happy hour en " + l + ": 20% de descuento mostrando tu código ProxiPromo."; }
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
      x: sub.ubicacion.x, y: sub.ubicacion.y,
      local: $("pLocal").value.trim(), oferta: $("pOferta").value.trim(), inicio: ini, fin: fin, publicar: pub || null, codigo: codigoNuevo()
    });
    set(K.promos, todas);
    $("pOferta").value = ""; $("iaNota").classList.add("hidden"); delete $("btnIA").dataset.base;
    toast(fecha !== hoy() ? "Promoción guardada para el " + diaTxt(fecha) + "."
      : pub && mins(pub) > minsAhora() ? "Promoción programada para las " + pub + "."
      : "¡Publicada! Los estudiantes que pasen a menos de " + p.alcance + " m recibirán el aviso.");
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
  //  ESTUDIANTES
  // ============================================================
  function entrarEstudiante() {
    if (modo === "gps" && gpsWatch == null) ponerModo("gps"); else verLista();
    estadoBotonNotif();
    revisarCercania();
  }

  var ORDEN = { vigente: 0, proxima: 1, caducada: 2 };
  function tarjeta(p, d, cerca) {
    var st = estado(p);
    return '<button class="promo ' + st + (cerca ? "" : " lejos") + (p.destacado && st !== "caducada" && cerca ? " dest" : "") + '" data-id="' + p.id + '">' +
      '<div class="promo-top"><span class="promo-local">' + esc(p.local) + '</span>' +
      '<span class="estado ' + st + '">' + ETQ[st] + "</span></div>" +
      '<div class="promo-oferta">' + esc(p.oferta) + "</div>" +
      '<div class="promo-hours">🕒 Válido hoy de ' + p.inicio + " a " + p.fin + "</div>" +
      '<div class="promo-meta">📍 a ' + metros(d) +
      (p.ejemplo ? ' <span class="badge">Ejemplo</span>' : ' <span class="badge mia">Nueva</span>') +
      (p.destacado ? ' <span class="badge dest">⭐ Destacado</span>' : "") +
      (canjeado(p.id) ? ' <span class="badge canj">Canjeado</span>' : "") + "</div>" +
      (cerca ? "" : '<div class="promo-aviso">' + (st === "caducada" ? "Esta promo ya terminó por hoy." : "Te avisamos cuando estés a menos de " + p.alcance + " m (faltan " + metros(d - p.alcance) + ")") + "</div>") +
      "</button>";
  }
  function verLista() {
    if (vistaActual !== "estudiante") return;
    document.querySelectorAll("[data-modo]").forEach(function (c) { c.classList.toggle("on", c.dataset.modo === modo); });
    $("simControles").classList.toggle("hidden", modo !== "sim");
    var todas = promosDeHoy().filter(publicada);
    dibujarMapa($("mapaEstudiante"), {
      centro: modo === "gps" && Math.hypot(yo.x, yo.y) > 300 ? yo : { x: 0, y: 0 },
      locales: todas.map(function (p) { return { x: p.x, y: p.y, alcance: p.alcance, plan: p.plan, nombre: p.local, off: estado(p) === "caducada" }; }),
      yo: yo
    });
    var lejosCentro = Math.hypot(yo.x, yo.y);
    $("ubicTexto").textContent = modo === "sim"
      ? "Simulador: toca el mapa para moverte o pulsa Caminar. Los círculos son el radio del plan de cada local."
      : gpsInfo + (lejosCentro > 1000 ? " · Estás a " + metros(lejosCentro) + " de los locales de ejemplo (centro de Loja). Para probar con GPS, ubica tu local en 'Soy negocio' con el GPS." : "");

    var conD = todas.map(function (p) { return { p: p, d: dist(yo, p) }; });
    function ordenar(a, b) {
      var ea = estado(a.p), eb = estado(b.p);
      if ((ea === "caducada") !== (eb === "caducada")) return ea === "caducada" ? 1 : -1;
      if (!!b.p.destacado !== !!a.p.destacado) return b.p.destacado ? 1 : -1;
      return ORDEN[ea] - ORDEN[eb] || a.d - b.d;
    }
    var cerca = conD.filter(function (o) { return o.d <= o.p.alcance || avisado(o.p.id); }).sort(ordenar);
    var lejos = conD.filter(function (o) { return !(o.d <= o.p.alcance || avisado(o.p.id)); }).sort(function (a, b) {
      var ca = estado(a.p) === "caducada", cb = estado(b.p) === "caducada";
      return ca !== cb ? (ca ? 1 : -1) : (a.d - a.p.alcance) - (b.d - b.p.alcance);
    });
    $("lista").innerHTML = cerca.length ? cerca.map(function (o) { return tarjeta(o.p, o.d, true); }).join("")
      : '<p class="empty">Todavía no estás cerca de ningún local. Camina (o usa el simulador) y te avisamos.</p>';
    $("listaLejos").innerHTML = lejos.map(function (o) { return tarjeta(o.p, o.d, false); }).join("") || '<p class="hint">—</p>';
    clearInterval(listaId); listaId = setInterval(verLista, 30000);
  }
  document.querySelector(".filters").addEventListener("click", function (e) {
    var m = e.target.getAttribute("data-modo"); if (m) ponerModo(m);
  });
  $("mapaEstudiante").addEventListener("click", function (e) {
    if (modo !== "sim") { toast("Estás usando el GPS real. Cambia a Simulador para moverte tocando el mapa."); return; }
    pararCaminata(); moverA(puntoEnMapa(this, e));
  });
  $("btnCaminar").addEventListener("click", caminar);
  $("btnReiniciarAvisos").addEventListener("click", function () {
    var o = get(K.avisos, {}); delete o[hoy()]; set(K.avisos, o);
    pararCaminata(); rutaPos = 0; moverA({ x: RUTA[0][0], y: RUTA[0][1] });
    toast("Avisos reiniciados. Vuelve a caminar para recibirlos.");
  });

  function abrirPromo(id) {
    var p = buscar(id); if (!p) return;
    if (estado(p) === "caducada") { toast("Esta promoción ya caducó (era válida de " + p.inicio + " a " + p.fin + ")."); return; }
    if (!avisado(id) && dist(yo, p) > p.alcance) { toast("Acércate a menos de " + p.alcance + " m de " + p.local + " para recibir el código."); return; }
    location.hash = "#codigo/" + id;
  }
  $("lista").addEventListener("click", function (e) { var b = e.target.closest(".promo"); if (b) abrirPromo(b.dataset.id); });
  $("listaLejos").addEventListener("click", function (e) { var b = e.target.closest(".promo"); if (b) abrirPromo(b.dataset.id); });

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
      marcarDelDia(K.canjes, id); sumarStat(id, "canjes");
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
