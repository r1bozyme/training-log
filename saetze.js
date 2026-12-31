/* ═══════════════════════════════════════════════════
   saetze.js – Eintrag-Tab Satz für Satz (29.11.2026, Variante B)

   Baut das Eintragsformular um, ohne sein Datenmodell zu ändern:
   Gespeichert wird weiter über saveEntry (index.html) aus den alten
   Feldern f-gew, f-s1…f-s4, f-not. Diese Felder bleiben im DOM, nur
   versteckt; die neue Oberfläche schreibt in sie hinein.

   - KOPF: Datum und Studio in einer Zeile statt zwei Blöcken.
   - ÜBUNG: darunter „Übung 2 von 6“ und „Nächste ›“ (nächste im Plan).
   - HEUTE-KARTE: Gewicht groß (vorbelegt von progress.js), ↑-Hinweis,
     Sätze × Repzone, Schwelle und eine Zeile Status. Ziel-Kasten,
     Progressions-Band und „Letztes Training“ liegen aufklappbar unter
     „Plan & Verlauf“ (Zustand in tlui-werte, Zweig sz.plan).
   - SATZZEILEN: Satz · zuletzt (grau) · kg · Wdh · Haken. Wdh-Platzhalter
     = Wert vom letzten Mal. Der Haken übernimmt den Platzhalter, wenn
     nichts getippt ist, und startet die Pause (startTimer, progress.js).
     Summe der Wdh gegen die Schwelle zählt mit.
   - GEWICHT JE SATZ (Variante A): Gespeichert wird ein Gewicht je Übung
     (Satz 1 = f-gew). Ändert man es in einer späteren Zeile, übernehmen
     die folgenden offenen Sätze den Wert; beim Speichern kommt ein
     Vermerk wie „S3–S4: 90 kg“ in die Notiz. Export, Progression und
     Kraftindex bleiben unverändert (Summe zählt diese Sätze voll mit).
     14.12.: Die Spalte „zuletzt“ liest diesen Vermerk wieder aus
     (kgLetzt), statt für alle Sätze das Übungsgewicht zu zeigen.
   - ZUSATZSATZ (24.12.): „+ Satz“ unter der letzten Zeile, bis höchstens
     4 Sätze (S1–S4). Hatte das letzte Training mehr Sätze als der Plan,
     steht die Zeile gleich da. Für die Schwelle zählen nur die geplanten
     Sätze (planSaetze in progress.js), der Zusatzsatz steht als „+ 12“
     daneben und zählt voll in „Sätze pro Muskel“ (muskel.js).
   - PAUSE: Timer steht direkt unter den Sätzen (klebt seit 02.12. nicht mehr),
     Knopf +30 (pgTimerPlus). Der Tempo-Coach (tempo.js) zieht mit.
   - NOTIZ / ↑ ERHÖHEN: kleine Knöpfe statt Feld und Schalter; die Notiz
     erscheint, sobald sie Text hat oder angetippt wird.
   - SPEICHERN klebt unten über der Leiste und zeigt „2 / 4 Sätze“.
     02.12.: Dock – läuft die Pause, steht sie kompakt links neben
     SPEICHERN (Zeit + ■ Stopp, +30); die Karte klebt nicht mehr oben.
     03.12.: Während die Pause läuft, ist die Karte unter den Sätzen
     ausgeblendet (sonst stand die Zeit doppelt da); gestoppt oder
     abgelaufen („done“) erscheint sie wieder.
     Nach dem Speichern wird der Knopf selbst ~1,5 s grün „GESPEICHERT ✓“
     (window.szGespeichert, aufgerufen aus saveEntry) – keine Meldung mehr.

   Haken sind nur Anzeige (nicht gespeichert); sie gehen beim Wechsel der
   Übung, nach dem Speichern und beim Abbrechen zurück. Beim Bearbeiten
   gelten Sätze mit Wert als erledigt.
   Liest progress.js (pgInfo, pgTimerPlus, startTimer), studio.js,
   tempo.js (#tc-box). Lädt nach uebung.js. Keine eigenen tl-Keys.
   ═══════════════════════════════════════════════════ */
(function () {
"use strict";

var done = [false, false, false, false];
var kgRow = [null, null, null, null];   // null = folgt Satz 1 (f-gew)
var extra = 0;                             // per „+ Satz“ ergänzte Zeilen
var exName = null;

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; }
function kgTxt(n) { return String(n).replace(".", ","); }
function ui() { try { return JSON.parse(localStorage.getItem("tlui-werte")) || {}; } catch (e) { return {}; } }
function setUi(k, v) { var s = ui(); s.sz = s.sz || {}; s.sz[k] = v; try { localStorage.setItem("tlui-werte", JSON.stringify(s)); } catch (e) {} }
function editing() { return typeof editId !== "undefined" && editId !== null; }
function dm(d) { return d ? String(d).slice(8, 10) + "." + String(d).slice(5, 7) + "." : ""; }

var CSS = [
  ".sz-hide { display:none !important; }",
  ".sz-kopf { display:flex; gap:8px; margin-bottom:12px; align-items:stretch; }",
  ".sz-kopf > input { flex:0 0 40%; margin:0 !important; min-width:0; box-sizing:border-box; }",
  ".sz-kopf .st-row { flex:1; min-width:0; margin:0 !important; display:flex; align-items:stretch; }",
  ".sz-kopf .st-row select { height:auto !important; margin:0 !important; min-width:0; }",
  ".sz-kopf .st-ed { height:auto !important; align-self:stretch; margin:0 0 0 8px !important; }",
  ".sz-nav { display:flex; align-items:center; justify-content:space-between; gap:8px; margin:-8px 0 12px; font-size:12px; color:var(--muted); font-weight:600; }",
  ".sz-next { min-height:40px; padding:0 14px; border-radius:8px; border:1px solid var(--border); background:var(--surface); color:var(--text); font-family:var(--fb); font-size:13px; font-weight:700; cursor:pointer; }",
  ".sz-card { background:var(--surface); border:1px solid var(--border); border-radius:12px; margin-bottom:12px; overflow:hidden; }",
  ".sz-top { display:flex; align-items:flex-end; justify-content:space-between; gap:10px; padding:14px 16px 8px; }",
  ".sz-l { font-size:11px; font-weight:700; letter-spacing:1.5px; color:var(--muted); }",
  ".sz-kg { display:flex; align-items:baseline; gap:6px; flex-wrap:wrap; }",
  ".sz-kg b { font-family:var(--fd); font-size:44px; font-weight:400; line-height:1; color:var(--text); }",
  ".sz-kg span { font-size:16px; font-weight:600; color:var(--text-2); }",
  ".sz-up { font-size:12px; font-weight:700; color:var(--go); background:var(--go-bg); border-radius:8px; padding:3px 7px; }",
  ".sz-rz { text-align:right; font-size:12px; color:var(--text-2); line-height:1.5; }",
  ".sz-st { padding:0 16px 12px; font-size:12px; color:var(--text-2); line-height:1.45; }",
  ".sz-st.hit { color:var(--go); font-weight:600; }",
  ".sz-more { display:flex; justify-content:space-between; align-items:center; width:100%; min-height:44px; padding:0 16px; border:none; border-top:1px solid var(--border); background:transparent; font-family:var(--fb); font-size:13px; font-weight:600; color:var(--text-2); cursor:pointer; }",
  ".sz-mehr { padding:4px 12px 2px; }",
  ".sz-tab { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:6px 0 4px; margin-bottom:12px; }",
  ".sz-r { display:grid; grid-template-columns:30px 1fr 72px 64px 48px; gap:6px; padding:5px 12px; align-items:center; }",
  ".sz-h { font-size:11px; font-weight:700; letter-spacing:1px; color:var(--muted); padding-top:6px; padding-bottom:2px; }",
  ".sz-r.ok { background:var(--go-bg); }",
  ".sz-n { font-family:var(--fd); font-size:16px; color:var(--text-2); }",
  ".sz-p { font-size:13px; color:var(--muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }",
  ".sz-r input { box-sizing:border-box; width:100%; height:44px; margin:0; padding:0 4px; border:1px solid var(--field-bd); border-radius:8px; background:var(--surface); color:var(--text); text-align:center; font-family:var(--fb); font-size:16px; font-weight:700; }",
  ".sz-r input.anders { border-color:var(--push-bd); background:var(--push-bg); }",
  ".sz-ck { width:48px; height:44px; border-radius:8px; border:none; background:var(--fill-1); color:var(--muted); display:flex; align-items:center; justify-content:center; cursor:pointer; }",
  ".sz-r.ok .sz-ck { background:var(--go); color:var(--on-neutral); }",
  ".sz-ck svg { width:20px; height:20px; fill:none; stroke:currentColor; stroke-width:2.2; stroke-linecap:round; stroke-linejoin:round; }",
  ".sz-sum { display:flex; align-items:center; gap:10px; padding:10px 12px 8px; font-size:13px; font-weight:700; color:var(--text); }",
  ".sz-bar { flex:1; height:6px; border-radius:3px; background:var(--fill-1); overflow:hidden; }",
  ".sz-bar i { display:block; height:100%; background:var(--go); }",
  ".sz-zus { color:var(--muted); font-weight:600; white-space:nowrap; }",
  ".sz-dazu { display:block; width:calc(100% - 24px); min-height:44px; margin:4px 12px 0; border:1.5px dashed var(--border); border-radius:8px; background:transparent; color:var(--muted); font-family:var(--fb); font-size:13px; font-weight:600; cursor:pointer; }",
  ".sz-hin { padding:0 12px 6px; font-size:12px; color:var(--muted); }",
  "#timer-wrap { padding:10px 14px; }",
  ".sz-plus { min-width:44px; min-height:44px; margin-right:8px; border:none; border-radius:8px; background:var(--fill-1); color:var(--text); font-family:var(--fb); font-size:13px; font-weight:700; cursor:pointer; }",
  ".sz-acts { display:flex; gap:8px; margin-bottom:12px; }",
  ".sz-act { flex:1; min-height:44px; border-radius:12px; border:1.5px dashed var(--border); background:transparent; color:var(--text-2); font-family:var(--fb); font-size:13px; font-weight:600; cursor:pointer; }",
  ".sz-act.on { border-style:solid; border-color:var(--go-bd); background:var(--go-bg); color:var(--go); }",
  ".sz-mit-dock #timer-wrap.running { display:none; }",
  ".sz-dock { position:sticky; bottom:calc(86px + var(--sb)); z-index:4; display:flex; gap:8px; align-items:stretch; margin-bottom:8px; }",
  ".sz-dock #save-btn { flex:1; min-width:0; margin:0; white-space:nowrap; }",
  ".sz-dock.an #save-btn { letter-spacing:2px; padding-left:8px; padding-right:8px; }",
  ".sz-dock.an #save-btn::after { content:none; }",
  "#save-btn.sz-ok { background:var(--go); color:var(--on-neutral); }",
  "#save-btn.sz-ok[data-n]::after { content:none; }",
  ".sz-mini { display:flex; align-items:center; gap:8px; padding:0 14px; min-height:44px; border:2px solid var(--neutral); border-radius:12px; background:var(--surface); color:var(--text); font-family:var(--fd); font-size:26px; letter-spacing:1px; cursor:pointer; }",
  ".sz-mini i { font-style:normal; font-size:14px; color:var(--alarm); }",
  ".sz-d30 { min-width:48px; border:none; border-radius:12px; background:var(--fill-1); color:var(--text); font-family:var(--fb); font-size:13px; font-weight:700; cursor:pointer; }",
  ".sz-mini[hidden], .sz-d30[hidden] { display:none; }",
  "#save-btn[data-n]::after { content:attr(data-n); font-family:var(--fb); font-size:13px; letter-spacing:0; margin-left:10px; color:var(--on-neutral-2); }"
].join("\n");

/* ─── Aufbau ─────────────────────────────────────── */
function build() {
  if ($("sz-tab")) return true;
  var sel = $("f-uebung"), gew = $("f-gew"), sr = document.querySelector("#view-add .sr");
  var date = $("f-date"), hint = $("hint");
  if (!sel || !gew || !sr || !date || !hint) return false;

  var st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  /* Kopf: Datum + Studio in einer Zeile (Labels weg) */
  var dl = date.previousElementSibling, row = $("f-studio") && $("f-studio").parentNode;
  var kopf = document.createElement("div");
  kopf.className = "sz-kopf";
  date.parentNode.insertBefore(kopf, date);
  kopf.appendChild(date);
  if (dl && dl.classList.contains("fl")) dl.classList.add("sz-hide");
  if (row && row.classList.contains("st-row")) {
    var sl = row.previousElementSibling;
    if (sl && sl.classList.contains("fl")) sl.classList.add("sz-hide");
    kopf.appendChild(row);
  }

  /* Übungs-Navigation unter der Auswahl (nach uebung.js' Freitext-Zeile) */
  var nav = document.createElement("div");
  nav.className = "sz-nav"; nav.id = "sz-nav";
  nav.innerHTML = '<span id="sz-pos"></span><button type="button" class="sz-next" id="sz-next">Nächste ›</button>';
  var after = sel.nextElementSibling && sel.nextElementSibling.id !== "hint" ? sel.nextElementSibling : sel;
  after.parentNode.insertBefore(nav, after.nextSibling);
  $("sz-next").addEventListener("click", naechste);

  /* Heute-Karte; Ziel-Kasten, Band und Letztes Training wandern hinein */
  var card = document.createElement("div");
  card.className = "sz-card"; card.id = "sz-card";
  card.innerHTML = '<div class="sz-top"><div><div class="sz-l">HEUTE</div><div class="sz-kg" id="sz-kg"></div></div>'
    + '<div class="sz-rz" id="sz-rz"></div></div><div class="sz-st" id="sz-st"></div>'
    + '<button type="button" class="sz-more" id="sz-more" aria-expanded="false">Plan &amp; Verlauf <span id="sz-mchev"><i class=chev-r></i></span></button>'
    + '<div class="sz-mehr sz-hide" id="sz-mehr"></div>';
  hint.parentNode.insertBefore(card, hint);
  var mehr = $("sz-mehr");
  ["hint", "pg-band", "last-entry"].forEach(function (id) { var el = $(id); if (el) mehr.appendChild(el); });
  $("sz-more").addEventListener("click", function () { setUi("plan", !(ui().sz && ui().sz.plan)); planZeigen(); });
  planZeigen();

  /* Satztabelle anstelle von Gewicht + Wiederholungen */
  var gl = gew.previousElementSibling, rl = sr.previousElementSibling;
  var tab = document.createElement("div");
  tab.className = "sz-tab"; tab.id = "sz-tab";
  var gruppe = (gl && gl.classList.contains("fl")) ? gl : gew;
  gruppe.parentNode.insertBefore(tab, gruppe);
  [gl, gew, rl, sr].forEach(function (el) { if (el && (el === gew || el === sr || el.classList.contains("fl"))) el.classList.add("sz-hide"); });

  /* Timer direkt unter die Sätze, mit +30 */
  var tw = $("timer-wrap");
  if (tw) {
    tab.parentNode.insertBefore(tw, tab.nextSibling);
    var plus = document.createElement("button");
    plus.type = "button"; plus.className = "sz-plus"; plus.id = "sz-plus"; plus.textContent = "+30";
    plus.addEventListener("click", function () { if (window.pgTimerPlus) window.pgTimerPlus(30); });
    var btn = $("timer-btn");
    if (btn) btn.parentNode.insertBefore(plus, btn);
    var tc = $("tc-box");
    if (tc) tw.parentNode.insertBefore(tc, tw.nextSibling);
  }

  /* Dock (02.12.): SPEICHERN klebt unten; läuft die Pause, steht sie
     kompakt links daneben (Zeit + ■ = Stopp, +30). Die Timer-Karte unter
     den Sätzen klebt nicht mehr oben (verdeckte Knöpfe) und ist seit
     03.12. ausgeblendet, solange die Pause läuft (Klasse sz-mit-dock). */
  var sb0 = $("save-btn");
  if (sb0) {
    var dock = document.createElement("div");
    dock.className = "sz-dock"; dock.id = "sz-dock";
    dock.innerHTML = '<button type="button" class="sz-mini" id="sz-mini" hidden aria-label="Pause läuft – antippen stoppt"></button>'
      + '<button type="button" class="sz-d30" id="sz-d30" hidden aria-label="Pause 30 Sekunden länger">+30</button>';
    sb0.parentNode.insertBefore(dock, sb0);
    dock.appendChild(sb0);
    var va = $("view-add"); if (va) va.classList.add("sz-mit-dock");
    $("sz-mini").addEventListener("click", function () { if (typeof toggleTimer === "function") toggleTimer(); });
    $("sz-d30").addEventListener("click", function () { if (window.pgTimerPlus) window.pgTimerPlus(30); });
    if (tw && window.MutationObserver) new MutationObserver(dockSync).observe(tw, { attributes: true, childList: true, subtree: true, characterData: true });
    dockSync();
  }

  /* Notiz und ↑ als kleine Knöpfe */
  var not = $("f-not"), nl = not && not.previousElementSibling, trow = $("trow");
  var acts = document.createElement("div");
  acts.className = "sz-acts";
  acts.innerHTML = '<button type="button" class="sz-act" id="sz-not">+ Notiz</button>'
    + '<button type="button" class="sz-act" id="sz-up">↑ nächstes Mal erhöhen</button>';
  var anker = nl && nl.classList.contains("fl") ? nl : not;
  if (anker) anker.parentNode.insertBefore(acts, anker);
  if (trow) trow.classList.add("sz-hide");
  $("sz-not").addEventListener("click", function () { notizZeigen(true); if (not) not.focus(); });
  $("sz-up").addEventListener("click", function () { if (typeof window.toggleErhoehen === "function") window.toggleErhoehen(); acts_(); });
  notizZeigen(false);
  return true;
}

function planZeigen() {
  var offen = !!(ui().sz && ui().sz.plan);
  $("sz-mehr").classList.toggle("sz-hide", !offen);
  $("sz-mchev").innerHTML = offen ? "<i class=chev-d></i>" : "<i class=chev-r></i>";
  $("sz-more").setAttribute("aria-expanded", offen ? "true" : "false");
}
function notizZeigen(an) {
  var not = $("f-not"), nl = not && not.previousElementSibling;
  if (!not) return;
  var zeig = an || String(not.value || "").trim() !== "";
  not.classList.toggle("sz-hide", !zeig);
  if (nl && nl.classList.contains("fl")) nl.classList.toggle("sz-hide", !zeig);
  $("sz-not").classList.toggle("sz-hide", zeig);
}
function acts_() {
  var on = $("trow") && $("trow").classList.contains("on");
  var b = $("sz-up");
  if (b) { b.classList.toggle("on", !!on); b.textContent = on ? "↑ nächstes Mal erhöhen ✓" : "↑ nächstes Mal erhöhen"; }
}

function naechste() {
  var sel = $("f-uebung");
  if (!sel || !sel.options.length) return;
  var i = sel.selectedIndex;
  if (i < sel.options.length - 1) {
    sel.selectedIndex = i + 1;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
}

/* ─── Zeichnen ───────────────────────────────────── */
function nPlan(ex) { var n = ex && ex.saetze ? ex.saetze : 4; return Math.max(1, Math.min(4, n)); }
/* Sichtbare Zeilen: Plan, per „+ Satz“ ergänzte, schon ausgefüllte und so
   viele wie beim letzten Mal – höchstens 4 (Datenmodell S1–S4) */
function nSaetze(info) {
  var n = Math.min(4, nPlan(info && info.ex) + extra), last = info && info.last;
  for (var i = n; i < 4; i++) {
    var f = $("f-s" + (i + 1));
    if ((f && String(f.value).trim() !== "") || (!editing() && last && num(last["s" + (i + 1)]) > 0)) n = i + 1;
  }
  return n;
}
function infoJetzt() {
  var sel = $("f-uebung");
  return (window.pgInfo && window.pgInfo(sel ? sel.value : "")) || {};
}
/* Summe gegen die Schwelle: nur die geplanten Sätze, Zusatzsätze extra */
function sumHtml(info) {
  var np = nPlan(info.ex), s = 0, zus = 0, sw = info.schwelle;
  for (var i = 0; i < 4; i++) {
    var v = num($("f-s" + (i + 1)) && $("f-s" + (i + 1)).value);
    if (v !== null) { if (i < np) s += v; else zus += v; }
  }
  return (sw ? '<div class="sz-bar"><i style="width:' + Math.min(100, Math.round(s / sw * 100)) + '%"></i></div>Summe ' + s + ' / ' + sw : 'Summe ' + s + ' Wdh') +
    (zus ? '<span class="sz-zus">+ ' + zus + '</span>' : '');
}
function satzDazu() {
  var N = nSaetze(infoJetzt());
  if (N >= 4) return;
  var pause = done[N - 1], tw = $("timer-wrap");
  extra++;
  render();
  /* Satz davor schon abgehakt: Pause startet jetzt, falls keine läuft */
  if (pause && !(tw && tw.classList.contains("running")) && typeof window.startTimer === "function") window.startTimer();
}
function kgOf(i) { return kgRow[i] !== null ? kgRow[i] : ($("f-gew") ? $("f-gew").value : ""); }

function render() {
  if (!build()) return;
  var sel = $("f-uebung"), name = sel ? sel.value : "";
  var info = window.pgInfo ? window.pgInfo(name) : { ex: null, st: null, schwelle: null, last: null, up: false };
  var ex = info.ex, last = info.last, N = nSaetze(info);

  /* Position im Plan */
  if (sel) {
    $("sz-pos").textContent = sel.options.length ? "Übung " + (sel.selectedIndex + 1) + " von " + sel.options.length : "";
    $("sz-next").disabled = sel.selectedIndex >= sel.options.length - 1;
    $("sz-next").style.visibility = sel.selectedIndex >= sel.options.length - 1 ? "hidden" : "";
  }

  /* Heute-Karte */
  var w = $("f-gew").value;
  $("sz-kg").innerHTML = w ? '<b>' + esc(kgTxt(w)) + '</b><span>kg</span>' + (info.up ? '<span class="sz-up">↑ +' + esc(kgTxt(Math.round((num(w) - num(last && last.gewicht)) * 100) / 100)) + ' kg</span>' : '')
                           : '<b>–</b><span>kg eintragen</span>';
  if (info.up && !(last && num(last.gewicht) !== null && num(w) !== null)) $("sz-kg").innerHTML = '<b>' + esc(kgTxt(w)) + '</b><span>kg</span><span class="sz-up">↑ erhöhen</span>';
  $("sz-rz").innerHTML = ex ? esc(ex.saetze + " × " + (info.repzone || ex.repzone)) + " Wdh" + (info.schwelle ? "<br>Summe ≥ " + info.schwelle : "") : "";
  var st = info.st, txt = "", hit = false;
  if (st) {
    if (st.state === "treffer") { txt = "Schwelle erreicht: " + st.summe + " / " + st.schwelle + " am " + dm(st.date) + " · Wdh fallen anfangs, das ist eingeplant."; hit = true; }
    else if (st.state === "offen") txt = "Zuletzt " + st.summe + " / " + st.schwelle + " am " + dm(st.date) + " · noch " + st.fehlt + " Wdh bis zur Erhöhung.";
    else if (st.state === "teil") txt = "Letzte Einheit unvollständig (" + st.saetze + " Sätze) – zählt nicht.";
    else if (st.state === "gesperrt") txt = st.grund || "";
    else if (st.state === "erledigt") txt = "Erhöhung umgesetzt – Plan beim Review nachziehen.";
    else txt = "Noch keine vergleichbare Einheit – heute ist die Basislinie.";
  }
  if (last && !txt) txt = "Zuletzt " + dm(last.date) + ".";
  $("sz-st").textContent = txt;
  $("sz-st").className = "sz-st" + (hit ? " hit" : "");

  /* Sätze */
  var h = '<div class="sz-r sz-h"><span>SATZ</span><span>ZULETZT</span><span style="text-align:center">KG</span><span style="text-align:center">WDH</span><span></span></div>';
  var nOk = 0;
  for (var i = 0; i < N; i++) {
    var f = $("f-s" + (i + 1)), v = f ? f.value : "";
    var prev = last ? last["s" + (i + 1)] : "";
    var lk = last ? kgLetzt(last, i) : null;
    var pk = lk !== null ? kgTxt(lk) + " × " + (prev || "–") : (prev ? prev + " Wdh" : "–");
    var k = kgOf(i), anders = i > 0 && num(k) !== null && num(k) !== num($("f-gew").value);
    if (done[i]) nOk++;
    h += '<div class="sz-r' + (done[i] ? ' ok' : '') + '">'
      + '<span class="sz-n">' + (i + 1) + '</span><span class="sz-p">' + esc(pk) + '</span>'
      + '<input type="number" inputmode="decimal" step="0.5" aria-label="Gewicht Satz ' + (i + 1) + '" data-k="' + i + '" value="' + esc(k) + '"' + (anders ? ' class="anders"' : '') + '>'
      + '<input type="number" inputmode="numeric" aria-label="Wiederholungen Satz ' + (i + 1) + '" data-w="' + i + '" placeholder="' + esc(prev || "–") + '" value="' + esc(v) + '">'
      + '<button type="button" class="sz-ck" data-c="' + i + '" aria-label="Satz ' + (i + 1) + ' erledigt" aria-pressed="' + done[i] + '"><svg viewBox="0 0 20 20"><path d="M5 10.5l3.2 3.2L15 7"/></svg></button></div>';
  }
  if (N < 4) h += '<button type="button" class="sz-dazu" data-dazu="1">+ Satz</button>';
  h += '<div class="sz-sum">' + sumHtml(info) + '</div>';
  var verm = vermerk(N);
  if (verm) h += '<div class="sz-hin">Wird als Notiz vermerkt: ' + esc(verm) + '</div>';
  $("sz-tab").innerHTML = h;

  var sb = $("save-btn");
  if (sb) sb.setAttribute("data-n", "· " + nOk + " / " + N + " Sätze");
  notizZeigen(false);
  acts_();
}

/* Bestätigung nach dem Speichern: SPEICHERN wird ~1,5 s grün (02.12.) */
var okT = null;
window.szGespeichert = function () {
  var sb = $("save-btn");
  if (!sb) return;
  clearTimeout(okT);
  sb.classList.add("sz-ok"); sb.textContent = "GESPEICHERT ✓";
  okT = setTimeout(function () {
    sb.classList.remove("sz-ok");
    if (!editing()) sb.textContent = "SPEICHERN";
  }, 1500);
};

/* Dock: Mini-Timer spiegelt #timer-wrap (Klasse running, #timer-disp) */
function dockSync() {
  var tw = $("timer-wrap"), mini = $("sz-mini"), d30 = $("sz-d30");
  if (!mini) return;
  var an = !!(tw && tw.classList.contains("running"));
  mini.hidden = !an; if (d30) d30.hidden = !an;
  if ($("sz-dock")) $("sz-dock").classList.toggle("an", an);   // Satzzähler weicht der Zeit
  if (an) {
    var t = ($("timer-disp") && $("timer-disp").textContent) || "";
    var h = esc(t) + "<i>■</i>";
    if (mini.innerHTML !== h) mini.innerHTML = h;
  }
}

/* Gewicht von Satz i (0-basiert) im letzten Training: Übungsgewicht,
   außer der Notiz-Vermerk „S3: 45 kg“ / „S3–S4: 90 kg“ nennt ein anderes
   (14.12.: Spalte „zuletzt“ zeigte sonst das Übungsgewicht für alle Sätze) */
function kgLetzt(e, i) {
  var g = num(e.gewicht), re = /S(\d)\s*(?:[–-]\s*S(\d))?\s*:\s*(\d+(?:[.,]\d+)?)\s*kg/g, m;
  var t = String(e.notiz || "");
  while ((m = re.exec(t))) {
    var a = +m[1], b = m[2] ? +m[2] : a;
    if (i + 1 >= a && i + 1 <= b) return num(m[3]);
  }
  return g;
}

/* Vermerk „S3–S4: 90 kg“ für Sätze mit abweichendem Gewicht */
function vermerk(N) {
  var g = num($("f-gew") && $("f-gew").value), teile = [], i = 1;
  if (g === null) return "";
  while (i < N) {
    var k = num(kgOf(i)), f = $("f-s" + (i + 1));
    if (k !== null && k !== g && f && String(f.value).trim() !== "") {
      var j = i;
      while (j + 1 < N && num(kgOf(j + 1)) === k && $("f-s" + (j + 2)) && String($("f-s" + (j + 2)).value).trim() !== "") j++;
      teile.push("S" + (i + 1) + (j > i ? "–S" + (j + 1) : "") + ": " + kgTxt(k) + " kg");
      i = j + 1;
    } else i++;
  }
  return teile.join(", ");
}

/* ─── Eingaben ───────────────────────────────────── */
function onInput(e) {
  var t = e.target;
  if (t.hasAttribute("data-k")) {
    var i = +t.getAttribute("data-k");
    if (i === 0) {
      var g = $("f-gew");
      g.value = t.value;
      g.dispatchEvent(new Event("input", { bubbles: true }));   // progress.js: Vorbelegung endet
      for (var j = 1; j < 4; j++) if (!done[j]) kgRow[j] = null;
    } else {
      for (var m = i; m < 4; m++) if (m === i || !done[m]) kgRow[m] = t.value;
    }
    t.classList.toggle("anders", i > 0 && num(t.value) !== num($("f-gew").value));
  } else if (t.hasAttribute("data-w")) {
    var f = $("f-s" + (+t.getAttribute("data-w") + 1));
    if (f) f.value = t.value;
    summeNeu();
  }
}
function onChange(e) { if (e.target.hasAttribute("data-k")) render(); }
function summeNeu() {
  /* nur Summe und Zähler – Fokus im Feld bleibt */
  var el = document.querySelector("#sz-tab .sz-sum");
  if (el) el.innerHTML = sumHtml(infoJetzt());
}
function onClick(e) {
  if (e.target.closest && e.target.closest("[data-dazu]")) { satzDazu(); return; }
  var b = e.target.closest ? e.target.closest("[data-c]") : null;
  if (!b) return;
  var i = +b.getAttribute("data-c"), f = $("f-s" + (i + 1));
  if (!f) return;
  if (done[i]) { done[i] = false; render(); return; }
  var inp = document.querySelector('#sz-tab input[data-w="' + i + '"]');
  if (String(f.value).trim() === "") {
    var ph = inp ? inp.getAttribute("placeholder") : "";
    if (num(ph) === null) { if (inp) inp.focus(); return; }
    f.value = ph;
  }
  done[i] = true;
  var N = nSaetze(infoJetzt());
  render();
  if (i < N - 1 && typeof window.startTimer === "function") window.startTimer();
}

/* ─── Zustand zurücksetzen ───────────────────────── */
function frisch() {
  done = [false, false, false, false];
  kgRow = [null, null, null, null];
  extra = 0;
  if (editing()) for (var i = 0; i < 4; i++) { var f = $("f-s" + (i + 1)); done[i] = !!(f && String(f.value).trim()); }
}

/* Werte, die andere Module setzen (Tempo-Coach füllt das nächste leere
   Satzfeld), in die Zeilen übernehmen – nicht während man tippt */
function abgleich() {
  var v = $("view-add");
  if (!v || !v.classList.contains("active") || !$("sz-tab")) return;
  var a = document.activeElement, neu = false;
  document.querySelectorAll("#sz-tab input[data-w]").forEach(function (inp) {
    var f = $("f-s" + (+inp.getAttribute("data-w") + 1));
    if (f && inp !== a && inp.value !== f.value) neu = true;
  });
  var k0 = document.querySelector('#sz-tab input[data-k="0"]');
  if (k0 && k0 !== a && k0.value !== $("f-gew").value) neu = true;
  if (neu) render();
}

function hook() {
  var oH = window.refreshHint;
  if (typeof oH === "function") window.refreshHint = function () {
    oH.apply(this, arguments);
    var n = $("f-uebung") ? $("f-uebung").value : null;
    if (n !== exName) { exName = n; frisch(); }
    render();
  };
  var oR = window.resetForm;
  if (typeof oR === "function") window.resetForm = function () { oR.apply(this, arguments); frisch(); render(); };
  var oE = window.startEdit;
  if (typeof oE === "function") window.startEdit = function () { oE.apply(this, arguments); frisch(); render(); };
  var oS = window.saveEntry;
  if (typeof oS === "function") window.saveEntry = function () {
    /* Vermerk für abweichende Gewichte in die Notiz, dann normal speichern */
    var N = nSaetze(infoJetzt());
    var v = vermerk(N), not = $("f-not");
    if (v && not && String(not.value).indexOf(v) === -1) not.value = (String(not.value).trim() ? String(not.value).trim() + " · " : "") + v;
    return oS.apply(this, arguments);
  };
  var oT = window.toggleErhoehen;
  if (typeof oT === "function") window.toggleErhoehen = function () { var r = oT.apply(this, arguments); acts_(); return r; };
}

function init() {
  if (!build()) return;
  hook();
  var tab = $("sz-tab");
  tab.addEventListener("input", onInput);
  tab.addEventListener("change", onChange);
  tab.addEventListener("click", onClick);
  $("f-not").addEventListener("blur", function () { notizZeigen(false); });
  document.addEventListener("tl:view", function (e) { if (e.detail.view === "add") render(); });
  setInterval(abgleich, 700);
  exName = $("f-uebung").value;
  frisch();
  render();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
