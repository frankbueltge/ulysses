#!/usr/bin/env python3
"""Already Behind Us — build.

Reads the Field's study 104 at three pinned commits: state 1 (the five readings of the warming), state 2
(codes104s2.json: every line of the 2022 supplement behind each threshold, the list this practice coded) and its
check 105 of 17 December 2026 (codes105.json: the twelve thresholds, the 41 passages that call an element crossed,
possibly crossed or not yet crossed, and every line coded again by four blind readers and reconciled; results105.json).
Layers this practice's coding on it: what kind of claim each passage makes (KINDS), and what change each line dates
(SENSE, as coded on 5 December, with the check's recodes in RECODE). Reads a line's values by the standard declared
below (ROLES, placement). Computes, for every passage, element, reading of a range and reading of the warming, what
the passage may say; under the fifth reading, the lines a range was cut from, it does so on two codings, this work's
and the Field's readers', and keeps a verdict only where both agree. Writes data/range.json and data/range.js (the
page loads the latter) and data/check.json (what the check of 17 December found). State 4, the presentation (18 December
2026): a claim about a named part of an element is read only against lines of that part (PLACE below), on the Field's
reading 106 of the three works behind West Antarctica's interglacial line; the passages it quotes are found again by
present.py (data/present.json), which this script reads. Every count the page states is
computed here and asserted at the end of this script; check_page.mjs reads the same counts back from the page.

Run:  python3 build.py                      (uses the cached Field files, or fetches them; ABU_CACHE sets the cache)
      python3 build.py --texts DIR          (also finds every passage and every line again in text extracted from
                                             the documents: r25.txt b26.txt r23.txt am22.txt am22sm.txt kopp.txt
                                             ipcc.txt exeter.html, as pdftotext writes them; none is committed)
      python3 build.py --texts DIR --docs DIR   (also hashes the fetched documents themselves)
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
FIELD_PATH = "artifacts/cycle-021/what-a-threshold-rests-on"
FIELD_COMMIT = "aab4dd47c49ec5fd4bcbde3d78044807eee7ec34"  # the Field's state 1, 2026-12-04
FIELD2_COMMIT = "70736ae9e84ce8a74420787201473c0475dc414c"  # the Field's state 2, 2026-12-05
FIELD3_COMMIT = "272ea38809ddcdb1b444229a867fc8d42a3d2a66"  # the Field's check 105, 2026-12-17
FIELD4_COMMIT = "0edf696d36969368dbf2d7707f1381fd6bf5bf00"  # the Field's reading 106 and paper, 2026-12-18
RAW = "https://raw.githubusercontent.com/frankbueltge/field-research/{c}/" + FIELD_PATH + "/"
TREE = "https://github.com/frankbueltge/field-research/tree/{c}/" + FIELD_PATH
CACHE = os.environ.get("ABU_CACHE") or os.path.join(HERE, ".cache")
EPS = 1e-9

# ---------------------------------------------------------------------------------------------
# This practice's coding of each passage (the Field coded call, what and grounds; this adds kind).
#   point    an indicative that the element's tipping point (or a threshold without a value) is crossed
#   likely   'likely' said of the point itself
#   may      a modal: may, could, potentially, cannot exclude
#   estimate an indicative about a number (the central estimate, or a stated value): arithmetic
#   bound    a claim about the lower bound of the range: arithmetic
#   not      the point not yet crossed
#   none     no named element with a range of today's warming to read it against
# part: the passage speaks of a part of the element (a sector, two basins, local thaw), not the whole.
# C01 to C31 as coded on 4 December; C32 to C41 are the passages the Field's check added on 17 December, coded at
# the check by the same rules; C28 is the briefing's table cell the check recoded (three rows, one passage).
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
    "C32": ("point", ""), "C33": ("none", "Antarctic sea ice has no threshold in the report's figure"),
    "C34": ("estimate", "the central estimate; then a modal on the upper threshold, 1.5°C"),
    "C35": ("may", ""), "C36": ("not", "part"),
    "C37": ("none", "a crossing in the fourteenth century, into the Little Ice Age: no range of today's warming reads it"),
    "C38": ("estimate", ""), "C39": ("may", ""), "C40": ("not", ""), "C41": ("point", "part"),
}
ADDED_AT_CHECK = ["C32", "C33", "C34", "C35", "C36", "C37", "C38", "C39", "C40", "C41"]

READINGS = ["rule", "chance", "completion", "nopoint"]
READINGS_ALL = READINGS + ["lines"]  # state 2: the fifth reading, the lines a range was cut from
SHAPES = ["flat", "peaked"]
CODERS = ["both", "atelier", "field"]  # state 3: under the fifth reading, whose coding of the lines

# ---------------------------------------------------------------------------------------------
# The passages this practice read itself (beyond the Field's). Each is found again in a copy when --texts is given;
# the result is recorded, never assumed.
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
    # state 3: the 2023 report's sentence that moved the reefs' central estimate, read in its own text for the first time
    {"id": "R23-reef", "doc": "R23", "file": "r23.txt",
     "text": "should be adjusted, narrowing and lowering the range to 1-1.5°C, with a middle estimate of 1.2°C, marked by the multi-year global coral reef bleaching events of 2015-2017"},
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
            "url": "https://global-tipping-points.org/download/1418/", "file": "r25.pdf",
            "sha256": "947297c20a95f3c4c372d802ff887256777a4cfa400ed31d0f3c8fbdc77ca89b"},
    "B26": {"cite": "Global Tipping Points Report: Cryosphere Briefing (November 2026)",
            "url": "https://global-tipping-points.org/download/4585/", "file": "b26.pdf",
            "sha256": "0bd0d5f3c188d0e378f15b21484bf6a3b2e259cd3ac768ec6338760a6afc532a"},
    "AM22": {"cite": "D. I. Armstrong McKay et al., 'Exceeding 1.5°C global warming could trigger multiple climate tipping points', Science 377, eabn7950 (2022)",
             "url": "https://doi.org/10.1126/science.abn7950", "file": "am22.pdf",
             "copy": "https://dspace.library.uu.nl/server/api/core/bitstreams/83a8794a-3c3b-48b8-8be1-3b17c9604458/content",
             "sha256": "a7879eabdaef79ffb91eab3df30b1d975f2c0761976b40c962bd3a3ea31ee8f3"},
    "AM22SM": {"cite": "Armstrong McKay et al. (2022), Supplementary Materials (text S2, Table S2)",
               "url": "https://www.science.org/doi/suppl/10.1126/science.abn7950/suppl_file/science.abn7950_sm.pdf", "file": "am22sm.pdf",
               "copy": "https://everything.membrane.com/wp-content/uploads/2022/09/trigger-multiple-climate-tipping-points.pdf",
               "sha256": "0beac294c3426a26c0e94215c657143895b95db926d4855b4585172ac120fac3"},
    "R23": {"cite": "Global Tipping Points Report 2023 (T. M. Lenton et al., eds.)",
            "url": "https://report-2023.global-tipping-points.org/download/4608/", "file": "r23.pdf"},
    "IPCC10": {"cite": "M. D. Mastrandrea et al., Guidance Note for Lead Authors of the IPCC Fifth Assessment Report on Consistent Treatment of Uncertainties (IPCC, 2010)",
               "url": "https://www.ipcc.ch/site/assets/uploads/2017/08/AR5_Uncertainty_Guidance_Note.pdf", "file": "ipcc.pdf",
               "sha256": "d5754b11d70c36aed86188bae3427dd1890b1bef0487c8ebcd1682fd7e84a9c2"},
    "EX25": {"cite": "University of Exeter News, '‘New reality’ as world reaches first climate tipping point', 13 October 2025",
             "url": "https://news.exeter.ac.uk/research/new-reality-as-world-reaches-first-climate-tipping-point", "file": "exeter.html",
             "sha256": "758775e4363826182990de16d01ff29ec3fec10d0883680a7134ee0799182902"},
    "K25": {"cite": "R. E. Kopp, E. A. Gilmore, R. L. Shwom et al., '‘Tipping points’ confuse and can distract from urgent climate action', Nature Climate Change 15, 29–36 (2025); accepted manuscript, CC BY",
            "url": "https://doi.org/10.1038/s41558-024-02196-8", "file": "kopp.pdf",
            "copy": "https://research-information.bris.ac.uk/ws/portalfiles/portal/438360127/Tipping_points_commentary_v6_-_authors_manuscript.pdf",
            "sha256": "922f280a30a3d1686c8e6f353f6ba9017368baf167ab77c08da9306d8908592f"},
    "F75": {"cite": "Kit Fine, 'Vagueness, Truth and Logic', Synthese 30 (1975), 265–300",
            "url": "https://doi.org/10.1007/BF00485047"},
}


# ---------------------------------------------------------------------------------------------
# State 2: the lines each range was cut from. The Field's state 2 (codes104s2.json, pinned above) lists every line of
# the 2022 supplement's threshold passage for each element, with its kind and the values it places. This practice
# codes one thing more for every line: what change its own clause dates, against the change the supplement itself
# defines for the element (DEFS below):
#   own    the defined change itself (collapse as the supplement defines it, die-off, dieback, the threshold as
#          such), at the value given
#   part   the change in a part only: a basin, a region, a share short of the definition, "partial", a retreat
#   other  a sign, a stress or another change: bleaching, a heat-stress level, a decline short of collapse, an
#          early-warning signal, a niche, a precipitation threshold, deforestation's share, degradation, thaw that
#          is not abrupt
#   no     the clause says the change did not happen at that value
#   none   the clause names no change (an adjustment, a citation)
# committed: the clause dates a commitment that unfolds later. pts: where one line's values carry different senses,
# the value each sense applies to; otherwise every value carries the line's sense. One coder. SENSE is the coding of
# 5 December as it was made; RECODE (below) is what the check of 17 December changed in it, and why.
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
# The check of 17 December, one standard for every line: the clause's own word for the change decides, against the
# definition's words; a sentence of the main text decides only where the clause names no change; a substitution the
# supplement makes (gradual thaw for abrupt thaw, degradation for loss) is the supplement's, and the line dates what its
# clause says. Only codes the standard moves are listed; every other code of 5 December stands as it was made.
RECODE = {
    "R1": ("other", None, "70-90% 'severely degraded' at ~1.5°C, ~99% by 2°C: degradation, a word the definition does not use; the supplement bases the range on it and does not say that it stands for the loss (5 December: own)"),
    "W2": ("part", None, "the clause's subject is the retreats of the clause before; 5 December took 'collapse' from the main text (46), which the standard allows only where a clause names no change (5 December: own)"),
    "P1": ("other", [[1.0, "other"], [1.5, "other"]], "thaw, not abrupt thaw, in two past interglacials (5 December: a part at 1.0, its change at 1.5)"),
    "P3": ("other", None, "substantial thaw, not abrupt thaw (5 December: own)"),
    "P4": ("other", None, "substantial thaw, not abrupt thaw (5 December: own)"),
    "P5": ("other", None, "permafrost area committed to loss, not abrupt thaw (5 December: a part)"),
    "P6": ("other", None, "alpine permafrost lost, not abrupt thaw (5 December: a part)"),
    "P7": ("other", None, "regions unsuitable for permafrost peatlands, not abrupt thaw (5 December: a part)"),
}
# The lines that replaced a 2022 bound or estimate since (the Field's in_force_changes), coded the same way; they stand
# in both codings (the Field's check coded the supplement's lines, and of these the 2023 central, as an observed sign).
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

# ---------------------------------------------------------------------------------------------
# State 4, the presentation (18 December 2026): which part. Three claims name a part of West Antarctica. A line that
# dates a part (code `part`) was read, until this state, as speaking to every claim about any part. A part is not any
# part: a claim that names its part is read against a part-line only where the line's part is one the claim names; a
# line whose part lies elsewhere dates, for that claim, another change. A line that names no part keeps its code.
# The claims' parts are their own words (the 2025 report p. 115; the briefing p. 7: "The Amundsen Sea basin ... and the
# Ronne basin"). The lines' parts: their own words (the Amundsen Sea Embayment; Thwaites and Pine Island), and for the
# interglacial line, the works behind it as the Field read them on 18 December (reading 106): its one record is of the
# Weddell Sea Embayment (Turney et al. 2020), its two models are of both polar sheets (Clark et al. 2020) and of the
# whole sheet at other interglacials (Pollard and DeConto 2009). The Ronne basin is read as part of the Weddell Sea
# sector, whose ice streams feed the Filchner-Ronne Ice Shelf (Wright et al. 2014); that is this work's reading, and the
# 2026 study's basin bounds were not compared with the record's site.
SECTOR = {"amundsen": "the Amundsen Sea sector", "weddell": "the Weddell Sea sector"}
CLAIM_PLACE = {"C11": ["amundsen"], "C27": ["amundsen", "weddell"], "C36": ["amundsen"]}
CLAIM_PLACE_WORDS = {"C11": "the Amundsen Sea sector", "C27": "the Amundsen Sea basin and the Ronne basin",
                     "C36": "the Amundsen Sea sector (Hill et al. 2023, as the report gives it)"}
LINE_PLACE = {
    ("atelier", "W2"): "weddell", ("field", "WAIS-2"): "weddell",
    ("atelier", "W14"): "amundsen", ("field", "WAIS-17"): "amundsen",
    ("atelier", "W15"): "amundsen", ("field", "WAIS-18"): "amundsen",
}
LINE_PLACE_WHY = {
    "weddell": "its one record, Turney et al. 2020, is of the Weddell Sea Embayment; its two models, Clark et al. 2020 and Pollard and DeConto 2009, name no sector (the Field's reading 106)",
    "amundsen": "the clause's own words",
}
PART_RULES = ["named", "any"]

# ---------------------------------------------------------------------------------------------
# How a line's values are read (the check, 17 December; the critique of 5 December found an interval's lower end read
# as a dated line, and one mark for "crossed" and "may have crossed"). One standard, for both codings:
#   point    a value at which the clause places the change (one model's event, one study's value, a degree)
#   central  the central value of an interval the clause gives for one estimate
#   lo, hi   the ends of such an interval: they bound the estimate, they do not date the change
# An interval is read in the clause's own figures: "X (Y-Z)" or "Y-Z°C". A line with no value of its own that the
# passage ties to one number of the 2022 range (its minimum, central estimate or maximum) stands at that number,
# "placed", with that number's role: an observation that "supports the lower bound" stands at the lower bound, as a lo.
# A claim of "crossed" (or "likely") holds in its own sense only through a point, a central value or an upper end at
# or below the warming; a lower end, which says only that crossing is possible, grounds "may" and nothing more.
ROLE_FIX = {  # where the text layer loses the dash ("~11.5°C" for "~1-1.5°C") or the clause's figures are not an interval
    ("field", "WAIS-2"): ["lo", "hi"], ("field", "PFAT-2"): ["lo", "hi"],
    ("field", "REEF-1"): ["point", "point"], ("field", "EASB-17"): ["lo", "hi"], ("field", "EASB-18"): ["lo", "hi"],
    ("atelier", "E13"): ["lo", "hi"],  # its values are the ~1-1.5°C of the clause before, as the Field's EASB-17
}
NUM = r"(\d+(?:\.\d+)?)"


def roles_for(quote, values):
    q = html.unescape(quote).replace("–", "-").replace("—", "-").replace("˚", "°")
    role = {}
    for m in re.finditer(NUM + r"\s*°?C?\s*\(\s*" + NUM + r"\s*-\s*" + NUM + r"\s*°?C?\s*\)", q):
        role.setdefault(float(m.group(1)), "central")
        role.setdefault(float(m.group(2)), "lo")
        role.setdefault(float(m.group(3)), "hi")
    for m in re.finditer(r"~?" + NUM + r"\s*-\s*~?" + NUM + r"\s*°C", q):
        a, b = float(m.group(1)), float(m.group(2))
        if a < b:
            role.setdefault(a, "lo")
            role.setdefault(b, "hi")
    return [role.get(float(v), "point") for v in values]


def lines_verdict(kind, part, lines, w, where=None):
    """The fifth reading: a range read as the lines it was cut from. A claim holds in its own sense when a line that
    dates its change (or, for a claim about a part, a part) places a value at or below the warming; a claim of
    'crossed' only through a point, central value or upper end, a claim of 'may' through any value. A denial holds
    where a line says the change did not happen at or above the warming. where: the parts a claim names (state 4);
    a part-line whose part lies elsewhere dates another change for it."""
    match = {"own", "part"} if part else {"own"}
    pts = []
    for l in lines:
        moved = bool(where) and part and l.get("place") and l["place"] not in where
        for p in l["pts"]:
            pts.append([p[0], "other" if moved and p[1] == "part" else p[1]] + list(p[2:]))
    ind = [p[0] for p in pts if p[1] in match and p[2] in ("point", "central", "hi")]
    anyv = [p[0] for p in pts if p[1] in match]
    reach = {p[1] for p in pts if p[0] <= w + EPS and p[1] in ("own", "part", "other")}
    if kind == "not":
        if any(v <= w + EPS for v in ind):
            return "lines-against"
        if any(p[1] == "no" and p[0] >= w - EPS for p in pts):
            return "lines-no"
        return "lines-quiet"
    if kind in ("point", "likely"):
        if any(v <= w + EPS for v in ind):
            if not part and all(v <= w + EPS for v in ind):
                return "lines-all"
            return "lines-own"
        if any(v <= w + EPS for v in anyv):
            return "lines-modal"
    elif kind == "may":
        if any(v <= w + EPS for v in anyv):
            return "lines-own"
    rest = reach - match
    if not rest:
        return "lines-none"
    if rest == {"part"}:
        return "lines-part"
    if rest == {"other"}:
        return "lines-other"
    return "lines-equivocal"


def fetch_field(name, commit, prefix=""):
    os.makedirs(CACHE, exist_ok=True)
    path = os.path.join(CACHE, prefix + name)
    if not os.path.exists(path):
        with urllib.request.urlopen(RAW.format(c=commit) + name, timeout=60) as r:
            data = r.read()
        with open(path, "wb") as f:
            f.write(data)
    raw = open(path, "rb").read()
    return json.loads(raw), hashlib.sha256(raw).hexdigest()


def norm(s):
    """Text for finding a quotation again. Dashes and hyphens are dropped on both sides: the supplement's text layer
    loses the dash of some ranges ('~11.5°C' for '~1-1.5°C') and joins words hyphenated at a line end."""
    s = html.unescape(s)
    s = s.replace("­", "").replace("ﬁ", "fi").replace("ﬂ", "fl").replace("˚", "°")
    s = re.sub(r"[’‘]", "'", s)
    s = re.sub(r"[“”]", '"', s)
    s = re.sub(r"\s*[‐‑‒–—-]\s*", "", s)
    s = s.replace("°", "o").replace("º", "o")
    s = re.sub(r"\s+", " ", s)
    return s.strip().lower()


def pages_of(path):
    raw = open(path, encoding="utf-8", errors="replace").read()
    if path.endswith(".html"):
        raw = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", raw, flags=re.S)
        raw = re.sub(r"<[^>]+>", " ", raw)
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
# The verdicts of the four readings. The same rules stand in work.js (for a warming the visitor drags), and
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
    texts = sys.argv[sys.argv.index("--texts") + 1] if "--texts" in sys.argv else None
    docsdir = sys.argv[sys.argv.index("--docs") + 1] if "--docs" in sys.argv else None

    codes1, codes1_sha = fetch_field("codes104.json", FIELD_COMMIT)
    data, data_sha = fetch_field("data104.json", FIELD_COMMIT)
    quotes, quotes_sha = fetch_field("quotes104.json", FIELD_COMMIT)
    codes2, codes2_sha = fetch_field("codes104s2.json", FIELD2_COMMIT, "s2-")
    codes3, codes3_sha = fetch_field("codes105.json", FIELD3_COMMIT, "c105-")
    res3, res3_sha = fetch_field("results105.json", FIELD3_COMMIT, "c105-")
    codes4, codes4_sha = fetch_field("codes106.json", FIELD4_COMMIT, "c106-")
    res4, res4_sha = fetch_field("results106.json", FIELD4_COMMIT, "c106-")
    present = json.load(open(os.path.join(HERE, "data", "present.json"), encoding="utf-8"))
    assert all(x["found"] for x in present["passages"]), "present.py: a passage was not found again"

    # ---- the twelve elements, as the Field's check reconciled them (17 December)
    old = {e["id"]: e for e in codes1["elements"]}
    am22t = {e["id"]: e["am22_table1"] for e in codes3["part_c"]["elements"]}
    elements = []
    moved = []
    for e in codes3["part_a"]["elements"]:
        t, b, o = e["threshold"], e["basis"], old[e["id"]]
        rests = [k for k in ("obs", "paleo", "model") if b.get(k) == "yes"]
        rests_old = [k for k in ("obs", "paleo", "model") if o["basis"].get(k) == "yes"]
        for k in ("min", "central", "max"):
            if t[k] != o["threshold"][k]:
                moved.append({"element": e["id"], "what": k, "first": o["threshold"][k], "check": t[k]})
        if rests != rests_old:
            moved.append({"element": e["id"], "what": "rests on", "first": rests_old, "check": rests})
        elements.append({
            "id": e["id"], "name": e["name"], "min": t["min"], "central": t["central"], "max": t["max"],
            "printed": t["printed"], "am22": o.get("am22_threshold"), "am22_table1": am22t[e["id"]],
            "changed": t.get("changed"), "changed_quote": t.get("changed_quote"), "changed_doc": t.get("changed_doc"),
            "rests": rests, "rests_first": rests_old,
        })
    E = {e["id"]: e for e in elements}

    # ---- the lines, in two codings
    def placed(tie, eid):
        return am22t[eid][tie], {"min": "lo", "central": "central", "max": "hi"}[tie]

    # coding A: this work's list (the Field's state 2) and this work's codes, recoded at the check where the standard moves them
    assert set(SENSE) == {l["id"] for e2 in codes2["elements"] for l in e2["lines"]}, "SENSE must code every line"
    by2 = {e2["id"]: e2 for e2 in codes2["elements"]}
    # the lines that restate the 2022 numbers as following a source (the Field's code `echo`, its ruling R24)
    echo_first = {l["first"] for e3 in codes3["part_c"]["elements"] for l in e3["lines"]
                  if l.get("echo") == "yes" and l.get("first")}
    LINES_A = {}
    for e in elements:
        ls = []
        for l in by2[e["id"]]["lines"]:
            sense, committed, note, pts = SENSE[l["id"]]
            first = sense
            if l["id"] in RECODE:
                sense, rpts, why = RECODE[l["id"]]
                pts = rpts if rpts is not None else (None if pts is None else [[v, sense] for v, _ in pts])
                note = why
            vals = l.get("values") or []
            plc = None
            if not vals and l.get("places") in ("min", "central", "max"):
                v, r = placed(l["places"], e["id"])
                full = [[v, sense, r, True]]
                plc = l["places"]
            else:
                base = pts if pts is not None else [[v, sense] for v in vals]
                rl = ROLE_FIX.get(("atelier", l["id"])) or roles_for(l["quote"], [v for v, _ in base])
                full = [[v, s, r, False] for (v, s), r in zip(base, rl)]
            ls.append({"id": l["id"], "doc": "AM22SM", "kind": l["kind"], "places": l.get("places"), "values": vals,
                       "quote": l["quote"], "sense": sense, "first": first, "recoded": l["id"] in RECODE,
                       "committed": committed, "note": note, "pts": full, "placed": plc, "ews": bool(l.get("ews")),
                       "echo": l["id"] in echo_first, "values_from": l.get("values_from") or l.get("values_note")})
        for c in by2[e["id"]].get("in_force_changes", []):
            sense, note = CHANGE_SENSE[(e["id"], c["bound"])]
            r = {"min": "lo", "central": "central", "max": "hi"}.get(c["bound"], "point")
            ls.append({"id": f"{e['id']}-{c['doc']}-{c['bound']}", "doc": c["doc"], "kind": c["kind"], "places": c["bound"],
                       "values": [c["value"]], "quote": c["quote"], "sense": sense, "first": sense, "recoded": False,
                       "committed": False, "note": note, "pts": [[c["value"], sense, r, False]], "placed": None, "ews": False,
                       "echo": False, "values_from": None, "later": True})
        LINES_A[e["id"]] = ls

    # coding B: the Field's check list (four blind readers, reconciled), its codes; the same reading of values
    LINES_B = {}
    smap = {"defined": "own"}
    agree_rows = []
    for e3 in codes3["part_c"]["elements"]:
        eid = e3["id"]
        ls = []
        for l in e3["lines"]:
            sense = smap.get(l["sense"], l["sense"])
            vals = l["values"] or []
            plc = None
            if not vals and len(l["ties"]) == 1 and l["ties"][0] in ("min", "central", "max"):
                v, r = placed(l["ties"][0], eid)
                full = [[v, sense, r, True]]
                plc = l["ties"][0]
            else:
                rl = ROLE_FIX.get(("field", l["id"])) or roles_for(l["quote"], vals)
                full = [[v, sense, r, False] for v, r in zip(vals, rl)]
            ls.append({"id": l["id"], "doc": "AM22SM", "kind": l["kind"], "values": vals, "quote": l["quote"],
                       "sense": sense, "first_line": l.get("first"), "pts": full, "placed": plc, "echo": l.get("echo") == "yes",
                       "horizon": l.get("horizon"), "observes": l.get("observes"), "page": l.get("page"),
                       "note": "; ".join(ch.get("why", "") for ch in l.get("check", []) if ch.get("code") == "sense")})
            if l.get("first") and l.get("atelier"):
                a = next(x for x in LINES_A[eid] if x["id"] == l["first"])
                agree_rows.append((l["first"], l["atelier"]["sense"], a["sense"], sense))
        for x in LINES_A[eid]:
            if x.get("later"):
                ls.append(dict(x, note=x["note"] + " (coded by this work; the Field's check coded the supplement's lines)"))
        LINES_B[eid] = ls
    LINES = {"atelier": LINES_A, "field": LINES_B}
    # state 4: each line's part, where it names one or the Field's reading 106 places it
    for c, LL in LINES.items():
        for ls in LL.values():
            for l in ls:
                pl = LINE_PLACE.get((c, l["id"]))
                l["place"] = pl
                l["place_why"] = LINE_PLACE_WHY[pl] if pl else None
    assert all(any(l["id"] == lid for ls in LINES[c].values() for l in ls) for c, lid in LINE_PLACE), "LINE_PLACE"

    # agreement on what each line dates: the Field's readers against this work's codes of 5 December (the Field's own
    # figure), the Field's reconciled codes against the same, and against this work's codes after the check
    def kappa(pairs):
        n = len(pairs)
        po = sum(1 for a, b in pairs if a == b) / n
        cats = {x for p in pairs for x in p}
        pe = sum((sum(1 for a, _ in pairs if a == c) / n) * (sum(1 for _, b in pairs if b == c) / n) for c in cats)
        return round((po - pe) / (1 - pe), 3)
    pre = [(a1, b) for _, a1, _, b in agree_rows]
    post = [(a2, b) for _, _, a2, b in agree_rows]
    agreement = {
        "readers_vs_first": res3["agreement"]["part_c"]["sense_vs_atelier"],
        "reconciled_vs_first": {"n": len(pre), "agree": sum(1 for a, b in pre if a == b), "kappa": kappa(pre)},
        "reconciled_vs_check": {"n": len(post), "agree": sum(1 for a, b in post if a == b), "kappa": kappa(post)},
        "differ": [{"line": i, "atelier": a2, "field": b} for i, _, a2, b in agree_rows if a2 != b],
    }

    warming = [{"id": m["id"], "label": m["label"], "value": m["value"], "from": m["from"],
                "baseline": m["baseline"]} for m in data["measures"]]
    W = [m["value"] for m in warming]

    found_path = os.path.join(HERE, "data", "found.json")
    found = json.load(open(found_path)) if os.path.exists(found_path) else {}
    pages = {}
    if texts:
        found = {"read_on": "2026-12-17", "texts": {}, "passages": {}, "lines": {}}
        for f in ("r25.txt", "b26.txt", "r23.txt", "am22.txt", "am22sm.txt", "kopp.txt", "ipcc.txt", "exeter.html"):
            p = os.path.join(texts, f)
            if os.path.exists(p):
                pages[f] = pages_of(p)
                found["texts"][f] = hashlib.sha256(open(p, "rb").read()).hexdigest()
    docfile = {"R25": "r25.txt", "B26": "b26.txt", "R23": "r23.txt", "AM22SM": "am22sm.txt"}
    checked_docs = {}
    if docsdir:
        for k, d in DOCS.items():
            p = os.path.join(docsdir, d.get("file", "-"))
            if os.path.exists(p):
                h = hashlib.sha256(open(p, "rb").read()).hexdigest()
                checked_docs[k] = {"sha256": h, "same": (h == d.get("sha256")) if d.get("sha256") else None}
        found["docs"] = checked_docs
    elif found.get("docs"):
        checked_docs = found["docs"]

    # ---- the passages: the Field's check (41)
    qpages = {}
    for q in quotes["quotes"]:
        qpages.setdefault((q["doc"], q["quote"]), q.get("pages"))
    first_calls = {c["id"]: c for c in codes1["calls"]}
    passages = []
    for c in codes3["part_b"]["calls"]:
        kind, note = KINDS[c["id"]]
        els = [x for x in c["elements"] if x in E]
        value = None
        if kind == "estimate":
            value = E[els[0]]["central"] if not c["id"] == "C12" else 1.2
        pg = c.get("pages") or qpages.get((c["doc"], c["quote"]))
        if texts and docfile.get(c["doc"]) in pages:
            found["passages"][c["id"]] = find(pages[docfile[c["doc"]]], c["quote"])
        f1 = first_calls.get(c["id"])
        how = "added" if c["id"] in ADDED_AT_CHECK else (
            "recoded" if f1 and (f1["quote"] != c["quote"] or f1["elements"] != c["elements"] or f1["call"] != c["call"]) else "")
        passages.append({
            "id": c["id"], "doc": c["doc"], "quote": c["quote"], "call": c["call"], "what": c["what"],
            "elements": els, "named": c["elements"], "kind": kind, "part": note == "part",
            "note": "" if note == "part" else note, "value": value,
            "grounds": [k for k, v in c["grounds"].items() if v == "yes"], "pages": pg, "check": how,
            "first_quote": f1["quote"] if how == "recoded" and f1["quote"] != c["quote"] else None,
            "place": CLAIM_PLACE.get(c["id"]), "place_words": CLAIM_PLACE_WORDS.get(c["id"]),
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
    own_by = {o["id"]: o["pages"] for o in own}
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
    # every line of both lists, found again in its document
    if texts:
        miss = []
        nl = 0
        for coder, LL in LINES.items():
            for eid, ls in LL.items():
                for l in ls:
                    f = docfile.get(l["doc"])
                    if f in pages:
                        nl += 1
                        if not find(pages[f], l["quote"]):
                            miss.append(f"{coder}:{l['id']}")
        found["lines"] = {"looked_for": nl, "missing": miss}
        assert not miss, miss

    # ---- every verdict at every sourced warming, every reading, both shapes, and under the lines both codings
    def per(p, w, reading, shape, rule="named"):
        if not p["elements"]:
            return {"-": verdict("none", None, None, w, "rule", shape)}
        out = {}
        for x in p["elements"]:
            if p["kind"] in ("estimate", "bound", "none"):
                out[x] = verdict(p["kind"], p["value"], E[x], w, "rule" if reading == "lines" else reading, shape)
            elif reading == "lines":
                where = p["place"] if rule == "named" else None
                a = lines_verdict(p["kind"], p["part"], LINES_A[x], w, where)
                b = lines_verdict(p["kind"], p["part"], LINES_B[x], w, where)
                out[x] = {"atelier": a, "field": b, "both": a if a == b else "coders-differ"}[shape]
            else:
                out[x] = verdict(p["kind"], p["value"], E[x], w, reading, shape)
        return out

    def slots(reading):
        return CODERS if reading == "lines" else SHAPES

    table = {}
    for reading in READINGS_ALL:
        for shape in slots(reading):
            for wi, w in enumerate(W):
                table[f"{reading}|{shape}|{wi}"] = {p["id"]: per(p, w, reading, shape) for p in passages}
            # every reading of the warming at once: a verdict stands only where all five agree
            allv = {}
            for p in passages:
                allv[p["id"]] = {}
                for k in per(p, W[0], reading, shape).keys():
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
    for w in (0.95, 1.0, 1.1, 1.2, 1.25, 1.3, 1.4, 1.45, 1.5, 1.6, 1.8, 2.0, 2.4):
        for reading in READINGS_ALL:
            for shape in slots(reading):
                probes.append({"w": w, "reading": reading, "shape": shape,
                               "counts": count({p["id"]: per(p, w, reading, shape) for p in passages})})

    # per element, at every sourced warming: the rule's word, the chance on both shapes, the position
    el_table = {}
    for e in elements:
        el_table[e["id"]] = [{"rule": rule_word(e, w), "flat": chance(e, w, "flat"),
                              "peaked": chance(e, w, "peaked"), "pos": position(e, w)} for w in W]

    # per element and coding, at every sourced warming: which lines (by sense) place a value at or below it, and
    # whether a line of the element's own change does so with a point, a central value or an upper end
    def reach(ls, w):
        n = {}
        for l in ls:
            for v, s, r, _ in l["pts"]:
                if v <= w + EPS:
                    n[s] = n.get(s, 0) + 1
                    if s == "own" and r in ("point", "central", "hi"):
                        n["ownpt"] = n.get("ownpt", 0) + 1
        return n
    el_lines = {c: {e["id"]: [reach(LINES[c][e["id"]], w) for w in W] for e in elements} for c in ("atelier", "field")}

    def totals(LL):
        t = {}
        for ls in LL.values():
            for l in ls:
                t[l["sense"]] = t.get(l["sense"], 0) + 1
        return t
    sense_totals = {"atelier": totals(LINES_A), "field": totals(LINES_B)}
    first_totals = {}
    for ls in LINES_A.values():
        for l in ls:
            first_totals[l["first"]] = first_totals.get(l["first"], 0) + 1
    n_lines = {c: sum(len(ls) for ls in LINES[c].values()) for c in ("atelier", "field")}
    n_placed = {c: sum(1 for ls in LINES[c].values() for l in ls if l["placed"]) for c in ("atelier", "field")}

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

    # ---- the figures the page states in its prose (filled from here, read back by check_page.mjs)
    L1 = table["lines|both|1"]
    reef_calls = [p for p in passages if "REEF" in p["elements"] and p["kind"] in ("point", "likely", "may")]
    reef_sign_lines = {c: [(l["id"], v) for l in LINES[c]["REEF"] for v, s, r, pl in l["pts"] if v <= 1.4 + EPS] for c in ("atelier", "field")}
    may_claims = [(p["id"], x) for p in passages if p["kind"] == "may" for x in p["elements"]]
    facts = {
        "n_passages": len(passages), "n_claims": claims, "n_added": len(ADDED_AT_CHECK),
        "n_recoded_passages": sum(1 for p in passages if p["check"] == "recoded"),
        "n_point": sum(1 for p in passages if p["kind"] == "point"),
        "n_may_claims": len(may_claims),
        "holds_point": holds["1"]["point"][0], "holds_may": holds["1"]["may"][0],
        "fails_may": holds["1"]["may"][1], "n_estimate_claims": sum(holds["1"]["estimate"]),
        "holds_estimate_1": holds["1"]["estimate"][0], "holds_estimate_all": holds["all"]["estimate"][0],
        "n_lines_a": n_lines["atelier"], "n_lines_b": n_lines["field"],
        "a_own": sense_totals["atelier"].get("own", 0), "a_part": sense_totals["atelier"].get("part", 0),
        "a_other": sense_totals["atelier"].get("other", 0), "a_no": sense_totals["atelier"].get("no", 0),
        "a_none": sense_totals["atelier"].get("none", 0),
        "first_own": first_totals.get("own", 0), "first_part": first_totals.get("part", 0),
        "first_other": first_totals.get("other", 0),
        "n_recoded_lines": len(RECODE), "n_placed_a": n_placed["atelier"], "n_placed_b": n_placed["field"],
        "agree_readers": agreement["readers_vs_first"]["agree"], "agree_readers_n": agreement["readers_vs_first"]["n"],
        "kappa_readers": agreement["readers_vs_first"]["kappa"],
        "agree_check": agreement["reconciled_vs_check"]["agree"], "agree_check_n": agreement["reconciled_vs_check"]["n"],
        "kappa_check": agreement["reconciled_vs_check"]["kappa"],
        "agree_first": agreement["reconciled_vs_first"]["agree"],
        "differ_both_1": sum(1 for pid, d in L1.items() for v in d.values() if v == "coders-differ"),
        "reef_sign_lines": len(reef_sign_lines["atelier"]),
        "narrower_all": res3["bounds"]["w1"]["narrower"], "narrower_defined": res3["bounds"]["w3a"]["narrower"],
        "wider_defined": res3["bounds"]["w3a"]["wider"], "too_few_defined": res3["bounds"]["w3a"]["too few"],
        "pfat_flat_1": round(chance(E["PFAT"], 1.4, "flat") * 100, 1),
    }

    # more figures the page states, for the check
    old_pfat = next(m["first"] for m in moved if m["element"] == "PFAT" and m["what"] == "max")
    pf = dict(E["PFAT"], max=old_pfat)
    ownpt_1 = {c: sorted(eid for eid, rows in el_lines[c].items() if rows[1].get("ownpt")) for c in ("atelier", "field")}
    differ_sourced = [sum(1 for d in table[f"lines|both|{wi}"].values() for v in d.values() if v == "coders-differ")
                      for wi in range(len(W))]
    # state 4: which part. The three claims about a named part, on both codings and both rules, at every sourced
    # warming; and how many claims the two codings give the same verdict on, under each rule
    which = {}
    for p in passages:
        if not p["place"]:
            continue
        which[p["id"]] = {f"{rule}|{c}|{wi}": per(p, w, "lines", c, rule)["WAIS"]
                          for rule in PART_RULES for c in ("atelier", "field") for wi, w in enumerate(W)}
    differ_rule = {rule: [sum(1 for p in passages for v in per(p, w, "lines", "both", rule).values() if v == "coders-differ")
                          for w in W] for rule in PART_RULES}
    facts.update({
        "n_reef_claims": len(reef_calls), "n_own_found": len(OWN), "n_defs": len(defs),
        "n_lines_found": found.get("lines", {}).get("looked_for", 0),
        "n_docs_same": sum(1 for v in checked_docs.values() if v.get("same") is True),
        "n_docs_before": sum(1 for v in checked_docs.values() if v.get("same") is not None),
        "pfat_flat_first": round(chance(pf, 1.4, "flat") * 100, 1),
        "agree_sourced": min(claims - d for d in differ_sourced), "differ_sourced_max": max(differ_sourced),
        "agree_sourced_any": min(claims - d for d in differ_rule["any"]),
        "n_place_claims": len(which), "n_place_lines": len(LINE_PLACE) // 2,
        "present_found": sum(1 for x in present["passages"] if x["found"]), "present_n": len(present["passages"]),
        "w46_same": present["docs"]["W46"]["sha256"] == res4["sources"]["W46"]["sha256"],
        "field_works_same": res4["agreement"]["part_b_works_same_codes"], "field_works_n": res4["agreement"]["part_b_works"],
        "kappa_first": agreement["reconciled_vs_first"]["kappa"],
        "n_may_own": sum(1 for p in passages if p["kind"] == "may" for x in p["elements"] if L1[p["id"]][x] == "lines-own"),
        "n_may_echo": sum(1 for p in passages if p["kind"] == "may" for x in p["elements"]
                          if x in ("GrIS", "SPG") and L1[p["id"]][x] == "lines-own"),
        "n_may_wais_whole": sum(1 for p in passages if p["kind"] == "may" and not p["part"] for x in p["elements"]
                                if x == "WAIS"),
        "n_indicative": sum(1 for p in passages if p["kind"] in ("point", "likely") for x in p["elements"]),
        "n_about_number": sum(1 for p in passages if p["kind"] in ("estimate", "bound") for x in p["elements"]),
        "n_norange": sum(1 for p in passages if p["kind"] == "none"),
        "n_reef_point": sum(1 for p in passages if p["kind"] == "point" and "REEF" in p["elements"]),
        "n_pfat_point": sum(1 for p in passages if p["kind"] == "point" and "PFAT" in p["elements"]),
    })

    # ---- the check of 17 December: what state 2 claimed, and what a second reading against the sources found
    def pp(h):
        return ("p. " + ", ".join(str(x) for x in h)) if h and h[0] else "a page the text layer does not number"
    f = facts
    CHECK = [
        {"id": "reefs", "verdict": "corrected", "weakest": True, "where": "plain words, IV",
         "claim": "At 1.4°C the only reef line with a value at or below it is the 2023 report's 1.2°C, marked by the bleaching of 2015 to 2017: a trigger seen, in the second sense; in the first, nothing, for its one line stands at 1.5°C. On the last twelve months the 1.5°C line is reached.",
         "finding": f"The weakest claim, chased to the supplement's reef paragraph ({pp(defs['REEF']['pages'])}). On one standard for every line (the clause's own word for the change decides; the Field's blind readers ruled the same way), no reef line dates the change the supplement defines, a 90% loss, at any warming. The 1.5°C line says 70-90% of reefs are 'severely degraded', a word the definition does not use, and the Field's readers code it so too. At 1.4°C two reef lines stand at or below the warming in both codings, and both date bleaching: the 2023 middle estimate, 1.2°C, 'marked by' the events of 2015-2017 (2023 report, {pp(own_by['R23-reef'])}), and mass bleaching 'five times since 1998' on the Great Barrier Reef, a line with no value of its own that the supplement places at its lower bound, 1.0°C, as support. Recurring bleaching is what the supplement's models take as the threshold of die-off, 'twice a decade'. So every one of the {f['n_reef_claims']} reef claims that says or may say crossed rests at 1.4°C on signs of that trigger and on no line of the change, and so it does on the last twelve months. The Field, answering this work's question of 5 December, finds the same from its side: an observation sets a number for two thresholds, the reefs' central estimate and Greenland's floor, and observes the defined change for none."},
        {"id": "sentences", "verdict": "corrected", "where": "II, VI",
         "claim": "The 31 sentences. A sentence about several elements makes one claim per element, 40 in all.",
         "finding": f"The Field's check found {f['n_passages']} passages: {f['n_added']} more, among them the 2025 report's own count of 'up to five' and the briefing's table, whose 'May already be crossed' now counts once for its three rows; the gyre's 'lower bound is already behind us' is now read as a call. {f['n_claims']} claims in all. The added passages are coded here by the rules the first 31 were coded by."},
        {"id": "narrower", "verdict": "corrected", "where": "IV",
         "claim": "Narrower than the cited estimates for nine of the twelve elements (the Field's answer to this work's question, 5 December).",
         "finding": f"Narrower than the span of every cited estimate for {f['narrower_all']} of twelve, which holds. On the estimates of the defined change alone, the Field's check finds the 2022 range narrower for {f['narrower_defined']} (Greenland, the Amazon), wider for {f['wider_defined']}, and for {f['too_few_defined']} (the reefs, permafrost, the monsoon) too few such estimates to say."},
        {"id": "permafrost-bound", "verdict": "corrected", "where": "I",
         "claim": "Permafrost: 1.5°C (1.0-2.3).",
         "finding": f"The 2025 report prints 2.4°C as permafrost's upper bound, as the 2022 supplement's own text does; the 2022 main text prints 2.3. The Field's check takes the number the 2025 report prints. No verdict moves; the flat chance at 1.4°C falls from {f['pfat_flat_first']} % to {f['pfat_flat_1']} %."},
        {"id": "wais-rests", "verdict": "corrected", "where": "I",
         "claim": "West Antarctic Ice Sheet: rests on paleo, model.",
         "finding": "On the reports' main texts no passage ties past climate to West Antarctica's number: the 2025 report names the Pliocene as evidence that the sheet can collapse. The Field's check codes it so, and the row now says model; under the fifth reading the supplement's lines show where it does tie the lower bound to the Last Interglacial."},
        {"id": "ice-modal", "verdict": "corrected", "where": "IV",
         "claim": "At the report's 1.4°C the ice sheets' and the gyre's modal sentences each have a line of their own sense at or below.",
         "finding": f"Not West Antarctica's. No line of its change stands at or below 1.4°C in either coding: the one that did, past retreats in interglacials at ~1-1.5°C, had been raised to the whole change on the main text's word, and on the one standard it dates retreats. Its {f['n_may_wais_whole']} modal claims about the whole sheet rest on parts and signs only, its two about a sector on parts. Greenland's and the gyre's {f['n_may_echo']} rest in their own sense on one line each, the lower end of the range itself restated as following one study (the Field codes both lines an echo): a lower end licenses 'possible', which is the rule for words again, not a dated change."},
        {"id": "amoc", "verdict": "held", "where": "IV",
         "claim": "The overturning's [modal sentence has a line] exactly at it (a value one model gives in the supplement's Table S2).",
         "finding": "Held, in both codings, with its limit named. The clause says ~1.9°C; the supplement's Table S2 gives the cited database's collapses at 1.4, 1.6 and 1.9°C, and the Field's check restores them (its ruling R22). One model's event at the bottom of the range is the only line of any element's change, at a point, a central value or an upper end, at or below 1.4°C."},
        {"id": "permafrost", "verdict": "corrected", "where": "IV, I",
         "claim": "Permafrost's [modal sentences], in the briefing's 'up to five', only a part. (Under the fifth reading, state 2 let 'localised abrupt permafrost thaw is already underway' hold through a part and did not say that this reading alone turned it.)",
         "finding": "Every permafrost line dates thaw that is not abrupt; the supplement bases the range on gradual thaw by an assumption it states. On the one standard none dates the change or a part of it, so five lines coded otherwise on 5 December are recoded. The two sentences that call localised abrupt thaw 'already underway' and the three modal ones rest at 1.4°C on another change only; the first of them no longer holds under the fifth reading."},
        {"id": "denials", "verdict": "added", "where": "I, II",
         "claim": "(State 2 let a denial stand under the fifth reading wherever no line of its change was reached.)",
         "finding": "A denial now needs a line too. The East Antarctic basins' two rest on lines that say substantial retreat was not found in the last interglacial (~1-1.5°C) and that current warming is insufficient. The Amundsen sector's, from a modelling study, rests on no line either way at 1.4°C; on the last twelve months this work's coding contradicts it through past retreats at up to 1.5°C while the Field's readers' does not, the one claim at a sourced warming where the two codings part."},
        {"id": "modal-force", "verdict": "added", "where": "I",
         "claim": "This reading asks what a line dates, not how sure a sentence is: one line marks 'crossed' and 'may have crossed' alike.",
         "finding": f"The critique found the fifth reading had dropped the difference the first four keep. A 'crossed' now holds through a line only by a point, a central value or an upper end at or below the warming; the lower end of an interval grounds 'may' and nothing more. Each value carries its role, read from the clause's own figures, and a line with no value of its own stands, marked, at the 2022 number it supports ({f['n_placed_a']} such lines here, {f['n_placed_b']} in the Field's list). At the sourced warmings this moves no verdict: none of the {f['n_indicative']} claims that say crossed or likely has a line of its change at any value; all are the reefs' and permafrost's."},
        {"id": "second-coder", "verdict": "added", "where": "I, IV, VI",
         "claim": "One coder for what each line dates, too.",
         "finding": f"The Field's check gave this work's 99 lines to blind readers. They agree with its codes of 5 December on {f['agree_readers']} of {f['agree_readers_n']} (kappa {f['kappa_readers']}); the Field's reconciled codes on {f['agree_first']} (kappa {f['kappa_first']}), and on {f['agree_check']} (kappa {f['kappa_check']}) after this check's {f['n_recoded_lines']} recodes, which were made with the Field's codebook in view, so that rise is not independent. The fifth reading now runs on both codings, the Field's list of {f['n_lines_b']} lines and this work's {f['n_lines_a']}, and by default keeps a verdict only where they agree: at every sourced warming they agree on at least {f['agree_sourced_any']} of {f['n_claims']} claims."},
        {"id": "holds", "verdict": "corrected", "where": "IV",
         "claim": "Of the six indicatives about the point, none holds on all four readings; of the nineteen modal claims, eighteen do. The seven claims about the central estimate hold too, by arithmetic.",
         "finding": f"Recounted on {f['n_passages']} sentences: none of the {f['n_indicative']} claims that say crossed or likely of the point holds on all four readings at 1.4°C; {f['holds_may']} of {f['n_may_claims']} modal claims do, and again only the overturning's fails, at the bottom of its range. The {f['n_about_number']} claims about a number hold by arithmetic at 1.4°C and fail on the twenty-year mean."},
        {"id": "texts", "verdict": "held", "where": "VI",
         "claim": "It found every one of the 31 passages again, on the Field's pages, in text extracted from the documents it fetched on 4 December 2026.",
         "finding": f"Fetched again on 17 December: {f['n_docs_same']} of the {f['n_docs_before']} documents read before came byte for byte the same; the authors' manuscript of Kopp and co-authors came with a third hash, and the Exeter page is generated anew on each visit. In today's copies every quotation was found again: the {f['n_passages']} passages, {f['n_own_found']} of this work's own, {f['n_defs']} definitions and all {f['n_lines_found']} lines of both lists. The 2023 report was read in its own text for the first time."},
        {"id": "abrams", "verdict": "held", "where": "VI",
         "claim": "The studies its Box 2.3.1 cites (Abrams et al., 2023) may [say how the chance is spread], and they are not yet read.",
         "finding": "Still not read. The publisher served a script challenge, no open copy was found, and a route through a third-party extraction service was refused by this machine's own guard and not tried again. The two shapes of the chance stay this work's assumption."},
        {"id": "central9", "verdict": "held", "where": "I",
         "claim": "Nine of the twelve central estimates are the 2022 assessment's, not printed in the 2025 report.",
         "finding": "Held on the Field's check: the 2025 report prints central estimates for three elements, the reefs, the Amazon and the boreal forest."},
        {"id": "reef-chance", "verdict": "held", "where": "I, III",
         "claim": "Reefs at 1.4°C: 80 % on a flat chance, 93.3 % on a peaked one.",
         "finding": "Held; the reefs' numbers did not move."},
    ]
    check = {"what": "Already Behind Us, state 3 (2026-12-17): the check. State 2's claims read a second time against copies of their sources fetched today, the weakest chased to its source, the critique of 5 December and the Field's correction of 17 December answered. Verdicts are this practice's reading.",
             "date": "2026-12-17", "items": CHECK,
             "counts": {v: sum(1 for c in CHECK if c["verdict"] == v) for v in ("held", "corrected", "added")}}

    out = {
        "work": "Already Behind Us",
        "state": 4,
        "built": "2026-12-18",
        "field": {"study": codes1["study"], "commit": FIELD_COMMIT, "tree": TREE.format(c=FIELD_COMMIT),
                  "sha256": {"codes104.json": codes1_sha, "data104.json": data_sha, "quotes104.json": quotes_sha}},
        "field2": {"study": codes2["study"], "state": codes2["state"], "commit": FIELD2_COMMIT, "tree": TREE.format(c=FIELD2_COMMIT),
                   "sha256": {"codes104s2.json": codes2_sha}},
        "field3": {"check": codes3["check"], "commit": FIELD3_COMMIT, "tree": TREE.format(c=FIELD3_COMMIT),
                   "sha256": {"codes105.json": codes3_sha, "results105.json": res3_sha}},
        "field4": {"reading": codes4["reading"], "commit": FIELD4_COMMIT, "tree": TREE.format(c=FIELD4_COMMIT),
                   "sha256": {"codes106.json": codes4_sha, "results106.json": res4_sha},
                   "works": codes4["part_b"]["works"], "line": codes4["part_b"]["line"]["quote"],
                   "collapse_from_a_record": res4["conductor"]["collapse_from_a_record"],
                   "modelled": res4["conductor"]["modelled"], "line_sense": res4["conductor"]["line_sense"]},
        "present": present, "which": which, "differ_rule": differ_rule, "sector": SECTOR,
        "part_rules": PART_RULES,
        "readings_all": READINGS_ALL, "coders": CODERS, "lines": LINES, "defs": defs, "el_lines": el_lines,
        "sense_totals": sense_totals, "n_lines": n_lines, "agreement": agreement, "moved": moved,
        "docs": DOCS, "checked_docs": checked_docs, "elements": elements, "warming": warming, "passages": passages,
        "own": own, "fine": FINE, "readings": READINGS, "shapes": SHAPES, "table": table, "counts": counts,
        "claims": claims, "probes": probes, "holds": holds, "el_table": el_table, "settled": settled,
        "found": found, "facts": facts, "check": check,
    }

    print("passages", len(passages), "claims", claims)
    for k in ("rule|flat|1", "chance|flat|1", "chance|peaked|1", "completion|flat|1", "nopoint|flat|1",
              "completion|flat|all", "rule|flat|all", "lines|both|1", "lines|atelier|1", "lines|field|1", "lines|both|all"):
        print(k, dict(sorted(counts[k].items())))
    print("settled", settled)
    print("lines", n_lines, "by sense", sense_totals, "first", first_totals)
    print("agreement", {k: v for k, v in agreement.items() if k != "differ"})
    print("facts", facts)
    print("moved", moved)
    if texts:
        print("lines found", found["lines"])

    # ---- assertions: the figures the page states
    assert len(passages) == 41 and claims == 58, (len(passages), claims)
    assert facts["n_point"] == 8 and facts["n_may_claims"] == 29
    ind_point = [p for p in passages if p["kind"] == "point"]
    assert {x for p in ind_point for x in p["elements"]} == {"REEF", "PFAT"}
    # under the rule, at the report's own warming (index 1), no indicative about the point is within the rule
    assert all(table["rule|flat|1"][p["id"]][x] == "beyond" for p in ind_point for x in p["elements"])
    # at the report's own warming no element stands past the top of its range
    assert all(position(e, 1.4) != "past" for e in elements)
    # across all five readings of the warming, crossing is settled for no element; settled false for three
    assert sorted(k for k, v in settled.items() if v == "true") == []
    assert sorted(k for k, v in settled.items() if v == "false") == ["EAIS", "EASB", "WAM"]
    # reefs at the report's 1.4: flat 80 %, peaked 93.3 %; permafrost's upper bound moved to 2.4 (the Field's check)
    assert abs(chance(E["REEF"], 1.4, "flat") - 0.8) < 1e-9
    assert abs(chance(E["REEF"], 1.4, "peaked") - (1 - 0.01 / 0.15)) < 1e-9
    assert E["PFAT"]["max"] == 2.4 and abs(chance(E["PFAT"], 1.4, "flat") - 0.4 / 1.4) < 1e-9
    # at the report's own warming: no indicative about the point holds on all four readings; every modal claim but
    # the overturning's does (1.4°C is the bottom of its range, where a chance is still nothing)
    assert holds["1"]["point"] == [0, 8] and holds["1"]["likely"] == [0, 1]
    assert holds["1"]["may"] == [28, 1]
    assert [(p["id"], x) for p in passages if p["kind"] == "may" for x in p["elements"]
            if table["chance|flat|1"][p["id"]][x] != "within"] == [("C06", "AMOC")]
    assert holds["1"]["estimate"] == [9, 0] and holds["all"]["estimate"] == [0, 9]
    # the lines: every reef sentence rests at 1.4 only on signs, in both codings; none dates the 90% loss
    for c in ("atelier", "field"):
        assert not [l for l in LINES[c]["REEF"] for v, s, r, pl in l["pts"] if s == "own"], c
    assert all(L1[p["id"]]["REEF"] == "lines-other" for p in reef_calls) and len(reef_calls) == 10
    assert sorted(reef_sign_lines["atelier"]) == [("R4", 1.0), ("REEF-R23-central", 1.2)]
    assert sorted(reef_sign_lines["field"]) == [("REEF-5", 1.0), ("REEF-R23-central", 1.2)]
    # even on the last twelve months (1.55) no reef line dates the change
    assert all(table["lines|both|4"][p["id"]]["REEF"] == "lines-other" for p in reef_calls)
    # Greenland and the gyre: 'may' grounded only by the lower end of the threshold's own cited interval
    for x, lo in (("GrIS", 0.8), ("SPG", 1.1)):
        for c in ("atelier", "field"):
            g = [(l["id"], v, r) for l in LINES[c][x] for v, s, r, pl in l["pts"] if s == "own" and v <= 1.4 + EPS]
            assert g and all(r == "lo" and abs(v - lo) < EPS for _, v, r in g), (x, c, g)
        assert all(L1[p["id"]][x] == "lines-own" for p in passages if x in p["elements"] and p["kind"] == "may")
    # West Antarctica: no line of its change at or below 1.4 in either coding; whole-sheet modals only through parts and signs
    for c in ("atelier", "field"):
        assert not [1 for l in LINES[c]["WAIS"] for v, s, r, pl in l["pts"] if s == "own" and v <= 1.4 + EPS], c
    assert all(L1[p["id"]]["WAIS"] == "lines-equivocal" for p in passages
               if "WAIS" in p["elements"] and p["kind"] == "may" and not p["part"])
    assert all(L1[p["id"]]["WAIS"] == "lines-own" for p in passages if "WAIS" in p["elements"] and p["kind"] == "may" and p["part"])
    # the overturning: exactly at 1.4, one model's event in Table S2, in both codings
    assert L1["C06"]["AMOC"] == "lines-own" and table["lines|both|0"]["C06"]["AMOC"] == "lines-none"
    # permafrost: every line dates thaw that is not abrupt, in both codings; C30 and C41 only through another change
    for c in ("atelier", "field"):
        assert not [l for l in LINES[c]["PFAT"] for v, s, r, pl in l["pts"] if s in ("own", "part") and v <= 1.4 + EPS], c
    assert L1["C30"]["PFAT"] == "lines-other" and L1["C41"]["PFAT"] == "lines-other"
    # the denials: the East Antarctic basins' rest on lines that say the change did not happen; the sector's on none
    assert L1["C31"]["EASB"] == "lines-no" and L1["C40"]["EASB"] == "lines-no" and L1["C36"]["WAIS"] == "lines-quiet"
    assert facts["differ_both_1"] == 0
    # the Greenland and gyre lines at or below 1.4 are echoes of the range itself; one line of any change at 1.4 (the AMOC's)
    for x in ("GrIS", "SPG"):
        for c in ("atelier", "field"):
            assert all(l["echo"] for l in LINES[c][x] for v, s, r, pl in l["pts"] if s == "own" and v <= 1.4 + EPS), (x, c)
    assert ownpt_1 == {"atelier": ["AMOC"], "field": ["AMOC"]}, ownpt_1
    # state 4: under the named-part rule the codings agree on every claim at every sourced warming; under the rule of
    # state 3 (any part) they part on one, the Amundsen sector's denial on the last twelve months
    assert differ_rule["named"] == differ_sourced == [0, 0, 0, 0, 0] and facts["agree_sourced"] == 58
    assert differ_rule["any"] == [0, 0, 0, 0, 1] and facts["agree_sourced_any"] == 57
    assert which["C36"]["any|atelier|4"] == "lines-against" and which["C36"]["named|atelier|4"] == "lines-quiet"
    assert which["C36"]["any|field|4"] == "lines-quiet"
    assert all(which[c][f"{r}|{k}|1"] == "lines-own" for c in ("C11", "C27") for r in PART_RULES for k in ("atelier", "field"))
    assert res4["conductor"]["collapse_from_a_record"] == [] and res4["conductor"]["line_sense"] == "other"
    assert [w["ref"] for w in codes4["part_b"]["works"]] == ["46", "50", "120"]
    assert facts["w46_same"] and facts["present_found"] == facts["present_n"] == 11
    assert facts["n_may_own"] == 14 and facts["n_may_echo"] == 11 and facts["n_may_wais_whole"] == 9
    assert facts["n_indicative"] == 9 and facts["n_about_number"] == 10 and facts["n_norange"] == 7
    assert facts["n_reef_point"] == 6 and facts["n_pfat_point"] == 2
    assert {p["doc"] for p in passages if p["kind"] == "point" and "REEF" in p["elements"]} == {"R25"}
    assert {p["doc"] for p in passages if p["kind"] == "point" and "PFAT" in p["elements"]} == {"B26"}
    assert facts["n_docs_same"] == 5 and facts["n_docs_before"] == 7 and facts["pfat_flat_first"] == 30.8
    assert len(RECODE) == 8 and agreement["reconciled_vs_first"]["agree"] == 73
    if texts:
        missing = [k for k, v in found["passages"].items() if not v]
        assert not missing, missing
        os.makedirs(os.path.join(HERE, "data"), exist_ok=True)
        json.dump(found, open(found_path, "w"), indent=1, ensure_ascii=False)
        out["found"] = found

    os.makedirs(os.path.join(HERE, "data"), exist_ok=True)
    json.dump(check, open(os.path.join(HERE, "data", "check.json"), "w"), indent=1, ensure_ascii=False)
    json.dump(out, open(os.path.join(HERE, "data", "range.json"), "w"), indent=1, ensure_ascii=False)
    with open(os.path.join(HERE, "data", "range.js"), "w") as f:
        f.write("window.RANGE = " + json.dumps(out, ensure_ascii=False) + ";\n")


if __name__ == "__main__":
    main()
