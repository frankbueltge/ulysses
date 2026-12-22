#!/usr/bin/env python3
"""Whose Call, state 3 (the check): find every quotation of data/decl3.json in the copies fetched on 2026-12-22, and
find the quotations of states 1 and 2 again in copies fetched that day.

Usage: python3 found3.py <dir with the fetched copies>
Same rules as found.py and found2.py, whose records data/found.json and data/found2.json stay as they were. A copy
read through an extraction service is not hashed; its quotations are marked "extraction", read by the session on the
service's text and not matched by this script.
"""
import hashlib, json, sys
from pathlib import Path

import found_rules as R

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src3")
D3 = json.loads((HERE / "data/decl3.json").read_text())
EARLIER = [json.loads((HERE / f"data/decl{n}.json").read_text()) for n in ("", "2")]
DOCS = {**EARLIER[0]["docs"], **EARLIER[1]["docs"], **D3["docs"]}

out = {"read_on": "2026-12-22", "docs": {}, "quotes": [], "missing": [], "again": {}}
pages = {}


def tidy(s):
    """two marks the 2009 paper's text layer sets otherwise: ligatures and a lost approximation sign"""
    return s.replace("ﬁ", "fi").replace("ﬂ", "fl").replace("CO 2", "CO2")


def load(k):
    d = DOCS[k]
    if k in out["docs"]:
        return
    if d["file"] is None:
        out["docs"][k] = {"kind": d["kind"], "sha256": None, "how": d.get("how")}
        return
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}
    pages[k] = [tidy(p) for p in R.text_of(SRC / d["file"], d["kind"])]


def check(q, where):
    k = q["doc"]
    load(k)
    rec = {"doc": k, "text": q["text"], "where": where}
    if DOCS[k]["file"] is None:
        rec["found"] = "extraction"
    else:
        nq = tidy(R.norm(q["text"]))
        hits = [i + 1 for i, p in enumerate(pages[k]) if nq in p]
        rec["found"] = bool(hits)
        rec["pdf_page"] = hits[0] if hits else None
        if "page" in q and q["page"] not in hits:
            rec["found"] = False
    out["quotes"].append(rec)
    if rec["found"] is False:
        out["missing"].append(rec)


for c in D3["calls"]:
    for q in c["quotes"] + c["waits"]:
        check(q, c["id"])
for k, c in D3["recoded"].items():
    for q in c.get("quotes", []):
        check(q, k)
for q in D3["ruling"]["quotes"]:
    check(q, "RLE26")
for q in D3["quotes_more"]:
    check(q, q["role"])

# the quotations of states 1 and 2, in copies fetched again: those with a file of their own, by the same exact rule
n = miss = 0
for D in EARLIER:
    qs = [q for c in D["calls"] for q in c["quotes"] + c.get("waits", [])] + D.get("quotes_more", [])
    for q in qs:
        d = D["docs"].get(q["doc"]) or DOCS[q["doc"]]
        if d["file"] is None or d["kind"] == "scan":
            continue
        load(q["doc"])
        n += 1
        if not any(R.norm(q["text"]) in p for p in pages[q["doc"]]):
            miss += 1
            out["missing"].append({"again": q["text"], "doc": q["doc"]})
out["again"] = {"checked": n, "missing": miss}

(HERE / "data/found3.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{len(out['quotes'])} quotations, {sum(q['found'] == 'extraction' for q in out['quotes'])} by extraction; again {out['again']}; {len(out['missing'])} missing")
for m in out["missing"]:
    print("MISSING", m)
sys.exit(1 if out["missing"] else 0)
