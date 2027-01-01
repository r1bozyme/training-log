/* ─────────────────────────────────────────────────────────────
   tracker.js — Makro-Tracking + Abendpensum
   Stand: 30. September 2026 (Rezeptstand Plan-Rev. 30.09.)

   29.11. – Heute aufgeräumt (Variante A):
   · Kacheln zeigen groß, was übrig ist (Protein: offen/erreicht),
     gegessen/Ziel klein darunter. Der Kasten „Restbudget“ ist eine
     Zeile („Noch ~1.670 kcal · eiweiß- und KH-betont, Fett ≤ 44 g“).
   · „Mahlzeiten & Produkte“ zugeklappt (fAddOpen, nur Sitzung); Suche
     und neues Produkt öffnen es von selbst.
   · „✈ Reise-Modus starten“ im Menü „Tag ▴“; oben nur ohne Posten
     (reise.js). Mehr Platz unter dem Inhalt für die schwebenden Knöpfe.

   30.09. – Oktober-Review:
   · Gemüse fest in den Rezepten: Brokkoli TK 200 g in Rezept 1
     und 2, rote Paprika in Rezept 3 (statt "Gemüse gemischt") und
     zum Brot-Abend. Bisher stand Gemüse nur im Plan, im Tracker
     tauchte es an keinem Tag auf.
   · "Heute erfasst": Menge je Posten nachträglich änderbar (✎),
     statt löschen und neu eintragen.
   · Schalter "Geschätzt" neben "Tag abschließen" – schreibt in
     dieselbe Markierung wie der Haken im Werte-Tab.
   · "Tag abschließen" zweimal gedrückt setzt den Haken nicht mehr
     zurück (setKcal ist ein Umschalter).
   · Cappuccino neu: Espresso + ~155 ml Hafermilch = 72 kcal /
     10,7 KH / 2,9 F / 0,6 P je Tasse (vorher 45 / 3,5 / 1,5 / 3 –
     Kuhmilch-Niveau). Eine alte Korrektur aus dem Werte-Editor wird
     einmalig über CAPPU_V entfernt, sonst würde sie den neuen Wert
     überdecken. Bereits erfasste Tage bleiben unverändert.
   · Schalter "Reise" neben "Geschätzt" (30.09., zweiter Schritt):
     trennt Reisetage von einzelnen Ausnahmen zu Hause. Schreibt in
     die Markierung "trip" im Werte-Tab.
   · Werte-Editor: Schrittanzeige 1/4 … 4/4. Abbrechen verwirft
     nicht mehr stillschweigend – bereits geänderte Werte können
     übernommen werden, sonst kommt eine klare Rückmeldung.

   03.10. – Eigene Produkte in den Kategorien:
   · Beim Anlegen wird eine Kategorie gewählt (Vorschlag nach Name),
     das Produkt steht dann in seiner Gruppe statt unter "Eigene".
     Neue Gruppen für Sachen ohne Platz in der Basis: Getränke,
     Süßes & Snacks, Gerichte / Unterwegs.
   · Bestehende "Eigene" werden einmalig einsortiert (OWN_CAT bzw.
     Namensregel), Kategorie nachträglich im aufgeklappten Produkt
     änderbar. Kennzeichen own:1 + kleines "eigen" in der Liste.

   Zweck: Das Restbudget für die Abendmahlzeit lokal ausrechnen,
   statt den Tag jedes Mal als Fließtext zu verschicken.

   Verhältnis zu daily.js: Der Kalorien-Haken (darunter/Ziel/
   darüber) dort bleibt die niedrigschwellige Tagesbewertung und
   die Grundlage der 14-Tage-Punktreihe. Dieses Modul ist die
   optionale Detailebene für Tage, an denen die Zahl gebraucht
   wird. Der Knopf "Tag abschließen" schreibt das Ergebnis in den
   Haken zurück, damit beide Ebenen nicht auseinanderlaufen.

   Bewusst NICHT enthalten: Ballaststoffe. Für die Hälfte der
   Produkte liegt kein belastbarer Etikettenwert vor, und ein
   Ziel von 45–50 g, das gegen halb geratene Zahlen läuft, ist
   schlechter als gar keins. Nachrüstbar, sobald die Werte im
   Produktreview stehen.

   Datenmodell
     tl-f   { "2026-09-05": [ Eintrag, ... ] }
            Eintrag = { id, pid, n, menge, unit, ref, kcal, kh, f, p }
            kcal/kh/f/p beziehen sich IMMER auf ref (100 g bzw.
            1 Stück). Absolutwert = wert * menge / ref. Dadurch
            bleibt die Menge nachträglich änderbar.
     tl-fp  eigene Produkte, gleiche Struktur wie PRODUKTE
     tl-fg  { goal, basis, basisV, ovr, rez }

   chk:1 heißt: Wert geschätzt. Der ?-Marker ist antippbar und
   öffnet den Werte-Editor; korrigierte Werte liegen als Override
   in tl-fg (c.ovr) und ersetzen die eingebauten Zahlen dauerhaft.
   Bereits eingetragene Posten behalten ihre Werte – ein Tag von
   gestern soll sich nicht rückwirkend ändern.

   02.11. – Skyr-Umstellung vollzogen: 500 g Milsani Skyr pro Tag
   (200 g Müsli, 300 g nachmittags mit Banane) ersetzen FAGE 300 g
   und Magerquark 100 g. Basis-Migration V7 setzt gezielt um.

   10.10. – Aldi-Umstellung: Bio Basis Müsli, Walnüsse und Mandeln,
   Bio Sultaninen als Produkte und als Basisposten (zunächst aus).
   Volles Korn Roggen ersetzt Lieken in r1 und r4. Skyr auf das neue
   Etikett (62 kcal / 10,7 g P). Basis-Migration V6 additiv.

   08.10. – Milsani Skyr (Aldi, Etikett) als Produkt und als
   Basisposten (400 g, zunächst aus). Ersetzt Magerquark 100 g und
   FAGE 300 g, sobald die Reste aufgebraucht sind. Rezepte bleiben
   beim Quark – das Abendbrot mit Skyr wird erst getestet.
   Basis-Migration V5 additiv, eigene Mengen und Schalter bleiben.

   06.09. – Abgleich mit Ernährungsplan Rev. 03.09.: Energy-Müsli
   als Standard, Rosinen und zweite Banane neu, Hafermilch 150 → 85 ml,
   FAGE 250 → 300 g. Mittagsrezepte auf das Budget 930 kcal / 40 g F /
   130 g KH neu gerechnet, Tempeh-Bowl durch Ofenkartoffeln ersetzt.
   Abendessen Brot & Quark bleibt bewusst Rezept statt Fixbasis – das
   Restbudget soll weiter den ganzen Abend zeigen, nicht nur die
   Mittagslücke.

   06.09. – Ziel auf 3.000 kcal (einmalige Migration über GOAL_V,
   Datum landet in goalSince). Glycin als Produkt und als
   abschaltbarer Basisposten für Trainingstage. Basis-Migration
   von Reset auf additiv umgestellt.

   05.09. – zweite Fassung:
   · Hafermilch auf echte Etikettenwerte (Minor Figures Barista
     Oat Organic, je 100 ml). Der Platzhalter lag beim Fett fast
     2 g zu niedrig – Barista-Hafer ist fettangereichert.
   · FAGE in der Basis auf 250 g: 100 g morgens ins Müsli,
     150 g nachmittags. Migration über BASIS_V.
   · REZEPTE: Mittag- und Abendessen bestehen aus immer denselben
     vier bis sieben Posten. Einzeln eingetippt ist das der Punkt,
     an dem Tracking im Alltag abbricht – deshalb ein Tap.
   ─────────────────────────────────────────────────────────── */
(function () {
"use strict";

var LOG_KEY = "tl-f", PROD_KEY = "tl-fp", CFG_KEY = "tl-fg";

/* Ziel steht auf dem Stand vor der Erhöhung. Die +250 kcal sind
   für nach der InBody am 06.09. beschlossen – im Tab liegt dafür
   ein Knopf, damit der Wechsel ein datierter Akt ist und nicht
   unbemerkt passiert. */
var GOAL_ALT = { kcal: 2775, kh: 350, f: 82, p: 160 };
var GOAL_NEU = { kcal: 3000, kh: 405, f: 82, p: 160 };

/* 06.09.: InBody gemacht und gegen die Hauswaage gerechnet. Zwei
   unabhängige Fenster (04.08., 04.09.) ergeben +0,05 kg/Woche
   gegen ein Ziel von 0,2 – 2.775 kcal sind Erhaltung. Die
   Erhöhung ist damit beschlossen; GOAL_V schaltet sie einmalig
   um und datiert den Schritt über goalSince. Die Knöpfe bleiben:
   ein späterer Druck auf "2.775 kcal" wird nicht wieder
   überschrieben, weil GOAL_V dann bereits steht. */
var GOAL_V = 2;

/* 31.10. (Review): Oktober-Test ausgewertet. Bei echten 3.000 kcal
   (19.–30.10.) blieb das Gewicht flach, der Zuwachs kam von den
   Tagen mit ~3.100. Variante B: +200 kcal als KH ab dem ersten
   normalen Training nach dem Deload (01.–07.11.). Noch am 31.10.
   korrigiert: Der Energiebilanz-Schätzer (energie.js) sieht über
   den ganzen Oktober Erhaltung ≈ 2.820 ± 85 kcal – die flache
   zweite Hälfte war Rauschen (±0,31 kg/Woche). Deshalb nur +100:
   Ziel 3.100 / 430 g KH, Fixbasis +1 Banane – als Delta auf die
   eigene Menge, nicht als Reset. Schaltet sich am 08.11. selbst,
   datiert und einmalig (novV). */
var GOAL_NOV = { kcal: 3100, kh: 430, f: 82, p: 160 };
var GOAL_NOV_AB = "2026-11-08";
function goalStd() { return todayStr() >= GOAL_NOV_AB ? GOAL_NOV : GOAL_NEU; }
function applyNov() {
  try {
    if (todayStr() < GOAL_NOV_AB) return;
    var c = cfg();
    if (c.novV === 1) return;
    c.goal = { kcal:GOAL_NOV.kcal, kh:GOAL_NOV.kh, f:GOAL_NOV.f, p:GOAL_NOV.p };
    c.goalSince = GOAL_NOV_AB;
    (c.basis || []).forEach(function (b) {
      if (b.pid === "banane") b.menge = (+b.menge || 0) + 1;
    });
    c.novV = 1;
    saveCfg(c);
  } catch (e) {}
}

/* ─── Produktbasis ──────────────────────────────────────────
   Werte je ref-Einheit. Quelle: Etikett, soweit vorhanden.
   chk:1 = geschätzt, beim nächsten Einkauf gegenprüfen. */
var PRODUKTE = [
  // Frühstück
  { id:"menergy", n:"Seitenbacher Energy (Standard)",  g:"Frühstück", ref:100, unit:"g",      kcal:385, kh:59,   f:9,    p:12,   std:100 },
  /* 10.10.: Aldi Bio Basis Müsli Kornmix (750 g). Reine Vollkornflocken
     plus Leinsamen und Kerne, ohne Zucker. 110 g ersetzen 100 g Energy
     kalorisch, bei rund 2 g weniger Fett. */
  { id:"mbasis",  n:"Bio Basis Müsli Kornmix (Aldi)", g:"Frühstück", ref:100, unit:"g",      kcal:357, kh:56.6, f:6.5,  p:12.2, std:110 },
  /* #615 ist die Ausnahme: +3 g Fett, −8 g KH gegenüber Energy – und
     die Rosinen sind hier bereits drin, also nicht zusätzlich dosieren. */
  { id:"m615",    n:"Seitenbacher #615 (Ausnahme)",   g:"Frühstück", ref:100, unit:"g",      kcal:384, kh:51,   f:12,   p:13,   std:100 },
  { id:"hafermi", n:"Hafermilch Minor Figures Barista",g:"Frühstück", ref:100, unit:"ml",     kcal:45.5,kh:6.9,  f:1.85, p:0.35, std:85 },
  { id:"haferfl", n:"Haferflocken",                   g:"Frühstück", ref:100, unit:"g",      kcal:372, kh:59,   f:7,    p:13,   std:60 },
  /* 30.09.: Cappuccino = Espresso + ~155 ml Minor Figures Barista Oat
     Organic (Lieblingstasse 150–160 ml). Der alte Wert (45 kcal / 3 g P)
     war auf Kuhmilch gerechnet – Hafermilch liefert kaum Protein. */
  { id:"cappu",   n:"Cappuccino (Hafer, ~155 ml)",    g:"Frühstück", ref:1,   unit:"Tasse",  kcal:72,  kh:10.7, f:2.9,  p:0.6,  std:2 },

  // Milchprodukte
  { id:"fage02",  n:"FAGE Total 0,2 %",               g:"Milch",     ref:100, unit:"g",      kcal:55,  kh:3.0,  f:0.2,  p:10.3, std:200 },
  { id:"fage2",   n:"FAGE Total 2 %",                 g:"Milch",     ref:100, unit:"g",      kcal:70,  kh:3.0,  f:2.0,  p:9.9,  std:200 },
  { id:"quark",   n:"Magerquark Berchtesgadener",     g:"Milch",     ref:100, unit:"g",      kcal:70,  kh:3.6,  f:0.6,  p:11.9, std:200 },
  /* 10.10.: Aldi Bio Speisequark Magerstufe (250 g), Etikett. Ersetzt
     den Berchtesgadener in r3 und r4. */
  { id:"bquark",  n:"Bio Magerquark (Aldi)",          g:"Milch",     ref:100, unit:"g",      kcal:66,  kh:4.1,  f:0.2,  p:12,   std:200 },
  /* 08.10.: Milsani Skyr Natur 500 g (Aldi). Ersetzt FAGE und Magerquark
     in der Fixbasis, sobald die Reste aufgebraucht sind. 10.10.: neues
     Etikett (schwarze Banderole) – 62 kcal / 10,7 g P statt 64 / 11. */
  { id:"skyr",    n:"Skyr Milsani Natur (Aldi)",      g:"Milch",     ref:100, unit:"g",      kcal:62,  kh:4.0,  f:0.2,  p:10.7, std:200 },
  { id:"mozza",   n:"Bio Mozzarella (EDEKA)",         g:"Milch",     ref:100, unit:"g",      kcal:243, kh:1.0,  f:18.5, p:18.1, std:60 },
  { id:"parmesan",n:"Parmesan / Pecorino",            g:"Milch",     ref:100, unit:"g",      kcal:402, kh:0,    f:29,   p:32,   std:30 },

  // Protein
  { id:"whey",    n:"Whey ON Gold Standard",          g:"Protein",   ref:1,   unit:"Scoop",  kcal:120, kh:3,    f:1,    p:24,   std:1 },
  { id:"tofu",    n:"Berief Bio Tofu Natur",          g:"Protein",   ref:100, unit:"g",      kcal:138, kh:0.7,  f:8.0,  p:15.4, std:200 },
  { id:"ei",      n:"Ei (Größe M, ~58 g)",            g:"Protein",   ref:1,   unit:"Stück",  kcal:78,  kh:0.6,  f:5.5,  p:6.5,  std:2 },
  { id:"linsen",  n:"Rote Linsen (trocken)",          g:"Protein",   ref:100, unit:"g",      kcal:304, kh:50,   f:1.5,  p:23,   std:70 },
  { id:"kicher",  n:"Kichererbsen (Dose, abgetropft)", g:"Protein",   ref:100, unit:"g",      kcal:115, kh:14,   f:2.5,  p:6.5,  std:200, chk:1 },
  { id:"edamame", n:"Edamame TK",                     g:"Protein",   ref:100, unit:"g",      kcal:125, kh:8,    f:5,    p:11,   std:100 },

  // Brot & Beilagen
  { id:"lieken",  n:"Lieken Urkorn",                  g:"Brot/KH",   ref:1,   unit:"Scheibe",kcal:113, kh:21.2, f:0.7,  p:3.1,  std:2 },
  /* 10.10.: Aldi Volles Korn Roggen (500 g, 9 Scheiben à ~55 g), von
     Lieken hergestellt. Ersetzt Lieken Urkorn in den Rezepten. */
  { id:"roggen",  n:"Volles Korn Roggen (Aldi)",      g:"Brot/KH",   ref:1,   unit:"Scheibe",kcal:108, kh:20.1, f:0.7,  p:3.1,  std:2 },
  { id:"saaten",  n:"Saatenbrot „Das Pure“ (60 g)",     g:"Brot/KH",   ref:1,   unit:"Scheibe",kcal:176, kh:10.8, f:10.8, p:6.6,  std:2 },
  { id:"fusilli", n:"Protein+ Fusilli (roh)",         g:"Brot/KH",   ref:100, unit:"g",      kcal:354, kh:63,   f:1.7,  p:20,   std:100 },
  { id:"reis",    n:"Basmatireis (roh)",              g:"Brot/KH",   ref:100, unit:"g",      kcal:350, kh:77,   f:1,    p:8,    std:100 },
  { id:"kartof",  n:"Kartoffeln",                     g:"Brot/KH",   ref:100, unit:"g",      kcal:77,  kh:17,   f:0.1,  p:2,    std:300 },

  // Fett
  { id:"norsan",  n:"Norsan Omega-3 Vegan (5 ml)",    g:"Fett",      ref:1,   unit:"Port.",  kcal:41,  kh:0,    f:4.6,  p:0,    std:1 },
  { id:"olivoel", n:"Olivenöl",                       g:"Fett",      ref:1,   unit:"EL",     kcal:88,  kh:0,    f:10,   p:0,    std:1 },
  { id:"butter",  n:"Butter",                         g:"Fett",      ref:100, unit:"g",      kcal:740, kh:0.6,  f:82,   p:0.7,  std:10 },
  { id:"nuesse",  n:"Nüsse gemischt",                 g:"Fett",      ref:100, unit:"g",      kcal:620, kh:12,   f:55,   p:20,   std:30 },
  /* 10.10.: Walnüsse und Mandeln naturbelassen (Aldi Farmer Naturals)
     ersetzen die Seeberger-Mischung, je 15 g. */
  { id:"walnuss", n:"Walnusskerne naturbelassen",     g:"Fett",      ref:100, unit:"g",      kcal:733, kh:6.1,  f:70.6, p:16.1, std:15 },
  { id:"mandel",  n:"Mandeln naturbelassen",          g:"Fett",      ref:100, unit:"g",      kcal:603, kh:5.8,  f:52.2, p:20.5, std:15 },
  { id:"avocado", n:"Avocado",                        g:"Fett",      ref:100, unit:"g",      kcal:160, kh:2,    f:15,   p:2,    std:100 },
  { id:"erdnoel", n:"Erdnussöl (hocherhitzbar)",       g:"Fett",      ref:1,   unit:"EL",     kcal:88,  kh:0,    f:10,   p:0,    std:1 },
  { id:"sesamoel",n:"Sesamöl",                        g:"Fett",      ref:1,   unit:"TL",     kcal:45,  kh:0,    f:5,    p:0,    std:1 },

  // Obst & Gemüse
  { id:"banane",  n:"Banane (~120 g)",                g:"Obst/Gem.", ref:1,   unit:"Stück",  kcal:107, kh:27,   f:0.3,  p:1.3,  std:1 },
  /* 10.10.: Etikett Aldi All Seasons Kultur-Heidelbeeren TK (500 g). */
  { id:"heidel",  n:"Heidelbeeren TK",                g:"Obst/Gem.", ref:100, unit:"g",      kcal:45,  kh:9.1,  f:0.2,  p:0.9,  std:70 },
  /* Rosinen sind der fettfreie Träger der Kalorienerhöhung:
     40 g = 120 kcal und 30 g KH bei 0,2 g Fett. Bewusst morgens,
     weil das Abendfenster geschont werden soll. */
  { id:"rosinen", n:"Rosinen",                        g:"Obst/Gem.", ref:100, unit:"g",      kcal:300, kh:75,   f:0.5,  p:3,    std:40,  chk:1 },
  /* 10.10.: Aldi Bio Sultaninen aus Südafrika (250 g), Etikett. */
  { id:"sultan",  n:"Bio Sultaninen (Aldi)",          g:"Obst/Gem.", ref:100, unit:"g",      kcal:311, kh:68,   f:0.6,  p:2.5,  std:40 },
  { id:"gemuese", n:"Gemüse gemischt",                g:"Obst/Gem.", ref:100, unit:"g",      kcal:35,  kh:5,    f:0.3,  p:2,    std:200 },
  /* 30.09.: Gemüse als eigene Posten, damit es im Tracker sichtbar
     wird. Werte generisch – beim nächsten Einkauf gegen das Etikett. */
  { id:"brokkoli",n:"Brokkoli TK",                    g:"Obst/Gem.", ref:100, unit:"g",      kcal:29,  kh:2.7,  f:0.5,  p:3.0,  std:200, chk:1 },
  { id:"paprika", n:"Paprika rot",                    g:"Obst/Gem.", ref:100, unit:"g",      kcal:31,  kh:6.0,  f:0.3,  p:1.0,  std:150, chk:1 },
  { id:"passata", n:"Passata",                        g:"Obst/Gem.", ref:100, unit:"g",      kcal:35,  kh:6,    f:0.2,  p:1.3,  std:200 },

  /* 04.12.: Hofpfisterei Öko-Nussschnecke, Produktinformation des
     Herstellers (PI-5659-FIL-02): 422 kcal / 48 g KH / 21 g F / 7,8 g P
     je 100 g, Sollgewicht 110 g pro Stück. Je 100 g geführt, weil die
     Stücke schwanken (04.12.: 118 g) – Vorschlag 110 g, sonst wiegen. */
  { id:"nussschn",n:"Öko-Nussschnecke (Hofpfisterei)", g:"Süßes & Snacks", ref:100, unit:"g", kcal:422, kh:48, f:21, p:7.8, std:110 },

  /* 03.11.: Schätzposten für den Reise-Modus (reise.js). Bewusst grob –
     Tage damit sind ohnehin „Reise“ und fallen aus der Energiebilanz.
     Werte über ✎ anpassbar, falls sich ein typischer Wert herausstellt. */
  { id:"hotelfr", n:"Hotelfrühstück (Schätzung)",     g:"Gerichte / Unterwegs", ref:1, unit:"Port.", kcal:750, kh:85, f:30, p:35, std:1, chk:1 },
  { id:"rveg",    n:"Restaurant-Hauptgericht vegetarisch (Schätzung)", g:"Gerichte / Unterwegs", ref:1, unit:"Port.", kcal:900, kh:95, f:40, p:30, std:1, chk:1 },
  { id:"rpasta",  n:"Pasta im Restaurant (Schätzung)", g:"Gerichte / Unterwegs", ref:1, unit:"Port.", kcal:950, kh:125, f:33, p:32, std:1, chk:1 },
  { id:"sandw",   n:"Belegtes Brötchen vegetarisch (Schätzung)", g:"Gerichte / Unterwegs", ref:1, unit:"Stück", kcal:450, kh:52, f:17, p:18, std:1, chk:1 },

  /* 01.01.2027: selbst gekocht nach emmikochteinfach.de/gemueselasagne
     (Rezept 1:1, Barilla Collezione laut Etikett, Rest Standardwerte).
     Ganze Form ca. 2.440 kcal / 237 KH / 116 F / 92 P auf ca. 2.000 g;
     das Fertiggewicht ist geschätzt, deshalb chk:1. */
  { id:"gemlasag",n:"Gemüselasagne (selbst gekocht)", g:"Gerichte / Unterwegs", ref:100, unit:"g", kcal:122, kh:11.9, f:5.8, p:4.6, std:380, chk:1 },

  // Würzen
  { id:"sojasauce",n:"Sojasauce",                     g:"Würzen",    ref:1,   unit:"EL",     kcal:10,  kh:1,    f:0,    p:1,    std:2 },

  /* Glycin zählt mit 4 kcal/g in die Tagesbilanz, aber bewusst
     NICHT in das Proteinziel: nicht essenziell, kein Beitrag zur
     Muskelproteinsynthese. Deshalb p:0 - 15 g erscheinen als
     60 kcal ohne Makrozuordnung. Die Bilanz KCAL vs. KH+F+P geht
     dadurch um diese 60 kcal auseinander; das ist gewollt und die
     einzige ehrliche Darstellung. */
  { id:"glycin",  n:"Glycin (Trainingstag)",          g:"Supplemente", ref:1,  unit:"g",      kcal:4,   kh:0,    f:0,    p:0,    std:15 }
];

/* Fixbasis: die täglich wiederkehrenden Posten. on:false heißt,
   der Posten gehört zur Basis, wird aber aktuell nicht mitgeführt. */
var CAPPU_V = 1;   // einmalige Bereinigung einer alten Cappuccino-Korrektur
/* ─── Kategorien (03.10.) ──────────────────────────────────
   Reihenfolge der Gruppen im Picker. Eigene Produkte bekommen
   eine dieser Kategorien statt "Eigene". */
var CATS = ["Frühstück", "Milch", "Protein", "Brot/KH", "Fett", "Obst/Gem.", "Würzen",
            "Getränke", "Süßes & Snacks", "Gerichte / Unterwegs", "Supplemente", "Sonstiges"];

/* Einmalige Zuordnung der bis 03.10. angelegten Produkte */
var OWN_CAT = {
  own1788643766198: "Brot/KH",              // Laugencroissant
  own1788708575369: "Gerichte / Unterwegs", // Pommes
  own1789753240404: "Gerichte / Unterwegs", // Pizza Margherita
  own1789817947267: "Gerichte / Unterwegs", // Plant Based Long Chicken
  own1789909878891: "Getränke",             // alkoholfreies Helles
  own1789909936354: "Getränke",             // alkoholfreies Weißbier
  own1790538269082: "Süßes & Snacks",       // Kuchen
  own1790786250913: "Gerichte / Unterwegs", // Egg Fried Rice
  own1790936905912: "Obst/Gem.",            // Iglo Rahmspinat
  own1791016527033: "Brot/KH",              // Pfister Roggen-Vollkorn
  own1791017247717: "Milch"                 // Limburger
};

/* Vorschlag nach Name – nur Voreinstellung im Formular bzw. für
   unbekannte Altbestände, die Auswahl bleibt frei. */
var CAT_RULES = [
  ["Getränke",             /bier|helles|weißbier|weissbier|radler|saft|schorle|limo|cola|wein|sekt|kaffee|latte|tee\b|smoothie|drink/i],
  ["Milch",                /käse|kaese|quark|joghurt|jogurt|skyr|milch(?!reis)|mozzarella|feta|halloumi|ricotta|frischkäse|parmesan|pecorino|kefir|butterm/i],
  ["Süßes & Snacks",       /kuchen|keks|schoko|riegel|\beis\b|gummi|chips|(?<!laugen)croissant|plätzchen|waffel|muffin|donut|brownie|praline|süß/i],
  ["Gerichte / Unterwegs", /pizza|burger|pommes|döner|doener|wrap|bowl|curry|pfanne|fried|sushi|chicken|nuggets|lasagne|menü|restaurant|kantine/i],
  ["Brot/KH",              /hafer(?!milch|drink)|flocken|müsli|muesli|granola|brot|brötchen|roggen|vollkorn|dinkel|semmel|breze|brezel|laugen|toast|nudel|pasta|reis|kartoffel|gnocchi|couscous|bulgur|quinoa|knäcke|tortilla/i],
  ["Protein",              /tofu|tempeh|hummus|seitan|linsen|bohnen|erbsen|kichererb|edamame|protein|whey|soja|\bei\b|eier/i],
  ["Obst/Gem.",            /apfel|birne|beere|banane|orange|mango|traube|kiwi|obst|spinat|brokkoli|paprika|tomate|gurke|salat|gemüse|gemuese|möhre|karotte|zucchini|pilz/i],
  ["Fett",                 /öl\b|oel\b|nuss|nüsse|mandel|butter|avocado|erdnuss|tahin|samen|kerne/i],
  ["Würzen",               /sauce|soße|ketchup|senf|mayo|pesto|dressing|gewürz|brühe/i],
  ["Supplemente",          /kapsel|tablette|vitamin|creatin|kreatin|glycin|omega/i]
];
function guessCat(name) {
  for (var i = 0; i < CAT_RULES.length; i++) if (CAT_RULES[i][1].test(name || "")) return CAT_RULES[i][0];
  return "Sonstiges";
}
function isOwn(p) { return !!(p && (p.own || String(p.id).indexOf("own") === 0)); }

var BASIS_V = 7;   // hochzählen, wenn BASIS_DEF sich ändert -> Migration
var BASIS_DEF = [
  { pid:"menergy", menge:100, on:true },
  /* 10.10.: Aldi-Umstellung. Die neuen Posten stehen aus, bis die
     alten Packungen leer sind – dann neu an, alt aus. */
  { pid:"mbasis",  menge:110, on:false },
  { pid:"hafermi", menge:85,  on:true },
  /* 02.11.: Umstellung vollzogen. Ein 500-g-Becher Skyr pro Tag:
     200 g morgens ins Müsli, 300 g nachmittags mit der Banane.
     Quark und FAGE bleiben ausgeschaltet in der Liste. */
  { pid:"quark",   menge:100, on:false },
  { pid:"fage02",  menge:300, on:false },
  { pid:"skyr",    menge:500, on:true },
  { pid:"nuesse",  menge:30,  on:true },
  { pid:"walnuss", menge:15,  on:false },
  { pid:"mandel",  menge:15,  on:false },
  { pid:"banane",  menge:2,   on:true },   // 1 im Müsli + 1 zum Nachmittagsshake
  { pid:"heidel",  menge:70,  on:true },
  { pid:"rosinen", menge:40,  on:true },
  { pid:"sultan",  menge:40,  on:false },
  { pid:"cappu",   menge:2,   on:true },
  { pid:"whey",    menge:1,   on:true },
  { pid:"norsan",  menge:1,   on:true },
  /* Steht in der Basis, ist aber standardmäßig aus: Glycin läuft
     nur an Trainingstagen. Ein Tap auf das Häkchen vor dem
     Training, statt den Posten jedes Mal zu suchen. */
  { pid:"glycin",  menge:15,  on:false }
];

/* Rezepte nach Ernährungsplan Rev. 03.09. Mittagsbudget laut Plan:
   ~930 kcal / 40 g Fett / 130 g KH / 28 g Protein.
   items = [{pid, menge}]. Eigene Rezepte liegen in cfg().rez und
   haben dieselbe Struktur. */
var REZEPTE = [
  { id:"r1", n:"Linsen-Bolognese mit Protein-Pasta & Brokkoli", zeit:"Mittag", items:[
    {pid:"fusilli",menge:120},{pid:"linsen",menge:50},{pid:"passata",menge:250},
    {pid:"olivoel",menge:1},{pid:"parmesan",menge:25},{pid:"roggen",menge:1},
    {pid:"brokkoli",menge:200}] },
  { id:"r2", n:"Reis-Bowl mit Tofu, Edamame & Brokkoli", zeit:"Mittag", items:[
    {pid:"reis",menge:140},{pid:"tofu",menge:150},{pid:"edamame",menge:100},
    {pid:"erdnoel",menge:1},{pid:"sesamoel",menge:1},{pid:"sojasauce",menge:2},
    {pid:"brokkoli",menge:200}] },
  { id:"r3", n:"Ofenkartoffeln mit Kichererbsen & Paprika", zeit:"Mittag", items:[
    {pid:"kartof",menge:500},{pid:"kicher",menge:200},{pid:"olivoel",menge:1.5},
    {pid:"bquark",menge:100},{pid:"paprika",menge:200}] },
  /* Rezept 4 aus dem Plan. Steht als Rezept und nicht in der Fixbasis:
     das Restbudget soll weiter den ganzen Abend abbilden. Die vier
     Scheiben sind laut Plan nicht verhandelbar - mit zwei Scheiben
     müsste das Mittagessen rund 1.400 kcal tragen. */
  { id:"r4", n:"Brot & Quark mit Paprika (Standard)", zeit:"Abend", items:[
    {pid:"roggen",menge:4},{pid:"bquark",menge:200},{pid:"paprika",menge:150}] }
];

/* ─── Storage ───────────────────────────────────────────── */
function readJSON(k, fb) {
  try { var v = JSON.parse(localStorage.getItem(k)); return v === null ? fb : v; }
  catch (e) { return fb; }
}
window.loadFood = function () { return readJSON(LOG_KEY, {}); };
function saveLog(o) { localStorage.setItem(LOG_KEY, JSON.stringify(o)); }

function ownProducts() { return readJSON(PROD_KEY, []); }
function saveOwn(a) { localStorage.setItem(PROD_KEY, JSON.stringify(a)); }

function cfg() {
  var c = readJSON(CFG_KEY, {});
  if (!c.goal)  c.goal  = { kcal:GOAL_ALT.kcal, kh:GOAL_ALT.kh, f:GOAL_ALT.f, p:GOAL_ALT.p };
  if (!c.basis) c.basis = BASIS_DEF.map(function (b) { return { pid:b.pid, menge:b.menge, on:b.on }; });
  if (!c.ovr)   c.ovr   = {};
  if (!c.rez)   c.rez   = [];
  if (!c.ean || typeof c.ean !== "object") c.ean = {};
  return c;
}
function saveCfg(c) { localStorage.setItem(CFG_KEY, JSON.stringify(c)); }

window.loadFoodGoal = function () { applyNov(); return cfg().goal; };

/* ─── Ziel-Historie (16.11.) ───────────────────────────────
   c.goalHist = [{ ab:"JJJJ-MM-TT", kcal, kh, f, p }], aufsteigend. Damit
   werden „Tag abschließen“ und die CSV-Spalten Ziel/Δ gegen das Ziel
   gerechnet, das an dem Tag galt – nicht gegen das heutige. Vor dem ersten
   Eintrag gilt GOAL_ALT. Einmalig aus den bekannten Wechseln aufgebaut. */
function goalCopy(g, ab) { return { ab: ab, kcal: g.kcal, kh: g.kh, f: g.f, p: g.p }; }
function goalHistSeed(c) {
  if (Array.isArray(c.goalHist) && c.goalHist.length) return false;
  var h = [goalCopy(GOAL_NEU, "2026-09-06"), goalCopy(GOAL_NOV, GOAL_NOV_AB)].filter(function (x) { return x.ab <= todayStr(); });
  var last = h[h.length - 1], g = c.goal;
  if (g && (!last || g.kcal !== last.kcal || g.kh !== last.kh || g.f !== last.f || g.p !== last.p)) {
    var ab = c.goalSince && (!last || c.goalSince > last.ab) ? c.goalSince : todayStr();
    h.push(goalCopy(g, ab));
  }
  c.goalHist = h;
  return true;
}
function goalHistPush(c) {
  goalHistSeed(c);
  var t = todayStr();
  c.goalHist = c.goalHist.filter(function (x) { return x.ab < t; });
  c.goalHist.push(goalCopy(c.goal, t));
}
function goalAt(d) {
  var c = cfg(), h = Array.isArray(c.goalHist) ? c.goalHist : [], g = null;
  if (!h.length) return c.goal;
  h.forEach(function (x) { if (x.ab <= d) g = x; });
  return g || GOAL_ALT;
}
window.loadFoodGoalAt = function (d) { applyNov(); return goalAt(d); };
/* vorrat.js (31.10.): Produktnamen und Einheiten inkl. eigener Produkte */
window.foodProducts = function () { return allProducts(); };

/* Overrides sind korrigierte Etikettenwerte. Sie ersetzen die
   eingebauten Zahlen und löschen die chk-Markierung – der Wert
   ist dann geprüft. Seit 12.10. auch ein korrigierter Name (o.n);
   eine reine Namensänderung lässt die chk-Markierung stehen. */
function applyOvr(p, ovr) {
  var o = ovr[p.id];
  if (!o) return p;
  var q = {}, werte = false;
  for (var k in p) q[k] = p[k];
  ["kcal","kh","f","p"].forEach(function (k) {
    if (typeof o[k] === "number" && isFinite(o[k])) { q[k] = o[k]; werte = true; }
  });
  if (typeof o.n === "string" && o.n.trim()) q.n = o.n.trim();
  if (werte) delete q.chk;
  return q;
}
function allProducts() {
  var ovr = readJSON(CFG_KEY, {}).ovr || {};
  return PRODUKTE.concat(ownProducts()).map(function (p) { return applyOvr(p, ovr); });
}
function prod(pid) {
  var a = allProducts();
  for (var i = 0; i < a.length; i++) if (a[i].id === pid) return a[i];
  return null;
}

/* ─── Rechnen ───────────────────────────────────────────── */
function abs(it, key) {
  var per = Number(it[key]) || 0, m = Number(it.menge) || 0, r = Number(it.ref) || 1;
  return per * m / r;
}
function sumDay(items) {
  var s = { kcal:0, kh:0, f:0, p:0 };
  (items || []).forEach(function (it) {
    s.kcal += abs(it, "kcal"); s.kh += abs(it, "kh");
    s.f    += abs(it, "f");    s.p  += abs(it, "p");
  });
  return s;
}
window.foodDaySum = function (date) { return sumDay(loadFood()[date] || []); };

function n0(x) { return Math.round(x); }
function n1(x) { return (Math.round(x * 10) / 10).toString().replace(".", ","); }

/* ─── Tageszustand ──────────────────────────────────────── */
var fDate = null, fSearch = "", fOpen = null, fOpenSec = "",  fBasisOpen = false, fNewOpen = false, fPre = null,
    fBasListOpen = false, fSetOpen = false,
    /* 03.11. Variante B: Hinzufügen-Reiter (m = Mahlzeiten, p = Produkte),
       Kategorien ausgeklappt, Mittag trotz Erledigt offen, ⋯-Menü, offene Gruppen */
    fAddTab = "m", fAllOpen = false, fMittagOpen = false, fMoreOpen = false, fGrpOpen = {};   /* 29.10.: Basis-Gruppe in der Liste, Bereich „Ziel & Basis“ */

function curDate() {
  var el = document.getElementById("f-day");
  return (el && el.value) || fDate || todayStr();
}
function dayItems(d) { return loadFood()[d] || []; }
function putItems(d, arr) {
  var log = loadFood();
  if (!arr.length) delete log[d]; else log[d] = arr;
  saveLog(log);
}

window.foodAdd = function (pid, menge) {
  var pr = prod(pid);
  if (!pr) return;
  var m = Number(String(menge).replace(",", "."));
  if (!isFinite(m) || m <= 0) { showFlash("Menge prüfen"); return; }
  var d = curDate(), arr = dayItems(d).slice();
  arr.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    pid: pr.id, n: pr.n, menge: m, unit: pr.unit, ref: pr.ref,
    kcal: pr.kcal, kh: pr.kh, f: pr.f, p: pr.p
  });
  putItems(d, arr);
  fOpen = null; fSearch = "";
  buildFood();
  showFlash(pr.n + " ✓");
};

/* 02.12.: Mehrere Posten auf einmal (Abend-Solver, abend.js) */
window.foodAddMulti = function (list) {
  var d = curDate(), arr = dayItems(d).slice(), n = 0, t = Date.now();
  (list || []).forEach(function (x, i) {
    var pr = prod(x.pid), m = Number(x.menge);
    if (!pr || !isFinite(m) || m <= 0) return;
    arr.push({ id: t + i, pid: pr.id, n: pr.n, menge: m, unit: pr.unit, ref: pr.ref,
               kcal: pr.kcal, kh: pr.kh, f: pr.f, p: pr.p });
    n++;
  });
  if (!n) return;
  putItems(d, arr);
  fOpen = null; fSearch = "";
  buildFood();
  showFlash(n + " Posten eingetragen ✓");
};

/* 08.11.: Einmal-Posten ohne Produkt (Restaurant, Schätzung per speise.js).
   Werte je Portion, Menge 1 – änderbar über ✎. Der Tag wird automatisch
   als „geschätzt“ markiert, damit er aus dem Waagen-Abgleich fällt. */
window.foodAddFrei = function (o) {
  /* 18.11.: optional datum (anderer Tag), cid (Chat-ID, eingang.js), still (kein Neuzeichnen/Flash je Posten) */
  var d = /^\d{4}-\d{2}-\d{2}$/.test(o.datum || "") ? o.datum : curDate(), arr = dayItems(d).slice();
  var r1 = function (v) { v = Number(v); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0; };
  arr.push({
    id: Date.now() + Math.floor(Math.random() * 1000),
    pid: null, n: String(o.n || "Gericht").slice(0, 60), menge: 1, unit: "Portion", ref: 1,
    kcal: r1(o.kcal), kh: r1(o.kh), f: r1(o.f), p: r1(o.p), est: 1
  });
  if (o.cid) arr[arr.length - 1].cid = String(o.cid).slice(0, 40);
  putItems(d, arr);
  var de = dailyEntry(d), neuEst = !(de && de.est);
  if (neuEst && typeof window.toggleEst === "function") mitDailyDatum(d, function () { window.toggleEst(); });
  if (o.still) return;
  fOpen = null; fSearch = "";
  buildFood();
  showFlash(neuEst ? "Eingetragen · Tag als geschätzt markiert" : "Eingetragen ✓");
};

/* 08.11.: Freies Budget für Empfehlungen unterwegs (speise.js):
   Rest des Tages minus der noch fehlenden Basis-Posten – an Reisetagen die
   Reise-Basis. Was für heute schon als ausfallend markiert ist, wird nicht
   reserviert. */
window.foodBudgetFrei = function () {
  var d = curDate(), items = dayItems(d), s = sumDay(items), c = cfg(), g = c.goal;
  var reiseTag = !!(window.tlReise && window.tlReise.aktivAm(d));
  var basis = reiseTag && window.tlReise.basis ? window.tlReise.basis()
            : c.basis.filter(function (b) { return b.on; });
  var res = { kcal: 0, kh: 0, f: 0, p: 0 }, fehlt = [];
  basis.forEach(function (b) {
    var pr = prod(b.pid); if (!pr || !(b.menge > 0)) return;
    if (items.some(function (x) { return x.pid === b.pid; })) return;
    fehlt.push(pr.n);
    ["kcal", "kh", "f", "p"].forEach(function (k) { res[k] += (Number(pr[k]) || 0) * b.menge / (pr.ref || 1); });
  });
  var rest = {}, frei = {};
  ["kcal", "kh", "f", "p"].forEach(function (k) {
    rest[k] = Math.round(g[k] - s[k]); frei[k] = Math.round(rest[k] - res[k]);
  });
  return { datum: d, ziel: g, bisher: s, rest: rest, reserviert: res, frei: frei, fehlt: fehlt, reise: reiseTag };
};

/* Menge eines erfassten Postens ändern. Die Werte je ref bleiben
   stehen (der Tag soll sich nicht rückwirkend an neue Produktwerte
   anpassen), nur die Menge ändert sich. */
window.foodQty = function (id) {
  var d = curDate(), arr = dayItems(d).slice(), it = null;
  for (var i = 0; i < arr.length; i++) if (arr[i].id === id) it = arr[i];
  if (!it) return;
  var u = it.ref === 100 ? (it.unit === "ml" ? "ml" : "g") : it.unit;
  tlAsk.form({
    title: it.n, ok: "Übernehmen",
    fields: [{ key: "m", label: "Menge", type: "num", value: it.menge, suffix: u,
               step: it.ref === 100 ? 10 : 1, min: 0 }]
  }).then(function (r) {
    if (!r) return;
    var m = r.m;
    if (!isFinite(m) || m <= 0) { showFlash("Menge prüfen – nichts geändert"); return; }
    if (m === it.menge) return;
    /* Tagesstand neu lesen – zwischen Öffnen und Speichern kann sich
       die Liste geändert haben (z. B. Sync, zweiter Tab). */
    var arr2 = dayItems(d).slice(), hit = null;
    for (var j = 0; j < arr2.length; j++) if (arr2[j].id === id) hit = arr2[j];
    if (!hit) return;
    hit.menge = m;
    putItems(d, arr2);
    buildFood();
    showFlash(it.n + ": " + n1(m) + " " + u + " ✓");
  });
};

/* Tag im Werte-Tab (tl-d) nachschlagen */
function dailyEntry(d) {
  if (typeof window.loadDaily !== "function") return null;
  var a = window.loadDaily();
  for (var i = 0; i < a.length; i++) if (a[i].date === d) return a[i];
  return null;
}

/* Mit dem Datumsfeld des Werte-Tabs auf den Tag dieses Tabs zeigen,
   eine Aktion aus daily.js ausführen und das Feld zurückstellen. */
function mitDailyDatum(d, fn) {
  var el = document.getElementById("d-date");
  var keep = el ? el.value : null;
  if (el) el.value = d;
  try { fn(); } finally { if (el && keep !== null) el.value = keep; }
}

window.foodEst = function () {
  if (typeof window.toggleEst !== "function") { showFlash("Werte-Tab nicht geladen"); return; }
  var d = curDate();
  mitDailyDatum(d, function () { window.toggleEst(); });
  buildFood();
};

window.foodTrip = function () {
  if (typeof window.toggleTrip !== "function") { showFlash("Werte-Tab nicht geladen"); return; }
  var d = curDate();
  mitDailyDatum(d, function () { window.toggleTrip(); });
  buildFood();
};

/* 08.11.: × löscht sofort, aber mit 6 s „Rückgängig“ – ein Fehltipp
   kostet keinen Posten mehr. Nur der letzte Löschvorgang ist rückholbar. */
var fUndo = null;
window.foodDel = function (id) {
  var d = curDate(), arr = dayItems(d), idx = -1, it = null;
  arr.forEach(function (x, i) { if (x.id === id) { idx = i; it = x; } });
  if (!it) return;
  putItems(d, arr.filter(function (x) { return x.id !== id; }));
  buildFood();
  undoShow(d, it, idx);
};
function undoHide() {
  if (fUndo && fUndo.t) clearTimeout(fUndo.t);
  fUndo = null;
  var el = document.getElementById("f-undo"); if (el) el.remove();
}
function undoShow(d, it, idx) {
  undoHide();
  fUndo = { d: d, it: it, idx: idx, t: 0 };
  var el = document.createElement("div");
  el.id = "f-undo";
  el.innerHTML = "<span>„" + esc(it.n) + "“ gelöscht</span><button onclick=\"foodUndo()\">Rückgängig</button>";
  document.body.appendChild(el);
  requestAnimationFrame(function () { el.classList.add("show"); });
  fUndo.t = setTimeout(undoHide, 6000);
}
window.foodUndo = function () {
  if (!fUndo) return;
  var u = fUndo; undoHide();
  var arr = dayItems(u.d).slice();
  if (arr.some(function (x) { return x.id === u.it.id; })) return;
  arr.splice(Math.min(u.idx, arr.length), 0, u.it);
  putItems(u.d, arr);
  buildFood();
  showFlash("Wiederhergestellt ✓");
};

window.foodBasis = function () {
  var d = curDate(), arr = dayItems(d).slice(), c = cfg(), n = 0;
  c.basis.forEach(function (b) {
    if (!b.on) return;
    var pr = prod(b.pid); if (!pr) return;
    // doppelte Basis-Posten am selben Tag vermeiden
    var da = arr.some(function (x) { return x.pid === b.pid; });
    if (da) return;
    arr.push({
      id: Date.now() + Math.floor(Math.random() * 100000),
      pid: pr.id, n: pr.n, menge: b.menge, unit: pr.unit, ref: pr.ref,
      kcal: pr.kcal, kh: pr.kh, f: pr.f, p: pr.p
    });
    n++;
  });
  putItems(d, arr);
  buildFood();
  showFlash(n ? n + " Posten übernommen ✓" : "Basis steht schon");
};

window.foodClear = function () {
  var d = curDate();
  if (!dayItems(d).length) return;
  tlAsk.confirm({ title: "Tag leeren?", text: "Alle Einträge vom " + fmtDate(d) + " löschen?",
                  ok: "Löschen", danger: true }).then(function (yes) {
    if (!yes) return;
    putItems(d, []);
    buildFood();
  });
};

/* Ergebnis in den Kalorien-Haken von daily.js zurückschreiben.
   Bewusst manuell: mitten am Tag liegt jede Summe unter Ziel,
   ein automatischer Haken wäre systematisch "darunter". */
window.foodClose = function () {
  var d = curDate(), s = sumDay(dayItems(d)), g = goalAt(d);   // Ziel, das an dem Tag galt
  var diff = s.kcal - g.kcal;
  var state = diff < -125 ? "under" : (diff > 125 ? "over" : "hit");
  if (typeof window.setKcal !== "function") { showFlash("Werte-Tab nicht geladen"); return; }
  /* setKcal ist ein Umschalter: derselbe Wert ein zweites Mal setzt
     den Haken zurück. Ein zweiter Druck auf "Tag abschließen" soll
     das Ergebnis bestätigen, nicht löschen. */
  var cur = dailyEntry(d);
  if (!(cur && cur.kcal === state)) mitDailyDatum(d, function () { window.setKcal(state); });
  buildFood();
  showFlash("Als „" + ({under:"darunter",hit:"Ziel",over:"darüber"}[state]) + "“ gewertet");
};

/* ─── Eigene Produkte ───────────────────────────────────── */
window.foodNewToggle = function () {
  fNewOpen = !fNewOpen; fPre = null; buildFood();
  /* 29.10.: Name aus der Suche übernehmen, wenn sie nichts gefunden hat */
  var e = document.getElementById("fn-name");
  if (fNewOpen && e && fSearch.trim()) { e.value = fSearch.trim(); window.foodNewName(e.value); }
};

window.foodNewSave = function () {
  function v(id) { var e = document.getElementById(id); return e ? e.value.trim() : ""; }
  function num(id) { var x = Number(v(id).replace(",", ".")); return isFinite(x) ? x : 0; }
  var name = v("fn-name");
  if (!name) { showFlash("Name fehlt"); return; }
  var refSel = v("fn-ref");             // "100g" | "100ml" | "1"
  var unit   = v("fn-unit") || "Stück";
  var cat    = v("fn-cat") || guessCat(name);
  var p = {
    id: "own" + Date.now(),
    n: name, g: cat, own: 1,
    ref: refSel === "1" ? 1 : 100,
    unit: refSel === "100g" ? "g" : (refSel === "100ml" ? "ml" : unit),
    kcal: num("fn-kcal"), kh: num("fn-kh"), f: num("fn-f"), p: num("fn-p"),
    std: refSel === "1" ? 1 : 100
  };
  if (!p.kcal && !p.kh && !p.f && !p.p) { showFlash("Nährwerte fehlen"); return; }
  /* 08.11. Scan: Werte unverändert aus Open Food Facts → geschätzt (chk:1),
     bis sie am Etikett bestätigt sind (? antippen, Speichern). */
  if (fPre && fPre.off && ["kcal","kh","f","p"].every(function (k) { return fPre[k] !== null && p[k] === fPre[k]; })) { p.chk = 1; p.src = "off"; }
  var a = ownProducts(); a.push(p); saveOwn(a);
  if (fPre && fPre.ean) { var c0 = cfg(); c0.ean[fPre.ean] = p.id; saveCfg(c0); }
  var ausVorrat = !!(fPre && fPre.vorrat);   // 02.12.: Neuanlage aus dem Vorrat-Scanner
  fNewOpen = false; fPre = null; fSearch = name;
  buildFood();
  if (ausVorrat && window.vrScanPlus && window.vrScanPlus(p.id)) {
    window.showView("vorrat");
    showFlash("Angelegt · +1 im Vorrat ✓");
    return;
  }
  showFlash("Gespeichert unter „" + cat + "“ ✓");
};

/* ─── Barcode-Scan (08.11., scan.js) ────────────────────
   cfg().ean = { EAN: pid } für eingebaute und eigene Produkte. */
window.foodEanLookup = function (code) {
  var pid = (cfg().ean || {})[code];
  return pid && prod(pid) ? pid : null;
};
window.foodEanLink = function (code, pid) {
  var c = cfg(); c.ean[code] = pid; saveCfg(c);
  var pr = prod(pid); showFlash("Verknüpft: " + (pr ? pr.n : pid) + " ✓");
};
window.foodScanShow = function (pid) {
  var pr = prod(pid); if (!pr) return;
  fAddTab = "p"; fNewOpen = false; fPre = null;
  fSearch = pr.n; fOpen = pid; fOpenSec = "c";
  buildFood();
  var e = document.getElementById("fq-" + pid);
  if (e) { e.scrollIntoView({ block: "center" }); }
};
window.foodNewLabel = function () {
  tlLabel.read().then(function (r) {
    if (!r) return;
    var e = document.getElementById("fn-name"), nm = e ? e.value.trim() : "";
    window.foodNewPrefill({ ean: fPre && fPre.ean, name: nm || r.name, ml: r.ml,
      kcal: r.kcal, kh: r.kh, f: r.f, p: r.p, off: false });
    if (!r.hinweis) showFlash("Vom Etikett übernommen – kurz prüfen");
  });
};
window.foodNewPrefill = function (o) {
  fAddTab = "p"; fNewOpen = true; fPre = o; fSearch = "";
  buildFood();
  var f = function (id, v) { var e = document.getElementById(id); if (e && v !== null && v !== undefined) e.value = v; };
  f("fn-name", o.name); if (o.name) window.foodNewName(o.name);
  f("fn-ref", o.ml ? "100ml" : "100g");
  f("fn-kcal", o.kcal); f("fn-kh", o.kh); f("fn-f", o.f); f("fn-p", o.p);
  var e = document.getElementById(o.name ? "fn-kcal" : "fn-name");
  if (e) e.scrollIntoView({ block: "center" });
};

/* Kategorie-Vorschlag live beim Tippen des Namens – nur solange
   die Auswahl nicht von Hand geändert wurde. */
window.foodNewName = function (val) {
  var sel = document.getElementById("fn-cat");
  if (sel && !sel.getAttribute("data-man")) sel.value = guessCat(val);
};

window.foodOwnCat = function (pid, cat) {
  var a = ownProducts();
  a.forEach(function (x) { if (x.id === pid) { x.g = cat; x.own = 1; } });
  saveOwn(a);
  buildFood();
  showFlash("Verschoben nach „" + cat + "“");
};

window.foodOwnDel = function (pid) {
  tlAsk.confirm({ title: "Produkt entfernen?", text: "Bereits eingetragene Tage bleiben unverändert.",
                  ok: "Entfernen", danger: true }).then(function (yes) {
    if (!yes) return;
    saveOwn(ownProducts().filter(function (x) { return x.id !== pid; }));
    buildFood();
  });
};

/* ─── Name und Nährwerte korrigieren ────────────────────── */
/* Bereits erfasste Posten tragen den Namen als Kopie (it.n), damit
   Tagesliste und CSV-Export auch ohne Produkt lesbar bleiben. Eine
   Umbenennung zieht diese Kopien mit, sonst bliebe der Tippfehler
   in allen alten Tagen stehen. */
function renameLogged(pid, name) {
  var log = loadFood(), n = 0;
  Object.keys(log).forEach(function (d) {
    (log[d] || []).forEach(function (it) {
      if (it.pid === pid && it.n !== name) { it.n = name; n++; }
    });
  });
  if (n) saveLog(log);
  return n;
}

/* 08.11.: Etikett-Foto → Werte vorbelegt im Korrektur-Formular (nur Produkte je 100 g/ml) */
window.foodProdLabel = function (pid) {
  var pr = prod(pid); if (!pr || pr.ref !== 100) return;
  tlLabel.read().then(function (r) {
    if (!r) return;
    if (r.ml !== (pr.unit === "ml")) showFlash("Achtung: Etikett je 100 " + (r.ml ? "ml" : "g") + ", Produkt je 100 " + (pr.unit === "ml" ? "ml" : "g"));
    window.foodProdEdit(pid, null, r);
  });
};

/* 08.11.: Erfasste Posten tragen die Nährwerte als Kopie (it.kcal …).
   Nach einer Korrektur bleiben offene Tage – meist der heutige – sonst
   mit den alten Werten stehen, inklusive Tagessumme. Abgeschlossene Tage
   bleiben bewusst, wie sie gewertet wurden. */
function propagateValues(pid, neu) {
  var log = loadFood(), tage = [], anz = 0;
  Object.keys(log).forEach(function (d) {
    var de = dailyEntry(d);
    if (de && de.kcal) return;
    var k = (log[d] || []).filter(function (it) { return it.pid === pid; }).length;
    if (k) { tage.push(d); anz += k; }
  });
  if (!anz) return;
  var heute = todayStr();
  var wo = tage.length === 1 && tage[0] === heute ? "von heute"
         : tage.length === 1 ? "vom " + fmtDate(tage[0])
         : "aus " + tage.length + " offenen Tagen";
  tlAsk.confirm({
    title: "Posten anpassen?",
    text: anz + (anz === 1 ? " erfasster Posten " : " erfasste Posten ") + wo + " noch mit den alten Werten. Auf die neuen Werte umstellen?\nAbgeschlossene Tage bleiben unverändert.",
    ok: "Umstellen"
  }).then(function (yes) {
    if (!yes) return;
    var log2 = loadFood();
    tage.forEach(function (d) {
      (log2[d] || []).forEach(function (it) {
        if (it.pid !== pid) return;
        ["kcal", "kh", "f", "p"].forEach(function (k) { it[k] = neu[k]; });
      });
    });
    saveLog(log2); buildFood();
    showFlash(anz + " Posten umgestellt ✓");
  });
}

window.foodProdEdit = function (pid, ev, pre) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  var pr = prod(pid);
  if (!pr) return;
  var einheit = pr.ref === 100 ? ("100 " + (pr.unit === "ml" ? "ml" : "g")) : pr.unit;
  /* Ein Formular statt vier prompt()-Schritten (02.10.): alle Werte
     auf einen Blick, Abbrechen verwirft ohne Rückfrage. Leere oder
     ungültige Felder behalten den alten Wert. */
  var felder = [["kcal","Kalorien","kcal"],["kh","Kohlenhydrate","g"],["f","Fett","g"],["p","Protein","g"]];
  tlAsk.form({
    title: pr.n, ok: "Speichern",
    text: pre ? "Vom Etikett gelesen (je " + einheit + ") – bitte kurz mit dem Foto vergleichen."
              : "Name und Nährwerte je " + einheit + (pr.chk ? ". Geschätzt – Speichern ohne Änderung bestätigt die Werte als geprüft." : ""),
    fields: [{ key: "name", label: "Name", type: "text", value: pr.n }].concat(
      felder.map(function (f) {
        var v = pre && pre[f[0]] !== null && pre[f[0]] !== undefined ? pre[f[0]] : pr[f[0]];
        return { key: f[0], label: f[1], type: "num", value: v, suffix: f[2] };
      }))
  }).then(function (r) {
    if (!r) return;
    var name = String(r.name || "").replace(/\s+/g, " ").trim();
    var nameNeu = !!name && name !== pr.n;
    if (nameNeu && allProducts().some(function (x) { return x.id !== pid && x.n.toLowerCase() === name.toLowerCase(); })) {
      showFlash("„" + name + "“ gibt es schon"); return;
    }
    var neu = { kcal:pr.kcal, kh:pr.kh, f:pr.f, p:pr.p }, n = 0;
    felder.forEach(function (f) {
      var x = r[f[0]];
      if (isFinite(x) && x >= 0 && x !== pr[f[0]]) { neu[f[0]] = x; n++; }
    });
    var best = !n && !nameNeu && !!pr.chk;   // 08.11.: Etikett stimmt → nur bestätigen
    if (!n && !nameNeu && !best) { showFlash("Keine Änderung"); return; }
    var c = cfg();
    if (n || best) {
      var alt = c.ovr[pid] || {};
      c.ovr[pid] = neu;
      if (alt.n) c.ovr[pid].n = alt.n;
    }
    var tage = 0;
    if (nameNeu) {
      if (isOwn(pr)) {
        var a = ownProducts();
        a.forEach(function (x) { if (x.id === pid) x.n = name; });
        saveOwn(a);
        if (c.ovr[pid]) delete c.ovr[pid].n;
      } else {
        var orig = null;
        PRODUKTE.forEach(function (x) { if (x.id === pid) orig = x.n; });
        c.ovr[pid] = c.ovr[pid] || {};
        if (name === orig) delete c.ovr[pid].n; else c.ovr[pid].n = name;
        if (!Object.keys(c.ovr[pid]).length) delete c.ovr[pid];
      }
      tage = renameLogged(pid, name);
      if (fSearch && pr.n.toLowerCase().indexOf(fSearch.toLowerCase()) !== -1) fSearch = name;
    }
    saveCfg(c); buildFood();
    if (n) setTimeout(function () { propagateValues(pid, neu); }, 350);
    showFlash(best ? "Werte bestätigt ✓"
            : nameNeu && n ? "Name und Werte geändert ✓"
            : nameNeu ? "Umbenannt" + (tage ? " · " + tage + " erfasste Posten angepasst" : "") + " ✓"
            : "Werte korrigiert ✓");
  });
};

/* ─── Rezepte ───────────────────────────────────────────── */
function allRezepte() { return REZEPTE.concat(cfg().rez || []); }

function rezSum(r) {
  return sumDay((r.items || []).map(function (x) {
    var pr = prod(x.pid);
    return pr ? { menge:x.menge, ref:pr.ref, kcal:pr.kcal, kh:pr.kh, f:pr.f, p:pr.p }
              : { menge:0, ref:1, kcal:0, kh:0, f:0, p:0 };
  }));
}

window.foodRez = function (rid) {
  var all = allRezepte(), r = null;
  for (var i = 0; i < all.length; i++) if (all[i].id === rid) r = all[i];
  if (!r) return;
  var d = curDate(), arr = dayItems(d).slice(), n = 0;
  /* 03.11. (Variante B): gid/gn/gz fassen die Posten in der Tagesliste
     zu einer Zeile „Rezeptname“ zusammen; gz (Mittag/Abend) steuert die
     Reihenfolge der Mahlzeiten. Ältere Posten ohne gid stehen einzeln. */
  var gid = "g" + Date.now();
  r.items.forEach(function (x) {
    var pr = prod(x.pid); if (!pr) return;
    arr.push({
      id: Date.now() + Math.floor(Math.random() * 100000) + n,
      pid: pr.id, n: pr.n, menge: x.menge, unit: pr.unit, ref: pr.ref,
      kcal: pr.kcal, kh: pr.kh, f: pr.f, p: pr.p,
      gid: gid, gn: r.n, gz: r.zeit || "Eigene"
    });
    n++;
  });
  putItems(d, arr);
  buildFood();
  showFlash(r.n + " · " + n + " Posten ✓");
};

/* Speichert die heutigen Posten als Rezept – ohne die Fixbasis,
   sonst wäre jedes Rezept das halbe Tagesgerüst.
   Abgezogen wird je Produkt nur so oft, wie es in der Basis steht.
   Sonst verschwände etwa der Magerquark eines Brot-Abends, bloß
   weil morgens ebenfalls Magerquark ins Müsli geht. */
window.foodRezSaveDay = function () {
  var c = cfg();
  var rest = {};
  c.basis.forEach(function (b) { if (b.on) rest[b.pid] = (rest[b.pid] || 0) + 1; });
  var items = dayItems(curDate()).filter(function (it) {
    if (!it.pid) return false;            // 08.11.: Einmal-Posten haben kein Produkt
    if (rest[it.pid]) { rest[it.pid]--; return false; }
    return true;
  });
  if (!items.length) { showFlash("Keine Posten außerhalb der Basis"); return; }
  tlAsk.form({
    title: "Als Mahlzeit speichern", text: items.length + " Posten außerhalb der Basis", ok: "Speichern",
    fields: [{ key: "n", label: "Name", type: "text", placeholder: "z. B. Brot & Quark" }]
  }).then(function (r) {
    var name = r && String(r.n || "").trim();
    if (!name) return;
    var c2 = cfg();                     // frisch lesen, der Dialog war offen
    c2.rez = c2.rez || [];
    c2.rez.push({
      id: "rz" + Date.now(), n: name, zeit: "Eigene",
      items: items.map(function (it) { return { pid: it.pid, menge: it.menge }; })
    });
    saveCfg(c2); buildFood();
    showFlash("Mahlzeit gespeichert ✓");
  });
};

window.foodRezDel = function (rid, ev) {
  if (ev && ev.stopPropagation) ev.stopPropagation();
  tlAsk.confirm({ title: "Mahlzeit löschen?", ok: "Löschen", danger: true }).then(function (yes) {
    if (!yes) return;
    var c = cfg();
    c.rez = (c.rez || []).filter(function (r) { return r.id !== rid; });
    saveCfg(c); buildFood();
  });
};

/* ─── Fixbasis bearbeiten ───────────────────────────────── */
window.foodBasisToggle = function () { fBasisOpen = !fBasisOpen; buildFood(); };
window.foodBasListToggle = function () { fBasListOpen = !fBasListOpen; buildFood(); };
window.foodSetToggle = function () { fSetOpen = !fSetOpen; buildFood(); };

window.foodBasisSet = function (pid, on) {
  var c = cfg();
  c.basis.forEach(function (b) { if (b.pid === pid) b.on = on; });
  saveCfg(c); buildFood();
};
window.foodBasisMenge = function (pid, val) {
  var m = Number(String(val).replace(",", "."));
  if (!isFinite(m) || m < 0) return;
  var c = cfg();
  c.basis.forEach(function (b) { if (b.pid === pid) b.menge = m; });
  saveCfg(c); buildFood();
};
window.foodBasisAdd = function () {
  var pid = document.getElementById("fb-add").value;
  if (!pid) return;
  var c = cfg();
  if (c.basis.some(function (b) { return b.pid === pid; })) { showFlash("Steht schon in der Basis"); return; }
  var pr = prod(pid);
  c.basis.push({ pid: pid, menge: pr ? pr.std : 1, on: true });
  saveCfg(c); buildFood();
};
window.foodBasisDel = function (pid) {
  var c = cfg();
  c.basis = c.basis.filter(function (b) { return b.pid !== pid; });
  saveCfg(c); buildFood();
};

/* ─── Ziel ──────────────────────────────────────────────── */
window.foodGoalSet = function (which) {
  var c = cfg();
  var g = which === "neu" ? goalStd() : GOAL_ALT;
  c.goal = { kcal:g.kcal, kh:g.kh, f:g.f, p:g.p };
  c.goalSince = todayStr();
  goalHistPush(c);
  saveCfg(c); buildFood();
  showFlash("Ziel auf " + g.kcal + " kcal");
};
window.foodGoalEdit = function () {
  var g0 = cfg().goal;
  tlAsk.form({
    title: "Tagesziel", ok: "Speichern",
    fields: [
      { key: "kcal", label: "Kalorien",      type: "num", value: g0.kcal, suffix: "kcal" },
      { key: "kh",   label: "Kohlenhydrate", type: "num", value: g0.kh,   suffix: "g" },
      { key: "f",    label: "Fett",          type: "num", value: g0.f,    suffix: "g" },
      { key: "p",    label: "Protein",       type: "num", value: g0.p,    suffix: "g" }
    ]
  }).then(function (r) {
    if (!r) return;
    var c = cfg(), g = c.goal;
    function pick(x, cur) { return isFinite(x) && x > 0 ? x : cur; }
    var neu = { kcal: pick(r.kcal, g.kcal), kh: pick(r.kh, g.kh), f: pick(r.f, g.f), p: pick(r.p, g.p) };
    if (neu.kcal === g.kcal && neu.kh === g.kh && neu.f === g.f && neu.p === g.p) { showFlash("Keine Änderung"); return; }
    c.goal = neu;
    c.goalSince = todayStr();
    goalHistPush(c);
    saveCfg(c); buildFood();
    showFlash("Ziel gespeichert ✓");
  });
};

/* ─── Suche / Auswahl ───────────────────────────────────── */
window.foodSearch = function (v) {
  fSearch = v || "";
  renderPicker();
};
window.foodPick = function (pid, sec) {
  sec = sec || "c";
  var zu = fOpen === pid && fOpenSec === sec;
  fOpen = zu ? null : pid; fOpenSec = zu ? "" : sec;
  renderPicker();
};
window.foodPickAdd = function (pid) {
  var el = document.getElementById("fq-" + pid);
  foodAdd(pid, el ? el.value : 0);
};
window.foodStep = function (pid, delta) {
  var el = document.getElementById("fq-" + pid);
  if (!el) return;
  var v = Number(String(el.value).replace(",", ".")) || 0;
  var nv = v + delta;
  el.value = nv > 0 ? (Math.round(nv * 10) / 10) : 0;
};

/* ─── Render: Picker ────────────────────────────────────── */
function renderPicker() {
  var box = document.getElementById("f-picker");
  if (!box) return;
  var q = fSearch.trim().toLowerCase();
  var list = allProducts().filter(function (p) {
    return !q || p.n.toLowerCase().indexOf(q) !== -1 || (p.g || "").toLowerCase().indexOf(q) !== -1;
  });
  if (!list.length) {
    box.innerHTML = '<div class="fhint">Nichts gefunden.</div>' +
      (fNewOpen ? "" : '<button class="fbtn2 prim" style="width:100%;margin-top:10px" onclick="foodNewToggle()">„' + esc(fSearch.trim()) + '“ als eigenes Produkt anlegen</button>');
    return;
  }
  var groups = {};
  list.forEach(function (p) { (groups[p.g || "Sonstiges"] = groups[p.g || "Sonstiges"] || []).push(p); });
  var order = function (g) { var i = CATS.indexOf(g); return i === -1 ? CATS.length : i; };

  /* 03.10.: Innerhalb der Kategorie alphabetisch, oben "Häufig" (nur ohne Suche).
     sec trennt die beiden Fundstellen eines Produkts: offen ist immer nur eine
     Zeile, damit es das Mengenfeld fq-<id> nur einmal gibt. */
  var alpha = function (a, b) { return a.n.localeCompare(b.n, "de", { sensitivity: "base", numeric: true }); };
  var html = "";
  if (!q) {
    var oft = haeufig();
    if (oft.length) html += '<div class="fgrp">Häufig</div>' + oft.map(function (p) { return row(p, "h"); }).join("");
    /* 03.11. Variante B: die volle Liste erst auf Tipp – sonst steht der
       ganze Katalog zwischen Suche und „Ziel & Basis“. */
    if (oft.length && !fAllOpen) {
      box.innerHTML = html + '<div class="flinks"><button class="flink" onclick="foodAllToggle()">Alle Kategorien <i class=chev-r></i></button>' +
        '<button class="flink dim" onclick="foodNewToggle()">' + (fNewOpen ? "Abbrechen" : "+ Eigenes Produkt") + "</button></div>";
      return;
    }
  }
  html += Object.keys(groups).sort(function (a, b) { return order(a) - order(b); }).map(function (g) {
    return '<div class="fgrp">' + g + "</div>" + groups[g].slice().sort(alpha).map(function (p) { return row(p, "c"); }).join("");
  }).join("");
  html += '<div class="flinks">' + (!q && fAllOpen ? '<button class="flink" onclick="foodAllToggle()">Kategorien einklappen <i class=chev-u></i></button>' : "<span></span>") +
    '<button class="flink dim" onclick="foodNewToggle()">' + (fNewOpen ? "Abbrechen" : "+ Eigenes Produkt") + "</button></div>";
  box.innerHTML = html;
}

/* Die 6 in den letzten 30 Tagen am häufigsten EINZELN eingetragenen Produkte
   (mind. 2×). Fixbasis zählt nicht: Je Tag fällt pro aktivem Basis-Produkt
   ein Eintrag weg – Magerquark morgens (Basis) bleibt draußen, der Quark am
   Abend zählt. Gleichstand → alphabetisch. */
function haeufig() {
  var log = loadFood(), t = curDate();
  var basis = cfg().basis.filter(function (b) { return b.on; }).map(function (b) { return b.pid; });
  var ab = new Date(t + "T12:00:00"); ab.setDate(ab.getDate() - 30);
  var abS = ab.toISOString().split("T")[0];
  var n = {};
  Object.keys(log).forEach(function (d) {
    if (d < abS || d > t) return;
    var rest = basis.slice();
    (log[d] || []).forEach(function (it) {
      var i = rest.indexOf(it.pid);
      if (i !== -1) { rest.splice(i, 1); return; }
      n[it.pid] = (n[it.pid] || 0) + 1;
    });
  });
  return Object.keys(n).filter(function (pid) { return n[pid] >= 2; })
    .map(function (pid) { return prod(pid); })
    .filter(Boolean)
    .sort(function (a, b) { return (n[b.id] - n[a.id]) || a.n.localeCompare(b.n, "de", { sensitivity: "base" }); })
    .slice(0, 6);
}

function row(p, sec) {
      var open = fOpen === p.id && fOpenSec === sec;
      var per = p.ref === 100 ? ("je 100 " + (p.unit === "ml" ? "ml" : "g")) : ("je " + p.unit);
      var head = '<div class="fprow' + (open ? " open" : "") + '" onclick="foodPick(\'' + p.id + '\',\'' + sec + '\')">' +
        '<div class="fpn">' + esc(p.n) +
          (isOwn(p) ? ' <span class="fown">eigen</span>' : "") +
          (p.chk ? ' <span class="fchk" onclick="foodProdEdit(\'' + p.id + '\',event)">?</span>' : "") + "</div>" +
        '<div class="fpm">' + n0(p.kcal) + " kcal " + per + "</div>" +
        '<span class="fpc">' + (open ? "−" : "+") + "</span></div>";
      if (!open) return head;
      var stepv = p.ref === 100 ? 10 : 1;
      return head + '<div class="fpbody">' +
        '<div class="fqrow">' +
          '<button class="fqb" onclick="foodStep(\'' + p.id + '\',-' + stepv + ')">−</button>' +
          '<input class="fqi" type="number" id="fq-' + p.id + '" value="' + p.std + '" inputmode="decimal" step="any">' +
          '<span class="fqu">' + (p.ref === 100 ? (p.unit === "ml" ? "ml" : "g") : p.unit) + "</span>" +
          '<button class="fqb" onclick="foodStep(\'' + p.id + '\',' + stepv + ')">+</button>' +
          '<button class="fqadd" onclick="foodPickAdd(\'' + p.id + '\')">Hinzufügen</button>' +
        "</div>" +
        '<div class="fpmacro">Je ' + (p.ref === 100 ? "100 " + (p.unit === "ml" ? "ml" : "g") : p.unit) + ": " +
          n1(p.kh) + " g KH · " + n1(p.f) + " g F · " + n1(p.p) + " g P" +
          ' <button class="fowndel" onclick="foodProdEdit(\'' + p.id + '\',event)">bearbeiten</button>' +
          (p.ref === 100 && window.tlLabel ? ' <button class="fowndel" onclick="foodProdLabel(\'' + p.id + '\')">📷 Etikett</button>' : "") +
          (isOwn(p) ? ' <button class="fowndel" onclick="foodOwnDel(\'' + p.id + '\')">löschen</button>' : "") +
        "</div>" +
        (isOwn(p) ? '<div class="fcatrow"><label>Kategorie</label><select onchange="foodOwnCat(\'' + p.id + '\',this.value)">' +
          catOptions(p.g) + "</select></div>" : "") +
        "</div>";
}

function catOptions(sel) {
  return CATS.map(function (c) {
    return '<option' + (c === sel ? " selected" : "") + ">" + esc(c) + "</option>";
  }).join("");
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* ─── Datumsnavigation (Variante B) ──────────────────────── */
var WTAG = ["Sonntag","Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag"];
var MON = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
function shiftDay(dstr, n) {
  var x = new Date(dstr + "T12:00:00"); x.setDate(x.getDate() + n);
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
}
window.foodDay = function (delta) {
  var el = document.getElementById("f-day"); if (!el) return;
  var nd = shiftDay(curDate(), delta);
  if (nd > todayStr()) return;
  el.value = nd;
  fMoreOpen = false; fMittagOpen = false; fMoreLayer();
  el.dispatchEvent(new Event("change"));   // buildFood + abgleich.js
};
function renderDayNav(d) {
  var t = todayStr(), x = new Date(d + "T12:00:00");
  var dt = document.getElementById("f-dt"), ds = document.getElementById("f-ds"), nx = document.getElementById("f-next");
  if (dt) dt.textContent = WTAG[x.getDay()] + ", " + x.getDate() + ". " + MON[x.getMonth()];
  if (ds) {
    var diff = Math.round((new Date(t + "T12:00:00") - x) / 864e5);
    ds.textContent = diff === 0 ? "heute" : diff === 1 ? "gestern" : "vor " + diff + " Tagen";
    ds.className = "fds" + (diff ? " alt" : "");
  }
  if (nx) nx.disabled = d >= t;
}
window.foodTab = function (t) { fAddTab = t; buildFood(); };
var fAddOpen = false;   // nur für diese Sitzung
window.foodAddToggle = function () {
  fAddOpen = !(fAddOpen || fNewOpen || !!fSearch);
  if (!fAddOpen) { fNewOpen = false; fSearch = ""; }
  buildFood();
};
window.foodAllToggle = function () { fAllOpen = !fAllOpen; renderPicker(); };
window.foodMittagToggle = function () { fMittagOpen = !fMittagOpen; buildFood(); };
/* 11.11.: Tag-Menü als Ebene für Android-Zurück (back.js) */
var fMoreRel = null;
function fMoreLayer() {
  if (fMoreOpen && !fMoreRel && window.tlBackLayer) {
    fMoreRel = window.tlBackLayer(function () { fMoreRel = null; fMoreOpen = false; buildFood(); });
  } else if (!fMoreOpen && fMoreRel) { var r = fMoreRel; fMoreRel = null; r(); }
}
window.foodMoreToggle = function () { fMoreOpen = !fMoreOpen; fMoreLayer(); buildFood(); };
window.foodGrpToggle = function (gid) { fGrpOpen[gid] = !fGrpOpen[gid]; buildFood(); };

/* 29.11.: Scanner-Symbol (Rahmenecken + Striche) statt „▦“ – eine Quelle
   für tracker.js, vorrat.js und den runden Knopf in scan.js (lädt danach) */
window.tlScanIcon = '<svg class="scan-ic" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 7V3h4M15 3h4v4M19 15v4h-4M7 19H3v-4M7 7v8M10 7v8M13 7v8M16 7v8"/></svg>';

/* ─── Render: Gesamt ────────────────────────────────────── */
window.buildFood = function () {
  applyNov();
  var cont = document.getElementById("f-cont");
  if (!cont) return;
  var d = curDate(), items = dayItems(d), s = sumDay(items), c = cfg(), g = c.goal;
  renderDayNav(d);

  var rest = { kcal: g.kcal - s.kcal, kh: g.kh - s.kh, f: g.f - s.f, p: g.p - s.p };

  /* Bindender Faktor: die Obergrenze mit dem kleinsten verbleibenden
     Anteil. 18.11.: Nur Fett und Kalorien sind Obergrenzen. Protein ist
     ein Mindestziel (darüber unproblematisch), KH füllen den Rest auf –
     beide bekommen eigene Hinweise statt „bindend“ zu sein. */
  var quota = [
    { k:"f",    lbl:"Fett",           left:rest.f,    goal:g.f },
    { k:"kcal", lbl:"Kalorien",       left:rest.kcal, goal:g.kcal }
  ];
  var binder = quota.slice().sort(function (a, b) {
    return (a.left / a.goal) - (b.left / b.goal);
  })[0];

  /* 29.11. (Variante A): groß steht, was übrig ist – gegessen/Ziel klein
     darunter. Vorher standen dieselben Zahlen zweimal (Kacheln + Restbudget). */
  var bars = [
    { lbl:"KCAL", used:s.kcal, goal:g.kcal, u:"" },
    { lbl:"KH",   used:s.kh,   goal:g.kh,   u:"g " },
    { lbl:"FETT", used:s.f,    goal:g.f,    u:"g " },
    { lbl:"PROT", used:s.p,    goal:g.p,    u:"g ", min:1 }
  ].map(function (b) {
    var pct = b.goal ? Math.min(b.used / b.goal * 100, 100) : 0;
    var over = b.goal && b.used > b.goal;
    var cls = over ? "over" : (pct >= 85 ? "tight" : "");
    if (b.min) cls = (b.goal && b.used >= b.goal) ? "done" : "";   // Mindestziel: nie Warnfarbe
    var left = b.goal - b.used, big, sub;
    if (b.min) { big = left > 0 ? n0(left) : "✓"; sub = left > 0 ? b.u + "offen" : "erreicht"; }
    else if (left >= 0) { big = n0(left); sub = b.u + "übrig"; }
    else { big = "+" + n0(-left); sub = b.u + "darüber"; }
    return '<div class="fbar">' +
      '<div class="fbl">' + b.lbl + "</div>" +
      '<div class="fbv ' + cls + '">' + big + "</div>" +
      '<div class="fbs">' + sub + "</div>" +
      '<div class="fbtrack"><div class="fbfill ' + cls + '" style="width:' + pct.toFixed(1) + '%"></div></div>' +
      '<div class="fbu">' + n0(b.used) + "/" + n0(b.goal) + "</div>" +
      "</div>";
  }).join("");

  /* Restbudget (29.11., Variante A): eine Zeile unter den Kacheln statt
     eigenem Kasten mit drei Sätzen. Fett und kcal sind Obergrenzen,
     Protein Mindestziel, KH füllen auf (18.11.). */
  var pensum = "";
  if (items.length) {
    var pcls = rest.kcal < 0 ? "over" : (rest.kcal < 250 ? "tight" : "");
    var line;
    if (rest.kcal < 0) {
      line = "Tagesziel um <strong>" + n0(-rest.kcal) + " kcal</strong> überschritten – die Wochensumme zählt.";
    } else if (binder.left < 0) {
      line = "<strong>" + binder.lbl + "</strong> " + n1(-binder.left) + " g über dem Ziel – die restlichen " + n0(rest.kcal) + " kcal aus KH und Protein.";
    } else {
      var proBet = rest.p > 0 && rest.p >= g.p * 0.1, khBet = rest.kh > 0 && rest.kh * 4 >= rest.kcal * 0.5;
      var richt = proBet && khBet ? "eiweiß- und KH-betont" : proBet ? "eiweißbetont" : khBet ? "KH-betont" : "";
      var fettKnapp = binder.k === "f";
      line = "<strong>Noch ~" + n0(Math.round(rest.kcal / 10) * 10) + " kcal</strong>" +
        (richt ? " · " + richt : "") +
        (fettKnapp ? " · <strong>Fett nur noch " + n0(rest.f) + " g</strong>" : ", Fett ≤ " + n0(rest.f) + " g");
    }
    pensum = '<div class="fpline1 ' + pcls + '">' + line +
      /* 02.12.: Abend-Solver (abend.js) */
      (window.tlAbend && rest.kcal >= 250 && d === todayStr() ? '<br><button type="button" class="fp-abend" onclick="tlAbend.open()">Abendessen vorschlagen ›</button>' : "") +
      "</div>";
  }

  /* Tagesliste */
  var de = dailyEntry(d), estOn = !!(de && de.est), tripOn = !!(de && de.trip);
  var isToday = d === todayStr();
  var liste = "";

  /* 29.10.: Fixbasis in der Liste als eine Zeile. Basis-Posten ist – wie
     bei foodRezSaveDay – jeweils das erste Vorkommen eines aktiven
     Basis-Produkts. Zusätzlich gegessene Mengen desselben Produkts
     stehen damit weiter einzeln. 03.11.: Rezept-Posten (gid) ebenso
     als eine Zeile je Rezept. */
  var basOn = c.basis.filter(function (b) { return b.on; });
  var basLeft = {};
  basOn.forEach(function (b) { basLeft[b.pid] = (basLeft[b.pid] || 0) + 1; });
  var basItems = [], extraItems = [];
  items.forEach(function (it) {
    if (!it.gid && basLeft[it.pid]) { basLeft[it.pid]--; basItems.push(it); } else extraItems.push(it);
  });
  var basMissing = basOn.filter(function (b) { return basLeft[b.pid] > 0; }).length;
  var basDone = basItems.length > 0;

  function itemRow(it, sub) {
        var mu = (it.ref === 100) ? (n1(it.menge) + " " + (it.unit === "ml" ? "ml" : "g"))
                                  : (n1(it.menge) + " " + it.unit);
        return '<div class="fitem' + (sub ? " fsubitem" : "") + '">' +
          '<div class="fin"><div class="fitn">' + esc(it.n) + "</div>" +
          '<div class="fitm">' + mu + " · " + n0(abs(it, "kcal")) + " kcal · " +
            n1(abs(it, "kh")) + " KH · " + n1(abs(it, "f")) + " F · " + n1(abs(it, "p")) + " P</div></div>" +
          '<button class="fx fed" onclick="foodQty(' + it.id + ')" title="Menge ändern">✎</button>' +
          '<button class="fx" onclick="foodDel(' + it.id + ')">×</button></div>';
  }
  function grpRow(titel, arr, open, toggle, extra) {
    var su = sumDay(arr);
    return '<div class="fitem fbasgrp" onclick="' + toggle + '">' +
      '<div class="fin"><div class="fitn">' + esc(titel) + "</div>" +
      '<div class="fitm">' + arr.length + " Posten · " + n0(su.kcal) + " kcal · " + n0(su.kh) + " KH · " + n0(su.f) + " F · " + n0(su.p) + " P" +
        (extra || "") + "</div></div>" +
      '<span class="fbaschev">' + (open ? "<i class=chev-d></i>" : "<i class=chev-r></i>") + "</span></div>" +
      (open ? '<div class="fbaslist">' + arr.map(function (it) { return itemRow(it, true); }).join("") : "");
  }

  if (items.length) {
    var basRow = "";
    if (basDone) {
      basRow = grpRow("Fixbasis", basItems, fBasListOpen, "foodBasListToggle()",
        basMissing ? " · " + basMissing + " fehl" + (basMissing > 1 ? "en" : "t") : "");
      if (fBasListOpen) basRow += (basMissing ? '<button class="fbtn2 ghost" style="width:100%;margin-top:8px" onclick="foodBasis()">Fehlende Basis-Posten ergänzen (' + basMissing + ")</button>" : "") + "</div>";
    }
    /* Rezeptgruppen in der Reihenfolge des Eintragens, Einzelposten dazwischen */
    var rows = [], seen = {};
    extraItems.forEach(function (it) {
      if (!it.gid) { rows.push(itemRow(it, false)); return; }
      if (seen[it.gid]) return;
      seen[it.gid] = 1;
      var arr = extraItems.filter(function (x) { return x.gid === it.gid; });
      var gid = String(it.gid).replace(/[^\w-]/g, "");
      rows.push(grpRow(it.gn || "Mahlzeit", arr, !!fGrpOpen[gid], "foodGrpToggle('" + gid + "')") + (fGrpOpen[gid] ? "</div>" : ""));
    });
    /* 29.11.: „Als Mahlzeit sichern“ nur noch im Menü „Tag ▴“ */
    liste = '<div class="fsec"><div class="fsubrow"><div class="fsub">' + "Erfasst · " + items.length + " Posten</div></div>" +
      basRow + rows.join("") +
      (tripOn ? '<div class="fhint"><strong>Reisetag</strong> – zählt nicht für den Abgleich mit der Waage.</div>'
       : (estOn ? '<div class="fhint"><strong>Geschätzt</strong> – zählt nicht für den Abgleich mit der Waage.</div>' : "")) +
      "</div>";
  }

  /* Mahlzeiten. Innerhalb der Gruppe nach Fett sortiert – an Fett
     scheitert die Auswahl am Abend meist. 03.11.: Ist das Mittagessen
     schon eingetragen (oder nach 15 Uhr), steht Abend oben und Mittag
     eingeklappt. Rezepte über dem Rest bekommen einen Hinweis. */
  var rezAll = allRezepte();
  var mittagDa = items.some(function (it) { return it.gz === "Mittag"; }) ||
                 (isToday && new Date().getHours() >= 15) || d < todayStr();
  var zeiten = mittagDa ? ["Abend", "Eigene", "Mittag"] : ["Mittag", "Abend", "Eigene"];
  var rezHtml = zeiten.map(function (z) {
    var rs = rezAll.filter(function (r) { return (r.zeit || "Eigene") === z; });
    if (!rs.length) return "";
    if (z === "Mittag" && mittagDa && !fMittagOpen) {
      return '<div class="fgrp">Mittag</div><div class="fzu" onclick="foodMittagToggle()">' + rs.length + " Rezepte · " +
        (items.some(function (it) { return it.gz === "Mittag"; }) ? "heute schon eingetragen" : "eingeklappt") + " <i class=chev-r></i></div>";
    }
    rs.sort(function (a, b) { return rezSum(a).f - rezSum(b).f; });
    return '<div class="fgrp fgrpz"><span>' + (z === "Eigene" ? "Eigene Mahlzeiten" : z) + "</span>" +
      (z === "Mittag" && mittagDa ? '<button class="flink dim" onclick="foodMittagToggle()">einklappen <i class=chev-u></i></button>' : "") + "</div>" +
      rs.map(function (r) {
        var rs2 = rezSum(r);
        var ueber = items.length ? rs2.kcal - rest.kcal : 0;
        var passt = items.length && rs2.f <= rest.f && rs2.kcal <= rest.kcal;
        return '<div class="frez' + (passt ? " passt" : "") + '" onclick="foodRez(\'' + r.id + '\')">' +
          '<div class="frezb"><div class="frezn">' + esc(r.n) + "</div>" +
          '<div class="frezm">' + n0(rs2.kcal) + " kcal · " + n1(rs2.f) + " g F · " + n0(rs2.p) + " g P</div>" +
          (ueber > 0 ? '<span class="fover">' + n0(ueber) + " kcal über Rest</span>" :
           (items.length && rs2.f > rest.f ? '<span class="fover">' + n1(rs2.f - rest.f) + " g Fett über Rest</span>" : "")) + "</div>" +
          (r.zeit === "Eigene" ? '<button class="fx" onclick="foodRezDel(\'' + r.id + '\',event)">×</button>' : '<button class="fplus" aria-label="Eintragen">+</button>') +
          "</div>";
      }).join("");
  }).join("");

  /* Fixbasis-Editor */
  var basisSum = sumDay(c.basis.filter(function (b) { return b.on; }).map(function (b) {
    var pr = prod(b.pid);
    return pr ? { menge:b.menge, ref:pr.ref, kcal:pr.kcal, kh:pr.kh, f:pr.f, p:pr.p }
              : { menge:0, ref:1, kcal:0, kh:0, f:0, p:0 };
  }));
  var chkCount = c.basis.filter(function (b) { var pr = prod(b.pid); return b.on && pr && pr.chk; }).length;

  var basisBody = "";
  if (fSetOpen) {
    basisBody = '<div class="fbasisbody">' +
      c.basis.map(function (b) {
        var pr = prod(b.pid);
        if (!pr) return "";
        var u = pr.ref === 100 ? (pr.unit === "ml" ? "ml" : "g") : pr.unit;
        return '<div class="fbrow' + (b.on ? "" : " off") + '">' +
          '<button class="fbtog" onclick="foodBasisSet(\'' + b.pid + '\',' + (b.on ? "false" : "true") + ')">' + (b.on ? "✓" : "") + "</button>" +
          '<div class="fbn">' + esc(pr.n) +
            (pr.chk ? ' <span class="fchk" onclick="foodProdEdit(\'' + b.pid + '\',event)">?</span>' : "") + "</div>" +
          '<input class="fbi" type="number" value="' + b.menge + '" inputmode="decimal" step="any" onchange="foodBasisMenge(\'' + b.pid + '\',this.value)">' +
          '<span class="fbu">' + u + "</span>" +
          '<button class="fx" onclick="foodBasisDel(\'' + b.pid + '\')">×</button></div>';
      }).join("") +
      '<div class="fbaddrow"><select id="fb-add">' +
        '<option value="">Posten hinzufügen …</option>' +
        allProducts().map(function (p) { return '<option value="' + p.id + '">' + esc(p.n) + "</option>"; }).join("") +
      '</select><button class="fbtn2" onclick="foodBasisAdd()">OK</button></div>' +
      (chkCount ? '<div class="fhint">' + chkCount + " Posten mit geschätzten Werten – <strong>?</strong> antippen und Etikett eintragen.</div>" : "") +
      "</div>";
  }

  /* Fixbasis-Karte, solange die Basis am Tag fehlt. Morgens (Tag leer)
     als „Erster Schritt“. An Reisetagen trägt foodBasis die Reise-Basis
     ein (reise.js) – dann steht die Karte dort, hier nicht. */
  var reiseTag = window.tlReise && window.tlReise.aktivAm(d);
  var basis = (basDone || reiseTag) ? "" : '<div class="fsec fbascard">' +
    (items.length ? "" : '<div class="fstep">Erster Schritt</div>') +
    '<div class="fbasttl">Fixbasis eintragen</div>' +
    '<div class="fbasmeta">' + basOn.length + " Posten · " + n0(basisSum.kcal) + " kcal · " + n0(basisSum.kh) + " KH · " +
      n0(basisSum.f) + " F · " + n0(basisSum.p) + " P</div>" +
    '<button class="fbtn2 prim" style="width:100%" onclick="foodBasis()">Fixbasis eintragen</button>' +
    "</div>";

  /* Ziel & Basis – selten gebraucht, deshalb eingeklappt am Ende (29.10.) */
  var ziel = '<div class="fsec fset">' +
    '<div class="fsethead" onclick="foodSetToggle()"><div class="fsub" style="margin:0">Ziel & Basis</div>' +
      '<div class="fsetsum">' + n0(g.kcal) + " kcal · Basis " + basOn.length + " Posten" + (chkCount ? " · " + chkCount + " ?" : "") + "</div>" +
      '<span class="fbaschev">' + (fSetOpen ? "<i class=chev-d></i>" : "<i class=chev-r></i>") + "</span></div>" +
    (fSetOpen ?
      '<div class="fbasisbody">' +
        '<div class="fgoal">' + n0(g.kcal) + " kcal · " + n0(g.kh) + " g KH · " + n0(g.f) + " g Fett · " + n0(g.p) + " g Protein</div>" +
        /* 16.11.: fester Knopf „3.100 kcal“ entfernt – er setzte das Ziel ohne Rückfrage zurück */
        '<div class="frow2">' +
          '<button class="fbtn2 ghost" onclick="foodGoalEdit()">Ziel ändern</button>' +
        "</div>" +
        '<div class="fhint">Woche zählt ab 6 von 7 erfassten Tagen.' +
          (c.goalSince ? " Ziel gesetzt am " + fmtDate(c.goalSince) + "." : "") + "</div>" +
      "</div>" +
      '<div class="fsub" style="margin-top:18px">Fixbasis · ' + n0(basisSum.kcal) + " kcal · " + n0(basisSum.p) + " g Protein</div>" +
      basisBody
    : "") +
    "</div>";

  /* Neues Produkt */
  var neu = "";
  if (fNewOpen) {
    neu = '<div class="fnewbox">' +
      '<input type="text" id="fn-name" placeholder="Produktname (z. B. Hummus Edeka)" oninput="foodNewName(this.value)">' +
      '<div class="fnrow"><select id="fn-cat" onchange="this.setAttribute(\'data-man\',\'1\')">' + catOptions("Sonstiges") + "</select></div>" +
      '<div class="fnrow"><select id="fn-ref">' +
        '<option value="100g">Werte je 100 g</option>' +
        '<option value="100ml">Werte je 100 ml</option>' +
        '<option value="1">Werte je Stück / Portion</option>' +
      '</select><input type="text" id="fn-unit" placeholder="Einheit (Stück, Scheibe, EL …)"></div>' +
      '<div class="fnrow4">' +
        '<div><label>kcal</label><input type="number" id="fn-kcal" inputmode="decimal" step="any"></div>' +
        '<div><label>KH g</label><input type="number" id="fn-kh" inputmode="decimal" step="any"></div>' +
        '<div><label>Fett g</label><input type="number" id="fn-f" inputmode="decimal" step="any"></div>' +
        '<div><label>Prot. g</label><input type="number" id="fn-p" inputmode="decimal" step="any"></div>' +
      "</div>" +
      (window.tlLabel ? '<button class="fbtn2" style="width:100%;margin-bottom:8px" onclick="foodNewLabel()">📷 Werte vom Etikett</button>' : "") +
      '<button class="fbtn2 prim" onclick="foodNewSave()">Produkt speichern</button>' +
      '<div class="fhint">Bleibt dauerhaft in der Liste. Für einmalige Sachen – Restaurant, Einladung – reicht ein Eintrag mit geschätzten Werten; er ist nachträglich löschbar.</div>' +
      "</div>";
  }

  /* 03.11. Variante B: ein „Hinzufügen“ mit zwei Reitern statt zwei Karten.
     Neues Produkt öffnet den Produkte-Reiter. */
  if (fNewOpen) fAddTab = "p";
  /* 29.11.: zugeklappt, bis man es braucht (Suche, neues Produkt oder
     „Abgewandelt“ öffnen es von selbst) */
  var addOpen = fAddOpen || fNewOpen || !!fSearch;
  var add = '<div class="fsec"><button type="button" class="fsub fadd-h" aria-expanded="' + addOpen + '" onclick="foodAddToggle()">' +
      "<span>Mahlzeiten &amp; Produkte</span><span>" + (addOpen ? "<i class=chev-d></i>" : "<i class=chev-r></i>") + "</span></button>" +
    (addOpen ?
    '<div class="fseg" style="margin-top:10px"><button class="' + (fAddTab === "m" ? "on" : "") + '" onclick="foodTab(\'m\')">Mahlzeiten</button>' +
      '<button class="' + (fAddTab === "p" ? "on" : "") + '" onclick="foodTab(\'p\')">Produkte</button></div>' +
    (fAddTab === "m"
      ? rezHtml + '<div class="fhint">Ein Tap trägt das Rezept ein. Abgewandelt? In der Liste aufklappen und mit ✎ anpassen.</div>'
      : '<div class="fsrow"><input type="text" class="fsearch" placeholder="Suchen … (z. B. Ei, Brot, Tofu)" value="' + esc(fSearch) + '" oninput="foodSearch(this.value)">' +
        '<button class="fscanb" aria-label="Barcode scannen" onclick="tlScan.open(\'food\')">' + (window.tlScanIcon || "▦") + '</button></div>' +
        '<div id="f-picker"></div>' + neu) : "") +
    "</div>";

  /* 03.11.: Tagesaktionen als schwebender Knopf wie „＋ Eintrag“ im Training –
     erst, wenn etwas erfasst ist. Tipp öffnet die Optionen darüber. */
  var act = "";
  if (items.length) {
    var st = de && de.kcal, stL = { under: "darunter", hit: "Ziel", over: "darüber" }[st];
    var diffK = s.kcal - g.kcal, wird = diffK < -125 ? "darunter" : (diffK > 125 ? "darüber" : "Ziel");
    var opt = function (fn, titel, sub, cls) {
      return '<button class="ffopt' + (cls ? " " + cls : "") + '" onclick="foodMoreToggle();' + fn + '"><span class="ffot">' + titel + "</span>" +
        (sub ? '<span class="ffos">' + sub + "</span>" : "") + "</button>";
    };
    act = (fMoreOpen ?
        '<div class="ffov" onclick="foodMoreToggle()"></div><div class="ffmenu">' +
          opt("foodClose()", st ? "✓ Abgeschlossen · " + stL : "Tag abschließen",
              st ? "Erneut tippen bestätigt" : "Wird gewertet als „" + wird + "“ (" + (diffK >= 0 ? "+" : "−") + n0(Math.abs(diffK)) + " kcal)", st ? "done" : "prim") +
          opt("foodEst()", (estOn ? "✓ " : "") + "Werte teilweise geschätzt", "Bäcker, Restaurant – fällt aus der Kalibrierung", estOn ? "on" : "") +
          opt("foodTrip()", (tripOn ? "✓ " : "") + "Reisetag", "Fällt aus der Energiebilanz", tripOn ? "on" : "") +
          opt("foodRezSaveDay()", "Als Mahlzeit sichern", "Posten außerhalb der Basis") +
          (typeof window.reiseStart === "function" && window.tlReise && !window.tlReise.aktivAm(d) && isToday
            ? opt("reiseStart()", "✈ Reise-Modus starten", "Zeitraum von–bis, Reise-Basis") : "") +
          opt("foodClear()", "Tag leeren", "", "danger") +
        "</div>" : "") +
      '<button class="ffab' + (st ? " done" : "") + (fMoreOpen ? " open" : "") + '" onclick="foodMoreToggle()">' +
        (fMoreOpen ? "× Schließen" : st ? "✓ " + stL : "Tag ▴") +
        (!fMoreOpen && (estOn || tripOn) ? ' <span class="ffm">' + (tripOn ? "Reise" : "geschätzt") + "</span>" : "") + "</button>";
  }

  /* Morgens Fixbasis zuerst, danach Restbudget und Liste */
  cont.innerHTML = '<div class="fbars">' + bars + "</div>" + basis + pensum + liste + add + ziel;
  /* Leiste als letztes Kind der Ansicht (hinter Energiebilanz & Co.),
     damit sie über die ganze Seite unten stehen bleibt */
  var fv = document.getElementById("view-food"), ab = document.getElementById("f-act");
  if (fv) {
    if (!ab) { ab = document.createElement("div"); ab.id = "f-act"; }
    if (ab.parentNode !== fv || ab !== fv.lastElementChild) fv.appendChild(ab);
    ab.innerHTML = act;
    fv.classList.toggle("ffab-on", !!act);
  }
  /* Reise-Knopf oben nur ohne Posten (sonst steht er im Tag-Menü) */
  if (window.tlReise && typeof window.tlReise.render === "function") window.tlReise.render();

  renderPicker();
};

/* ─── CSS ───────────────────────────────────────────────── */
var CSS = [
".fbars { display:flex; gap:6px; padding:22px 20px 0; }",
".fbar { flex:1; background:var(--surface); border:1px solid var(--border); border-radius:8px; padding:10px 8px; text-align:center; }",
".fbl { font-size:11px; font-weight:700; letter-spacing:1px; color:var(--muted); }",
".fbv { font-family:var(--fd); font-size:22px; line-height:1.1; color:var(--text); margin-top:2px; }",
".fbv.tight { color:var(--amb-tx); } .fbv.over { color:var(--bad); }",
".fbg { font-family:var(--fb); font-size:11px; font-weight:600; color:var(--muted); letter-spacing:0; }",
".fbs { font-size:11px; color:var(--muted); margin-top:1px; }",
".fbu { font-size:11px; color:var(--muted); margin-top:5px; font-variant-numeric:tabular-nums; white-space:nowrap; letter-spacing:-.2px; }",
".fpline1 { margin:10px 20px 0; padding:10px 14px; border-radius:8px; background:var(--surface); border:1px solid var(--border); font-size:13px; line-height:1.45; color:var(--text-2); }",
".fpline1 strong { color:var(--text); }",
".fpline1.tight { border-color:var(--amb); background:var(--amb-bg); }",
".fpline1.over { border-color:var(--bad-2); background:var(--bad-bg); }",
".fsec .fadd-h { display:flex; justify-content:space-between; align-items:center; width:100%; min-height:44px; margin:-8px 0; padding:0; border:none; background:transparent; font-family:var(--fb); cursor:pointer; text-align:left; }",
".fbtrack { height:4px; border-radius:2px; background:var(--bg); margin-top:6px; overflow:hidden; }",
".fbfill { height:100%; background:var(--text); transition:width .25s; }",
".fbfill.tight { background:var(--amb); } .fbfill.over { background:var(--bad-2); }",
".fbv.done { color:var(--done); } .fbfill.done { background:var(--done-fill); }",
".fpensum { margin:14px 20px 0; padding:14px 16px; border-radius:12px; border:1.5px solid var(--text); background:var(--surface); }",
".fpensum.tight { border-color:var(--amb); background:var(--amb-bg); }",
".fpensum.over { border-color:var(--bad-2); background:var(--bad-bg); }",
".fph { font-size:11px; font-weight:700; letter-spacing:1.5px; color:var(--muted); margin-bottom:10px; }",
".fpgrid { display:flex; gap:6px; }",
".fpgrid > div { flex:1; text-align:center; }",
".fpn2 { font-family:var(--fd); font-size:26px; line-height:1; color:var(--text); }",
".fpl { font-size:11px; color:var(--muted); font-weight:600; letter-spacing:.5px; margin-top:3px; }",
".fpline { font-size:12px; color:var(--muted); line-height:1.6; margin-top:12px; }",
".fpline strong { color:var(--text); font-weight:700; }",
".fphint { margin:14px 20px 0; padding:13px 16px; border:1px dashed var(--border); border-radius:12px; font-size:13px; color:var(--muted); line-height:1.6; }",
".fphint strong { color:var(--text); }",
".fsec { margin:12px 20px; padding:16px; background:var(--surface); border:1px solid var(--border); border-radius:12px; }",
".fsub { font-size:11px; font-weight:700; color:var(--muted); letter-spacing:1.5px; text-transform:uppercase; margin-bottom:10px; }",
".fitem { display:flex; align-items:center; gap:10px; padding:9px 0; border-bottom:1px solid var(--border); }",
".fitem:last-of-type { border-bottom:none; }",
".fin { flex:1; min-width:0; }",
".fitn { font-size:14px; font-weight:600; color:var(--text); }",
".fitm { font-size:11px; color:var(--muted); margin-top:2px; }",
".fx { background:none; border:none; color:var(--dim); font-size:22px; cursor:pointer; padding:0 3px; line-height:1; flex-shrink:0; }",
".fx.fed { font-size:16px; }",
".fbtn2.fest.on { border-color:var(--text); color:var(--text); border-style:dashed; }",
".fbtn2.ftrip.on { border-color:var(--blue); color:var(--blue); background:var(--blue-bg); }",
".frow2 { display:flex; gap:8px; margin-top:12px; }",
".fbtn2 { flex:1; padding:12px 8px; border-radius:8px; border:2px solid var(--border); background:transparent; font-family:var(--fb); font-weight:700; font-size:13px; color:var(--muted); cursor:pointer; }",
".fbtn2.prim { background:var(--text); border-color:var(--text); color:var(--on-neutral); }",
".fbtn2.ghost { font-weight:600; }",
".fgoal { font-size:14px; font-weight:600; color:var(--text); }",
".fhint { font-size:12px; color:var(--muted); line-height:1.6; margin-top:10px; }",
".fhint strong { color:var(--text); font-weight:700; }",
".fsearch { margin-bottom:12px !important; }",
".fgrp { font-family:var(--fd); font-size:12px; letter-spacing:2px; color:var(--muted); margin:12px 0 4px; }",
".fprow { display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--border); cursor:pointer; }",
".fprow.open { border-bottom:none; }",
".fpn { flex:1; font-size:14px; font-weight:600; color:var(--text); min-width:0; }",
".fpm { font-size:11px; color:var(--muted); flex-shrink:0; }",
".fpc { font-size:16px; color:var(--dim); width:14px; text-align:center; flex-shrink:0; }",
".fchk { display:inline-block; width:14px; height:14px; line-height:14px; text-align:center; border-radius:50%; background:var(--amb-bg); color:var(--amb-tx); font-size:11px; font-weight:700; }",
".fpbody { padding:4px 0 12px; border-bottom:1px solid var(--border); }",
".fqrow { display:flex; align-items:center; gap:6px; }",
".fqb { width:36px; height:40px; border-radius:8px; border:1.5px solid var(--border); background:transparent; font-size:16px; font-weight:700; color:var(--muted); cursor:pointer; flex-shrink:0; }",
".fqi { width:64px !important; margin-bottom:0 !important; text-align:center; padding:11px 4px !important; flex-shrink:0; }",
".fqu { font-size:12px; color:var(--muted); font-weight:600; width:34px; flex-shrink:0; }",
".fqadd { flex:1; padding:12px 6px; border-radius:8px; border:none; background:var(--text); color:var(--on-neutral); font-family:var(--fb); font-weight:700; font-size:13px; cursor:pointer; }",
".fpmacro { font-size:11px; color:var(--muted); margin-top:8px; }",
".fowndel { background:none; border:none; color:var(--bad); font-size:11px; font-weight:700; cursor:pointer; padding:0 0 0 6px; }",
".frez { display:flex; align-items:center; gap:10px; padding:11px 0; border-bottom:1px solid var(--border); cursor:pointer; }",
".frez:last-of-type { border-bottom:none; }",
".frezn { flex:1; font-size:14px; font-weight:600; color:var(--text); min-width:0; }",
".frezm { font-size:11px; color:var(--muted); flex-shrink:0; }",
".frezc { font-size:16px; color:var(--dim); width:14px; text-align:center; flex-shrink:0; }",
".frez.passt .frezm { color:var(--go); font-weight:600; }",
".frez.eng { opacity:.5; }",
".frez.eng .frezm { color:var(--bad); }",
".fchk { cursor:pointer; }",
".fsrow { display:flex; gap:8px; margin:12px 0; align-items:stretch; } .fsrow .fsearch { flex:1; min-width:0; margin:0 !important; }",
".fscanb { flex:0 0 48px; border:1px solid var(--border); border-radius:12px; background:var(--surface); font-size:22px; line-height:1; color:inherit; display:flex; align-items:center; justify-content:center; }",
".fbasgrp { cursor:pointer; }",
".fbaschev { font-size:13px; color:var(--dim); width:14px; text-align:center; flex-shrink:0; }",
".fbaslist { padding-left:12px; border-left:2px solid var(--border); margin:2px 0 6px; }",
".fsubitem .fitn { font-size:13px; font-weight:500; }",
".fbascard { border:1.5px solid var(--text); }",
".fsethead { display:flex; align-items:center; gap:10px; cursor:pointer; }",
".fsetsum { flex:1; text-align:right; font-size:11px; color:var(--muted); }",
".fbasisbody { margin-top:12px; padding-top:12px; border-top:1px solid var(--border); }",
".fbrow { display:flex; align-items:center; gap:8px; padding:6px 0; }",
".fbrow.off { opacity:.42; }",
".fbtog { width:26px; height:26px; border-radius:8px; border:1.5px solid var(--border); background:transparent; font-size:13px; font-weight:700; color:var(--text); cursor:pointer; flex-shrink:0; }",
".fbrow:not(.off) .fbtog { border-color:var(--text); }",
".fbn { flex:1; font-size:13px; font-weight:600; min-width:0; }",
".fbi { width:62px !important; margin-bottom:0 !important; text-align:center; padding:9px 4px !important; font-size:13px !important; flex-shrink:0; }",
".fbu { font-size:11px; color:var(--muted); width:30px; flex-shrink:0; }",
".fbaddrow { display:flex; gap:8px; align-items:center; margin-top:10px; }",
".fbaddrow select { margin-bottom:0 !important; flex:1; font-size:13px !important; padding:11px 12px !important; }",
".fbaddrow .fbtn2 { flex:0 0 60px; }",
".fown { display:inline-block; font-size:11px; font-weight:700; letter-spacing:.5px; color:var(--muted); border:1px solid var(--border); border-radius:4px; padding:0 4px; vertical-align:1px; }",
".fcatrow { display:flex; align-items:center; gap:8px; margin-top:8px; }",
".fcatrow label { font-size:11px; color:var(--muted); font-weight:600; letter-spacing:1px; text-transform:uppercase; flex-shrink:0; }",
".fcatrow select { flex:1; margin-bottom:0 !important; padding:8px !important; font-size:13px !important; }",
".fnewbox { margin-top:12px; padding-top:12px; border-top:1px solid var(--border); }",
".fnrow { display:flex; gap:8px; }",
".fnrow > * { flex:1; }",
".fnrow4 { display:flex; gap:6px; margin-bottom:12px; }",
".fnrow4 > div { flex:1; }",
".fnrow4 label { display:block; font-size:11px; color:var(--muted); font-weight:600; letter-spacing:.5px; text-align:center; margin-bottom:3px; }",
".fnrow4 input { margin-bottom:0 !important; text-align:center; padding:11px 2px !important; font-size:14px !important; }",
".fnote { margin:12px 20px 20px; padding:12px 14px; background:var(--surface); border:1px solid var(--border); border-radius:8px; font-size:12px; color:var(--muted); line-height:1.65; }",
".fnote strong { color:var(--text); font-weight:700; }",
".fdate { display:flex; align-items:center; gap:12px; margin:22px 20px 0; }",
".fdate label { font-size:11px; color:var(--muted); font-weight:600; letter-spacing:1px; text-transform:uppercase; flex-shrink:0; }",
".fdate input { flex:1; margin-bottom:0; }",
/* 03.11. Variante B */
".fdnav { display:flex; align-items:center; justify-content:space-between; padding:14px 12px 0; }",
".fdarr { width:44px; height:44px; border:none; background:transparent; font-size:26px; color:var(--muted); cursor:pointer; }",
".fdarr:disabled { color:var(--border); }",
".fdc { position:relative; flex:1; text-align:center; cursor:pointer; }",
".fdt { display:block; font-family:var(--fd); font-size:22px; letter-spacing:1.5px; color:var(--text); line-height:1.15; }",
".fds { display:block; font-size:11px; color:var(--muted); }",
".fds.alt { color:var(--amb-tx); font-weight:700; }",
".fdc input { position:absolute; inset:0; width:100%; height:100%; opacity:0; margin:0 !important; padding:0 !important; border:none; cursor:pointer; }",
".fdnav + #f-cont .fbars { padding-top:12px; }",
".fstep { font-size:11px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase; color:var(--muted); margin-bottom:4px; }",
".fbasttl { font-size:16px; font-weight:700; color:var(--text); margin-bottom:2px; }",
".fbasmeta { font-size:11px; color:var(--muted); margin-bottom:12px; }",
".fsubrow { display:flex; align-items:baseline; justify-content:space-between; gap:8px; margin-bottom:4px; }",
".fsubrow .fsub { margin-bottom:0; }",
".flink { white-space:nowrap; border:none; background:transparent; padding:6px 0; font-family:var(--fb); font-size:13px; font-weight:700; color:var(--text); cursor:pointer; }",
".flink.dim { color:var(--muted); font-weight:600; }",
".flinks { display:flex; justify-content:space-between; align-items:center; margin-top:10px; }",
".fseg { display:flex; padding:3px; background:var(--bg); border-radius:8px; gap:3px; }",
".fseg button { flex:1; padding:9px; border-radius:8px; border:none; background:transparent; font-family:var(--fb); font-weight:600; font-size:13px; color:var(--muted); cursor:pointer; }",
".fseg button.on { background:var(--surface); box-shadow:0 1px 2px rgba(0,0,0,.08); font-weight:700; color:var(--text); }",
".fseg + .fsearch, .fseg + div .fsearch { margin-top:12px; }",
".fgrpz { display:flex; justify-content:space-between; align-items:center; }",
".frezb { flex:1; min-width:0; }",
".frezb .frezm { margin-top:2px; }",
".fover { display:inline-block; margin-top:5px; padding:2px 8px; border-radius:8px; background:var(--amb-bg); color:var(--amb-tx-3); font-size:11px; font-weight:700; }",
".fplus { width:32px; height:32px; border-radius:8px; border:1.5px solid var(--border); background:transparent; font-size:16px; color:var(--muted); flex-shrink:0; cursor:pointer; }",
".fzu { font-size:12px; color:var(--muted); padding:6px 0 2px; cursor:pointer; }",
"#view-food.ffab-on { padding-bottom:150px; }",
".ffab { position:fixed; right:max(16px, calc(50% - 224px)); bottom:calc(92px + var(--sb)); z-index:102; border:none; border-radius:99px;",
"  padding:14px 20px; background:var(--neutral); color:var(--on-neutral); font-family:var(--fb); font-weight:700; font-size:14px;",
"  box-shadow:0 4px 14px rgba(0,0,0,.18); cursor:pointer; }",
".ffab.done { background:var(--go-bg); color:var(--go); border:1.5px solid var(--go-bd); }",
".ffab.open { background:var(--surface); color:var(--text); border:1.5px solid var(--border); }",
".ffm { font-size:11px; font-weight:600; opacity:.7; margin-left:4px; }",
".ffov { position:fixed; inset:0; z-index:101; background:rgba(26,26,26,.18); }",
"#f-undo { position:fixed; bottom:calc(100px + var(--sb)); left:max(16px, calc(50% - 224px)); right:max(124px, calc(50% - 116px)); transform:translateY(8px); z-index:200;",
"  background:var(--neutral); color:var(--on-neutral); padding:6px 6px 6px 16px; border-radius:24px; font-weight:700; font-size:14px; display:flex; align-items:center; justify-content:space-between; gap:10px;",
"  opacity:0; transition:opacity .2s, transform .2s; white-space:nowrap; box-shadow:0 4px 14px rgba(0,0,0,.18); }",
"#f-undo.show { opacity:1; transform:translateY(0); }",
"#f-undo span { min-width:0; }",
"#f-undo span { overflow:hidden; text-overflow:ellipsis; }",
"#f-undo button { border:0; border-radius:18px; padding:8px 14px; background:var(--on-neutral); color:var(--neutral); font-weight:700; font-size:13px; font-family:var(--fb); }",
".ffmenu { position:fixed; right:max(16px, calc(50% - 224px)); bottom:calc(152px + var(--sb)); z-index:102; width:min(300px, calc(100% - 32px));",
"  background:var(--surface); border:1px solid var(--border); border-radius:12px; box-shadow:0 8px 28px rgba(0,0,0,.16); padding:6px; }",
".ffopt { display:block; width:100%; text-align:left; border:none; background:transparent; padding:11px 12px; border-radius:8px; font-family:var(--fb); cursor:pointer; }",
".ffopt:active { background:var(--bg); }",
".ffot { display:block; font-size:14px; font-weight:700; color:var(--text); }",
".ffos { display:block; font-size:12px; color:var(--muted); margin-top:2px; }",
".ffopt.prim { background:var(--neutral); } .ffopt.prim .ffot { color:var(--on-neutral); } .ffopt.prim .ffos { color:var(--on-neutral-2); }",
".ffopt.done .ffot, .ffopt.on .ffot { color:var(--go); }",
".ffopt.danger .ffot { color:var(--bad); }"
].join("\n");

/* 03.11. Variante B: ‹ Datum › statt Datumsfeld. Das Feld #f-day bleibt
   (abgleich.js, push.js, reise.js lesen es) – unsichtbar über dem Datum,
   ein Tipp darauf öffnet weiter die Kalenderauswahl. */
var MARKUP =
  '<div class="fdnav"><button class="fdarr" id="f-prev" aria-label="Vortag" onclick="foodDay(-1)">‹</button>' +
  '<label class="fdc"><span class="fdt" id="f-dt"></span><span class="fds" id="f-ds"></span>' +
  '<input type="date" id="f-day" aria-label="Datum wählen" onchange="buildFood()"></label>' +
  '<button class="fdarr" id="f-next" aria-label="Folgetag" onclick="foodDay(1)">›</button></div>' +
  '<div id="f-cont"></div>';

/* ─── Init ──────────────────────────────────────────────── */
function init() {
  var app = document.getElementById("app");
  if (!app || document.getElementById("view-food")) return;

  var st = document.createElement("style");
  st.textContent = CSS;
  document.head.appendChild(st);

  var view = document.createElement("div");
  view.id = "view-food";
  view.className = "view";
  view.innerHTML = MARKUP;
  var wv = document.getElementById("view-weight");
  if (wv && wv.parentNode === app) app.insertBefore(view, wv.nextSibling);
  else app.appendChild(view);

  document.getElementById("f-day").value = todayStr();
  fDate = todayStr();

  /* Basis-Migration. Greift nur, wenn tl-fg schon existiert und
     auf einer älteren Fassung steht – bei einer frischen
     Installation liefert cfg() ohnehin BASIS_DEF. */
  try {
    var raw = localStorage.getItem(CFG_KEY);
    if (raw) {
      var c0 = cfg(), dirty = false;

      /* Normalfall ist additiv: neue Standardposten werden ergänzt,
         eigene Mengen und Schalter bleiben stehen.

         V4 ist die Ausnahme und setzt zurück. Die Planrevision vom
         03.09. hat die Basis nicht erweitert, sondern ausgetauscht -
         #615 weicht dem Energy-Müsli, Hafermilch geht von 150 auf
         85 ml, FAGE von 250 auf 300 g, Banane von 1 auf 2. Additiv
         würden genau diese alten Mengen stehen bleiben, und das
         Müsli stünde doppelt in der Liste. Selbst hinzugefügte
         Posten außerhalb von BASIS_DEF bleiben erhalten. */
      if (c0.basisV !== BASIS_V && (c0.basisV || 0) >= 4) {
        /* V5 (08.10.) und V6 (10.10.) sind wieder additiv: Skyr kommt ausgeschaltet
           hinter FAGE dazu, eigene Mengen und Schalter bleiben. */
        var hat = {};
        (c0.basis || []).forEach(function (b) { hat[b.pid] = true; });
        BASIS_DEF.forEach(function (b, i) {
          if (hat[b.pid]) return;
          var neu = { pid:b.pid, menge:b.menge, on:b.on };
          var vor = i > 0 ? BASIS_DEF[i - 1].pid : null, pos = -1;
          c0.basis.forEach(function (x, j) { if (x.pid === vor) pos = j; });
          if (pos >= 0) c0.basis.splice(pos + 1, 0, neu); else c0.basis.push(neu);
          hat[b.pid] = true;
        });
        /* V7 (02.11.): Skyr-Umstellung ist kein Zusatz, sondern ein
           Tausch – deshalb hier gezielt setzen: Skyr 500 g an,
           Magerquark und FAGE aus. Alle anderen Posten bleiben. */
        if ((c0.basisV || 0) < 7) {
          c0.basis.forEach(function (b) {
            if (b.pid === "skyr") { b.menge = 500; b.on = true; }
            if (b.pid === "quark" || b.pid === "fage02") b.on = false;
          });
        }
        c0.basisV = BASIS_V;
        dirty = true;
      } else if (c0.basisV !== BASIS_V) {
        var std = {};
        BASIS_DEF.forEach(function (b) { std[b.pid] = true; });
        var eigene = (c0.basis || []).filter(function (b) {
          return !std[b.pid] && b.pid !== "m615";
        });
        c0.basis = BASIS_DEF.map(function (b) {
          return { pid:b.pid, menge:b.menge, on:b.on };
        }).concat(eigene);
        c0.basisV = BASIS_V;
        dirty = true;
      }

      /* Einmalige Zielumstellung auf 3.000 kcal, datiert. */
      if (c0.goalV !== GOAL_V) {
        c0.goal = { kcal:GOAL_NEU.kcal, kh:GOAL_NEU.kh, f:GOAL_NEU.f, p:GOAL_NEU.p };
        c0.goalSince = todayStr();
        c0.goalV = GOAL_V;
        dirty = true;
      }

      /* Cappuccino-Werte vom 30.09. sollen greifen: eine früher im
         Werte-Editor gesetzte Korrektur einmalig entfernen. */
      if (c0.cappuV !== CAPPU_V) {
        if (c0.ovr && c0.ovr.cappu) delete c0.ovr.cappu;
        c0.cappuV = CAPPU_V;
        dirty = true;
      }

      if (goalHistSeed(c0)) dirty = true;

      if (dirty) saveCfg(c0);
    } else {
      var c1 = cfg();
      c1.basisV = BASIS_V;
      c1.goal   = { kcal:GOAL_NEU.kcal, kh:GOAL_NEU.kh, f:GOAL_NEU.f, p:GOAL_NEU.p };
      c1.goalSince = todayStr();
      c1.goalV  = GOAL_V;
      c1.cappuV = CAPPU_V;
      saveCfg(c1);
    }
  } catch (e) { /* unkritisch */ }

  /* Eigene Produkte einsortieren (03.10.). Greift nur bei Einträgen,
     die noch unter "Eigene" stehen – also einmalig je Produkt, auch
     wenn ein älteres Backup zurückgespielt wird. */
  try {
    var own = ownProducts(), moved = 0;
    own.forEach(function (x) {
      if (x.g === "Eigene" || !x.g) { x.g = OWN_CAT[x.id] || guessCat(x.n); x.own = 1; moved++; }
    });
    if (moved) saveOwn(own);
  } catch (e) { /* unkritisch */ }

  /* Ansichtswechsel: showView (view.js) schaltet view-food selbst um
     und meldet den Wechsel, hier wird nur gerendert. */
  document.addEventListener("tl:view", function (e) { if (e.detail.view === "food") buildFood(); });

  buildFood();

  /* Datumswechsel über Nacht – gleiche Logik wie in daily.js:
     nur weiterstellen, wenn das Feld unverändert auf gestern steht. */
  var lastToday = todayStr();
  function tagWechsel() {
    var now = todayStr();
    if (now === lastToday) return false;
    var el = document.getElementById("f-day");
    if (el && el.value === lastToday) el.value = now;
    lastToday = now;
    return true;
  }
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") return;
    tagWechsel();
    var fv = document.getElementById("view-food");
    if (fv && fv.classList.contains("active")) buildFood();
  });
  /* 16.11.: auch wenn die App über Mitternacht offen bleibt */
  setInterval(function () {
    if (document.visibilityState !== "visible" || !tagWechsel()) return;
    var fv = document.getElementById("view-food");
    if (fv && fv.classList.contains("active")) buildFood();
  }, 60000);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();

})();
