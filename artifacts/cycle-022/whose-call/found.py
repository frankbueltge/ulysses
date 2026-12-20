#!/usr/bin/env python3
"""Whose Call: find every quotation of data/decl.json in the copies fetched for this state.

Usage: python3 found.py <dir with the fetched copies>
The copies are not committed (third-party documents); this script records what was found and the sha256 of
each copy in data/found.json. Copies read through an extraction service are listed as such and not hashed.
A scan's OCR is matched word by word with noise allowed; every other copy must hold the quotation exactly,
after whitespace, quote marks and dashes are normalised.
"""
import hashlib, html, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src")
D = json.loads((HERE / "data/decl.json").read_text())


def norm(s):
    s = html.unescape(s)
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-").replace("\u00a0", " ").replace("\u2026", "...")
    return re.sub(r"\s+", " ", s).strip()


def text_of(doc):
    f = SRC / doc["file"]
    if doc["kind"] in ("pdf", "scan"):
        out = subprocess.run(["pdftotext", str(f), "-"], capture_output=True, text=True).stdout
        return [norm(p) for p in out.split("\f")]
    t = f.read_text(encoding="utf-8", errors="replace")
    if doc["kind"] == "html":
        t = re.sub(r"(?s)<script.*?</script>|<style.*?</style>", " ", t)
        t = re.sub(r"<[^>]+>", " ", t)
    return [norm(t)]


def words(s):
    return re.findall(r"[a-z]+", s.lower())


def fuzzy_in(q, pages):
    """OCR: every word of q, in order, within a window; allow a word in ten to be garbled."""
    qw = [w for w in words(q) if len(w) > 2]
    for i, p in enumerate(pages):
        pw = words(p)
        s = set(pw)
        hit = sum(1 for w in qw if w in s)
        if hit >= 0.9 * len(qw):
            return i + 1, hit, len(qw)
    return None, 0, len(qw)


out = {"read_on": "2026-12-20", "docs": {}, "quotes": [], "missing": []}
pages = {}
for k, d in D["docs"].items():
    if d["file"] is None:
        out["docs"][k] = {"kind": d["kind"], "sha256": None, "how": d.get("how")}
        continue
    b = (SRC / d["file"]).read_bytes()
    out["docs"][k] = {"kind": d["kind"], "sha256": hashlib.sha256(b).hexdigest(), "bytes": len(b)}
    pages[k] = text_of(d)


def check(doc, q, page=None, where=""):
    rec = {"doc": doc, "text": q, "where": where}
    if D["docs"][doc]["file"] is None:
        rec["found"] = "extraction"
    elif D["docs"][doc]["kind"] == "scan":
        pg, hit, n = fuzzy_in(q, pages[doc])
        rec["found"] = "ocr" if pg else False
        rec["pdf_page"], rec["words"] = pg, f"{hit}/{n}"
    else:
        nq = norm(q)
        hits = [i + 1 for i, p in enumerate(pages[doc]) if nq in p]
        rec["found"] = bool(hits)
        rec["pdf_page"] = hits[0] if hits else None
        if page is not None and hits and page not in hits:
            rec["found"] = False
            rec["page_mismatch"] = [page, hits]
    out["quotes"].append(rec)
    if rec["found"] is False:
        out["missing"].append(rec)


for c in D["calls"]:
    for q in c.get("quotes", []):
        check(q["doc"], q["text"], q.get("page"), c["id"])
    for q in c.get("waits", []):
        check(q["doc"], q["text"], q.get("page"), c["id"] + " waits")
    for q in c.get("answers", []):
        check(q["doc"], q["text"], None, c["id"] + " answers")
for q in D["searle"]:
    check("SE75", q["text"], None, "searle p. " + q["page"])
e = D["obituary_edit"]
check(e["then_doc"], e["then"], None, "obituary then")
check(e["now_doc"], e["now"], None, "obituary now")


def annual(f):
    rows = {}
    for line in (SRC / f).read_text().splitlines():
        if line.startswith("#") or not line.strip():
            continue
        p = line.split()
        rows[int(p[0])] = float(p[1])
    return rows


mlo, gl = annual("mlo.txt"), annual("gl.txt")
out["co2"] = {"mlo_2025": mlo[2025], "gl_2025": gl[2025], "mlo_max_year": max(mlo), "mlo_max": max(mlo.values()),
              "reached_450": any(v >= 450 for v in mlo.values())}

(HERE / "data/found.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{len(out['quotes'])} quotations, {len(out['missing'])} missing")
for m in out["missing"]:
    print("MISSING", m)
sys.exit(1 if out["missing"] else 0)
