#!/usr/bin/env python3
"""Whose Call, state 2: find every quotation of data/decl2.json in the copies fetched on 2026-12-21.

Usage: python3 found2.py <dir with the fetched copies>
Same rules as found.py (state 1), whose record data/found.json is left as it was. A quotation from a document
marked "earlier" was found in an earlier copy of this practice and is recorded as such, with that record.
"""
import hashlib, json, sys
from pathlib import Path

import found_rules as R

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src2")
D = json.loads((HERE / "data/decl2.json").read_text())

out = {"read_on": "2026-12-21", "docs": {}, "quotes": [], "missing": []}
pages = {}
for k, d in D["docs"].items():
    if d["file"] is None:
        out["docs"][k] = {"kind": d["kind"], "sha256": None, "how": d.get("how")}
        continue
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}
    pages[k] = R.text_of(SRC / d["file"], d["kind"])

earlier = json.loads((HERE / "../../cycle-021/already-behind-us/data/range.json").read_text())
earlier_txt = R.norm(json.dumps(earlier, ensure_ascii=False))


def check(doc, q, where):
    rec = {"doc": doc, "text": q, "where": where}
    if D["docs"][doc]["kind"] == "earlier":
        rec["found"] = "earlier" if R.norm(q) in earlier_txt else False
    else:
        nq = R.norm(q)
        hits = [i + 1 for i, p in enumerate(pages[doc]) if nq in p]
        rec["found"] = bool(hits)
        rec["pdf_page"] = hits[0] if hits else None
    out["quotes"].append(rec)
    if rec["found"] is False:
        out["missing"].append(rec)


for c in D["calls"]:
    for q in c["quotes"]:
        check(q["doc"], q["text"], c["id"])
    for q in c["waits"]:
        check(q["doc"], q["text"], c["id"] + " waits")
for q in D["quotes_more"]:
    check(q["doc"], q["text"], q["role"])

(HERE / "data/found2.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{len(out['quotes'])} quotations, {len(out['missing'])} missing")
for m in out["missing"]:
    print("MISSING", m)
sys.exit(1 if out["missing"] else 0)
