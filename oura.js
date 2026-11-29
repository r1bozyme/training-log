/* ═══════════════════════════════════════════════════
   oura.js – Oura-Ring, Körper → Tracker (05.11.2026)

   Liest oura/data.json aus dem privaten Daten-Repo (geschrieben vom
   Workflow "oura" in training-log-data, 2x täglich + nach jedem
   reminders-Lauf). Kein eigenes Token in der App: der Abruf läuft
   über window.tlSync.get, also mit dem Backup-Token aus sync.js.

   MODUS (data.mode, gesetzt von oura/fetch.js)
     sandbox → nur Vorschau mit Testdaten, NICHTS wird gespeichert.
     live    → Werte wandern in tl-d: steps, sleepMin, rhr, hrv, ready
               (Readiness) und sscore (Schlaf-Score). Damit laufen sie
               über sync.js ins Backup und in export.csv.

   16.11.: Google Health (ghealth.js) ist entfernt. Die Ansicht "health"
   (Körper → Tracker) legt jetzt diese Datei an; die alten Schlüssel
   tl-ghc/tl-ght/tl-ghs werden beim Start gelöscht. Schritte vor dem
   05.11. in tl-d stammen noch vom Handy über Google Health.

   Definitionen (Oura):
     sleepMin = total_sleep_duration des Hauptschlafs (Aufwachtag)
     rhr      = niedrigster Nachtpuls (Ouras "Ruhepuls")
     hrv      = Ø rMSSD der Nacht in ms
   Readiness/HRV-Einordnung brauchen bei Oura ca. 2 Wochen Basislinie.

   Unten rechts "In Oura öffnen ↗" (05.11.): Android-Intent auf com.ouraring.oura.

   KARTEN (16.11.): je Wert eine Karte im Aufbau des Werte-Tabs (werte.js):
   Ø 7 Tage als Linie, Tageswerte als Punkte – gefüllt nach einem
   Trainingstag, hohl nach einem Ruhetag (Trainingstage aus tl-e; bei den
   Nachtwerten zählt das Training am Vortag, bei Schritten der Tag selbst).
   Zeitraum 1M/3M/Alles ist derselbe wie im Werte-Tab. Aufklappzustand
   unter "tlui-werte" (Zweig ou), nicht im Backup.

   SCHRITTE (18.11.): Karten und Tabelle zeigen erst ab OURA_START
   (05.11.2026) – davor lagen Handy-Schritte aus Google Health in tl-d.

   TABELLE „Letzte 7 Tage“ (26.11.): eingeklappt, Zustand unter
   "tlui-werte" (Zweig ou.tab) – die Werte stehen schon in den Karten.

   FRÜHINDIKATOR (26.11.): Karte unter den Oura-Karten kommt aus frueh.js
   (window.tlFrueh.card, liest temp/hrAvg direkt aus data.days).

   ABWEICHUNGEN (27.11.): Karte „Alles auf einen Blick“ über den Oura-Karten
   kommt aus abw.js (window.tlAbw.card, Zustand ou.abw in "tlui-werte").

   VARIANTE A (29.11.): statt sechs großer Karten eine Liste „Letzte Nacht“.
   Je Wert eine Zeile: Wert der letzten Nacht groß (Schritte: gestern),
   Status aus abw.js (schlechter/normal/besser, gleiche Regel wie der
   Streifen) und Ø 7 Tage, Mini-Verlauf 14 Tage. Antippen klappt den
   Graphen auf (Zustand ou.z in "tlui-werte", Start: alles zu); die
   Legende steht einmal oben. Frühindikator ist die letzte Zeile.
   Namen im Abweichungsstreifen springen per ouJump zur Zeile. Der Kopf
   ist eine Zeile „Live · Stand … ↻“ statt Knopf + Kacheln.

   Keys: tl-oura (letzter Stand von data.json, Cache für Offline-Start).
   ═══════════════════════════════════════════════════ */
(function () {
"use strict";

var PATH = "oura/data.json";
var DAYS = 7, CMP_DAYS = 14;
var K_CACHE = "tl-oura";
/* Absprung in die Oura-App (Android-Intent; fehlt die App → Play Store) */
/* Schema "oura" (am 05.11. auf dem Handy getestet; die Launcher-Variante blockt Chrome) */
var APP_URL = "intent://#Intent;scheme=oura;package=com.ouraring.oura;"
            + "S.browser_fallback_url=" + encodeURIComponent("https://play.google.com/store/apps/details?id=com.ouraring.oura") + ";end";
var busy = false, lastErr = "", lastFetch = 0;
var data = null;

function ls(k)       { try { return localStorage.getItem(k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
function pad(n) { return (n < 10 ? "0" : "") + n; }
function localDate(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
function num(v) { return typeof v === "number" && !isNaN(v); }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function flash(m) { if (typeof window.showFlash === "function") window.showFlash(m); }

try { data = JSON.parse(ls(K_CACHE) || "null"); } catch (e) { data = null; }

function isLive() { return !!(data && data.mode === "live"); }
function liveDays() { return isLive() && data.days ? Object.keys(data.days).length : 0; }
/* aktiv = live und schon echte Werte */
function active() { return liveDays() > 0; }

/* ─── Abruf ────────────────────────────────────── */
function syncReady() { return !!(window.tlSync && window.tlSync.ready && window.tlSync.ready()); }

function refresh(manual) {
  if (busy) return;
  if (!syncReady()) { lastErr = "Backup-Verbindung (Sync) ist nicht eingerichtet – darüber kommen die Oura-Daten."; render(); return; }
  busy = true; lastErr = ""; render();
  window.tlSync.get(PATH, { cache: "no-store", headers: { "Accept": "application/vnd.github.raw+json" } })
    .then(function (r) {
      if (r.status === 404) throw new Error("Noch keine Oura-Daten im Daten-Repo.");
      if (!r.ok) throw new Error("Oura-Daten: HTTP " + r.status);
      return r.json();
    })
    .then(function (j) {
      data = j || { days: {} };
      lsSet(K_CACHE, JSON.stringify(data));
      lastFetch = Date.now();
      if (isLive()) store();
      if (manual) flash("Oura aktualisiert ✓");
    })
    .catch(function (e) { lastErr = (e && e.message) || "Abruf fehlgeschlagen."; })
    .then(function () { busy = false; render(); });
}

/* Live-Werte in tl-d – nur bei Änderung schreiben (sonst stößt jeder Abruf ein Backup an) */
var MAP = { steps: "steps", sleepMin: "sleepMin", rhr: "rhr", hrv: "hrv", readiness: "ready", sleepScore: "sscore" };
function store() {
  var arr;
  try { arr = JSON.parse(ls("tl-d") || "[]"); } catch (e) { return; }
  var by = {}, changed = false, now = new Date().toISOString();
  arr.forEach(function (d, i) { by[d.date] = i; });
  Object.keys(data.days || {}).forEach(function (date) {
    var src = data.days[date], row;
    var vals = {};
    Object.keys(MAP).forEach(function (k) { if (num(src[k])) vals[MAP[k]] = src[k]; });
    if (!Object.keys(vals).length) return;
    if (by[date] != null) row = arr[by[date]];
    else {
      row = { date: date, kcal: null, est: false, trip: false, rate: null, ratedAt: null, stiff: null };
      arr.push(row); by[date] = arr.length - 1;
    }
    var rowChanged = false;
    Object.keys(vals).forEach(function (f) { if (row[f] !== vals[f]) { row[f] = vals[f]; rowChanged = true; } });
    if (rowChanged) { row.ouAt = now; changed = true; }
  });
  if (!changed) return;
  arr.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  localStorage.setItem("tl-d", JSON.stringify(arr));   // über sync.js-Hülle → Backup
}

/* ─── Daten für die Darstellung ────────────────── */
/* Felder wie in tl-d: steps, sleepMin, rhr, hrv, ready, sscore */
/* Erster Tag mit dem Ring. Ältere tl-d-Schritte stammen aus Google Health
   (Handy) und bleiben draußen, sonst mischt der Vergleich Training/Ruhe
   zwei Quellen (data.days reicht nur ~10 Tage zurück, taugt nicht als Grenze). */
var OURA_START = "2026-11-05";
function source() {
  var src = {};
  if (isLive()) {
    var arr; try { arr = JSON.parse(ls("tl-d") || "[]"); } catch (e) { arr = []; }
    arr.forEach(function (d) { if (!d || !d.date || d.date < OURA_START) return; src[d.date] = { steps: d.steps, sleepMin: d.sleepMin, rhr: d.rhr, hrv: d.hrv, ready: d.ready, sscore: d.sscore }; });
  } else if (data && data.days) {
    Object.keys(data.days).forEach(function (k) {
      var x = data.days[k];
      src[k] = { steps: x.steps, sleepMin: x.sleepMin, rhr: x.rhr, hrv: x.hrv, ready: x.readiness, sscore: x.sleepScore };
    });
  }
  return src;
}
function rows(n, src) {
  /* Sandbox: Testdaten liegen in der Vergangenheit → ab dem jüngsten Tag zählen */
  var d = new Date();
  if (!isLive()) {
    var keys = Object.keys(src).sort();
    if (keys.length) d = new Date(keys[keys.length - 1] + "T12:00:00");
  }
  var out = [];
  for (var i = 0; i < n; i++) {
    var s = localDate(d);
    out.push(Object.assign({ date: s }, src[s] || {}));
    d.setDate(d.getDate() - 1);
  }
  return out;
}
function avgOf(rs, f) {
  var v = rs.map(function (r) { return r[f]; }).filter(num);
  return v.length ? { a: v.reduce(function (x, y) { return x + y; }, 0) / v.length, n: v.length } : null;
}
function fmtSleep(m) { m = Math.round(m); return Math.floor(m / 60) + ":" + pad(m % 60) + " h"; }
function shortD(s) { return s.slice(8, 10) + "." + s.slice(5, 7) + "."; }
function addDays(s, n) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return localDate(d); }
function dnum(s) { return Math.round(new Date(s + "T12:00:00").getTime() / 864e5); }
function fmtVal(f, v) {
  if (!num(v)) return "–";
  if (f === "steps") return v.toLocaleString("de-DE");
  if (f === "sleepMin") return fmtSleep(v);
  return String(Math.round(v));
}
function fmtTime(iso) {
  if (!iso) return "–";
  var d = new Date(iso);
  var today = localDate(new Date()) === localDate(d);
  return (today ? "heute" : shortD(localDate(d))) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

/* Trainingstage aus dem Log (tl-e): jeder Tag mit mindestens einem Eintrag */
function trainDays() {
  var t = {}, arr;
  try { arr = JSON.parse(ls("tl-e") || "[]"); } catch (e) { arr = []; }
  arr.forEach(function (e) { if (e && e.date) t[e.date] = 1; });
  return t;
}

/* ─── Karten (16.11.) ──────────────────────────── */
/* night: Wert gehört zur Nacht, die an diesem Tag endet → "nach Training"
   heißt Training am Vortag. Schritte zählen für den Tag selbst.
   dec: Nachkommastellen der Ø-Werte. */
var METR = [
  { f: "sleepMin", l: "Schlaf",       night: 1, dec: 0 },
  { f: "hrv",      l: "HRV",          night: 1, dec: 1, unit: " ms" },
  { f: "rhr",      l: "Ruhepuls",     night: 1, dec: 1 },
  { f: "ready",    l: "Readiness",    night: 1, dec: 0 },
  { f: "sscore",   l: "Schlaf-Score", night: 1, dec: 0 },
  { f: "steps",    l: "Schritte",     night: 0, dec: 0 }
];
var C_AVG = "var(--text)", C_PT = "var(--ch-lbl)";

/* Aufklappzustand: eigener Zweig in "tlui-werte" (kein tl-*-Key → nicht im Backup) */
function ui() { try { return JSON.parse(ls("tlui-werte")) || {}; } catch (e) { return {}; } }
function range() { return window.tlWerte ? window.tlWerte.range() : 90; }

function fmtAvg(m, a) {
  if (a === null) return "–";
  if (m.f === "sleepMin") return fmtSleep(a);
  if (m.f === "steps") return Math.round(a).toLocaleString("de-DE");
  return a.toFixed(m.dec).replace(".", ",");
}
function fmtDelta(m, d) {
  var s = d >= 0 ? "+" : "−", a = Math.abs(d);
  if (m.f === "sleepMin") { a = Math.round(a); return s + Math.floor(a / 60) + ":" + pad(a % 60); }
  if (m.f === "steps") return s + Math.round(a).toLocaleString("de-DE");
  return s + a.toFixed(1).replace(".", ",");
}
/* Schnitt der Werte in [end−von, end−bis] */
function win(vals, end, von, bis) {
  var s = 0, n = 0;
  for (var i = bis; i <= von; i++) { var v = vals[addDays(end, -i)]; if (num(v)) { s += v; n++; } }
  return n ? { a: s / n, n: n } : null;
}
/* Achse: runde Grenzen, gerade Spanne → die Mitte ist auch ein runder Wert */
function axis(f, lo, hi) {
  var step = f === "steps" ? 1000 : f === "sleepMin" ? 30 : 1;
  var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
  if (b - a < 4 * step && step === 1) { a -= 1; b += 1; }
  if (b - a < 2 * step) b = a + 2 * step;
  if (Math.round((b - a) / step) % 2) b += step;
  return { a: a, b: b, lab: function (v) {
    if (f === "steps") return (v / 1000).toString().replace(".", ",") + "k";
    if (f === "sleepMin") return Math.floor(v / 60) + ":" + pad(v % 60);
    return String(v);
  } };
}

/* Verlauf: Ø 7 Tage als Linie, Tageswerte als Punkte (Training gefüllt, Ruhe hohl) */
function chart(m, vals, isT, end, start) {
  var W = 310, H = 110, X0 = 30, X1 = 304, Y0 = 92, Y1 = 14;
  var n = dnum(end) - dnum(start);
  if (n < 1) return "";
  var days = [], raw = [], avg = [], lo = Infinity, hi = -Infinity, i;
  for (i = 0; i <= n; i++) {
    var d = addDays(start, i), v = num(vals[d]) ? vals[d] : null, w = win(vals, d, 6, 0);
    days.push(d); raw.push(v); avg.push(w ? w.a : null);
    [v, w ? w.a : null].forEach(function (x) { if (x !== null) { if (x < lo) lo = x; if (x > hi) hi = x; } });
  }
  if (lo === Infinity) return "";
  var ax = axis(m.f, lo, hi);
  var x = function (k) { return X0 + k * (X1 - X0) / n; };
  var y = function (v) { return Y0 - ((v - ax.a) / (ax.b - ax.a)) * (Y0 - Y1); };
  var font = ' font-size="9" fill="var(--ch-lbl)" font-family="Figtree,sans-serif"';

  var svg = "";
  [ax.a, (ax.a + ax.b) / 2, ax.b].forEach(function (t) {
    svg += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(t).toFixed(1) + '" y2="' + y(t).toFixed(1) + '" stroke="var(--ch-grid)"/>'
         + '<text x="' + (X0 - 5) + '" y="' + (y(t) + 3.5).toFixed(1) + '" text-anchor="end"' + font + '>' + ax.lab(t) + '</text>';
  });
  var seg = [];
  avg.forEach(function (v, k) { if (v !== null) seg.push(x(k).toFixed(1) + "," + y(v).toFixed(1)); });
  if (seg.length > 1) svg += '<polyline points="' + seg.join(" ") + '" fill="none" stroke="' + C_AVG + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>';
  var r = n > 45 ? 1.9 : 2.8;
  raw.forEach(function (v, k) {
    if (v === null) return;
    svg += '<circle cx="' + x(k).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + r + '"'
         + (isT(days[k]) ? ' fill="' + C_PT + '" stroke="' + C_PT + '"' : ' fill="var(--surface)" stroke="' + C_PT + '"') + ' stroke-width="1.3"/>';
  });
  svg += '<text x="' + X0 + '" y="107"' + font + '>' + shortD(start) + '</text>'
       + '<text x="' + X1 + '" y="107" text-anchor="end"' + font + '>' + shortD(end) + '</text>';

  var pts = [];
  days.forEach(function (d, k) {
    if (raw[k] === null && avg[k] === null) return;
    pts.push({
      x: x(k), y: [raw[k] === null ? null : y(raw[k]), avg[k] === null ? null : y(avg[k])], c: [C_PT, C_AVG],
      v: (raw[k] === null ? "–" : fmtVal(m.f, raw[k]) + (m.unit || "")) + (avg[k] === null ? "" : " · Ø " + fmtAvg(m, avg[k])),
      t: shortD(d) + d.slice(0, 4) + (raw[k] === null ? "" : " · " + tag(m, isT(d))), d: d
    });
  });
  var attr = typeof window.scrubAttr === "function" && pts.length ? window.scrubAttr(pts) : "";
  return '<svg class="wt-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Verlauf ' + m.l + '"' + attr + '>' + svg + '</svg>';
}
function tag(m, t) { return m.night ? (t ? "nach Training" : "nach Ruhetag") : (t ? "Trainingstag" : "Ruhetag"); }

/* ─── Liste „Letzte Nacht“ (29.11., Variante A) ── */
/* Aufklappzustand je Zeile unter "tlui-werte" Zweig ou.z (neu, alles zu) */
function rowOpen(f) { var z = (ui().ou || {}).z || {}; return !!z[f]; }
function setRow(f, v) {
  var s = ui(); s.ou = s.ou || {}; s.ou.z = s.ou.z || {}; s.ou.z[f] = v;
  lsSet("tlui-werte", JSON.stringify(s));
}
/* Mini-Verlauf der letzten 14 Tage bis end */
function spark(vals, end) {
  var W = 64, H = 24, v = [], i, lo = Infinity, hi = -Infinity;
  for (i = 13; i >= 0; i--) { var x = vals[addDays(end, -i)]; v.push(num(x) ? x : null); if (num(x)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } }
  if (lo === Infinity) return '<span class="ou-sp"></span>';
  var pts = [], last = null;
  v.forEach(function (x, k) {
    if (x === null) return;
    last = [2 + k * (W - 4) / 13, H - 3 - (hi > lo ? (x - lo) / (hi - lo) : 0.5) * (H - 6)];
    pts.push(last[0].toFixed(1) + "," + last[1].toFixed(1));
  });
  return '<svg class="ou-sp" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">'
    + (pts.length > 1 ? '<polyline points="' + pts.join(" ") + '" fill="none" stroke="var(--ch-lbl)" stroke-width="1.5" stroke-linejoin="round"/>' : '')
    + '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="2.6" fill="var(--text)"/></svg>';
}
/* Status aus abw.js (gleiche Regel wie der Streifen) */
function statusHtml(z) {
  if (z === null || z === undefined) return "";
  var w = z <= -1 ? ["schlechter", "var(--bad)"] : z >= 1 ? ["besser", "var(--go-dot)"] : ["normal", "var(--dim)"];
  return '<i style="background:' + w[1] + '"></i>' + w[0] + ' · ';
}
function chevron(open) { return '<span class="ou-rc" aria-hidden="true">' + (open ? "<i class=chev-d></i>" : "<i class=chev-r></i>") + '</span>'; }

/* ref: Tag, dessen Wert groß steht (letzte Nacht bzw. gestern bei Schritten) */
function rowHtml(m, src, train, ref, zs) {
  var vals = {}, keys = [];
  Object.keys(src).forEach(function (k) { if (num(src[k][m.f])) { vals[k] = src[k][m.f]; keys.push(k); } });
  if (!keys.length) return "";
  keys.sort();
  var end = keys[keys.length - 1], first = keys[0];
  if (ref > end) ref = end;
  var cur = win(vals, end, 6, 0), old = win(vals, end, 13, 7);
  var dlt = cur && old && cur.n >= 3 && old.n >= 3 ? cur.a - old.a : null;
  var v = vals[ref], open = rowOpen(m.f);
  var big = !num(v) ? "–" : m.f === "sleepMin" ? fmtSleep(v).replace(" h", "") : fmtVal(m.f, v);
  var unit = m.f === "sleepMin" ? "h" : m.f === "hrv" ? "ms" : "";
  var lbl = m.f === "steps" ? (ref === addDays(localDate(new Date()), -1) ? "Schritte gestern" : "Schritte " + shortD(ref)) : m.l;

  var h = '<div class="ou-r" id="ou-r-' + m.f + '"><button type="button" class="ou-rb" onclick="ouRow(\'' + m.f + '\')" aria-expanded="' + open + '">'
    + '<div class="ou-rl"><div class="wt-lbl">' + lbl + '</div><div class="ou-rs">' + statusHtml(zs[m.f]) + 'Ø 7 T ' + (cur ? fmtAvg(m, cur.a) : "–") + '</div></div>'
    + spark(vals, ref)
    + '<div class="ou-rv">' + big + (unit ? '<small>' + unit + '</small>' : '') + '</div>' + chevron(open) + '</button>';
  if (!open) return h + '</div>';

  var days = range();
  var start = days ? addDays(end, -(days - 1)) : first;
  if (start < first) start = first;
  var isT = function (d) { return !!train[m.night ? addDays(d, -1) : d]; };
  var T = { s: 0, n: 0 }, R = { s: 0, n: 0 };
  keys.forEach(function (k) { if (k < start) return; var g = isT(k) ? T : R; g.s += vals[k]; g.n++; });
  var cmp = T.n >= 3 && R.n >= 3
    ? '<b>' + fmtAvg(m, T.s / T.n) + '</b> ' + tag(m, true) + ' (' + T.n + ') · <b>' + fmtAvg(m, R.s / R.n) + '</b> ' + tag(m, false) + ' (' + R.n + ')'
    : 'Vergleich Training / Ruhe ab je 3 Tagen (bisher ' + T.n + ' / ' + R.n + ').';
  return h + '<div class="ou-ro">' + chart(m, vals, isT, end, start)
    + '<div class="ou-cmp">Ø 7 Tage <b>' + (cur ? fmtAvg(m, cur.a) : "–") + '</b> · Vorwoche ' + (old && old.n >= 3 ? fmtAvg(m, old.a) : "–")
    + (dlt === null ? "" : ' (' + fmtDelta(m, dlt) + ')') + '<br>' + cmp + '</div></div></div>';
}

/* Frühindikator als letzte Zeile (frueh.js liefert Kurzwerte und Inhalt) */
function fruehRow() {
  if (!window.tlFrueh || !window.tlFrueh.sum) return "";
  var sm = window.tlFrueh.sum(data.days);
  if (!sm) return "";
  var open = rowOpen("fr");
  return '<div class="ou-r" id="ou-r-fr"><button type="button" class="ou-rb" onclick="ouRow(\'fr\')" aria-expanded="' + open + '">'
    + '<div class="ou-rl"><div class="wt-lbl">Frühindikator</div><div class="ou-rs">Ø Nachtpuls ' + (sm.goal ? sm.goal.toLocaleString("de-DE") : "?") + ' kcal · ' + sm.n + (sm.n === 1 ? ' Nacht' : ' Nächte') + '</div></div>'
    + '<div class="ou-rv">' + sm.kv + '</div>' + chevron(open) + '</button>'
    + (open ? '<div class="ou-ro">' + window.tlFrueh.body(data.days) + '</div>' : '') + '</div>';
}

function listHtml(src, train) {
  var today = localDate(new Date()), yday = addDays(today, -1);
  /* letzte Nacht = jüngster Tag mit Nachtwerten (heute, sonst früher) */
  var night = Object.keys(src).filter(function (k) { var x = src[k]; return num(x.sleepMin) || num(x.ready) || num(x.sscore); }).sort().pop();
  if (!night) return "";
  var zs = {};
  if (window.tlAbw && window.tlAbw.zAt) { try { zs = window.tlAbw.zAt(data.days, OURA_START, night); } catch (e) { setTimeout(function () { throw e; }); } }
  var rowsH = METR.map(function (m) { return rowHtml(m, src, train, m.f === "steps" ? yday : night, zs); }).join("");
  var fr = "";
  try { fr = fruehRow(); } catch (e) { setTimeout(function () { throw e; }); }   // Fehler → diag.js
  return '<div class="wt-card ou-list"><div class="ou-lh"><div class="ou-lt">Letzte Nacht · ' + shortD(night) + '</div>'
    + '<div class="wt-leg" style="margin:0"><span><i style="background:' + C_PT + '"></i>' + tag(METR[0], true) + '</span>'
    + '<span><i style="background:var(--surface);box-shadow:inset 0 0 0 1.5px ' + C_PT + '"></i>' + tag(METR[0], false) + '</span>'
    + '<span><i style="background:' + C_AVG + '"></i>Ø 7 Tage</span></div></div>'
    + rowsH + fr + '</div>';
}

var COLS = [
  { f: "steps",    l: "Schritte" },
  { f: "sleepMin", l: "Schlaf" },
  { f: "rhr",      l: "Ruhepuls" },
  { f: "hrv",      l: "HRV" }
];

function tableHtml(all, train) {
  var rs = all.slice(0, DAYS), prev = all.slice(DAYS);
  var cols = COLS.filter(function (c) { return all.some(function (r) { return num(r[c.f]); }); });
  if (!cols.length) return "";
  var grid = "grid-template-columns:62px repeat(" + cols.length + ",1fr);";
  var cell = "text-align:right;font-variant-numeric:tabular-nums;padding-left:8px;";
  var h = '<div style="display:grid;' + grid + 'gap:0;font-size:13px">'
        + '<div class="dhside" style="margin:0">Tag</div>'
        + cols.map(function (c) { return '<div class="dhside" style="margin:0;' + cell + '">' + c.l + '</div>'; }).join("");
  rs.forEach(function (r) {
    var bd = "padding:9px 0;border-bottom:1px solid var(--border);";
    h += '<div style="' + bd + 'color:var(--muted);white-space:nowrap">' + shortD(r.date) + (train[r.date] ? ' <span style="color:' + C_PT + '">●</span>' : "") + '</div>'
       + cols.map(function (c) { return '<div style="' + bd + cell + 'font-weight:600">' + fmtVal(c.f, r[c.f]) + '</div>'; }).join("");
  });
  h += '<div style="padding:9px 0;color:var(--muted)">Ø 7 T</div>'
     + cols.map(function (c) {
         var cur = avgOf(rs, c.f), old = avgOf(prev, c.f), t = "–", sub = "";
         if (cur) {
           t = c.f === "steps" ? Math.round(cur.a).toLocaleString("de-DE") : c.f === "sleepMin" ? fmtSleep(cur.a) : cur.a.toFixed(c.f === "rhr" ? 1 : 0).replace(".", ",");
           if ((c.f === "rhr" || c.f === "hrv") && old && cur.n >= 3 && old.n >= 3) {
             var dlt = cur.a - old.a;
             sub = '<div style="font-size:11px;font-weight:500;color:var(--muted)">' + (dlt >= 0 ? "+" : "−") + Math.abs(dlt).toFixed(1).replace(".", ",") + ' z. Vw.</div>';
           }
         }
         return '<div style="padding:9px 0;' + cell + 'font-weight:700">' + t + sub + '</div>';
       }).join("");
  return h + '</div><div class="dhint" style="margin-top:4px"><span style="color:' + C_PT + '">●</span> Trainingstag</div>';
}

function render() {
  var box = document.getElementById("ou-cont");
  if (!box) return;
  /* 29.11.: statt des großen Knopfs eine Zeile „Stand … ↻“ */
  var st;
  if (!data) st = 'Noch nicht geladen.';
  else if (!isLive()) st = '<strong>Sandbox</strong> – Testdaten, nur Vorschau · ' + esc(fmtTime(data.updated));
  else if (!liveDays()) st = '<strong>Live</strong> – wartet auf die erste Nacht mit dem Ring (Abruf ca. 6:40 Uhr).';
  else st = 'Live · Stand ' + esc(fmtTime(data.updated)) + (liveDays() < 14 ? ' · Basislinie ' + liveDays() + '/14' : '');
  var h = '<div class="ou-top"><div class="ou-st">' + st + '</div>'
        + '<button type="button" class="ou-ref" onclick="ouRefresh()" aria-label="Aktualisieren"' + (busy ? ' disabled' : '') + '>'
        + (busy ? 'Lade …' : '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.8h-2.8" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>') + '</button></div>';
  if (lastErr) h += '<div class="dhint" style="color:var(--bad);margin:4px 20px 0">' + esc(lastErr) + '</div>';

  var show = data && (!isLive() || liveDays());
  var src, all, train;
  if (show) {
    src = source(); all = rows(CMP_DAYS, src); train = trainDays();
  }

  if (show) {
    var cards = listHtml(src, train);
    /* Abweichungsstreifen (abw.js, 27.11.): alle Werte auf einen Blick, ganz oben */
    if (isLive() && window.tlAbw) { try { cards = window.tlAbw.card(data.days, OURA_START) + cards; } catch (e) { setTimeout(function () { throw e; }); } }
    /* Frühindikator (frueh.js): seit 29.11. letzte Zeile der Liste (listHtml) */
    if (cards) {
      h += (window.tlWerte ? '<div class="wt-range">' + window.tlWerte.rangeRow() + '</div>' : "") + cards;
    }
    var tab = tableHtml(all, train);
    /* 26.11.: Tabelle = Rohwerte der Karten → standardmäßig eingeklappt */
    if (tab) {
      var tOpen = !!(ui().ou || {}).tab;
      h += '<div class="dsec"><button type="button" class="wt-more' + (tOpen ? " open" : "") + '" style="margin-top:0;padding-top:0;border-top:none" onclick="ouTab()">Letzte 7 Tage – Tabelle<span>' + (tOpen ? "<i class=chev-d></i>" : "<i class=chev-r></i>") + '</span></button>'
         + (tOpen ? '<div style="margin-top:10px">' + tab + '</div>' : '') + '</div>';
    }
  }
  h += '<div class="dhint" style="text-align:right;margin:12px 20px 0"><a href="' + APP_URL + '" style="color:var(--text);font-weight:700;text-decoration:none">In Oura öffnen ↗</a></div>';
  box.innerHTML = h;
}

window.ouRefresh = function () { refresh(true); };
/* Zeile auf-/zuklappen, Zustand merken (29.11.) */
window.ouRow = function (f) { setRow(f, !rowOpen(f)); render(); };
/* Sprung aus dem Abweichungsstreifen (abw.js): Zeile öffnen und hinscrollen */
window.ouJump = function (f) {
  setRow(f, true); render();
  var el = document.getElementById("ou-r-" + f);
  if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
};
window.ouTab = function () {
  var s = ui(); s.ou = s.ou || {}; s.ou.tab = !s.ou.tab;
  lsSet("tlui-werte", JSON.stringify(s));
  render();
};
window.tlOura = { active: active, live: isLive, refresh: refresh, render: render };

/* ─── Init ─────────────────────────────────────── */
/* Legt die Ansicht "health" (Körper → Tracker) an; umgeschaltet wird sie
   von showView in view.js. Bringt eine alte ghealth.js aus dem Cache die
   Ansicht schon mit, wird sie übernommen und deren Abschnitt entfernt. */
function init() {
  if (document.getElementById("ou-cont")) return;
  var app = document.getElementById("app");
  if (!app) return;
  var view = document.getElementById("view-health");
  if (!view) {
    view = document.createElement("div");
    view.id = "view-health";
    view.className = "view";
    var wv = document.getElementById("view-weight");
    if (wv && wv.parentNode === app) app.insertBefore(view, wv.nextSibling);
    else app.appendChild(view);
  } else {
    view.innerHTML = "";
  }
  ["tl-ghc", "tl-ght", "tl-ghs"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });

  var css = document.createElement("style");
  css.textContent = ".ou-cmp { font-size:12px; color:var(--muted); line-height:1.5; margin-top:10px; padding-top:10px; border-top:1px solid var(--border); }\n"
                  + ".ou-cmp b { color:var(--text); font-weight:700; }\n"
                  + ".ou-top { display:flex; align-items:center; gap:8px; margin:4px 20px 0; }\n"
                  + ".ou-st { flex:1; font-size:12px; color:var(--muted); }\n"
                  + ".ou-ref { min-width:44px; min-height:44px; border:none; background:transparent; color:var(--muted); font-family:var(--fb); font-size:12px; cursor:pointer; display:flex; align-items:center; justify-content:center; }\n"
                  + ".ou-list { padding:0; overflow:hidden; }\n"
                  + ".ou-lh { padding:14px 16px 10px; display:flex; flex-direction:column; gap:6px; }\n"
                  + ".ou-lt { font-size:13px; font-weight:700; color:var(--text); }\n"
                  + ".ou-r { border-top:1px solid var(--border); scroll-margin-top:12px; }\n"
                  + ".ou-rb { display:flex; align-items:center; gap:12px; width:100%; min-height:60px; padding:10px 16px; border:none; background:transparent; text-align:left; font-family:var(--fb); color:var(--text); cursor:pointer; }\n"
                  + ".ou-rl { flex:1; min-width:0; }\n"
                  + ".ou-rs { font-size:12px; color:var(--muted); margin-top:3px; }\n"
                  + ".ou-rs i { display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:5px; vertical-align:1px; }\n"
                  + ".ou-sp { width:64px; height:24px; flex:none; display:block; }\n"
                  + ".ou-rv { min-width:64px; text-align:right; font-family:var(--fd); font-size:26px; line-height:1; color:var(--text); }\n"
                  + ".ou-rv small { font-family:var(--fb); font-size:12px; font-weight:600; color:var(--muted); margin-left:3px; }\n"
                  + ".ou-rc { color:var(--dim); width:10px; flex:none; }\n"
                  + ".ou-ro { padding:0 16px 16px; }\n"
                  + ".ou-ro .ou-cmp { margin-top:8px; }";
  document.head.appendChild(css);

  var wrap = document.createElement("div");
  wrap.innerHTML = '<div class="dhead" style="margin-top:24px"><div class="dhl">OURA</div><div class="dhline"></div></div>'
                 + '<div id="ou-cont"></div>';
  while (wrap.lastChild) view.insertBefore(wrap.lastChild, view.firstChild);

  document.addEventListener("tl:view", function (e) {
    if (e.detail.view === "health") {
      render();
      if (Date.now() - lastFetch > 10 * 60000) refresh(false);
    }
  });
  /* Zeitraum 1M/3M/Alles wird im Werte-Tab mitgeführt – nach dem Umschalten neu zeichnen */
  document.addEventListener("tl:werte", function () { if (view.offsetParent !== null) render(); });
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible" && Date.now() - lastFetch > 30 * 60000) refresh(false);
  });

  render();
  /* Einmal beim Start holen, damit tl-d (und damit Backup/Export) aktuell ist,
     auch wenn die Tracker-Ansicht nicht geöffnet wird. */
  setTimeout(function () { refresh(false); }, 4000);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
