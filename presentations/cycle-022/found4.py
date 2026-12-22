#!/usr/bin/env python3
"""Whose Call, state 4 (the presentation): find every quotation of data/decl4.json in the copies fetched on 2026-12-22,
the row of the table of 2000, and the words the network's later reports no longer use.

Usage: python3 found4.py <dir with the fetched copies>
Same rules as found.py to found3.py. Writes data/found4.json. Standard library and pdftotext.
"""
import hashlib, json, re, subprocess, sys
from pathlib import Path

import found_rules as R

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src4")
D = json.loads((HERE / "data/decl4.json").read_text())
IUCN = json.loads((HERE / "data/decl.json").read_text())["docs"]["IUCN26"]
DOCS = {**D["docs"], "IUCN26": IUCN}
out = {"read_on": "2026-12-22", "docs": {}, "quotes": [], "missing": [], "row_2000": None, "silent": {}}
tidy = lambda s: s.replace("ﬁ", "fi").replace("ﬂ", "fl")
pages = {}
for k, d in DOCS.items():
    b = (SRC / d["file"]).read_bytes()
    pages[k] = [tidy(p) for p in R.text_of(SRC / d["file"], d["kind"])]
    if k in D["docs"]:
        out["docs"][k] = {"kind": d["kind"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}

for where, q in [(f["id"], q) for f in D["forecasts"] for q in f["quotes"]] + [("red list", q) for q in D["red_term"]["quotes"]]:
    nq = tidy(R.norm(q["text"]))
    hits = [i + 1 for i, p in enumerate(pages[q["doc"]]) if nq in p]
    rec = {"doc": q["doc"], "text": q["text"], "where": where, "found": bool(hits), "pdf_page": hits[0] if hits and DOCS[q["doc"]]["kind"] == "pdf" else None}
    out["quotes"].append(rec)
    if not hits:
        out["missing"].append(rec)

# the table of 2000: destroyed before 1998, destroyed in 1998, critical (2 to 10 years), threatened (10 to 30 years)
lay = subprocess.run(["pdftotext", "-layout", str(SRC / DOCS["GC00"]["file"]), "-"], capture_output=True, text=True).stdout
m = re.search(r"Status 2000 Global\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)", lay)
out["row_2000"] = [int(v) for v in m.groups()]
want = next(f for f in D["forecasts"] if f["id"] == "2000")
assert out["row_2000"] == want["row"] and sum(want["row"][:2]) == want["lost"] and want["row"][2:] == [want["near"], want["far"]]

# the later reports: how often each of the count's own words stands in them, hyphenated line ends joined
for f in D["silent"]["docs"]:
    t = " ".join(R.text_of(SRC / f, "pdf")).lower()
    t = re.sub(r"(\w)- (\w)", r"\1\2", t)
    out["silent"][f] = {"sha256": hashlib.sha256((SRC / f).read_bytes()).hexdigest(), "words": len(t.split()), "hits": {w: t.count(w) for w in D["silent"]["words"]}}
old = " ".join(pages["GC08"]).lower()
out["silent"]["gcrmn08.pdf, for comparison"] = {"words": len(old.split()), "hits": {w: old.count(w) for w in D["silent"]["words"]}}

(HERE / "data/found4.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(len(out["quotes"]), "quotations;", len(out["missing"]), "missing;", out["row_2000"])
for f, v in out["silent"].items():
    print(f, v["words"], v["hits"])
for r in out["missing"]:
    print("MISSING", r)
sys.exit(1 if out["missing"] else 0)
