/* ═══════════════════════════════════════════════════
   druck.js – sichtbare Rückmeldung beim Drücken (07.12.2026)

   Problem: index.html schaltet das Android-Tipp-Highlight global ab
   (-webkit-tap-highlight-color: transparent), aber nur wenige Knöpfe
   haben eine eigene :active-Regel. Beim Tippen passierte deshalb
   sichtbar nichts, bis die Aktion fertig war.

   Lösung: ein zentraler Zuhörer (Delegation am document) statt einer
   :active-Regel pro Knopf-Klasse. Beim pointerdown bekommt das nächste
   antippbare Element die Klasse .tl-pressed: leicht kleiner + blasser,
   nur transform/opacity (150 ms rein, Mindest-Sichtdauer 120 ms, damit
   auch ein schneller Tipp zu sehen ist). Scrollen (pointercancel oder
   > 10 px Bewegung) bricht die Markierung ab.

   Größenabhängig: kleine Knöpfe scale .96, breite Elemente (> 220 px)
   nur .985, hohe Elemente (> 140 px, z. B. ganze Karten) nur Opacity.
   Elemente, die schon ein transform tragen (schwebende Knöpfe mit
   translate), bekommen nur Opacity, damit sie nicht springen.

   Ausnahmen: disabled, Eingabefelder, data-nodruck. Neue Knöpfe
   brauchen keine eigene :active-Regel mehr. Keine Farben, kein Storage.
   ═══════════════════════════════════════════════════ */
(function () {
  var SEL = 'button, a[href], [onclick], [role="button"], .clickable, summary, .tap';
  var MIN = 120, MOVE = 10;
  var cur = null, t0 = 0, x0 = 0, y0 = 0, timer = null;

  var CSS = [
    ".tl-pressed { transition: transform 150ms ease-out, opacity 150ms ease-out !important; opacity: .7 !important; }",
    ".tl-pressed.tl-s { transform: scale(.96) !important; }",
    ".tl-pressed.tl-wide { transform: scale(.985) !important; }",
    ".tl-pressed.tl-big, .tl-pressed.tl-keep { opacity: .75 !important; }",
    "@media (prefers-reduced-motion: reduce) { .tl-pressed.tl-s, .tl-pressed.tl-wide { transform: none !important; } }"
  ].join("\n");
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  function ziel(el) {
    var t = el && el.closest ? el.closest(SEL) : null;
    if (!t || t === document.body || t === document.documentElement) return null;
    if (t.disabled || t.getAttribute("aria-disabled") === "true") return null;
    if (t.closest("[data-nodruck]")) return null;
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return null;
    return t;
  }

  function los(sofort) {
    if (!cur) return;
    var el = cur; cur = null;
    clearTimeout(timer);
    var rest = sofort ? 0 : Math.max(0, MIN - (Date.now() - t0));
    timer = setTimeout(function () { el.classList.remove("tl-pressed", "tl-s", "tl-wide", "tl-big", "tl-keep"); }, rest);
  }

  document.addEventListener("pointerdown", function (e) {
    if (e.button > 0) return;
    if (cur) los(true);
    var t = ziel(e.target);
    if (!t) return;
    var r = t.getBoundingClientRect();
    var tf = getComputedStyle(t).transform;
    if (tf && tf !== "none") t.classList.add("tl-keep");
    else if (r.height > 140) t.classList.add("tl-big");
    else if (r.width > 220) t.classList.add("tl-wide");
    else t.classList.add("tl-s");
    t.classList.add("tl-pressed");
    cur = t; t0 = Date.now(); x0 = e.clientX; y0 = e.clientY;
  }, { passive: true, capture: true });

  document.addEventListener("pointermove", function (e) {
    if (cur && (Math.abs(e.clientX - x0) > MOVE || Math.abs(e.clientY - y0) > MOVE)) los(true);
  }, { passive: true, capture: true });

  document.addEventListener("pointerup", function () { los(false); }, { passive: true, capture: true });
  document.addEventListener("pointercancel", function () { los(true); }, { passive: true, capture: true });
  window.addEventListener("blur", function () { los(true); });
})();
