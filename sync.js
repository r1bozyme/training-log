/* ─────────────────────────────────────────────────────────────
   sync.js — Backup der App-Daten in ein privates GitHub-Repo
             + korrekte CSV-Erzeugung.

   Zweck: Die localStorage-Keys (tl-e, tl-w, tl-w0, tl-d sowie
   seit 05.09. tl-f, tl-fp, tl-fg) liegen sonst ausschliesslich
   auf diesem Geraet. Dieses Modul schreibt sie nach jeder
   Aenderung in ein privates Repo:

     backup.json  vollstaendiger Dump  -> Wiederherstellungspfad
     export.csv   dieselbe Datei wie der Download-Button

   Der Token liegt NUR im localStorage dieses Geraets (Key tl-sync)
   und darf niemals in den Code oder ins oeffentliche Repo.

   CSV: Dieses Modul ersetzt window.exportCSV vollstaendig.
   Die Fassungen in index.html und daily.js hatten zwei Fehler:
   Dezimalkommas in einer kommagetrennten Datei ("72,7" = zwei
   Felder) und keine Maskierung des Notizfeldes, das Kommas
   enthalten kann. Beides zerlegt die Spalten.
   Weil GitHub keine Teil-Updates erlaubt und index.html 58 KB
   gross ist, liegt die Korrektur hier statt dort. Beim naechsten
   index.html-Commit nach oben ziehen und die alten Fassungen
   entfernen (Notiz fuer den Review 01.09.).

   05.09.: Ernaehrungsdaten aus tracker.js aufgenommen. Zwei
   CSV-Bloecke – Tagessummen fuer den Monatsreview, Einzelposten
   fuer die Nachvollziehbarkeit. Der Posten-Block kann gross
   werden; das ist gewollt, er ist die Rohdatenebene.

   27.12.: Backup wird nachgeholt. Am 26.12. kam waehrend des ganzen
   Trainings (11 Uebungen) kein Backup an, erst beim Oeffnen am naechsten
   Morgen – das Widget zeigte so lange den alten Stand. Seitdem: Zeitlimit
   je Anfrage, neue Versuche nach 30 s / 2 min / 5 min, Sichern beim
   Zurueckkehren in die App. Die letzte Fehlerserie bleibt unter
   tl-sync.lastFail stehen (Zeile „Backup-Fehler“ in diag.js).

   31.12.: Kennung (sha) auf zweitem Weg. Seit 30.12. scheiterte jedes
   Backup mit HTTP 422 „sha wasn't supplied“: Die Abfrage von backup.json
   lieferte dem Geraet keine sha, obwohl die Datei da war. Jetzt kommt sie
   ersatzweise aus der Dateiliste, der Inhalt ueber die Blob-API. Ein 404
   gilt erst als „kein Backup“, wenn auch die Liste die Datei nicht kennt –
   vorher schaltete es die Sperre gegen leere Geraete still ab.
   ───────────────────────────────────────────────────────────── */
(function () {
"use strict";

var CFG_KEY   = "tl-sync";
var DATA_KEYS = ["tl-e", "tl-w", "tl-w0", "tl-d", "tl-f", "tl-fp", "tl-fg", "tl-st", "tl-v", "tl-rs", "tl-ib"];   // tl-v: Vorrat (31.10.), tl-rs: Reise-Modus (03.11.), tl-ib: InBody-Messungen (12.11.)
var DEBOUNCE  = 8000;          // ms nach letzter Aenderung
var STALE_D   = 7;             // Tage bis Warnung
var API       = "https://api.github.com";
var LIMIT     = 60000;         // ms je Anfrage; bei schwachem Netz brauchte ein Backup auch schon ueber 60 s (mehrere Anfragen)
var RETRY     = [30000, 120000, 300000];   // neue Versuche nach einem Fehlschlag

var timer = null, running = false, seq = 0, tries = 0;   // seq: Aenderungszaehler, tries: Fehlschlaege in Folge

/* ─── Konfiguration ─────────────────────────────────────── */
function cfg() {
  try { return JSON.parse(localStorage.getItem(CFG_KEY)) || {}; }
  catch (e) { return {}; }
}
function saveCfg(c) { localStorage.setItem(CFG_KEY, JSON.stringify(c)); }
function configured() { var c = cfg(); return !!(c.token && c.owner && c.repo); }

/* ─── Hilfen ────────────────────────────────────────────── */
function b64(str) {
  var bytes = new TextEncoder().encode(str), s = "";
  for (var i = 0; i < bytes.length; i += 0x8000)
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
function daysSince(iso) {
  if (!iso) return Infinity;
  return (Date.now() - new Date(iso).getTime()) / 86400000;
}
function fmtStamp(iso) {
  if (!iso) return "nie";
  var d = new Date(iso), p = function (n) { return String(n).padStart(2, "0"); };
  return p(d.getDate()) + "." + p(d.getMonth() + 1) + "." + d.getFullYear() +
         ", " + p(d.getHours()) + ":" + p(d.getMinutes());
}
function flash(msg) {
  if (typeof window.showFlash === "function") window.showFlash(msg);
}

/* ─── CSV-Primitive ─────────────────────────────────────── */
// Punkt als Dezimaltrennzeichen. fmtNum() der App liefert bewusst
// ein Komma – fuer die Anzeige richtig, fuer CSV falsch.
function csvNum(n, dec) {
  return (typeof n === "number" && isFinite(n)) ? n.toFixed(dec) : "";
}
// RFC 4180: Feld quoten, wenn es Komma, Anfuehrungszeichen
// oder Zeilenumbruch enthaelt.
function csvCell(v) {
  var s = (v === null || typeof v === "undefined") ? "" : String(v);
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function csvRow(arr) { return arr.map(csvCell).join(","); }

/* ─── CSV-Aufbau ────────────────────────────────────────── */
function buildCSV() {
  if (typeof window.loadEntries !== "function" || typeof window.fmtDate !== "function")
    throw new Error("App-Funktionen nicht verfuegbar");

  var out = [csvRow(["Datum", "Einheit", "Übung", "Gewicht",
                     "S1", "S2", "S3", "S4", "Notiz", "↑ Erhöhen?", "Studio"])];
  window.loadEntries().forEach(function (e) {
    out.push(csvRow([
      window.fmtDate(e.date), e.einheit, e.uebung, e.gewicht,
      e.s1, e.s2, e.s3, e.s4 || "", e.notiz || "",
      e.erhoehen ? "Ja" : "Nein", e.studio || ""
    ]));
  });
  var csv = out.join("\n");

  if (typeof window.loadStart === "function") {
    var st = window.loadStart();
    if (st) {
      csv += "\n\n# STARTPUNKT (Referenz, nicht Teil der Messreihe)\n" +
             csvRow(["Datum", "Gewicht (kg)"]) + "\n" +
             csvRow([window.fmtDate(st.date), csvNum(st.kg, 1)]);
    }
  }

  if (typeof window.loadWeights === "function" && typeof window.computeTrend === "function") {
    var wArr = window.loadWeights().slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (wArr.length) {
      var wp = window.computeTrend(wArr);
      csv += "\n\n# GEWICHT\n" + csvRow(["Datum", "Gewicht (kg)", "Trend (kg)"]);
      wp.forEach(function (p) {
        csv += "\n" + csvRow([window.fmtDate(p.date), csvNum(p.kg, 1), csvNum(p.trend, 2)]);
      });
    }
  }

  if (typeof window.loadDaily === "function") {
    var lbl = { under: "darunter", hit: "Ziel", over: "darüber" };
    var rows = window.loadDaily().filter(function (d) {
      return d.kcal || d.est || d.trip || d.aus || d.sup || typeof d.rate === "number" || typeof d.stiff === "number" ||
             typeof d.hgL === "number" || typeof d.hgR === "number" || typeof d.steps === "number" ||
             typeof d.sleepMin === "number" || typeof d.rhr === "number" || typeof d.hrv === "number" ||
             typeof d.ready === "number" || typeof d.sscore === "number";
    }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (rows.length) {
      csv += "\n\n# TÄGLICH\n" +
             csvRow(["Datum", "Kalorienziel", "Steifigkeit (0-10)", "Steifigkeit (Min)", "Geschätzt", "Reise", "Einnahme", "Daumen L (0-10)", "Daumen R (0-10)", "Schritte", "Schlaf (Min)", "Ruhepuls", "HRV (ms)", "Readiness", "Schlaf-Score", "Ausnahme"]);
      rows.forEach(function (d) {
        csv += "\n" + csvRow([
          window.fmtDate(d.date),
          d.kcal ? lbl[d.kcal] : "",
          typeof d.rate  === "number" ? d.rate  : "",
          typeof d.stiff === "number" ? d.stiff : "",
          d.est ? "ja" : "",
          d.trip ? "ja" : "",
          d.sup ? (d.sup === "manual" ? "ja" : "ja " + new Date(d.sup).toTimeString().slice(0, 5)) : "",
          typeof d.hgL === "number" ? d.hgL : "",
          typeof d.hgR === "number" ? d.hgR : "",
          typeof d.steps === "number" ? d.steps : "",
          typeof d.sleepMin === "number" ? d.sleepMin : "",
          typeof d.rhr === "number" ? d.rhr : "",
          typeof d.hrv === "number" ? d.hrv : "",
          typeof d.ready === "number" ? d.ready : "",
          typeof d.sscore === "number" ? d.sscore : "",
          d.aus ? ((window.tlAusLabel || {})[d.aus] || d.aus) : ""
        ]);
      });
    }
  }

  /* ─── Ernaehrung (tracker.js) ───────────────────────────
     Zwei Bloecke. Der Summenblock ist das, was im Monatsreview
     gelesen wird; der Postenblock erlaubt es, eine auffaellige
     Tagessumme im Nachhinein aufzuschluesseln. Absolutwert
     eines Postens = wert * menge / ref (siehe tracker.js). */
  if (typeof window.loadFood === "function") {
    var food = window.loadFood();
    var days = Object.keys(food).sort();
    if (days.length) {
      var goal = (typeof window.loadFoodGoal === "function") ? window.loadFoodGoal() : null;

      csv += "\n\n# ERNÄHRUNG – TAGESSUMMEN\n" +
             csvRow(["Datum", "kcal", "KH (g)", "Fett (g)", "Protein (g)",
                     "Ziel kcal", "Δ kcal", "Posten"]);
      days.forEach(function (d) {
        var items = food[d] || [];
        var s = { kcal:0, kh:0, f:0, p:0 };
        items.forEach(function (it) {
          var r = Number(it.ref) || 1, m = Number(it.menge) || 0;
          s.kcal += (Number(it.kcal) || 0) * m / r;
          s.kh   += (Number(it.kh)   || 0) * m / r;
          s.f    += (Number(it.f)    || 0) * m / r;
          s.p    += (Number(it.p)    || 0) * m / r;
        });
        /* 16.11.: Ziel, das an dem Tag galt (Ziel-Historie in tracker.js) */
        var gd = (typeof window.loadFoodGoalAt === "function") ? window.loadFoodGoalAt(d) : goal;
        csv += "\n" + csvRow([
          window.fmtDate(d),
          csvNum(s.kcal, 0), csvNum(s.kh, 1), csvNum(s.f, 1), csvNum(s.p, 1),
          gd ? csvNum(gd.kcal, 0) : "",
          gd ? csvNum(s.kcal - gd.kcal, 0) : "",
          items.length
        ]);
      });

      csv += "\n\n# ERNÄHRUNG – POSTEN\n" +
             csvRow(["Datum", "Produkt", "Menge", "Einheit",
                     "kcal", "KH (g)", "Fett (g)", "Protein (g)"]);
      days.forEach(function (d) {
        (food[d] || []).forEach(function (it) {
          var r = Number(it.ref) || 1, m = Number(it.menge) || 0;
          csv += "\n" + csvRow([
            window.fmtDate(d), it.n, csvNum(m, 1),
            (r === 100 ? (it.unit === "ml" ? "ml" : "g") : it.unit),
            csvNum((Number(it.kcal) || 0) * m / r, 0),
            csvNum((Number(it.kh)   || 0) * m / r, 1),
            csvNum((Number(it.f)    || 0) * m / r, 1),
            csvNum((Number(it.p)    || 0) * m / r, 1)
          ]);
        });
      });
    }
  }

  return csv;
}

/* Download-Button auf dieselbe Quelle umstellen, damit manueller
   Export und Upload nicht auseinanderlaufen koennen. */
function installExport() {
  window.exportCSV = function () {
    var url = URL.createObjectURL(new Blob(["\uFEFF" + buildCSV()],
              { type: "text/csv;charset=utf-8" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = "training-log-" + window.todayStr() + ".csv";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  };
}

/* ─── GitHub Contents API ───────────────────────────────── */
function gh(path, opts) { return ghRepo("contents/" + path, opts); }
/* ohne "contents/": fuer Dateiliste und Blob-API */
function ghRepo(sub, opts) {
  var c = cfg();
  opts = opts || {};
  opts.headers = Object.assign({
    "Authorization": "Bearer " + c.token,
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28"
  }, opts.headers || {});
  /* Zeitlimit: Eine haengende Anfrage hielt running auf true und damit alle
     weiteren Backups auf. Der Timer laeuft absichtlich weiter, wenn die
     Kopfzeilen da sind – so gilt das Limit auch fuer den Inhalt. Nach dem
     Ende der Anfrage ist abort() wirkungslos. */
  if (!opts.signal) {
    var ac = new AbortController();
    opts.signal = ac.signal;
    setTimeout(function () { ac.abort(new Error("Zeitlimit (" + LIMIT / 1000 + " s) – Netz zu langsam")); }, LIMIT);
  }
  return fetch(API + "/repos/" + c.owner + "/" + c.repo + "/" + sub, opts);
}

/* Derselbe Zweig wie beim Schreiben; der Zeitstempel umgeht Zwischenspeicher */
function frisch() { return "?ref=" + encodeURIComponent(cfg().branch || "main") + "&t=" + Date.now(); }

var umweg = "";   // warum der zweite Weg noetig war (Statuszeile im Log)
function getSha(path) {
  return gh(path + frisch(), { cache: "no-store" }).then(function (r) {
    if (r.status === 404) return listSha(path, "Antwort 404");
    if (!r.ok) throw new Error("GET " + path + ": HTTP " + r.status);
    return r.json().catch(function () { return null; }).then(function (j) {
      return j && typeof j.sha === "string" ? j.sha : listSha(path, "Antwort ohne sha");
    });
  });
}
/* null = die Datei gibt es wirklich nicht */
function listSha(path, grund) {
  var i = path.lastIndexOf("/"), dir = i < 0 ? "" : "/" + path.slice(0, i);
  return ghRepo("contents" + dir + frisch(), { cache: "no-store" }).then(function (r) {
    if (r.status === 404) return null;   // Ordner bzw. Repo-Inhalt fehlt
    if (!r.ok) throw new Error("Dateiliste: HTTP " + r.status);
    return r.json().then(function (l) {
      if (!Array.isArray(l)) throw new Error("Dateiliste unlesbar");
      var f = l.filter(function (x) { return x.path === path; })[0];
      if (!f) return null;
      umweg = path + ": " + grund;
      return f.sha;
    });
  });
}

function putFile(path, content, msg, retried) {
  return getSha(path).then(function (sha) {
    var body = { message: msg, content: b64(content), branch: cfg().branch || "main" };
    if (sha) body.sha = sha;
    return gh(path, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  }).then(function (r) {
    if (r.ok) return true;
    /* 409/422 = sha fehlt oder veraltet (Cache, paralleler Schreibzugriff): einmal frisch versuchen */
    if ((r.status === 409 || r.status === 422) && !retried)
      return new Promise(function (ok) { setTimeout(ok, 800); })
        .then(function () { return putFile(path, content, msg, true); });
    return r.text().then(function (t) {
      var hint = r.status === 401 ? " – Token ungueltig oder abgelaufen"
               : r.status === 403 ? " – Token hat keine Contents-Schreibrechte"
               : r.status === 404 ? " – Repo nicht gefunden oder Token nicht dafuer freigegeben"
               : r.status === 422 && t.indexOf("sha") !== -1 ? " – GitHub hat keine Kennung (sha) der Datei geliefert"
               : "";
      throw new Error("PUT " + path + ": HTTP " + r.status + hint + " " + t.slice(0, 120));
    });
  });
}

/* ─── Nutzdaten ─────────────────────────────────────────── */
function buildJSON() {
  var keys = {};
  DATA_KEYS.forEach(function (k) { keys[k] = localStorage.getItem(k); });
  return JSON.stringify({ v: 1, ts: new Date().toISOString(), keys: keys }, null, 1);
}

/* ─── Schutz gegen Ueberschreiben ───────────────────────────
   01.10.: Nach "Website-Daten loeschen" hat ein leeres Geraet beim
   Eintragen des Tokens sofort gesichert und das volle Backup durch
   einen leeren Stand ersetzt. Deshalb vor jedem Upload: Hat das
   Geraet deutlich weniger Daten als das Backup, wird nicht gesichert.
   Manuell ("Jetzt sichern") laesst es sich nach Rueckfrage erzwingen. */
var GUARD_KEYS = ["tl-e", "tl-w", "tl-d", "tl-f"];
/* 16.11.: backup.json roh lesen. In der JSON-Antwort der Contents-API fehlt
   der Inhalt ab 1 MB – dann schaltete sich die Sperre still ab und
   "Wiederherstellen" schlug fehl. Roh geht bis 100 MB.
   31.12.: Kommt 404 oder etwas ohne keys, Inhalt ueber die Blob-API holen.
   null = kein Backup, auch laut Dateiliste. */
var ROH = { "Accept": "application/vnd.github.raw+json" };
function readBackup() {
  return gh("backup.json" + frisch(), { cache: "no-store", headers: ROH }).then(function (r) {
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("GET backup.json: HTTP " + r.status);
    return r.json();
  }).then(function (dump) {
    if (dump && dump.keys) return dump;
    return getSha("backup.json").then(function (sha) {
      if (!sha) return null;
      return ghRepo("git/blobs/" + sha, { cache: "no-store", headers: ROH }).then(function (r) {
        if (!r.ok) throw new Error("Backup nicht lesbar (Antwort " + r.status + ")");
        return r.json();
      }).then(function (d) {
        if (!d || !d.keys) throw new Error("Backup nicht lesbar (Inhalt unerwartet)");
        umweg = umweg || "backup.json: Inhalt";
        return d;
      });
    });
  });
}
var GUARD_NAME = { "tl-e": "Training", "tl-w": "Gewicht", "tl-d": "Tageswerte", "tl-f": "Ernährung" };
var GUARD_MIN = 10;   // Bereiche mit weniger Datensätzen im Backup werden nicht einzeln geprüft
function countKey(get, k) {
  try {
    var v = JSON.parse(get(k) || "null");
    if (Array.isArray(v)) return v.length;
    if (v && typeof v === "object") return Object.keys(v).length;
  } catch (e) { /* unlesbar = 0 */ }
  return 0;
}
function countKeys(get) {
  var n = 0;
  GUARD_KEYS.forEach(function (k) { n += countKey(get, k); });
  return n;
}
function guardShrink(manual) {
  return readBackup().then(function (dump) {
    if (!dump) {
      if (!cfg().lastOk) return;              // noch kein Backup
      /* Es gab schon Sicherungen: eher ein Lesefehler als ein leeres Repo */
      var weg = "Backup nicht gefunden, obwohl schon gesichert wurde. Nichts hochgeladen.";
      if (!manual) throw new Error(weg);
      return window.tlAsk.confirm({
        title: "Backup nicht gefunden",
        text: "GitHub findet kein Backup, obwohl dieses Gerät schon gesichert hat.\n\nNeu anlegen?",
        ok: "Neu anlegen"
      }).then(function (yes) { if (!yes) throw new Error(weg); });
    }
    var getR = function (k) { return dump.keys[k]; }, getL = function (k) { return localStorage.getItem(k); };
    var remote = countKeys(getR), local = countKeys(getL);
    /* 16.11.: zusaetzlich je Bereich pruefen. Die Summe wird von den
       Trainingseintraegen getragen – ein leerer Ernaehrungs- oder
       Gewichtsbereich fiel darin nicht auf. */
    var teil = "";
    GUARD_KEYS.forEach(function (k) {
      var r = countKey(getR, k), l = countKey(getL, k);
      if (!teil && r >= GUARD_MIN && l < r * 0.5) { teil = GUARD_NAME[k] + " "; remote = r; local = l; }
    });
    if (!teil && (remote === 0 || local >= remote * 0.5)) return;
    var msg = "Gesperrt: Geraet hat " + local + " " + teil + "Datensaetze, Backup " + remote +
              ". Erst \u2193 Wiederherstellen.";
    if (!manual) throw new Error(msg);
    return window.tlAsk.typed({
      title: "Backup überschreiben?",
      text: "Das Backup enthält " + remote + " " + teil + "Datensätze, dieses Gerät nur " + local + ".\n" +
            "Sichern würde das Backup durch diesen Stand ersetzen.\n\n" +
            "Normalerweise ist jetzt \u2193 Wiederherstellen richtig.",
      word: "UEBERSCHREIBEN", ok: "Überschreiben"
    }).then(function (yes) { if (!yes) throw new Error(msg); });
  });
}

/* ─── Fehlerserie und neue Versuche (27.12.) ────────────── */
/* c.lastFail = { t: erster, l: letzter Fehlschlag, n: Anzahl, m: Meldung, ok: nachgeholt am } */
function noteFail(c, msg) {
  var f = c.lastFail, now = Date.now();
  if (!f || f.ok) f = { t: now, n: 0 };
  f.l = now; f.n++; f.m = String(msg).slice(0, 160);
  c.lastFail = f;
}
function later(ms) {
  clearTimeout(timer);
  timer = setTimeout(function () { sync(false); }, ms);
}
function retry(msg) {
  /* Sperre und Token-Fehler loest kein neuer Versuch */
  if (/^Gesperrt|HTTP (401|403|404)/.test(msg)) return;
  if (tries < RETRY.length) later(RETRY[tries++]);
}

/* ─── Sync ──────────────────────────────────────────────── */
function sync(manual) {
  if (running || !configured()) return Promise.resolve(false);
  if (!navigator.onLine) {
    if (manual) flash("Offline – wird nachgeholt");
    var o = cfg();
    if (o.dirty) { noteFail(o, "Offline"); saveCfg(o); retry("Offline"); }
    return Promise.resolve(false);
  }
  running = true; umweg = "";
  render();

  var stamp = new Date().toISOString();
  var seqAtStart = seq;
  // backup.json zuerst – der Wiederherstellungspfad ist das
  // Wichtigere und darf nicht an einem CSV-Fehler scheitern.
  return guardShrink(manual)
    .then(function () { return putFile("backup.json", buildJSON(), "backup " + stamp); })
    .then(function () {
      var csv;
      try { csv = buildCSV(); }
      catch (e) { console.warn("CSV uebersprungen:", e.message); return; }
      return putFile("export.csv", csv, "export " + stamp);
    })
    .then(function () {
      /* Nur "sauber" melden, wenn waehrend des Sicherns nichts Neues kam.
         Sonst bliebe eine Aenderung ohne dirty-Flag liegen und der
         Flush beim Verlassen der App wuerde sie uebergehen. */
      var c = cfg(); c.lastOk = stamp; c.dirty = (seq !== seqAtStart); delete c.lastErr;
      if (umweg) c.umweg = umweg; else delete c.umweg;
      if (c.lastFail && !c.lastFail.ok) c.lastFail.ok = Date.now();
      saveCfg(c);
      tries = 0;
      if (manual) flash("Gesichert");
      return true;
    })
    .catch(function (e) {
      var c = cfg(); c.dirty = true; c.lastErr = e.message; noteFail(c, e.message); saveCfg(c);
      retry(e.message);
      if (manual) flash("Fehler – siehe Status");
      console.error("Sync:", e);
      return false;
    })
    .then(function (ok) {
      running = false; render();
      /* Aenderung waehrend des Sicherns: ihr eigener Timer lief evtl. ins Leere */
      if (ok && cfg().dirty) later(1500);
      return ok;
    });
}

/* 31.10.: tl-d (Tag abschließen, Steifigkeit, Supplements, Wiegen-Haken) ist
   genau das, was die Erinnerungen im Backup prüfen. Ursache der Abend-
   Erinnerung am 09.10. trotz abgeschlossenem Tag: Tag geschlossen, App
   innerhalb der 8 s verlassen – der Sync beim Verlassen kam im Hintergrund
   nicht mehr durch (letztes Backup 15:45, Erinnerung 21:30, nächstes Backup
   erst beim Wiederöffnen 21:35). Deshalb tl-d nach 1,2 s sichern. */
var FAST_KEYS = ["tl-d"];
function schedule(k) {
  seq++; tries = 0;
  var c = cfg(); c.dirty = true; saveCfg(c);
  clearTimeout(timer);
  timer = setTimeout(function () { sync(false); }, FAST_KEYS.indexOf(k) !== -1 ? 1200 : DEBOUNCE);
  render();
}

/* Aenderungen an den Datenkeys abfangen – erfasst auch daily.js
   und tracker.js, die beide direkt auf localStorage schreiben. */
function hookStorage() {
  var setI = localStorage.setItem.bind(localStorage);
  var remI = localStorage.removeItem.bind(localStorage);
  localStorage.setItem = function (k, v) {
    setI(k, v);
    if (DATA_KEYS.indexOf(k) !== -1) schedule(k);
  };
  localStorage.removeItem = function (k) {
    remI(k);
    if (DATA_KEYS.indexOf(k) !== -1) schedule(k);
  };
}

/* ─── Wiederherstellung ─────────────────────────────────── */
function restore() {
  if (!configured()) return;
  var ABBRUCH = {};
  window.tlAsk.confirm({
    title: "Backup laden?", text: "Alle Daten auf diesem Gerät werden dabei überschrieben.",
    ok: "Weiter", danger: true
  }).then(function (yes) {
    if (!yes) throw ABBRUCH;
    return readBackup();
  }).then(function (dump) {
    if (!dump || !dump.keys) throw new Error("Backup unlesbar");
    return window.tlAsk.confirm({
      title: "Einspielen?", text: "Backup vom " + fmtStamp(dump.ts) + " einspielen?",
      ok: "Einspielen", danger: true
    }).then(function (yes) { if (!yes) throw ABBRUCH; return dump; });
  }).then(function (dump) {
    DATA_KEYS.forEach(function (k) {
      // Keys, die im Dump gar nicht vorkommen (aelteres Backup),
      // bleiben unangetastet statt geloescht zu werden.
      if (!(k in dump.keys)) return;
      if (dump.keys[k] === null || typeof dump.keys[k] === "undefined") localStorage.removeItem(k);
      else localStorage.setItem(k, dump.keys[k]);
    });
    location.reload();
  }).catch(function (e) {
    if (e === ABBRUCH) return;
    window.tlAsk.alert({ title: "Wiederherstellung fehlgeschlagen", text: e.message });
  });
}

/* ─── UI ────────────────────────────────────────────────── */
function statusHTML() {
  var c = cfg();
  if (!configured())
    return '<span style="color:var(--muted)">Backup nicht eingerichtet</span>';
  if (running) return "Sichert …";
  var line = "Letzte Sicherung: <strong>" + fmtStamp(c.lastOk) + "</strong>";
  if (c.lastErr)
    line += '<br><span style="color:var(--legs)">⚠️ Letzter Versuch fehlgeschlagen: ' +
            c.lastErr.replace(/</g, "&lt;").slice(0, 160) + "</span>";
  else if (daysSince(c.lastOk) > STALE_D)
    line += '<br><span style="color:var(--legs)">⚠️ Aelter als ' + STALE_D +
            " Tage – Token abgelaufen oder Sync gestoert.</span>";
  else if (c.dirty)
    line += '<br><span style="color:var(--muted)">Aenderungen ausstehend</span>';
  if (c.umweg && !c.lastErr)
    line += '<br><span style="color:var(--muted)">Über Ersatzweg (' + c.umweg.replace(/</g, "&lt;") + ")</span>";
  return line;
}

function render() {
  var box = document.getElementById("sync-status");
  if (box) box.innerHTML = statusHTML();
  var btn = document.getElementById("sync-now");
  if (btn) btn.disabled = running || !configured();
}

function settings() {
  var c0 = cfg();
  return window.tlAsk.form({
    title: "Backup-Einstellungen", ok: "Speichern",
    fields: [
      { key: "owner", label: "GitHub-Benutzer", type: "text", value: c0.owner || "r1bozyme" },
      { key: "repo",  label: "Privates Daten-Repo", type: "text", value: c0.repo || "training-log-data" },
      { key: "token", label: "Fine-grained Token", type: "password",
        placeholder: c0.token ? "leer lassen = unverändert" : "github_pat_…" }
    ]
  }).then(function (r) { if (r) applySettings(r.owner, r.repo, r.token); });
}

function applySettings(owner, repo, token) {
  var c = cfg();
  c.owner = owner.trim();
  c.repo  = repo.trim();
  c.branch = c.branch || "main";
  if (token.trim()) c.token = token.trim();
  delete c.lastErr;
  saveCfg(c);
  render();
  if (!configured()) return;
  // Nie mit Override sichern: Ein frisch eingerichtetes Geraet ist
  // typischerweise leer. Greift die Sperre, direkt Wiederherstellen anbieten.
  sync(false).then(function (ok) {
    var e = cfg().lastErr || "";
    if (!ok && e.indexOf("Gesperrt") === 0) restore();
    else if (ok) flash("Gesichert");
  });
}

function mount() {
  var view = document.getElementById("view-log");
  if (!view || document.getElementById("sync-box")) return;
  var box = document.createElement("div");
  box.className = "wnote";
  box.id = "sync-box";
  box.innerHTML =
    '<div id="sync-status" style="margin-bottom:10px">' + statusHTML() + "</div>" +
    '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button id="sync-now" class="fbtn">↑ Jetzt sichern</button>' +
      '<button id="sync-cfg" class="fbtn">⚙︎ Einstellungen</button>' +
      '<button id="sync-res" class="fbtn">↓ Wiederherstellen</button>' +
    "</div>";
  view.appendChild(box);
  document.getElementById("sync-now").onclick = function () { sync(true); };
  document.getElementById("sync-cfg").onclick = settings;
  document.getElementById("sync-res").onclick = restore;
  render();
}

/* ─── Init ──────────────────────────────────────────────── */
function init() {
  installExport();
  hookStorage();
  mount();

  document.addEventListener("tl:view", function (e) { if (e.detail.view === "log") { mount(); render(); } });

  window.addEventListener("online", function () { if (cfg().dirty) { tries = 0; sync(false); } });
  /* Beim Verlassen sofort sichern statt die 8 s abzuwarten – die
     Erinnerungen (push.js) lesen den Stand aus dem Backup. */
  document.addEventListener("visibilitychange", function () {
    if (!cfg().dirty || running) return;   // laeuft einer, holt sync() den Rest selbst nach
    tries = 0;
    /* 27.12.: auch beim Zurueckkehren; kurz warten, bis das Netz wach ist */
    if (document.visibilityState !== "hidden") { later(1000); return; }
    clearTimeout(timer);
    sync(false);
  });

  // Offener Rest aus der letzten Sitzung
  if (cfg().dirty) setTimeout(function () { sync(false); }, 3000);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();

window.tlSync = { run: sync, restore: restore, settings: settings, csv: buildCSV,
                   put: putFile, ready: configured, get: gh };

})();
