# Muster aus training-log

Bewährte Lösungen aus dieser App, die sich auf andere Apps übertragen lassen
(vor allem auf das Finanz-Cockpit, r1bozyme/finance-cockpit). Jeder Eintrag
nennt das Problem, die Lösung, die Stolperfallen und wo es im Code steht.
Details stehen im Kopfkommentar der jeweiligen Datei und in den
Commit-Nachrichten (`git show <commit>`).

**So nutzen:** Im anderen Projekt reicht ein Satz wie: „Lies MUSTER.md in
r1bozyme/training-log, Abschnitt *Sofort-Updates*, und übertrage das
sinngemäß.“ Schau dir aber zuerst an, wie die Ziel-App aufgebaut ist, und
kopiere den Code nicht blind.

**Pflege:** Wird hier ein Muster neu gebaut oder geändert, das sich übertragen
lässt, kommt es im selben Arbeitsgang hier rein bzw. wird hier aktualisiert.
Zuletzt aktualisiert: 25.12.2026 (Tests automatisch bei jedem Push).

---

## Laden & Aktualisieren

### Sofort-Updates beim Start
- **Problem:** GitHub Pages hält Dateien bis zu 10 Minuten im Browser-Cache
  (`max-age=600`). Nach einem Push läuft deshalb noch die alte Fassung.
- **Lösung (Stand 17.11., überarbeitet nach dem Finanz-Cockpit):**
  1. Ein Modul-Loader (Liste `MODS`) gleicht jedes Modul mit
     `fetch(src, { cache: "no-cache" })` ab. Ist nichts geändert, kommt eine
     kurze 304-Antwort. Ausgeführt wird **genau dieser Text**
     (`script.text` + `//# sourceURL=`) in fester Reihenfolge, nicht per
     `<script src>`. Eine Kopie landet im Cache Storage (`caches`, hier
     `tl-mods`).
  2. **Rückfall:** Hängt das Netz, startet die App nach 2,5 s mit den Kopien,
     offline sofort. Nur ohne Kopie (allererster Start) bleibt `<script src>`
     der Rückfall.
  3. **Neue index.html und neuer Loader:** Beide laufen schon, wenn der
     Abgleich fertig ist. Weicht die frische Fassung ab, wird einmal neu
     geladen. Ein Flag in sessionStorage verhindert Schleifen. Damit sind neues
     Markup, neue Plan-Daten und neue Einträge in `MODS` schon beim ersten
     Start nach dem Push da, ohne Nachlade-Umwege in einzelnen Modulen.
- **Stolperfallen:**
  - **Rückfall per `<script src>` hängt.** Läuft der `no-cache`-Abgleich
    noch, sperrt Chrome den Cache-Eintrag, und das Skript-Tag wartet darauf.
    Gemessen: 160 s statt 2,5 s. Abbrechen per AbortController hilft nicht,
    Chrome verwirft dabei den Eintrag. *(Erkannt im Cockpit.)*
  - **Abweichung erkennen:** Im Cockpit über eine Build-Kennung
    `<meta name="app-build">`, die bei jeder Änderung an index.html
    hochgezählt wird *(Idee aus dem Cockpit)*. In training-log automatisch:
    Der zwischengespeicherte Text (`cache: "force-cache"`, also das, was
    gerade läuft) wird mit dem frisch abgeglichenen verglichen, für
    index.html und plan.js. Damit kann man nichts vergessen. Die Reihenfolge
    zählt: erst force-cache lesen, dann no-cache.
  - **Kopien nicht in localStorage,** wenn die App sich die Herkunft
    r1bozyme.github.io mit einer anderen App teilt. Das 5-MB-Kontingent gilt
    für beide Apps zusammen, und volle Daten-Keys wären schlimmer als eine
    fehlende Kopie. Das Cockpit (kleine Module) nutzt localStorage,
    training-log (~550 KB Module) den Cache Storage.
  - Nachlade-Umwege in Modulen (`script[src=…]` prüfen und nachladen)
    vertragen sich nicht mit Ausführung per `script.text` und laden doppelt.
    Sie sind mit der Neulade-Logik überflüssig und in training-log entfernt
    (daily.js).
- **Code:** Ende von `plan.js` · Commits a81fc40, c057943, Überarbeitung
  17.11. · Cockpit: `app/index.html` (regel-cockpit 3a43038)

### Testen von Cache-Verhalten
- **Testserver** wie GitHub Pages: HTTP/1.1, `ETag`, `Cache-Control:
  max-age=600`. Pythons `BaseHTTPRequestHandler` braucht dafür
  `protocol_version = "HTTP/1.1"` und `Content-Length`, sonst gleicht Chrome
  per ETag nicht ab. *(Erkannt im Cockpit.)*
- **Persistentes Profil** (`launch_persistent_context`). Inkognito-Kontexte
  von Playwright cachen nicht *(erkannt im Cockpit)*. Außerdem kein
  `page.route()`, das schaltet den HTTP-Cache ab. Externe Adressen stattdessen
  per `--host-resolver-rules` ins Leere schicken.
- **Kaltstart** = Browser schließen und mit demselben Profil neu öffnen.
- **Hängendes Netz** im Server simulieren (Antwort verzögern), **offline** per
  `context.set_offline(True)`.
- **Neuladen zählen** über `page.on("domcontentloaded")`. `framenavigated`
  zählt auch `pushState`/`replaceState` mit (back.js).
- **Fälle:** geändertes Modul, hängendes Netz (20 s), offline, neue
  index.html, neues Modul in `MODS`, nur Plan-Daten geändert, unverändert
  (kein Neuladen), echte Daten aus backup.json ohne Fehler.

### Smoke-Test vor jedem Push
- **Problem:** Ein Fehler in einem Modul fällt sonst erst auf dem Handy auf,
  `node --check` findet nur Syntaxfehler.
- **Lösung:** `test/smoke.py` (Python + Playwright, ohne Abhängigkeiten im
  Repo): `node --check` aller Module, `MODS` gegen die Dateien im Repo,
  statische Suche nach fremden Storage-Keys, dann Headless-Start im
  Handy-Viewport. Jede Ansicht wird per `showView` geöffnet, danach
  müssen alle localStorage-Keys das eigene Präfix haben und das
  Fehlerprotokoll (`tl-err`) leer sein. Externe Anfragen werden blockiert,
  Fehler daraus zählen nicht. Exit-Code 0/1, steht als Pflichtschritt in
  CLAUDE.md.
- **Stolperfallen:**
  - Keys über `localStorage.key(i)` lesen, nicht `Object.keys(localStorage)`.
    Überschreibt ein Modul `localStorage.setItem` (sync.js), erscheinen
    sonst `setItem`/`removeItem` als Keys.
  - Statische Suche nur nach vollständigen fremden Keys (`fc-…`). Das
    reine Präfix `"fc-"` zum Messen der Belegung (diag.js) ist erlaubt.
  - `page.route()` ist hier in Ordnung (Cache egal). Für Cache-Tests gilt
    der Abschnitt oben.
  - Gegenprobe gemacht: eingebauter Laufzeitfehler und fremder Key werden
    erkannt.
- **Automatisch auf GitHub (25.12.):** `.github/workflows/test.yml` führt
  Smoke- und Nachtmodus-Test bei jedem Push aus, damit ein vergessener
  lokaler Lauf auffällt. Nur Leserecht, keine Secrets, Playwright-Version
  fest eingetragen. Dauert unter einer Minute. **Stolperfalle:** In einem
  privaten Repo zählt der Lauf auf die Actions-Freiminuten. Der Lauf
  meldet nur; blockieren kann erst eine Regel auf main (Pflicht-Check
  `test`).
- **Wo:** `test/smoke.py`, `.github/workflows/test.yml`, `CLAUDE.md`
  (Arbeitsablauf).

### Kein Service Worker
- Ein Service Worker ist eine zweite Cache-Ebene, die Sofort-Updates
  zuverlässig ausbremst. (Den Cache Storage für die Modul-Kopien gibt es auch
  ohne Service Worker.) Er diente hier nur den Chrome-Push-Meldungen und ist
  seit dem 16.11. entfernt. Eine alte Registrierung wird beim Start einmal
  still abgemeldet (`push.js`).
- **Commit:** dce2ad9

### Installierbare PWA
- Web-Manifest mit eigener `id` und `start_url`. Ändert sich eines davon,
  verwechselt Chrome die App sonst mit der alten Verknüpfung. Icons gibt es als
  PNG und als maskable.
- **Commits:** c854351, 3f2ac79

---

## Navigation & Scrollen

### Ansichtswechsel als Ereignis
- **Problem:** Module, die `showView` umschließen, bilden eine fragile
  Kette. Ein Fehler in einer Schicht bricht alle anderen mit ab.
- **Lösung:** Eine einzige `showView` (view.js) schaltet um und meldet den
  Wechsel als Ereignis `tl:view` (`detail.view`). Module hören nur zu. Ein
  Fehler in einem Zuhörer hält die anderen nicht auf.
- **Code:** `view.js` · Commits be6c39f, fe43ba5, 1bc42af

### Weggescrollter Kopf bleibt weg
- **Problem:** Nach einem Ansichtswechsel ging es immer ganz nach oben, und der
  App-Titel war wieder da.
- **Lösung:** Statt `scrollTo(0, 0)` wird `tlScrollTop()` aufgerufen. War der
  Kopf beim Wechsel zur Hälfte oder mehr weggescrollt, beginnt die neue Ansicht
  direkt unter dem Kopf bzw. den Chips.
- **Stolperfallen:** (1) Die Scrollposition muss gemerkt werden, *bevor*
  umgeschaltet wird, sonst kappt eine kürzere Ansicht sie vorher. (2) Ist die
  Ansicht zu kurz, bekommt der body eine `min-height` von Kopfhöhe +
  Fensterhöhe. (3) `history.scrollRestoration = "manual"`, sonst stellt der
  Browser bei Zurück die alte Position wieder her.
- **Code:** `view.js`, `back.js` · Commits 479b0d0, 9375a19, 51deb10

### Bereiche unten, Chips oben, schwebender Knopf
- Unten nur wenige Bereiche, darüber Chips für die Unteransichten. Die
  Hauptaktion liegt als schwebender Knopf darüber („＋ Eintrag“, „Tag ▴“ mit
  Menü) statt in einer Aktionsleiste. Ein Tipp auf einen Bereich öffnet die
  Ansicht, die dort zuletzt offen war.
- Seit 25.11.: Die untere Leiste schwebt als Pille (12 px Abstand zum Rand,
  runde Ecken, leichter Schatten über `--nav-sh`), je Bereich Linien-Icon
  plus kleines Label. Der aktive Bereich ist zart in seiner Farbe getönt
  (`--…-bg` als Fläche, `--…` als Schrift) statt schwarz gefüllt. Alle
  schwebenden Knöpfe und Hinweise müssen dann um die Leistenhöhe höher sitzen.
- Wisch nach links/rechts auf der Leiste wechselt den Bereich (ohne Rundlauf,
  Schwelle 36 px, waagerecht deutlich stärker als senkrecht); danach 400 ms
  keine Tipps, damit der Wisch nicht zusätzlich einen Knopf auslöst.
- **Code:** `nav.js` · Commits 8bf583b, 6b8762c · *Chips-Stil stammt aus dem
  Finanz-Cockpit, die schwebende Leiste aus der App Orva.*

### Wischen zwischen Unteransichten
- Die Seite folgt dem Finger. Sie rastet ab 22 % der Breite oder ab
  0,5 px/ms in der Nachbaransicht ein, sonst federt sie zurück. Die Richtung
  wird nach 10 px entschieden: waagerecht nur innerhalb der ersten 200 ms und
  bei |dx| > 1,2·|dy|. Eingabefelder, Leisten, Dialoge und seitlich scrollende
  Elemente sind ausgenommen.
- **Code:** `swipe.js` · Commit 65439a7 · *Ursprünglich aus dem Finanz-Cockpit
  (regel-cockpit, 7c4af5f).*

### Android-Zurück
- Jede Ansicht bekommt einen eigenen Verlaufseintrag, die unterste Ebene
  verlässt die App. Wird eine Ansicht erneut besucht, springt der Verlauf
  dorthin zurück, sodass kein Endlos-Stapel entsteht. Überlagerungen (Scanner,
  Menüs) melden sich mit `tlBackLayer(beiZurueck)` an. Zurück schließt dann nur
  diese Ebene.
- **Stolperfalle:** Chrome überspringt Verlaufseinträge, die ohne
  Nutzeraktion angelegt wurden. Den ersten Eintrag deshalb erst bei der ersten
  Berührung anlegen.
- **Code:** `back.js` · Commits 601ca56, 0b97442, a7fe0d2

### Sprung zu einer Karte
- Ist eine Karte höher als der Bildschirm, wird das Eingabefeld angefahren
  statt der Kartenmitte. Sprungziele lassen sich von außen über `?go=…` öffnen,
  zum Beispiel aus ntfy-Erinnerungen.
- **Code:** `daily.js` (tlScrollTo), `push.js` (go) · Commit 5d0bb06

---

## Daten & Sicherheit

### Backup in ein privates GitHub-Repo
- Die localStorage-Keys werden nach jeder Änderung als `backup.json` (und
  `export.csv`) über die Contents-API in ein privates Repo geschrieben. Der
  Token liegt nur im localStorage des Geräts.
- **Stolperfallen:**
  - **Sperre gegen leeres Gerät:** Hat das Gerät weniger als die Hälfte der
    Datensätze des Backups, wird nicht gesichert (Commit 1d91e04).
  - PUT bei 409/422 einmal mit frischer `sha` wiederholen (38a0605). Das
    reicht, solange die App die **einzige** Schreiberin der Datei ist (hier
    backup.json, export.csv und push/subscription.json, ihr Inhalt ist der
    volle Gerätestand). Schreiben auch andere in dieselbe Datei (im Cockpit
    state.json, z. B. beim Monatsreview), dann den frischen Inhalt holen und
    nur die eigene Änderung darauf setzen, statt blind zu überschreiben.
    *(Variante aus dem Cockpit, 67e1217.)*
  - Änderungen während eines laufenden Syncs dürfen nicht verloren gehen, und
    beim Verlassen der App wird der Rest gesichert (37fa017).
  - **Nachholen bei schwachem Netz (27.12.):** Jede Anfrage braucht ein
    Zeitlimit (AbortController, 60 s, gilt auch für den Inhalt), sonst
    blockiert eine hängende Anfrage alle weiteren Backups. Nach einem
    Fehlschlag neu versuchen (30 s, 2 min, 5 min) und beim Zurückkehren in
    die App sichern, nicht nur beim Verlassen. Sperre und 401/403/404 nicht
    wiederholen. Die letzte Fehlerserie mit Uhrzeit aufheben, auch nach
    Erfolg, sonst ist die Ursache später nicht mehr zu klären.
  - `backup.json` **roh** lesen (`Accept: application/vnd.github.raw+json`).
    Die JSON-Antwort der Contents-API ist ab 1 MB leer (72d5e89).
  - **404 ist kein Beweis für „Datei fehlt“ (31.12.):** Kommt keine `sha`,
    in der Dateiliste des Ordners nachsehen und den Inhalt über
    `git/blobs/<sha>` lesen. Nur wenn auch die Liste die Datei nicht kennt
    und das Gerät noch nie gesichert hat, ist es ein erstes Backup. Sonst
    schaltet ein falsches 404 die Sperre gegen leere Geräte ab.
    Test: `test/sync_test.py`.
  - Bei GitHub-Abrufen immer `cache: "no-store"` setzen.
  - CSV: Dezimalkomma und Freitext richtig maskieren, sonst zerfallen die
    Spalten.
- **Code:** `sync.js`

### Smart-Home per Webhook mit Minimalrecht
- **Problem:** Die App soll ein Gerät zu Hause schalten (hier: Siebträger
  vorheizen), ohne einen Home-Assistant-Zugangstoken zu kennen, der das
  ganze Haus steuern könnte.
- **Lösung:** Home Assistant bekommt eine Automation mit Auslöser
  *Webhook*. Die App kennt nur die Webhook-ID und schickt
  `POST …/api/webhook/<id>?aktion=an` ohne Inhalt mit `mode: "no-cors"`;
  die Automation liest `trigger.query.aktion`. Alles Weitere
  (Schalten, Auto-Aus, Rückmeldung als Push aufs Handy) entscheidet Home
  Assistant. Die App zeigt nur „Gesendet“ bzw. bei Netzfehler
  „Heimserver nicht erreichbar“.
- **Warum so:** Die Webhook-ID kann nur genau diese eine Automation
  auslösen (Minimalrecht). Ein `no-cors`-POST ohne eigene Kopfzeilen ist eine „einfache“
  Anfrage ohne Preflight, der Server braucht also keine CORS-Kopfzeilen.
  Erreichbar ist er nur im Tailnet (Tailscale), nicht öffentlich.
- **Stolperfallen:**
  - Die Antwort ist undurchsichtig (`opaque`): Status und Inhalt sind nicht
    lesbar. Erfolg heißt nur „Netz ging“. Die echte Bestätigung muss vom
    Server kommen (Push).
  - Kein JSON-Text: Bei `no-cors` ist `Content-Type: application/json`
    nicht erlaubt, und Home Assistant füllt `trigger.json` nur bei einem
    JSON-Content-Type. Die Aktion gehört deshalb in die Adresse
    (`trigger.query`).
  - Die Webhook-ID ist ein Geheimnis: nur auf dem Gerät (eigener Key,
    hier `tl-ha-kaffee`), nie im Code, nie im Backup (nicht in
    `DATA_KEYS`).
  - Ohne Zeitlimit hängt `fetch` bei abgeschaltetem Tailscale lange:
    AbortController mit ca. 8 s.
  - Chrome fragt beim ersten Aufruf evtl. nach Zugriff auf „Geräte im
    lokalen Netzwerk“ (Local Network Access): erlauben.
  - Doppel-Tipp abfangen (Knopf 2 s sperren).
- **Code:** `kaffee.js`, Knopf auch in `abschluss.js`

### Takt-Anstoß vom eigenen Server (14.12., ohne GitHub-Cron seit 21.12.)
- **Problem:** Geplante GitHub-Actions-Läufe (`schedule`) kommen
  stundenlang zu spät oder gar nicht; Erinnerungen ohne Verlässlichkeit
  sind wertlos. Ein externer Cron-Dienst (vorher cron-job.org) braucht
  einen Token bei einem Dritten.
- **Lösung:** Der Heimserver (heraklit) stößt den Workflow per
  `workflow_dispatch` an (`slot=auto`, im gewohnten Rhythmus). Er ist der
  einzige Takt; der `schedule` im Workflow lief bis 21.12. als Reserve mit
  und ist entfernt. Der Workflow ist idempotent: Er merkt sich, was heute
  schon erledigt ist (`sent.json`), ein doppelter oder verspäteter Lauf
  tut also nichts.
- **Warum so:** Der eigene Server ist pünktlich und unter eigener
  Kontrolle. Kein Token bei einem Fremddienst.
- **Stolperfallen:**
  - Ohne Reserve-Cron läuft bei einem Ausfall des Servers **kein** Takt.
    Den Ausfall muss deshalb ein externer Dienst melden (hier
    Healthchecks.io, ca. 30 min nach dem ersten ausgebliebenen Anstoß),
    nicht der Server selbst.
  - Token für den Anstoß: fine-grained, nur dieses eine Repo, nur
    *Actions: write*. Ablaufdatum in den Kalender.
  - `concurrency` mit `cancel-in-progress: false`, damit sich Anstoß und
    Handstarts nicht gegenseitig abbrechen oder doppelt schreiben.
  - Jeder Lauf kostet Actions-Minuten (privates Repo: 2.000/Monat). Lieber
    ein gebündelter Lauf als mehrere Workflows.
  - Umstellung in Etappen: alten Auslöser erst pausieren, nach einer
    Woche Bilanz löschen.
  - Geheimnisse (ntfy-Thema, privater VAPID-Schlüssel) nur als Secret,
    nie in einer Datei im Repo – die Git-Historie vergisst nicht. Nach
    einem Leck neues Geheimnis anlegen, nicht nur die Datei bereinigen.
- **Code:** `training-log-data/.github/workflows/reminders.yml` (Kopf),
  `push/remind.js` (Fenster + `sent.json`); Server-Seite im Heimserver-Projekt

### Takt auf eigenem Runner mit Rückfall (21.12.)
- **Problem:** Ein häufiger Takt frisst die Actions-Freiminuten eines
  privaten Repos. Läufe auf einem Self-hosted Runner kosten keine, aber
  fest darauf eingestellt steht der Takt, sobald der Runner ausfällt.
- **Lösung:** Der Anstoßer wählt je Lauf den Runner über eine
  Workflow-Eingabe:
  `runs-on: ${{ inputs.runner || vars.TAKT_RUNNER || 'ubuntu-latest' }}`.
  Ist der Runner-Container gesund, schickt er `runner=heraklit`, sonst
  `runner=ubuntu-latest` und eine Meldung aufs Handy. Ohne Eingabe
  (Handstart, `push`) läuft der Job bei GitHub; die Repo-Variable ist
  vorgesehen, aber nicht angelegt.
- **Warum so:** Kein zweiter Zeitplan, keine Doppel-Schreiber, Umschalten
  ohne Commit.
- **Stolperfallen:**
  - Reihenfolge: erst die Eingabe im Workflow deklarieren, dann den
    Anstoßer umstellen. Eine nicht deklarierte Eingabe lehnt GitHub mit
    HTTP 422 ab.
  - Der Rückfall deckt nur den Runner ab. Fällt der ganze Server aus,
    fehlt auch der Anstoß (siehe Takt-Anstoß oben).
  - Fällt der Runner erst nach der Prüfung aus, wartet der Job in der
    Schlange. `timeout-minutes` zählt dort noch nicht, und über die
    `concurrency`-Gruppe warten auch die nächsten Läufe – der Rückfall
    bliebe bis zu 24 h dahinter hängen. Deshalb bricht der Anstoßer nach
    3 min in `queued` alle noch nicht gestarteten Läufe ab, laufende nie
    (Oura-Einmal-Token), und schickt danach 30 min lang den Rückfall.
  - Grün heißt mit `continue-on-error` nichts: Den ersten Lauf auf dem
    neuen Runner von Hand starten und das Log lesen (hier fehlten sonst
    leicht `jq` und `fc-list`). sudo gibt es dort nicht, die Zeitzone
    bleibt UTC wie bei GitHub.
  - Werkzeuge ins Runner-Image einbauen. Ein `apt`-Schritt mit `sudo`
    taugt nur als Rückfall für GitHub.
  - Self-hosted Runner nur an private Repos hängen: Bei öffentlichen
    könnten fremde Pull Requests Code auf dem Server ausführen.
- **Code:** `training-log-data/.github/workflows/reminders.yml`
  (`inputs.runner`, `runs-on`); Runner und Anstoßer im Heimserver-Projekt

### Nur-lesender Wächter prüft, ob ein Task geschrieben hat (14.12.)
- **Problem:** Ein Hintergrund-Task (hier der Takt, der `anzeige.json`
  schreibt) kann still ausfallen – Actions gesperrt, Minuten aufgebraucht,
  Fehler im Skript. Man merkt es erst, wenn das Display alte Werte zeigt.
- **Lösung:** Ein zweites System (heraklit) prüft regelmäßig (alle
  10 min) nur das **Ergebnis**: Ab 01:30 muss `anzeige.json` das Feld
  `datum` = heute tragen. Sonst meldet es sich. Es liest nur, schreibt nie
  ins Repo; zusätzlich spiegelt es das Repo nachts (Zweitkopie).
- **Warum so:** Geprüft wird das, worauf es ankommt (frische Daten),
  nicht ob ein Lauf grün war – das fängt alle Ursachen ab. Der Wächter
  ist unabhängig vom überwachten System und kann nichts kaputt machen.
- **Stolperfallen:**
  - Ein Datum im Inhalt prüfen, nicht den Commit-Zeitpunkt: Die Datei
    wird nur bei inhaltlicher Änderung committet.
  - Frist mit Puffer nach dem Tageswechsel (Ortszeit!) wählen, sonst
    Fehlalarm kurz nach Mitternacht.
  - Alarm nur einmal je Ausfall, nicht alle 10 min.
  - Leserecht reicht: Token nur *Contents: read*.
- **Code:** Prüfung im Heimserver-Projekt; Vertrag in
  `training-log-data/DATEN.md` (Externe Leser)

### Abgleich beim Start
- Etwa 6 s nach dem Start (höchstens alle 6 h) werden die letzten 7 Tage mit
  dem Backup verglichen. Ist ein Tag lokal leer, im Backup aber gefüllt, bietet
  die App an, genau diesen Tag zurückzuholen. Das passiert nie, solange
  ungesicherte Änderungen vorliegen.
- **Anlass:** Lokale Daten waren ohne Zutun der App verschwunden (04.10.).
- **Code:** `abgleich.js` · Commit 475d3ee

### Eingang aus dem Chat
- Claude schreibt Einträge (z. B. geschätzte Posten) als `eingang.json` ins
  Daten-Repo. Die App holt die Datei beim Start und beim Zurückkehren
  (höchstens 1×/min), zeigt eine Rückfrage mit Summe je Tag und übernimmt erst
  nach Bestätigung. Jeder Eintrag trägt eine ID, die am übernommenen Datensatz
  gespeichert wird – so gibt es keine Doppelten, auch wenn das Leeren der Datei
  fehlschlägt. Geleert werden nur die übernommenen IDs (Datei vorher frisch
  lesen). Kein eigener Storage-Key.
- **Anlass:** Restaurant-Schätzungen aus dem Chat mussten abgetippt werden
  (18.11.).
- **Code:** `eingang.js`

### Claude mit Websuche direkt aus der App
- Der direkte API-Aufruf (Schlüssel nur auf dem Gerät) kann neben dem eigenen
  Antwort-Werkzeug ein Server-Werkzeug mitschicken (`web_search_20250305`,
  `max_uses` begrenzen). Bricht die Antwort mit `stop_reason: "pause_turn"` ab,
  die Assistenten-Antwort unverändert anhängen und erneut senden (höchstens
  3×). Eigenes, längeres Zeitlimit (120 s statt 45 s). Ein 400 mit Hinweis
  auf die Websuche heißt: in der Konsole unter Capabilities abgeschaltet.
- Standort: `navigator.geolocation`, daraus per OpenStreetMap-Nominatim
  (`/reverse`, ohne Schlüssel) eine Adresse – Koordinaten allein sucht die
  Websuche schlecht. Freitext („Hotel …“) hat Vorrang.
- Mehrere Fotos (z. B. Speisekarten-Seiten) erst sammeln – Vorschaubilder mit
  ×, „＋ Seite“, höchstens 4 – und dann in EINER Anfrage schicken
  (`o.images`), damit Claude über alles hinweg abwägt; Zeitlimit je Bild länger.
- Seit 25.11. (Vorbild Orva): Unter jeder KI-Schätzung „Stimmt etwas nicht?“
  mit Freitextfeld. „Korrigieren“ schickt bisherige Werte, Annahmen und die
  Korrektur als reine Textanfrage (ohne Foto, dasselbe Werkzeug) und zeigt die
  neue Schätzung; Korrekturen lassen sich verketten. Billiger und genauer als
  neu fotografieren, und Zahlen muss man nicht selbst tippen.
- **Anlass:** Restaurant-Empfehlung im Reise-Modus passend zum Restbudget
  (24.11.).
- **Code:** `label.js` (`vision` mit `o.extra`, `o.limitMs`), `speise.js`
  (`tlSpeise.naehe`)

### Diagnose & dauerhafter Speicher
- `navigator.storage.persist()` beim Start. Das gilt für die ganze Herkunft
  r1bozyme.github.io, also auch für das Finanz-Cockpit. Ein Fehlerprotokoll
  (`error`, `unhandledrejection`, nicht geladene Dateien) läuft als Ringpuffer
  mit 25 Einträgen nur auf dem Gerät. Eine Diagnose-Karte zeigt Speicherstatus
  und Belegung je App und hat einen Knopf „Kopieren“ für den Chat.
- **Code:** `diag.js` (lädt als erstes Modul) · Commit 6193d9b

### Rückgängig statt Rückfrage
- Löschen per × zeigt 6 s lang „Rückgängig“, statt vorher nachzufragen.
- **Commit:** 6193d9b

### Töne auf der Audio-Uhr vormerken
- **Problem:** Chrome drosselt `setInterval` im Hintergrund bzw. bei
  ausgeschaltetem Bildschirm – Signaltöne aus JavaScript kommen zu spät.
- **Lösung:** Alle Töne beim Start (Nutzergeste) als Oszillatoren auf
  `ctx.currentTime + n` vormerken; die Anzeige rechnet gegen einen
  Startzeitstempel. Wake Lock, solange etwas läuft. Nach
  `visibilitychange` den Rest ab der verstrichenen Zeit neu vormerken.
  Gilt für Einzelton (Pausentimer) wie für ganze Sequenzen
  (Tempo-Coach: Einzählen, Phasen-Töne, Klicks, Abschluss).
- **Code:** `progress.js` (Pausentimer), `tempo.js` (Tempo-Coach)

### Text weiterschicken über das Teilen-Menü
- **Problem:** Ein Ergebnis aus der App (z. B. Ankunftszeit) soll schnell
  per Messenger raus, ohne Abtippen.
- **Lösung:** `navigator.share({ text })` öffnet in der installierten PWA
  das Android-Teilen-Menü (WhatsApp, Signal …). Ablehnen/Abbrechen wirft –
  mit `.catch(function(){})` schlucken. Rückfall ohne `share`:
  `navigator.clipboard.writeText` plus kurzer Hinweis.
- **Code:** `heimkehr.js` (`teilen`)

### Dauern aus Speicher-Zeitstempeln lernen
- Wenn die id eines Eintrags `Date.now()` beim Speichern ist, liefert der
  Abstand zweier Speichervorgänge am selben Tag die Dauer des späteren
  Schritts – ohne Stoppuhr. Lücken über einer Grenze (hier 30 min) sind
  Unterbrechungen und fallen raus; Median statt Mittelwert. Nur ids
  verwenden, die auf den Eintragstag fallen (Importe haben künstliche ids).
- **Code:** `heimkehr.js` (`dauern`, `zeitOk`)

### Datum in Ortszeit
- „Heute“ wird aus der Ortszeit gebildet, nicht über `toISOString()` (UTC).
  Sonst wechselt der Tag in Deutschland erst um 1 bzw. 2 Uhr.
- **Commit:** 72d5e89

---

## Oberfläche

### Konsistenz-Check nach GUIdance/WCAG 2.2 (02.12.)
- Automatisch über alle Ansichten, hell und dunkel, mit echten Daten
  (Playwright): Textkontrast je Element gegen den tatsächlichen Hintergrund
  (Alpha aufgelöst), Feldränder 3:1, Tippflächen, Radien, Schriftgrößen.
- Ergebnis hier: Nebentext-Grau ≥ 4,5:1 (#6E6E6E), Symbol-Grau ≥ 3:1,
  eigene Variable `--field-bd` für Eingabefelder (Kartenränder bleiben dezent).
- Tippflächen ohne Optikänderung: `::before` mit
  `width/height: max(100%, 44px)`, zentriert per `translate(-50%,-50%)`,
  Element `position: relative`. Bei Nachbarn gewinnt der spätere – reicht.
- Stufen: Schrift 11 (nur Legenden) · 12 · 13 · 14 · 16 · 22 · 26 · 36,
  große Kennzahlen 40+; Radien 4 · 8 · 12 · 16 · rund (Karten 12, innen 8).

### Drück-Rückmeldung für alle Knöpfe (07.12.)
- **Problem:** `-webkit-tap-highlight-color: transparent` schaltet das
  Android-Highlight ab, aber nur wenige Knöpfe hatten eine `:active`-Regel.
  Beim Tippen passierte sichtbar nichts. Reines `:active` hilft auch nicht
  zuverlässig: Bei einem schnellen Tipp ist es kürzer als ein Frame sichtbar.
- **Lösung:** ein Zuhörer am `document` (pointerdown/-up/-cancel, capture,
  passive) setzt `.tl-pressed` auf das nächste antippbare Element
  (`button, a[href], [onclick], [role=button], …`): Opacity .7 plus leichte
  Verkleinerung, Mindest-Sichtdauer 120 ms. Nur transform/opacity, keine Farbe.
- **Stolperfallen:** Größe beachten (kleine Knöpfe scale .96, breite .985,
  ganze Karten nur Opacity). Elemente mit eigenem `transform` (schwebende
  Knöpfe mit translate) nur Opacity, sonst springen sie. Scrollen bricht ab
  (pointercancel bzw. > 10 px Bewegung). Ausnahme per `data-nodruck`.
- **Code:** `druck.js`.

### Eigene Dialoge statt confirm/prompt/alert
- Bottom-Sheet mit Promises: `tlAsk.confirm`, `.alert`, `.form`, `.typed`
  (Bestätigen erst nach Eintippen eines Worts). Android-Zurück schließt den
  Dialog.
- **Stolperfalle:** Höhe des Sheets über der Tastatur über `visualViewport`
  begrenzen, sonst ragt es oben aus dem Bild (f424c51).
- 02.12.: `tlAsk.css()` lädt den Sheet-Stil auch für eigene Sheets mit
  freiem Inhalt (z. B. Vorschlagskarten in `abend.js`) – CSS wird sonst erst
  beim ersten tlAsk-Aufruf eingefügt, ein eigenes Sheet bliebe unsichtbar.
- **Code:** `dialog.js` · Commit 43245e8

### Bis an den Bildschirmrand
- `viewport-fit=cover`, Kopfzeile mit Safe-Area-Abstand, milchiger Schleier
  hinter der Statusleiste.
- **Commit:** eafdb1e

### Graphen per Gedrückthalten abtasten
- Nach etwa 0,2 s Halten zeigen Graphen Datum und Wert, seitliches Wischen
  fährt den Verlauf ab. Neue Graphen brauchen nur das Attribut `data-scrub`
  am SVG, die Gesten hängen per Delegation am Dokument.
- Gekoppelt (27.11.): Tragen die Punkte den Kalendertag `d`, zeigen beim
  Abtasten alle anderen sichtbaren Graphen derselben Ansicht denselben Tag
  (Linie, Punkte, Wert ohne Nebenzeile). Ein Finger statt Panel für Panel.
- **Code:** `scrub.js` · Commit 53ff4d8

### Ereignis-Marker in allen Graphen
- Manuell markierte Tage (z. B. „Letzte Nacht: Alkohol“) erscheinen in jedem
  Verlauf als gestrichelte Linie mit Symbol, Reisetage als blasses Band.
- Kein Graph muss dafür etwas tun außer dem Tag `d` in seinen
  `data-scrub`-Punkten: Aus den Punkten wird die Zeitachse linear bestimmt,
  ein MutationObserver ergänzt neu gezeichnete SVGs einmal (`data-ev`).
  Eigene Darstellung möglich mit `data-noev`.
- **Code:** `ereignis.js`

### Geglättete Verläufe und Kennzahl je Kontext
- Verlaufslinien als monotone kubische Kurve (Fritsch–Carlson): weich,
  aber ohne Überschwingen über echte Werte; ab 8 Punkten zusätzlich EMA.
  Rohpunkte bleiben als kleine Punkte sichtbar.
- Eine Kennzahl über viele Reihen als Kettenindex (Start 100): je Stichtag
  das Mittel der log-Veränderungen der Reihen mit Vorwert, Sprung je Reihe
  gedeckelt. Neue Reihen verzerren nicht, Lücken kosten nichts.
- Kontext (hier: Studio) als Chips oben, Farbe je Kontext aus einer
  zentralen Funktion – überall dieselbe Zuordnung.
- Kennzeichen in den Stammdaten statt Sonderfälle im Code: `optional`
  (nie als fehlend/Stillstand werten), `ersetzt` (nur Hinweiszeile),
  Basislinie je Kontext (`abStudio`).
- **Code:** `kraft.js`

### Nachtmodus: Auto, Hell, Dunkel
- **Herkunft:** zuerst im Finanz-Cockpit gebaut (regel-cockpit 0ccf931,
  21.11.2026), Vorbild demter.com/kontraindikatoren. In training-log seit
  21.11.2026 (Branch nachtmodus).
- **Lösung:**
  - Alle Farben als CSS-Variablen in `:root` (hell), die Dunkel-Palette genau
    einmal unter `:root[data-theme="dark"]`.
  - Kleines Skript im `<head>` direkt nach `<style>` setzt `data-theme`
    **vor dem ersten Zeichnen** (kein heller Blitz). Wahl in localStorage
    (`auto` = kein Eintrag, sonst `light`/`dark`).
  - **Auto** folgt `matchMedia("(prefers-color-scheme: dark)")` und hört auf
    dessen `change`-Ereignis. Android schaltet das System im
    Energiesparmodus auf dunkel, die App zieht live mit.
  - Ein rundes Icon im Kopf wechselt Auto → Hell → Dunkel (halber Kreis,
    Sonne, Mond) mit `aria-label`. Manuelle Wahl schlägt das System.
  - `<meta name="theme-color">` per Skript mitziehen (Attribut `media`
    entfernen, `content` setzen), sonst bleibt die Statusleiste hell.
- **Stolperfallen:**
  - Fest eingetragene Farben (`#fff`, `rgba(…)`, Fallbacks wie
    `var(--bg, #F4F4F2)`) bleiben im Dunkelmodus hell. Vorher alle auf
    Variablen umstellen, **als eigenen Schritt ohne optische Änderung**
    (helle Werte = alte Werte). In training-log waren es rund 310.
    Prüfen: Ganzseiten-Screenshots aller Ansichten mit Testdaten vorher/
    nachher pixelgleich, dazu jede CSS-Regel auf ein Probe-Element legen
    und die aufgelösten Farben vergleichen (erfasst auch Zustände, die
    gerade nicht sichtbar sind).
  - **Alpha-Suffix an Hexwerten** (`farbe + "1F"`) geht mit `var()` nicht
    und fällt still auf transparent. Eigene Tint-Variable je Farbe
    (`--st-1-tint`). Nur der Screenshot-Vergleich hat das gefunden.
  - `var()` in SVG-Attributen (`fill="var(--x)"`, `stop-color`) funktioniert
    in Chrome, Diagramme brauchen keinen Umbau.
  - Bewusst fest bleiben dürfen: Overlays, die immer dunkel sind (Scanner),
    App-Icon (Canvas), Schatten und Abdunkler auf Schwarzbasis.
  - **Kein `</style>` in CSS-Kommentaren:** Der Parser beendet den
    Style-Block dort, der Rest der Seite zerfällt.
  - Neutrale Knöpfe (dunkel mit weißer Schrift) einfach umkehren:
    `--neutral` wird hell, `--on-neutral` dunkel.
  - Knopf neben dem Titel kostet Breite. Lange Kopf-Chips dürfen dann
    schrumpfen (`flex-shrink: 1` + Auslassungspunkte), sonst wird die
    Seite breiter als der Bildschirm.
  - Storage-Key mit Präfix der App (`tl-theme`, im Cockpit `fc-theme`): Beide
    Apps teilen sich die Herkunft.
  - Tests über HTTP, nicht `file://`: Dort gingen localStorage-Schreibvorgänge
    bei schnellem Neuladen gelegentlich verloren.
- **Code:** training-log `index.html` (`:root[data-theme="dark"]`, Skript
  direkt nach `</style>`, `#theme-btn`), Test `test/theme_test.py` (auch
  statisch: keine neuen festen Farben) · regel-cockpit `app/index.html`
  (Abschnitt „Nachtmodus“), Test `tests/theme_test.py`

### Kennzahlen als Zeilen statt Karten (29.11.)

Viele gleich gebaute Graph-Karten untereinander werden lang und ohne
Gewichtung. Stattdessen eine Liste: je Kennzahl eine Zeile mit dem
aktuellen Wert groß, darunter Status (schlechter/normal/besser, aus
derselben Regel wie die Übersicht darüber) und Ø, rechts ein Mini-Verlauf
(SVG, 14 Tage, letzter Punkt betont). Antippen klappt den großen Graphen
auf; Zustand je Zeile im UI-Key (nicht im Backup), Start: alles zu. Die
Legende steht einmal oben in der Liste. Eine Übersicht darüber (hier der
Abweichungsstreifen) springt per Antippen auf den Namen zur Zeile
(öffnen + `scrollIntoView`). Aktualisieren als kleine Zeile „Stand … ↻“
mit 44-px-Ziel statt großem Knopf. Commits auf Branch `tracker-zeilen`,
`oura.js`, `abw.js`, `frueh.js`.

02.12.: Als gemeinsames Werkzeug für mehrere Module (Werte-Tab): `row()`
und `spark()` in `werte.js`, Gruppen als Liste (`.wt-list`, Trennlinien
per `:not(:empty) ~ :not(:empty)`, damit leere Plätze keine Linie
erzeugen). Eine fällige Eingabe (Morgenwerte) hält die Karte offen –
die Zeile gilt nur, solange nichts zu tun ist. Werte mit wenigen Punkten
(Messungen im Monatsabstand) zeigen im Mini-Verlauf die letzten Werte
der Reihe statt 14 Kalendertage. Branch `werte-zeilen`.

### Formular umbauen, Datenmodell behalten (29.11.)

Eine neue Eingabe-Oberfläche (hier Satzzeilen mit Vorwert, Haken und
Pause) kann als eigenes Modul über das alte Formular gelegt werden: die
alten Felder bleiben versteckt im DOM und sind weiter die einzige
Quelle für Speichern, Bearbeiten und Vorbelegen. Die neue Oberfläche
schreibt in sie hinein (bei Feldern, auf die andere Module hören, mit
`input`-Ereignis) und gleicht Werte, die andere Module setzen, alle
0,7 s zurück, solange man nicht tippt. Seltene Abweichungen, die das
Modell nicht kennt (anderes Gewicht in einem Satz), landen als Vermerk
in der Notiz statt in neuen Feldern. Speichern klebt unten über der
Navigation und zeigt den Fortschritt per `data-n` + `::after`.
`saetze.js`.

### Kontext-Chip im Kopf
- Oben rechts zeigt ein Chip je Ansicht passende Infos (fällige Erhöhungen,
  Countdown, kcal). Jeder Chip reagiert auf Tap, damit die Bedienung
  einheitlich bleibt.
- **Code:** `header.js` · Commits dcd8818, 88df047

---

## Lehrgeld – bewusst nicht mehr so

- **Chrome-Web-Push:** Chrome hat das Abo auf dem Handy immer wieder verworfen.
  Erinnerungen laufen stattdessen über **ntfy** (geheimer Kanal, Klick-URL mit
  `?go=…`), ein Dienst im Daten-Repo verschickt sie. Commit 475d3ee, `push.js`.
- **Service Worker:** siehe oben. Er wird nur für Push gebraucht und bremst
  Updates aus.
- **Module um showView wickeln:** ersetzt durch das Ereignis `tl:view`.
- **Google Health:** wieder ausgebaut (dce2ad9). Gesundheitsdaten kommen jetzt
  von Oura.
