#!/usr/bin/env python3
"""Cannot Be Ruled Out, state 2 (2026-11-30), as corrected by the check (state 3, 2026-12-01): the sealed file.

Where the word of this case and the reports about it are kept, who can open them, under which law, and how long after.
Reads sealed_sources.json (the texts read today, the passages quoted, the nine files and the eight keys as this work
codes them), data/doubt.json (state 1: the three words and the eight settlings), this practice's Bound to Proceed
(cycle 019, data/cases.json: passages found there word for word), the Field's study 98 (codes98.json), the Studio's
record of the NRC's 2026 log (record.json) and the Field's readings of the same log (study 99, nrc99.json; check 100,
nrc100.json), all at pinned commits with their hashes checked. On 30 November the two readings disagreed on one partial
retraction each; on 1 December, after each corrected the other, both read 21 retractions, 19 in full and 2 in part, and
the check reads the corrected files. Writes data/sealed.json and data/sealed.js and asserts every count the page states.
California's law is read from the legislature's own bulk file (texts of kind "lobset"), no longer through an extraction
service.

Run:  python3 sealed.py --src <folder with today's fetched copies>
The copies are not committed; their addresses and SHA-256 stand in sealed_sources.json.
"""
import argparse, hashlib, html, json, os, re, sys, urllib.request
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../.."))
HARM = "2026-07-08"
FIELD = ("https://raw.githubusercontent.com/frankbueltge/field-research/058d2023d9b04f5f28788c462582086c909a4152/"
         "artifacts/cycle-020/who-holds-the-doubt/codes98.json",
         "1edb08d1ee7cb02d792554c2c1a79f13eec9bd2bf3c377d5441f9309f1b244d2")
# the Studio's record as corrected on 30 November (21 retractions, two in part); state 2 read it at 19fb15a (20, one in part)
STUDIO = ("https://raw.githubusercontent.com/frankbueltge/studio/db6de2bb3e1fb672a400c63bc625b9bf6044f8e1/"
          "works/2026-11-29-not-required/record.json",
          "315a1b7960910b2f000daaf08032ce1b2c3d8baedb614ce308e20b9b94c2dfed")
# the Field's check 100 of the same retractions (1 December), read in the updates' own text
FIELD100 = ("https://raw.githubusercontent.com/frankbueltge/field-research/5293b27b676296ed417e8e72bbcd9a700fc76e7e/"
            "artifacts/cycle-020/who-holds-the-doubt/nrc100.json",
            "be581da07cf1a72a8d0089dc5f2d5522bd87b4d1d9b998c7d4e9119aaf443d6d")
# the Field's blind recode of the twelve duties (check 100): does the one visible "no" survive it?
FIELD100C = ("https://raw.githubusercontent.com/frankbueltge/field-research/5293b27b676296ed417e8e72bbcd9a700fc76e7e/"
             "artifacts/cycle-020/who-holds-the-doubt/codes100.json", None)
# Two settlings recoded by the check of 1 December: the Governor's order of 18 September directed the state's agency
# (its paragraph 3), not the maker; the maker's letter of 20 October answers it unasked ("welcomes the opportunity").
RECODE = {"s-initially": "nobody: the order asked the state's agency", "s-lserious": "nobody: the order asked the state's agency"}
FIELD99 = ("https://raw.githubusercontent.com/frankbueltge/field-research/cf0dcb0d993412afa3b60fec83bd3bbcd735dbe5/"
           "artifacts/cycle-020/who-holds-the-doubt/nrc99.json",
           "8e474ea49a9fcbbb45b8f10c2da504a2870e325e07c7ee6202c9f9cc0a2ac86e")
DOOR_OF_KEY = {"sender": "sender", "outsiders": "outsiders", "public": "public body", "court": "court", "receiver": "receiver"}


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


def pinned(url, sha):
    try:
        raw = urllib.request.urlopen(url, timeout=60).read()
    except Exception as e:  # recorded, never guessed
        sys.exit(f"could not fetch {url}: {e}")
    if sha:
        assert hashlib.sha256(raw).hexdigest() == sha, f"{url} changed at its pinned commit"
    return json.loads(raw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", required=True)
    a = ap.parse_args()
    S = json.load(open(os.path.join(HERE, "sealed_sources.json")))
    D = json.load(open(os.path.join(HERE, "data/doubt.json")))
    B = json.load(open(os.path.join(REPO, "artifacts/cycle-019/bound-to-proceed/data/cases.json")))

    # ---- today's texts: hash, normalise, find every passage word for word
    texts = {}
    for t in S["texts"]:
        if t["kind"] == "lobset":  # the legislature's own section texts, each hashed
            parts = []
            for f, sh in zip(t["files"], t["sha256s"]):
                raw = open(os.path.join(a.src, f), "rb").read()
                assert hashlib.sha256(raw).hexdigest() == sh, f"{f}: hash changed"
                parts.append(html_text(raw.decode("utf-8")))
            texts[t["id"]] = [norm(" ".join(parts))]
            continue
        p = os.path.join(a.src, t["file"])
        raw = open(p, "rb").read()
        h = hashlib.sha256(raw).hexdigest()
        assert h == t["sha256"], f"{t['id']}: hash {h} != {t['sha256']}"
        if t["kind"] == "pdf":
            body = open(p[:-4] + ".txt", encoding="utf-8", errors="replace").read()
            texts[t["id"]] = [norm(body), norm(re.sub(r"-\n(?=[a-z])", "", body))]
        elif t["kind"] == "extract":
            texts[t["id"]] = [norm(raw.decode("utf-8"))]
        else:
            texts[t["id"]] = [norm(html_text(raw.decode("utf-8", errors="replace")))]
    P = {}
    for q in S["passages"]:
        ok = any(norm(q["text"]) in body for body in texts[q["src"]])
        assert ok, f"passage {q['id']} not found in {q['src']}"
        P[q["id"]] = dict(q, found="word for word in the copy fetched today")

    # ---- passages found earlier, carried with their record
    bp = {pp["id"]: (pp, st) for st in B["stations"] for pp in st.get("passages", [])}
    F98 = pinned(*FIELD)
    nuc = [r for r in F98["rows"] if r["id"] == "NUC-US"][0]

    def resolve(ref):
        if ref in P:
            return ref
        kind, rid = ref.split(":", 1)
        if kind == "word":
            w = D["words"][rid]
            P[ref] = {"id": ref, "src": "report", "where": f"the maker's technical report, the word of {w['date']}",
                      "text": w["quote"], "found": "found word for word by state 1 (data/doubt.json, from the Field's reading 97)"}
        elif kind == "bp":
            pp, st = bp[rid]
            assert pp["found"] == "exact", rid
            src = B["sources"][pp["source"]]
            P[ref] = {"id": ref, "src": pp["source"], "where": src["title"], "url": src["url"], "text": pp["text"],
                      "found": "found word for word by Bound to Proceed (cycle 019), in the copy fetched " + src["fetched"]}
        elif kind == "field":
            qs = [x for x in nuc["codes"]["asked_visible"]["quotes"] if x["ref"].startswith("NUREG-1022")]
            assert len(qs) == 1
            P[ref] = {"id": ref, "src": "codes98", "where": qs[0]["ref"] + ", as the Field quotes it (study 98, read through an extraction service: not byte-checkable)",
                      "url": FIELD[0], "text": qs[0]["text"], "found": "the Field's quotation, at its pinned commit"}
        else:
            raise KeyError(ref)
        return ref

    files = S["files"]
    FID = [f["id"] for f in files]
    for f in files:
        for o in f["openings"]:
            o["passages"] = [resolve(r) for r in o["passages"]]
            o["days_after_harm"] = days(HARM, o["date"])
            if f["made"]:
                o["days_after_made"] = days(f["made"], o["date"])
    for k in S["keys"]:
        k["passages"] = [resolve(r) for r in k["passages"]]
        assert sorted(k["effects"]) == sorted(FID), k["id"]
        for fid, e in k["effects"].items():
            e["passages"] = [resolve(r) for r in e.get("passages", [])]
            assert e["state"] in ("opened", "could", "shut", "none")
            if e["state"] == "opened":
                f = [x for x in files if x["id"] == fid][0]
                hits = [o for o in f["openings"] if o["date"] == e["date"] and o["door"] == DOOR_OF_KEY[k["id"]]]
                assert len(hits) == 1, (k["id"], fid)
                e["what"] = hits[0]["what"]
    # every opening on record is one key's opening
    for f in files:
        for o in f["openings"]:
            n = sum(1 for k in S["keys"] if k["effects"][f["id"]]["state"] == "opened"
                    and k["effects"][f["id"]]["date"] == o["date"] and DOOR_OF_KEY.get(k["id"]) == o["door"])
            assert n == 1, (f["id"], o)

    # ---- the figures stated in the keys' sentences, recomputed
    assert days(HARM, "2026-08-26") == 49
    assert days("2026-06-21", "2026-09-04") == 75
    assert days("2026-05-26", "2026-11-16") == 174

    # ---- the Field's study 98: what of one report the public sees, and where a "no" is visible
    pub = {r["id"]: r["codes"]["public"]["v"] for r in F98["rows"]}
    asked = {r["id"]: r["codes"]["asked_visible"]["v"] for r in F98["rows"]}
    ai = [r["id"] for r in F98["rows"] if r["kind"] == "ai"]
    assert sorted(ai) == ["CA4", "CA5", "COP3", "EU4"]
    assert all(pub[i] in ("none", "aggregate") for i in ai), "an AI duty publishes single reports"
    field = {"url": FIELD[0], "sha256": FIELD[1], "duties": len(F98["rows"]),
             "asked_visible": sum(1 for v in asked.values() if v == "yes"),
             "asked_visible_ids": [i for i, v in asked.items() if v == "yes"],
             "single_public": sum(1 for v in pub.values() if v == "single"),
             "ai_single_public": sum(1 for i in ai if pub[i] == "single")}

    # ---- the Studio's record of the NRC's 2026 log, and one notification in it
    R = pinned(*STUDIO)
    ev = R["events"]
    ret = [e for e in ev if e.get("ret")]
    n1 = [e for e in ev if e["n"] == S["contrast"]["event"]][0]
    c = dict(S["contrast"])
    c.update({"notified": n1["nd"], "posted": n1["pages"][0][:4] + "-" + n1["pages"][0][4:6] + "-" + n1["pages"][0][6:],
              "retracted": n1["ret"]["on"], "retracted_by": n1["ret"]["by"], "retraction_posted": n1["ret"]["pub"],
              "why": n1["ret"]["why"], "head": n1["head"], "site": n1["site"], "cfr": n1["cfr"]})
    assert c["posted"] == n1["seen_2026"]
    c["days_posted"] = days(c["notified"], c["posted"])
    c["days_open_in_public"] = days(c["posted"], c["retraction_posted"])
    studio = {"url": STUDIO[0], "sha256": STUDIO[1], "notifications": len(ev), "retracted": len(ret),
              "retracted_in_part": sum(1 for e in ret if e["ret"]["partial"]),
              "retracted_by_nrc": sum(1 for e in ret if "NRC" in e["ret"]["by"] or "Commission" in e["ret"]["by"])}
    assert studio["notifications"] == 440 and studio["retracted"] == 21 and studio["retracted_in_part"] == 2
    # ---- the Field's readings of the same log: study 99 (its posting lags and the one notification) and check 100,
    # which read every retraction again in the updates' own text after the Studio's correction
    F99 = pinned(*FIELD99)
    F100 = pinned(*FIELD100)
    s_full = {e["n"] for e in ret if not e["ret"]["partial"]}
    s_part = {e["n"] for e in ret if e["ret"]["partial"]}
    f_full = {r["n"] for r in F100["rows"] if r["by_marker"] and not r["by_marker"]["partial"]}
    f_part = ({r["n"] for r in F100["rows"] if r["by_marker"] and r["by_marker"]["partial"]}
              | {int(n) for n, v in F100["read"].items() if v["what"] == "report" and v["partial"]})
    assert len(F99["rows"]) == len(ev) and {r["n"] for r in F99["rows"]} == {e["n"] for e in ev}
    assert F100["events_read"] == len(ev) and F100["retractions_total"] == 21 and F100["partial_total"] == 2
    assert s_full == f_full and len(s_full) == 19, (len(s_full), len(f_full))
    assert s_part == f_part == {58148, 58211}, (s_part, f_part)
    f1 = [r for r in F99["rows"] if r["n"] == S["contrast"]["event"]][0]
    assert (f1["nd"], f1["first_posted"], f1["ret_date"], f1["ret_posted"]) == (c["notified"], c["posted"], c["retracted"], c["retraction_posted"])
    pr = F99["measures"]["posting_lag_by_kind"]["Power Reactor"]
    # recounted from the Studio's record, independently of the Field's measure: notifications made in 2026, a daily
    # report's date taken as the day the public could read it (the Field's limit), pages of 2 January to 25 November
    prs = [e for e in ev if e["kind"] == "Power Reactor" and e["nd"].startswith("2026")]
    lags = sorted(days(e["nd"], e["seen_2026"]) for e in prs)
    alls = sorted(days(e["nd"], e["seen_2026"]) for e in ev if e["nd"])
    med = lambda xs: (xs[len(xs) // 2] + xs[(len(xs) - 1) // 2]) / 2
    nrc = {"url": FIELD100[0], "sha256": FIELD100[1], "lags_url": FIELD99[0], "lags_sha256": FIELD99[1], "events": len(F99["rows"]),
           "retracted_both": len(s_full | s_part), "retracted_full_both": len(s_full), "partial_both": sorted(s_part),
           "power_reactor_notifications": pr["n"], "power_reactor_posting_lag_median_days": pr["median"],
           "power_reactor_within_3_days": sum(1 for x in lags if x <= 3), "all_kinds_posting_lag_median_days": med(alls),
           "first_page": F99["measures"]["first_page"], "last_page": F99["measures"]["last_page"]}
    assert len(prs) == pr["n"] == 97 and med(lags) == pr["median"] == 1 and nrc["power_reactor_within_3_days"] == 92
    assert nrc["all_kinds_posting_lag_median_days"] == F99["measures"]["posting_lag"]["median"] == 7
    # the one visible "no" (study 98), read again after the Field's blind recode (check 100)
    F100C = pinned(*FIELD100C)
    field["asked_visible_after_blind"] = sum(1 for r in F100C["rows"].values() if r["asked_visible"] == "yes")
    field["asked_visible_not_said_after_blind"] = sum(1 for r in F100C["rows"].values() if r["asked_visible"] == "not said")
    assert field["asked_visible_after_blind"] == 1 and F100C["rows"]["NUC-US"]["asked_visible"] == "yes"

    # ---- counts
    first = {f["id"]: min(f["openings"], key=lambda o: o["date"]) if f["openings"] else None for f in files}
    content = ("content", "a public version")
    opens = [o for f in files for o in f["openings"]]
    S8 = [dict(x, asked=RECODE.get(x["id"], x["asked"])) for x in D["settlings"]]
    counts = {
        "files": len(files),
        "files_sender": sum(1 for f in files if f["band"] == "sender"),
        "files_receiver": sum(1 for f in files if f["band"] == "receiver"),
        "first_by_sender": sum(1 for f in files if first[f["id"]] and first[f["id"]]["door"] == "sender"),
        "first_by_outsiders": sum(1 for f in files if first[f["id"]] and first[f["id"]]["door"] == "outsiders"),
        "existence_only": sum(1 for f in files if f["openings"] and all(o["what"] == "existence" for o in f["openings"])),
        "never_opened": sum(1 for f in files if not f["openings"]),
        "content_by_receiver": sum(1 for o in opens if o["door"] == "receiver" and o["what"] in content),
        "receiver_files_content_open": sum(1 for f in files if f["band"] == "receiver" and any(o["what"] in content for o in f["openings"])),
        "receiver_files_content_by_sender": sum(1 for f in files if f["band"] == "receiver" and any(o["what"] in content and o["door"] == "sender" for o in f["openings"])),
        "receiver_files_summary_open": sum(1 for f in files if f["band"] == "receiver" and any(o["what"] == "its summary" for o in f["openings"])),
        "sender_key_could": sum(1 for e in [k for k in S["keys"] if k["id"] == "sender"][0]["effects"].values() if e["state"] == "could"),
        "openings": len(opens),
        "openings_before_harm": sum(1 for o in opens if o["date"] < HARM),
        "first_opening": min(o["date"] for o in opens),
        "first_opening_days_after_harm": days(HARM, min(o["date"] for o in opens)),
        "first_warning_open": min(o["date"] for f in files if f["band"] == "sender" for o in f["openings"]),
        "first_warning_open_days_after_harm": days(HARM, min(o["date"] for f in files if f["band"] == "sender" for o in f["openings"])),
        "keys": len(S["keys"]),
        "keys_opened_any": sum(1 for k in S["keys"] if any(e["state"] == "opened" for e in k["effects"].values())),
        "shut_never": sum(1 for f in files if any(k["effects"][f["id"]]["state"] == "shut" for k in S["keys"])),
        "settlings": len(S8),
        "settlings_asked_by_public_body": sum(1 for x in S8 if x["asked"] in ("a hearing", "an executive order")),
        "settlings_required_by_law": sum(1 for x in S8 if x["asked"] == "a law's report"),
        "settlings_asked_by_press": sum(1 for x in S8 if x["asked"] == "the press"),
        "settlings_unasked": sum(1 for x in S8 if x["asked"].startswith("nobody")),
        "settlings_unasked_by_maker": sum(1 for x in S8 if x["asked"].startswith("nobody") and x["by"] == "maker"),
        "field_duties": field["duties"],
        "field_asked_visible": field["asked_visible"],
        "field_asked_visible_after_blind": field["asked_visible_after_blind"],
        "field_asked_visible_not_said": field["asked_visible_not_said_after_blind"],
        "studio_notifications": studio["notifications"],
        "studio_retracted": studio["retracted"],
        "studio_retracted_in_part": studio["retracted_in_part"],
        "nrc_retracted_both": nrc["retracted_both"],
        "nrc_retracted_full_both": nrc["retracted_full_both"],
        "nrc_retracted_in_part_both": len(nrc["partial_both"]),
        "nrc_power_reactor": nrc["power_reactor_notifications"],
        "nrc_power_reactor_lag": nrc["power_reactor_posting_lag_median_days"],
        "nrc_power_reactor_within_3": nrc["power_reactor_within_3_days"],
        "nrc_all_kinds_lag": int(nrc["all_kinds_posting_lag_median_days"]),
        "nrc_first_page": nrc["first_page"][:4] + "-" + nrc["first_page"][4:6] + "-" + nrc["first_page"][6:],
        "nrc_last_page": nrc["last_page"][:4] + "-" + nrc["last_page"][4:6] + "-" + nrc["last_page"][6:],
        "n1_notified": c["notified"],
        "n1_posted": c["posted"],
        "n1_retracted": c["retracted"],
        "n1_retraction_posted": c["retraction_posted"],
        "n1_days_open_in_public": c["days_open_in_public"],
        "passages": len(P),
    }
    assert counts["files"] == 9 and counts["files_sender"] == 4 and counts["files_receiver"] == 5
    assert counts["first_by_sender"] == 5 and counts["first_by_outsiders"] == 1 and counts["existence_only"] == 2 and counts["never_opened"] == 1
    assert counts["content_by_receiver"] == 0 and counts["openings_before_harm"] == 0
    assert counts["first_by_sender"] + counts["first_by_outsiders"] + counts["existence_only"] + counts["never_opened"] == counts["files"]
    assert counts["first_opening"] == "2026-08-03" and counts["first_opening_days_after_harm"] == 26
    assert counts["first_warning_open"] == "2026-08-26" and counts["first_warning_open_days_after_harm"] == 49
    # the check (1 December) read the foundation's filing as it publishes it: a public version, like the maker's
    assert counts["receiver_files_content_open"] == counts["receiver_files_content_by_sender"] == 2
    assert counts["receiver_files_summary_open"] == 0 and counts["sender_key_could"] == 3
    ex = sorted(f["openings"][0]["door"] for f in files if f["openings"] and all(o["what"] == "existence" for o in f["openings"]))
    assert ex == ["public body", "receiver"], ex
    assert "would have remained operable" in c["why"] and "INOPERABLE" in c["head"]
    assert counts["settlings_asked_by_public_body"] == 2 and counts["settlings_required_by_law"] == 2
    assert counts["settlings_asked_by_press"] == 1 and counts["settlings_unasked"] == 3 and counts["settlings_unasked_by_maker"] == 3
    assert sum(counts[k] for k in ("settlings_asked_by_public_body", "settlings_required_by_law", "settlings_asked_by_press", "settlings_unasked")) == counts["settlings"]
    assert counts["field_asked_visible"] == 1 and field["asked_visible_ids"] == ["NUC-US"]

    out = {
        "what": "Cannot Be Ruled Out, state 2 (2026-11-30) as corrected by the check (2026-12-01): the sealed file. The nine files of the case, held by the sender or by a receiver, what of each the public can read and since when, and eight keys: who holds each, what it opens, under which law and how long after.",
        "harm": HARM,
        "files": files,
        "contrast": c,
        "keys": S["keys"],
        "settlings_asked": [{"id": x["id"], "asked": x["asked"], "public": x["public"], "who": x["who"], "by": x["by"]} for x in S8],
        "check_corrections": S.get("check_corrections", []),
        "field": field,
        "studio": studio,
        "nrc_two_readings": nrc,
        "passages": P,
        "texts": [{k: t.get(k) for k in ("id", "cite", "url", "fetched", "how", "sha256", "read")} for t in S["texts"]],
        "superseded_texts": S.get("superseded_texts", []),
        "counts": counts,
    }
    js = json.dumps(out, indent=1, ensure_ascii=False)
    open(os.path.join(HERE, "data/sealed.json"), "w").write(js + "\n")
    open(os.path.join(HERE, "data/sealed.js"), "w").write("window.SEALED = " + js + ";\n")
    for k, v in counts.items():
        print(f"{k}: {v}")
    print("contrast:", {k: c[k] for k in ("site", "notified", "posted", "retracted", "retraction_posted", "days_posted", "days_open_in_public")})


if __name__ == "__main__":
    main()
