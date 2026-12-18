#!/usr/bin/env python3
"""Already Behind Us — the presentation's reading (state 4, 18 December 2026).

Finds again, in copies fetched on 18 December 2026, every passage section VI of the page quotes: the three works the
2022 supplement cites behind West Antarctica's interglacial line (the Field's case of the same day, reading 106), the
2026 briefing's sentence naming the two basins, and the sector the Ronne basin lies in. Hashes each copy and writes
data/present.json; build.py reads it and refuses to build if any passage was not found. No copy is committed.

Run:  python3 present.py DIR
DIR holds: w46.json (Crossref's record of Turney et al. 2020), w50.html and w120.html (the publisher's article pages of
Clark et al. 2020 and Pollard and DeConto 2009), b26.pdf and b26.txt (the Cryosphere Briefing and its text as pdftotext
writes it, without -layout), tc8.pdf and tc8.txt (Wright et al. 2014, The Cryosphere 8, as deposited at NERC).
Standard library only.
"""
import hashlib
import html
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

DOCS = {
    "W46": {"cite": "C. S. M. Turney et al., 'Early Last Interglacial ocean warming drove substantial ice mass loss from Antarctica', PNAS 117, 3996-4006 (2020); the abstract as deposited with Crossref",
            "url": "https://doi.org/10.1073/pnas.1902469117", "read": "https://api.crossref.org/works/10.1073/pnas.1902469117",
            "file": "w46.json", "kind": "a record"},
    "W50": {"cite": "P. U. Clark et al., 'Oceanic forcing of penultimate deglacial and last interglacial sea-level rise', Nature 577, 660-664 (2020); the abstract on the publisher's page",
            "url": "https://doi.org/10.1038/s41586-020-1931-7", "read": "https://www.nature.com/articles/s41586-020-1931-7",
            "file": "w50.html", "kind": "a model"},
    "W120": {"cite": "D. Pollard and R. M. DeConto, 'Modelling West Antarctic ice sheet growth and collapse through the past five million years', Nature 458, 329-332 (2009); the abstract on the publisher's page",
             "url": "https://doi.org/10.1038/nature07809", "read": "https://www.nature.com/articles/nature07809",
             "file": "w120.html", "kind": "a model"},
    "B26": {"cite": "Global Tipping Points Report: Cryosphere Briefing (November 2026)",
            "url": "https://global-tipping-points.org/download/4585/", "file": "b26.pdf", "text": "b26.txt"},
    "TC14": {"cite": "A. P. Wright et al., 'Sensitivity of the Weddell Sea sector ice streams to sub-shelf melting and surface accumulation', The Cryosphere 8, 2119-2134 (2014), CC BY 3.0",
             "url": "https://doi.org/10.5194/tc-8-2119-2014", "read": "https://nora.nerc.ac.uk/id/eprint/502707/1/tc-8-2119-2014.pdf",
             "file": "tc8.pdf", "text": "tc8.txt"},
}

# What section VI quotes. `work`: which of the line's three works; `says`: what this work reads the passage to say.
PASSAGES = [
    {"id": "W46-site", "doc": "W46", "text": "Here, we report a blue-ice record of ice sheet and environmental change from the Weddell Sea Embayment at the periphery of the marine-based West Antarctic Ice Sheet (WAIS)"},
    {"id": "W46-loss", "doc": "W46", "text": "we provide evidence for substantial mass loss across the Weddell Sea Embayment during the LIG"},
    {"id": "W46-model", "doc": "W46", "text": "Ice sheet modeling supports this interpretation"},
    {"id": "W50-loss", "doc": "W50", "text": "This greater forcing also contributed to excess loss from the Greenland and Antarctic ice sheets during the LIG"},
    {"id": "W120-model", "doc": "W120", "text": "Here we use a combined ice sheet/ice shelf model"},
    {"id": "W120-indirect", "doc": "W120", "text": "have been suggested indirectly from records of sea level and deep-sea-core isotopes"},
    {"id": "W120-when", "doc": "W120", "text": "major retreats at marine isotope stage 31 (∼1.07 Myr ago) and other super-interglacials"},
    {"id": "B26-basins", "doc": "B26", "text": "The Amundsen Sea basin, which includes Thwaites and Pine Island glaciers, and the Ronne basin have the lowest thresholds and may already be past them at about 1.3°C global warming."},
    {"id": "B26-centuries", "doc": "B26", "text": "The authors stress that large-scale loss unfolds over centuries."},
    {"id": "TC14-title", "doc": "TC14", "text": "Sensitivity of the Weddell Sea sector ice streams to sub-shelf melting and surface accumulation"},
    {"id": "TC14-feed", "doc": "TC14", "text": "the diverse collection of ice streams feeding the Filchner–Ronne Ice Shelf"},
]


def norm(s):
    s = html.unescape(s)
    s = s.replace("\u00ad", "").replace("ﬁ", "fi").replace("ﬂ", "fl").replace("˚", "°").replace("∼", "~")
    s = re.sub(r"[’‘]", "'", s)
    s = re.sub(r"[“”]", '"', s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s*[‐‑‒–—-]\s*", "", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()


def text_of(d, key, dirpath):
    if key == "W46":
        rec = json.load(open(os.path.join(dirpath, d["file"]), encoding="utf-8"))["message"]
        return rec.get("abstract", "")
    if "text" in d:
        return open(os.path.join(dirpath, d["text"]), encoding="utf-8", errors="replace").read()
    raw = open(os.path.join(dirpath, d["file"]), encoding="utf-8", errors="replace").read()
    return re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.S)


def main():
    dirpath = sys.argv[1]
    out = {"read_on": "2026-12-18", "docs": {}, "passages": []}
    texts = {}
    for k, d in DOCS.items():
        raw = open(os.path.join(dirpath, d["file"]), "rb").read()
        out["docs"][k] = dict(d, sha256=hashlib.sha256(raw).hexdigest())
        texts[k] = norm(text_of(d, k, dirpath))
    for p in PASSAGES:
        out["passages"].append(dict(p, found=norm(p["text"]) in texts[p["doc"]]))
    miss = [p["id"] for p in out["passages"] if not p["found"]]
    print(json.dumps({k: v["sha256"] for k, v in out["docs"].items()}, indent=1))
    print("found", len(out["passages"]) - len(miss), "of", len(out["passages"]), "missing", miss)
    assert not miss, miss
    json.dump(out, open(os.path.join(HERE, "data", "present.json"), "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
