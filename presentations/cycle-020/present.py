#!/usr/bin/env python3
"""Cannot Be Ruled Out, state 4 (the presentation, 1 December 2026): section VI, a doubt with a day.

Reads the Field's reading 101 at a pinned commit (results101.json and reading101.json, hash checked); fetches the
nuclear regulator's daily event reports that carry the open evaluations of its 2026 log, and the rule they answer
(10 CFR 21.21 and 21.3, from the eCFR's own service); finds every passage the page quotes word for word in those
copies; recomputes each date and interval from the reports themselves and asserts them against the Field's; lays the
log's posting lag and Part 21's clock over this case (the reports due in data/doubt.json, the three words); and writes
data/present.json and data/present.js. Copies of the sources are cached outside the repository and not committed.

Run: python3 present.py [--cache DIR]
"""
import datetime as dt
import hashlib
import html
import json
import os
import re
import statistics
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else os.path.join("/tmp", "cbro-present-cache")
os.makedirs(CACHE, exist_ok=True)
TODAY = "2026-12-01"

FIELD_COMMIT = "3aa02226a173507f03ac5a46cb62852bd32e6f6a"
FIELD_DIR = "artifacts/cycle-020/who-holds-the-doubt"
FIELD_RAW = "https://raw.githubusercontent.com/frankbueltge/field-research/%s/%s/%%s" % (FIELD_COMMIT, FIELD_DIR)
NRC = ("https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/"
       "event-notification-reports/2026/%sen")
ECFR = "https://www.ecfr.gov/api/versioner/v1/full/2026-11-27/title-10.xml?part=21&section=%s"


def fetch(url, name):
    """A direct copy, fetched once with curl into the cache (the eCFR refuses this runtime's own HTTP client and asks
    for compression; curl is a plain, named client and was used as itself)."""
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        subprocess.run(["curl", "-sS", "--fail", "--compressed", "-o", p, url], check=True, timeout=120)
    b = open(p, "rb").read()
    return b, hashlib.sha256(b).hexdigest()


def norm(s):
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-").replace(" ", " ")
    return re.sub(r"\s+", " ", s).strip()


def text_of(b):
    t = b.decode("utf-8", errors="replace")
    return norm(html.unescape(re.sub(r"<[^>]+>", " ", t)))


def block(page_text, n):
    """The text of one event on a daily report, from its number to the next event or the page's end."""
    i = page_text.find("Event Number: %s" % n)
    assert i >= 0, n
    ends = [x for x in (page_text.find("Event Number: ", i + 10), page_text.find("Page Last Reviewed", i)) if x > 0]
    return page_text[i:min(ends) if ends else len(page_text)]


def iso(mdy):
    m, d, y = mdy.split("/")
    return "%s-%02d-%02d" % (y, int(m), int(d))


def days(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days


def plus(a, n):
    return (dt.date.fromisoformat(a) + dt.timedelta(days=n)).isoformat()


def pday(d8):
    return "%s-%s-%s" % (d8[:4], d8[4:6], d8[6:])


MONTHS = {m: i + 1 for i, m in enumerate(["January", "February", "March", "April", "May", "June", "July", "August",
                                         "September", "October", "November", "December"])}


def named_date(q):
    m = re.search(r"(January|February|March|April|May|June|July|August|September|October|November|December) (\d+), (\d{4})", q)
    return "%s-%02d-%02d" % (m.group(3), MONTHS[m.group(1)], int(m.group(2)))


# ---- the Field's reading 101, pinned
R101_B, R101_SHA = fetch(FIELD_RAW % "results101.json", "results101.json")
G101_B, G101_SHA = fetch(FIELD_RAW % "reading101.json", "reading101.json")
R101 = json.loads(R101_B)
G101 = json.loads(G101_B)
ROWS = {r["n"]: r for r in G101["rows"]}
FI = {e["n"]: e for e in R101["interim"]}
assert R101["interim_n"] == 4 and sorted(FI) == [58249, 58325, 58330, 58455]

# ---- the rule, from the eCFR's own service (the version of 27 November 2026, as the Field read it)
SRC = {}
PASS = {}
rule_text = {}
for sec in ("21.21", "21.3"):
    b, sha = fetch(ECFR % sec, "ecfr-%s.xml" % sec)
    rule_text[sec] = norm(html.unescape(re.sub(r"<[^>]+>", " ", b.decode("utf-8"))))
    SRC["ecfr-" + sec] = {"id": "ecfr-" + sec, "cite": "10 CFR %s, as in force on 27 November 2026 (eCFR)" % sec,
                          "url": ECFR % sec, "fetched": TODAY, "how": "direct", "sha256": sha}
RULE = [
    ("rule-60", "21.21", "10 CFR 21.21(a)(1)", "in all cases within 60 days of discovery"),
    ("rule-interim", "21.21", "10 CFR 21.21(a)(2)",
     "if an evaluation of an identified deviation or failure to comply potentially associated with a substantial safety "
     "hazard cannot be completed within 60 days from discovery of the deviation or failure to comply, an interim report "
     "is prepared and submitted to the Commission"),
    ("rule-state", "21.21", "10 CFR 21.21(a)(2)",
     "The interim report should describe the deviation or failure to comply that is being evaluated and should also "
     "state when the evaluation will be completed."),
    ("rule-discovery", "21.3", "10 CFR 21.3, definitions",
     "Discovery means the completion of the documentation first identifying the existence of a deviation or failure to "
     "comply potentially associated with a substantial safety hazard within the evaluation procedures discussed in "
     "§ 21.21(a)."),
]
for pid, sec, where, q in RULE:
    assert norm(q) in rule_text[sec], pid
    PASS[pid] = {"id": pid, "src": "ecfr-" + sec, "where": where, "text": q, "found": "word for word in the copy fetched today"}

# ---- the log's open evaluations, read from the regulator's own daily reports
LOG = [
    {"n": 58249, "who": "Emerson / Fisher", "what": "valve plug and stem bar stock below its certified strength",
     "open_page": "20260422", "end_page": "20260518", "end": "answered",
     "q_open": "Fisher has not yet determined that the issue constitutes a defect or reportable failure to comply but "
               "will provide additional notification if reportability changes.",
     "q_named": "The evaluation is expected to be completed by May 17, 2026.",
     "q_end": "Fisher completed an engineering evaluation and determined that this condition does not represent a "
              "substantial safety hazard."},
    {"n": 58325, "who": "Westinghouse", "what": "a fuel data system that could misjudge fresh fuel in the spent fuel pool",
     "open_page": "20260622", "end_page": "20261001", "end": "answered",
     "q_open": "Westinghouse has discovered a deviation in its fuel data management system that has potential to affect "
               "the criticality calculations for fresh fuel with integral fuel burnable absorbers (IFBAs) in the spent "
               "fuel pool.",
     "q_named": "Westinghouse expects to complete its 10 CFR Part 21 evaluation on or before September 30, 2026.",
     "q_end": "Westinghouse determined that, were the deviation to remain uncorrected, the TracWorks system could "
              "potentially permit storage configurations of fresh IFBA-containing fuel assemblies that in conjunction "
              "with a potential abnormal condition could potentially result in a substantial safety hazard."},
    {"n": 58330, "who": "ABB", "what": "a valve actuator motor that failed at commissioning",
     "open_page": "20260629", "end_page": "20260817", "end": "closed",
     "q_open": "Potential defects were identified in safety-related motors supplied via Flowserve.",
     "q_named": None,
     "q_status": "Per the requirements of 10 CFR 21.21(d) a follow-up notification of evaluation status will be "
                 "submitted on or before August 14, 2026.",
     "status_page": "20260803",
     "q_end": "The extent of condition determination revealed that 150 ft-lb 2-pole, aluminum rotor construction motors "
              "could be affected, which have been evaluated accordingly. This is the final notification report."},
    {"n": 58455, "who": "Curtiss-Wright", "what": "relay contacts slow to change state",
     "open_page": "20260921", "end_page": "20261124", "end": "answered",
     "q_open": "This evaluation is still ongoing, however Curtiss-Wright intends to have the final evaluation and report "
               "completed by November 17, 2026.",
     "q_named": "This evaluation is still ongoing, however Curtiss-Wright intends to have the final evaluation and report "
                "completed by November 17, 2026.",
     "q_end": "TE Connectivity determined that this is not a systemic failure and has implemented a secondary torque "
              "verification following completion of terminal block scaling."},
]
EDGE = {"n": 58118, "who": "RSCC (Marmon)", "what": "a reel of cable found non-compliant; customers' samples still tested",
        "first_page": "20260508", "last_page": "20260910",
        "q_open": "RSCC is awaiting samples from customers to complete our evaluation. As such, the evaluation is ongoing."}

PAGES = {}


def page(d8):
    if d8 not in PAGES:
        b, sha = fetch(NRC % d8, "nrc-%s.html" % d8)
        PAGES[d8] = {"text": text_of(b), "sha256": sha, "url": NRC % d8, "day": pday(d8)}
    return PAGES[d8]


def find(d8, n, q):
    t = block(page(d8)["text"], n)
    assert norm(q) in t, (n, d8, q[:60])
    return t


def update_before(t, q):
    """The date of the update under which a passage stands, from the line 'UPDATE ON mm/dd/yyyy'."""
    i = t.find(norm(q))
    ups = [m for m in re.finditer(r"UPDATE ON (\d\d/\d\d/\d{4})", t) if m.start() < i]
    return iso(ups[-1].group(1)) if ups else None


log = []
for e in LOG:
    n = e["n"]
    t0 = find(e["open_page"], n, e["q_open"])
    notified = iso(re.search(r"Notification Date: (\d\d/\d\d/\d{4})", t0).group(1))
    cites = re.search(r"10 CFR Section: (\S+)", t0).group(1)
    first_posted = pday(e["open_page"])
    assert first_posted == FI[n]["first_posted"] == ROWS[n]["first_posted"] and notified == FI[n]["notified"], n
    pids = {}
    pid = "n%s-open" % n
    PASS[pid] = {"id": pid, "src": "nrc-" + e["open_page"], "where": "EN %s, as first posted" % n, "text": e["q_open"],
                 "found": "word for word in the copy fetched today"}
    pids["open"] = pid
    named = None
    if e["q_named"]:
        find(e["open_page"], n, e["q_named"])
        named = named_date(e["q_named"])
        assert named == FI[n]["completion_date"], n
        pid = "n%s-named" % n
        if e["q_named"] != e["q_open"]:
            PASS[pid] = {"id": pid, "src": "nrc-" + e["open_page"], "where": "EN %s, as first posted" % n,
                         "text": e["q_named"], "found": "word for word in the copy fetched today"}
            pids["named"] = pid
        else:
            pids["named"] = pids["open"]
    else:
        assert FI[n]["completion"] == "no", n
    if e.get("q_status"):
        ts = find(e["status_page"], n, e["q_status"])
        pid = "n%s-status" % n
        PASS[pid] = {"id": pid, "src": "nrc-" + e["status_page"], "where": "EN %s, update of %s" % (n, update_before(ts, e["q_status"])),
                     "text": e["q_status"], "found": "word for word in the copy fetched today"}
        pids["status"] = pid
    t1 = find(e["end_page"], n, e["q_end"])
    assert norm(e["q_end"]) not in t0, n  # the answer was not there when the doubt was first posted
    end_update = update_before(t1, e["q_end"])
    end_posted = pday(e["end_page"])
    pid = "n%s-end" % n
    PASS[pid] = {"id": pid, "src": "nrc-" + e["end_page"], "where": "EN %s, update of %s" % (n, end_update),
                 "text": e["q_end"], "found": "word for word in the copy fetched today"}
    pids["end"] = pid
    row = {"n": n, "who": e["who"], "what": e["what"], "cites": cites, "notified": notified, "posted": first_posted,
           "lag": days(notified, first_posted), "named": named, "end": e["end"], "end_update": end_update,
           "end_posted": end_posted, "open_in_public": days(first_posted, end_posted),
           "late": days(named, end_update) if named else None, "passages": pids,
           "pages": [e["open_page"]] + ([e["status_page"]] if e.get("status_page") else []) + [e["end_page"]]}
    if e["end"] == "answered":
        assert end_update == FI[n]["outcome_update"] and end_posted == FI[n]["outcome_posted"], n
        assert row["open_in_public"] == FI[n]["open_in_public"] and row["late"] == FI[n]["late_against_named"], n
    else:
        assert end_update == FI[n]["closed_update"] and end_posted == FI[n]["closed_posted"], n
        assert R101["rulings"][1]["n"] == str(n) and R101["rulings"][1]["ruled"] == "blind"  # closed, not settled
    assert row["lag"] == FI[n]["posting_lag"], n
    log.append(row)

te = find(EDGE["last_page"], EDGE["n"], EDGE["q_open"])
find(EDGE["first_page"], EDGE["n"], EDGE["q_open"])
edge_notified = iso(re.search(r"Notification Date: (\d\d/\d\d/\d{4})", te).group(1))
assert edge_notified == "2024-07-25" and R101["edge"][0]["blind"] == "interim" and R101["edge"][0]["conductor"] == "notification"
PASS["n58118-open"] = {"id": "n58118-open", "src": "nrc-" + EDGE["last_page"], "where": "EN 58118, update of %s" % update_before(te, EDGE["q_open"]),
                       "text": EDGE["q_open"], "found": "word for word in the copies fetched today, of 8 May and 10 September"}
edge = {"n": EDGE["n"], "who": EDGE["who"], "what": EDGE["what"], "notified": edge_notified,
        "first_2026": pday(EDGE["first_page"]), "last_2026": pday(EDGE["last_page"]), "named": None,
        "passages": {"open": "n58118-open"}, "pages": [EDGE["first_page"], EDGE["last_page"]],
        "reader": "the Field's second reader read it as an open evaluation; its first reader, whose ruling stands, as a "
                  "notification whose extent is still being tested (results101.json, rulings)"}
for d8, p in sorted(PAGES.items()):
    SRC["nrc-" + d8] = {"id": "nrc-" + d8, "cite": "US NRC, Event Notification Report for %s" % p["day"], "url": p["url"],
                        "fetched": TODAY, "how": "direct", "sha256": p["sha256"]}

lags = [r["lag"] for r in log]
LAG = int(statistics.median(lags))
assert LAG == int(R101["posting_lag_interim"]["median"]) == 3

# ---- this case, read from section I's data
D = json.load(open(os.path.join(HERE, "data/doubt.json")))
HARM = D["harm"]
RECV = {"COP3": {"receiver": "the AI Office", "law": "the EU Code, five days", "lock": ["a-78-1", "r-4-7a"]},
        "CA4": {"receiver": "California's Office of Emergency Services", "law": "SB 53, fifteen days", "lock": ["sb-f", "sb-g1"]}}
S = json.load(open(os.path.join(HERE, "data/sealed.json")))
for d in RECV.values():
    for pid in d["lock"]:
        assert pid in S["passages"], pid
case = []
for c in D["cells"]:
    if c["duty"] in RECV and c["code"] == "in doubt":
        case.append({"cell": c["id"], "word": c["word"], "duty": c["duty"], "due": c["due"], "posted": plus(c["due"], LAG),
                     "receiver": RECV[c["duty"]]["receiver"], "law": RECV[c["duty"]]["law"]})
assert len(case) == 6
E2A = [x for x in case if D["presets"]["e2a"]["cells"][x["cell"]] == "met"]
E2A.sort(key=lambda x: x["due"])
first_pub = E2A[0]["posted"]
assert E2A[0]["due"] == D["presets"]["e2a"]["first_due"] == "2026-05-31" and first_pub == "2026-06-03"

p21 = []
for w in ("W1", "W2", "W3"):
    wd = D["words"][w]["date"]
    due = plus(wd, 60)
    p21.append({"word": w, "date": wd, "bound": D["words"][w]["bound"], "due": due, "posted": plus(due, LAG),
                "after_harm": days(HARM, plus(due, LAG))})
assert p21[0]["due"] == R101["model"]["interim_due"] and p21[0]["posted"] == R101["model"]["public_from"]
assert R101["model"]["word"] == D["words"]["W1"]["date"] and R101["model"]["harm"] == HARM
longest = days(D["words"]["W1"]["date"], HARM) - LAG - 1  # the longest clock that would still have posted before the harm

answered = [r for r in log if r["end"] == "answered"]
counts = {
    "log_n": len(log), "lag_min": min(lags), "lag_max": max(lags), "lag_median": LAG,
    "named_n": sum(1 for r in log if r["named"]), "answered_n": len(answered),
    "answered_by_reporter": len(answered),
    "late_max": max(abs(r["late"]) for r in answered),
    "late_early": -min(r["late"] for r in answered), "late_late": max(r["late"] for r in answered),
    "open_days": ", ".join(str(r["open_in_public"]) for r in sorted(answered, key=lambda r: r["open_in_public"])),
    "open_min": min(r["open_in_public"] for r in answered), "open_mid": sorted(r["open_in_public"] for r in answered)[1],
    "open_max": max(r["open_in_public"] for r in answered),
    "closed_posted": [r for r in log if r["end"] == "closed"][0]["end_posted"],
    "edge_notified": edge_notified, "edge_last": edge["last_2026"],
    "events_2026": R101["events"], "suppliers": R101["reporters"]["supplier"],
    "case_reports": len(case), "e2a_reports": len(E2A),
    "e2a_public_before_harm": sum(1 for x in E2A if x["posted"] < HARM),
    "e2a_first_public": first_pub, "e2a_first_public_days_before_harm": days(first_pub, HARM),
    "p21_first_due": p21[0]["due"], "p21_first_public": p21[0]["posted"],
    "p21_first_public_days_after_harm": p21[0]["after_harm"],
    "p21_public_before_harm": sum(1 for x in p21 if x["posted"] < HARM),
    "p21_longest_clock": longest,
    "passages": len(PASS), "passages_found": sum(1 for p in PASS.values() if p["found"].startswith("word for word")),
}
assert counts["named_n"] == 3 and counts["answered_n"] == 3 and counts["late_max"] == 6
assert (counts["late_early"], counts["late_late"]) == (2, 6) and counts["open_days"] == "26, 64, 101"
assert counts["closed_posted"] == "2026-08-17" and counts["e2a_public_before_harm"] == 3
assert counts["e2a_first_public_days_before_harm"] == 35 and counts["p21_first_public_days_after_harm"] == 20
assert counts["p21_public_before_harm"] == 0 and counts["events_2026"] == 22 and counts["suppliers"] == 17

out = {
    "what": "Section VI of Cannot Be Ruled Out (state 4, 1 December 2026): the open evaluations of the nuclear regulator's "
            "2026 log under its rule on defects in parts (10 CFR Part 21), read from its own daily reports, and the "
            "log's posting lag and the rule's clock laid over this case. Built by present.py.",
    "harm": HARM,
    "field": {"repo": "field-research", "commit": FIELD_COMMIT, "files": {
        "results101.json": {"path": FIELD_DIR + "/results101.json", "sha256": R101_SHA},
        "reading101.json": {"path": FIELD_DIR + "/reading101.json", "sha256": G101_SHA}}},
    "log": log, "edge": edge, "lag": LAG, "case": case, "p21": p21,
    "doors": {
        "ai": {"name": "Kept as the AI texts keep it", "locks": {k: v["lock"] for k, v in RECV.items()}},
        "log": {"name": "Posted as the nuclear log posts",
                "note": "This work's composition, in the subjunctive: no AI text posts a report. Each report owed under "
                        "the settling of section I is posted %d days after it falls due, the median lag of the log's four "
                        "open evaluations of 2026, and stays open: who settles it does not change." % LAG},
        "p21": {"name": "On Part 21's own clock",
                "note": "The Field's model of the first word (results101.json, model), carried here to all three: each "
                        "word's day stands for its discovery, its evaluation is taken as still open at day 60, and the "
                        "report is posted at the log's median lag. A doubt settled as no defect inside the 60 days "
                        "would leave nothing on the log."}},
    "passages": PASS, "sources": SRC, "counts": counts,
}
js = json.dumps(out, ensure_ascii=False, indent=1)
open(os.path.join(HERE, "data/present.json"), "w").write(js + "\n")
open(os.path.join(HERE, "data/present.js"), "w").write("window.PRESENT = " + js + ";\n")
print("present.json: %d open evaluations, %d passages found of %d, %d sources; e2a first public %s, Part 21 first public %s"
      % (len(log), counts["passages_found"], counts["passages"], len(SRC), first_pub, p21[0]["posted"]))
