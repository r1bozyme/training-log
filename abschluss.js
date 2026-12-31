/* ═══════════════════════════════════════════════════
   abschluss.js – Zusammenfassung nach dem Training (30.11.2026)

   Vorbild: Abschluss-Screens von Ladder / Nike Run Club (Pixlpin).
   - Im Eintrag-Tab erscheint ab der ersten gespeicherten Übung des
     gewählten Tages der Knopf „✓ Training beenden“ (Variante A: man
     entscheidet selbst, wann Schluss ist – kein Automatismus, weil
     Einheiten oft kombiniert und Übungen getauscht werden).
   - Im Log hat jede Tageskarte unten „Zusammenfassung ›“, damit sie
     auch nachträglich aufrufbar ist (logkarten.js ruft tlAbschluss).
   - Inhalt für einen Tag: Studio und Einheiten, vier Kacheln (Übungen,
     Sätze, Wdh, bewegte Tonnen = Σ kg × Wdh), Vergleich je Übung mit
     ihrem letzten Mal im selben Studio (zuerst Gewicht, bei gleichem
     Gewicht Summe der Wdh – Anzeige „+5 kg“ bzw. „+2 Wdh“; seit 30.11.
     abends statt kg × Wdh, das eine Gewichtssteigerung als Rückschritt
     zählte),
     ↑ wo die Summe der Wdh die Schwelle erreicht (pgInfo, progress.js)
     oder ↑ manuell gesetzt ist. Heute zusätzlich „Zu Hause ca. …“ aus
     Fahrzeit + Nachlauf der Heimkehr-Prognose (heimkehr.js) mit Teilen.
   - 07.12.: Heute zusätzlich „☕ Siebträger an“ (kaffee.js, Home-Assistant-
     Webhook auf dem Heimserver).
   - Vollbild-Ebene über der Ansicht; Zurück-Geste schließt nur sie
     (tlBackLayer, back.js).
   Liest tl-e über loadEntries (index.html). Keine eigenen Storage-Keys.
   ═══════════════════════════════════════════════════ */
(function () {
"use strict";

var box = null, release = null;

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; }
function de(n, d) { return Number(n).toLocaleString("de-DE", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
function eintraege() { try { return typeof loadEntries === "function" ? loadEntries() : JSON.parse(localStorage.getItem("tl-e")) || []; } catch (e) { return []; } }
function heute() { return typeof todayStr === "function" ? todayStr() : (function () { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); })(); }
function studio(e) { return window.tlStudio && typeof window.tlStudio.label === "function" ? window.tlStudio.label(e) : String(e.studio || ""); }
function reps(e) { return [e.s1, e.s2, e.s3, e.s4].map(num).filter(function (x) { return x !== null; }); }
function summe(a) { return a.reduce(function (s, x) { return s + x; }, 0); }
var WT = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
function kopf(d) { var t = new Date(d + "T12:00:00"); return WT[t.getDay()] + " " + d.slice(8, 10) + "." + d.slice(5, 7) + "."; }

/* ─── Auswertung eines Tages ─────────────────────── */
function auswerten(d) {
  var alle = eintraege();
  var tag = alle.filter(function (e) { return e.date === d; });
  if (!tag.length) return null;
  tag.sort(function (a, b) { return (a.id || 0) - (b.id || 0); });
  var studios = {}, einh = [];
  tag.forEach(function (e) {
    var s = studio(e); studios[s] = (studios[s] || 0) + 1;
    if (einh.indexOf(e.einheit) === -1) einh.push(e.einheit);
  });
  einh.sort(function (a, b) { return ["Pull", "Push", "Legs"].indexOf(a) - ["Pull", "Push", "Legs"].indexOf(b); });
  var tagStudio = Object.keys(studios).sort(function (a, b) { return studios[b] - studios[a]; })[0] || "";

  var saetze = 0, wdh = 0, kgw = 0, besser = 0, gleich = 0, schlechter = 0, neu = 0, hoch = 0;
  var zeilen = tag.map(function (e) {
    var r = reps(e), g = num(e.gewicht) || 0, sum = summe(r), vol = g * sum;
    saetze += r.length; wdh += sum; kgw += vol;
    /* letztes Mal: gleiche Übung, früherer Tag, gleiches Studio */
    var s = studio(e), prev = null;
    alle.forEach(function (x) {
      if (x.uebung !== e.uebung || x.date >= d || studio(x) !== s) return;
      if (!prev || x.date > prev.date || (x.date === prev.date && (x.id || 0) > (prev.id || 0))) prev = x;
    });
    /* Vergleich wie die Progression selbst: zuerst das Gewicht, bei
       gleichem Gewicht die Summe der Wdh. Mehr Gewicht ist Fortschritt,
       auch wenn dabei Wiederholungen fehlen (kg × Wdh hat das als
       Rückschritt gewertet, 30.11.). */
    /* Zusatzsätze („+ Satz“, 24.12.) zählen im Volumen, nicht im Vergleich */
    var info = window.pgInfo ? window.pgInfo(e.uebung, e) : null;
    var pn = (info && info.ex && info.ex.saetze) || 4, psum = summe(r.slice(0, pn));
    var art, dkg = null, dwdh = null;
    if (!prev) { art = "neu"; neu++; }
    else {
      dkg = g - (num(prev.gewicht) || 0); dwdh = psum - summe(reps(prev).slice(0, pn));
      var dv = Math.abs(dkg) > 0.01 ? dkg : dwdh;
      if (dv > 0) { art = "besser"; besser++; } else if (dv < 0) { art = "schlechter"; schlechter++; } else { art = "gleich"; gleich++; }
    }
    var sw = info && info.schwelle;
    var up = !!e.erhoehen || (sw && psum >= sw && r.length >= ((info.ex && info.ex.saetze) || r.length));
    if (up) hoch++;
    return { n: e.uebung, g: g, r: r, dkg: dkg, dwdh: dwdh, art: art, up: up, prev: prev };
  });
  return { d: d, studio: tagStudio, einh: einh, n: tag.length, saetze: saetze, wdh: wdh, t: kgw / 1000,
           besser: besser, gleich: gleich, schlechter: schlechter, neu: neu, hoch: hoch, zeilen: zeilen };
}

/* ─── Zu Hause ca. (nur heute) ───────────────────── */
function heim() {
  if (!window.tlHeimkehr || typeof window.tlHeimkehr.prognose !== "function") return null;
  var P;
  try { P = window.tlHeimkehr.prognose(); } catch (e) { return null; }
  if (!P || P.fahrt == null) return null;
  var t = new Date(Date.now() + ((P.nach || 0) + P.fahrt) * 60000);
  t.setMinutes(Math.ceil(t.getMinutes() / 5) * 5, 0, 0);
  return String(t.getHours()).padStart(2, "0") + ":" + String(t.getMinutes()).padStart(2, "0");
}
function teilen(uhr) {
  var txt = "Training fertig – bin ca. " + uhr + " zu Hause 🏠";
  if (navigator.share) { navigator.share({ text: txt }).catch(function () {}); return; }
  var ok = function () { if (typeof window.showFlash === "function") window.showFlash("Kopiert: " + txt); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, ok); else ok();
}

/* ─── Ansicht ────────────────────────────────────── */
var CSS = [
  "#ab-box { position:fixed; inset:0; z-index:180; background:var(--bg); overflow-y:auto; -webkit-overflow-scrolling:touch; }",
  "#ab-box[hidden] { display:none; }",
  ".ab-in { max-width:520px; margin:0 auto; padding:calc(18px + env(safe-area-inset-top, 0px)) 16px calc(24px + var(--sb)); display:flex; flex-direction:column; gap:14px; }",
  ".ab-hd { display:flex; justify-content:space-between; align-items:flex-start; }",
  ".ab-k { font-size:11px; font-weight:700; letter-spacing:1.8px; color:var(--muted); text-transform:uppercase; }",
  ".ab-t { font-family:var(--fd); font-size:36px; line-height:1.1; margin-top:4px; color:var(--text); }",
  ".ab-u { font-size:14px; color:var(--text-2); margin-top:2px; }",
  ".ab-x { width:44px; height:44px; border:none; background:transparent; color:var(--text-2); font-size:22px; cursor:pointer; }",
  ".ab-tiles { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); gap:8px; }",
  ".ab-tile { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:10px 4px; text-align:center; }",
  ".ab-tile b { display:block; font-family:var(--fd); font-size:26px; font-weight:400; line-height:1.1; color:var(--text); white-space:nowrap; }",
  ".ab-tile span { font-size:11px; color:var(--muted); }",
  ".ab-hit { display:flex; gap:12px; align-items:center; padding:12px 16px; border-radius:12px; background:var(--go-bg); border:1px solid var(--go-bd); color:var(--go); }",
  ".ab-hit b { font-family:var(--fd); font-size:36px; font-weight:400; line-height:1; white-space:nowrap; }",
  ".ab-hit div { font-size:13px; line-height:1.4; }",
  ".ab-list { background:var(--surface); border:1px solid var(--border); border-radius:16px; padding:4px 16px; }",
  ".ab-r { display:grid; grid-template-columns:1fr auto 30px; gap:8px; align-items:center; padding:9px 0; border-top:1px solid var(--border); }",
  ".ab-r.h { border-top:none; font-size:11px; font-weight:700; letter-spacing:1px; color:var(--muted); padding:8px 0 4px; }",
  ".ab-n { font-size:14px; font-weight:600; color:var(--text); }",
  ".ab-m { font-size:12px; color:var(--muted); }",
  ".ab-p { font-size:13px; font-weight:700; color:var(--muted); text-align:right; }",
  ".ab-p.besser { color:var(--go); }",
  ".ab-p.schlechter { color:var(--amb); }",
  ".ab-up { justify-self:center; }",
  ".ab-acts { display:flex; gap:8px; }",
  ".ab-home { flex:1; min-height:52px; border-radius:12px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-family:var(--fb); font-size:14px; font-weight:700; cursor:pointer; }",
  ".ab-ok { min-width:100px; min-height:52px; border-radius:12px; border:none; background:var(--neutral); color:var(--on-neutral); font-family:var(--fd); font-size:16px; letter-spacing:2px; cursor:pointer; flex:1; }",
  ".ab-home + .ab-ok { flex:0 0 100px; }",
  ".ab-kf { width:100%; min-height:48px; border-radius:12px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-family:var(--fb); font-size:14px; font-weight:700; cursor:pointer; }",
  "#ab-end { width:100%; min-height:48px; margin:0 0 12px; border-radius:12px; border:1.5px solid var(--go-bd); background:var(--go-bg); color:var(--go); font-family:var(--fb); font-size:14px; font-weight:700; cursor:pointer; }",
  ".lk-ab { display:block; width:100%; min-height:44px; margin-top:4px; border:none; border-top:1px solid var(--border); background:transparent; color:var(--text-2); font-family:var(--fb); font-size:13px; font-weight:600; text-align:left; cursor:pointer; }"
].join("\n");

function html(A, uhr) {
  var cmp = A.n - A.neu;
  var satz = A.besser + " / " + cmp;
  var rest = [];
  if (A.gleich) rest.push(A.gleich + " gleich");
  if (A.schlechter) rest.push(A.schlechter + " weniger");
  if (A.neu) rest.push(A.neu + " neu");
  var h = '<div class="ab-in">'
    + '<div class="ab-hd"><div><div class="ab-k">' + kopf(A.d) + (A.studio ? ' · ' + esc(A.studio) : '') + '</div>'
    + '<div class="ab-t">' + (A.d === heute() ? 'TRAINING FERTIG' : 'TRAINING') + '</div>'
    + '<div class="ab-u">' + esc(A.einh.join(" + ")) + '</div></div>'
    + '<button type="button" class="ab-x" aria-label="Schließen" onclick="tlAbschluss.close()">✕</button></div>'
    + '<div class="ab-tiles">'
    + '<div class="ab-tile"><b>' + A.n + '</b><span>Übungen</span></div>'
    + '<div class="ab-tile"><b>' + A.saetze + '</b><span>Sätze</span></div>'
    + '<div class="ab-tile"><b>' + A.wdh + '</b><span>Wdh</span></div>'
    + '<div class="ab-tile"><b>' + de(A.t, 1) + ' t</b><span>bewegt</span></div></div>';
  if (cmp > 0 || A.hoch) {
    h += '<div class="ab-hit"><b>' + satz + '</b><div>' + (cmp ? '<strong>besser als beim letzten Mal</strong>' + (rest.length ? ', ' + rest.join(", ") : '') : 'Erstes Mal für alle Übungen hier')
      + (A.hoch ? '<br>' + A.hoch + (A.hoch === 1 ? ' Übung ist' : ' Übungen sind') + ' nächstes Mal ↑ fällig' : '') + '</div></div>';
  }
  h += '<div class="ab-list"><div class="ab-r h"><span>ÜBUNG</span><span>GG. LETZTES MAL</span><span style="text-align:center">↑</span></div>';
  A.zeilen.forEach(function (z) {
    var p;
    if (z.art === "neu") p = "neu";
    else if (Math.abs(z.dkg) > 0.01) p = (z.dkg > 0 ? "+" : "−") + de(Math.abs(z.dkg), 2).replace(/,?0+$/, "") + " kg";
    else p = z.dwdh ? (z.dwdh > 0 ? "+" : "−") + Math.abs(z.dwdh) + " Wdh" : "±0";
    var titel = z.prev ? "Letztes Mal " + kopf(z.prev.date) + ": " + de(num(z.prev.gewicht) || 0, 2).replace(/,?0+$/, "") + " kg · " + reps(z.prev).join("/") : "";
    h += '<div class="ab-r"><div><div class="ab-n">' + esc(z.n) + '</div><div class="ab-m">' + (z.g ? String(z.g).replace(".", ",") + ' kg · ' : '') + z.r.join("/") + '</div></div>'
      + '<div class="ab-p ' + z.art + '" title="' + esc(titel) + '">' + p + '</div>'
      + '<div class="ab-up">' + (z.up ? '<span class="ubdg">↑</span>' : '') + '</div></div>';
  });
  h += '</div>';
  if (A.d === heute() && window.tlKaffee) h += window.tlKaffee.knopf("ab-kf");   // 07.12.: Siebträger (kaffee.js)
  h += '<div class="ab-acts">'
    + (uhr ? '<button type="button" class="ab-home" onclick="tlAbschluss.teilen(\'' + uhr + '\')">Zu Hause ca. ' + uhr + ' · Teilen</button>' : '')
    + '<button type="button" class="ab-ok" onclick="tlAbschluss.close()">FERTIG</button></div></div>';
  return h;
}

function ensure() {
  if (box) return;
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  box = document.createElement("div"); box.id = "ab-box"; box.hidden = true;
  box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Trainingsabschluss");
  document.body.appendChild(box);
}

function open(d) {
  d = d || ($("f-date") && $("f-date").value) || heute();
  var A = auswerten(d);
  if (!A) { if (typeof window.showFlash === "function") window.showFlash("Noch nichts gespeichert"); return; }
  ensure();
  box.innerHTML = html(A, d === heute() ? heim() : null);
  box.hidden = false; box.scrollTop = 0;
  if (window.tlBackLayer && !release) release = window.tlBackLayer(function () { zu(); });
}
function zu() { if (box) box.hidden = true; release = null; }
function close() { var r = release; zu(); if (r) r(); }

/* ─── Knopf im Eintrag-Tab ───────────────────────── */
function knopf() {
  var sb = $("save-btn");
  if (!sb) return;
  var b = $("ab-end");
  if (!b) {
    ensure();
    b = document.createElement("button");
    b.type = "button"; b.id = "ab-end";
    b.addEventListener("click", function () { open(); });
    var anker = $("sz-dock") || sb;   // 02.12.: SPEICHERN sitzt im Dock (saetze.js)
    anker.parentNode.insertBefore(b, anker);
  }
  var d = ($("f-date") && $("f-date").value) || heute();
  var n = eintraege().filter(function (e) { return e.date === d; }).length;
  var bearb = typeof editId !== "undefined" && editId !== null;
  b.hidden = !n || bearb;
  b.textContent = "✓ Training beenden · " + n + (n === 1 ? " Übung" : " Übungen") + " gespeichert";
}

function init() {
  if (!$("save-btn")) return;
  knopf();
  var oS = window.saveEntry;
  if (typeof oS === "function") window.saveEntry = function () { var r = oS.apply(this, arguments); setTimeout(knopf, 0); return r; };
  var oR = window.resetForm;
  if (typeof oR === "function") window.resetForm = function () { var r = oR.apply(this, arguments); knopf(); return r; };
  var oE = window.startEdit;
  if (typeof oE === "function") window.startEdit = function () { var r = oE.apply(this, arguments); knopf(); return r; };
  var fd = $("f-date");
  if (fd) fd.addEventListener("change", knopf);
  document.addEventListener("tl:view", function (e) { if (e.detail.view === "add") knopf(); });
}

window.tlAbschluss = { open: open, close: close, teilen: teilen, auswerten: auswerten };

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
