#!/usr/bin/env python3
"""Shall Be Deemed: find every quotation of data/decl.json in the copies fetched for this state.

Usage: python3 found.py <dir with the fetched copies>
The copies are third-party documents and not committed; data/found.json records what was found and the sha256 of
each copy. A quotation must stand in its copy word for word, after whitespace, ligatures, quote marks, dashes and a
PDF's line-end hyphens are normalised. Two terms are read from fields and not from sentences and are checked here.
"""
import datetime as dt, hashlib, html, json, re, subprocess, sys, unicodedata
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src")
D = json.loads((HERE / "data/decl.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFKC", html.unescape(s))
    for a, b in (("’", "'"), ("‘", "'"), ("“", '"'), ("”", '"'), ("–", "-"), ("—", "-"), ("‐", "-"), ("−", "-"), ("\u00ad", "")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip()


def text_of(doc):
    f = SRC / doc["file"]
    if doc["kind"] == "pdf":
        outs = [subprocess.run(["pdftotext", *o, str(f), "-"], capture_output=True, text=True).stdout for o in ([], ["-raw"])]
        return " ".join(norm(re.sub(r"(\w)-\n(\w)", r"\1\2", o)) + " " + norm(o) for o in outs)
    t = f.read_text(encoding="utf-8", errors="replace")
    if doc["kind"] == "json":
        t = " ".join(str(v) for v in walk(json.loads(t)))
    t = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", " ", t)
    return norm(re.sub(r"<[^>]+>", " ", t)) + " " + norm(re.sub(r"<[^>]+>", "", t))


def walk(o):
    if isinstance(o, dict):
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)
    elif isinstance(o, str):
        yield o


with ProcessPoolExecutor(4) as pool:
    text = dict(zip(D["docs"], pool.map(text_of, D["docs"].values())))
out = {"read_on": D["read_on"], "docs": {}, "quotes": [], "missing": []}
for k, d in D["docs"].items():
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "url": d["url"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}


def check(doc, q, where):
    ok = norm(q) in text[doc]
    (out["quotes"] if ok else out["missing"]).append({"where": where, "doc": doc, "q": q})


for s in D["statements"]:
    for k, f in s["fields"].items():
        if f and f["q"]:
            check(f.get("doc", s["doc"]), f["q"], f"{s['id']} {k}")
    if s.get("aside") and s["aside"]["q"]:
        check(s["doc"], s["aside"]["q"], f"{s['id']} aside")
for e in D["extra"]:
    check(e["doc"], e["q"], e["id"])

# read from fields: the forecasting question's last date on offer; who ruled on the market, how and when
q = json.loads((SRC / D["docs"]["MET"]["file"]).read_text())["results"][0]["question"]
last = dt.datetime.fromtimestamp(q["scaling"]["range_max"], dt.timezone.utc)
m = json.loads((SRC / D["docs"]["MAN25"]["file"]).read_text())
ruled = dt.datetime.fromtimestamp(m["resolutionTime"] / 1000, dt.timezone.utc)
out["fields"] = {"MET_last_date": last.date().isoformat(), "MET_status": q["status"], "MAN25_resolution": m["resolution"],
                 "MAN25_ruled_on": ruled.isoformat(timespec="minutes"), "MAN25_ruled_by_asker": m["resolverId"] == m["creatorId"], "MAN25_token": m["token"]}
# searched for and not there: any word that says who would rule, or what holds if the array ends
SEARCH = {"who rules": r"calculation agent|who (?:will|would|should) (?:decide|declare|rule)|shall be deemed|adjudicat|arbiter",
          "if the count ends": r"(?:if|should|when) (?:the )?(?:RAPID|array|observations?|monitoring|moorings?)[^.]{0,60}(?:stop|end|cease|discontinu)"}
out["searched"] = {k: {n: len(re.findall(p, text[k], re.I)) for n, p in SEARCH.items()} for k in ("SPM", "DD23", "SM24", "DR25", "GTP25", "PR26", "SROCC", "PAN24", "BY24", "DD26", "MO26", "BO26", "ME26", "HO26", "VW26", "VW24", "BA25A", "MC25", "CO26", "RC26", "SE26", "CH26", "BA26")}
out["searched"]["note"] = ("Each text is searched in two extractions, so a hit counts twice or more. The hits in GTP25 are the word 'adjudicating' "
                           "in the title of a cited article on climate cases.")

(HERE / "data/found.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{len(out['quotes'])} quotations found, {len(out['missing'])} missing")
for m in out["missing"]:
    print("MISSING", m)
print(out["fields"], out["searched"])
sys.exit(1 if out["missing"] else 0)
