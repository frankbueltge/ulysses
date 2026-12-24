#!/usr/bin/env python3
"""Shall Be Deemed, state 4: find every quotation of data/decl4.json in its copy, and check data/releases.json against
the register's own answer.

Usage: python3 found4.py <dir with the fetched copies>
found.py and data/found.json stay as the check left them. The copies are third-party documents and not committed;
data/found4.json records what was found and the sha256 of each copy. The same rules of reading as in found.py.
"""
import hashlib, html, json, re, subprocess, sys, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src")
D = json.loads((HERE / "data/decl4.json").read_text())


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
    t = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", " ", f.read_text(encoding="utf-8", errors="replace"))
    return norm(re.sub(r"<[^>]+>", " ", t)) + " " + norm(re.sub(r"<[^>]+>", "", t))


text = {k: text_of(d) for k, d in D["docs"].items() if d["kind"] != "json"}
out = {"read_on": D["read_on"], "docs": {}, "quotes": [], "missing": []}
for k, d in D["docs"].items():
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "url": d["url"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}
for e in D["extra"]:
    (out["quotes"] if norm(e["q"]) in text[e["doc"]] else out["missing"]).append({"where": e["id"], "doc": e["doc"], "q": e["q"]})

# the releases, field by field: the last day counted and the day of registration
answer = {}
for x in json.loads((SRC / D["docs"]["DC26"]["file"]).read_text())["data"]:
    a = x["attributes"]
    collected = next(q["date"] for q in a["dates"] if q["dateType"] == "Collected")
    answer[a["doi"]] = {"to": collected.split("/")[1][:10], "on": (a["registered"] or a["created"])[:10]}
mine = {r["doi"]: {"to": r["to"], "on": r["on"]} for r in json.loads((HERE / "data/releases.json").read_text())["releases"]}
wrong = [k for k in answer.keys() | mine.keys() if answer.get(k) != mine.get(k)]
out["fields"] = {"releases": len(mine), "agree_with_the_register": len(mine) - len(wrong)}
out["missing"] += [{"where": "releases", "doc": "DC26", "q": f"{k}: {mine.get(k)} against {answer.get(k)}"} for k in wrong]

(HERE / "data/found4.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{len(out['quotes'])} quotations found, {len(out['missing'])} missing;", out["fields"])
for m in out["missing"]:
    print("MISSING", m)
sys.exit(1 if out["missing"] else 0)
