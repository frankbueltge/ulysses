#!/usr/bin/env python3
"""Cannot Be Ruled Out, state 1 (2026-11-29): who settles a term a duty to report turns on.

Reads the Field's reading 97 (codes97.json) at a pinned commit, this practice's own eight reasons of
Bound to Proceed (cycle 019, data/cases.json), and the texts fetched for this session (their copies are
not committed; addresses and SHA-256 in sources.json). Writes data/doubt.json and data/doubt.js and
asserts every count the page shows.

Run:  python3 build.py --src <folder with the fetched copies>
"""
import argparse, hashlib, html, json, os, re, sys, urllib.request
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../.."))
FIELD_COMMIT = "e9423f855440ac62d5446eba5d47e33709982671"
FIELD_PATH = "artifacts/cycle-019/on-receipt/codes97.json"
FIELD_URL = f"https://raw.githubusercontent.com/frankbueltge/field-research/{FIELD_COMMIT}/{FIELD_PATH}"
FIELD_SHA = "8d4e3ca95f893a11427b79076e5021beb3ea869c0a25e0b29137b3f20394ccf0"
HARM = "2026-07-08"  # the agents reach the public internet (the maker's report; the Field's reading 97)


def norm(s):
    s = s.replace("​", "").replace("­", "")
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("–", "-").replace("—", "-")
    return re.sub(r"\s+", " ", s).strip()


def html_text(raw):
    t = re.sub(r"<(script|style|math)\b.*?</\1>", " ", raw, flags=re.S | re.I)
    return html.unescape(re.sub(r"<[^>]+>", " ", t))


def days(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    a = ap.parse_args()
    SRC = json.load(open(os.path.join(HERE, "sources.json")))

    # ---- the texts as fetched: hash, normalise, find every passage word for word
    texts = {}
    for s in SRC["texts"]:
        p = os.path.join(a.src, s["file"])
        raw = open(p, "rb").read()
        h = hashlib.sha256(raw).hexdigest()
        assert h == s["sha256"], f"{s['id']}: hash {h} != {s['sha256']}"
        if s["kind"] == "pdf":
            tp = p[:-4] + ".txt"
            texts[s["id"]] = norm(open(tp, encoding="utf-8", errors="replace").read())
        else:
            texts[s["id"]] = norm(html_text(raw.decode("utf-8", errors="replace")))
    found = {}
    for q in SRC["passages"]:
        if q["src"] == "fine1975":
            # read 2026-11-21 in full for On Its Own Account; the passage stands in that work's sources.json
            rec = json.load(open(os.path.join(REPO, "artifacts/cycle-017/on-its-own-account/sources.json")))
            items = rec if isinstance(rec, list) else rec.get("sources", list(rec.values()))
            fine = [x for x in items if isinstance(x, dict) and x.get("id") == "fine1975"][0]
            ok = any(norm(q["text"]) in norm(pp["text"]) for pp in fine["passages"])
        else:
            ok = norm(q["text"]) in texts[q["src"]]
        found[q["id"]] = ok
        assert ok, f"passage {q['id']} not found in {q['src']}"

    # ---- the Field's reading 97, pinned
    try:
        raw = urllib.request.urlopen(FIELD_URL, timeout=60).read()
    except Exception as e:  # recorded, never guessed
        sys.exit(f"the Field's codes97.json could not be fetched: {e}")
    assert hashlib.sha256(raw).hexdigest() == FIELD_SHA, "codes97.json changed at its pinned commit"
    F = json.loads(raw)

    words = {k: v for k, v in F["words"].items() if v["before"]}
    assert list(words) == ["W1", "W2", "W3"]
    cells = [c for c in F["cells"] if c["before_escape"]]
    assert len(cells) == 12

    TERMS = [
        ("serious", "serious cybersecurity breach", "how serious a breach is", "serious cybersecurity breach"),
        ("scope_eu", "in the Code's scope", "whether the model is one the EU texts reach, or one excluded as used for research before the market", "general-purpose AI model with systemic risk"),
        ("deceive", "deceptive techniques", "whether the agents deceived the developer", "deceptive techniques"),
        ("catastrophic", "materially increased catastrophic risk", "how material a risk is", "materially increased catastrophic risk"),
        ("frontier", "a frontier model", "whether the model passes SB 53's line of 10^26 operations", "frontier model"),
        ("evaluation", "an evaluation designed to elicit", "whether the run was a test meant to bring the behaviour out", "evaluation was one designed to elicit"),
        ("suspect", "suspected with reasonable likelihood", "whether the maker suspected its own model", "suspected with reasonable likelihood"),
    ]
    term_of = {}
    conds = []
    for c in cells:
        for i, k in enumerate(c["conditions"]):
            hits = [t[0] for t in TERMS if t[3] in k["what"]]
            assert len(hits) == 1, (c["word"], c["duty"], k["what"], hits)
            cid = f"{c['word']}-{c['duty']}-{i + 1}"
            conds.append({"id": cid, "word": c["word"], "duty": c["duty"], "term": hits[0], "what": k["what"], "who": k["who"]})
            term_of[cid] = hits[0]
    assert len(conds) == 17

    # ---- the settlings on the record: this practice's reasons of Bound to Proceed, escape case, plus the one
    #      sentence of the maker's letter that names a breach serious (read today, see sources.json)
    B = json.load(open(os.path.join(REPO, "artifacts/cycle-019/bound-to-proceed/data/cases.json")))
    st = {s["id"]: s for s in B["stations"]}
    reasons = {r["q"]: r for r in B["reasons"] if st[r["station"]]["case"] == "escape"}
    assert sorted(reasons) == sorted(["r-notreq", "m-snow", "m-intended", "q-scope", "q-below", "l-initially", "g-scope"])
    S = []
    for s in SRC["settlings"]:
        r = reasons.get(s["reason"]) if s.get("reason") else None
        made = s["made"]
        public = s["public"]
        if r:
            assert r["written"] == public, (s["id"], r["written"], public)
            assert norm(r["passage"]) == norm([q for q in SRC["passages"] if q["id"] == s["passage"]][0]["text"]), s["id"]
        S.append(dict(s, made_before_harm=(made is not None and made < HARM), public_before_harm=public < HARM,
                      days_public_after_harm=days(HARM, public), days_public_after_first_word=days(words["W1"]["date"], public)))
    by_term = {t[0]: [x["id"] for x in S if t[0] in x["terms"]] for t in TERMS}

    # ---- what the page computes, computed here too
    def code(cell, val):
        if cell["code"] != "in doubt":
            return cell["code"]
        vs = [val[f"{cell['word']}-{cell['duty']}-{i + 1}"] for i in range(len(cell["conditions"]))]
        if "no" in vs:
            return "not met"
        if all(v == "yes" for v in vs):
            return "met"
        return "in doubt"

    def outcome(val):
        res = {f"{c['word']}-{c['duty']}": code(c, val) for c in cells}
        met = [c for c in cells if res[f"{c['word']}-{c['duty']}"] == "met"]
        due = sorted(c["due_if_set_off"] for c in met)
        return {"cells": res, "met": len(met), "in_doubt": sum(1 for v in res.values() if v == "in doubt"),
                "not_met": sum(1 for v in res.values() if v == "not met"),
                "due_before_harm": sum(1 for d in due if d < HARM), "first_due": due[0] if due else None}

    none = {c["id"]: "doubt" for c in conds}
    record = dict(none)
    for c in conds:
        for x in S:
            # a settling reaches a condition only if it names the condition's term and speaks of its word
            if c["term"] in x["terms"] and c["word"] in x["words"]:
                record[c["id"]] = x["value"]
    e2a = {c["id"]: "yes" for c in conds}
    PRESETS = {"doubt": outcome(none), "record": outcome(record), "e2a": outcome(e2a)}
    PRESET_VALS = {"record": record, "e2a": e2a}

    # the Field's two readers: where they differed before the harm, and E2A's "either" rule over their codes
    differed = [c for c in cells if c["first"] != c["blind"]]
    either_doubt = [c for c in cells if "in doubt" in (c["first"], c["blind"])]

    counts = {
        "cells": len(cells),
        "cells_doubt": sum(1 for c in cells if c["code"] == "in doubt"),
        "cells_not_met": sum(1 for c in cells if c["code"] == "not met"),
        "cells_met": sum(1 for c in cells if c["code"] == "met"),
        "conditions": len(conds),
        "who_not_said": sum(1 for c in conds if c["who"] == "not said"),
        "who_sender": sum(1 for c in conds if c["who"] == "the sender"),
        "who_public": sum(1 for c in conds if c["who"] in ("a public body", "a court")),
        "terms": len(TERMS),
        "terms_settled": sum(1 for t in TERMS if by_term[t[0]]),
        "terms_never": sum(1 for t in TERMS if not by_term[t[0]]),
        "settlings": len(S),
        "settlings_maker": sum(1 for x in S if x["by"] == "maker"),
        "settlings_public": sum(1 for x in S if x["by"] == "public body"),
        "settlings_made_before_harm": sum(1 for x in S if x["made_before_harm"]),
        "settlings_public_before_harm": sum(1 for x in S if x["public_before_harm"]),
        "settlings_determination": sum(1 for x in S if x["kind"] == "determination"),
        "settlings_judgement": sum(1 for x in S if x["kind"] == "judgement"),
        "settlings_interpretation": sum(1 for x in S if x["kind"] == "interpretation"),
        "settlings_classification": sum(1 for x in S if x["kind"] == "classification"),
        "settlings_naming_no_term": sum(1 for x in S if not x["terms"]),
        "first_public": min(x["public"] for x in S),
        "first_public_days_after_harm": min(x["days_public_after_harm"] for x in S),
        "first_public_days_after_w1": min(x["days_public_after_first_word"] for x in S),
        "last_public_days_after_w1": max(x["days_public_after_first_word"] for x in S),
        "e2a_rules": len(SRC["e2a"]),
        "e2a_met": PRESETS["e2a"]["met"],
        "e2a_due_before_harm": PRESETS["e2a"]["due_before_harm"],
        "e2a_first_due": PRESETS["e2a"]["first_due"],
        "e2a_first_due_days_before_harm": days(PRESETS["e2a"]["first_due"], HARM),
        "record_conditions_settled": sum(1 for v in record.values() if v != "doubt"),
        "record_conditions_open": sum(1 for v in record.values() if v == "doubt"),
        "record_first_closing_public": min(x["public"] for x in S if any(c["term"] in x["terms"] and c["word"] in x["words"] for c in conds)),
        "record_met": PRESETS["record"]["met"],
        "record_not_met": PRESETS["record"]["not_met"] - sum(1 for c in cells if c["code"] == "not met"),
        "record_in_doubt": PRESETS["record"]["in_doubt"],
        "made_before_harm_lag_days": [days(x["made"], x["public"]) for x in S if x["made_before_harm"]][0],
        "readers_differed": len(differed),
        "readers_closed": len(either_doubt) - sum(1 for c in cells if c["code"] == "in doubt"),
        "either_doubt": len(either_doubt),
        "passages": len(SRC["passages"]),
        "passages_found": sum(found.values()),
    }
    # the figures the page states in prose, held here so the checker compares the page with them
    assert counts["cells_doubt"] == 6 and counts["cells_met"] == 0 and counts["conditions"] == 17
    assert counts["who_not_said"] == 13 and counts["who_sender"] == 4 and counts["who_public"] == 0
    assert counts["settlings_public_before_harm"] == 0 and counts["settlings_determination"] == 0
    assert counts["e2a_first_due"] == "2026-05-31" and counts["e2a_first_due_days_before_harm"] == 38
    assert counts["passages_found"] == counts["passages"]

    out = {
        "what": "Cannot Be Ruled Out, state 1 (2026-11-29): the seventeen open conditions of the maker's door before the harm, who the texts name to settle them, who settled them on the record and when, and how ICH E2A (1994) rules a doubt.",
        "harm": HARM,
        "field": {"url": FIELD_URL, "commit": FIELD_COMMIT, "sha256": FIELD_SHA},
        "words": words,
        "duties": {k: {"short": v["short"], "clock": v["clock"], "passages": v["passages"]} for k, v in F["duties"].items()},
        "cells": [{"id": f"{c['word']}-{c['duty']}", "word": c["word"], "duty": c["duty"], "code": c["code"],
                   "first": c["first"], "blind": c["blind"], "decided": c["decided"], "due": c["due_if_set_off"],
                   "reason": c["first_reason"] if c["decided"] in ("agreed", "first") else c["blind_reason"],
                   "why": c["why"], "conditions": [x["id"] for x in conds if x["word"] == c["word"] and x["duty"] == c["duty"]]}
                  for c in cells],
        "conditions": conds,
        "terms": [{"id": t[0], "name": t[1], "plain": t[2], "settled_by": by_term[t[0]],
                   "e2a": [r["id"] for r in SRC["e2a"] if t[0] in r["terms"]]} for t in TERMS],
        "settlings": S,
        "e2a": SRC["e2a"],
        "presets": PRESETS,
        "preset_values": PRESET_VALS,
        "readers": {"differed": [f"{c['word']}-{c['duty']}" for c in differed],
                    "either_doubt": [f"{c['word']}-{c['duty']}" for c in either_doubt]},
        "passages": {q["id"]: q for q in SRC["passages"]},
        "texts": [{k: t.get(k) for k in ("id", "cite", "url", "fetched", "how", "sha256", "read")} for t in SRC["texts"]],
        "counts": counts,
    }
    os.makedirs(os.path.join(HERE, "data"), exist_ok=True)
    js = json.dumps(out, indent=1, ensure_ascii=False)
    open(os.path.join(HERE, "data/doubt.json"), "w").write(js + "\n")
    open(os.path.join(HERE, "data/doubt.js"), "w").write("window.DOUBT = " + js + ";\n")
    for k, v in counts.items():
        print(f"{k}: {v}")
    print("presets:", {k: {kk: vv for kk, vv in v.items() if kk != 'cells'} for k, v in PRESETS.items()})


if __name__ == "__main__":
    main()
