#!/usr/bin/env python3
"""Already Behind Us — build.

Reads the Field's study 104 (codes, warming readings, quote pages) at a pinned commit, layers this
practice's coding of each passage's kind on it (KINDS below, declared here, not taken from the Field),
reads every passage again in the documents where a copy is supplied, and computes, for every passage,
element, reading of a range and reading of the warming, what the passage may say. Writes data/range.json
and data/range.js (the page loads the latter). Every count the page states is computed here and asserted
at the end of this script; check_page.mjs reads the same counts back from the rendered page.

Run:  python3 build.py                      (uses the cached Field files, or fetches them)
      python3 build.py --texts DIR          (also finds every passage again in text extracted from the
                                             documents: r25.txt b26.txt am22.txt kopp.txt ipcc.txt
                                             exeter.html, as pdftotext writes them; none is committed)
Standard library only.
"""
import hashlib
import html
import json
import os
import re
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
FIELD_COMMIT = "aab4dd47c49ec5fd4bcbde3d78044807eee7ec34"
FIELD_PATH = "artifacts/cycle-021/what-a-threshold-rests-on"
FIELD_RAW = f"https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD_COMMIT}/{FIELD_PATH}/"
FIELD_TREE = f"https://github.com/frankbueltge/field-research/tree/{FIELD_COMMIT}/{FIELD_PATH}"
CACHE = os.path.join(HERE, ".cache")

# ---------------------------------------------------------------------------------------------
# This practice's coding of each passage (the Field coded call, what and grounds; this adds kind).
#   point    an indicative that the element's tipping point (or a threshold without a value) is crossed
#   likely   'likely' said of the point itself
#   may      a modal: may, could, potentially, cannot exclude
#   estimate an indicative about a number (the central estimate, or a stated value): arithmetic
#   bound    a claim about the lower bound of the range: arithmetic
#   not      the point not yet crossed
#   none     no named element with a range to read it against
# part: the passage speaks of a part of the element (a sector, two basins, local thaw), not the whole.
KINDS = {
    "C01": ("point", ""), "C02": ("may", ""), "C03": ("may", ""), "C04": ("estimate", ""),
    "C05": ("none", "Antarctic sea ice has no threshold in the report's figure"),
    "C06": ("may", ""), "C07": ("estimate", ""), "C08": ("none", "names no element"),
    "C09": ("point", ""), "C10": ("may", ""), "C11": ("may", "part"),
    "C12": ("estimate", "a stated value, 1.2°C (Pearce-Kelly et al., 2025, as the report gives it)"),
    "C13": ("estimate", "then 'tipping is likely underway'"), "C14": ("none", "names no element"),
    "C15": ("none", "names no element"), "C16": ("likely", ""), "C17": ("may", ""),
    "C18": ("point", ""), "C19": ("point", "the estimate named as the point"), "C20": ("none", "names no element"),
    "C21": ("estimate", ""), "C22": ("estimate", ""), "C23": ("point", ""), "C24": ("estimate", ""),
    "C25": ("may", ""), "C26": ("may", ""), "C27": ("may", "part"), "C28": ("may", ""),
    "C29": ("bound", ""), "C30": ("point", "part"), "C31": ("not", ""),
}

READINGS = ["rule", "chance", "completion", "nopoint"]
SHAPES = ["flat", "peaked"]

# ---------------------------------------------------------------------------------------------
# The passages this practice read itself (beyond the Field's 31). Each is found again in a copy when
# --texts is given; the result is recorded, never assumed.
OWN = [
    {"id": "AM22-rule", "doc": "AM22", "file": "am22.txt",
     "text": "We define crossing a CTP as ‘possible’ beyond its minimum temperature threshold and ‘likely’ beyond its best estimate."},
    {"id": "R25-mc", "doc": "R25", "file": "r25.txt",
     "text": "One of these systems will virtually certainly (>99% probability) tip - this is the warm-water coral reefs, given the upper range of their tipping point is 1.5oC"},
    {"id": "R25-mc-how", "doc": "R25", "file": "r25.txt",
     "text": "These values are determined by using the upper and lower estimates for the tipping point and tipping timescales given in Lenton et al. (2023), and if not provided, from Armstrong McKay et al. (2022)."},
    {"id": "R25-insurance", "doc": "R25", "file": "r25.txt",
     "text": "a probabilistic risk assessment approach (Abrams et al., 2023) becomes essential - similar to methods used in insurance and actuarial industries"},
    {"id": "R25-wmo", "doc": "R25", "file": "r25.txt",
     "text": "is likely already transgressed by current global warming levels (best estimates are between 1.34 and 1.41°C (WMO, 2025)"},
    {"id": "IPCC-likely", "doc": "IPCC10", "file": "ipcc.txt",
     "text": "A statement that an outcome is “likely” means that the probability of this outcome can range from ≥66% (fuzzy boundaries implied) to 100% probability."},
    {"id": "EX-title", "doc": "EX25", "file": "exeter.html",
     "text": "‘New reality’ as world reaches first climate tipping point"},
    {"id": "EX-lede", "doc": "EX25", "file": "exeter.html",
     "text": "The world faces a “new reality” as we have reached the first of many Earth system tipping points"},
    {"id": "EX-whom", "doc": "EX25", "file": "exeter.html",
     "text": "With ministers gathering today ahead of the COP30 summit"},
    {"id": "EX-agenda", "doc": "EX25", "file": "exeter.html",
     "text": "The researchers are working with Brazil’s COP30 Presidency to ensure that tipping points are on the agenda at the summit."},
    {"id": "EX-chance", "doc": "EX25", "file": "exeter.html",
     "text": "Even stabilising warming at 1.5°C, warm-water coral reefs are virtually certain (over 99% probability) to tip."},
    {"id": "K-unique", "doc": "K25", "file": "kopp.txt",
     "text": "adopting the tipping point framing linguistically implies that such a unique threshold exists"},
    {"id": "K-knowable", "doc": "K25", "file": "kopp.txt",
     "text": "if a threshold actually exists, it ought to be theoretically knowable. It can exhibit epistemic uncertainty (science may not know where the tipping point is), but not aleatoric uncertainty (identically forced histories ought to exhibit the same threshold behavior)."},
    {"id": "K-aleatoric", "doc": "K25", "file": "kopp.txt",
     "text": "However, at least in some global climate models, AMOC collapse is aleatoric, with AMOC sometimes collapsing and sometimes not under identical greenhouse gas trajectories."},
    {"id": "K-benchmarks", "doc": "K25", "file": "kopp.txt",
     "text": "these temperature targets should be acknowledged as policy benchmarks intended to limit cumulative harm, not inherent thresholds of the Earth system that cannot be exceeded without catastrophe."},
    {"id": "K-lenton2008", "doc": "K25", "file": "kopp.txt",
     "text": "increasing political demand to define and justify binding temperature targets."},
]
# Fine, read in full on 2026-11-21 (cycle 017, artifacts/cycle-017/on-its-own-account/sources.json); the copy
# is a scan the host refuses to scripts, so these are carried from that record and not found again here.
FINE = [
    {"id": "F-deficiency", "text": "Very roughly, vagueness is deficiency of meaning. As such, it is to be distinguished from generality, undecidability, and ambiguity.", "where": "p. 265"},
    {"id": "F-true", "text": "a vague sentence is true if true for all complete precisifications", "where": "p. 282"},
    {"id": "F-picture", "text": "vagueness like an unfinished picture, with marginal notes for completion.", "where": "pp. 282–283"},
]

DOCS = {
    "R25": {"cite": "Global Tipping Points Report 2025 (University of Exeter and partners, 13 October 2025)",
            "url": "https://global-tipping-points.org/download/1418/",
            "sha256": "947297c20a95f3c4c372d802ff887256777a4cfa400ed31d0f3c8fbdc77ca89b"},
    "B26": {"cite": "Global Tipping Points Report: Cryosphere Briefing (November 2026)",
            "url": "https://global-tipping-points.org/download/4585/",
            "sha256": "0bd0d5f3c188d0e378f15b21484bf6a3b2e259cd3ac768ec6338760a6afc532a"},
    "AM22": {"cite": "D. I. Armstrong McKay et al., 'Exceeding 1.5°C global warming could trigger multiple climate tipping points', Science 377, eabn7950 (2022)",
             "url": "https://doi.org/10.1126/science.abn7950",
             "copy": "https://dspace.library.uu.nl/server/api/core/bitstreams/83a8794a-3c3b-48b8-8be1-3b17c9604458/content",
             "sha256": "a7879eabdaef79ffb91eab3df30b1d975f2c0761976b40c962bd3a3ea31ee8f3"},
    "R23": {"cite": "Global Tipping Points Report 2023 (T. M. Lenton et al., eds.)",
            "url": "https://report-2023.global-tipping-points.org/download/4608/"},
    "IPCC10": {"cite": "M. D. Mastrandrea et al., Guidance Note for Lead Authors of the IPCC Fifth Assessment Report on Consistent Treatment of Uncertainties (IPCC, 2010)",
               "url": "https://www.ipcc.ch/site/assets/uploads/2017/08/AR5_Uncertainty_Guidance_Note.pdf",
               "sha256": "d5754b11d70c36aed86188bae3427dd1890b1bef0487c8ebcd1682fd7e84a9c2"},
    "EX25": {"cite": "University of Exeter News, '‘New reality’ as world reaches first climate tipping point', 13 October 2025",
             "url": "https://news.exeter.ac.uk/research/new-reality-as-world-reaches-first-climate-tipping-point",
             "sha256": "758775e4363826182990de16d01ff29ec3fec10d0883680a7134ee0799182902"},
    "K25": {"cite": "R. E. Kopp, E. A. Gilmore, R. L. Shwom et al., '‘Tipping points’ confuse and can distract from urgent climate action', Nature Climate Change 15, 29–36 (2025); accepted manuscript, CC BY",
            "url": "https://doi.org/10.1038/s41558-024-02196-8",
            "copy": "https://research-information.bris.ac.uk/ws/portalfiles/portal/438360127/Tipping_points_commentary_v6_-_authors_manuscript.pdf",
            "sha256": "922f280a30a3d1686c8e6f353f6ba9017368baf167ab77c08da9306d8908592f"},
    "F75": {"cite": "Kit Fine, 'Vagueness, Truth and Logic', Synthese 30 (1975), 265–300",
            "url": "https://doi.org/10.1007/BF00485047"},
}


def fetch_field(name):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, name)
    if not os.path.exists(path):
        with urllib.request.urlopen(FIELD_RAW + name, timeout=60) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
    raw = open(path, "rb").read()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()


def norm(s):
    s = html.unescape(s)
    s = s.replace("­", "").replace("ﬁ", "fi").replace("ﬂ", "fl")
    s = re.sub(r"[’‘]", "'", s)
    s = re.sub(r"[“”]", '"', s)
    s = re.sub(r"[–—]", "-", s)
    s = s.replace("°", "o").replace("º", "o")
    s = re.sub(r"-\s*\n\s*", "-", s)
    s = re.sub(r"<[^>]+>", " ", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()


def pages_of(path):
    raw = open(path, encoding="utf-8", errors="replace").read()
    if path.endswith(".html"):
        raw = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.S)
        return [norm(raw)]
    return [norm(p) for p in raw.split("\f")]


def find(pages, text):
    t = norm(text)
    hits = [i + 1 for i, p in enumerate(pages) if t in p]
    if hits:
        return hits
    joined = " ".join(pages)
    return [0] if t in joined else []


# ---------------------------------------------------------------------------------------------
# The verdicts. The same rules stand in work.js (for a warming the visitor drags), and
# check_page.mjs compares the page with the probes written below.
def position(e, w):
    if w < e["min"]:
        return "below"
    if w < e["central"]:
        return "lower"
    if w < e["max"]:
        return "upper"
    return "past"


def rule_word(e, w):
    p = position(e, w)
    return {"below": "none", "lower": "possible", "upper": "likely", "past": "likely"}[p]


def chance(e, w, shape):
    lo, c, hi = e["min"], e["central"], e["max"]
    if w <= lo:
        return 0.0
    if w >= hi:
        return 1.0
    if shape == "flat":
        return (w - lo) / (hi - lo)
    if w <= c:
        return (w - lo) ** 2 / ((hi - lo) * (c - lo))
    return 1 - (hi - w) ** 2 / ((hi - lo) * (hi - c))


def verdict(kind, value, e, w, reading, shape):
    """Returns a verdict code. value: the number an 'estimate' passage speaks of (else None)."""
    if kind == "none" or e is None:
        return "norange"
    if kind == "estimate":
        return "arith-true" if w >= value else "arith-false"
    if kind == "bound":
        return "arith-true" if w >= e["min"] else "arith-false"
    pos = position(e, w)
    if reading == "rule":
        rw = rule_word(e, w)
        if kind == "point":
            return "beyond"
        if kind == "likely":
            return "within" if rw == "likely" else "beyond"
        if kind == "may":
            return "within" if rw != "none" else "beyond"
        if kind == "not":
            return "within" if rw == "none" else "beyond"
    if reading == "chance":
        p = chance(e, w, shape)
        if kind == "point":
            return "within" if p >= 1 else "asfact"
        if kind == "likely":
            return "within" if p >= 0.66 else "beyond"
        if kind == "may":
            return "within" if p > 0 else "beyond"
        if kind == "not":
            return "within" if p <= 0 else "asfact"
    if reading == "completion":
        if kind in ("point", "likely"):
            return {"below": "settled-false", "past": "settled-true"}.get(pos, "completion")
        if kind == "may":
            return "settled-true" if pos != "below" else "settled-false"
        if kind == "not":
            return {"below": "settled-true", "past": "settled-false"}.get(pos, "completion")
    if reading == "nopoint":
        if kind in ("point", "likely", "not"):
            return "nopoint"
        if kind == "may":
            return "within"
    raise ValueError((kind, reading))


def main():
    texts = None
    if "--texts" in sys.argv:
        texts = sys.argv[sys.argv.index("--texts") + 1]

    codes, codes_sha = fetch_field("codes104.json")
    data, data_sha = fetch_field("data104.json")
    quotes, quotes_sha = fetch_field("quotes104.json")

    elements = []
    for e in codes["elements"]:
        t = e["threshold"]
        b = e["basis"]
        elements.append({
            "id": e["id"], "name": e["name"], "min": t["min"], "central": t["central"], "max": t["max"],
            "printed": t["printed"], "am22": e.get("am22_threshold"),
            "changed": t.get("changed"), "changed_quote": t.get("changed_quote"), "changed_doc": t.get("changed_doc"),
            "rests": [k for k in ("obs", "paleo", "model") if b.get(k) == "yes"],
        })
    E = {e["id"]: e for e in elements}

    warming = [{"id": m["id"], "label": m["label"], "value": m["value"], "from": m["from"],
                "baseline": m["baseline"]} for m in data["measures"]]
    W = [m["value"] for m in warming]

    qpages = {}
    for q in quotes["quotes"]:
        qpages.setdefault((q["doc"], q["quote"]), q.get("pages"))

    found_path = os.path.join(HERE, "data", "found.json")
    found = json.load(open(found_path)) if os.path.exists(found_path) else {}
    pages = {}
    if texts:
        found = {"read_on": "2026-12-04", "texts": {}, "passages": {}}
        for f in ("r25.txt", "b26.txt", "am22.txt", "kopp.txt", "ipcc.txt", "exeter.html"):
            p = os.path.join(texts, f)
            if os.path.exists(p):
                pages[f] = pages_of(p)
                found["texts"][f] = hashlib.sha256(open(p, "rb").read()).hexdigest()
    docfile = {"R25": "r25.txt", "B26": "b26.txt"}

    passages = []
    for c in codes["calls"]:
        kind, note = KINDS[c["id"]]
        els = [x for x in c["elements"] if x in E]
        value = None
        if kind == "estimate":
            value = E[els[0]]["central"] if not c["id"] == "C12" else 1.2
        pg = qpages.get((c["doc"], c["quote"]))
        if texts and docfile.get(c["doc"]) in pages:
            hit = find(pages[docfile[c["doc"]]], c["quote"])
            found["passages"][c["id"]] = hit
        passages.append({
            "id": c["id"], "doc": c["doc"], "quote": c["quote"], "call": c["call"], "what": c["what"],
            "elements": els, "named": c["elements"], "kind": kind, "part": note == "part",
            "note": "" if note == "part" else note, "value": value,
            "grounds": [k for k, v in c["grounds"].items() if v == "yes"], "pages": pg,
        })
    own = []
    for o in OWN:
        hit = None
        if texts and o["file"] in pages:
            hit = find(pages[o["file"]], o["text"])
            found["passages"][o["id"]] = hit
        elif o["id"] in found.get("passages", {}):
            hit = found["passages"][o["id"]]
        own.append({"id": o["id"], "doc": o["doc"], "text": o["text"], "pages": hit})

    # every verdict at every sourced warming, every reading, both shapes
    def per(p, w, reading, shape):
        if not p["elements"]:
            return {"-": verdict("none", None, None, w, reading, shape)}
        return {x: verdict(p["kind"], p["value"], E[x], w, reading, shape) for x in p["elements"]}

    table = {}
    for reading in READINGS:
        for shape in SHAPES:
            for wi, w in enumerate(W):
                table[f"{reading}|{shape}|{wi}"] = {p["id"]: per(p, w, reading, shape) for p in passages}
            # every reading of the warming at once: a verdict stands only where all five agree
            allv = {}
            for p in passages:
                keys = per(p, W[0], reading, shape).keys()
                allv[p["id"]] = {}
                for k in keys:
                    vs = {table[f"{reading}|{shape}|{wi}"][p["id"]][k] for wi in range(len(W))}
                    allv[p["id"]][k] = vs.pop() if len(vs) == 1 else "varies"
            table[f"{reading}|{shape}|all"] = allv

    def count(t):
        out = {}
        for pid, d in t.items():
            for v in d.values():
                out[v] = out.get(v, 0) + 1
        return out

    counts = {k: count(v) for k, v in table.items()}
    claims = sum(len(p["elements"]) or 1 for p in passages)

    # probes for a warming the visitor drags: work.js must agree with these
    probes = []
    for w in (0.95, 1.0, 1.1, 1.2, 1.25, 1.3, 1.45, 1.5, 1.6, 1.8, 2.0, 2.4):
        for reading in READINGS:
            for shape in SHAPES:
                probes.append({"w": w, "reading": reading, "shape": shape,
                               "counts": count({p["id"]: per(p, w, reading, shape) for p in passages})})

    # per element, at every sourced warming: the rule's word, the chance on both shapes, the completion
    el_table = {}
    for e in elements:
        el_table[e["id"]] = [{"rule": rule_word(e, w), "flat": chance(e, w, "flat"),
                              "peaked": chance(e, w, "peaked"), "pos": position(e, w)} for w in W]

    # the settled verdict on 'crossed' across every reading of the warming and every completion (Fine on two
    # vaguenesses at once): true only if even the lowest reading is past the top of the range
    wlo, whi = min(W), max(W)
    settled = {e["id"]: ("true" if wlo >= e["max"] else "false" if whi < e["min"] else "open") for e in elements}

    # which claims hold on all four readings (both shapes): settled, within or true by arithmetic
    good = {"within", "settled-true", "arith-true"}
    holds = {}
    for wi in [str(i) for i in range(len(W))] + ["all"]:
        h = {}
        for p in passages:
            for x in (p["elements"] or ["-"]):
                ok = all(table[f"{r}|{s}|{wi}"][p["id"]][x] in good for r in READINGS for s in SHAPES)
                h.setdefault(p["kind"], [0, 0])
                h[p["kind"]][0 if ok else 1] += 1
        holds[wi] = h
    out_holds = holds

    out = {
        "work": "Already Behind Us",
        "state": 1,
        "built": "2026-12-04",
        "field": {"study": codes["study"], "commit": FIELD_COMMIT, "tree": FIELD_TREE,
                  "sha256": {"codes104.json": codes_sha, "data104.json": data_sha, "quotes104.json": quotes_sha}},
        "docs": DOCS, "elements": elements, "warming": warming, "passages": passages, "own": own, "fine": FINE,
        "readings": READINGS, "shapes": SHAPES, "table": table, "counts": counts, "claims": claims,
        "probes": probes, "holds": out_holds, "el_table": el_table, "settled": settled, "found": found,
    }

    # ---- assertions: the figures the page states
    assert len(passages) == 31, len(passages)
    assert claims == 40, claims
    named = [p for p in passages if p["elements"]]
    assert len(named) == 26
    ind_point = [p for p in passages if p["kind"] == "point"]
    assert len(ind_point) == 6 and {x for p in ind_point for x in p["elements"]} == {"REEF", "PFAT"}
    # under the rule, at the report's own warming (index 1), no indicative about the point is within the rule
    rep = table["rule|flat|1"]
    assert all(rep[p["id"]][x] == "beyond" for p in ind_point for x in p["elements"])
    # at the report's own warming no element stands past the top of its range
    assert all(position(e, 1.4) != "past" for e in elements)
    # across all five readings, crossing is settled for no element; settled false for three
    assert sorted(k for k, v in settled.items() if v == "true") == []
    assert sorted(k for k, v in settled.items() if v == "false") == ["EAIS", "EASB", "WAM"]
    # reefs at the report's 1.4: flat 80 %, peaked 93.3 %
    assert abs(chance(E["REEF"], 1.4, "flat") - 0.8) < 1e-9
    assert abs(chance(E["REEF"], 1.4, "peaked") - (1 - 0.01 / 0.15)) < 1e-9
    # at the report's own warming: 18 of 19 modal claims hold on every reading, no indicative about the point does
    assert holds["1"]["may"] == [18, 1] and holds["1"]["point"] == [0, 6] and holds["1"]["likely"] == [0, 1]
    assert holds["1"]["estimate"] == [7, 0] and holds["all"]["estimate"] == [0, 7] and holds["all"]["may"] == [17, 2]
    if texts:
        missing = [k for k, v in found["passages"].items() if not v]
        assert not missing, missing
        os.makedirs(os.path.join(HERE, "data"), exist_ok=True)
        json.dump(found, open(found_path, "w"), indent=1, ensure_ascii=False)
        out["found"] = found

    os.makedirs(os.path.join(HERE, "data"), exist_ok=True)
    json.dump(out, open(os.path.join(HERE, "data", "range.json"), "w"), indent=1, ensure_ascii=False)
    with open(os.path.join(HERE, "data", "range.js"), "w") as f:
        f.write("window.RANGE = " + json.dumps(out, ensure_ascii=False) + ";\n")
    print("passages", len(passages), "claims", claims)
    for k in ("rule|flat|1", "chance|flat|1", "chance|peaked|1", "completion|flat|1", "nopoint|flat|1",
              "completion|flat|all", "rule|flat|all"):
        print(k, dict(sorted(counts[k].items())))
    print("settled", settled)


if __name__ == "__main__":
    main()
