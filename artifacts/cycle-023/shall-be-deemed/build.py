#!/usr/bin/env python3
"""Shall Be Deemed: the record in five-day means, the terms it has already met, and what the same terms do in
oceans made up from it.

Usage: python3 build.py <moc_transports.nc>
The array's file is not committed; its sha256 is asserted. Writes data/work.json and data/data.js (the same
content, for the page). The page deals its own hundred-and-hundred oceans in the browser from the same rule and
the same generator; this script deals them too (page_check) so that check_page.mjs can compare the two.
"""
import datetime as dt, hashlib, json, sys
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
NC = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/tmp/src/moc.nc")
SHA = "ba135d9447a87c2bf5dcc8870e2cb73ff348c412fa1bc3501145e01c79788eed"
assert hashlib.sha256(NC.read_bytes()).hexdigest() == SHA, "another release of the record"

import netCDF4  # noqa: E402

D0 = dt.date(2004, 4, 2)          # first day with values
P = 5                             # days per step
PY = 73                           # steps per year of 365 days
YEARS_REC = 20
SPANS = [(2, "ten days"), (6, "thirty days"), (18, "ninety days"), (36, "six months"), (73, "a year"),
         (146, "two years"), (365, "five years"), (730, "ten years"), (1460, "twenty years"), (2190, "thirty years"),
         (2920, "forty years")]
END = 2200


def daily(var):
    d = netCDF4.Dataset(NC)
    v = np.ma.filled(d.variables[var][:].astype(float), np.nan)
    v[v < -1000] = np.nan
    t = np.floor(np.asarray(d.variables["time"][:]) + 1e-6).astype(int)   # days since 2004-04-01
    n = t.max() + 1
    s, c = np.zeros(n), np.zeros(n)
    ok = ~np.isnan(v)
    np.add.at(s, t[ok], v[ok]); np.add.at(c, t[ok], 1)
    y = np.where(c > 0, s / np.maximum(c, 1), np.nan)[1:]     # from 2 April 2004
    assert len(y) == YEARS_REC * PY * P, len(y)
    miss = np.isnan(y)
    i = np.arange(len(y))
    y[miss] = np.interp(i[miss], i[~miss], y[~miss])
    return y, int(miss.sum())


moc, missing = daily("moc_mar_hc10")
ek, _ = daily("t_ek10")
rec = np.round(moc.reshape(-1, P).mean(1), 2)          # what is committed, and what everything below rests on
ekp = ek.reshape(-1, P).mean(1)
MEAN = round(float(rec.mean()), 2)
day = lambda k: D0 + dt.timedelta(int(k) * P)          # first day of step k
last_day = lambda k: D0 + dt.timedelta(int(k) * P + P - 1)
fmt = lambda d: f"{d.day} {d.strftime('%B %Y')}"


def run(x, n):
    c = np.concatenate([[0.0], np.cumsum(x, dtype=float)])
    return (c[n:] - c[:-n]) / n


# 1. the frontier: the deepest reduction the record holds over each span
frontier = []
for n, name in SPANS:
    if n > len(rec):
        frontier.append({"steps": n, "name": name, "lowest": None}); continue
    m = run(rec, n); k = int(m.argmin())
    frontier.append({"steps": n, "name": name, "lowest": round(float(m[k]), 2), "cut": round(100 * (1 - m[k] / MEAN), 1),
                     "from": fmt(day(k)), "to": fmt(last_day(k + n - 1))})


def met(cut, n):
    line = MEAN * (1 - cut / 100)
    if n > len(rec):
        return None
    h = np.where(run(rec, n) <= line + 1e-9)[0]
    return None if not len(h) else {"first": fmt(last_day(h[0] + n - 1)), "k": int(h[0] + n - 1), "times": int(len(h))}


cut_of = lambda sv: 100 * (1 - sv / MEAN)
lines = {str(sv): {"cut": round(cut_of(sv), 1), "met": {name: met(cut_of(sv), n) for n, name in SPANS}} for sv in (6, 5)}

# 2. oceans made up. A year of the future is one of the record's twenty years, drawn anew each time.
MASK = 0xFFFFFFFF


def mulberry(a):
    """The page's generator, step for step."""
    a &= MASK
    def r():
        nonlocal a
        a = (a + 0x6D2B79F5) & MASK
        t = ((a ^ (a >> 15)) * (a | 1)) & MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & MASK)) & MASK
        return ((t ^ (t >> 14)) & MASK) / 4294967296
    return r


FY = END - 2024                                        # years dealt, from April 2024
START = 2004.25                                        # April 2004, in years
T0, LO, HI = 2065, 2037, 2109                          # the corrected estimate and its 95 per cent interval
FALL, WEAK = (50, 100), (3, 6)                         # years a shutdown takes; Sv it ends at


def onset(r):
    """A year drawn from the published interval, read as two half-normals joined at 2065."""
    while True:
        u, v = r(), r()
        z = np.sqrt(-2 * np.log(1 - u)) * np.cos(2 * np.pi * v)
        t = T0 + z * ((HI - T0) / 1.96 if z > 0 else (T0 - LO) / 1.96)
        if t > 2024.25:
            return t


REC = rec.reshape(YEARS_REC, PY)
YM = REC.mean(1)                                       # the twenty yearly means, April to March
YSD = round(float(YM.std(ddof=1)), 2)
SHAPE = REC - YM[:, None]                              # each year's own course about its own mean


def normal(r):
    u, v = r(), r()
    return np.sqrt(-2 * np.log(1 - u)) * np.cos(2 * np.pi * v)


def deal(r, falls, keep=0.0, plain=False):
    """One ocean, April 2024 to April 2200. Every year takes the course of one of the measured twenty about a mean
    of its own, drawn as wide as the measured yearly means are spread (YSD). keep: how much of a year's offset the
    next one keeps. plain: the measured years as they were, offsets and all, in a new order."""
    x, o = np.empty((FY, PY)), 0.0
    for y in range(FY):
        k = int(r() * YEARS_REC)
        if plain:
            x[y] = REC[k]; continue
        z = normal(r)
        o = z if y == 0 else keep * o + np.sqrt(1 - keep * keep) * z
        x[y] = MEAN + YSD * o + SHAPE[k]
    x = x.reshape(-1)
    if not falls:
        return x, None
    t0 = onset(r); dur = FALL[0] + r() * (FALL[1] - FALL[0]); end = WEAK[0] + r() * (WEAK[1] - WEAK[0])
    t = START + YEARS_REC + (np.arange(len(x)) + 0.5) / PY
    return x - (MEAN - end) * np.clip((t - t0) / dur, 0, 1), t0


def verdicts(oceans, cuts, spans):
    """For every ocean, cut and span: the year in which the terms are first met after the record ends (or inf)."""
    out = np.full((len(oceans), len(cuts), len(spans)), np.inf)
    L = np.array([MEAN * (1 - c / 100) for c in cuts])
    n0 = len(rec)
    for i, x in enumerate(oceans):
        c = np.concatenate([[0.0], np.cumsum(np.concatenate([rec, x]))])
        for j, n in enumerate(spans):
            e = np.arange(max(n0 + 1, n), len(c))              # windows ending after the record does
            m = np.minimum.accumulate((c[e] - c[e - n]) / n)
            k = np.searchsorted(-m, -L - 1e-9)                 # first index with m <= L
            hit = k < len(m)
            out[i, hit, j] = START + e[k[hit]] / PY
    return out


CUTS = list(range(5, 135, 5))
steps = [n for n, _ in SPANS]
N = 1000


def experiment(seed, **how):
    r = mulberry(seed)
    flat = [deal(r, False, **how)[0] for _ in range(N)]
    fall = [deal(r, True, **how) for _ in range(N)]
    t0 = np.array([t for _, t in fall])
    return verdicts(flat, CUTS, steps), verdicts([x for x, _ in fall], CUTS, steps), t0


def table(A, B, t0, until):
    f = (A <= until).mean(0) * 100
    early = (B < t0[:, None, None]).mean(0) * 100
    good = (B >= t0[:, None, None]) & (B <= END)
    wait = np.full(B.shape[1:], np.nan)
    for a in range(B.shape[1]):
        for b in range(B.shape[2]):
            w = np.where(np.isfinite(B[:, a, b]), B[:, a, b] - t0, np.inf)
            m = np.median(w)
            wait[a, b] = m if np.isfinite(m) else np.nan
    never = (B > until).mean(0) * 100
    return f, early, wait, never


def back(cut, n):
    """After the terms were first met: the first day the mean over the same span stood at the record's mean again."""
    g = met(cut, n)
    if not g:
        return None
    m = run(rec, n)
    h = np.where(m[g["k"] - n + 1:] >= MEAN - 1e-9)[0]
    return fmt(last_day(g["k"] + h[0])) if len(h) else None


def page(seed=23, n=100):
    """The hundred and hundred the page deals, in its order."""
    r = mulberry(seed)
    flat = [deal(r, False)[0] for _ in range(n)]
    fall = [deal(r, True) for _ in range(n)]
    return flat, [x for x, _ in fall], np.array([t for _, t in fall])


# 3. who holds the count, and what silence is deemed to say. Each side is taken to look to its own purse and nothing else:
# the side that pays stops the count just before the terms are met, unless silence is a yes; the side that waits stops it
# at once, if silence is a yes; a third party counts while its money lasts, and if that is until END its count never stops.
NOW = START + YEARS_REC
HOLD, QUIET = ("third", "pays", "waits"), ("nil", "no", "yes")


def outcome(v, hold, quiet, until):
    """v: the year in which the terms are first met if somebody counts to 2200, or inf. Returns the year of the
    verdict (or inf), what brings it, and the year in which the count stops (or inf)."""
    inf = np.inf
    if hold == "third" and until < END:
        return (v, "terms", until) if v <= until else (until, "silence", until) if quiet == "yes" else (inf, None, until)
    if hold == "pays" and quiet != "yes":
        return inf, None, v
    if hold == "waits" and quiet == "yes":
        return NOW, "silence", NOW
    return v, "terms" if v <= END else None, inf


def nine(cut, n, until):
    """Every holder against every meaning of silence, on the hundred and hundred oceans of the page."""
    flat, fall, t0 = page()
    A, B = verdicts(flat, [cut], [n])[:, 0, 0], verdicts(fall, [cut], [n])[:, 0, 0]
    out = []
    for h in HOLD:
        for q in QUIET:
            a, b = ([outcome(v, h, q, until) for v in V] for V in (A, B))
            n_of = lambda hits: int(sum(hits))
            out.append({"hold": h, "quiet": q, "none_coming": n_of(o[0] <= END for o in a), "begins": n_of(o[0] <= END for o in b),
                        "begins_after": n_of(o[0] <= END and o[0] >= t for o, t in zip(b, t0)),
                        "misread": n_of(o[1] == "terms" for o in a) + n_of(o[1] == "terms" and o[0] < t for o, t in zip(b, t0)),
                        "stopped_none": n_of(o[2] <= END < o[0] for o in a), "stopped_begins": n_of(o[2] <= END < o[0] for o in b),
                        "same": len({float(o[0]) for o in a + b}) == 1})
    return {"cut": cut, "steps": n, "until": until, "cells": out}


SETTINGS = [(cut_of(6), 2, 2109), (cut_of(6), 6, 2109), (cut_of(6), 18, 2109), (cut_of(6), 2920, 2109), (cut_of(5), 2, 2109),
            (cut_of(5), 73, 2150), (100, 2, 2109), (30, 73, 2109), (25, 73, 2109), (20, 365, 2109), (15, 730, 2060),
            (cut_of(6), 2, 2027), (40, 18, 2200), (10, 146, 2045)]
SETTINGS = [(*s, "third", "nil") for s in SETTINGS] + [
    (15, 365, 2027, "third", "yes"), (15, 365, 2109, "third", "no"), (15, 365, 2109, "pays", "nil"), (15, 365, 2109, "pays", "yes"),
    (cut_of(6), 2, 2109, "pays", "no"), (15, 365, 2109, "waits", "yes"), (15, 365, 2109, "waits", "no"), (100, 2, 2109, "waits", "nil"),
    (15, 365, 2200, "third", "yes"), (15, 365, 2200, "third", "nil")]


def readouts():
    flat, fall, t0 = page()
    out = []
    for cut, n, until, hold, quiet in SETTINGS:
        A, B = verdicts(flat, [cut], [n])[:, 0, 0], verdicts(fall, [cut], [n])[:, 0, 0]
        A, B = (np.array([outcome(v, hold, quiet, until)[0] for v in V]) for V in (A, B))
        a, b = A <= END, B <= END
        w = np.where(b & (B >= t0), B - t0, np.nan)
        out.append({"cut": cut, "steps": n, "until": until, "hold": hold, "quiet": quiet, "none_coming": int(a.sum()), "before": int((b & (B < t0)).sum()),
                    "after": int((b & (B >= t0)).sum()), "not": int((~b).sum()), "begun_not": int((~b & (t0 <= (until if hold == "third" else END))).sum()),
                    "wait": None if np.isnan(w).all() else round(float(np.nanmedian(w)), 1), "met": met(cut, n), "back": back(cut, n),
                    "same": len({float(v) for v in A} | {float(v) for v in B}) == 1})
    return out, [round(float(t), 1) for t in np.sort(t0)]


def stops():
    """The spells in which the published half-daily values stand at zero or below (the Studio's list, reckoned again)."""
    d = netCDF4.Dataset(NC)
    m, e = (np.ma.filled(d.variables[v][:].astype(float), np.nan) for v in ("moc_mar_hc10", "t_ek10"))
    t = np.asarray(d.variables["time"][:])
    ok = m > -1000
    m, e, t = m[ok], e[ok], t[ok]
    low = np.concatenate([[0], (m <= 0).astype(int), [0]]); a, b = np.where(np.diff(low) == 1)[0], np.where(np.diff(low) == -1)[0]
    when = lambda i: fmt(D0 - dt.timedelta(1) + dt.timedelta(int(t[i])))
    return [{"from": when(i), "to": when(j - 1), "days": round((j - i) / 2, 1), "low": round(float(m[i:j].min()), 1),
             "low_by": round(float(m.mean() - m[i:j].mean()), 1), "wind_by": round(float(e.mean() - e[i:j].mean()), 1)} for i, j in zip(a, b)]


def wind_share(k, n):
    """Of a low, how much is the direct push of the wind (the published Ekman part), against the record's means."""
    d = rec[k - n + 1:k + 1].mean() - MEAN
    e = ekp[k - n + 1:k + 1].mean() - ekp.mean()
    return {"low_by": round(float(-d), 1), "wind_by": round(float(-e), 1), "share": round(float(100 * e / d))}


clean = lambda g, d=1: [[None if not np.isfinite(v) else round(float(v), d) for v in row] for row in g]

if __name__ == "__main__":
    A, B, t0 = experiment(23)
    f, early, wait, never = table(A, B, t0, HI)
    alt = {}
    for name, how in (("kept", {"keep": .5}), ("as_measured", {"plain": True})):
        A2, B2, t2 = experiment(23, **how)
        g = table(A2, B2, t2, HI)
        alt[name] = {"false": clean(g[0]), "wait": clean(g[2])}
    # the quickest terms, per span, that bring a false verdict by 2109 in fewer than one ocean in a hundred
    quick = []
    for b, (n, name) in enumerate(SPANS):
        ok = [a for a in range(len(CUTS)) if f[a, b] < 1]
        if ok:
            a = ok[0]
            quick.append({"steps": n, "name": name, "cut": CUTS[a], "false": round(float(f[a, b]), 1),
                          "wait": None if np.isnan(wait[a, b]) else round(float(wait[a, b]))})
    k = np.array([[np.nan if v is None else v for v in row] for row in alt["kept"]["false"]])
    kw = [next((alt["kept"]["wait"][a][b] for a in range(len(CUTS)) if k[a, b] < 1), None) for b in range(len(SPANS))]
    dy = YM - YM.mean()
    ro, onsets = readouts()
    dmoc = moc
    W = {
        "about": "Shall Be Deemed, data. Record: RAPID-MOCHA-WBTS v2024.1a, maximum overturning at 26.5 N, five-day means in Sv from 2 April 2004.",
        "sha256": SHA, "steps_per_year": PY, "step_days": P, "start": D0.isoformat(), "start_year": START, "missing_days": missing,
        "mean": MEAN, "ysd": YSD, "record": [float(v) for v in rec],
        "spans": [{"steps": n, "name": name} for n, name in SPANS], "frontier": frontier, "lines": lines,
        "model": {"T0": T0, "LO": LO, "HI": HI, "FALL": FALL, "WEAK": WEAK, "END": END, "seed": 23, "N": N},
        "cuts": CUTS, "grid": {"false": clean(f), "wait": clean(wait, 2), "never": clean(never)}, "alt": alt, "quick": quick,
        "facts": {
            "days_below_zero": int((dmoc < 0).sum()), "days_below_6": int((dmoc < 6).sum()), "days_below_5": int((dmoc < 5).sum()),
            "lowest_day": round(float(dmoc.min()), 1), "lowest_day_on": fmt(D0 + dt.timedelta(int(dmoc.argmin()))),
            "first_day_below_5": fmt(D0 + dt.timedelta(int(np.argmax(dmoc < 5)))),
            "days": len(dmoc), "last_day": fmt(D0 + dt.timedelta(len(dmoc) - 1)),
            "quickest_clean_wait": min(q["wait"] for q in quick if q["wait"] is not None),
            "quickest_clean_wait_kept": round(min(v for v in kw if v is not None)),
            "yearly_carry_over": round(float((dy[1:] * dy[:-1]).sum() / (dy * dy).sum()), 2),
            "forty_year_first": fmt(D0 + dt.timedelta(2920 * P - 1)),
            "wind_2009": wind_share(met(cut_of(6), 2)["k"], 2), "wind_30": wind_share(int(run(rec, 6).argmin()) + 5, 6),
            "stops": stops(), "christmas_mean": round(float(rec[met(cut_of(6), 2)["k"] - 1:met(cut_of(6), 2)["k"] + 1].mean()), 2)},
        "page_check": ro, "page_onsets": onsets, "nine": {"safe": nine(15, 365, HI), "named": nine(cut_of(6), 2, HI), "paid": nine(15, 365, END)},
    }
    (HERE / "data").mkdir(exist_ok=True)
    decl = HERE / "data/decl.json"
    if decl.exists():
        W["forms"] = json.loads(decl.read_text())
        rows = [s for s in W["forms"]["statements"] if s["kind"] != "comparison"]
        W["blanks"] = {k: sum(1 for s in rows if s["fields"][k]) for k in W["forms"]["blanks_order"]}
        W["blanks"]["n"] = len(rows)
    (HERE / "data/work.json").write_text(json.dumps(W, ensure_ascii=False, separators=(",", ":")))
    (HERE / "data/data.js").write_text("window.WORK=" + json.dumps(W, ensure_ascii=False, separators=(",", ":")) + ";\n")
    # what the page and the records assert
    assert lines["6"]["met"]["ten days"]["first"] == "26 December 2009" and lines["6"]["met"]["ninety days"] is None
    if "forms" in W:
        pr = next(s for s in W["forms"]["statements"] if s["id"] == "PR26")
        assert W["facts"]["first_day_below_5"] in pr["aside"]["v"]
    # the corners in which the ocean has dropped out of the sentence, and the ones in which it has not
    for t in W["nine"].values():
        c = {(x["hold"], x["quiet"]): x for x in t["cells"]}
        assert all(c[k]["same"] for k in (("pays", "nil"), ("pays", "no"), ("waits", "yes")))
        assert not any(c[k]["same"] for k in (("pays", "yes"), ("waits", "nil"), ("waits", "no")))
    print(json.dumps({k: W[k] for k in ("mean", "facts", "nine")}, ensure_ascii=False))
    print({k: W.get("blanks", {}).get(k) for k in (W.get("blanks") or {})})
