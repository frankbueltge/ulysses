#!/usr/bin/env python3
"""Shall Be Deemed: the record in five-day means, the terms it has already met, and what the same terms do in
oceans made up from it.

Usage: python3 build.py <moc_transports.nc>
The array's file is not committed; its sha256 is asserted. Writes data/work.json and data/data.js (the same
content, for the page). data/releases.json holds the days on which the record was told. The page deals its own hundred-and-hundred oceans in the browser from the same rule and
the same generator; this script deals them too (page_check) so that check_page.mjs can compare the two.
"""
import datetime as dt, hashlib, json, sys
from concurrent.futures import ProcessPoolExecutor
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


# what the flow does where no collapse is coming (state 3; until then every ocean stayed as measured)
WORLDS = ("level", "weak", "both")                     # stays as measured; weakens; weakens and swings
WEAKEN, WEAK_BY = (.24, .39), 2100                     # IPCC AR6 WG1 ch. 9: 24 % (SSP1-2.6) to 39 % (SSP5-8.5) by 2100
SWING, PERIOD = 2, 60                                  # Sv either way (Chapman et al., on Fraser and Cunningham); the years are assumed
NOW = START + YEARS_REC
T = NOW + (np.arange(FY * PY) + 0.5) / PY              # the middle of every step to come


def slow(rr, world, share=None):
    """The slow course of one ocean, to be added to its mean. It has a generator of its own, so that the same ocean,
    with the same years and the same collapse, is dealt in every world."""
    u, v = rr(), rr()
    if world == "level":
        return np.zeros(len(T))
    s = WEAKEN[0] + u * (WEAKEN[1] - WEAKEN[0]) if share is None else share
    down = -MEAN * s * np.clip((T - NOW) / (WEAK_BY - NOW), 0, 1)
    return down + SWING * np.sin(2 * np.pi * ((T - NOW) / PERIOD + v)) if world == "both" else down


def deal(r, rr, falls, world="weak", keep=0.0, share=None):
    """One ocean, April 2024 to April 2200. Every year takes the course of one of the measured twenty about a mean
    of its own, drawn as wide as the measured yearly means are spread (YSD), and the whole follows the slow course of
    its world. keep: how much of a year's offset the next one keeps. share: the weakening, the same for all."""
    x, o, lv = np.empty((FY, PY)), 0.0, slow(rr, world, share)
    for y in range(FY):
        k = int(r() * YEARS_REC)
        z = normal(r)
        o = z if y == 0 else keep * o + np.sqrt(1 - keep * keep) * z
        x[y] = MEAN + YSD * o + SHAPE[k]
    x = x.reshape(-1) + lv
    if not falls:
        return x, None
    t0 = onset(r); dur = FALL[0] + r() * (FALL[1] - FALL[0]); end = WEAK[0] + r() * (WEAK[1] - WEAK[0])
    return x - (MEAN + lv - end) * np.clip((T - t0) / dur, 0, 1), t0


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
N, SEED = 1000, 23


def unbroken(x, k):
    """The year in which the five-day means have stood at zero or below k times running, or inf."""
    c = np.concatenate([[0], np.cumsum(x <= 0)]); h = c[k:] - c[:-k] == k
    return NOW + (int(h.argmax()) + k) / PY if h.any() else np.inf


def experiment(how):
    """A thousand oceans without a collapse and a thousand with one, under one way of dealing."""
    r, rr = mulberry(SEED), mulberry(SEED + 1)
    flat = [deal(r, rr, False, **how)[0] for _ in range(N)]
    fall = [deal(r, rr, True, **how) for _ in range(N)]
    t0 = np.array([t for _, t in fall])
    cuts = CUTS + [cut_of(6)]
    f, _, wait, never = table(verdicts(flat, cuts, steps), verdicts([x for x, _ in fall], cuts, steps), t0, HI)
    # the Studio's test for the end, a silence of twenty days, on these oceans: false alarms, wait, and whether the flow came back
    k = 4; ends = np.array([unbroken(x, k) for x, _ in fall]); some = np.isfinite(ends)
    back = np.mean([(x[int(round((e - NOW) * PY)):] > 0).any() for (x, _), e in zip(fall, ends) if np.isfinite(e)])
    silence = {"days": k * P, "false": round(float(100 * np.mean([unbroken(x, k) <= HI for x in flat])), 1),
               "ever": round(float(100 * some.mean()), 1), "wait": round(float(np.median(ends - t0))), "came_back": round(float(100 * back), 1)}
    return {"false": f, "wait": wait, "never": never, "silence": silence}


def table(A, B, t0, until):
    """Shares of a hundred: false verdicts by `until`, verdicts before the beginning, none by `until`; and the wait."""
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


PAGES = {}


def page(world, n=100):
    """The hundred and hundred the page deals, in its order."""
    if world not in PAGES:
        r, rr = mulberry(SEED), mulberry(SEED + 1)
        flat = [deal(r, rr, False, world)[0] for _ in range(n)]
        fall = [deal(r, rr, True, world) for _ in range(n)]
        PAGES[world] = flat, [x for x, _ in fall], np.array([t for _, t in fall])
    return PAGES[world]


# 3. who holds the count, and what silence is deemed to say. Each side is taken to look to its own purse and nothing else:
# the side that pays stops the count just before the terms are met, unless silence is a yes; the side that waits stops it
# at once, if silence is a yes; a third party counts while its money lasts, and if that is until END its count never stops.
HOLD, QUIET = ("third", "pays", "waits"), ("nil", "no", "yes")


def hushed(x, cut, n, stop):
    """The year in which the terms are met if every step from `stop` on is a step without flow (state 4), or inf."""
    c = np.concatenate([[0.0], np.cumsum(np.concatenate([rec, x]))]); e = np.arange(max(len(rec) + 1, n), len(c))
    h = (c[np.minimum(e, stop)] - c[e - n]) / n <= MEAN * (1 - cut / 100) + 1e-9
    return START + float(e[h.argmax()]) / PY if h.any() else np.inf


step_of = lambda year: int(np.floor((year - START) * PY + 1e-9))


def outcome(v, hold, quiet, until, x=None, terms=None):
    """v: the year in which the terms are first met if somebody counts to 2200, or inf. Returns the year of the
    verdict (or inf), what brings it, and the year in which the count stops (or inf). quiet = "zero" is the clause this
    work ends on: a day that is not counted is a day without flow. Then the side that pays gains nothing by stopping."""
    inf = np.inf
    if quiet == "zero":
        if hold == "pays" or (hold == "third" and until >= END):
            return v, "terms" if v <= END else None, inf
        stop = until if hold == "third" else NOW
        if v <= stop:
            return v, "terms", stop
        q = hushed(x, *terms, step_of(stop))
        return q, "silence" if q <= END else None, stop
    if hold == "third" and until < END:
        return (v, "terms", until) if v <= until else (until, "silence", until) if quiet == "yes" else (inf, None, until)
    if hold == "pays" and quiet != "yes":
        return inf, None, v
    if hold == "waits" and quiet == "yes":
        return NOW, "silence", NOW
    return v, "terms" if v <= END else None, inf


def nine(cut, n, until, world):
    """Every holder against every meaning of silence, on the hundred and hundred oceans of the page."""
    flat, fall, t0 = page(world)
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
    return {"cut": cut, "steps": n, "until": until, "world": world, "cells": out}


SAFE = (45, 730)                                       # the quickest terms that mere weakening does not meet (asserted below)
WAS = (15, 365)                                        # what states 1 and 2 called safe
OLD, TEN = (*WAS, 2109, "third", "nil"), (*SAFE, 2109, "third", "nil")
SETTINGS = [(cut_of(6), 2, 2109), (cut_of(6), 6, 2109), (cut_of(6), 18, 2109), (cut_of(6), 730, 2109), (cut_of(6), 2920, 2109),
            (cut_of(5), 2, 2109), (100, 2, 2109), (30, 73, 2109), (15, 730, 2060), (cut_of(6), 2, 2027), (40, 18, 2200), (10, 146, 2045)]
SETTINGS = [(*s, "third", "nil", "weak") for s in SETTINGS] + [(*OLD, w) for w in WORLDS] + [(*TEN, w) for w in WORLDS] + [
    (*SAFE, 2027, "third", "yes", "weak"), (*SAFE, 2109, "third", "no", "weak"), (*SAFE, 2109, "pays", "nil", "weak"),
    (*SAFE, 2109, "pays", "yes", "weak"), (*SAFE, 2109, "pays", "yes", "both"), (cut_of(6), 2, 2109, "pays", "no", "level"),
    (*SAFE, 2109, "waits", "yes", "weak"), (*SAFE, 2109, "waits", "no", "weak"), (100, 2, 2109, "waits", "nil", "both"),
    (*SAFE, 2200, "third", "yes", "weak"), (*SAFE, 2200, "third", "nil", "level"),
    (cut_of(6), 730, 2109, "pays", "zero", "weak"), (cut_of(6), 730, 2027, "third", "zero", "weak"), (cut_of(6), 730, 2109, "third", "zero", "both"),
    (*SAFE, 2027, "third", "zero", "weak"), (*SAFE, 2109, "waits", "zero", "level"), (*SAFE, 2200, "third", "zero", "weak")]


def readouts():
    out = []
    for cut, n, until, hold, quiet, world in SETTINGS:
        flat, fall, t0 = page(world)
        A, B = verdicts(flat, [cut], [n])[:, 0, 0], verdicts(fall, [cut], [n])[:, 0, 0]
        A, B = (np.array([outcome(v, hold, quiet, until, x, (cut, n))[0] for v, x in zip(V, os)]) for V, os in ((A, flat), (B, fall)))
        a, b = A <= END, B <= END
        w = np.where(b & (B >= t0), B - t0, np.nan)
        out.append({"cut": cut, "steps": n, "until": until, "hold": hold, "quiet": quiet, "world": world, "none_coming": int(a.sum()), "before": int((b & (B < t0)).sum()),
                    "after": int((b & (B >= t0)).sum()), "not": int((~b).sum()), "begun_not": int((~b & (t0 <= (until if hold == "third" else END))).sum()),
                    "wait": None if np.isnan(w).all() else round(float(np.nanmedian(w)), 1), "met": met(cut, n), "back": back(cut, n),
                    "same": len({float(v) for v in A} | {float(v) for v in B}) == 1})
    return out, [round(float(t), 1) for t in np.sort(t0)]


# 4. a count that starts again (state 3). The clause of state 2 let silence count as a yes "until somebody counts again".
# Two ways to stop are tried under it and under its mended wording: the side that pays holds the count and drops it for one
# step, five days, whenever the terms are about to be met; a third party's money ends in 2027 and comes back after a pause.
# A mean needs its whole span counted anew, because a clause that says nothing of gaps cannot be read across one.
# State 4 adds the wording this work ends on (word = "zero"): there is a mean across every gap, because a step that nobody
# counted is a step without flow, and the verdict stands for as long as that mean stands at the line or below it.
STOP = int(round((2027 - START) * PY))


def again(x, cut, n, hold, word, pause):
    """The spells of one ocean, in steps since April 2004: [from, to, what], what = silence (deemed collapsed because the
    count stopped), terms (deemed collapsed because they were met) or blind (counted again, but not yet for a whole span)."""
    c = np.concatenate([[0.0], np.cumsum(np.concatenate([rec, x]))]); K = len(c) - 1; L = MEAN * (1 - cut / 100) + 1e-9
    m = np.full(K + 1, np.inf); m[n:] = (c[n:] - c[:-n]) / n
    low = m <= L

    def first(lo):
        e = max(lo + n, len(rec) + 1); h = low[e:]
        return e + int(h.argmax()) if h.any() else None
    out = []
    if word == "zero":
        gap = [STOP, STOP + pause * PY] if hold == "third" else None
        if gap is None and (v := first(0)) is not None:
            gap = [v - 1, v]                               # the step that would have met the terms is not counted
        x0 = np.diff(c)
        if gap:
            x0[gap[0]:gap[1]] = 0
        c0 = np.concatenate([[0.0], np.cumsum(x0)]); e = np.arange(max(n, len(rec) + 1), K + 1)
        hit = (c0[e] - c0[e - n]) / n <= L
        for a, b in zip(*(np.where(np.diff(np.concatenate([[0], hit.astype(int), [0]])) == s)[0] for s in (1, -1))):
            cut_in = [q for q in (e[0] + a, e[0] + b) if gap] and gap[0] < e[0] + b and gap[1] > e[0] + a - n
            out.append([int(e[0] + a), int(e[0] + b), "silence" if cut_in else "terms"])
        return [[a, min(b, K), w] for a, b, w in out if a < K]

    def pause_from(a, b):
        out.append([a, b if word == "again" else b + n, "silence"])
        if word == "again":
            out.append([b, b + n, "blind"])
    if hold == "third":
        v, lo = first(0), 0
        if v is None or v > STOP:
            lo = STOP + pause * PY; pause_from(STOP, lo); v = first(lo)
        if v is not None:
            out.append([v, K, "terms"])
    else:
        lo = 0
        while (v := first(lo)) is not None:
            lo = v + 1; pause_from(v, lo)
    return [[a, min(b, K), w] for a, b, w in out if a < K]


def tried():
    """Both wordings, both ways to stop, on the page's oceans: how long the verdict stands, and how long nobody can say."""
    flat, fall, _ = page("weak"); out = []
    for hold, pause in [("pays", 0), ("third", 1), ("third", 5), ("third", 40)]:
        for word in ("again", "whole", "zero"):
            s = {}
            for name, os in (("none_coming", flat), ("begins", fall)):
                sp = [again(x, *SAFE, hold, word, pause) for x in os]
                add = lambda kinds: float(np.median([sum(b - a for a, b, w in q if w in kinds) for q in sp])) * P
                s[name] = {"deemed_days": add(("silence", "terms")), "blind_days": add(("blind",)), "never": sum(not q for q in sp)}
            out.append({"hold": hold, "pause": pause, "word": word, **s})
    return out


# 5. the count's own record (state 4). What the public could read on a given day is the newest release registered by then.
# A day it does not cover is a day without flow. The newest release (v2024-2) was not opened here: the days it adds, from
# 28 March to 30 November 2024, stand in at the record's mean, and the lowest and the highest such spell of the record give
# the bounds.
REL = json.loads((HERE / "data/releases.json").read_text())
nday = lambda iso: (dt.date.fromisoformat(iso) - D0).days
RELS = sorted((nday(q["on"]), nday(q["to"]) + 1) for q in REL["releases"])
FIRST_REL, LAST_TOLD = RELS[0][0], max(e for _, e in RELS)
READ_ON = nday(REL["read_on"])


def told(n):
    """How many days of the record the public could read on day n."""
    return max(e for on, e in RELS if on <= n)


def cum_days(fill):
    x = np.repeat(rec, P)
    return np.concatenate([[0.0], np.cumsum(np.concatenate([x, np.full(LAST_TOLD - len(x), fill)]))])


def public_mean(c, n, span):
    """The mean over the `span` days that end with day n, as the public could reckon it that day."""
    hi, lo = min(n + 1, told(n)), n + 1 - span
    return (c[hi] - c[lo]) / span if hi > lo else 0.0


def due(cut, steps, fill=None):
    """Held against the count's own record: on how many days since the first release its lateness alone met the terms, how
    low the public mean stood, and the day on which the terms are met if nobody counts another day in public."""
    c, span, L = cum_days(MEAN if fill is None else fill), steps * P, MEAN * (1 - cut / 100) + 1e-9
    n0 = max(FIRST_REL, span - 1); past = [public_mean(c, n, span) for n in range(n0, READ_ON + 1)]
    n = max(n0, READ_ON)
    while public_mean(c, n, span) > L:
        n += 1
    low = int(np.argmin(past)) if past else None
    first = next((i for i, v in enumerate(past) if v <= L), None)
    iso = lambda k: fmt(D0 + dt.timedelta(int(k)))
    return {"cut": cut, "steps": steps, "days": len(past), "met": int(sum(v <= L for v in past)), "first": None if first is None else iso(n0 + first),
            "low": None if low is None else round(past[low], 2), "low_on": None if low is None else iso(n0 + low), "now": round(past[-1], 2) if past else None, "due": iso(n)}


NUM = {14: "Fourteen"}


def lateness():
    late = [n - told(n) + 1 for n in range(FIRST_REL, READ_ON + 1)]           # days since the newest day one could read
    m = (LAST_TOLD - len(rec) * P) // P; spell = run(rec, m)
    when = lambda i: fmt(D0 + dt.timedelta(FIRST_REL + int(i)))
    six = (cut_of(6), 730)
    return {"since": when(0), "days": len(late), "least": min(late), "least_on": when(np.argmin(late)), "most": max(late), "most_on": when(np.argmax(late)),
            "mean": round(float(np.mean(late))), "now": late[-1], "releases": NUM[len(RELS)], "days_said": f"{len(late):,}", "last_day": fmt(D0 + dt.timedelta(LAST_TOLD - 1)), "unread_days": LAST_TOLD - len(rec) * P,
            "early": due(*six, float(spell.min()))["due"], "late": due(*six, float(spell.max()))["due"], "patience_years": round(six[1] / PY * six[0] / 100, 1),
            "ridge_loss": round(float(rec[(nday("2009-11-01")) // P:(nday("2010-12-22")) // P + 1].sum()) / 730, 1),
            "terms": [due(c, n) for c, n in (six, SAFE, WAS, (cut_of(6), 2), (15, 730), (30, 730), (45, 1460), (cut_of(6), 1460), (cut_of(6), 2920), (100, 2))]}


LAGS = [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4]                                     # years by which the count is told late


def late_grid(world, terms, share=None):
    """The clause this work ends on, on a thousand and a thousand oceans that are counted to the end and told late."""
    r, rr = mulberry(SEED), mulberry(SEED + 1)
    flat = [deal(r, rr, False, world, share=share)[0] for _ in range(N)]
    fall = [deal(r, rr, True, world, share=share) for _ in range(N)]; t0 = np.array([t for _, t in fall])
    rows = []
    real = [round(v / P) for v in (LATE["least"], LATE["mean"], LATE["most"])]
    gs = [int(round(l * PY)) for l in LAGS] + real
    for cut, n in terms:
        L = MEAN * (1 - cut / 100) + 1e-9

        def when(x):
            c = np.concatenate([[0.0], np.cumsum(np.concatenate([rec, x]))]); out = []
            for g in gs:
                e = np.arange(max(len(rec) + 1 + g, n), len(c)); h = (c[e - g] - c[e - n]) / n <= L
                out.append(START + float(e[h.argmax()]) / PY if h.any() else np.inf)
            return out
        A, B = np.array([when(x) for x in flat]), np.array([when(x) for x, _ in fall])
        w = np.median(np.where(np.isfinite(B), B - t0[:, None], np.inf), axis=0)
        f = (A <= HI).mean(0) * 100
        rows.append({"cut": cut, "steps": n, "false": [round(float(v), 1) for v in f], "wait": [None if not np.isfinite(v) else round(float(v)) for v in w]})
    return {"lags": LAGS, "real": real, "rows": rows}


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

def one(job):
    name, how = job
    return name, experiment(how)


LATE = lateness()
JOBS = [(w, {"world": w}) for w in WORLDS] + [("kept", {"world": "weak", "keep": .5}), ("top", {"world": "weak", "share": .55})]

if __name__ == "__main__":
    with ProcessPoolExecutor(4) as pool:
        grid = pool.submit(late_grid, "weak", [(45, 730), (55, 730), (cut_of(6), 730), (50, 1460)]); top = pool.submit(late_grid, "weak", [(cut_of(6), 730)], .55)
        res = dict(pool.map(one, JOBS)); grid = {**grid.result(), "top": top.result()["rows"][0]}
    at = lambda g, terms, what: float(res[g][what][(CUTS + [cut_of(6)]).index(terms[0]), steps.index(terms[1])])
    SIX = (cut_of(6), 730)
    quick = {}
    for w in res:
        # the quickest terms, per span, that bring a false verdict by 2109 in fewer than one ocean in a hundred
        f, wait, quick[w] = res[w]["false"], res[w]["wait"], []
        for b, (n, name) in enumerate(SPANS):
            ok = [a for a in range(len(CUTS)) if f[a, b] < 1]
            if ok:
                quick[w].append({"steps": n, "name": name, "cut": CUTS[ok[0]], "false": round(float(f[ok[0], b]), 1),
                                 "wait": None if np.isnan(wait[ok[0], b]) else round(float(wait[ok[0], b]))})
    best = {w: min(q["wait"] for q in quick[w] if q["wait"] is not None) for w in quick}
    assert any((q["cut"], q["steps"]) == SAFE and q["wait"] == best["weak"] for q in quick["weak"]), quick["weak"]
    assert any((q["cut"], q["steps"]) == WAS and q["wait"] == best["level"] for q in quick["level"]), quick["level"]
    terms = {name: {w: {"false": round(at(w, tm, "false"), 1), "wait": round(at(w, tm, "wait"))} for w in res}
             for name, tm in (("was", WAS), ("safe", SAFE), ("six_ten", SIX))}
    dy = YM - YM.mean()
    ro, onsets = readouts()
    dmoc = moc
    W = {
        "about": "Shall Be Deemed, data. Record: RAPID-MOCHA-WBTS v2024.1a, maximum overturning at 26.5 N, five-day means in Sv from 2 April 2004.",
        "sha256": SHA, "steps_per_year": PY, "step_days": P, "start": D0.isoformat(), "start_year": START, "missing_days": missing,
        "mean": MEAN, "ysd": YSD, "record": [float(v) for v in rec],
        "spans": [{"steps": n, "name": name} for n, name in SPANS], "frontier": frontier, "lines": lines,
        "model": {"T0": T0, "LO": LO, "HI": HI, "FALL": FALL, "WEAK": WEAK, "END": END, "seed": SEED, "N": N,
                  "WEAKEN": WEAKEN, "WEAK_BY": WEAK_BY, "SWING": SWING, "PERIOD": PERIOD, "safe": {"cut": SAFE[0], "steps": SAFE[1]}, "was": {"cut": WAS[0], "steps": WAS[1]}, "stop": STOP},
        "cuts": CUTS, "grid": {w: {"false": clean(res[w]["false"][:-1]), "wait": clean(res[w]["wait"][:-1], 2)} for w in WORLDS},
        "red": {w: int((res[w]["false"][:-1] >= 1).sum()) for w in WORLDS},
        "terms": terms, "best": best, "quick": quick, "silence": {w: res[w]["silence"] for w in res}, "tried": tried(),
        "releases": REL, "late": LATE, "late_grid": grid,
        "facts": {
            "days_below_zero": int((dmoc < 0).sum()), "days_below_6": int((dmoc < 6).sum()), "days_below_5": int((dmoc < 5).sum()),
            "lowest_day": round(float(dmoc.min()), 1), "lowest_day_on": fmt(D0 + dt.timedelta(int(dmoc.argmin()))),
            "first_day_below_5": fmt(D0 + dt.timedelta(int(np.argmax(dmoc < 5)))),
            "days": len(dmoc), "last_day": fmt(D0 + dt.timedelta(len(dmoc) - 1)),
            "yearly_carry_over": round(float((dy[1:] * dy[:-1]).sum() / (dy * dy).sum()), 2),
            "forty_year_first": fmt(D0 + dt.timedelta(2920 * P - 1)),
            "wind_2009": wind_share(met(cut_of(6), 2)["k"], 2), "wind_30": wind_share(int(run(rec, 6).argmin()) + 5, 6),
            "stops": stops(), "christmas_mean": round(float(rec[met(cut_of(6), 2)["k"] - 1:met(cut_of(6), 2)["k"] + 1].mean()), 2)},
        "page_check": ro, "page_onsets": onsets, "nine": {"safe": nine(*SAFE, HI, "weak"), "named": nine(cut_of(6), 2, HI, "weak"), "paid": nine(*SAFE, END, "weak"), "level": nine(*WAS, HI, "level"), "both": nine(*SAFE, HI, "both")},
    }
    (HERE / "data").mkdir(exist_ok=True)
    decl = HERE / "data/decl.json"
    if decl.exists():
        W["forms"] = json.loads(decl.read_text())
        rows = [s for s in W["forms"]["statements"] if s["kind"] != "comparison"]
        W["blanks"] = {k: sum(1 for s in rows if s["fields"][k]) for k in W["forms"]["blanks_order"]}
        W["blanks"]["one"] = {k: sum(1 for s in rows if (s["fields"][k] or {}).get("one")) for k in W["forms"]["blanks_order"]}
        W["blanks"]["n"] = len(rows)
        later = json.loads((HERE / "data/decl4.json").read_text())  # what state 4 added: the rule on empty hours, the register, the ship
        W["forms"]["docs"] |= later["docs"]
        W["forms"]["extra"] += later["extra"]
    if (HERE / "data/found.json").exists():
        W["found"] = {"quotes": sum(len(json.loads((HERE / f"data/{f}.json").read_text())["quotes"]) for f in ("found", "found4"))}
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
    print(json.dumps({k: W[k] for k in ("terms", "best", "silence", "tried")}))
    print({k: W.get("blanks", {}).get(k) for k in (W.get("blanks") or {})})
