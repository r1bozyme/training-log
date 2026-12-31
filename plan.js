// ═══════════════════════════════════════════════════
// PLAN DATA – Letzte Aktualisierung: 31. Oktober 2026
// typ: compound | isolation | core  → bestimmt Pausenzeit
// Beim Review: aktuell/ziel/zielgewicht von Claude angepasst
//
// NEU 03.09. – progression:
//   {}                          → Default-Schwelle
//   { schwelle:n, schritt:n }   → eigene Schwelle/Schrittweite
//   { gesperrt:true, grund:"" } → kein Signal, mit Begründung
// Default-Schwelle = Sätze × Obergrenze − (Sätze − 1).
// Auswertung: Summe aller Sätze, nicht "jeder Satz an der
// Obergrenze". Siehe Kopf von progress.js.
//
// NEU 03.09. – pause:
//   { secs:n, label:"" } übersteuert PAUSE[typ].
//
// SCHRITTWEITEN entsprechen der tatsächlichen Granularität
// des jeweiligen Geräts. eGym erlaubt 1-kg-Schritte; dort
// steht bewusst 2 kg, um die Zahl der Mikroanpassungen zu
// begrenzen. Auf 1 setzen, wenn es feiner laufen soll.
//
// REVIEW 04.09.: Elf Zielgewichte nachgezogen – alle offenen
// Treffer aus dem Erhöhungs-Signal, gegen export.csv geprüft.
// Beinpresse, Beinstrecker und Oblique Crunch waren am 03.09.
// bereits auf dem neuen Gewicht gefahren, dort steht jetzt der
// tatsächliche Stand statt des veralteten Plangewichts.
//
// REVIEW 30.09. (Oktober-Revision):
// · Latzug und Ruderzug fest zurück in jede Pull-Einheit. Beide mit
//   progression.ab = "2026-10-01": Wiedereinstieg nach 3,5 bzw. 6
//   Wochen Pause – ältere Einträge zählen nicht, sonst stünde der
//   Latzug wegen 3×12 @ 85 kg vom 04.09. sofort auf 90 kg.
// · Bizepscurl: 25 kg halten, Pause 120 Sek (Satz-3-Einbruch =
//   Erholungsproblem, gleiches Muster wie Rear Delt Fly).
// · Nachgezogen aus dem Summenkriterium: Triceps 102,5 · Straight
//   Arm Pulldown 33,75 · Dual Pulley Roll 37,5 · Hip Thrust 110 ·
//   Oblique Crunch 25 · Face Pulls auf den gefahrenen Stand 25 kg.
// · HSR: 105 kg an allen drei Tagen, Morgensteifigkeit Ø 1,86.
// · Neu in progress.js: Nur Einträge der letzten 8 Wochen zählen.
//
// 22.10.: Overhead Cable Extensions als eigene Übung im Push-Tag,
// zusätzlich zur Triceps Press (Default-Schwelle 3×15−2 = 43).
// Die bisherigen Einträge unter Triceps Press zieht uebung.js um.
//
// REVIEW 31.10. (November-Revision):
// · Deload 01.–07.11., Ziele gelten ab 08.11.
//   07.11.: Deload einen Tag früher gefahren (31.10.–06.11., komplette
//   Pause), 07.11. ist die erste normale Einheit.
// · Pull-Kernblock: Latzug, Ruderzug, Rear Delt Fly laufen immer
//   (Ruderzug im Oktober nur 2×). Ruderzug-Schritt 2,5 kg.
// · Nachgezogen: Shoulder Press 40 · Triceps 102,5 · Overhead 17,5 ·
//   Latzug 95 · Ruderzug 52,5 · Beinpresse 150 · Hip Thrust 115 ·
//   Beinstrecker 78 · Bauch gerade 61 · Oblique 30.
// · Zurückgenommen: Straight Arm Pulldown 32,5 · Dual Pulley Roll 37,5.
// · Bizepscurl: 27 kg halten, Doppelprogression bis 3×12.
// · HSR: Morgensteifigkeit Ø 1,4 → 120 kg 3×8 an allen drei Tagen.
//
// 17.11.: ZWEI STAMMSTUDIOS – Sendling (Standard) und das alte Studio.
// Die Planwerte (zielgewicht, aktuell) gehören weiter zum alten Studio.
// Sendling läuft ohne Planwert über die eigene neueste Einheit
// (progress.js). studiofrei:true = zählt in jedem Studio (Kurzhanteln,
// Scheiben). Shoulder Press (Maschine) ersetzt durch Schulterdrücken
// KH im Neutralgriff; Seitbeugen 45° neu (Obliques in Sendling).
//
// 19.11.: Schulterdrücken KH als Gesamtgewicht (Schritt 4 kg).
// Rumpfrotation (gym80, Sendling) neu als Obliques-Übung in Sendling;
// Seitbeugen 45° nur noch optional. Gilt nur in Sendling (kein Planwert).
// Schrittweite je Studio: Sendling hat an allen Steckblöcken 5-kg-Stufen,
// keine Zusatzgewichte; Beinpresse (auch HSR) in 8-kg-Stufen (…149, 157, 165).
//
// 20.11.: progression.abStudio = { Studio: "JJJJ-MM-TT" } – Basislinie je
// Studio, frühere Einträge dieses Studios zählen im Stats-Tab/Kraftindex
// (kraft.js) nicht. Wadenheben (HSR) in Sendling ab 20.11. (Einstellung
// vorher noch nicht gefunden: 69 → 125 → 157 → 138 kg).
// Wadenheben (HSR-Block) in Sendling ab 19.11. (133 kg, läuft an allen Tagen).
// REVIEW 02.12. (Dezember-Revision): Bizepscurl im Clever fit läuft am EGYM
// (kilogenau) – Mikroprogression statt Übungswechsel: Schritt 1 kg statt 2,
// Schwelle 33 statt 36 (27 kg seit Ende Oktober ohne Fortschritt, Summe
// 27–31). Die kurz eingeführte Alternative „Bizepscurl Kabel“ ist wieder
// raus. Kalorien, übrige Planwerte unverändert.
//
// 28.11.: Shoulder Press (Maschine, Clever fit) als Alternative zurück –
// nur im Neutralgriff, Wiedereinstieg 35 kg (progression.ab 28.11.).
// alternativ:[…] = gleichwertige Wahl in derselben Einheit (entweder/oder):
// Heimkehr-Prognose zählt die eine mit der anderen als erledigt, der Plan
// zeigt "Alternative". Anders als ersetzt bleibt die Übung eine eigene Karte.
// 28.11.: Shrugs optional am Pull-Tag (kein Zielgewicht, Startwert offen).
// ersetzt:[…] = abgelöste Übungen. Der Stats-Tab zeigt sie nicht mehr als
// Karte, nur als Hinweis; ihre alten Einheiten bleiben im Kraftindex.
// optional:true = Übung darf ausfallen (Reverse Crunches am Leg Day). Plan
// zeigt "optional"; Stats/Kraftindex werten sie weder als fehlend noch
// als Stillstand (nicht im Index, Karte ohne Bewertung).
// Seitbeugen 45° gestrichen (20.11., macht Thomas nicht mehr) – abgelöst
// durch die Rumpfrotation.
// 31.12.: progression.studioSchwelle / studioRepzone = { Studio: Wert } –
// eigene Schwelle je Stammstudio. Bizepscurl in Sendling: Summe ≥43 statt
// 33, weil die Maschine nur 5-kg-Stufen hat (35 → 40 kg = +14 %).
// 31.12.: „Bauch gerade (Kombimaschine)“ optional am Leg Day – gym80 5012
// Bauch & Rücken Kombi in Sendling, zusätzlich zum Klappsitz („Bauch
// gerade“). Lief seit 18.12. als Testübung; Name bewusst unverändert,
// damit die bisherigen Einträge dazugehören.
// ═══════════════════════════════════════════════════
const PLAN = {
  version: "November 2026 (Rev. 31.10.)",
  // Schrittweite in weiteren Stammstudios (Gerätestufe), überschreibbar je
  // Übung mit progression.studioSchritt. Heim und studiofrei: progression.schritt.
  studioSchritt: { "All Inclusive Fitness Sendling": 5 },
  // stand: Datum der Planrevision. Einträge davor werden beim Vorbelegen
  // auf das neue zielgewicht gehoben (progress.js), damit nachgezogene
  // Erhöhungen auch ohne Treffer-Signal im Gewichtsfeld stehen.
  stand: "2026-10-31",
  // deload: Einträge in diesem Fenster zählen nicht für Erhöhungen,
  // Vorbelegung und manuelle ↑-Markierungen. Während des Fensters
  // wird mit ~90 % des letzten normalen Gewichts vorbelegt.
  deload: { von: "2026-10-31", bis: "2026-11-06" },
  Push: [
    { name:"Chest Press", muskel:"Brust · Schulter · Trizeps", typ:"compound",
      saetze:4, repzone:"8–12", aktuell:"12/11/10/7 @ 60 kg (13.10., Summe 40)", zielgewicht:60, ziel:"Summe ≥44 Wdh → 62,5 kg",
      progression:{ schwelle:44, schritt:2.5 },
      schritte:["Rücken fest ans Polster – nicht abheben","3 Sek runter, explosiv hoch","Ellenbogen nicht ganz durchstrecken","Brust am engsten Punkt 1 Sek zusammendrücken","Ausgangsposition immer Stufe 2 – Stufe 1 verkürzt den Weg"],
      tipp:"55 → 57,5 kg am 09.09. Am 20.09. mit 4×12 = 48 Wdh über der Schwelle, am 25.09. zurück auf 41. Ein Treffer von zweien – die nächste Einheit entscheidet. Wenn die Maschine 1,25er kennt, diesen Schritt nehmen und schritt hier auf 1.25 setzen." },
    { name:"Pectoral Fly", muskel:"Brust (Isolation)", typ:"isolation",
      saetze:3, repzone:"12–15", aktuell:"13/12/9 @ 60 kg (22.10., Summe 34)", zielgewicht:60, ziel:"Summe ≥40 Wdh → 62,5 kg",
      progression:{ schwelle:40, schritt:2.5 },
      schritte:["Arme immer leicht gebeugt – Ellenbogenschutz!","Langsam zur Mitte, 1–2 Sek halten","Brust aktiv zusammenquetschen","Kontrolliert öffnen bis zur vollen Dehnung","Einstellung Stufe 2 für mehr Dehnung"],
      tipp:"Nach elf Wochen auf 57,5 kg am 20.09. auf 60 kg – die Summe lag davor bei 40 (14/14/12 am 17.09.). Jetzt 32–33 Wdh: normale Anpassung nach dem Sprung. Schwelle bleibt 40." },
    { name:"Schulterdrücken KH (Neutralgriff)", muskel:"Schulter vorne/mitte · Trizeps", typ:"compound", studiofrei:true, alternativ:["Shoulder Press"],
      saetze:3, repzone:"8–12", aktuell:"Neu ab 19.11. – Ersatz für die Shoulder Press (Stechen rechts mit Quergriff, 14.11.)", ziel:"Summe ≥34 Wdh → + 4 kg (2 kg pro Hand)",
      progression:{ schritt:4 },
      schritte:["Sitzend, Lehne steil, Core anspannen","Kurzhanteln im Neutralgriff – Handflächen zeigen zueinander","Drücken bis kurz vor Streckung, Hanteln bleiben über den Schultern","3 Sek runter bis Ohrhöhe","Gesamtgewicht eintragen (beide Hanteln, z. B. 2×12 = 24)"],
      tipp:"STUDIOFREI: Kurzhanteln wiegen überall gleich – eine Progression für Sendling, altes Studio und Reisen. Anfangs bewusst leichter einsteigen, die Stabilisierung kostet Kraft; die ersten 2–3 Wochen steigt die Last schneller (Koordination, kein echter Zuwachs)." },
    { name:"Shoulder Press", muskel:"Schulter vorne/mitte · Trizeps", typ:"compound", alternativ:["Schulterdrücken KH (Neutralgriff)"],
      saetze:3, repzone:"8–12", aktuell:"Wiedereinstieg ab 28.11. im Neutralgriff – zuletzt 40 kg im Quergriff (Stechen rechts, 14.11.)", zielgewicht:35, ziel:"Summe ≥34 Wdh → 37,5 kg",
      progression:{ schritt:2.5, ab:"2026-11-28" },
      schritte:["NUR NEUTRALGRIFF – Handflächen zueinander, nie der Quergriff","Core anspannen, kein Hohlkreuz","Griffe auf Ohrhöhe – drücken bis kurz vor Streckung","Langsam runter, Schultern nicht hochziehen","Stechen rechts = Satz abbrechen, Rest mit Kurzhanteln"],
      tipp:"ALTERNATIVE nur in Clever fit: entweder Maschine oder Schulterdrücken KH, nicht beides. Wiedereinstieg bewusst bei 35 kg – neuer Griff und das Stechen vom 14.11.; ältere Quergriff-Einträge zählen nicht für die Progression. Treten die Beschwerden auch im Neutralgriff auf, fliegt die Maschine wieder raus." },
    { name:"Triceps Press", muskel:"Trizeps (Isolation)", typ:"isolation",
      saetze:3, repzone:"10–12", aktuell:"Neu ab 102,5 kg – zuletzt 13/14/12 @ 100 kg (10.10.), 3×12 (13.10.)", zielgewicht:102.5, ziel:"Summe ≥34 Wdh → 105 kg",
      progression:{ schritt:2.5 },
      schritte:["Aufrecht sitzen, Rücken fest ans Polster","Sitzhöhe Stufe 3 – seit 21.08. fest dokumentiert","Griffe auf Schulterhöhe, Ellenbogen nah am Körper","Explosiv drücken bis zur vollen Streckung – Trizeps anspannen","3 Sek zurück – kontrolliert, nicht fallen lassen"],
      tipp:"Sitzhöhe Stufe 3 (seit 21.08. fest). 3×12 @ 100 kg zweimal in Folge – der Schritt auf 102,5 kg ist verdient. Konstanteste Progression im Push-Tag: 80 → 102,5 kg seit Juni." },
    { name:"Overhead Cable Extensions", muskel:"Trizeps langer Kopf (Isolation, gedehnt)", typ:"isolation",
      saetze:3, repzone:"12–15", aktuell:"Neu ab 17,5 kg – zuletzt 15/20/15 @ 15 kg (22.10., Summe 50)", zielgewicht:17.5, ziel:"Summe ≥43 Wdh → nächste Stufe",
      progression:{ schritt:2.5 },
      schritte:["Seil am Kabelzug, Höhe Stufe 13","Rücken zur Maschine, Ellenbogen neben dem Kopf, zeigen nach vorn","Unten volle Dehnung – Unterarme hinter dem Kopf","Strecken bis kurz vor Lockout, Ellenbogen bleiben stehen","Vier-Finger-Griff ums Seil, Daumen nicht einschlagen"],
      tipp:"Zusätzlich zur Triceps Press, seit 04.10. (12,5 → 15 kg). Ergänzt die Maschine um den langen Kopf in Dehnung. Handgelenk links: 24-Stunden-Reaktion im Werte-Tab mitlesen." },
    { name:"Rear Delt Fly", muskel:"Hintere Schulter · Rhomboiden", typ:"isolation",
      saetze:3, repzone:"12–15", aktuell:"12/12/10 @ 60 kg (13.10., Summe 34) – KERNBLOCK Pull", zielgewicht:60, ziel:"Summe ≥40 Wdh → 62,5 kg",
      progression:{ schwelle:40, schritt:2.5 }, pause:{ secs:120, label:"120 Sek" },
      schritte:["Sitz umdrehen oder Reverse-Modus","Arme leicht gebeugt, Schulterblätter zusammenziehen","Langsam und kontrolliert – kein Schwung","Pause 120 Sek – bewusst länger als sonst bei Isolation"],
      tipp:"55 → 57,5 kg am 17.09. Summe 34/33/34 – stabil, noch kein Aufbau. 120 Sek Pause bleiben: Der Einbruch in Satz 2 und 3 ist ein Erholungs-, kein Kraftproblem." },
    { name:"Lateral Raise", muskel:"Mittlere Schulter", typ:"isolation",
      saetze:3, repzone:"12–15", aktuell:"3×8 @ 7,5–8 kg (links schmerzhaft)", zielgewicht:null, ziel:"Nicht forcieren – erst 3×12 schmerzfrei",
      progression:{ gesperrt:true, grund:"Links weiter gereizt. Erst 3×12 schmerzfrei, dann wieder Progression." },
      schritte:["Arme seitlich bis Schulterhöhe heben","Leicht gebeugte Ellenbogen, Daumen leicht nach unten"],
      tipp:"Links weiter gereizt trotz Manschette – nicht forcieren. Erst wenn 3×12 schmerzfrei laufen, wieder aufbauen." },
    { name:"Wadenheben (HSR-Block)", muskel:"Gastrocnemius · Soleus · Achillessehne", typ:"compound",
      saetze:3, repzone:"6–8", aktuell:"3×8 @ 105 kg (22.10.) – ab 08.11. 120 kg", zielgewicht:120, ziel:"Frequenzblock – Last wie am Legs-Tag",
      progression:{ gesperrt:true, grund:"Steuerung läuft über die Morgensteifigkeit im Werte-Tab, nicht über Wiederholungen.", studioSchritt:{ "All Inclusive Fitness Sendling":8 }, abStudio:{ "All Inclusive Fitness Sendling":"2026-11-19" } },
      schritte:["3 Sek runter, am tiefsten Punkt direkt umkehren","3 Sek hoch, volle Streckung","Kein Halten unten, kein Abfedern"],
      tipp:"Kurzer Zusatzblock am Ende der Einheit. Zweck ist Frequenz (3×/Woche) – Sehnenadaptation braucht wiederholte Reize. Seit 25.09. mit derselben Last wie am Legs-Tag (105 kg). Steigerung weiter nur am Legs-Tag entscheiden, dann hier nachziehen." }
  ],
  Pull: [
    { name:"Latzug", muskel:"Latissimus · Bizeps", typ:"compound",
      saetze:3, repzone:"8–12", aktuell:"Neu ab 95 kg – zuletzt 14/14/12 @ 90 kg (22.10., Summe 40)", zielgewicht:95, ziel:"Summe ≥34 Wdh → 100 kg",
      progression:{ schritt:5, ab:"2026-10-01" },
      schritte:["Griff breiter als Schultern (Obergriff)","Zughilfen verwenden – Griffkraft ist nicht der Zielmuskel","Stange zur oberen Brust – Ellenbogen nach unten/hinten","Brust nach vorne öffnen – nicht zurückschaukeln!","Latissimus am Ende 1 Sek zusammenziehen"],
      tipp:"KERNBLOCK PULL (Review 31.10.) – läuft immer, auch an kurzen Tagen: Latzug, Ruderzug, Rear Delt Fly. Nach dem 04.09. aus Vorsicht weggelassen, obwohl 3×12 @ 85 kg mit Zughilfen ohne 24-Stunden-Reaktion lief – die Handgelenke brauchen die Belastung. Die 36 Wdh vom 04.09. zählen bewusst nicht (Wiedereinstieg ab 01.10.): erst eine Einheit bei 85 kg bestätigen, dann 90. Zughilfen, Vier-Finger-Griff, Daumen nicht einschlagen. Steuerung über die 24-Stunden-Reaktion." },
    { name:"Ruderzug", muskel:"Mittlerer Rücken · Trapezius · Bizeps", typ:"compound",
      saetze:3, repzone:"10–12", aktuell:"Neu ab 52,5 kg – zuletzt 12/12/13 @ 50 kg (04.10., Summe 37)", zielgewicht:52.5, ziel:"Summe ≥34 Wdh → 55 kg",
      progression:{ schritt:2.5, ab:"2026-10-01" },
      schritte:["Aufrecht sitzen – nicht nach hinten lehnen!","Griff zur Brust-/Bauchmitte – Ellenbogen nah am Körper","Schulterblätter am Ende 1–2 Sek zusammendrücken","Kontrolliert zurück"],
      tipp:"KERNBLOCK PULL (Review 31.10.). Im Oktober nur zweimal gefahren – deshalb jetzt Kernblock. Schritt 2,5 kg. Seit 15.08. nicht mehr gefahren – deshalb Wiedereinstieg auf dem letzten gefahrenen Gewicht 45 kg statt der rechnerisch fälligen 50. Einträge vor dem 01.10. zählen nicht. Vier-Finger-Griff, Zughilfen erlaubt." },
    { name:"Straight Arm Pulldown", muskel:"Latissimus (kein Grip)", typ:"compound",
      saetze:3, repzone:"10–12", aktuell:"Zurück auf 32,5 kg – 9/7/6 @ 36,25 kg (13.10.) war zu viel", zielgewicht:32.5, ziel:"Summe ≥34 Wdh → 33,75 kg",
      progression:{ schritt:1.25 },
      schritte:["Kabelzug, Seil oder gerade Stange auf Augenhöhe","Arme gestreckt – Stange/Seil mit gestreckten Armen nach unten/hinten drücken","Latissimus am Ende zusammenziehen","Keine Ellenbogenbeugung – das ist der Trick"],
      tipp:"32,5 kg ist inzwischen ausgebaut: 9/8/8 am 04.09. → 12/12/11 am 25.09. Nächster Schritt 1,25 kg, nicht 2,5 – der Sprung auf 32,5 war im Juli zu groß. Kein Grip nötig – Open-Hand oder Seil." },
    { name:"Dual Pulley Roll", muskel:"Latissimus · Rumpfstabilität", typ:"compound",
      saetze:3, repzone:"10–12", aktuell:"Zurück auf 37,5 kg – 10/7/6 @ 40 kg (22.10.) war zu viel", zielgewicht:37.5, ziel:"Summe ≥34 Wdh → 40 kg",
      progression:{ schritt:2.5 },
      schritte:["Zwei Kabelzüge auf Schulterhöhe, je eine Umlenkrolle","Einen nach dem anderen nach unten ziehen – alternierend","Rumpf stabil halten, nicht schaukeln","Kontrollierte Bewegung, Lat aktiviert halten"],
      tipp:"35 kg von 30 Wdh (20.09.) auf 37 (25.09.) ausgebaut. Der Eintrag mit 70 kg am 17.09. war das Low-Row-Gerät und zählt nicht. Mit Latzug und Ruderzug zurück in der Einheit ist das jetzt Ergänzung, nicht mehr Ersatz." },
    { name:"Bizepscurl", muskel:"Bizeps (Isolation)", typ:"isolation",
      saetze:3, repzone:"10–12", aktuell:"11/10/10 @ 27 kg (02.12., Summe 31) – EGYM, kilogenau", zielgewicht:27, ziel:"Summe ≥33 Wdh → 28 kg (Schritt 1 kg)",
      progression:{ schritt:1, schwelle:33, studioSchwelle:{ "All Inclusive Fitness Sendling":43 }, studioRepzone:{ "All Inclusive Fitness Sendling":"10–15" } }, pause:{ secs:120, label:"120 Sek" },
      schritte:["Oberarme fixiert – nur Unterarme bewegen","Ganz unten strecken, oben 1 Sek halten","3–4 Sek absenken = mehr Muskelreiz","Kein Rückenschwung!","Pause 120 Sek – bewusst länger als sonst bei Isolation"],
      tipp:"Clever fit = EGYM, kilogenau: deshalb 1-kg-Schritte. Der 2-kg-Sprung (+7 %) war für eine kleine Isolationsübung zu groß – Satz 1 hielt, Satz 2/3 brachen ein. Bleibt die Summe auch so stehen, als nächsten Hebel den Negativ-Modus des EGYM testen (eine Variable nach der anderen). In Sendling Maschine mit 5-kg-Stufen: 35 → 40 kg wären +14 %, deshalb dort erst bis Summe ≥43 (etwa 3×15) ausbauen. Nur Maschine/Kabel, Daumen nicht im Griff." },
    { name:"Face Pulls", muskel:"Hintere Schulter · Rotatorenmanschette", typ:"isolation",
      saetze:3, repzone:"15", aktuell:"3×12 @ 25 kg (25.09.)", zielgewicht:25, ziel:"Summe ≥43 Wdh → 26,25 kg",
      progression:{ schritt:1.25 },
      schritte:["Kabelzug mit Seilaufsatz auf Augenhöhe","Seil zur Stirn – Ellenbogen nach außen/oben"],
      tipp:"Schützt das Schultergelenk langfristig. Am 25.09. selbst auf 25 kg gegangen (3×12) – Plan auf den gefahrenen Stand gezogen. Ziel ist jetzt 3×15 bei 25 kg." },
    { name:"Shrugs", muskel:"Oberer Trapezius", typ:"isolation", optional:true,
      saetze:3, repzone:"10–15", aktuell:"Neu ab 28.11. – optional, Startgewicht beim ersten Mal finden",
      ziel:"Saubere 3×15 → nächste Stufe",
      progression:{ schritt:2.5 },
      schritte:["Aufrecht stehen, Arme hängen lang – Ellenbogen nicht beugen","Schultern gerade nach oben Richtung Ohren ziehen, nicht kreisen","Oben 1–2 Sek halten, Trapez aktiv anspannen","3 Sek kontrolliert absenken bis in die Dehnung","Bei Kurz- oder Langhanteln das Gesamtgewicht eintragen (z. B. 2×20 = 40)"],
      tipp:"OPTIONAL am Pull-Tag (seit 28.11.) – zählt weder als fehlend noch als Stillstand. Hohe Griffbelastung: Zughilfen (Straps) nutzen, damit Daumen und Handgelenk (De Quervain) nicht die Last halten. Gerät oder Studio in die Notiz, wenn du wechselst." },
    { name:"Wadenheben (HSR-Block)", muskel:"Gastrocnemius · Soleus · Achillessehne", typ:"compound",
      saetze:3, repzone:"6–8", aktuell:"3×8 @ 105 kg (22.10.) – ab 08.11. 120 kg", zielgewicht:120, ziel:"Frequenzblock – Last wie am Legs-Tag",
      progression:{ gesperrt:true, grund:"Steuerung läuft über die Morgensteifigkeit im Werte-Tab, nicht über Wiederholungen.", studioSchritt:{ "All Inclusive Fitness Sendling":8 }, abStudio:{ "All Inclusive Fitness Sendling":"2026-11-19" } },
      schritte:["3 Sek runter, am tiefsten Punkt direkt umkehren","3 Sek hoch, volle Streckung","Kein Halten unten, kein Abfedern"],
      tipp:"Kurzer Zusatzblock am Ende der Einheit. Zweck ist Frequenz (3×/Woche) – Sehnenadaptation braucht wiederholte Reize. Seit 25.09. mit derselben Last wie am Legs-Tag (105 kg). Steigerung weiter nur am Legs-Tag entscheiden, dann hier nachziehen." }
  ],
  Legs: [
    { name:"Beinpresse", muskel:"Quadrizeps · Gesäß · Hamstrings", typ:"compound",
      saetze:4, repzone:"8–12", aktuell:"Neu ab 150 kg – zuletzt 4×12 @ 145 kg (21.10. und 29.10., Summe 48)", zielgewicht:150, ziel:"Summe ≥45 Wdh → 155 kg",
      progression:{ schritt:5, studioSchritt:{ "All Inclusive Fitness Sendling":8 } },
      schritte:["Füße schulterbreit, Zehen leicht nach außen (15–30°)","Knie immer in Richtung Zehen – nie einknicken!","Bis ca. 90° Kniewinkel – Rücken bleibt am Sitz","Explosiv drücken, kurz vor voller Streckung stoppen"],
      tipp:"KERNBLOCK – läuft auch an kurzen Tagen. 130 → 140 kg im September. Zweimal 44 Wdh – eine Wiederholung unter der Schwelle. Stufe 5 als tiefster Punkt. Knie links: Füße etwas höher auf die Platte." },
    { name:"Beinbeuger", muskel:"Hamstrings (Isolation)", typ:"isolation",
      saetze:3, repzone:"10–12", aktuell:"12/10/7 @ 66 kg (29.10., Summe 29)", zielgewicht:66, ziel:"Summe ≥32 Wdh → 68 kg",
      progression:{ schwelle:32, schritt:2 }, pause:{ secs:120, label:"120 Sek" },
      schritte:["Oberschenkel fest auf Polsterung – nicht abheben!","Ferse zur Gesäßfalte, oben 1–2 Sek halten","3–4 Sek langsam strecken – Absenkphase ist entscheidend","Pause 120 Sek – bewusst länger als sonst bei Isolation"],
      tipp:"KERNBLOCK – läuft auch an kurzen Tagen. 60 → 64 kg im September, der Stillstand aus dem Sommer ist gelöst. Bei 64 kg jetzt 28 Wdh – die Wiederholungen aufbauen, nicht das Gewicht. eGym kann 1-kg-Schritte; 2 kg als Kompromiss." },
    { name:"Wadenheben (HSR)", muskel:"Gastrocnemius · Soleus · Achillessehne", typ:"compound",
      saetze:4, repzone:"6–8", aktuell:"Neu ab 120 kg 3×8 – zuletzt 3×12 @ 110 kg (29.10.)", zielgewicht:120, ziel:"5-kg-Stufen Richtung echtes 8RM – Steuerung über Morgensteifigkeit",
      progression:{ gesperrt:true, grund:"Steuerung läuft über den 7-Tage-Schnitt der Morgensteifigkeit im Werte-Tab: fallend oder unter 2 = weiter steigern, steigend = zurück.", studioSchritt:{ "All Inclusive Fitness Sendling":8 }, abStudio:{ "All Inclusive Fitness Sendling":"2026-11-20" } },
      schritte:["Nur Vorderfuß auf der Platte – Ferse hängt frei","3 Sek kontrolliert runter bis zur vollen Dehnung","Am tiefsten Punkt NICHT halten – direkt umkehren, ohne Abfedern","3 Sek hoch bis zur vollen Streckung","Volle ROM (Midportion-Tendinopathie – keine Einschränkung nötig)"],
      tipp:"KERNBLOCK – läuft auch an kurzen Tagen. 90 → 105 kg am 25./27.09. ohne Reaktion: 7-Tage-Schnitt der Morgensteifigkeit 1,86 (24.–30.09.), erstmals unter 2, am 28.09. sogar 1. 90 kg im 3/3-Tempo waren zu leicht (Wadenheben lief früher mit ~135 kg). Weiter in 5-kg-Stufen Richtung echtes 8RM, solange der Schnitt nicht steigt. Sonographie-Frage entfällt." },
    { name:"Rückenstrecker", muskel:"Erector spinae (unterer Rücken)", typ:"isolation",
      saetze:3, repzone:"12–15", aktuell:"Neu ab 15 kg – zuletzt 3×15 @ 10 kg (17.08.)", zielgewicht:15, ziel:"Summe ≥43 Wdh → 20 kg",
      progression:{ schritt:5 },
      schritte:["Aufrecht in die Maschine, Rücken flach anlegen","Langsam nach vorne beugen – volle Dehnung spüren","Kontrolliert zurückstrecken bis zur aufrechten Position","Keine Überstreckung am Ende – Spannung halten"],
      tipp:"ZUSATZBLOCK. Wenn Zeit ist: erste Position der Einheit, Warm-up für die Wirbelsäule. Die Schrittweite von 5 kg ist hier relativ groß (10 → 15 kg = 50 %) – wenn die Maschine feinere Stufen kann, schritt auf 2.5 setzen." },
    { name:"Hip Thrust", muskel:"Gluteus maximus (großer Gesäßmuskel)", typ:"compound",
      saetze:3, repzone:"10–12", aktuell:"Neu ab 115 kg – zuletzt 14/14/13 @ 110 kg (29.10., Summe 41)", zielgewicht:115, ziel:"Summe ≥34 Wdh → 120 kg",
      progression:{ schritt:5 },
      schritte:["Rücken gegen Polsterung, Füße schulterbreit auf dem Boden","Hüfte nach oben drücken bis Körper eine Linie bildet","Oben 1–2 Sek halten – Gesäß maximal anspannen","Kontrolliert runter – Gesäß berührt nicht den Boden"],
      tipp:"ZUSATZBLOCK. Stärkste Progression im Log: 75 → 85 → 90 → 100 → 105 → 110 kg seit Juli. Bei 105 kg von 3×10 am 19.09. auf 12/11/11 am 27.09. – Schwelle exakt getroffen." },
    { name:"Beinstrecker", muskel:"Quadrizeps (Isolation)", typ:"isolation",
      saetze:3, repzone:"10–12", aktuell:"Neu ab 78 kg – zuletzt 13/12/11 @ 76 kg (29.10., Summe 36)", zielgewicht:78, ziel:"Summe ≥34 Wdh → 80 kg",
      progression:{ schritt:2 },
      schritte:["Langsam strecken, oben 1–2 Sek halten und Quad anspannen","3–4 Sek zurück – nie fallen lassen"],
      tipp:"ZUSATZBLOCK – der Quadrizeps wird an kurzen Tagen von der Beinpresse mitgetragen, deshalb ist das hier die verzichtbare Übung. Seit 03.09. bei 74 kg und 3×10 – drei Einheiten ohne Bewegung, aber auch nur dreimal gefahren. Priorität bleibt niedrig. Max 113 kg = viel Potenzial." },
    { name:"Hip Abduction", muskel:"Gluteus medius/minimus (seitliches Gesäß)", typ:"isolation",
      saetze:3, repzone:"15–20", aktuell:"3×15 @ 80 kg", zielgewicht:80, ziel:"Summe ≥58 Wdh → 82,5 kg",
      progression:{ schritt:2.5 },
      schritte:["Aufrecht sitzen, Core angespannt","Beine langsam nach außen – Endpunkt 1–2 Sek halten","Kontrolliert zurück – nicht einfedern","Direkt weiter zur Adduktion, ohne Pause"],
      tipp:"ZUSATZBLOCK. Als Superset mit Hip Adduktion ohne Pause dazwischen – Agonist und Antagonist behindern sich nicht, spart 4–5 Min bei gleichem Reiz. Seit 15.06. nicht mehr geloggt." },
    { name:"Hip Adduktion", muskel:"Adduktoren (Innenseite Oberschenkel)", typ:"isolation",
      saetze:3, repzone:"15–20", aktuell:"3×15–20 @ 80 kg", zielgewicht:80, ziel:"Summe ≥58 Wdh → 85 kg",
      progression:{ schritt:5 },
      schritte:["Aufrecht sitzen, Beine außen in die Polster","Beine kontrolliert nach innen zusammenführen","Am engsten Punkt 1–2 Sek halten","Langsam öffnen – nicht einfedern lassen"],
      tipp:"ZUSATZBLOCK. Zweiter Teil des Supersets mit Hip Abduction. Pause erst nach beiden Übungen. Wichtig für Kniestabilität." },
    { name:"Bauch gerade", muskel:"Rectus abdominis", typ:"core",
      saetze:3, repzone:"15–20", aktuell:"Neu ab 61 kg – zuletzt 17/21/15/14 @ 59 kg (21.10.)", zielgewicht:61, ziel:"Summe ≥58 Wdh → 63 kg",
      progression:{ schritt:2 },
      schritte:["Bauchmuskeln aktiv zusammenziehen – nicht mit dem Rücken drücken","Langsam, kontrolliert, oben 1 Sek halten"],
      tipp:"ZUSATZBLOCK. Seit 19.09. auf 57 kg. Satz 1 bei 16–20, danach Einbruch. Drei saubere Sätze zählen; ein vierter Satz ist Zugabe, keine Pflicht. Max ist 70 kg." },
    { name:"Bauch gerade (Kombimaschine)", muskel:"Rectus abdominis", typ:"core", optional:true,
      saetze:3, repzone:"15–20", aktuell:"Seit 18.12. in Sendling – 20/20/14 @ 50 kg (21.12., Summe 54)", ziel:"Summe ≥58 Wdh → + 5 kg",
      progression:{ schritt:5 },
      schritte:["Rücken und Becken fest anlegen, Polster vor der Brust","Brustkorb Richtung Becken einrollen – Bewegung aus dem Bauch, nicht aus Hüfte oder Armen","Vorne 1 Sek halten, Bauch aktiv anspannen","3 Sek kontrolliert zurück – Gewicht nicht ablegen"],
      tipp:"OPTIONAL am Leg Day (seit 31.12.), zusätzlich zum Klappsitz – zählt weder als fehlend noch als Stillstand. Gerät: gym80 5012 Bauch & Rücken Kombi, nur Sendling. Eigene Gewichte, nicht mit dem Klappsitz („Bauch gerade“) vergleichbar. Einstellung in die Notiz." },
    { name:"Oblique Crunch (Hammer Strength)", muskel:"Obliques · Rectus abdominis", typ:"core",
      saetze:3, repzone:"12–15", aktuell:"Neu ab 30 kg – zuletzt 15/15/23 @ 27,5 kg (29.10.)", zielgewicht:30, ziel:"Summe ≥43 Wdh → 32,5 kg",
      progression:{ schritt:2.5 },
      schritte:["Seitlich einstellen – Schulterpolster fest anlegen","Rumpf diagonal einrollen – Schulter Richtung gegenüberliegender Hüfte","Am tiefsten Punkt 1 Sek halten, Obliques aktiv anspannen","Langsam zurück – Spannung halten, nicht zurückfallen lassen","Seite wechseln – beide Seiten gleiche Wiederholungszahl"],
      tipp:"ZUSATZBLOCK. 15 → 22,5 kg im September, am 27.09. selbst mit „↑ Erhöhen\" markiert und 52 Wdh bei Schwelle 43. Plan auf 25 kg. Kraft kommt aus dem Rumpf, nicht aus den Armen – Handgelenk neutral (De Quervain)." },
    { name:"Rumpfrotation (gym80)", muskel:"Obliques (Rotation)", typ:"core", ersetzt:["Seitbeugen 45°-Rückenstrecker-Bank"],
      saetze:3, repzone:"12–15", aktuell:"Neu ab 19.11. – Sendling, Basislinie beim ersten Leg Day", ziel:"Summe ≥43 Wdh je Seite → + 5 kg",
      progression:{ schritt:5 },
      schritte:["Startposition seitlich vorgedreht (anfangs Stufe 2–3), nicht bei 0","Knie-/Oberschenkelpolster fest, Oberkörper aufrecht an den Polstern","Aus der Taille über die Mitte bis etwa zum gleichen Winkel auf der Gegenseite drehen – kein Schwung","Langsam zurück in die Dehnung, Spannung halten","Erst alle Sätze einer Seite, dann Startposition spiegeln – beide Seiten gleiche Wdh; Sätze einer Seite eintragen"],
      tipp:"ZUSATZBLOCK. Nur Sendling – im alten Studio bleibt der Oblique Crunch (Hammer Strength). Startstufe im Kommentar notieren (z. B. „Start 3 L/R“): höhere Stufe = längerer Weg, Gewichte dann nicht direkt vergleichbar. Griffe nur locker halten (De Quervain)." },
    { name:"Reverse Crunches", muskel:"Untere Bauchmuskeln", typ:"core", optional:true,
      saetze:3, repzone:"15–20", aktuell:"3×18 @ Bodyweight", zielgewicht:null, ziel:"3×20 gefestigt – ggf. leichte Zusatzlast",
      progression:{ gesperrt:true, grund:"Bodyweight – Progression läuft über Tempo und Wiederholungen, nicht über die Last." },
      schritte:["Captain's Chair: Unterarme auf die Polster, Rücken an die Rücklehne","Beine hängen lassen – Knie leicht gebeugt","Knie kontrolliert zur Brust ziehen – Hüfte rollt leicht nach oben","Langsam absenken – volle Streckung, Spannung halten"],
      tipp:"OPTIONAL am Leg Day (seit 20.11.) – selten gemacht, aus Zeitgründen; zählt weder als fehlend noch als Stillstand. Am Captain's Chair Unterarme belasten, nicht die Hände (De Quervain). Kein Schwung – Bewegung kommt aus dem Bauch." },
    { name:"Bauch seitlich", muskel:"Obliques", typ:"core",
      saetze:3, repzone:"20–24", aktuell:"Ersetzt durch Oblique Crunch (Hammer Strength)", zielgewicht:null, ziel:"Nur noch Fallback, wenn HS-Maschine belegt",
      progression:{ gesperrt:true, grund:"Nur noch Fallback. Progression läuft über die Hammer-Strength-Maschine." },
      schritte:["Abwechselnd links/rechts – 4 Sek pro Seite","Bewegung aus dem Rumpf, nicht aus den Schultern"],
      tipp:"Maschinenmaximum ist Stufe 12 – dort ist keine Progression mehr möglich. Deshalb nur noch Fallback." }
  ]
};

// PAUSE bleibt in index.html – hier nur die Plan-Daten.
// Übungen mit eigenem pause-Feld übersteuern PAUSE[typ] (siehe progress.js).

// LEGS-ROTATION (03.09.):
// Kernblock = Beinpresse, Beinbeuger, Wadenheben (HSR). Läuft immer,
// auch an kurzen Tagen vor der Arbeit – etwa 25–30 Min.
// Zusatzblock = alles Weitere, nur wenn die lange Einheit passt.
// Begründung: Der Quadrizeps wird von der Beinpresse mitgetragen, die
// Hamstrings hatten in der bisherigen Rotation nur ~1×/Woche Reiz.

// ─── Modul-Loader ─────────────────────────────────────
// Lädt die Zusatzmodule in fester Reihenfolge. Seit dem 10.11. hört jedes
// Modul auf das Ereignis "tl:view" (view.js), statt showView zu umschließen –
// die Reihenfolge zählt nur noch dort, wo ein Modul beim Laden auf ein
// anderes zugreift:
//   view.js zuerst (showView), dann diag.js (Fehlerprotokoll ab Start),
//   dialog.js vor allen, die tlAsk nutzen; daily.js vor sync.js;
//   studio.js → progress.js → uebung.js; tracker.js vor speise/scan;
//   vorrat-core.js → vorrat.js; label.js → speise.js → scan.js;
//   nav.js, swipe.js, back.js als Letzte (brauchen alle Ansichten).
// Was jedes Modul macht, steht in seinem eigenen Kopf.
//
// Sofort-Updates (08.11., überarbeitet 17.11. nach dem Finanz-Cockpit):
// GitHub Pages hält Dateien bis zu 10 min im Browser-Cache (max-age=600).
//  1. Jedes Modul wird mit cache:"no-cache" abgeglichen (unverändert = 304)
//     und genau dieser Text ausgeführt (script.text + sourceURL), nicht per
//     <script src>. Kopie im Cache Storage "tl-mods" – bewusst nicht im
//     localStorage, den sich die Herkunft mit dem Cockpit und den Daten teilt.
//  2. Rückfall nach 2,5 s (hängendes Netz) bzw. sofort (offline) mit den
//     Kopien. <script src> würde in Chrome auf den gesperrten Cache-Eintrag
//     des hängenden Abgleichs warten (Test 17.11.: 160 s statt 2,5 s).
//     Ohne Kopie (allererster Start) bleibt <script src> der Rückfall.
//  3. index.html und plan.js laufen zu diesem Zeitpunkt schon. Für beide wird
//     der zwischengespeicherte Text (force-cache, = was gerade läuft) mit dem
//     frisch abgeglichenen verglichen; weicht einer ab, wird einmal neu
//     geladen (sessionStorage gegen Schleifen). So sind neues Markup, neue
//     Plan-Daten und neue Einträge in MODS schon beim ersten Start nach dem
//     Push da – ohne Build-Kennung, die man von Hand hochzählen müsste.
// Kein Service Worker: Der HTTP-Cache ist die einzige Cache-Ebene.
(function () {
  var MODS = ["view.js", "druck.js", "diag.js", "dialog.js", "werte.js", "daily.js", "gewicht.js", "sync.js", "studio.js", "logkarten.js", "progress.js", "tempo.js", "heimkehr.js", "muskel.js", "kraft.js", "uebung.js", "saetze.js", "abschluss.js", "kaffee.js", "tracker.js", "push.js", "header.js", "oura.js", "frueh.js", "scrub.js", "ereignis.js", "abw.js", "vorrat-core.js", "vorrat.js", "label.js", "speise.js", "scan.js", "energie.js", "abgleich.js", "eingang.js", "abend.js", "inbody.js", "reise.js", "nav.js", "swipe.js", "back.js"];
  var STORE = "tl-mods", WAIT = 2500;
  var done = false, texts = {};
  function abs(u) { return new URL(u, location.href).href; }
  function delay(ms, v) { return new Promise(function (ok) { setTimeout(function () { ok(v); }, ms); }); }
  function store() { return window.caches ? caches.open(STORE) : Promise.reject(); }

  function run(i, copies) {
    if (i >= MODS.length) return;
    var src = MODS[i], t = texts[src] != null ? texts[src] : copies[src];
    var s = document.createElement("script");
    if (t != null) {
      s.text = t + "\n//# sourceURL=" + abs(src);
      document.head.appendChild(s);          // läuft sofort, Fehler landen in diag.js
      run(i + 1, copies);
    } else {
      s.src = src;
      s.onload = s.onerror = function () { run(i + 1, copies); };
      document.head.appendChild(s);
    }
  }
  function load() {
    MODS.forEach(function (src) { var s = document.createElement("script"); s.src = src; s.async = false; document.head.appendChild(s); });
  }
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  if (!window.fetch || !window.Promise) { load(); return; }

  /* Kopien vom letzten Abgleich (höchstens 0,5 s darauf warten) */
  var copiesP = Promise.race([
    store().then(function (c) {
      return Promise.all(MODS.map(function (src) {
        return c.match(abs(src)).then(function (r) { return r ? r.text() : null; });
      }));
    }).then(function (a) { var o = {}; MODS.forEach(function (src, i) { if (a[i] != null) o[src] = a[i]; }); return o; }),
    delay(500, {})
  ]).catch(function () { return {}; });

  function start() {
    if (done) return; done = true;
    copiesP.then(function (c) { run(0, c); });
  }
  setTimeout(start, WAIT);

  function get(u, mode) {
    return fetch(u, { cache: mode || "no-cache" }).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
  }
  /* liefert den neuen Text, wenn die laufende Fassung veraltet ist, sonst null */
  function stale(u) {
    return get(u, "force-cache").then(function (alt) {
      return get(u).then(function (neu) { return alt != null && neu != null && alt !== neu ? neu : null; });
    });
  }
  var self = location.pathname + location.search;
  Promise.all([stale(self), stale("plan.js")].concat(MODS.map(function (src) {
    return get(src).then(function (t) {
      if (t == null) return;
      if (!done) texts[src] = t;
      store().then(function (c) { return c.put(abs(src), new Response(t, { headers: { "Content-Type": "text/javascript" } })); }).catch(function () {});
    });
  }))).then(function (res) {
    if (done) return;
    if (res[0] != null || res[1] != null) {
      var sig = hash((res[0] || "") + "|" + (res[1] || ""));
      var flag = null; try { flag = sessionStorage.getItem("tl-reload"); } catch (e) {}
      if (flag !== sig) {
        try { sessionStorage.setItem("tl-reload", sig); } catch (e) {}
        done = true; location.reload(); return;
      }
    }
    start();
  }, start);
  /* andere Einstiege auffrischen (Start-URL "./" vs. "index.html", Manifest) */
  ["./", "index.html", "manifest.webmanifest"].forEach(function (u) {
    if (new URL(u, location.href).pathname !== location.pathname) fetch(u, { cache: "no-cache" }).catch(function () {});
  });
})();
