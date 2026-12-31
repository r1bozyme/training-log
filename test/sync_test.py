"""Backup-Test: sync.js gegen ein nachgestelltes GitHub (31.12.2026).
Prüft Kennung (sha), Ersatzwege und die Sperre gegen leere Geräte.
Aufruf: python3 test/sync_test.py  (Voraussetzungen wie smoke.py)"""
import base64, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{srv.server_address[1]}/"
API = "https://api.github.com/repos/o/r/"
VOLL = json.dumps([{"id": i, "date": "2026-12-01", "einheit": "Push", "uebung": "X", "gewicht": "1", "s1": "1", "s2": "1", "s3": "1"} for i in range(40)])
DUMP = json.dumps({"v": 1, "ts": "2026-12-30T09:41:49Z", "keys": {"tl-e": VOLL}})
CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*"}

def lauf(pw_browser, fehler=(), da=True, lokal=VOLL, last_ok=True):
    """fehler: json404, jsonroh, roh404, liste404. Ergebnis: (Erfolg, Backup-PUTs, tl-sync)"""
    files = {"backup.json": ["sha-b", DUMP], "export.csv": ["sha-c", "x"]} if da else {}
    puts = []
    def api(r):
        q = r.request; pfad = q.url[len(API):].split("?")[0]; roh = "raw" in q.headers.get("accept", "")
        def out(st, body): r.fulfill(status=st, headers=CORS, content_type="application/json", body=body)
        if q.method == "OPTIONS": return out(200, "")
        if pfad == "contents":
            return out(404, "{}") if "liste404" in fehler else out(200, json.dumps([{"path": k, "sha": v[0]} for k, v in files.items()]))
        if pfad.startswith("git/blobs/"):
            return out(200, next(v[1] for v in files.values() if v[0] == pfad[10:]))
        name = pfad[len("contents/"):]; f = files.get(name)
        if q.method == "PUT":
            b = json.loads(q.post_data)
            if f and b.get("sha") != f[0]: return out(422, json.dumps({"message": "Invalid request.\n\n\"sha\" wasn't supplied."}))
            if name == "backup.json": puts.append(json.loads(base64.b64decode(b["content"])))
            files[name] = ["neu-" + name, base64.b64decode(b["content"]).decode()]
            return out(200, "{}")
        if not f or ("roh404" if roh else "json404") in fehler: return out(404, "{}")
        if roh or "jsonroh" in fehler: return out(200, f[1])
        out(200, json.dumps({"path": name, "sha": f[0]}))
    ctx = pw_browser.new_context(locale="de-DE", timezone_id="Europe/Berlin")
    ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    page = ctx.new_page()
    page.goto(base + "index.html")
    page.wait_for_function("() => window.tlSync && window.tlViewCore", timeout=15000)
    page.wait_for_timeout(1500)
    ctx.route(API + "**", api)
    page.evaluate("""([e, ok]) => { const s = Storage.prototype.setItem;
      s.call(localStorage, 'tl-e', e);
      s.call(localStorage, 'tl-sync', JSON.stringify({token:'t', owner:'o', repo:'r', branch:'main', lastOk: ok ? '2026-12-30T09:41:48Z' : undefined})); }""", [lokal, last_ok])
    ok = page.evaluate("() => window.tlSync.run(false)")
    c = json.loads(page.evaluate("() => localStorage.getItem('tl-sync')"))
    ctx.close()
    return ok, puts, c

FAELLE = [
    ("Normalfall", {}, True, False),
    ("Datei-Abfrage 404, Datei ist da (30.12.)", dict(fehler=["json404"]), True, True),
    ("Datei-Abfrage liefert Inhalt statt sha", dict(fehler=["jsonroh"]), True, True),
    ("Beide Datei-Abfragen 404", dict(fehler=["json404", "roh404"]), True, True),
    ("Leeres Gerät, normales GitHub", dict(lokal="[]"), False, False),
    ("Leeres Gerät, beide Abfragen 404", dict(lokal="[]", fehler=["json404", "roh404"]), False, False),
    ("Alles 404 trotz früherer Sicherung", dict(fehler=["json404", "roh404", "liste404"]), False, False),
    ("Erstes Backup im leeren Repo", dict(da=False, last_ok=False), True, False),
]
schlecht = 0
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, kw, soll, umweg in FAELLE:
        ok, puts, c = lauf(b, **kw)
        gut = ok == soll and bool(puts) == soll and (not soll or bool(c.get("umweg")) == umweg)
        schlecht += not gut
        print("ok  " if gut else "FEHL", name, "|", c.get("lastErr") or c.get("umweg") or "")
    b.close()
srv.shutdown()
print("BESTANDEN" if not schlecht else f"FEHLGESCHLAGEN ({schlecht})")
sys.exit(1 if schlecht else 0)
