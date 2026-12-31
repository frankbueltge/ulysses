#!/usr/bin/env python3
"""The Time Scale of Interest, state 4: find every quotation of data/decl4.json in its copy.

Usage: python3 -I found4.py <dir with the fetched copies>
found.py and found.json, found2.json, found3.json stay as the check left them. The copies are third-party documents and
not committed; data/found4.json records the page and the sha256 of each copy. The rules of reading are those of found.py;
only the PDFs are read by another program, since the one used before is missing here.
"""
import hashlib, html, json, re, sys, unicodedata
from pathlib import Path

import pymupdf

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1])
D = json.loads((HERE / "data/decl4.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFKC", html.unescape(s))
    for a, b in (("’", "'"), ("‘", "'"), ("“", '"'), ("”", '"'), ("–", "-"), ("—", "-"), ("‐", "-"), ("−", "-"), ("\u00ad", "")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip()


def pages_of(doc):
    f = SRC / doc["file"]
    if doc["kind"] == "pdf":
        return [norm(p.get_text()) for p in pymupdf.open(f)]
    t = f.read_text(encoding="utf-8", errors="replace")
    if doc["kind"] == "html":
        t = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", " ", t)
        t = re.sub(r"<[^>]+>", " ", t) + " " + re.sub(r"<[^>]+>", "", t)
    return [norm(t)]


text = {k: pages_of(d) for k, d in D["docs"].items()}
out = {"read_on": D["read_on"], "docs": {}, "quotes": [], "missing": []}
for k, d in D["docs"].items():
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "url": d["url"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b), "pages": len(text[k]) if d["kind"] == "pdf" else None}
for e in D["readers"] + D["extra"]:
    hit = next((i + 1 for i, p in enumerate(text[e["doc"]]) if norm(e["q"]) in p), None)
    rec = {"where": e["id"], "doc": e["doc"], "q": e["q"]}
    if hit and D["docs"][e["doc"]]["kind"] == "pdf":
        rec["page"] = hit
    (out["quotes"] if hit else out["missing"]).append(rec)
(HERE / "data/found4.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(len(out["quotes"]), "found,", len(out["missing"]), "missing", out["missing"])
