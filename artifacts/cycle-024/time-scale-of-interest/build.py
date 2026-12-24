#!/usr/bin/env python3
"""The Time Scale of Interest: everything the page draws that is not typed in data/decl.json.

Usage: python3 -I build.py <the core's age model, wais-wd2014agemodel.txt>
From the age model of the WAIS Divide core (one line per year of snow: depth, age) it takes the age of the ice at every
second metre of the lowest 400 above the bottom of the core and at every tenth above that. From two figures of the
paper that dates the core it reckons how many years of snow would fill the core's length again. It counts the
sentences. It writes data/work.json, and data/data.js for the page.
"""
import json, math, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
D = json.loads((HERE / "data/decl.json").read_text())
FOUND = json.loads((HERE / "data/found.json").read_text())
FIELD = json.loads((HERE / "data/field115.json").read_text())

rows = []
for line in Path(sys.argv[1]).read_text().splitlines():
    f = line.split("\t")
    try:
        rows.append((float(f[0]), float(f[1])))          # depth in metres, years before 1950
    except (ValueError, IndexError):
        continue
LEN, OLDEST = rows[-1]
NOW = 2026


def age_at(height):
    """Years before 2026 of the ice that lay this many metres above the bottom of the core."""
    depth = LEN - height
    lo, hi = 0, len(rows) - 1
    if depth <= rows[0][0]:
        return rows[0][1] + NOW - 1950
    while hi - lo > 1:
        mid = (lo + hi) // 2
        if rows[mid][0] <= depth: lo = mid
        else: hi = mid
    (d0, a0), (d1, a1) = rows[lo], rows[hi]
    return a0 + (a1 - a0) * ((depth - d0) / (d1 - d0) if d1 > d0 else 0) + NOW - 1950


SNOW, SNOW_COLD, SURFACE, UNDRILLED = 0.22, 0.10, 1766, 50     # Buizert and co-authors 2015, page 2 (quoted in decl.json)
heights = list(range(0, 400, 2)) + list(range(400, int(LEN) + 1, 10)) + [LEN]
profile = [[round(h, 3), round(age_at(h), 1)] for h in heights]
worst = 0.0                                                # how far the page's straight lines stray from the measured ages
for (h0, a0), (h1, a1) in zip(profile, profile[1:]):
    for k in (0.25, 0.5, 0.75):
        true = age_at(h0 + k * (h1 - h0))
        worst = max(worst, abs(a0 + k * (a1 - a0) - true) / true) if true > 200 else worst
full, full_cold = LEN / SNOW, LEN / SNOW_COLD
said = D["said"]
page = {q["where"]: q.get("page") for q in FOUND["quotes"]}
W = {
    "core": {"length_m": LEN, "oldest_years_before_1950": OLDEST, "years": round(OLDEST - rows[0][1] + 1), "profile": profile,
             "bed_m": round(SURFACE - LEN - UNDRILLED, 3), "worst_age_error": round(worst, 4)},
    "snow": {"now": SNOW, "cold": SNOW_COLD, "years_full": math.ceil(full), "years_full_cold": math.ceil(full_cold)},
    "lowest": {"metres": SNOW * 100, "years": round(age_at(0) - age_at(SNOW * 100))},
    "counts": {
        "said": len(said), "docs": len({s["doc"] for s in said}),
        "years": sum(1 for s in said if s["years"]), "whom": sum(1 for s in said if s["whom"]),
        "human": sum(1 for s in said if s["whom"] and "human" in s["whom"]["q"]),
        "human_no_years": sum(1 for s in said if s["whom"] and "human" in s["whom"]["q"] and not s["years"]),
        "neither": sum(1 for s in said if not s["years"] and not s["whom"]),
        "both": sum(1 for s in said if s["years"] and s["whom"]),
        "loses": sum(1 for s in said if s["whom"] and s["whom"].get("loses")),
        "panel21": sum(1 for s in said if D["docs"][s["doc"]]["name"].startswith("Climate panel, Sixth")),
        "panel21_years": sum(1 for s in said if s["years"] and D["docs"][s["doc"]]["name"].startswith("Climate panel, Sixth")),
        "quotes": len(FOUND["quotes"]),
    },
    "human_span": [min(h["years"][0] for h in D["human"][1:]), max(h["years"][1] for h in D["human"][1:])],
    "field": FIELD,
}
assert not FOUND["missing"], FOUND["missing"]
(HERE / "data/work.json").write_text(json.dumps(W, indent=1, ensure_ascii=False) + "\n")
DOCS = {k: {"name": d["name"], "year": d["year"], "url": d["url"]} for k, d in D["docs"].items()}
P = {"W": W, "D": {k: D[k] for k in ("human", "back", "forgood", "said")}, "docs": DOCS, "page": page}
(HERE / "data/data.js").write_text("window.TSI=" + json.dumps(P, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(json.dumps({k: v for k, v in W.items() if k != "core"}, indent=1), W["core"]["length_m"], W["core"]["years"], W["core"]["bed_m"], len(profile))
