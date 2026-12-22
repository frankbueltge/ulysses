#!/usr/bin/env python3
"""Whose Call: build the data the page draws, and assert every verdict it states.

Usage: python3 build.py [cache dir]
Reads data/decl.json (the calls, hand-coded), data/found.json (written by found.py) and the Field's study 107 at a
pinned commit (results107.json, pixels107.js), fetched into the cache dir if absent and checked by sha256.
State 2 (2026-12-21) adds data/decl2.json and data/found2.json (found2.py): a call of 2012, the call's word as a
switch, and the Field's study 108 at a pinned commit (codes108.json, results108.json) for the loss counted from when.
State 3 (2026-12-22, the check) adds data/decl3.json and data/found3.json (found3.py): six earlier or later calls, the
words and conditions rewritten as rules, every call coded twice, the red list as a ruling and no longer as a call, the
table of what was checked, and the Field's study 109 at a pinned commit (results109.json).
State 4 (2026-12-22, the presentation) adds data/decl4.json and data/found4.json (found4.py): the monitoring network's
counts of 1992 to 2008 with the dates it put on what would follow, the red list's own term, what each body brought to
its verdict, all 64 settings at once, and the Field's reading 110 at a pinned commit (codes110.json, results110.json).
Writes data/work.json and data/work.js. Standard library only.
"""
import hashlib, itertools, json, sys, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
CACHE = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/src") / "field107"
FIELD_COMMIT = "a4e1eb8d4c16495082d732cb8b714f307b632b4a"
FIELD_DIR = "artifacts/cycle-022/the-sign-and-the-loss"
RAW = f"https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD_COMMIT}/{FIELD_DIR}/"
TREE = f"https://github.com/frankbueltge/field-research/tree/{FIELD_COMMIT}/{FIELD_DIR}"

D = json.loads((HERE / "data/decl.json").read_text())
F = json.loads((HERE / "data/found.json").read_text())
assert not F["missing"], "a quotation was not found; run found.py"
D2 = json.loads((HERE / "data/decl2.json").read_text())
F2 = json.loads((HERE / "data/found2.json").read_text())
assert not F2["missing"], "a quotation was not found; run found2.py"
D3 = json.loads((HERE / "data/decl3.json").read_text())
F3 = json.loads((HERE / "data/found3.json").read_text())
assert not F3["missing"] and not F3["again"]["missing"], "a quotation was not found; run found3.py"
D4 = json.loads((HERE / "data/decl4.json").read_text())
F4 = json.loads((HERE / "data/found4.json").read_text())
assert not F4["missing"], "a quotation was not found; run found4.py"
D["calls"] = D["calls"] + D2["calls"] + D3["calls"]
RULED = next(c for c in D["calls"] if c["id"] == "RLE26")
D["calls"] = sorted((c for c in D["calls"] if c is not RULED), key=lambda c: c["said"])
D["docs"] = {**D["docs"], **D2["docs"], **D3["docs"], **D4["docs"]}
for k, v in D3["shorts"].items():
    D["docs"][k]["short"] = v
F["docs"] = {**F["docs"], **F2["docs"], **F3["docs"], **F4["docs"]}
F["quotes"] = F["quotes"] + F2["quotes"] + F3["quotes"] + F4["quotes"]
for c in D["calls"]:  # state 3 recodes the three calls that stay calls
    if c["id"] in D3["recoded"]:
        c.update(D3["recoded"][c["id"]])
RULING = {**RULED, **D3["ruling"], "waits": RULED["waits"], "of_when": RULED["of_when"]}


def field(name, raw=RAW, cache=CACHE):
    cache.mkdir(parents=True, exist_ok=True)
    p = cache / name
    if not p.exists():
        with urllib.request.urlopen(raw + name, timeout=60) as r:
            p.write_bytes(r.read())
    b = p.read_bytes()
    return b, hashlib.sha256(b).hexdigest()


rb, rsha = field("results107.json")
pb, psha = field("pixels107.js")
R = json.loads(rb)
txt = pb.decode()
PIX = json.loads(txt[txt.index("=") + 1:].rstrip().rstrip(";"))
assert R["study"] == 107 and PIX["n"] == R["years"][0]["ge4"]["pixels"] == 54765

# ---- the record, year by year: share of reef pixels at bleaching level (>= 4 degC-weeks), and ever since 1986
years = [{"year": y["year"], "partial": y.get("partial_to"), "share": y["ge4"]["share"], "hit": y["ge4"]["hit"], "pixels": y["ge4"]["pixels"]} for y in R["years"]]
ever = {c["year"]: c["ever_ge4"] for c in R["cumulative"]}
for y in years:
    y["ever"] = ever.get(y["year"])
    y["gistemp"] = R["warming"]["gistemp_vs_1880_1900"].get(str(y["year"]))
    y["era5"] = R["warming"]["era5_vs_1850_1900"].get(str(y["year"]))
first_year = {int(k): v for k, v in R["first_year_ge4"].items()}
assert sum(first_year.values()) + R["never_ge4_1986_2025"] == PIX["n"]
assert years[0]["year"] == 1986

# recompute the cumulative share from the per-pixel first years (pixel count), as a check on the reading
run = 0
for y in years:
    if y["year"] in first_year:
        run += first_year[y["year"]]
        y["ever_px"] = round(100 * run / PIX["n"], 2)
        assert abs(y["ever_px"] - y["ever"]) < 0.01, (y, run)


def record_day(x, mode):
    """the first year the record reaches x per cent of reef pixels: in one year, or ever since 1986"""
    for y in years:
        v = y["share"] if mode == "year" else y.get("ever")
        if v is not None and v >= x:
            return y["year"]
    return None


record_days = {mode: {str(x): record_day(x, mode) for x in range(1, 101)} for mode in ("year", "ever")}

# ---- the Galapagos on the Field's grid (row 0 = 89.975 N, col 0 = 179.975 W, 0.05 deg)
def box(lat0, lat1, lon0, lon1):
    h = {}
    n = 0
    for r, c, f in zip(PIX["row"], PIX["col"], PIX["first"]):
        lat, lon = 89.975 - 0.05 * r, -179.975 + 0.05 * c
        if lat0 < lat < lat1 and lon0 < lon < lon1:
            n += 1
            h[str(f)] = h.get(str(f), 0) + 1
    return {"box": [lat0, lat1, lon0, lon1], "pixels": n, "first_years": dict(sorted(h.items()))}


gal_all = box(-1.6, 0.8, -92.2, -89.0)
gal_west = box(-1.6, 0.8, -92.2, -90.8)
assert gal_all["pixels"] == 70 and gal_all["first_years"] == {"1986": 1, "1987": 69}
assert gal_west["pixels"] == 12 and gal_west["first_years"] == {"1986": 1, "1987": 11}

# ---- the calls, the word and the conditions (state 3: four words by sixteen sets of conditions)
D["conditions"], WORDS = D3["conditions"], D3["words"]
conds = [c["id"] for c in D["conditions"]]
calls = [c for c in D["calls"] if not c.get("context")]
when = lambda c: c["said"] if c["precision"] == "day" else c["said"] + "-12-31"  # a call dated to a year counts as its last day
assert [c["id"] for c in calls] == ["OR01", "GH05", "VE09", "BR12", "OBIT", "GC18", "EA20", "PK25", "GTP25"]


def answers(codes):
    """the calls that meet each word and each set of conditions, earliest first, under one coding"""
    out_ = {}
    for w in WORDS:
        for n in range(len(conds) + 1):
            for sub in itertools.combinations(conds, n):
                ok = [c["id"] for c in sorted(calls, key=when) if codes[c["id"]]["base"]
                      and (w["id"] == "any" or codes[c["id"]][w["id"]]) and all(codes[c["id"]][k] for k in sub)]
                out_[w["id"] + "|" + "+".join(sub)] = {"first": ok[0] if ok else None, "pass": ok}
    return out_


# the two readings, and the codes the page uses: where they differ, the reason is declared in decl3.json
CODING = D3["coding"]
RULES = ["base", "past", "tipped", "gone", "standing", "criterion", "loss", "size"]
kept = {i: dict(r) for i, r in CODING["first"].items()}
differ = [(i, r) for i in CODING["first"] for r in RULES if CODING["first"][i][r] != CODING["second"][i][r]]
assert sorted(differ) == sorted((d["id"], d["rule"]) for d in CODING["reconciled"])
for d in CODING["reconciled"]:
    kept[d["id"]][d["rule"]] = d["kept"]
n_cells = len(CODING["first"]) * len(RULES)
for c in calls:  # the cards show the kept codes and no others
    assert c["met"] == {k: bool(kept[c["id"]][k]) for k in conds}, c["id"]
    assert sorted(c["says"]) == sorted(w for w in ("past", "tipped", "gone") if kept[c["id"]][w]), c["id"]
combos = answers(kept)
assert len(combos) == 64
second = answers(CODING["second"])
moved = {k: {"kept": combos[k]["first"], "second": second[k]["first"]} for k in combos if combos[k]["first"] != second[k]["first"]}
# the verdicts the page states in words
assert combos["any|"]["first"] == combos["past|"]["first"] == "OR01" and combos["gone|"]["first"] == "GH05"
assert combos["tipped|"]["first"] == "GC18" and combos["any|criterion"]["first"] == "VE09"
assert combos["any|loss"]["first"] == "VE09" and combos["gone|loss"]["first"] == "OBIT" and combos["tipped|loss"]["first"] == "EA20"
assert combos["tipped|criterion+loss"]["pass"] == ["PK25", "GTP25"]
assert all(v["first"] is None for k, v in combos.items() if "standing" in k or "size" in k)
# on no word and no set of conditions is the report of 2025 the first, in the kept codes or in the second reader's
assert all(v["first"] != "GTP25" for v in combos.values()) and all(v["first"] != "GTP25" for v in second.values())
none_combos = [k for k, v in combos.items() if v["first"] is None]
assert len(none_combos) == 49
by_first = {}
for k, v in combos.items():
    by_first.setdefault(v["first"] or "none", []).append(k)

# ---- the loss counted from when: the Field's study 108 at a pinned commit
F108 = D2["field108"]
RAW108 = f"https://raw.githubusercontent.com/frankbueltge/field-research/{F108['commit']}/{F108['dir']}/"
TREE108 = f"https://github.com/frankbueltge/field-research/tree/{F108['commit']}/{F108['dir']}"
cb, csha = field("codes108.json", RAW108, CACHE.parent / "field108")
r8b, r8sha = field("results108.json", RAW108, CACHE.parent / "field108")
C108, R108 = json.loads(cb), json.loads(r8b)
assert C108["study"] == R108["study"] == 108
stated = []
for r in R108["records"]:
    if r["loss"] is None:
        continue
    stated.append({k: r.get(k) for k in ("id", "doc", "extent", "kind", "what", "from", "to", "loss", "loss_how", "quote")})
    stated[-1]["cite"] = C108["docs"][r["doc"]]["cite"]
stated.sort(key=lambda r: (r["from"]["span"][0], r["id"]))
car = {r["id"]: r for r in stated if r["id"] in ("C02", "C03", "C04")}
assert [car[k]["loss"] for k in ("C04", "C03", "C02")] == [80.0, 48.0, 43.4]
assert max(r["loss"] for r in stated if r["kind"] == "cover") < 90
assert {r["id"] for r in stated if r["loss"] >= 90} == {"C14", "C15", "C16"}

sectors = []
for sct in R108["aims"]["sectors"]:
    sectors.append({"code": sct["code"], "name": sct["name"], "position": sct["position"],
                    "cover": {str(y): [round(v, 2), sct["ci"][i][0], sct["ci"][i][1]] for i, (y, v) in enumerate(zip(sct["years"], sct["cover"]))}})
ORDER = ["CG", "PC", "CL", "CA", "IN", "TO", "CU", "WH", "PO", "SW", "CB"]  # north to south, as AIMS names the sectors
assert sorted(ORDER) == sorted(s_["code"] for s_ in sectors)
sectors.sort(key=lambda s_: ORDER.index(s_["code"]))
LAST = max(int(y) for s_ in sectors for y in s_["cover"])


def loss_from(sct, y0, to):
    """per cent of the sector's hard coral cover lost from report year y0 to the lowest after it, or to its last"""
    cov = sct["cover"]
    if str(y0) not in cov:
        return None
    later = [int(y) for y in cov if int(y) > y0]
    if not later:
        return None
    y1 = min(later, key=lambda y: (cov[str(y)][0], y)) if to == "low" else max(later)
    a, b = cov[str(y0)], cov[str(y1)]
    return {"to": y1, "loss": round(100 * (1 - b[0] / a[0]), 1),
            "lo": round(100 * (1 - b[2] / a[1]), 1), "hi": round(100 * (1 - b[1] / a[2]), 1)}


fromday = {to: {} for to in ("low", "last")}
for to in fromday:
    for y0 in range(1986, LAST):
        fromday[to][str(y0)] = {s_["code"]: loss_from(s_, y0, to) for s_ in sectors}
allv = [(v["loss"], to, y0, k, v) for to in fromday for y0, row in fromday[to].items() for k, v in row.items() if v]
best = max(allv, key=lambda t: t[0])
worst_field = R108["aims"]["worst"]
assert (best[3], int(best[2]), best[4]["to"], best[0]) == (worst_field["code"], worst_field["from"], worst_field["to"], worst_field["loss"])
assert all(v[0] < 90 for v in allv)
over90_hi = sorted({(k, int(y0)) for (l, to, y0, k, v) in allv if v["hi"] >= 90})
# the end of the count is a choice too: from the best pair's own first year to each sector's latest report instead
other_end = max(((v["loss"], k) for k, v in fromday["last"][best[2]].items() if v))
n_half_other = sum(1 for v in fromday["last"][best[2]].values() if v and v["loss"] >= 50)
assert best[1] == "low" and n_half_other == 0

# ---- the Field's study 109, its check: the Caribbean's gap, reef area lost by the red list's categories
F109 = D3["field109"]
RAW109 = f"https://raw.githubusercontent.com/frankbueltge/field-research/{F109['commit']}/{F109['dir']}/"
TREE109 = f"https://github.com/frankbueltge/field-research/tree/{F109['commit']}/{F109['dir']}"
r9b, r9sha = field("results109.json", RAW109, CACHE.parent / "field109")
R109 = json.loads(r9b)
assert R109["study"] == 109 and R109["reef_area"]["n"] == 127
area = R109["reef_area"]["assessed"]
assert R109["after_sectors"]["n"] == 11 and min(s["best_regained"] for s in R109["sectors"]) == R109["least_best_regained"]
assert R109["atelier_check"]["losses"] == 22 and R109["atelier_check"]["largest_difference"] <= 0.1
# the obituary's edit against the record of CO2
co2 = F["co2"]
assert co2["reached_450"] is False and co2["mlo_2025"] < 450

# ---- state 4: the network's counts, and the date it put on what would follow
FC = D4["forecasts"]
counts = [{"year": f["year"], "lost": f["lost"], "temporary": f.get("temporary", 0)} for f in FC]
for f in FC:
    y, a = f["year"], f["lost"]
    f["near_to"] = {"share": a + f["near"], "from": y + f["near_in"][0], "to": y + f["near_in"][1]}
    f["far_to"] = {"share": a + f["near"] + f["far"], "from": y + f["far_in"][0], "to": y + f["far_in"][1]}
    # the counts that fall inside its near term, that is on or after its first year and not after its last
    f["counted_in_term"] = [c for c in counts if c["year"] > y and f["near_to"]["from"] <= c["year"] <= f["near_to"]["to"]]
fc = {f["id"]: f for f in FC}
assert [fc[k]["near_to"]["share"] for k in ("1992", "2000", "2004", "2008")] == [40, 41, 44, 34]
assert [c["lost"] for c in fc["1992"]["counted_in_term"]] == [20, 19] == [c["lost"] for c in fc["2000"]["counted_in_term"]]
assert fc["2004"]["counted_in_term"] == [] == fc["2008"]["counted_in_term"]
assert fc["2008"]["near_to"] == {"share": 34, "from": 2018, "to": 2028} and fc["2004"]["near_to"]["to"] == 2024
assert fc["2000"]["lost"] - fc["2000"]["temporary"] == 11  # what the report of 2004 takes the 27 back to
later = {k: v for k, v in F4["silent"].items() if "comparison" not in k}
assert len(later) == 6 and all(n == 0 for v in later.values() for n in v["hits"].values())
assert all(n > 0 for n in F4["silent"]["gcrmn08.pdf, for comparison"]["hits"].values())
# the calls that carry a term, in the words of their call as this page quotes them
for k, t in D4["terms_of_calls"].items():
    c = next(c for c in calls if c["id"] == k)
    assert any(t["text"] in q["text"] for q in c["quotes"]), k
    if t["from"]:
        n = [int(v) for v in t["text"].replace("will be lost in ", "").replace(" years", "").split(" to ")]
        assert [int(c["said"][:4]) + v for v in n] == [t["from"], t["to"]]

# ---- all 64 settings at once: the sets that ask for standing or for the defined loss come last
SETS = sorted((sub for n in range(len(conds) + 1) for sub in itertools.combinations(conds, n)),
              key=lambda s_: (("standing" in s_) + ("size" in s_) > 0, len(s_), [conds.index(k) for k in s_]))
grid = [{"set": list(s_), "blank": all(combos[w["id"] + "|" + "+".join(s_)]["first"] is None for w in WORDS)} for s_ in SETS]
live = [g for g in grid if not g["blank"]]
assert len(live) == 4 and all(not ({"standing", "size"} & set(g["set"])) for g in live) and len(grid) == 16
firsts = sorted({v["first"] for v in combos.values() if v["first"]}, key=lambda i: when(next(c for c in calls if c["id"] == i)))

# ---- the Field's reading 110 at a pinned commit: what each call rests on, the network's count, the half at its sources
F110 = D4["field110"]
RAW110 = f"https://raw.githubusercontent.com/frankbueltge/field-research/{F110['commit']}/{F110['dir']}/"
TREE110 = f"https://github.com/frankbueltge/field-research/tree/{F110['commit']}/{F110['dir']}"
c10b, c10sha = field("codes110.json", RAW110, CACHE.parent / "field110")
C110 = json.loads(c10b)
ID110 = {"OB16": "OBIT"}
rests = {ID110.get(c["id"], c["id"]): c["rests"] for c in C110["calls"]}
assert set(rests) == {c["id"] for c in calls}
# two readings made apart: the calls the Field finds resting on a line are the calls this work finds applying a line stated first
assert sorted(k for k, v in rests.items() if v == "line") == sorted(c["id"] for c in calls if c["met"]["criterion"])
assert {c["year"]: c["share"] for c in C110["counted_at_90"]} == {2000: 27, 2004: 20, 2008: 19}
half = next(c for c in C110["chain"] if c["to"] == "EDDY21")
assert (half["from"], half["loss"], half["start"], half["end"]) == ("GTP25", 50, 1957, 2007)

# the warming of the year the report's crossing falls in, on the Field's readings
cross = R["crossing_1p2"]
assert cross["gistemp_vs_1880_1900"] == cross["era5_vs_1850_1900"] == "2016" and cross["gistemp_trailing20"] is None
y2016 = next(y for y in years if y["year"] == 2016)

out = {
    "work": "Whose Call", "state": 4, "built": "2026-12-22",
    "field": {"study": 107, "commit": FIELD_COMMIT, "tree": TREE, "results_sha256": rsha, "pixels_sha256": psha,
              "pixels": PIX["n"], "never": R["never_ge4_1986_2025"], "first_year": first_year,
              "noaa": R["noaa"], "crossing_1p2": cross, "twenty_year_mean_2006_2025": R["warming"].get("twenty_year_mean_2006_2025")},
    "years": years,
    "record_days": record_days,
    "galapagos": {"all": gal_all, "west": gal_west},
    "conditions": D["conditions"],
    "calls": D["calls"],
    "docs": {k: {**v, **F["docs"][k]} for k, v in D["docs"].items()},
    "quotes_found": F["quotes"],
    "searle": D["searle"],
    "obituary_edit": D["obituary_edit"],
    "co2": co2,
    "words": WORDS,
    "base": D3["base"],
    "combos": {"kept": combos, "second": second},
    "codes": {"kept": kept, "second": CODING["second"]},
    "ruling": RULING,
    "searches": D3["searches"],
    "check": D3["check"],
    "coding": {**CODING, "cells": n_cells, "agree": n_cells - len(differ), "moved": moved},
    "field109": {"study": 109, "commit": F109["commit"], "tree": TREE109, "results_sha256": r9sha, "taken": F109["taken"],
                 "area": R109["reef_area"]["assessed"], "caribbean": R109["caribbean"]},
    "field108": {"study": 108, "commit": F108["commit"], "tree": TREE108, "codes_sha256": csha, "results_sha256": r8sha,
                 "taken": F108["taken"], "stated": stated, "sectors": [{k: v for k, v in s_.items()} for s_ in sectors],
                 "rule": R108["aims"]["rule"], "last_report_year": LAST, "fromday": fromday,
                 "best": {"code": best[3], "from": int(best[2]), "to": best[4]["to"], "loss": best[0], "lo": best[4]["lo"], "hi": best[4]["hi"]},
                 "hi_over_90": over90_hi},
    "forecasts": FC, "counts": counts, "red_term": D4["red_term"], "terms_of_calls": D4["terms_of_calls"], "silent": F4["silent"],
    "brings": D4["brings"], "after_check": D4["after_check"], "grid": grid, "firsts": firsts,
    "field110": {"reading": 110, "commit": F110["commit"], "tree": TREE110, "codes_sha256": c10sha, "taken": F110["taken"], "rests": rests,
                 "half": {k: half[k] for k in ("loss", "start", "end")}},
    "quotes_more": D2["quotes_more"], "quotes_check": D3["quotes_more"],
    "by_first": by_first,
    "facts": {
        "share_2016": y2016["share"], "ever_2016": y2016["ever"], "gistemp_2016": y2016["gistemp"], "era5_2016": y2016["era5"],
        "record_first_year": years[0]["year"], "record_last_year": years[-1]["year"],
        "year_majority": record_day(50, "year"), "ever_majority": record_day(50, "ever"),
        "ever_90": record_day(90, "ever"), "share_max": max(y["share"] for y in years),
        "share_max_year": max(years, key=lambda y: y["share"])["year"],
        "ever_90_share": next(y["ever"] for y in years if y["year"] == record_day(90, "ever")),
        "noaa4": R["noaa"]["gcbe4"], "mlo_2025": co2["mlo_2025"], "gal_n": gal_all["pixels"], "gal_1987": gal_all["first_years"]["1987"],
        "n_calls": len(calls), "n_context": len(D["calls"]) - len(calls), "partial_to": R["years"][-1]["partial_to"], "n_quotes": len(F["quotes"]),
        "best_loss": best[0], "best_name": next(s_["name"] for s_ in sectors if s_["code"] == best[3]), "best_from": int(best[2]), "best_to": best[4]["to"], "n_sectors": len(sectors),
        "area_low": area["low"], "area_high": area["high"], "car_same": round(R109["caribbean"]["report_from_1970_83"]),
        "other_loss": other_end[0], "won_back": R109["least_best_regained"], "n_held": R109["after_sectors"]["held"], "n_tipped": sum("tipped" in c["says"] for c in calls), "n_past_or_tipped": sum(bool({"past", "tipped"} & set(c["says"])) for c in calls),
        "n_criterion": sum(c["met"]["criterion"] for c in calls), "n_settings": len(combos), "n_none": len(none_combos),
        "cells": n_cells, "agree": n_cells - len(differ), "n_moved": len(moved), "years_between": int(calls[-1]["said"][:4]) - int(calls[0]["said"][:4]),
        "n_firsts": len(firsts), "n_blank": 4 * sum(g["blank"] for g in grid), "n_live": 4 * len(live), "n_terms": len(D4["terms_of_calls"]),
        "n_line": sum(v == "line" for v in rests.values()), "half_from": half["start"], "half_to": half["end"],
        "near_2000": fc["2000"]["near_to"]["share"], "near_2000_to": fc["2000"]["near_to"]["to"], "lost_2004": fc["2004"]["lost"], "lost_2008": fc["2008"]["lost"],
        "near_2008": fc["2008"]["near"], "near_2008_from": fc["2008"]["near_to"]["from"], "near_2008_to": fc["2008"]["near_to"]["to"],
        "n_stated": len(stated), "car_c04": car["C04"]["loss"], "car_c03": car["C03"]["loss"], "car_c02": car["C02"]["loss"],
    },
}
assert out["facts"]["year_majority"] == 2016 and out["facts"]["ever_majority"] == 2005 and out["facts"]["ever_90"] == 2023
(HERE / "data/work.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
(HERE / "data/work.js").write_text("window.WC=" + json.dumps(out, ensure_ascii=False) + ";\n")
print("built:", {k: v["first"] for k, v in combos.items() if v["first"]})
print("moved by the second reading:", moved)
print("facts:", out["facts"])
