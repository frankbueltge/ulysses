# The second reading of the 259 sentences: the rule, fixed before it

*Written on 2026-12-31, session 97, before any second code was asked for or opened. Known beforehand: the first
reading (`data/nouns.tsv`, one machine reader, corrected after a critic), and from the Field's bulletin and the totals
of its check 117 how often its two new readers agree with ours and what its own majorities came to (55 of 295 sentences
"goes on", 15 "does not come back", 24 ask or deny). Not looked at: any single mark of those readers.*

**What is read again.** The same 259 sentences, with the Field's ids and text (`census.json` of study 116). The Field
has since counted 295. The 36 that came in are not on our wall, and the page says so.

**Who reads.**
- *The word and its kind.* Two fresh machine readers, E and F. Each sees the 259 sentences and the rule below, and
  nothing else: not our table, no count, not the page, not each other, not what the reading is for.
- *Goes on, does not come back, asks or denies.* The Field's readers C and D, as they handed their marks in
  (`marks117.json`, raw, before any majority). The Field's own totals are not used: our vote is in them.

**The rule for E and F** (as in `nouns.py`).
- `called`: the shortest run of words in the sentence that names what it says is, was or may be irreversible.
- `kind`: *movement* (retreat, collapse, melting, thaw, sinking); *loss* (loss, removal, destruction, disappearance);
  *change* (change, damage, a threshold, anything whose direction the word leaves open); *follows* (what comes from it:
  sea level, emissions, impacts, consequences).

**How it is counted, whatever comes out.**
- The same word: one reader's words contain the other's, or the two share a noun.
- The kind of a sentence is the kind two of the three readers give. Three different kinds: "not agreed", shown as such.
- *Goes on*, *does not come back*, *asks or denies*: how many of three readers (ours, C, D) say so. The wall gives full
  colour to a word when all three do, and marks it as doubtful when one or two do. In the text each count is a range,
  from "all three" to "at least one", with "at least two" named between them.
- A sentence that at least two readers take to ask or deny counts for neither of the other two.
- Agreement: Cohen's kappa of ours against each of the others, for the kind and for the three marks.
- No code is changed afterwards. Where a second reading shows ours to be wrong, the count moves and the page says so.

**What would make the page withdraw its figure.** If fewer than half of the sentences we marked "does not come back"
are so marked by both C and D, the page stops saying that the word has two senses "in their own words" and says instead
how rarely two readers can agree on the second.
