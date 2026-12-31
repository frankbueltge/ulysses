#!/usr/bin/env python3
"""The Time Scale of Interest: everything the page draws that is not typed in data/decl.json.

Usage: python3 -I build.py <the core's age model, wais-wd2014agemodel.txt>
From the age model of the WAIS Divide core (one line per year of snow: depth, age) it takes the age of the ice at every
second metre of the lowest 400 above the bottom of the core and at every tenth above that. From two figures of the
paper that dates the core it reckons how many years of snow would fill the core's length again. For the frozen ground
it takes the frost from a drained lake in Canada and reckons, from the best pace at which the bank grew, how long its
height would take. For "may already be crossed" it reckons how long the
warming, at today's pace, stays inside a range. For the seven readers of one loss it reckons which length of interest
reaches it. It counts the sentences. It writes data/work.json, and data/data.js for
the page.
"""
import json, math, sys
from datetime import date
from pathlib import Path

HERE = Path(__file__).resolve().parent
D = json.loads((HERE / "data/decl.json").read_text())
FOUND = json.loads((HERE / "data/found.json").read_text())
D2, FOUND2, D3, FOUND3, D4, FOUND4 = (json.loads((HERE / f"data/{n}{k}.json").read_text()) for k in (2, 3, 4) for n in ("decl", "found"))
for d in (D, D2):                                          # what the check took back stays declared, and is left out here
    d["back"] = [b for b in d["back"] if "withdrawn" not in b]
FIELD, STUDIO = (json.loads((HERE / f"data/{n}.json").read_text()) for n in ("field118", "studio288"))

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

# the bank of Sobo-Sise (Wetterich and co-authors 2020) and the ground under the drained lake Illisarvik, all quoted in
# decl2.json: five to six metres of frost from above after two winters (Burgess and co-authors 1982), frost from above and
# from below nearly met after five years, below zero to 32 metres within a decade (O'Neill 2011), the bed half a
# centimetre a year higher over twenty years (Mackay and Burn 2002). Between these points the page draws lines: from
# above with the square root of time through the second winter, from below with the square root until the fifth year.
BANK, GREW, FROST2, BOWL, SHUT, RISE = 24.2, 0.001, 5.5, 32, 10, (0.005, 20)
top = FROST2 / math.sqrt(2)                                # metres in the first year, from above
ground = {
    "bank_m": BANK, "grew": GREW, "rise": RISE, "frost": round(top, 3), "below": round(BOWL - top * math.sqrt(SHUT), 3), "met": 5, "shut": SHUT, "lake_m": BOWL,
    "years_full": round(RISE[1] + (BANK - RISE[0] * RISE[1]) / GREW), "years_was": 52000,
    "ages": [[0, 52000], [16.95, 36000], [16.95, 29000], [20.95, 20000], [20.95, 17000], [22.45, 15000], [22.45, 7000], [BANK, 0]],
}
# a warming of 1.37 degrees in 2025, 0.27 (0.2 to 0.4) more every ten years (Forster and co-authors 2026)
AT, PACE, YEAR = 1.37, (0.27, 0.4, 0.2), 2025
leave = lambda top: [math.floor(YEAR + (top - AT) / p * 10) for p in PACE]
may = {"now": AT, "year": YEAR, "pace": PACE[0], "sheets": [
    {"what": "West Antarctica", "range": [1, 3], "careful": 0.5, "until": leave(3)},
    {"what": "Greenland", "range": [0.8, 3.4], "central": 1.5, "until": leave(3.4)}]}
# one loss and its seven readers: an interest that begins on the day of reading reaches the loss if the loss still lay ahead
# and the interest lasts until its first winter
day = lambda s: date.fromisoformat(s)
for q in D4["readers"]:
    q["wait"] = round((day(D4["loss"]["from"]) - day(q["date"])).days / 365.25, 3)      # years from the reading to the loss
ahead = sorted(q["wait"] for q in D4["readers"] if q["wait"] > 0)
early = [w - 1 for w in ahead]                             # by the network's own tables the second hole last closed a year earlier
readers = {"ahead": len(ahead), "after": len(D4["readers"]) - len(ahead), "only_one": [math.ceil(ahead[0]), math.floor(ahead[1])],
           "only_one_by_the_network": [math.ceil(early[0]), math.floor(early[1])]}
said = D["said"]
page = {q["where"]: q.get("page") for q in FOUND["quotes"] + FOUND2["quotes"] + FOUND3["quotes"] + FOUND4["quotes"]}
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
        "quotes": sum(len(f["quotes"]) for f in (FOUND, FOUND2, FOUND3, FOUND4)),
    },
    "field": FIELD, "studio": STUDIO, "readers": readers, "ground": ground, "may": may,
}
assert not FOUND["missing"] + FOUND2["missing"] + FOUND3["missing"] + FOUND4["missing"]
(HERE / "data/work.json").write_text(json.dumps(W, indent=1, ensure_ascii=False) + "\n")
DOCS = {k: {"name": d["name"], "year": d["year"], "url": d["url"]} for k, d in {**D["docs"], **D2["docs"], **D3["docs"], **D4["docs"]}.items() if k not in [*D3["withdrawn_docs"], *D4["left_out"]]}
back = sorted(D["back"] + D2["back"], key=lambda b: b["years"])
P = {"W": W, "D": {**{k: D[k] for k in ("human", "forgood", "said")}, "back": back, **{k: D4[k] for k in ("readers", "loss", "short")}}, "docs": DOCS, "page": page}
(HERE / "data/data.js").write_text("window.TSI=" + json.dumps(P, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(json.dumps({k: v for k, v in W.items() if k != "core"}, indent=1), W["core"]["length_m"], W["core"]["years"], W["core"]["bed_m"], len(profile))
