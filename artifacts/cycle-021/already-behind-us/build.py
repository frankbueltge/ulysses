#!/usr/bin/env python3
"""Already Behind Us — build.

Reads the Field's study 104 (codes, warming readings, quote pages) at a pinned commit, and its state 2
(codes104s2.json: every line of the 2022 supplement behind each threshold) at a second pinned commit; layers this
practice's coding of each passage's kind, and of what each line dates (SENSE below), on it (KINDS below, declared here, not taken from the Field),
reads every passage again in the documents where a copy is supplied, and computes, for every passage,
element, reading of a range and reading of the warming, what the passage may say. Writes data/range.json
and data/range.js (the page loads the latter). Every count the page states is computed here and asserted
at the end of this script; check_page.mjs reads the same counts back from the rendered page.

Run:  python3 build.py                      (uses the cached Field files, or fetches them)
      python3 build.py --texts DIR          (also finds every passage again in text extracted from the
                                             documents: r25.txt b26.txt am22.txt am22sm.txt kopp.txt
                                             ipcc.txt exeter.html, as pdftotext writes them; none is committed)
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
FIELD2_COMMIT = "70736ae9e84ce8a74420787201473c0475dc414c"  # the Field's state 2, 2026-12-05
FIELD2_RAW = f"https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD2_COMMIT}/{FIELD_PATH}/"
FIELD2_TREE = f"https://github.com/frankbueltge/field-research/tree/{FIELD2_COMMIT}/{FIELD_PATH}"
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
READINGS_ALL = READINGS + ["lines"]  # state 2: the fifth reading, the lines a range was cut from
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
    {"id": "B26-now", "doc": "B26", "file": "b26.txt", "text": "Warming is now around 1.4°C"},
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
    "AM22SM": {"cite": "Armstrong McKay et al. (2022), Supplementary Materials (text S2, Table S2)",
               "url": "https://www.science.org/doi/suppl/10.1126/science.abn7950/suppl_file/science.abn7950_sm.pdf",
               "copy": "https://everything.membrane.com/wp-content/uploads/2022/09/trigger-multiple-climate-tipping-points.pdf",
               "sha256": "0beac294c3426a26c0e94215c657143895b95db926d4855b4585172ac120fac3"},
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


# ---------------------------------------------------------------------------------------------
# State 2: the lines each range was cut from. The Field's state 2 (codes104s2.json, pinned below) lists every
# line of the 2022 supplement's threshold passage for each element, with its kind (model, palaeo, observation,
# assessment) and the values it places. This practice codes one thing more for every line: what change its own
# clause dates, against the change the supplement itself defines for the element (DEFS below):
#   own    the defined change itself (collapse as the supplement defines it, die-off, dieback, the threshold
#          as such), at the value given
#   part   the change in a part only: a basin, a region, a share short of the definition, "partial", a retreat
#   other  a sign, a stress or another change: bleaching, a heat-stress level, a decline short of collapse, an
#          early-warning signal, a niche, a precipitation threshold, deforestation's share
#   no     the clause says the change did not happen at that value
#   none   the clause names no change (an adjustment, a citation)
# The sense is read from the clause's own words; where its word is ambiguous between part and whole, the
# main text's sentence for the same reference decides (W2). committed: the clause dates a commitment that
# unfolds later (locked in, eventual, over millennia, at equilibrium). pts: where one line's values carry
# different senses, the value each sense applies to; otherwise every value the Field coded carries the
# line's sense. One coder.
SENSE = {
    # Greenland: "loss of the majority of its volume of ~7m SLE"
    "G1": ("own", False, "the threshold as such, after (39)", None),
    "G2": ("own", False, "a best estimate of the threshold", None),
    "G3": ("other", False, "a negative surface mass balance and early-warning signals", None),
    "G4": ("own", True, "5 m of ~7 m sea-level equivalent locked in: the majority", None),
    "G5": ("own", True, "collapse in more than 10,000 years, or within 6,000", None),
    "G6": ("part", False, "past retreats, in the clause's word", None),
    "G7": ("own", True, "near complete loss over multiple millennia", None),
    # West Antarctica: "loss of the majority of WAIS's volume of ~3-5m SLE"
    "W1": ("part", False, "past retreats, in the clause's word", None),
    "W2": ("own", False, "past retreats in interglacials, which the main text calls past collapses (46)", None),
    "W3": ("own", True, "long-term collapse committed", None),
    "W4": ("own", True, "long-term collapse committed", None),
    "W5": ("own", True, "long-term collapse committed", None),
    "W6": ("own", True, "long-term collapse committed", None),
    "W7": ("own", False, "no ice sheet in the warm Pliocene", None),
    "W8": ("own", False, "near-term collapse with ice-cliff instability", None),
    "W9": ("own", False, "collapse in the Pliocene, with ice-cliff instability", None),
    "W10": ("other", False, "ice-shelf retreat progressing", None),
    "W11": ("part", False, "self-sustained grounding-line retreat", None),
    "W12": ("part", True, "at least partial collapse, at equilibrium", None),
    "W13": ("other", False, "grounding lines close to the threshold", None),
    "W14": ("other", False, "grounding-line retreat in two glaciers", None),
    "W15": ("part", True, "irreversible retreat in one embayment cannot be ruled out", None),
    # East Antarctic basins: "loss of the majority of the ice volume for either the Wilkes, Aurora, or Recovery Basins"
    "E1": ("own", False, "Wilkes Basin collapse", None),
    "E2": ("own", False, "Wilkes Basin collapse", None),
    "E3": ("own", False, "Wilkes Basin collapse", None),
    "E4": ("own", False, "Aurora Basin lost", None),
    "E5": ("own", False, "Aurora Basin lost", None),
    "E6": ("own", False, "Aurora Basin lost", None),
    "E7": ("own", False, "both basins collapse only beyond it", None),
    "E8": ("part", True, "retreat of both basins, only under extreme melt, held to 3000 CE", None),
    "E9": ("part", True, "substantial long-term losses", None),
    "E10": ("own", False, "collapse by 2100 at under 5°C, not at ~3°C by 2300", None),
    "E11": ("part", False, "a more mobile portion retreats (palaeo)", None),
    "E12": ("part", False, "retreat (the central estimate: substantial retreat in at least the Wilkes Basin)", None),
    "E13": ("no", False, "substantial retreat not found at ~1-1.5°C (Last Interglacial); the Field's 1.5 and 3 are the bound the clause supports", [[1.0, "no"], [1.5, "no"]]),
    "E14": ("no", False, "current warming insufficient (observations)", None),
    "E15": ("part", True, "substantial parts or all of the Wilkes Basin, over multiple millennia (AR6)", None),
    # East Antarctica: "loss of the majority of EAIS land-based volume of ~40-45m SLE"
    "A1": ("own", False, "the central estimate for collapse", None),
    "A2": ("own", True, "minimal ice volume (palaeo, long-term)", None),
    "A3": ("none", False, "support from other studies' bounds; no change named", None),
    "A4": ("part", False, "large-scale retreat", None),
    "A5": ("own", True, "at least two thirds lost over 10,000 years: the majority", None),
    "A6": ("other", False, "hysteresis: regrowth below 5-7°C, survival to 8-10°C", None),
    "A7": ("own", True, "a commitment to an ice-free Earth (AR6)", None),
    # Mountain glaciers: "the loss of the majority (>50%) of glaciers outside Greenland and Antarctica"
    "C1": ("part", True, "peak water; eventual disappearance of many glaciers", None),
    "C2": ("part", True, "European glaciers", None),
    "C3": ("own", True, "~68% of extra-Antarctic mass after 200 years", None),
    "C4": ("own", True, "~65% committed at ~2°C, 75-80% by ~3°C; the clause carries no 1°C", [[2.0, "own"], [3.0, "own"]]),
    "C5": ("part", False, "mass loss across models (a median of ~18% by 2100)", None),
    "C6": ("own", True, "all glaciers eventually lost, on millennial timescales", None),
    "C7": ("part", False, "40-50% of mass at 1.5-2°C; 60-75% at 3-5°C", [[1.5, "part"], [5.0, "own"]]),
    # Permafrost, abrupt thaw: "abrupt thaw area increasing by 50%", its range based on gradual thaw by an assumption
    "P1": ("part", False, "thaw in non-continuous Siberian permafrost (~1-1.5°C); substantial thaw in the Last Interglacial (~1.5°C)", [[1.0, "part"], [1.5, "own"]]),
    "P2": ("other", False, "abrupt shifts of tundra to boreal forest, likely with thaw", None),
    "P3": ("own", False, "substantial thaw by 2100", None),
    "P4": ("own", False, "substantial thaw in some low-emission runs", None),
    "P5": ("part", True, "4.8 million km² committed to loss", None),
    "P6": ("part", False, "most alpine permafrost (Pliocene)", None),
    "P7": ("part", False, "two regions unsuitable for permafrost peatlands", None),
    "P8": ("no", False, "~1°C insufficient for a significant permafrost-carbon feedback", None),
    # Subpolar gyre: "a 50% decline in mixed layer depth over the SPG region"
    "S1": ("own", False, "the threshold as such, from (65)", None),
    "S2": ("own", False, "collapse-triggered abrupt cooling in the 2040s", None),
    "S3": ("own", False, "abrupt events in CMIP5 (Table S2)", None),
    # West African monsoon: "a biome shift ... across at least 1M km2"
    "H1": ("own", False, "abrupt shifts in CMIP5", None),
    "H2": ("own", False, "monsoon shifts beyond a regional 2°C (early Holocene); no global value", None),
    "H3": ("other", False, "greening, then declining", None),
    "H4": ("other", False, "significant change in regional precipitation", None),
    # Overturning: "an 80% decline in overturning strength"
    "M1": ("own", False, "collapse, with Greenland's (reversible in that model)", None),
    "M2": ("own", False, "rapid collapse past a freshwater forcing", None),
    "M3": ("own", False, "collapse likely at ~8°C; weakening rather than collapse below ~4.5-5°C", [[8.0, "own"], [4.5, "no"], [5.0, "no"]]),
    "M4": ("own", False, "collapse in a bias-corrected model", None),
    "M5": ("own", False, "abrupt collapses in CMIP5 (Table S2)", None),
    "M6": ("own", False, "abrupt collapses in CMIP5", None),
    "M7": ("other", False, "a decline of ~15%", None),
    "M8": ("other", False, "early-warning signals", None),
    # Amazon: "a biome shift from forest to savanna ... due to climate change rather than deforestation"
    "Z1": ("part", False, "partial dieback", None),
    "Z2": ("own", False, "abrupt vegetation shifts in the Amazon", None),
    "Z3": ("part", False, "localized losses in the south and east", None),
    "Z4": ("part", False, "localized losses in the south and east", None),
    "Z5": ("other", False, "becoming bistable: at risk of tipping", None),
    "Z6": ("other", False, "a precipitation threshold passed", None),
    "Z7": ("part", False, "dieback in the east, if CO2 fertilisation falls", None),
    "Z8": ("own", False, "the commonly cited estimate", None),
    "Z9": ("other", False, "retreat of a climate niche, ignoring feedbacks", None),
    "Z10": ("own", True, "dieback committed in ~15-20% of one model's runs: a share of runs, not of the forest", None),
    "Z11": ("own", False, "widespread (~80%) dieback after 2100", None),
    "Z12": ("part", False, "localized abrupt dieback in the north and east", None),
    "Z13": ("own", False, "abrupt dieback in one CMIP5 model", None),
    "Z14": ("own", False, "abrupt dieback in the other CMIP5 model", None),
    "Z15": ("own", True, "~90% committed by ~5°C; partial dieback committed beyond 2°C", [[5.0, "own"], [2.0, "part"]]),
    "Z16": ("own", False, "dieback in one model instance", None),
    "Z17": ("other", False, "a thermal threshold for carbon loss", None),
    "Z18": ("other", False, "a change in precipitation", None),
    "Z19": ("own", False, "a potential dieback trigger", None),
    "Z20": ("other", False, "the carbon sink's decline, which the supplement says is not a dieback tipping point", None),
    # Boreal forest: "a biome shift from forest to steppe (<50% tree cover) across at least 1M km2"
    "B1": ("own", False, "abrupt shifts beyond ~3.5°C, widespread by ~4, very widespread by ~5", None),
    "B2": ("own", False, "tipping at 3-4°C (SR1.5); more tree mortality by 1.5°C", [[3.0, "own"], [4.0, "own"], [1.5, "other"]]),
    "B3": ("own", False, "earlier assessments and modelling", None),
    "B4": ("part", False, "substantial southern retreat by 2050", None),
    "B5": ("other", False, "a reversal in greening", None),
    # Reefs: "a 90% loss of low-latitude coral reefs"
    "R1": ("own", False, "70-90% severely degraded at ~1.5°C, ~99% by 2°C", None),
    "R2": ("other", False, "a heat-stress level (8 degree heating weeks)", None),
    "R3": ("other", False, "thermal refugia decline", None),
    "R4": ("other", False, "mass bleaching events", None),
}
# The lines that replaced a 2022 bound or estimate since (the Field's in_force_changes), coded the same way.
CHANGE_SENSE = {
    ("REEF", "central"): ("other", "the bleaching events of 2015-2017: events, not the recurrence (twice a decade) the supplement takes as the die-off threshold, nor the 90% loss it takes as die-off"),
    ("REEF", "max"): ("none", "the assessors' adjustment; no change named"),
    ("GrIS", "max"): ("own", "near full melt"),
    ("EAIS", "min"): ("none", "the clause quoted names no change"),
    ("AMAZ", "min"): ("other", "warming together with deforestation, which the 2022 definition leaves out"),
}
# The change the supplement defines for each element (AM22 supplement, text S2), found again in its text.
DEFS = {
    "GrIS": "We take qualitative change for GrIS collapse to be loss of the majority of its volume of ~7m SLE",
    "WAIS": "We take qualitative change for WAIS collapse to be loss of the majority of WAIS’s volume of ~3-5m SLE",
    "EASB": "We take qualitative change for EASB collapse to be loss of the majority of the ice volume for either the Wilkes, Aurora, or Recovery Basins",
    "EAIS": "We take qualitative change for EAIS collapse to be loss of the majority of EAIS land-based volume of ~40-45m SLE",
    "GLCR": "We take qualitative change for GLCR to be the loss of the majority (>50%) of glaciers outside Greenland and Antarctica",
    "PFAT": "We estimate qualitative change for PFAT as being abrupt thaw area increasing by 50%",
    "SPG": "We take qualitative change for LABC collapse to be a 50% decline in mixed layer depth over the SPG region",
    "WAM": "we take qualitative change for Sahel greening to be a biome shift (e.g. from desert to savanna or savanna to forest)",
    "AMOC": "We take qualitative change for AMOC collapse to be an 80% decline in overturning strength",
    "AMAZ": "We take a qualitative change for AMAZ dieback to be a biome shift from forest to savanna (<50% tree cover) or degraded forest",
    "BORF": "We take qualitative change for BORF dieback to be a biome shift from forest to steppe (<50% tree cover)",
    "REEF": "We take qualitative change for REEF die-off to be a 90% loss of low-latitude coral reefs",
}
DEF_MORE = {
    "PFAT": "We base the PFAT threshold range on estimates for gradual thaw (PFGT) on the assumption that their extent expands at a similar rate in models",
    "AMAZ": "due to climate change rather than deforestation",
    "REEF": "after reaching a die-off threshold of bleaching event recurrence of twice a decade",
}
SENSES = ["own", "part", "other", "no", "none"]


def lines_verdict(kind, part, lines, w):
    """The fifth reading: a range read as the lines it was cut from. A claim holds in its own sense when a
    line that dates its change (or, for a claim about a part, a part) places a value at or below the warming."""
    if kind == "estimate" or kind == "bound":
        return None  # arithmetic, decided by the caller
    reach = {s for l in lines for v, s in l["pts"] if v <= w + 1e-9 and s in ("own", "part", "other")}
    own_vals = [v for l in lines for v, s in l["pts"] if s == "own"]
    mine = "own" in reach or (part and "part" in reach)
    if kind == "not":
        return "lines-against" if "own" in reach else "within"
    if mine:
        if kind in ("point", "likely") and not part and own_vals and all(v <= w + 1e-9 for v in own_vals):
            return "lines-all"
        return "lines-own"
    if reach:
        return "lines-part" if reach == {"part"} else "lines-other" if reach == {"other"} else "lines-equivocal"
    return "lines-none"


def fetch_field(name, raw=None, prefix=""):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, prefix + name)
    if not os.path.exists(path):
        with urllib.request.urlopen((raw or FIELD_RAW) + name, timeout=60) as r:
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
    codes2, codes2_sha = fetch_field("codes104s2.json", FIELD2_RAW, "s2-")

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

    # the lines each range was cut from (the Field's state 2), with what each dates (SENSE)
    assert set(SENSE) == {l["id"] for e2 in codes2["elements"] for l in e2["lines"]}, "SENSE must code every line"
    by2 = {e2["id"]: e2 for e2 in codes2["elements"]}
    LINES = {}
    for e in elements:
        ls = []
        for l in by2[e["id"]]["lines"]:
            sense, committed, note, pts = SENSE[l["id"]]
            vals = l.get("values") or []
            ls.append({"id": l["id"], "doc": "AM22SM", "kind": l["kind"], "places": l.get("places"), "values": vals,
                       "quote": l["quote"], "sense": sense, "committed": committed, "note": note,
                       "pts": pts if pts is not None else [[v, sense] for v in vals], "ews": bool(l.get("ews")),
                       "values_from": l.get("values_from") or l.get("values_note")})
        for c in by2[e["id"]].get("in_force_changes", []):
            sense, note = CHANGE_SENSE[(e["id"], c["bound"])]
            ls.append({"id": f"{e['id']}-{c['doc']}-{c['bound']}", "doc": c["doc"], "kind": c["kind"], "places": c["bound"],
                       "values": [c["value"]], "quote": c["quote"], "sense": sense, "committed": False, "note": note,
                       "pts": [[c["value"], sense]], "ews": False})
        LINES[e["id"]] = ls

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
        found = {"read_on": "2026-12-05", "texts": {}, "passages": {}}
        for f in ("r25.txt", "b26.txt", "am22.txt", "am22sm.txt", "kopp.txt", "ipcc.txt", "exeter.html"):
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
    defs = {}
    for eid, text in list(DEFS.items()) + [(k + "+", v) for k, v in DEF_MORE.items()]:
        key = "DEF-" + eid
        hit = None
        if texts and "am22sm.txt" in pages:
            hit = find(pages["am22sm.txt"], text)
            found["passages"][key] = hit
        elif key in found.get("passages", {}):
            hit = found["passages"][key]
        defs[eid] = {"text": text, "pages": hit}

    # every verdict at every sourced warming, every reading, both shapes
    def per(p, w, reading, shape):
        if not p["elements"]:
            return {"-": verdict("none", None, None, w, "rule", shape)}
        if reading == "lines":
            return {x: (verdict(p["kind"], p["value"], E[x], w, "rule", shape) if p["kind"] in ("estimate", "bound")
                        else lines_verdict(p["kind"], p["part"], LINES[x], w)) for x in p["elements"]}
        return {x: verdict(p["kind"], p["value"], E[x], w, reading, shape) for x in p["elements"]}

    table = {}
    for reading in READINGS_ALL:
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
        for reading in READINGS_ALL:
            for shape in SHAPES:
                probes.append({"w": w, "reading": reading, "shape": shape,
                               "counts": count({p["id"]: per(p, w, reading, shape) for p in passages})})

    # per element, at every sourced warming: the rule's word, the chance on both shapes, the completion
    el_table = {}
    for e in elements:
        el_table[e["id"]] = [{"rule": rule_word(e, w), "flat": chance(e, w, "flat"),
                              "peaked": chance(e, w, "peaked"), "pos": position(e, w)} for w in W]

    # per element, at every sourced warming: which lines (by sense) place a value at or below it
    def reach(eid, w):
        n = {}
        for l in LINES[eid]:
            for v, s in l["pts"]:
                if v <= w + 1e-9:
                    n[s] = n.get(s, 0) + 1
        return n
    el_lines = {e["id"]: [reach(e["id"], w) for w in W] for e in elements}
    sense_totals = {}
    for eid, ls in LINES.items():
        for l in ls:
            sense_totals[l["sense"]] = sense_totals.get(l["sense"], 0) + 1
    valued = sum(1 for ls in LINES.values() for l in ls if l["pts"])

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
        "state": 2,
        "built": "2026-12-05",
        "field": {"study": codes["study"], "commit": FIELD_COMMIT, "tree": FIELD_TREE,
                  "sha256": {"codes104.json": codes_sha, "data104.json": data_sha, "quotes104.json": quotes_sha}},
        "field2": {"study": codes2["study"], "state": codes2["state"], "commit": FIELD2_COMMIT, "tree": FIELD2_TREE,
                   "sha256": {"codes104s2.json": codes2_sha}},
        "readings_all": READINGS_ALL, "lines": LINES, "defs": defs, "el_lines": el_lines,
        "sense_totals": sense_totals, "valued_lines": valued,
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
    # state 2: the lines reading, at the report's own 1.4 (index 1), the twenty-year mean (0) and twelve months (4)
    L1 = table["lines|flat|1"]
    reef_calls = [p for p in passages if "REEF" in p["elements"] and p["kind"] in ("point", "likely", "may")]
    assert len(reef_calls) == 8 and all(L1[p["id"]]["REEF"] == "lines-other" for p in reef_calls)
    assert all(table["lines|flat|4"][p["id"]]["REEF"] in ("lines-own", "lines-all") for p in reef_calls)
    assert all(table["lines|flat|0"][p["id"]]["REEF"] == "lines-none" for p in reef_calls)
    assert L1["C25"]["PFAT"] == "lines-part" and L1["C30"]["PFAT"] == "lines-own" and L1["C31"]["EASB"] == "within"
    for x in ("GrIS", "WAIS", "SPG"):
        assert all(L1[p["id"]][x] == "lines-own" for p in passages if x in p["elements"] and p["kind"] == "may")
    assert L1["C06"]["AMOC"] == "lines-own" and table["lines|flat|0"]["C06"]["AMOC"] == "lines-none"
    # the one line that dates the reefs' die-off stands at 1.5; the only reef line at or below 1.4 is the 2023 central
    assert [v for l in LINES["REEF"] for v, s in l["pts"] if s == "own"] == [1.5, 2.0]
    assert [(l["id"], v) for l in LINES["REEF"] for v, s in l["pts"] if v <= 1.4] == [("REEF-R23-central", 1.2)]
    assert sum(len(ls) for ls in LINES.values()) == len(SENSE) + 5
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
    print("lines", sum(len(ls) for ls in LINES.values()), "valued", valued, "by sense", sense_totals)
    print("lines|flat|1", dict(sorted(counts["lines|flat|1"].items())))
    print("lines|flat|all", dict(sorted(counts["lines|flat|all"].items())))


if __name__ == "__main__":
    main()
