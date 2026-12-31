#!/usr/bin/env python3
"""The Time Scale of Interest: find every quotation of data/decl.json in the copies fetched for the first state, and
with the word 2 or 3 those of data/decl2.json or data/decl3.json in the copies fetched for the second and the check.

Usage: python3 -I found.py <dir with the fetched copies> [2|3]
The copies are third-party documents and are not committed. data/found.json (found2.json, found3.json) records, for each quotation, the page of
the PDF it stands on, and for each copy its size and sha256. A quotation must stand in its copy word for word, after
white space, ligatures, quote marks, dashes and a PDF's line-end hyphens are normalised. Two documents refuse a direct
download and were read through a text extractor; for these the copy holds the passages read (kind "excerpt").
"""
import hashlib, html, json, re, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src")
N = sys.argv[2] if len(sys.argv) > 2 else ""
D = json.loads((HERE / f"data/decl{N}.json").read_text())


def norm(s):
    s = unicodedata.normalize("NFKC", html.unescape(s))
    for a, b in (("’", "'"), ("‘", "'"), ("“", '"'), ("”", '"'), ("–", "-"), ("—", "-"), ("‐", "-"), ("−", "-"), ("∼", "~"), ("\u00ad", "")):
        s = s.replace(a, b)
    return re.sub(r"\s+", " ", s).strip()


def pages_of(doc):
    """The normalised text, page by page (one page for a web page), each page with the start of the next."""
    f = SRC / doc["file"]
    if doc["kind"] != "pdf":
        t = f.read_text(encoding="utf-8", errors="replace")
        if doc["kind"] == "html":
            t = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", " ", t)
            t = re.sub(r"<[^>]+>", " ", t) + " " + re.sub(r"<[^>]+>", "", t)
        return [norm(t)]
    out = None
    for opts in ([], ["-raw"]):
        raw = subprocess.run(["pdftotext", *opts, str(f), "-"], capture_output=True, text=True).stdout.split("\f")
        two = [norm(re.sub(r"(\w)-\n(\w)", r"\1\2", p)) + " ¶ " + norm(p) for p in raw]
        out = two if out is None else [a + " ¶ " + b for a, b in zip(out, two)]
    return out


with ThreadPoolExecutor(4) as pool:
    text = dict(zip(D["docs"], pool.map(pages_of, D["docs"].values())))
out = {"read_on": D["read_on"], "docs": {}, "quotes": [], "missing": []}
for k, d in D["docs"].items():
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "url": d["url"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b), "pages": len(text[k]) if d["kind"] == "pdf" else None}


def check(doc, q, where, near=None, printed=None):
    """near: only this page and its neighbours; printed: the sentence with a footnote's number still in it."""
    hit = next((i + 1 for i, p in enumerate(text[doc]) if norm(printed or q) in p and (near is None or abs(i + 1 - near) <= 1)), None)
    rec = {"where": where, "doc": doc, "q": q}
    if hit and D["docs"][doc]["kind"] == "pdf":
        rec["page"] = hit
    (out["quotes"] if hit else out["missing"]).append(rec)
    return hit


for group in ("human", "back", "forgood", "said", "extra"):
    for e in D.get(group, []):
        if e.get("doc"):
            hit = check(e["doc"], e["q"], e["id"], printed=e.get("printed"))
            for k in ("years", "whom"):
                if group == "said" and e[k]:
                    check(e["doc"], e[k]["q"], f"{e['id']} {k}", near=hit)

(HERE / f"data/found{N}.json").write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n")
print(len(out["quotes"]), "found,", len(out["missing"]), "missing")
for m in out["missing"]:
    print("  missing", m["where"], m["doc"], m["q"])
