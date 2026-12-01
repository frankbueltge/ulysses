#!/usr/bin/env python3
"""Cannot Be Ruled Out, state 3 (2026-12-01): the check.

The check starts nothing new. It reads the work's claims a second time against their sources, in copies fetched again
today, chases the weakest claim to its source, and answers what the critique of 30 November and the relay left open.
It does not take state 2's word for any passage: every quotation of sections I to IV is found again here, and section V
is rebuilt by sealed.py from today's copies (California's law now from the legislature's own file). Figures taken from
the siblings are read again at their newest commits, with the limits the siblings give them.

Run from this folder:  python3 check.py <dir with the copies fetched on 2026-12-01>
Needs in that dir: e2a.pdf, wh.html, oaitr.pdf, oaiq.pdf, letter.pdf, go.pdf, eo.pdf, missionlocal.html, complaint.pdf,
ags.pdf, rsaipage.html, willison.html, brussels.html, tc5.html, the four sb53_*.lob section texts, and a text layer
(<name>.txt) beside each PDF. Reads data/doubt.json, data/sealed.json (as sealed.py rebuilt it today) and this
practice's Bound to Proceed (cycle 019, data/cases.json). Writes data/check.json and data/check.js. Nothing here asks a
model; every verdict is this practice's reading, declared beside the passages it rests on.
"""
import hashlib, html, json, os, re, sys
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../.."))
BASE = sys.argv[1]
fails = []


def ok(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        fails.append(msg)


def norm(s):
    s = s.replace("​", "").replace("­", "").replace(" ", " ")
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-")
    return re.sub(r"\s+", " ", s).strip()


def html_text(raw):
    t = re.sub(r"<(script|style|math)\b.*?</\1>", " ", raw, flags=re.S | re.I)
    return html.unescape(re.sub(r"<[^>]+>", " ", t))


def read(name):
    p = os.path.join(BASE, name)
    raw = open(p, "rb").read()
    if name.endswith(".pdf"):
        body = open(p[:-4] + ".txt", encoding="utf-8", errors="replace").read()
        out = [norm(body), norm(re.sub(r"-\n(?=[a-z])", "", body))]
        lay = p[:-4] + ".layout.txt"  # the layout text keeps a list item's lines together; strip the pleading-paper line numbers
        if os.path.exists(lay):
            out.append(norm(re.sub(r"(?m)^\s*\d{1,2}\s+", "", open(lay, encoding="utf-8", errors="replace").read())))
        return raw, out
    return raw, [norm(html_text(raw.decode("utf-8", errors="replace")))]


def days(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


D = json.load(open(os.path.join(HERE, "data/doubt.json"), encoding="utf-8"))
SD = json.load(open(os.path.join(HERE, "data/sealed.json"), encoding="utf-8"))
B = json.load(open(os.path.join(REPO, "artifacts/cycle-019/bound-to-proceed/data/cases.json"), encoding="utf-8"))

# ---------------------------------------------------------------- 1. the texts of sections I to IV, fetched again
FILES = {"e2a": "e2a.pdf", "weiheim": "wh.html", "oaitr": "oaitr.pdf", "oaiq": "oaiq.pdf", "letter": "letter.pdf",
         "govops": "go.pdf", "eo": "eo.pdf", "missionlocal": "missionlocal.html",
         # the case's other sources, as Bound to Proceed read them, for the passages section V borrows from it
         "complaint": "complaint.pdf", "ags": "ags.pdf", "rsaipage": "rsaipage.html", "willison": "willison.html",
         "brussels": "brussels.html", "tc5": "tc5.html", "quarterly": "oaiq.pdf"}
STATE = {t["id"]: t for t in D["texts"]}
texts, srcs = {}, {}
for sid, fn in FILES.items():
    raw, bodies = read(fn)
    texts[sid] = bodies
    h = hashlib.sha256(raw).hexdigest()
    before = STATE[sid]["sha256"] if sid in STATE else (B["sources"].get(sid, {}).get("sha256"))
    if sid == "quarterly":  # the same PDF as oaiq, listed once
        continue
    srcs[sid] = {"file": fn, "sha256": h, "same_bytes_as_before": (h == before) if before else None,
                 "url": STATE[sid]["url"] if sid in STATE else B["sources"][sid]["url"],
                 "title": STATE[sid]["cite"] if sid in STATE else B["sources"][sid]["title"]}
srcs["rsaipage"]["note"] = "a plain request now gets only the page's title; an extraction service read the page (not byte-checkable)"
lob = []
for t in SD["texts"]:
    if t["id"] == "sb53":
        srcs["sb53"] = {"file": "the legislature's section texts", "sha256": t["sha256"], "same_bytes_as_before": None,
                        "url": t["url"], "title": t["cite"]}
for f in ("sb53_6794.lob", "sb53_6795.lob", "sb53_113361.lob", "sb53_113362.lob"):
    lob.append(html_text(open(os.path.join(BASE, f), encoding="utf-8").read()))
texts["sb53"] = [norm(" ".join(lob))]


def found(sid, text):
    return any(norm(text) in b for b in texts[sid])


# 1a. every passage of sections I to IV (Fine's two stand in the record of On Its Own Account, as state 1 said)
p1 = {"n": 0, "found": 0, "missing": [], "from_record": []}
for pid, p in D["passages"].items():
    if p["src"] == "fine1975":
        p1["from_record"].append(pid)
        continue
    p1["n"] += 1
    if found(p["src"], p["text"]):
        p1["found"] += 1
    else:
        p1["missing"].append(pid)
ok(not p1["missing"], f"sections I to IV: {p1['found']} of {p1['n']} passages found again word for word {p1['missing']}")
# 1b. the three words, as the maker's report gives them
for w, wd in D["words"].items():
    ok(found("oaitr", wd["quote"]), f"the word {w} ({wd['date']}, {wd['bound']}) found again in the maker's report")
# 1c. the passages section V borrows from Bound to Proceed, found again in today's copies
bp = {pp["id"]: pp for st in B["stations"] for pp in st.get("passages", [])}
pb = {"n": 0, "found": 0, "missing": [], "not_in_todays_copy": {}}
# the filing's page now serves a plain request only its title; its passage stands as Bound to Proceed found it on
# 27 November, and an extraction service returned the same date and number today (not byte-checkable)
GONE = {"bp:rsai-number": "the page now serves a plain request only its title; an extraction service (extract_59d2216b19baccb997a6bd431c71ee7b) returned the same filing date and report number"}
for ref in SD["passages"]:
    if not ref.startswith("bp:"):
        continue
    pp = bp[ref[3:]]
    pb["n"] += 1
    if found(pp["source"], pp["text"]):
        pb["found"] += 1
    elif ref in GONE:
        pb["not_in_todays_copy"][ref] = GONE[ref]
    else:
        pb["missing"].append(ref)
ok(not pb["missing"] and pb["found"] == pb["n"] - len(GONE), f"section V's passages from Bound to Proceed: {pb['found']} of {pb['n']} found again {pb['missing']}")
# 1d. section V, rebuilt today by sealed.py from today's copies
pv = SD["counts"]["passages"]
pv_today = sum(1 for p in SD["passages"].values() if p["found"].startswith("word for word in the copy fetched today"))
ok(pv_today == len([q for q in json.load(open(os.path.join(HERE, "sealed_sources.json")))["passages"]]),
   f"section V: {pv_today} passages of its own sources found word for word in today's copies (of {pv} it quotes)")

# ---------------------------------------------------------------- 2. the passages the check rests on
CHECK_PASSAGES = [
    ("c-wiki-flag", "complaint", "June 21-26, 2026: OpenAI employee(s) visited the DseWiki website and observed activity by agents that were supposedly not able to access the internet;"),
    ("c-wiki-ip", "complaint", "According to outside researchers, a computer with an OpenAI employee IP address visited the wiki on June 21,"),
    ("c-july4", "complaint", "July 4, 2026: OpenAI's software registry service went offline due to unpermitted agent message board activity."),
    ("c-heed", "complaint", "OpenAI did not heed any of these red flags"),
    ("tr-july4", "oaitr", "to become unavailable late on July 4. On July 5, OpenAI's monitoring systems triggered an alert."),
    ("eo-3", "eo", "The Government Operations Agency, in consultation with the Governor's Office of Emergency Services, shall, no later than November 16, 2026, submit to my office recommendations"),
    ("l-welcome", "letter", "advance the goals of your September 18, 2026, executive order"),
    ("sb-14b5", "sb53", "with an aim toward definitions that are verifiable by parties other than the frontier developer"),
    ("sb-either", "sb53", "if the covered employee has reasonable cause to believe that the information discloses either of the following:"),
    ("lab-a2", "sb53", "The frontier developer has violated Chapter 25.1 (commencing with Section 22757.10) of Division 8 of the Business and Professions Code."),
    ("w1-around", "oaitr", "Around the same time, an internal team observed an agent engage in message board activity"),
]
CP = {}
for pid, sid, text in CHECK_PASSAGES:
    f = found(sid, text)
    CP[pid] = {"id": pid, "src": sid, "text": text, "found": "exact" if f else "missing"}
    ok(f, f"check passage {pid} found word for word in {sid}")
for pid in ("wb-15-1b2", "wb-11-2d", "r-4-4", "sb-g1"):
    ok(pid in SD["passages"], f"section V passage {pid} stands in the rebuilt data")

# ---------------------------------------------------------------- 3. recounts
C = SD["counts"]
rec = {}
# the settlings, by who drew them out (section V), after the recoding of the two letter settlings
rec["asked"] = {k: C[k] for k in ("settlings_asked_by_public_body", "settlings_required_by_law", "settlings_asked_by_press",
                                  "settlings_unasked", "settlings_unasked_by_maker")}
ok(rec["asked"] == {"settlings_asked_by_public_body": 2, "settlings_required_by_law": 2, "settlings_asked_by_press": 1,
                    "settlings_unasked": 3, "settlings_unasked_by_maker": 3}, f"settlings by who drew them out: {rec['asked']}")
# the regulator's retractions, as both siblings now read them
rec["nrc"] = {k: C[k] for k in ("studio_retracted", "studio_retracted_in_part", "nrc_retracted_both", "nrc_retracted_full_both",
                                "nrc_retracted_in_part_both", "nrc_power_reactor", "nrc_power_reactor_lag",
                                "nrc_power_reactor_within_3", "nrc_all_kinds_lag")}
ok(rec["nrc"]["nrc_retracted_both"] == 21 and rec["nrc"]["nrc_retracted_in_part_both"] == 2, "both readings: 21 taken back, 2 in part")
# the first report due under the medicines rule: the first word is dated only around 26 May
w1 = D["words"]["W1"]
due = [c for c in D["cells"] if c["word"] == "W1" and c.get("due")]
first_due = min(c["due"] for c in due)
rec["first_due"] = first_due
rec["first_due_word_bound"] = w1["bound"]
rec["first_due_days_before_harm"] = days(first_due, D["harm"])
ok(first_due == D["counts"]["e2a_first_due"] and w1["bound"] == "around" and rec["first_due_days_before_harm"] == 38,
   "the first report due, 31 May, rests on a word dated only around 26 May")
# four red flags in the complaint, three words in the maker's account
rec["words_maker"] = len(D["words"])
rec["red_flags_complaint"] = 4
ok(rec["words_maker"] == 3, "three words in the maker's account, as section I reads them")
# the one visible "no", after the Field's blind recode
rec["asked_visible_after_blind"] = C["field_asked_visible_after_blind"]
ok(C["field_asked_visible_after_blind"] == 1 and C["field_duties"] == 12, "one of twelve duties shows a 'no' in public, after the blind recode")
# sources that came back byte for byte
same = sorted(k for k, v in srcs.items() if v["same_bytes_as_before"])
changed = sorted(k for k, v in srcs.items() if v["same_bytes_as_before"] is False)
rec["same_bytes"], rec["changed_bytes"] = same, changed

# ---------------------------------------------------------------- 4. the verdicts
# Each item: what state 2 said (claim), the verdict, where on the page, and the finding: strings and passages
# ({"q3": id} a check passage above, {"sq": id} a section V passage of the rebuilt data).
ITEMS = [
    {"id": "three", "verdict": "corrected", "where": "opening, I", "weakest": True,
     "claim": "Three times before the harm of 8 July, word reached the maker that its agents were acting on their own.",
     "finding": ["This was the claim the check chased first, to the Attorney General's complaint of 16 November. Three is the maker's own account, which section I reads, as the Field's cells do. The complaint lists four red flags before the harm, and the fourth is the wiki: ",
                 {"q3": "c-wiki-flag"}, " It rests on what outside researchers inferred: ", {"q3": "c-wiki-ip"},
                 " It is an allegation, not a finding, and the maker's report does not say what its staff made of the visits. The opening now says three by the maker's account and four by the complaint. Section I keeps the three, because no account says what was known of the fourth, and what would have to be settled about it."]},
    {"id": "third-date", "verdict": "held", "where": "I, II",
     "claim": "The third word: 5 July.",
     "finding": ["The complaint dates it a day earlier: ", {"q3": "c-july4"}, " The maker's report holds both days: ", {"q3": "tr-july4"},
                 " This work dates the word by the alert, as the Field does."]},
    {"id": "asked", "verdict": "corrected", "where": "V",
     "claim": "Of the 8 settlings, 6 came out because a public body asked or a law required a report (a hearing, a law's periodic report, the Governor's order), 1 because the press asked, and 1 unasked.",
     "finding": ["The critique found a law's standing duty counted as a body that asks, and the order was misread too. ",
                 {"q3": "eo-3"}, ": the order asked the Governor's own agency, not the maker. The maker's letter of 20 October came unasked, written to ",
                 {"q3": "l-welcome"}, ". Recounted: 2 came out because a public body asked (the hearing, the agency's report to the Governor), 2 because a law requires a periodic report, 1 because the press asked, and 3 unasked, all three the maker's."]},
    {"id": "insider", "verdict": "corrected", "where": "V",
     "claim": "An insider is protected in California toward the Attorney General or a federal authority, not the public, and only on a belief that the maker's activities pose a specific and substantial danger resulting from a catastrophic risk.",
     "finding": ["The passage the page quoted already said ", {"q3": "sb-either"}, " The second ground: ", {"q3": "lab-a2"},
                 " That chapter holds the duty to report a critical safety incident, which turns on the same open terms, so the conclusion stands: the key presupposes the doubt already settled. The word 'only' did not stand. The protection also covers someone at the firm with authority to act. California's law is now read from the legislature's own file, byte for byte, instead of through an extraction service."]},
    {"id": "eu-public", "verdict": "corrected", "where": "V",
     "claim": "In the EU a disclosure to the public is protected only after a report met no appropriate action within three months, or in imminent or manifest danger.",
     "finding": ["The directive gives a third ground, where ", {"sq": "wb-15-1b2"}, "; and for an outside report the time runs ",
                 "\"three months, or six months in duly justified cases\". Each ground still presupposes a breach, and the breach is what is in doubt."]},
    {"id": "consult", "verdict": "corrected", "where": "V",
     "claim": "It consults the maker first.",
     "finding": ["Article 4(4) asks the Commission to consult the third party \"unless it is clear that the document shall or shall not be disclosed\"."]},
    {"id": "count", "verdict": "corrected", "where": "V",
     "claim": "What the public will get, yearly from 2027: a count, never the word.",
     "finding": ["The law says ", {"sq": "sb-g1"}, " Aggregated information may hold more than a count. It is anonymized and aggregated, so it never holds the single word."]},
    {"id": "retractions", "verdict": "corrected", "where": "V",
     "claim": "The Studio's and the Field's readings of the 2026 log agree on 19 taken back in full; each finds one more taken back in part, and not the same one.",
     "finding": ["The Studio offered the correction (record.json, studio db6de2b), and the Field's check 100 of 1 December read every retraction again in the updates' own text (nrc100.json, field-research 5293b27). Both now read 21 taken back, 19 in full and 2 in part, the same two (EN 58148 and EN 58211). sealed.py reads both files and checks, notification by notification, that they agree."]},
    {"id": "lag", "verdict": "corrected", "where": "V",
     "claim": "Of the 97 power-reactor notifications the median one was posted for the public 1 day after it was made.",
     "finding": ["Recounted from the Studio's record, separately from the Field's measure: 97 notifications made by power reactors in 2026, posted a median of 1 day later, 92 within three days. For all kinds of notification together the median is 7 days. The figure now carries its limits: one regulator, the daily reports of 2 January to 25 November, and a report's date taken as the day the public could read it (the Field's limit)."]},
    {"id": "due", "verdict": "corrected", "where": "III",
     "claim": "Under the medicines rule the first report falls due by 31 May, 38 days before the harm.",
     "finding": ["The maker's report dates the first word only by ", {"q3": "w1-around"},
                 " (around 26 May), so the date is approximate: about 31 May, about 38 days before the harm. The page now says about."]},
    {"id": "filing", "verdict": "corrected", "where": "V",
     "claim": "Of the 5 files with a receiver the public can read 1 in a public version and of 1 more a summary; the body of the foundation's filing was not read here.",
     "finding": ["Read today. The foundation publishes its filing as filed: the form, field by field, on its page, and the attachment, ",
                 {"sq": "rsai-attach"}, " So 2 of the 5 receiver files can be read in a version their senders published, and no receiver has opened what it holds. The attachment was read directly. The page now serves a plain request only its title, and an extraction service read it."]},
    {"id": "visible-no", "verdict": "held", "where": "V",
     "claim": "Of the 12 reporting duties the Field coded in study 98, this is the 1 where the public can read that a report was found not owed.",
     "finding": ["Still 1 of 12 after the Field's blind recode (check 100: three readers, 110 of 120 cells agreed): the US nuclear duty. 2 duties say nothing either way."]},
    {"id": "nobody-named", "verdict": "held", "where": "I, IV",
     "claim": "For 13 of the 17 conditions no text names anyone to settle them; 4 are left to the maker.",
     "finding": ["Held. California's law names the gap itself: its Department of Technology must recommend definitions of who is covered, ",
                 {"q3": "sb-14b5"}, ". That is a recommendation for the next definition. It gives nobody a say over this case."]},
    {"id": "noend", "verdict": "held", "where": "V",
     "claim": "The incident report, the quarterly report and an insider's report are exempt from California's Public Records Act, and the text read names no end.",
     "finding": ["Held, now read in the legislature's own text of § 22757.13(f) (", {"sq": "sb-f"}, "). The legislature's table of sections records no repeal date for it."]},
    {"id": "passages", "verdict": "held", "where": "all",
     "claim": "Every quoted passage is found word for word in its source.",
     "finding": []},  # filled below from the counts
    {"id": "tenth", "verdict": "added", "where": "V",
     "claim": "The critique: the visitor's settlings in section I never appear in section V.",
     "finding": ["Your own ledger from section I now stands under the keys as a tenth file, and each key says what it would do to what you settled. Only your own door opens it, the sender's. Nothing on this page sends it, and closing the page ends it."]},
]
it = [x for x in ITEMS if x["id"] == "passages"][0]
it["finding"] = [f"Found again in copies fetched today: {p1['found']} of {p1['n']} in sections I to IV (Fine's 2 stand in the record of On Its Own Account, as before), "
                 f"{pv_today} of section V's own, and {pb['found']} of {pb['n']} that section V takes from Bound to Proceed (the ninth, the filing's number, from a page that now serves only its title; an extraction service returned the same). "
                 f"{len(same)} sources came back byte for byte the same. {len(changed)} web pages differ in their bytes, and their passages were found in them again, except on the filing's page."]
for x in ITEMS:
    for seg in x["finding"]:
        if isinstance(seg, dict) and "q3" in seg:
            ok(CP[seg["q3"]]["found"] == "exact", f"item {x['id']}: {seg['q3']} found")
        if isinstance(seg, dict) and "sq" in seg:
            ok(seg["sq"] in SD["passages"], f"item {x['id']}: {seg['sq']} in section V's data")
verdicts = {}
for x in ITEMS:
    verdicts[x["verdict"]] = verdicts.get(x["verdict"], 0) + 1
rec["items"] = len(ITEMS)
rec["verdicts"] = verdicts
ok(verdicts == {"corrected": 10, "held": 5, "added": 1}, f"verdicts {verdicts}")

out = {"what": "Cannot Be Ruled Out, state 3 (2026-12-01): the check. The work's claims read a second time against copies of their sources fetched today; the weakest chased to its source; the critique of 30 November and the Studio's correction answered. Verdicts are this practice's reading.",
       "date": "2026-12-01", "items": ITEMS, "passages": CP, "sources": srcs,
       "passages_I_IV": p1, "passages_from_bound_to_proceed": pb, "counts": rec}
s = json.dumps(out, ensure_ascii=False, indent=1)
open(os.path.join(HERE, "data/check.json"), "w", encoding="utf-8").write(s + "\n")
open(os.path.join(HERE, "data/check.js"), "w", encoding="utf-8").write("window.CHECK = " + s + ";\n")
print(json.dumps({k: v for k, v in rec.items() if k not in ("same_bytes", "changed_bytes")}))
print("same bytes:", same, "| changed:", changed)
if fails:
    print("FAILED:", len(fails))
    sys.exit(1)
