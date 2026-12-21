#!/usr/bin/env python3
"""Whose Call: build the data the page draws, and assert every verdict it states.

Usage: python3 build.py [cache dir]
Reads data/decl.json (the calls, hand-coded), data/found.json (written by found.py) and the Field's study 107 at a
pinned commit (results107.json, pixels107.js), fetched into the cache dir if absent and checked by sha256.
State 2 (2026-12-21) adds data/decl2.json and data/found2.json (found2.py): a call of 2012, the call's word as a
switch, and the Field's study 108 at a pinned commit (codes108.json, results108.json) for the loss counted from when.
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
D["calls"] = sorted(D["calls"] + D2["calls"], key=lambda c: c["said"])
D["docs"] = {**D["docs"], **D2["docs"]}
F["docs"] = {**F["docs"], **F2["docs"]}
F["quotes"] = F["quotes"] + F2["quotes"]
WORD = D2["word"]
for c in D["calls"]:
    if not c.get("context"):
        c["says"] = WORD["of"][c["id"]]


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
years = [{"year": y["year"], "share": y["ge4"]["share"], "hit": y["ge4"]["hit"], "pixels": y["ge4"]["pixels"]} for y in R["years"]]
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

# ---- the calls, the word and the conditions (state 2: the word is a switch, 2 x 16 sets)
conds = [c["id"] for c in D["conditions"]]
calls = [c for c in D["calls"] if not c.get("context")]
WORDS = {"past": {"past", "gone"}, "gone": {"gone"}}
combos = {}
for w, allowed in WORDS.items():
    for n in range(len(conds) + 1):
        for sub in itertools.combinations(conds, n):
            ok = sorted((c for c in calls if c["says"] in allowed and all(c["met"][k] for k in sub)), key=lambda c: c["said"])
            combos[w + "|" + "+".join(sub)] = {"first": ok[0]["id"] if ok else None, "pass": [c["id"] for c in ok]}
assert len(combos) == 32
# the verdicts the page states in words
assert combos["past|"]["first"] == "BR12" and combos["gone|"]["first"] == "OBIT"
assert combos["past|criterion"]["first"] == "GTP25" and combos["gone|criterion"]["first"] == "RLE26"
assert combos["past|standing"]["first"] == combos["past|loss"]["first"] == "RLE26"
assert combos["past|whole"]["first"] == "BR12" and combos["gone|whole"]["first"] == "OBIT"
assert combos["past|standing+criterion+loss+whole"]["first"] is None
none_combos = [k for k, v in combos.items() if v["first"] is None]
assert len(none_combos) == 13 and combos["gone|criterion+whole"]["first"] is None
assert all("whole" in k for k in none_combos)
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
# the obituary's edit against the record of CO2
co2 = F["co2"]
assert co2["reached_450"] is False and co2["mlo_2025"] < 450

# the warming of the year the report's crossing falls in, on the Field's readings
cross = R["crossing_1p2"]
assert cross["gistemp_vs_1880_1900"] == cross["era5_vs_1850_1900"] == "2016" and cross["gistemp_trailing20"] is None
y2016 = next(y for y in years if y["year"] == 2016)

out = {
    "work": "Whose Call", "state": 2, "built": "2026-12-21",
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
    "word": WORD,
    "combos": combos,
    "field108": {"study": 108, "commit": F108["commit"], "tree": TREE108, "codes_sha256": csha, "results_sha256": r8sha,
                 "taken": F108["taken"], "stated": stated, "sectors": [{k: v for k, v in s_.items()} for s_ in sectors],
                 "rule": R108["aims"]["rule"], "last_report_year": LAST, "fromday": fromday,
                 "best": {"code": best[3], "from": int(best[2]), "to": best[4]["to"], "loss": best[0], "lo": best[4]["lo"], "hi": best[4]["hi"]},
                 "hi_over_90": over90_hi},
    "quotes_more": D2["quotes_more"],
    "by_first": by_first,
    "facts": {
        "share_2016": y2016["share"], "ever_2016": y2016["ever"], "gistemp_2016": y2016["gistemp"], "era5_2016": y2016["era5"],
        "record_first_year": years[0]["year"], "record_last_year": years[-1]["year"],
        "year_majority": record_day(50, "year"), "ever_majority": record_day(50, "ever"),
        "ever_90": record_day(90, "ever"), "share_max": max(y["share"] for y in years),
        "share_max_year": max(years, key=lambda y: y["share"])["year"],
        "ever_90_share": next(y["ever"] for y in years if y["year"] == record_day(90, "ever")),
        "noaa4": R["noaa"]["gcbe4"], "mlo_2025": co2["mlo_2025"], "gal_n": gal_all["pixels"], "gal_1987": gal_all["first_years"]["1987"],
        "n_calls": len(calls), "n_context": len(D["calls"]) - len(calls), "n_quotes": len(F["quotes"]),
        "best_loss": best[0], "best_name": next(s_["name"] for s_ in sectors if s_["code"] == best[3]), "best_from": int(best[2]), "best_to": best[4]["to"], "n_sectors": len(sectors),
        "n_stated": len(stated), "car_c04": car["C04"]["loss"], "car_c03": car["C03"]["loss"], "car_c02": car["C02"]["loss"],
    },
}
assert out["facts"]["year_majority"] == 2016 and out["facts"]["ever_majority"] == 2005 and out["facts"]["ever_90"] == 2023
(HERE / "data/work.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
(HERE / "data/work.js").write_text("window.WC=" + json.dumps(out, ensure_ascii=False) + ";\n")
print("built:", {k: v["first"] for k, v in combos.items()})
print("facts:", out["facts"])
