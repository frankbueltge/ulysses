#!/usr/bin/env python3
"""The Time Scale of Interest: what is it that each of the Field's 259 sentences calls irreversible?

Usage: python3 -I nouns.py <the Field's census.json>
(field-research@0f7ba64, artifacts/cycle-024/would-it-stop/data116/census.json: every sentence, in 467 abstracts, that
two readers took to call an ice sheet or frozen ground irreversible.) data/nouns.tsv is the coding, made by one machine
reader: the word the sentence calls irreversible, its kind, and the words, if there are any, by which the sentence itself
says that the loss runs on by itself or that it does not come back. This script checks that every word stands in its
sentence and writes data/nouns.js for the page. The first reading was corrected on 25 December 2026 after a critic had
read all 259 sentences as well; no second reader has coded them.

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
out = []
for line in (HERE / "data/nouns.tsv").read_text().splitlines()[1:]:
    key, kind, called, runs, back, asks = (line.split("\t") + ["", "", ""])[:6]
    r = rows.pop(key)
    for w in (called, runs, back, asks):
        assert flat(w) in flat(r["sentence"]), (key, w)
    assert not (asks and (runs or back)), key
    assert kind in ("movement", "loss", "change", "follows"), (key, kind)
    out.append({"id": key, "year": r["year"], "on": r["element"], "kind": kind, "called": called, "runs": runs, "back": back, "asks": asks,
                "q": re.sub(r"\s+", " ", re.sub(r"\\;", " ", r["sentence"]).replace("\\|", "")).strip(), "title": r["title"], "doi": r["doi"]})
assert not rows, f"{len(rows)} sentences not coded"
count = {
    "sentences": len(out), "texts": len({o["id"].rsplit(".", 1)[0] for o in out}),
    "kinds": Counter(o["kind"] for o in out),
    "runs": sum(1 for o in out if o["runs"]), "back": sum(1 for o in out if o["back"]),
    "both": sum(1 for o in out if o["runs"] and o["back"]), "neither": sum(1 for o in out if not o["runs"] and not o["back"]),
    "asks": sum(1 for o in out if o["asks"]), "loss_runs": sum(1 for o in out if o["kind"] == "loss" and o["runs"]),
    "loss_back": sum(1 for o in out if o["kind"] == "loss" and o["back"]),
}
N = {"from": "field-research@0f7ba64, artifacts/cycle-024/would-it-stop/data116/census.json", "count": count, "rows": out}
(HERE / "data/nouns.js").write_text("window.TSInouns=" + json.dumps(N, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(json.dumps(count))
