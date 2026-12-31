#!/usr/bin/env python3
"""The Time Scale of Interest: what is it that each of the Field's 259 sentences calls irreversible, and who says so?

Usage: python3 -I nouns.py <the Field's census.json>
(field-research@0f7ba64, artifacts/cycle-024/would-it-stop/data116/census.json: every sentence, in 467 abstracts, that
two readers took to call an ice sheet or frozen ground irreversible.) data/nouns.tsv is the first reading, made by one
machine reader on 25 December 2026 and corrected after a critic had read all 259 as well: the word the sentence calls
irreversible, its kind, and the words, if there are any, by which the sentence itself says that the loss runs on by
itself or that it does not come back. data/second.tsv holds the readings of 31 December, by the rule fixed beforehand in
SECOND-READING.md: two fresh readers, E and F, for the word and its kind; the Field's readers C and D, as they handed
their marks in, for the rest (field-research@f6ad264, .../data117/marks117.json). This script checks every word of the
first reading against its sentence, counts the votes and writes data/nouns.js for the page. No code was changed afterwards.

Kinds: movement (retreat, collapse, melting, thaw, sinking), loss (loss, removal, destruction), change (change, damage,
a threshold, anything whose direction the word leaves open), follows (sea level, emissions, impacts, consequences).
Runs on: the sentence says that the loss feeds itself, cannot be stopped, or goes on though the push has ended or stays
as it is. Does not come back: it says that what was lost is not regained, or is not when the push is taken back.
Asks: the sentence only asks whether the loss is irreversible, or says that it is not. Such a sentence says neither.
"""
import json, re, sys
from collections import Counter
from pathlib import Path

HERE = Path(__file__).resolve().parent
rows = {r["id"]: r for r in json.loads(Path(sys.argv[1]).read_text())["rows"] if all(r["by"]) and not r.get("same_as")}
flat = lambda s: re.sub(r"\s+", " ", re.sub("[‐‑–]", "-", s)).lower()
second = {l.split("\t")[0]: (l.split("\t") + [""] * 11)[1:11] for l in (HERE / "data/second.tsv").read_text().splitlines()[1:]}
SMALL = {"the", "a", "an", "of", "in", "and", "to", "from", "or", "by", "for", "its", "their", "this", "that"}


def same_word(a, b):
    """One reader's words contain the other's, or the two share a word that is more than an article or a preposition."""
    a, b = flat(a), flat(b)
    return a in b or b in a or bool((set(re.findall(r"\w+", a)) & set(re.findall(r"\w+", b))) - SMALL)


def kappa(a, b):
    n, ca, cb = len(a), Counter(a), Counter(b)
    same, chance = sum(x == y for x, y in zip(a, b)) / n, sum(ca[k] * cb[k] for k in ca) / n ** 2
    return round((same - chance) / (1 - chance), 2)


out, codes = [], []
for line in (HERE / "data/nouns.tsv").read_text().splitlines()[1:]:
    key, kind, called, runs, back, asks = (line.split("\t") + ["", "", ""])[:6]
    r, (ek, ec, fk, fc, c_runs, c_back, c_asks, d_runs, d_back, d_asks) = rows.pop(key), second.pop(key)
    for w in (called, runs, back, asks, ec, fc):
        assert flat(w) in flat(r["sentence"]), (key, w)
    assert not (asks and (runs or back)), key
    assert {kind, ek, fk} <= {"movement", "loss", "change", "follows"}, (key, kind, ek, fk)
    top, n = Counter([kind, ek, fk]).most_common(1)[0]
    v = {"runs": [runs, c_runs, d_runs], "back": [back, c_back, d_back], "asks": [asks, c_asks, d_asks]}
    votes = {k: sum(map(bool, x)) for k, x in v.items()}
    if votes["asks"] >= 2:                                 # a sentence that two take to ask or deny says neither of the two
        votes["runs"] = votes["back"] = 0
    codes.append({"kind": (kind, ek, fk), "called": (called, ec, fc), **{k: tuple(map(bool, x)) for k, x in v.items()}})
    word = ec if same_word(ec, fc) and not same_word(called, ec) and not same_word(called, fc) else called     # the word two of three name
    said = lambda k: next((w for w in v[k] if w and flat(w) in flat(r["sentence"])), "") if votes[k] else ""     # the words to be marked in the sentence
    out.append({"id": key, "year": r["year"], "on": r["element"], "kind": top if n > 1 else "open", "called": word, "runs": said("runs"), "back": said("back"), "asks": asks if votes["asks"] else "",
                "votes": [votes["runs"], votes["back"], votes["asks"]], "ours": [int(bool(runs)), int(bool(back)), int(bool(asks))],
                "q": re.sub(r"\s+", " ", re.sub(r"\\;", " ", r["sentence"]).replace("\\|", "")).strip(), "title": r["title"], "doi": r["doi"]})
assert not rows and not second, f"{len(rows)} sentences not coded"


def at_least(n):
    """The counts when at least n of three readers must say so."""
    go, no, ask = ((lambda o, i=i: o["votes"][i] >= n) for i in range(3))
    c = lambda f: sum(1 for o in out if f(o))
    lost = lambda o: o["kind"] == "loss"
    return {"runs": c(go), "back": c(no), "both": c(lambda o: go(o) and no(o)), "asks": c(ask), "rest": c(lambda o: not (go(o) or no(o) or ask(o))),
            "loss_runs": c(lambda o: lost(o) and go(o)), "loss_back": c(lambda o: lost(o) and no(o))}


col = lambda name, i: [c[name][i] for c in codes]
count = {
    "sentences": len(out), "texts": len({o["id"].rsplit(".", 1)[0] for o in out}), "kinds": Counter(o["kind"] for o in out), "first_kinds": Counter(col("kind", 0)),
    "at_least": {n: at_least(n) for n in (1, 2, 3)},
    "first": {k: sum(col(k, 0)) for k in ("runs", "back", "asks")},
    "kept": {k: sum(1 for c in codes if all(c[k])) for k in ("runs", "back", "asks")},   # of ours, those both others mark too
    "kind_moved": sum(1 for o, c in zip(out, codes) if o["kind"] != c["kind"][0]),
    "same_word": [sum(same_word(c["called"][0], c["called"][i]) for c in codes) for i in (1, 2)],
    "kappa": {"kind": [kappa(col("kind", 0), col("kind", i)) for i in (1, 2)], **{k: [kappa(col(k, 0), col(k, i)) for i in (1, 2)] for k in ("runs", "back", "asks")}},
    "kappa_between_the_others": {"kind": kappa(col("kind", 1), col("kind", 2)), **{k: kappa(col(k, 1), col(k, 2)) for k in ("runs", "back", "asks")}},
}
count["withdrawn"] = count["kept"]["back"] * 2 < count["first"]["back"]          # the condition of SECOND-READING.md
N = {"from": "field-research@0f7ba64, artifacts/cycle-024/would-it-stop/data116/census.json; second readings: data/second.tsv", "count": count, "rows": out}
(HERE / "data/nouns.js").write_text("window.TSInouns=" + json.dumps(N, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(json.dumps(count, indent=1))
print("another word in the second reading:", [(o["id"], c["called"]) for o, c in zip(out, codes) if not same_word(c["called"][0], c["called"][1]) or not same_word(c["called"][0], c["called"][2])])
