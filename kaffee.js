/* ═══════════════════════════════════════════════════
   kaffee.js – Siebträger per Home-Assistant-Webhook (07.12.2026)

   Ein Knopf „☕ Siebträger an“ ruft auf dem Heimserver (nur im Tailnet
   erreichbar) einen Home-Assistant-Webhook auf. Die App hat dafür nur
   dieses eine Recht: die Webhook-ID. Was dann passiert (Steckdose an,
   Auto-Aus nach 90 min, Push „☕ Siebträger heizt, bereit ca. HH:MM“,
   „Kaffee bereit“), entscheidet Home Assistant selbst.

   - Webhook-ID ist ein Geheimnis: einmal unter Log › DATEN ›
     „Export, Erinnerungen & Siebträger“ eintragen. Liegt NUR auf dem
     Gerät unter localStorage "tl-ha-kaffee", nicht in sync.js/DATA_KEYS
     (also nicht im Backup) und nie im Code – wie tl-ak (label.js).
   - Anfrage: POST mit mode "no-cors" und Content-Type text/plain (kein
     Preflight, der Heimserver braucht keine CORS-Kopfzeilen). Die
     Antwort ist dadurch undurchsichtig: Die App sieht nur „Netz ging“
     („Gesendet“) oder „Netzfehler“ („Heimserver nicht erreichbar“,
     z. B. Tailscale aus). Zeitlimit 8 s.
   - Die Aktion steht doppelt in der Anfrage: im Text {"aktion":"an"}
     und als ?aktion=an. Hintergrund: Home Assistant füllt trigger.json
     nur bei Content-Type …json, den no-cors nicht erlaubt; trigger.query
     kommt immer an.
   - Chrome fragt beim ersten Aufruf evtl. nach „Geräten im lokalen
     Netzwerk“ – erlauben.

   Knöpfe: Karte in Log › DATEN (an, aus, ID ändern/löschen) und in der
   Trainingsabschluss-Zusammenfassung von heute (abschluss.js ruft
   tlKaffee.knopf()).
   ═══════════════════════════════════════════════════ */
(function () {
"use strict";

var KEY = "tl-ha-kaffee";
var BASE = "https://heraklit.tail026f4a.ts.net:8443/api/webhook/";
var LIMIT_MS = 8000;
var sperre = false;

function flash(t) { if (typeof window.showFlash === "function") window.showFlash(t); }
function id() { try { return localStorage.getItem(KEY) || ""; } catch (e) { return ""; } }

/* ─── Webhook-ID ──────────────────────────────────── */
function einrichten() {
  if (!window.tlAsk) return Promise.resolve(null);
  var hat = !!id();
  return window.tlAsk.form({
    title: "Siebträger",
    text: "Webhook-ID aus Home Assistant (Automation › Auslöser Webhook).\nSie bleibt nur auf diesem Handy und geht nicht ins Backup." +
      (hat ? "\nLeer lassen = unverändert." : ""),
    ok: "Speichern",
    fields: [{ key: "id", label: "Webhook-ID", type: "password", placeholder: hat ? "••••••••" : "z. B. siebtraeger_…" }]
  }).then(function (r) {
    if (!r) return null;
    var v = String(r.id || "").trim();
    if (!v) return hat ? id() : null;
    if (!/^[A-Za-z0-9_-]{6,}$/.test(v)) { flash("Ungültige Webhook-ID (nur Buchstaben, Ziffern, - und _)"); return null; }
    localStorage.setItem(KEY, v);
    render();
    flash("Webhook-ID gespeichert");
    return v;
  });
}

function vergessen() {
  if (!id() || !window.tlAsk) return;
  window.tlAsk.confirm({ title: "Webhook-ID löschen?", text: "Danach ist der Siebträger-Knopf ohne Funktion, bis du sie neu einträgst.", ok: "Löschen", danger: true })
    .then(function (ja) { if (ja) { localStorage.removeItem(KEY); render(); flash("Webhook-ID gelöscht"); } });
}

/* ─── Senden ──────────────────────────────────────── */
function senden(aktion) {
  if (sperre) return;
  var w = id();
  if (!w) { einrichten().then(function (v) { if (v) senden(aktion); }); return; }
  sperre = true;
  var ctl = typeof AbortController === "function" ? new AbortController() : null;
  var t = setTimeout(function () { if (ctl) ctl.abort(); }, LIMIT_MS);
  fetch(BASE + encodeURIComponent(w) + "?aktion=" + aktion, {
    method: "POST", mode: "no-cors", cache: "no-store",
    headers: { "Content-Type": "text/plain" },
    body: JSON.stringify({ aktion: aktion }),
    signal: ctl ? ctl.signal : undefined
  }).then(function () {
    flash(aktion === "an" ? "☕ Gesendet – Rückmeldung kommt als Push" : "Gesendet: Siebträger aus");
  }, function () {
    flash("Heimserver nicht erreichbar – Tailscale an?");
  }).then(function () {
    clearTimeout(t);
    setTimeout(function () { sperre = false; }, 2000);   // kein Doppel-Tipp
  });
}

/* ─── Knopf für andere Module (abschluss.js) ─────── */
function knopf(cls) {
  return '<button type="button" class="' + (cls || "fbtn") + '" onclick="tlKaffee.an()">☕ Siebträger an</button>';
}

/* ─── Karte in Log › DATEN ───────────────────────── */
function render() {
  var s = document.getElementById("kf-status");
  if (s) s.innerHTML = "<b>Siebträger</b> (Home Assistant, nur im Tailnet) · " + (id() ? "Webhook-ID eingetragen ✓" : "noch keine Webhook-ID");
  var c = document.getElementById("kf-cfg");
  if (c) c.textContent = id() ? "⚙︎ ID ändern" : "⚙︎ Webhook-ID";
  var d = document.getElementById("kf-del");
  if (d) d.hidden = !id();
}

function mount() {
  var view = document.getElementById("view-log");
  if (!view) return;
  var box = document.getElementById("kf-box");
  if (!box) {
    box = document.createElement("div");
    box.className = "wnote";
    box.id = "kf-box";
    box.innerHTML =
      '<div id="kf-status" style="margin-bottom:10px"></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button type="button" class="fbtn" onclick="tlKaffee.an()">☕ Siebträger an</button>' +
        '<button type="button" class="fbtn" onclick="tlKaffee.aus()">Aus</button>' +
        '<button type="button" class="fbtn" id="kf-cfg" onclick="tlKaffee.einrichten()"></button>' +
        '<button type="button" class="fbtn" id="kf-del" onclick="tlKaffee.vergessen()">Löschen</button>' +
      "</div>";
  }
  /* unter die Erinnerungen im aufklappbaren DATEN-Bereich (logkarten.js) */
  var xin = document.querySelector("#lk-daten .lk-xin");
  var ziel = xin || view;
  if (box.parentNode !== ziel || ziel.lastElementChild !== box) ziel.appendChild(box);
  render();
}

function init() {
  mount();
  document.addEventListener("tl:view", function (e) { if (e.detail.view === "log") setTimeout(mount, 0); });
}

window.tlKaffee = { an: function () { senden("an"); }, aus: function () { senden("aus"); },
                    einrichten: einrichten, vergessen: vergessen, knopf: knopf,
                    hatId: function () { return !!id(); } };

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
