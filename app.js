(function () {
  "use strict";
  var CFG = window.PROXI_CONFIG;

  // ---------- Rellenar textos desde config.js ----------
  document.querySelectorAll("[data-cfg]").forEach(function (el) {
    el.textContent = CFG[el.getAttribute("data-cfg")];
  });
  document.querySelectorAll("[data-cfg-show]").forEach(function (el) {
    if (!CFG[el.getAttribute("data-cfg-show")]) el.style.display = "none";
  });

  // ---------- Navegación entre pantallas ----------
  var current = "screen-chat";
  function show(id) {
    document.querySelectorAll(".screen").forEach(function (s) {
      s.classList.toggle("active", s.id === id);
    });
    current = id;
    if (id === "screen-code") startTimer(); else stopTimer();
  }

  // ---------- Reloj simulado ----------
  // La prueba plantea "Son las 9 a. m.": el reloj del prototipo arranca a las
  // 9:00 al abrir la página (o al iniciar un intento) y avanza en tiempo real,
  // sin importar la hora real a la que se haga la prueba.
  function pad(n) { return String(n).padStart(2, "0"); }
  var SIM_START_MIN = 9 * 60;
  var simT0 = Date.now();
  function simNowMs() { return SIM_START_MIN * 60000 + (Date.now() - simT0); }
  function minutesOf(hhmm) { var p = hhmm.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function tickClock() {
    var m = Math.floor(simNowMs() / 60000);
    document.getElementById("statusTime").textContent = Math.floor(m / 60) + ":" + pad(m % 60);
  }
  tickClock();
  setInterval(tickClock, 5000);

  // ---------- Contador de tiempo restante (hasta la hora de fin) ----------
  var timerId = null;
  function fmt(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    return pad(Math.floor(s / 3600)) + ":" + pad(Math.floor((s % 3600) / 60)) + ":" + pad(s % 60);
  }
  function renderTimer() {
    document.getElementById("timerLabel").textContent = "Tiempo restante de la oferta";
    document.getElementById("timerValue").textContent = fmt(minutesOf(CFG.horaFin) * 60000 - simNowMs());
  }
  function startTimer() { renderTimer(); stopTimer(); timerId = setInterval(renderTimer, 1000); }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

  // ---------- Botones ----------
  document.getElementById("btnVerCodigo").addEventListener("click", function () {
    obsEvent("llego_al_codigo", "boton-ver-mi-codigo");
    show("screen-code");
  });
  document.getElementById("btnVolverChat").addEventListener("click", function () { show("screen-chat"); });
  document.getElementById("btnYaMostre").addEventListener("click", function () {
    obsEvent("canje_confirmado", "boton-ya-lo-mostre");
    show("screen-done");
  });
  document.getElementById("btnVolverInicio").addEventListener("click", function () { show("screen-chat"); });

  // ============================================================
  //  MODO OBSERVADOR  (index.html?observador=1)
  //  Guarda en localStorage de ESTE dispositivo. Empieza vacío.
  // ============================================================
  var OBS = new URLSearchParams(location.search).get("observador") === "1";
  var KEY = "proxipromo_observador_v1";
  var session = null; // { id, participante, companero, inicio, llegoMs }

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
  function save(rows) { localStorage.setItem(KEY, JSON.stringify(rows)); }

  function obsEvent(evento, elemento) {
    if (!OBS || !session) return;
    var ms = Date.now() - session.inicio;
    var rows = load();
    rows.push({
      sesion: session.id,
      participante: session.participante,
      companero_simulando: session.companero ? "si" : "no",
      fecha_hora: new Date().toISOString(),
      pantalla: current.replace("screen-", ""),
      evento: evento,
      elemento: elemento,
      ms_desde_inicio: ms,
      segundos_desde_inicio: (ms / 1000).toFixed(1)
    });
    save(rows);
    if (evento === "llego_al_codigo" && session.llegoMs == null) session.llegoMs = ms;
    renderObs();
  }

  if (OBS) {
    var box = document.getElementById("observer"), panel = document.getElementById("obsPanel");
    box.classList.remove("hidden");

    document.getElementById("obsToggle").addEventListener("click", function () {
      panel.classList.toggle("hidden");
      renderObs();
    });

    document.getElementById("obsIniciar").addEventListener("click", function () {
      session = {
        id: "S" + Date.now().toString(36).toUpperCase(),
        participante: document.getElementById("obsParticipante").value,
        companero: document.getElementById("obsCompanero").checked,
        inicio: Date.now(),
        llegoMs: null
      };
      simT0 = Date.now(); tickClock();
      show("screen-chat");
      obsEvent("inicio_intento", "-");
    });

    document.getElementById("obsCsv").addEventListener("click", function () {
      var rows = load();
      if (!rows.length) { alert("Aún no hay datos registrados."); return; }
      var cols = Object.keys(rows[0]);
      var esc = function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; };
      var csv = [cols.join(",")].concat(rows.map(function (r) {
        return cols.map(function (c) { return esc(r[c]); }).join(",");
      })).join("\n");
      var blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "proxipromo_observaciones.csv";
      document.body.appendChild(a); a.click(); a.remove();
    });

    document.getElementById("obsBorrar").addEventListener("click", function () {
      if (confirm("¿Borrar todos los registros de este dispositivo? No se puede deshacer.")) {
        localStorage.removeItem(KEY); session = null; renderObs();
      }
    });

    // Registrar cada toque del participante (fuera del panel)
    document.addEventListener("click", function (e) {
      if (box.contains(e.target)) return;
      var t = e.target.closest("[data-track]");
      var name = t ? t.getAttribute("data-track")
                   : (e.target.tagName.toLowerCase() + (e.target.className ? "." + String(e.target.className).split(" ")[0] : ""));
      obsEvent("toque", name);
    }, true);
  }

  // Para tomar capturas: index.html?pantalla=codigo | canje
  var pant = new URLSearchParams(location.search).get("pantalla");
  if (pant === "codigo") show("screen-code");
  if (pant === "canje") show("screen-done");

  function renderObs() {
    if (!OBS) return;
    var estado = document.getElementById("obsEstado");
    estado.textContent = session
      ? "En curso: " + session.participante + (session.companero ? " (compañero simulando)" : "") +
        (session.llegoMs != null ? " · llegó al código en " + (session.llegoMs / 1000).toFixed(1) + " s" : " · aún no llega al código")
      : "Sin intento en curso.";

    var rows = load(), by = {};
    rows.forEach(function (r) {
      var s = by[r.sesion] || (by[r.sesion] = { p: r.participante, c: r.companero_simulando, toques: 0, llego: "", canje: "" });
      if (r.evento === "toque") s.toques++;
      if (r.evento === "llego_al_codigo" && !s.llego) s.llego = r.segundos_desde_inicio + " s";
      if (r.evento === "canje_confirmado" && !s.canje) s.canje = r.segundos_desde_inicio + " s";
    });
    var ids = Object.keys(by);
    document.getElementById("obsResumen").innerHTML = ids.length
      ? "<table><tr><th>Participante</th><th>Comp.</th><th>Toques</th><th>Código</th><th>Canje</th></tr>" +
        ids.map(function (k) { var s = by[k];
          return "<tr><td>" + s.p + "</td><td>" + s.c + "</td><td>" + s.toques + "</td><td>" + (s.llego || "—") + "</td><td>" + (s.canje || "—") + "</td></tr>";
        }).join("") + "</table>"
      : "<p>Sin registros todavía.</p>";
  }
})();
