/* ═══════════════════════════════════════════════════
   abend.js – Abend-Solver (02.12.2026, Review)

   „Was esse ich heute Abend?“ – 2–3 konkrete Kombinationen in Gramm
   bzw. Stück, die das freie Budget füllen. Rein lokal, keine KI:

   BUDGET   foodBudgetFrei (tracker.js): Tagesrest minus noch fehlende
            Fixbasis-Posten. Fett und kcal sind Obergrenzen, Protein
            Mindestziel, KH füllen auf (Regel vom 18.11.).
   ZUTATEN  Was in den letzten 28 Tagen mindestens 2× erfasst wurde,
            ohne Fixbasis, Getränke und Schätzposten. Rolle nach
            Energieanteil: Protein (≥ 30 % aus Eiweiß), KH (≥ 55 % aus
            KH), Fett (≥ 60 % aus Fett), Gemüse (< 60 kcal je 100 g).
   SUCHE    Je (ohne/Protein) × KH × (ohne/Fett) × (ohne/Gemüse) ein Raster
            der Mengen im Bereich der bisher gegessenen Portionen
            (½ kleinste bis 1½ größte). Bewertung: Abstand zu den freien
            kcal (drüber doppelt), Fett über dem Rest ×2, fehlendes
            Protein, ungewohnte Portionsgrößen, fehlender Vorrat.
            Paare, die nie in derselben Mahlzeit erfasst wurden, kosten Punkte
            (höchstens eines erlaubt) – die Vorschläge bleiben bei echten
            Kombinationen wie Pasta + Pesto oder Toast + Quark + Butter.
            Ausgabe: die beste Kombination je KH-Quelle; davon zuerst die
            beste je Art (Brot, Pasta, anderes), aufgefüllt auf drei.
   VORRAT   vrRest (vorrat.js): Rest in Produkteinheiten, wo erfasst.
            Reicht er nicht, sinkt die Kombination und trägt einen Hinweis.

   Aufruf aus Ernährung › Heute (Zeile Restbudget, tracker.js):
   tlAbend.open(). „Eintragen“ schreibt alle Posten über foodAddMulti.
   Bottom-Sheet mit den Klassen von dialog.js (.ask-…), Android-Zurück
   über tlBackLayer. Keine eigenen tl-Keys.
   ═══════════════════════════════════════════════════ */
(function () {
"use strict";

var TAGE = 28, MIN_N = 2;
var RAUS = /bier|bräu|alkoholfrei|wein|sekt|schätz|pizza|kuchen|pommes|restaurant|hotel|cappu|latte|kaffee|saft|cola|schorle|riegel|\d\s*l\b/i;
var ov = null, sh = null, release = null, vorschlaege = [];

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]; }); }
function readJSON(k, fb) { try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? fb : v; } catch (e) { return fb; } }
function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
function n0(x) { return Math.round(x).toLocaleString("de-DE"); }
function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.floor(s.length / 2)]; }

/* ─── Zutaten aus den letzten Wochen ─────────────── */
function zutaten() {
  var food = readJSON("tl-f", {}), cfg = readJSON("tl-fg", {});
  var basis = {}; (cfg.basis || []).forEach(function (b) { if (b.on) basis[b.pid] = 1; });
  var P = {}; (window.foodProducts ? window.foodProducts() : []).forEach(function (p) { P[p.id] = p; });
  var von = new Date(); von.setDate(von.getDate() - TAGE); von = iso(von);
  var cnt = {};
  Object.keys(food).forEach(function (d) {
    if (d < von) return;
    (food[d] || []).forEach(function (it) {
      if (!it.pid || basis[it.pid] || !P[it.pid] || it.est) return;
      var c = cnt[it.pid] || (cnt[it.pid] = { n: 0, m: [], t: [] });
      c.n++; if (it.id) c.t.push(it.id); if (it.menge > 0) c.m.push(it.menge);
    });
  });
  var out = { p: [], kh: [], f: [], veg: [] };
  Object.keys(cnt).forEach(function (pid) {
    var c = cnt[pid], pr = P[pid];
    if (c.n < MIN_N || !c.m.length || pr.unit === "ml" || RAUS.test(pr.n)) return;
    var ref = pr.ref || 1, kcal = Number(pr.kcal) || 0;
    if (kcal <= 0) return;
    var z = { pid: pid, n: pr.n, unit: pr.unit, ref: ref, cnt: c.n,
      je: { kcal: kcal / ref, kh: (Number(pr.kh) || 0) / ref, f: (Number(pr.f) || 0) / ref, p: (Number(pr.p) || 0) / ref } };
    var stueck = ref === 1;
    z.step = stueck ? 1 : (kcal > 500 ? 5 : 10);
    var lo = Math.min.apply(null, c.m), hi = Math.max.apply(null, c.m);
    z.med = median(c.m);
    z.lo = Math.max(z.step, Math.round(lo * 0.5 / z.step) * z.step);
    z.hi = Math.max(z.lo, Math.round(hi * 1.5 / z.step) * z.step);
    /* höchstens ~12 Stufen je Zutat, sonst wird die Suche auf dem Handy zäh */
    var grob = Math.ceil((z.hi - z.lo) / z.step / 12);
    if (grob > 1) z.step *= grob;
    var sp = z.je.p * 4 / z.je.kcal, sk = z.je.kh * 4 / z.je.kcal, sf = z.je.f * 9 / z.je.kcal;
    if (!stueck && kcal < 60) out.veg.push(z);
    else if (sp >= 0.3) out.p.push(z);
    else if (sk >= 0.55) out.kh.push(z);
    else if (sf >= 0.6) out.f.push(z);
  });
  var byN = function (a, b) { return b.cnt - a.cnt; };
  out.p.sort(byN); out.kh.sort(byN); out.f.sort(byN); out.veg.sort(byN);
  out.p = out.p.slice(0, 4); out.kh = out.kh.slice(0, 5); out.f = out.f.slice(0, 3); out.veg = out.veg.slice(0, 1);
  /* Mahlzeiten, in denen zwei Zutaten zusammen erfasst sind (Posten-IDs =
     Zeitstempel, ≤ 60 min auseinander) – so bleiben die Kombinationen bei
     dem, was tatsächlich zusammen gegessen wird (Pasta + Pesto, Toast +
     Quark + Butter), statt rein rechnerisch */
  var coC = {};
  out.co = function (a, b) {
    var k = a < b ? a + "|" + b : b + "|" + a;
    if (coC[k] !== undefined) return coC[k];
    var ta = cnt[a] ? cnt[a].t : [], tb = cnt[b] ? cnt[b].t : [], n = 0;
    ta.forEach(function (x) { if (tb.some(function (y) { return Math.abs(x - y) <= 36e5; })) n++; });
    return (coC[k] = n);
  };
  return out;
}

function vorratRest(pid) { try { return window.vrRest ? window.vrRest(pid) : null; } catch (e) { return null; } }

/* ─── Suche ─────────────────────────────────────── */
function mengen(z) { var a = []; for (var m = z.lo; m <= z.hi + 1e-9; m += z.step) a.push(Math.round(m * 10) / 10); return a; }

function loese(Z, F, alle) {
  var best = {};   // je KH-Quelle die beste Kombination
  var fette = [null].concat(Z.f), vegs = [null].concat(Z.veg), prots = [null].concat(Z.p);
  prots.forEach(function (zp) {
    var mp = zp ? mengen(zp) : [0];
    Z.kh.forEach(function (zk) {
      var mk = mengen(zk);
      fette.forEach(function (zf) {
        var mf = zf ? mengen(zf).slice(0, 8) : [0];
        vegs.forEach(function (zv) {
          var mv = zv ? [zv.med] : [0];
          var teile = [zp, zk, zf, zv];
          /* Paare, die nie am selben Tag gegessen wurden, kosten Punkte */
          var fremd = 0, da = teile.filter(Boolean);
          for (var x = 0; x < da.length; x++) for (var y = x + 1; y < da.length; y++) if (!Z.co(da[x].pid, da[y].pid)) fremd++;
          if (fremd > 1) return;
          mp.forEach(function (a) { mk.forEach(function (b) { mf.forEach(function (c) { mv.forEach(function (d) {
            var m = [a, b, c, d], s = { kcal: 0, kh: 0, f: 0, p: 0 }, abw = 0;
            for (var i = 0; i < 4; i++) {
              var z = teile[i]; if (!z) continue;
              s.kcal += z.je.kcal * m[i]; s.kh += z.je.kh * m[i]; s.f += z.je.f * m[i]; s.p += z.je.p * m[i];
              abw += Math.abs(m[i] / z.med - 1) * 0.6;
            }
            var dk = s.kcal - F.kcal;
            var sc = Math.abs(dk) / 40 * (dk > 0 ? 2 : 1) + abw + fremd * 4;
            sc += F.f >= 0 ? Math.max(0, s.f - F.f) * 2 : s.f * 0.5;
            if (F.p > 0) sc += Math.max(0, F.p - s.p) / 3;
            var k = zk.pid;
            if (!best[k] || sc < best[k].sc) best[k] = { sc: sc, teile: teile.slice(), m: m.slice(), s: s };
          }); }); }); });
        });
      });
    });
  });
  /* Vorrat: reicht er nicht, Abzug und Hinweis */
  var liste = Object.keys(best).map(function (k) {
    var r = best[k]; r.vorrat = [];
    r.teile.forEach(function (z, i) {
      if (!z) return;
      var rest = vorratRest(z.pid);
      if (rest === null) return;
      if (rest + 1e-9 < r.m[i]) { r.sc += 3; r.vorrat.push("laut Vorrat " + (rest > 0 ? "nur " + n0(rest) + " " + einheit(z, rest) : "leer") + ": " + kurz(z.n)); }
      else r.vorrat.push("✓ " + kurz(z.n) + " im Vorrat");
    });
    return r;
  });
  liste.sort(function (a, b) { return a.sc - b.sc; });
  if (alle) return liste;
  /* Abwechslung: zuerst die beste je Art (Brot, Pasta, anderes), dann nach Punkten */
  var art = function (r) { var z = r.teile[1]; return z.ref === 1 || /brot|toast|semmel|bröt/i.test(z.n) ? "brot" : /pasta|penne|fusilli|tortiglioni|spirelli|nudel|spaghetti|rigate/i.test(z.n) ? "pasta" : "x"; };
  var wahl = [], arten = {};
  liste.forEach(function (r) { var a = art(r); if (!arten[a]) { arten[a] = 1; wahl.push(r); } });
  liste.forEach(function (r) { if (wahl.indexOf(r) < 0) wahl.push(r); });
  wahl = wahl.slice(0, 3);
  wahl.sort(function (a, b) { return a.sc - b.sc; });
  return wahl;
}

function einheit(z, m) {
  if (z.ref === 100) return z.unit === "ml" ? "ml" : "g";
  return z.unit || (m === 1 ? "Stück" : "Stück");
}
function kurz(n) { return String(n).split(/[,(]/)[0].trim(); }

/* ─── Sheet ─────────────────────────────────────── */
var CSS = [
  ".abd-k { border:1px solid var(--border); border-radius:12px; padding:12px 14px; margin-top:12px; }",
  ".abd-k.b1 { border-color:var(--go-bd); background:var(--go-bg); }",
  ".abd-i { display:flex; justify-content:space-between; gap:10px; font-size:14px; color:var(--text); padding:3px 0; }",
  ".abd-i b { font-weight:700; white-space:nowrap; }",
  ".abd-s { display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-top:8px; text-align:center; }",
  ".abd-s div { background:var(--fill-1); border-radius:8px; padding:6px 2px; font-size:14px; font-weight:700; color:var(--text); }",
  ".abd-s div.warn { color:var(--bad); }",
  ".abd-s span { display:block; font-size:10.5px; font-weight:600; color:var(--muted); }",
  ".abd-v { font-size:12px; color:var(--muted); margin-top:6px; }",
  ".abd-go { display:block; width:100%; min-height:44px; margin-top:10px; border:none; border-radius:10px; background:var(--neutral); color:var(--on-neutral); font-family:var(--fb); font-size:14px; font-weight:700; cursor:pointer; }",
  ".abd-x { display:block; width:100%; min-height:44px; margin-top:14px; border:1.5px solid var(--border); border-radius:10px; background:transparent; color:var(--text-2); font-family:var(--fb); font-size:14px; font-weight:700; cursor:pointer; }",
  ".fp-abend { display:inline-flex; align-items:center; min-height:36px; margin-top:6px; padding:0 12px; border:1.5px solid var(--border); border-radius:18px; background:transparent; color:var(--text); font-family:var(--fb); font-size:12.5px; font-weight:700; cursor:pointer; }"
].join("\n");

function zu() {
  if (!ov) return;
  var o = ov, s = sh; ov = sh = null;
  o.classList.remove("in"); s.classList.remove("in");
  setTimeout(function () { o.remove(); s.remove(); }, 220);
  if (release) { var r = release; release = null; r(); }
}

function karte(r, i) {
  var h = '<div class="abd-k' + (i === 0 ? " b1" : "") + '">';
  r.teile.forEach(function (z, j) {
    if (!z) return;
    h += '<div class="abd-i"><span>' + esc(z.n) + '</span><b>' + String(r.m[j]).replace(".", ",") + " " + esc(einheit(z, r.m[j])) + "</b></div>";
  });
  var F = r.F, s = r.s;
  var zelle = function (v, l, warn) { return '<div' + (warn ? ' class="warn"' : '') + '>' + n0(v) + "<span>" + l + "</span></div>"; };
  h += '<div class="abd-s">' + zelle(s.kcal, "kcal", s.kcal > F.kcal + 80) + zelle(s.kh, "KH g") +
       zelle(s.f, "Fett g", F.f >= 0 && s.f > F.f + 0.5) + zelle(s.p, "Prot. g", F.p > 0 && s.p < F.p - 0.5) + "</div>";
  if (r.vorrat.length) h += '<div class="abd-v">' + r.vorrat.map(esc).join(" · ") + "</div>";
  return h + '<button type="button" class="abd-go" data-i="' + i + '">Eintragen</button></div>';
}

function open() {
  var B = window.foodBudgetFrei ? window.foodBudgetFrei() : null;
  if (!B) { if (window.showFlash) showFlash("Ernährung nicht bereit"); return; }
  var F = B.frei, Z = zutaten(), body;
  if (F.kcal < 250) {
    body = '<div class="ask-x">Frei sind nur noch <b>' + n0(Math.max(0, F.kcal)) + ' kcal</b> – dafür braucht es kein Abendessen mehr, höchstens einen kleinen Snack.</div>';
    vorschlaege = [];
  } else if (!Z.p.length || !Z.kh.length) {
    body = '<div class="ask-x">Zu wenige Zutaten in den letzten vier Wochen erfasst (je mindestens ' + MIN_N + '× eine Eiweiß- und eine KH-Quelle).</div>';
    vorschlaege = [];
  } else {
    vorschlaege = loese(Z, F);
    vorschlaege.forEach(function (r) { r.F = F; });
    body = vorschlaege.map(karte).join("");
  }
  var kopf = 'Frei: <b>' + n0(Math.max(0, F.kcal)) + ' kcal</b> · Fett ≤ <b>' + n0(Math.max(0, F.f)) + ' g</b>' +
    (F.p > 0 ? ' · Protein ≥ <b>' + n0(F.p) + ' g</b>' : ' · Protein erreicht') +
    (B.fehlt.length ? '\nNoch reserviert für die Fixbasis: ' + esc(B.fehlt.length > 3 ? B.fehlt.length + " Posten" : B.fehlt.join(", ")) : "") +
    (F.kcal > 1200 ? '\nMittagessen noch nicht erfasst? Dann gilt das Budget für beides – erst Mittag eintragen.' : "");

  if (window.tlAsk && window.tlAsk.css) window.tlAsk.css();   // Sheet-Stil aus dialog.js
  ov = document.createElement("div"); ov.className = "ask-ov";
  sh = document.createElement("div"); sh.className = "ask-sh"; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-label", "Abendessen-Vorschläge");
  sh.innerHTML = '<div class="ask-grip"></div><div class="ask-t">Abendessen</div><div class="ask-x">' + kopf + "</div>" + body +
    '<div class="ask-x" style="font-size:12px">Aus dem, was du in den letzten vier Wochen gegessen hast. Mengen im Bereich deiner üblichen Portionen.</div>' +
    '<button type="button" class="abd-x" data-x="1">Schließen</button>';
  document.body.appendChild(ov); document.body.appendChild(sh);
  ov.addEventListener("click", zu);
  sh.addEventListener("click", function (e) {
    if (e.target.closest("[data-x]")) { zu(); return; }
    var b = e.target.closest("[data-i]"); if (!b) return;
    var r = vorschlaege[+b.getAttribute("data-i")]; if (!r) return;
    var list = []; r.teile.forEach(function (z, j) { if (z) list.push({ pid: z.pid, menge: r.m[j] }); });
    zu();
    if (window.foodAddMulti) window.foodAddMulti(list);
  });
  requestAnimationFrame(function () { if (ov) { ov.classList.add("in"); sh.classList.add("in"); } });
  if (window.tlBackLayer) release = window.tlBackLayer(function () { release = null; zu(); });
}

var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
window.tlAbend = { open: open, _zutaten: zutaten, _loese: loese };
})();
