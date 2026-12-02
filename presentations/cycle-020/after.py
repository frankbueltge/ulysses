#!/usr/bin/env python3
"""Cannot Be Ruled Out, state 5 (2 December 2026, after the presentation): the log after the close.

Takes up the Studio's case of 1 December (the relay's ho-2026-12-01-studio-3): the nuclear regulator's daily reports
posted ABB's closed EN 58330 twice more in October. This script reads every daily event report of the regulator from
20 April to today, fetched directly, finds every report that carries one of the five rows of section VI (the four open
evaluations of 2026 and the fifth at the edge), and reads each row as each day posted it. Between two postings of the
same entry it sorts every difference into three kinds: words added where none were taken out (an update, wherever the
log placed it); the log's own bookkeeping (the entry's last update date and the revision's import date, set aside); and
words already posted that were taken out or replaced.
It finds every passage the page quotes word for word, asserts the Studio's two days and two quotations against its
record at a pinned commit (hash kept), and writes data/after.json and data/after.js.

Copies of the reports are cached outside the repository and not committed; their SHA-256 are kept.

Run: python3 after.py [--cache DIR]
"""
import datetime as dt
import difflib
import hashlib
import html
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else os.path.join("/tmp", "cbro-after-cache")
os.makedirs(CACHE, exist_ok=True)
TODAY = "2026-12-02"
SCAN_FROM = "2026-04-20"
NRC = ("https://www.nrc.gov/documents-reports/document-collections/events-reports-associated-with/"
       "event-notification-reports/2026/%sen")
STUDIO_COMMIT = "d85528e88441b6e72ef37ccf4dca067ed46aaf0b"
STUDIO_DATA = "https://raw.githubusercontent.com/frankbueltge/studio/%s/works/2026-11-29-not-required/data.js" % STUDIO_COMMIT

PRESENT = json.load(open(os.path.join(HERE, "data", "present.json")))


def curl(url, path):
    r = subprocess.run(["curl", "-sS", "--compressed", "-o", path, "-w", "%{http_code}", url],
                       capture_output=True, text=True, timeout=120)
    return r.stdout.strip()


def norm(s):
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-").replace(" ", " ")
    return s


def flat(s):
    return re.sub(r"\s+", " ", norm(s)).strip()


def pday(d8):
    return "%s-%s-%s" % (d8[:4], d8[4:6], d8[6:])


def iso(mdy):
    m, d, y = mdy.split("/")
    return "%s-%02d-%02d" % (y, int(m), int(d))


def days(a, b):
    return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days


# ---- every daily report from SCAN_FROM to today, weekdays only (the regulator posts none at weekends)
REPORTS = {}
MISSING = []
d = dt.date.fromisoformat(SCAN_FROM)
while d <= dt.date.fromisoformat(TODAY):
    if d.weekday() < 5:
        k = d.strftime("%Y%m%d")
        p = os.path.join(CACHE, k + ".html")
        if not os.path.exists(p):
            code = curl(NRC % k, p)
            if code != "200":
                if os.path.exists(p):
                    os.remove(p)
                MISSING.append({"day": pday(k), "http": code})
                d += dt.timedelta(days=1)
                continue
        b = open(p, "rb").read()
        if b"nrc-event-report-day" not in b:
            MISSING.append({"day": pday(k), "http": "200, no report on the page"})
        else:
            REPORTS[k] = {"bytes": b, "sha256": hashlib.sha256(b).hexdigest()}
    d += dt.timedelta(days=1)


def entry(b, n):
    """One event's block from a daily report, as lines of text, from its own div to the next event's."""
    t = b.decode("utf-8", errors="replace")
    i = t.find('id="en%s"' % n)
    if i < 0:
        return None
    i = t.rfind("<div", 0, i)

    def close(s):
        depth = 0
        for m in re.finditer(r"(?i)<div\b|</div\s*>", t[s:]):
            depth += -1 if m.group(0).startswith("</") else 1
            if depth == 0:
                return s + m.end()
        raise AssertionError(n)
    # the entry's head is one div; its text follows it as "Event Text" and a second div
    j = close(i)
    k = t.find('<div class="border">', j)
    assert re.match(r"\s*<b>Event Text</b>\s*$", t[j:k]), n
    raw = t[i:j] + "\n<div>Event Text</div>\n" + t[k:close(k)]
    raw = re.sub(r"(?i)<br\s*\??\s*/?>", "\n", raw)
    raw = re.sub(r"(?i)</div>", "\n", raw)
    txt = html.unescape(re.sub(r"<[^>]+>", " ", raw.split(">", 1)[1]))
    lines = [re.sub(r"[ \t ]+", " ", norm(x)).strip() for x in txt.split("\n")]
    return [x for x in lines if x]


ROWS = [r["n"] for r in PRESENT["log"]] + [PRESENT["edge"]["n"]]
WHO = {r["n"]: r["who"] for r in PRESENT["log"] + [PRESENT["edge"]]}
STATE4 = {r["n"]: r["pages"] for r in PRESENT["log"] + [PRESENT["edge"]]}

BOOK = re.compile(r"^(Last Update Date: .*|EN Revision Imported Date: .*|EN Revision Text:)$")


def split(lines):
    """Header lines up to 'Event Text', and the text after it; bookkeeping lines set aside."""
    k = lines.index("Event Text")
    head = [x for x in lines[:k] if not x.startswith("Last Update Date:")]
    body = [re.sub(r"^EN Revision Text: ", "", x) for x in lines[k + 1:] if not BOOK.match(x)]
    body = [x for x in body if x]
    book = {"last_update": None, "imported": None}
    for x in lines:
        m = re.match(r"Last Update Date: (\d\d/\d\d/\d{4})", x)
        if m:
            book["last_update"] = iso(m.group(1))
        m = re.match(r"EN Revision Imported Date: (\d+)/(\d+)/(\d{4})", x)
        if m:
            book["imported"] = "%s-%02d-%02d" % (m.group(3), int(m.group(1)), int(m.group(2)))
    return head, body, book


def toks(lines):
    out = []
    for x in lines:
        out.extend(x.split(" "))
        out.append("\n")
    return out


def diff(prev, cur):
    """Segments of cur against prev: same; added (new words where none of prev's were taken out: an update, wherever
    the log placed it); removed (words prev had posted and cur has not); changed (the words that took their place)."""
    a, b = toks(prev), toks(cur)
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    ops = sm.get_opcodes()
    # an update appended after a text whose last lines it repeats is aligned by the matcher before those lines;
    # read as written, it follows them: equal T, then the insertion rotated past T
    if len(ops) >= 2 and ops[-1][0] == "equal" and ops[-2][0] == "insert" and ops[-1][2] == len(a):
        _, i1, _, j1, j2 = ops[-2]
        X, T = b[j1:j2], a[i1:]
        if (X + T)[:len(T)] == T:
            ops = ops[:-2] + [("equal", i1, len(a), j1, j1 + len(T)), ("insert", len(a), len(a), j1 + len(T), len(b))]
    segs = []
    for op, i1, i2, j1, j2 in ops:
        if op == "equal":
            segs.append(["same", b[j1:j2]])
        elif op == "insert":
            segs.append(["added", b[j1:j2]])
        elif op == "delete":
            segs.append(["removed", a[i1:i2]])
        else:
            segs.append(["removed", a[i1:i2]])
            segs.append(["changed", b[j1:j2]])
    out = []
    for k, ws in segs:
        s = " ".join(ws).replace(" \n ", "\n").replace("\n ", "\n").replace(" \n", "\n")
        if out and out[-1][0] == k:
            out[-1][1] += (" " if not out[-1][1].endswith("\n") else "") + s
        else:
            out.append([k, s])
    return out


SOURCES = {}
rows = {}
for n in ROWS:
    posts = []
    for k in sorted(REPORTS):
        lines = entry(REPORTS[k]["bytes"], n)
        if lines is None:
            continue
        head, body, book = split(lines)
        posts.append({"day": pday(k), "d8": k, "head": head, "body": body, "book": book,
                      "url": NRC % k, "sha256": REPORTS[k]["sha256"]})
        SOURCES["nrc-" + k] = {"cite": "NRC, Event Notification Report for %s" % pday(k), "url": NRC % k,
                               "fetched": TODAY, "how": "direct", "sha256": REPORTS[k]["sha256"]}
    assert posts, n
    # every page state 4 cited is among them
    assert set(STATE4[n]) <= set(p["d8"] for p in posts), (n, STATE4[n])
    out = []
    prev = None
    for p in posts:
        if prev is None:
            segs = [["same", "\n".join(p["body"])]]
            head_changed = []
        else:
            segs = diff(prev["body"], p["body"])
            head_changed = [[x, y] for x, y in zip(prev["head"], p["head"]) if x != y]
            assert len(prev["head"]) == len(p["head"]), n
        same_as_prev = prev is not None and prev["body"] == p["body"] and not head_changed
        out.append({"day": p["day"], "d8": p["d8"], "url": p["url"], "sha256": p["sha256"],
                    "last_update": p["book"]["last_update"], "imported": p["book"]["imported"],
                    "head": p["head"], "head_changed": head_changed, "segs": segs,
                    "added": sum(len(s[1].split()) for s in segs if s[0] == "added"),
                    "changed": sum(len(s[1].split()) for s in segs if s[0] == "changed"),
                    "removed": sum(len(s[1].split()) for s in segs if s[0] == "removed"),
                    "same_as_prev": same_as_prev})
        prev = p
    rows[str(n)] = {"n": n, "who": WHO[n], "postings": out,
                    "state4_pages": STATE4[n],
                    "new_pages": [p["d8"] for p in posts if p["d8"] not in STATE4[n]],
                    "last_posted": posts[-1]["day"]}

# ---- the passages this state quotes, word for word in the reports
A = rows["58330"]["postings"]
LAST = next(p for p in A if p["d8"] == "20261021")
OCT19 = next(p for p in A if p["d8"] == "20261019")
CLOSE = next(p for p in A if p["d8"] == "20260817")
FIRST = A[0]


def text_of_post(n, d8):
    k = d8
    return flat(" ".join(entry(REPORTS[k]["bytes"], n)))


PASS = {}
QUOTES = [
    ("a-endUsers", "20261019", "EN 58330, update of 16 October 2026",
     "At the request of the end user, the final report was amended to add the suffix -C to Motor Serial Numbers "
     "B1199658-010-1 and B9160683-010-2 on the table on page 3."),
    ("a-amended", "20261019", "EN 58330, update of 16 October 2026", "This is an amended final notification report."),
    ("a-serials", "20261021", "EN 58330, update of 20 October 2026",
     "The last two unit serial numbers in the original report should be: B9160683-010-2-CT B1199658-010-1-CT"),
    ("a-palo", "20261021", "EN 58330, update of 20 October 2026", "Palo Verde is the only US unit affected."),
    ("a-unknown", "20261021", "EN 58330, the text as first posted, still standing above the updates on 21 October 2026",
     "Affected Plants: Unknown"),
    ("a-final", "20260817", "EN 58330, update of 14 August 2026", "This is the final notification report."),
    ("a-july-old", "20261019", "EN 58330, update of 31 July 2026, as posted on 3 August, 17 August and 19 October",
     "GG184220163 89160683-010-002 81199658-010-001"),
    ("a-july-new", "20261021", "EN 58330, update of 31 July 2026, as posted on 21 October",
     "GG184220163 B9160683-010-002 B1199658-010-001"),
    ("a-when", "20260803", "EN 58330, update of 31 July 2026", "This information will be provided when available."),
    ("a-july-who-old", "20260803", "EN 58330, update of 31 July 2026, as posted on 3 August",
     "The following information was provided by ABB Motors and Mechanical (ABB) via email:"),
    ("a-july-who-new", "20260817", "EN 58330, update of 31 July 2026, as posted on 17 August",
     "UPDATE ON 07/31/2026 AT 1705 EDT FROM SAM BOSWORTH TO KAREN COTTON * * * The following information was "
     "provided by ABB via email:"),
]
for pid, d8, where, q in QUOTES:
    assert flat(q) in text_of_post(58330, d8), (pid, d8)
    PASS[pid] = {"id": pid, "src": "nrc-" + d8, "where": where, "text": q, "found": "word for word in the copy fetched today"}
# the old July list stands on 3 and 17 August as on 19 October, and no longer on 21 October
for d8 in ("20260803", "20260817", "20261019"):
    assert flat(PASS["a-july-old"]["text"]) in text_of_post(58330, d8), d8
assert flat(PASS["a-july-old"]["text"]) not in text_of_post(58330, "20261021")
assert flat(PASS["a-july-who-old"]["text"]) not in text_of_post(58330, "20260817")

# ---- the Studio's record of the same days, at a pinned commit
sp = os.path.join(CACHE, "studio-data-%s.js" % STUDIO_COMMIT[:7])
if not os.path.exists(sp):
    assert curl(STUDIO_DATA, sp) == "200"
sb = open(sp, "rb").read()
STUDIO_SHA = hashlib.sha256(sb).hexdigest()
sj = json.loads(sb.decode("utf-8").split("=", 1)[1].strip().rstrip(";"))
so = sj["open_later"]["58330"]
assert [x["day"] for x in so["pages"]] == ["20261019", "20261021"] == rows["58330"]["new_pages"]
assert [x["last_update"] for x in so["pages"]] == [OCT19["last_update"], LAST["last_update"]] == ["2026-10-16", "2026-10-20"]
for q in so["quotes"]:
    assert flat(q) in text_of_post(58330, "20261021"), q
studio_hashes_match = [x["sha256"] == REPORTS[x["day"]]["sha256"] for x in so["pages"]]

# ---- what moved where
moved = {}
for k, r in rows.items():
    ch = [p for p in r["postings"] if p["removed"] or p["head_changed"]]
    ad = [p for p in r["postings"][1:] if p["added"]]
    moved[k] = {"postings": len(r["postings"]), "appended_on": [p["day"] for p in ad],
                "changed_in_place_on": [p["day"] for p in ch],
                "unchanged_reposts": sum(1 for p in r["postings"] if p["same_as_prev"]),
                "new_pages": r["new_pages"]}

final_update = "2026-08-14"
amend1, amend2 = OCT19["last_update"], LAST["last_update"]
notified = PRESENT["log"][2]["notified"]
first_posted = PRESENT["log"][2]["posted"]
counts = {
    "scan_from": SCAN_FROM, "scan_to": TODAY, "reports_read": len(REPORTS), "reports_missing": len(MISSING),
    "rows": len(rows),
    "rows_with_new_pages": sum(1 for r in rows.values() if r["new_pages"]),
    "abb_postings": len(A),
    "abb_amend1": amend1, "abb_amend1_posted": OCT19["day"],
    "abb_amend2": amend2, "abb_amend2_posted": LAST["day"],
    "abb_days_after_final_1": days(final_update, amend1),
    "abb_days_after_final_2": days(final_update, amend2),
    "abb_place_days_after_notified": days(notified, amend2),
    "abb_place_days_after_first_posted": days(first_posted, LAST["day"]),
    "abb_place_posted": LAST["day"],
    "abb_changed_in_place": len(moved["58330"]["changed_in_place_on"]),
    "abb_changed_in_place_on": moved["58330"]["changed_in_place_on"],
    "rows_changed_in_place": sum(1 for v in moved.values() if v["changed_in_place_on"]),
    "rows_with_text_changed_in_place": [k for k, v in moved.items() if v["changed_in_place_on"]],
    "studio_days_agree": True, "studio_hashes_match": sum(studio_hashes_match),
}
# what any of this added to a result: no update after the close states one
after_close = [s[1] for p in A if p["day"] > CLOSE["day"] for s in p["segs"] if s[0] == "added"]
for w in ("defect", "substantial safety hazard", "not reportable", "reportable"):
    assert w not in " ".join(after_close).lower(), w
counts["abb_result_words_after_close"] = 0
ENDS = {str(r["n"]): r["end_posted"] for r in PRESENT["log"]}
counts["postings_total"] = sum(len(r["postings"]) for r in rows.values())
counts["answered_rows"] = sum(1 for r in PRESENT["log"] if r["end"] == "answered")
counts["answered_posted_after_answer"] = sum(
    1 for r in PRESENT["log"] if r["end"] == "answered" and any(p["day"] > r["end_posted"] for p in rows[str(r["n"])]["postings"]))
counts["abb_posted_after_close"] = sum(1 for p in A if p["day"] > ENDS["58330"])
counts["abb_close_posted"] = ENDS["58330"]
counts["edge_last_posted"] = rows[str(PRESENT["edge"]["n"])]["last_posted"]
counts["edge_postings_2026"] = len(rows[str(PRESENT["edge"]["n"])]["postings"])
counts["abb_old_serials_on"] = [p["day"] for p in A if flat(PASS["a-july-old"]["text"]) in text_of_post(58330, p["d8"])]
counts["abb_old_sender_on"] = [p["day"] for p in A if flat(PASS["a-july-who-old"]["text"]) in text_of_post(58330, p["d8"])]
assert counts["answered_posted_after_answer"] == 0 and counts["abb_posted_after_close"] == 2
assert counts["abb_old_serials_on"] == ["2026-08-03", "2026-08-17", "2026-10-19"] and counts["abb_old_sender_on"] == ["2026-08-03"]

out = {
    "what": "Cannot Be Ruled Out, state 5 (2 December 2026): the five rows of section VI read as every daily report "
            "posted them, from %s to %s; the Studio's case of 1 December taken up (ho-2026-12-01-studio-3)." % (SCAN_FROM, TODAY),
    "rows": rows, "moved": moved, "passages": PASS, "counts": counts, "missing": MISSING,
    "studio": {"commit": STUDIO_COMMIT, "file": "works/2026-11-29-not-required/data.js", "sha256": STUDIO_SHA,
               "days": [x["day"] for x in so["pages"]], "quotes": so["quotes"],
               "hashes_match": studio_hashes_match,
               "note": "the Studio's days and quotations agree; a daily report's bytes may differ between fetches "
                       "(the page around the reports changes), so agreement is asserted on the entry's text"},
    "sources": SOURCES,
    "scan": [{"day": pday(k), "sha256": REPORTS[k]["sha256"]} for k in sorted(REPORTS)],
}
json.dump(out, open(os.path.join(HERE, "data", "after.json"), "w"), indent=1, ensure_ascii=False)
open(os.path.join(HERE, "data", "after.js"), "w").write(
    "/* written by after.py; do not edit by hand */\nwindow.AFTER = " + json.dumps(out, ensure_ascii=False) + ";\n")
print(json.dumps(counts, indent=1))
print(json.dumps(moved, indent=1))
print("missing:", MISSING)
