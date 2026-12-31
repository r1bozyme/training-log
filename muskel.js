/* ═══════════════════════════════════════════════════
   muskel.js – Sätze pro Muskel und Woche (24.12.2026)

   Karte oben im Stats-Tab, vor der Studio-Auswahl: Volumen zählt über
   alle Studios (Kraftindex und Übungskarten bleiben je Studio).
   Anlass: Vergleich mit Hevy; Mockup „Sätze pro Muskelgruppe“, Variante A.

   RECHNUNG
     · Fenster: die letzten 28 Tage bis heute, in vier 7-Tage-Blöcken.
       Bewertet wird der Schnitt pro Woche; einzelne Wochen schwanken im
       Zwei-Tage-Rhythmus stark. Deshalb steht „Ø/Woche“ über der
       Zahlenspalte und „zuletzt 7 Tage“ an der Einzelsumme (28.12.).
     · Satz = ausgefülltes Satzfeld (S1–S4) mit Wdh > 0.
     · Direkt trainierter Muskel zählt 1, indirekt beteiligter 0,5
       (fraktionale Zählung, Pelland et al. 2026).
     · Zielband 10–20 Sätze: grober Richtwert, keine harte Grenze.
     · Waden ohne Zielband: die HSR-Sätze steuert die Achillessehne.
     · Beinpresse zählt NICHT für die Beinbeuger (kaum Hypertrophiereiz),
       Shrugs nur halb zum Rücken (oberer Trapez, nicht Lat).
     · Übungen ohne Zuordnung stehen als Hinweiszeile unter der Karte.
       Neue Übung im Plan = hier in MAP eintragen.

   Zusammenspiel: kraft.js ruft tlMuskel.html() beim Zeichnen des
   Stats-Tabs auf. Liest loadEntries/todayStr (index.html). Kein
   Storage-Key; der Aufklappzustand gilt nur für die Sitzung.
   ═══════════════════════════════════════════════════ */
(function () {
"use strict";

var MIN = 10, MAX = 20, SKALA = 22, WOCHEN = 4;
var GRUPPEN = [
  { name: "Push + Pull", m: ["Brust", "Rücken", "Schultern", "Trizeps", "Bizeps"] },
  { name: "Legs", m: ["Quadrizeps", "Beinbeuger", "Gesäß", "Waden", "Bauch"] }
];
var OHNE_ZIEL = { "Waden": "HSR" };

/* Übung → [direkt, indirekt]; [] = bewusst nicht gezählt */
var MAP = {
  "Chest Press": [["Brust"], ["Schultern", "Trizeps"]],
  "Pectoral Fly": [["Brust"]],
  "Schulterdrücken KH (Neutralgriff)": [["Schultern"], ["Trizeps"]],
  "Shoulder Press": [["Schultern"], ["Trizeps"]],
  "Lateral Raise": [["Schultern"]],
  "Rear Delt Fly": [["Schultern"], ["Rücken"]],
  "Face Pulls": [["Schultern"], ["Rücken"]],
  "Triceps Press": [["Trizeps"]],
  "Overhead Cable Extensions": [["Trizeps"]],
  "Cable Trizeps Push-Downs": [["Trizeps"]],
  "Latzug": [["Rücken"], ["Bizeps"]],
  "Ruderzug": [["Rücken"], ["Bizeps"]],
  "Straight Arm Pulldown": [["Rücken"]],
  "Dual Pulley Roll": [["Rücken"]],
  "Shrugs": [[], ["Rücken"]],
  "Bizepscurl": [["Bizeps"]],
  "Beinpresse": [["Quadrizeps"], ["Gesäß"]],
  "Beinstrecker": [["Quadrizeps"]],
  "Beinbeuger": [["Beinbeuger"]],
  "Hip Thrust": [["Gesäß"]],
  "Hip Abduction": [["Gesäß"]],
  "Hip Adduktion": [],
  "Rückenstrecker": [],
  "Wadenheben": [["Waden"]],
  "Wadenheben (HSR)": [["Waden"]],
  "Wadenheben (HSR-Block)": [["Waden"]],
  "Bauch gerade": [["Bauch"]],
  "Bauch gerade (Kombimaschine)": [["Bauch"]],
  "Bauch seitlich": [["Bauch"]],
  "Klappsitz": [["Bauch"]],
  "Reverse Crunches": [["Bauch"]],
  "Oblique Crunch (Hammer Strength)": [["Bauch"]],
  "Rumpfrotation (gym80)": [["Bauch"]],
  "Seitbeugen 45°-Rückenstrecker-Bank": [["Bauch"]]
};

var offen = "";

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function tagNr(iso) { var p = String(iso).split("-"); return Math.round(Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5); }
function kurzDatum(nr) { var d = new Date(nr * 864e5); return d.getUTCDate() + "." + (d.getUTCMonth() + 1) + "."; }
function zahl(n) { return String(Math.round(n * 10) / 10).replace(".", ","); }
function anzahl(e) {
  return [e.s1, e.s2, e.s3, e.s4].filter(function (x) { return parseInt(x, 10) > 0; }).length;
}

/* { heute, muskeln: {Name: {direkt, halb, wochen[alt→neu], ueb: {name: {n, halb}}}}, fremd: {name: sätze} } */
function rechne(entries, heute) {
  var h = tagNr(heute), out = { heute: h, muskeln: {}, fremd: {} };
  GRUPPEN.forEach(function (g) { g.m.forEach(function (n) {
    out.muskeln[n] = { direkt: 0, halb: 0, wochen: [0, 0, 0, 0], ueb: {} };
  }); });
  (entries || []).forEach(function (e) {
    if (!e || !e.date) return;
    var alter = h - tagNr(e.date);
    if (!(alter >= 0 && alter < WOCHEN * 7)) return;
    var n = anzahl(e), z = Object.prototype.hasOwnProperty.call(MAP, e.uebung) ? MAP[e.uebung] : null;
    if (!n) return;
    if (!z) { out.fremd[e.uebung] = (out.fremd[e.uebung] || 0) + n; return; }
    [0, 1].forEach(function (art) {
      (z[art] || []).forEach(function (name) {
        var m = out.muskeln[name], w = art ? n / 2 : n;
        m[art ? "halb" : "direkt"] += w / WOCHEN;
        m.wochen[WOCHEN - 1 - Math.floor(alter / 7)] += w;
        var u = m.ueb[e.uebung] || (m.ueb[e.uebung] = { n: 0, halb: !!art });
        u.n += w / WOCHEN;
      });
    });
  });
  return out;
}

function status(name, summe) {
  if (OHNE_ZIEL[name]) return "";
  return summe < MIN ? "unter" : summe > MAX ? "ueber" : "im";
}

function detail(name, m, heute) {
  var max = Math.max.apply(null, m.wochen.concat([1]));
  var h = '<div class="mk-det"><div class="mk-wo">' + m.wochen.map(function (v, i) {
    var st = status(name, v);
    return '<div><b>' + zahl(v) + '</b><i class="' + st + '" style="height:' + Math.max(2, Math.round(v / max * 44)) + 'px"></i>' +
      "<span>ab " + kurzDatum(heute - (WOCHEN - i) * 7 + 1) + "</span></div>";
  }).join("") + "</div>";
  var ue = Object.keys(m.ueb).sort(function (a, b) { return (m.ueb[a].halb - m.ueb[b].halb) || (m.ueb[b].n - m.ueb[a].n); });
  if (ue.length) h += '<div class="mk-wh">Woher die Sätze kommen (Ø pro Woche)</div>' + ue.map(function (u) {
    return '<div class="mk-ue' + (m.ueb[u].halb ? " halb" : "") + '"><span>' + esc(u) + (m.ueb[u].halb ? " (indirekt)" : "") + "</span><b>" + zahl(m.ueb[u].n) + "</b></div>";
  }).join("");
  if (OHNE_ZIEL[name]) h += '<div class="mk-hin">Ohne Zielband: Die HSR-Sätze richten sich nach der Achillessehne.</div>';
  return h + "</div>";
}

function zeile(name, m, heute) {
  var s = m.direkt + m.halb, st = status(name, s), auf = offen === name;
  var pd = Math.min(100, m.direkt / SKALA * 100), ph = Math.min(100 - pd, m.halb / SKALA * 100);
  return '<div class="mk-z"><button type="button" class="mk-b" data-mk="' + esc(name) + '" aria-expanded="' + auf + '">' +
    '<span class="mk-n">' + esc(name) + "<small>zuletzt 7 Tage: " + zahl(m.wochen[WOCHEN - 1]) + (OHNE_ZIEL[name] ? " · " + OHNE_ZIEL[name] : "") + "</small></span>" +
    '<span class="mk-bar"><i class="t"></i>' +
      (OHNE_ZIEL[name] ? "" : '<i class="z" style="left:' + (MIN / SKALA * 100) + "%;width:" + ((MAX - MIN) / SKALA * 100) + '%"></i>') +
      (pd ? '<i class="d' + (ph ? "" : " solo") + '" style="width:' + pd + '%"></i>' : "") +
      (ph ? '<i class="h' + (pd ? "" : " solo") + '" style="left:' + pd + "%;width:" + ph + '%"></i>' : "") + "</span>" +
    '<span class="mk-v">' + (st ? '<i class="' + st + '"></i>' : "") + zahl(s) + "</span>" +
    "<i class=" + (auf ? "chev-d" : "chev-r") + "></i></button>" + (auf ? detail(name, m, heute) : "") + "</div>";
}

function innen() {
  var all = typeof loadEntries === "function" ? loadEntries() : [];
  var r = rechne(all, todayStr());
  function liste(st) {
    return Object.keys(r.muskeln).filter(function (n) { var m = r.muskeln[n]; return status(n, m.direkt + m.halb) === st; })
      .sort(function (a, b) { var x = r.muskeln[a], y = r.muskeln[b]; return (x.direkt + x.halb) - (y.direkt + y.halb); });
  }
  var unter = liste("unter"), ueber = liste("ueber"), fremd = Object.keys(r.fremd);
  return '<div class="mk-t">Sätze pro Muskel und Woche</div>' +
    '<div class="mk-s">Ø ' + kurzDatum(r.heute - WOCHEN * 7 + 1) + "–" + kurzDatum(r.heute) + " · alle Studios</div>" +
    (unter.length ? '<div class="mk-f"><i class="unter"></i>Unter ' + MIN + ": " + unter.join(", ") + "</div>" : "") +
    (ueber.length ? '<div class="mk-f"><i class="ueber"></i>Über ' + MAX + ": " + ueber.join(", ") + "</div>" : "") +
    (!unter.length && !ueber.length ? '<div class="mk-f"><i class="im"></i>Alle im Zielband</div>' : "") +
    '<div class="mk-l"><span><i class="d"></i>direkt</span><span><i class="h"></i>indirekt (zählt halb)</span><span><i class="z"></i>Zielband ' + MIN + "–" + MAX + "</span></div>" +
    GRUPPEN.map(function (g) {
      return '<div class="mk-g">' + g.name + "<small>Ø/Woche</small></div>" + g.m.map(function (n) { return zeile(n, r.muskeln[n], r.heute); }).join("");
    }).join("") +
    (fremd.length ? '<div class="mk-hin">Nicht zugeordnet: ' + fremd.map(function (u) { return esc(u) + " (" + r.fremd[u] + ")"; }).join(", ") + "</div>" : "");
}

var cssDa = false;
function css() {
  if (cssDa) return; cssDa = true;
  var st = document.createElement("style");
  st.textContent =
    "#mk-karte{background:var(--surface);border:1px solid var(--border);border-radius:12px;padding:14px 14px 6px;margin-bottom:14px}" +
    ".mk-t{font-size:16px;font-weight:700}.mk-s{font-size:12px;color:var(--muted);margin-top:3px}" +
    ".mk-f{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin-top:10px}" +
    ".mk-f i,.mk-v i{width:8px;height:8px;border-radius:50%;flex:none}" +
    ".mk-f .unter,.mk-v .unter{background:var(--amb)}.mk-f .im,.mk-v .im{background:var(--go-dot)}.mk-f .ueber,.mk-v .ueber{background:var(--blue-2)}" +
    ".mk-l{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:10px;font-size:11px;color:var(--muted)}" +
    ".mk-l span{display:flex;align-items:center;gap:5px}.mk-l i{width:14px;height:8px;border-radius:4px}.mk-l .d{background:var(--neutral)}.mk-l .h{background:var(--ch-lbl)}.mk-l .z{background:var(--go-line);height:12px}" +
    ".mk-g{display:flex;justify-content:space-between;align-items:baseline;font-family:var(--fd);font-size:16px;letter-spacing:1.5px;text-transform:uppercase;color:var(--muted);margin:14px 0 2px}.mk-g small{font-family:var(--fb);font-size:11px;letter-spacing:0;text-transform:none;padding-right:22px}" +
    ".mk-z{border-top:1px solid var(--border)}" +
    ".mk-b{display:grid;grid-template-columns:112px minmax(0,1fr) 52px 14px;column-gap:8px;align-items:center;width:100%;height:52px;padding:0;border:none;background:transparent;color:var(--text);font-family:var(--fb);text-align:left;cursor:pointer}" +
    ".mk-n{font-size:14px;font-weight:600;line-height:18px;white-space:nowrap}.mk-n small{display:block;font-size:11px;font-weight:400;line-height:15px;color:var(--muted)}" +
    ".mk-bar{position:relative;display:block;height:28px}.mk-bar i{position:absolute;top:9px;height:10px}" +
    ".mk-bar .t{left:0;right:0;border-radius:4px;background:var(--fill-1)}.mk-bar .z{top:0;height:28px;box-sizing:border-box;background:var(--go-bg);border:solid var(--go-dot);border-width:0 1.5px}" +
    ".mk-bar .d{left:0;border-radius:4px 0 0 4px;background:var(--neutral)}.mk-bar .h{border-radius:0 4px 4px 0;background:var(--ch-lbl)}.mk-bar .solo{border-radius:4px}" +
    ".mk-v{display:flex;align-items:center;justify-content:flex-end;gap:6px;font-size:16px;font-weight:700;font-variant-numeric:tabular-nums}" +
    ".mk-det{padding:4px 0 14px}.mk-wo{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-items:end;text-align:center}" +
    ".mk-wo b{display:block;font-size:13px}.mk-wo i{display:block;margin-top:3px;border-radius:4px 4px 0 0;background:var(--ch-lbl)}.mk-wo .unter{background:var(--amb)}.mk-wo .im{background:var(--go-dot)}.mk-wo .ueber{background:var(--blue-2)}" +
    ".mk-wo span{display:block;font-size:11px;color:var(--muted);border-top:1px solid var(--border);padding-top:4px}" +
    ".mk-wh{font-size:11px;font-weight:700;color:var(--muted);margin:12px 0 2px}" +
    ".mk-ue{display:flex;justify-content:space-between;gap:8px;font-size:13px;line-height:22px}.mk-ue b{font-weight:600;font-variant-numeric:tabular-nums}.mk-ue.halb span{color:var(--muted)}" +
    ".mk-hin{font-size:11px;color:var(--muted);line-height:1.45;padding:8px 0}";
  document.head.appendChild(st);
}

document.addEventListener("click", function (e) {
  var b = e.target && e.target.closest ? e.target.closest("#mk-karte [data-mk]") : null;
  if (!b) return;
  var n = b.getAttribute("data-mk");
  offen = offen === n ? "" : n;
  var k = document.getElementById("mk-karte");
  k.innerHTML = innen();
  var neu = k.querySelector('[data-mk="' + n + '"]');
  if (neu) neu.focus({ preventScroll: true });
});

window.tlMuskel = {
  html: function () { css(); return '<div id="mk-karte">' + innen() + "</div>"; },
  rechne: rechne, map: MAP        // für Tests/Review
};
})();
