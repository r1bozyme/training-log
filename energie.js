/* ═══════════════════════════════════════════════════
   energie.js – Energiebilanz-Schätzer (31.10.2026, Review)

   Schätzt den Erhaltungsbedarf aus Daten statt aus Formeln:
     Erhaltung = Ø Zufuhr (saubere Tage) − Gewichtstrend × Energiedichte
   Saubere Tage: im Tracker erfasst, Tag abgeschlossen, weder „geschätzt“
   noch „Reise“. Gewichtstrend: Regressionsgerade über die Hauswaage-
   Einträge im selben Fenster (robuster als Anfang gegen Ende).

   Energiedichte 7.000 kcal/kg: Mischwert für einen Lean Bulk (reines Fett
   ~9.400, Muskel mit Wasser ~1.800).

   Band (10.11.2026, vorher nur der Trend): drei unabhängige Unsicherheiten,
   quadratisch addiert, jeweils ±1 Standardfehler in kcal/Tag:
     Trend    Standardfehler der Steigung × Energiedichte
     Zufuhr   Streuung der sauberen Tage / √Anzahl
     Auswahl  Die Zufuhr stammt nur aus sauberen Tagen, das Gewicht aus
              allen. Annahme: nicht saubere Tage (geschätzt, Reise, ohne
              Erfassung) weichen im Schnitt um bis zu ±300 kcal ab
              → Anteil nicht sauberer Tage × 300.
   Anlass: Oktober, letzte 28 Tage und September lagen ~200 kcal
   auseinander, bei ausgewiesenen ±67 bis ±92. Der Mittelwert ist unverändert.

   Fenster: die letzten 28 Tage (bis gestern) und „seit Zielwechsel“
   (goalSince aus tl-fg).
   16.11.: Im Fenster „seit Zielwechsel“ zählt die Waage erst ab Tag 8
   (SCHONFRIST). Mehr Kohlenhydrate füllen zuerst Glykogen und Wasser – die
   Waage steigt ohne Gewebe, und mit 7.000 kcal/kg gerechnet läge die
   Erhaltung zu niedrig (0,3 kg in 14 Tagen ≈ 150 kcal). Die Zufuhr zählt
   weiter ab dem Wechsel. Das Fenster erscheint deshalb ab Tag 21 und bleibt
   bis Tag 35 – erst dann liegt die erste Woche auch außerhalb der 28 Tage;
   bis dahin trägt der 28-Tage-Block einen Hinweis.
   Karte in Körper › Werte, Gruppe Energiebilanz hinter InBody (29.11.,
   vorher unter Ernährung › Heute); eingeklappt eine Zeile, Zustand eb in
   tlui-werte.

   Rechenkern auch per require nutzbar (Auswerteskript in training-log-data).
   ═══════════════════════════════════════════════════ */
(function (root) {
"use strict";

var RHO = 7000, MIN_TAGE = 10, MIN_W = 6, ABW = 300, SCHONFRIST = 7;

function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function addDays(s, n) { var d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); }
function dnum(s) { return Math.round(new Date(s + "T12:00:00").getTime() / 864e5); }
function kcalDay(items) {
  return (items || []).reduce(function (a, it) {
    var r = Number(it.ref) || 1; return a + (Number(it.kcal) || 0) * (Number(it.menge) || 0) / r;
  }, 0);
}

/* food = tl-f, days = tl-d (Array), weights = tl-w (Array), von/bis inklusive.
   wVon (optional): Wiegungen erst ab diesem Tag (Schonfrist nach Zielwechsel) */
function calc(food, days, weights, von, bis, wVon) {
  var flags = {};
  (days || []).forEach(function (d) { flags[d.date] = d; });
  var kc = [];
  Object.keys(food || {}).forEach(function (day) {
    if (day < von || day > bis) return;
    var f = flags[day] || {};
    if (!f.kcal || f.est || f.trip) return;
    var k = kcalDay(food[day]);
    if (k > 800) kc.push(k);     // offensichtlich unvollständige Tage raus
  });
  var w0 = wVon && wVon > von ? wVon : von;
  var ws = (weights || []).filter(function (w) { return w.date >= w0 && w.date <= bis && isFinite(+w.kg); })
    .map(function (w) { return [dnum(w.date), +w.kg]; });
  var out = { von: von, bis: bis, wVon: w0, nTage: kc.length, nW: ws.length };
  out.nFenster = Math.max(1, dnum(bis) - dnum(von) + 1);
  if (kc.length) out.zufuhr = kc.reduce(function (a, b) { return a + b; }, 0) / kc.length;
  if (kc.length >= 2) {
    var qs = kc.reduce(function (a, k) { return a + (k - out.zufuhr) * (k - out.zufuhr); }, 0);
    out.seZufuhr = Math.sqrt(qs / (kc.length - 1) / kc.length);
  }
  if (ws.length >= 3) {
    var mx = ws.reduce(function (a, p) { return a + p[0]; }, 0) / ws.length;
    var my = ws.reduce(function (a, p) { return a + p[1]; }, 0) / ws.length;
    var sxx = 0, sxy = 0;
    ws.forEach(function (p) { sxx += (p[0] - mx) * (p[0] - mx); sxy += (p[0] - mx) * (p[1] - my); });
    if (sxx > 0) {
      var b = sxy / sxx, a = my - b * mx, sse = 0;
      ws.forEach(function (p) { var e = p[1] - (a + b * p[0]); sse += e * e; });
      var se = ws.length > 2 ? Math.sqrt(sse / (ws.length - 2) / sxx) : 0;
      out.trendWoche = b * 7; out.seWoche = se * 7;
    }
  }
  out.ok = out.nTage >= MIN_TAGE && out.nW >= MIN_W && typeof out.trendWoche === "number";
  if (out.ok) {
    out.erhaltung = out.zufuhr - out.trendWoche / 7 * RHO;
    out.bandTrend = out.seWoche / 7 * RHO;
    out.bandZufuhr = out.seZufuhr || 0;
    out.bandAuswahl = Math.max(0, 1 - out.nTage / out.nFenster) * ABW;
    out.band = Math.sqrt(out.bandTrend * out.bandTrend + out.bandZufuhr * out.bandZufuhr + out.bandAuswahl * out.bandAuswahl);
  }
  return out;
}

var api = { calc: calc, RHO: RHO, ABW: ABW, SCHONFRIST: SCHONFRIST, addDays: addDays, iso: iso };
if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
root.tlEnergie = api;

/* ─── UI (nur Browser) ───────────────────────────── */
function readJSON(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? fb : v; } catch (e) { return fb; } }
function fmt(x) { return Math.round(x).toLocaleString("de-DE"); }
function kgw(x) { return (x >= 0 ? "+" : "−") + Math.abs(x).toFixed(2).replace(".", ",") + " kg/Woche"; }
function dm(s) { return s.slice(8, 10) + "." + s.slice(5, 7) + "."; }

function block(r, titel) {
  if (!r.ok) {
    return '<div class="eb-b"><div class="eb-t">' + titel + '</div><div class="fhint" style="margin-top:4px">Noch zu wenig Daten: ' +
      r.nTage + ' von ' + MIN_TAGE + ' sauberen Tagen, ' + r.nW + ' von ' + MIN_W + ' Wiegungen.</div></div>';
  }
  return '<div class="eb-b"><div class="eb-t">' + titel + '</div>' +
    '<div class="eb-v">≈ ' + fmt(r.erhaltung) + ' kcal <span class="eb-pm">± ' + fmt(r.band) + '</span></div>' +
    '<div class="fhint" style="margin-top:4px">Zufuhr Ø ' + fmt(r.zufuhr) + ' kcal an ' + r.nTage + ' sauberen von ' + r.nFenster + ' Tagen · Trend ' +
    kgw(r.trendWoche) + ' (' + r.nW + ' Wiegungen)</div>' +
    '<div class="fhint" style="margin-top:2px">Band: Trend ± ' + fmt(r.bandTrend) + ' · Zufuhr ± ' + fmt(r.bandZufuhr) + ' · Auswahl ± ' + fmt(r.bandAuswahl) + '</div></div>';
}

function render() {
  var box = document.getElementById("eb-cont"); if (!box) return;
  var food = readJSON("tl-f", {}), days = readJSON("tl-d", []), ws = readJSON("tl-w", []), cfg = readJSON("tl-fg", {});
  var heute = iso(new Date()), bis = addDays(heute, -1);
  var r28 = calc(food, days, ws, addDays(heute, -28), bis);
  var h = block(r28, "Letzte 28 Tage (" + dm(addDays(heute, -28)) + "–" + dm(bis) + ")");
  var gs = cfg.goalSince;
  /* Zielwechsel samt Schonfrist noch im 28-Tage-Fenster → Trend dort verzerrt */
  var frisch = !!gs && gs <= heute && addDays(gs, SCHONFRIST) > addDays(heute, -28);
  if (frisch) {
    var wAb = addDays(gs, SCHONFRIST);
    h += '<div class="fhint">Zielwechsel am ' + dm(gs) + ' liegt in diesem Fenster. Die erste Woche danach füllt Glykogen und Wasser auf – ' +
      'die Waage steigt ohne Gewebe, die Erhaltung oben fällt dadurch eher zu niedrig aus.</div>';
    if (gs <= addDays(heute, -21)) h += block(calc(food, days, ws, gs, bis, wAb), "Seit Zielwechsel " + dm(gs) + " · Waage ab " + dm(wAb));
    else h += '<div class="fhint">Eigene Schätzung „seit Zielwechsel“ ab ' + dm(addDays(gs, 21)) + ' (Waage zählt ab ' + dm(wAb) + ').</div>';
  }
  var g = cfg.goal && cfg.goal.kcal;
  var best = r28.ok ? r28 : null;
  if (best && g) {
    var diff = g - best.erhaltung, erw = diff * 7 / RHO;
    h += '<div class="fhint">Ziel ' + fmt(g) + ' kcal = ' + (diff >= 0 ? "Überschuss" : "Defizit") + ' ≈ ' + fmt(Math.abs(diff)) +
      ' kcal → erwartet ' + kgw(erw) + '. Zielkorridor Lean Bulk: +0,1 bis +0,25 kg/Woche, Ziel +0,2.</div>';
  }
  h += '<div class="fhint">Rechnung: Zufuhr − Trend × 7.000 kcal/kg. Saubere Tage = abgeschlossen, nicht „geschätzt“, nicht „Reise“. ' +
    'Das Band fasst drei Unsicherheiten zusammen: Gewichtstrend, Streuung der Zufuhr und Auswahl – die Zufuhr stammt nur aus sauberen Tagen, ' +
    'das Gewicht aus allen (Annahme: die übrigen Tage weichen um bis zu ±' + ABW + ' kcal ab).</div>';
  /* 29.11.: Karte im Werte-Tab (Gruppe Energiebilanz), eingeklappt eine Zeile */
  var kv = r28.ok ? "≈ " + fmt(r28.erhaltung) + " ± " + fmt(r28.band) + " kcal" : "noch zu wenig Daten";
  if (!offen()) {
    /* 02.12.: Zeile im Muster des Werte-Tabs */
    box.innerHTML = window.tlWerte && window.tlWerte.row
      ? window.tlWerte.row({ lbl: "Geschätzte Erhaltung", click: "ebFold()", sub: r28.ok ? "± " + fmt(r28.band) + " kcal · letzte 28 Tage" : "noch zu wenig Daten",
          big: r28.ok ? fmt(r28.erhaltung) : "–", unit: r28.ok ? "kcal" : "" })
      : '<div class="wt-mini" onclick="ebFold()"><div class="wt-lbl">Geschätzte Erhaltung</div><div class="wt-mv">' + kv + '</div><span><i class=chev-r></i></span></div>';
    return;
  }
  /* 02.12.: ganze Kopfzeile klappt zu, Pfeil rechts (wie die übrigen Werte-Karten) */
  box.innerHTML = '<div class="wt-card"><div class="wt-hd wt-fhd" role="button" tabindex="0" aria-expanded="true" onclick="ebFold()"><div class="wt-lbl">Geschätzte Erhaltung</div></div>' + h + '</div>';
}

function ui() { try { return JSON.parse(localStorage.getItem("tlui-werte")) || {}; } catch (e) { return {}; } }
function offen() { return !!ui().eb; }
root.ebFold = function () {
  var s = ui(); s.eb = !s.eb;
  try { localStorage.setItem("tlui-werte", JSON.stringify(s)); } catch (e) {}
  render();
};

var CSS = [
  ".eb-b { padding:8px 0 10px; border-bottom:1px solid var(--border); }",
  ".eb-b:last-of-type { border-bottom:none; }",
  ".eb-t { font-size:11px; font-weight:700; color:var(--muted); letter-spacing:.5px; }",
  ".eb-v { font-family:var(--fd); font-size:26px; line-height:1.1; color:var(--text); margin-top:4px; }",
  ".eb-pm { font-family:var(--fb); font-size:13px; font-weight:600; color:var(--muted); }"
].join("\n");

function init() {
  /* 29.11.: nach Körper › Werte, Gruppe Energiebilanz (hinter InBody) */
  var anker = document.getElementById("wt-ibsec") || document.getElementById("d-weightsec");
  if (!anker || document.getElementById("eb-cont")) return;
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  var box = document.createElement("div"); box.id = "eb-cont"; box.className = "wt-wrap";
  anker.parentNode.insertBefore(box, anker.nextSibling);
  document.addEventListener("tl:view", function (e) { if (e.detail.view === "weight") render(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") render(); });
  render();
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})(typeof window !== "undefined" ? window : this);
