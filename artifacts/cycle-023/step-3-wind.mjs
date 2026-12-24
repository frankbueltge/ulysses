// Step 3, for the critique of the Field's part: its dating method on its record, with and without the wind's direct push.
// Usage: node step-3-wind.mjs <date112.js of the Field's study 112, at c90c695>     adds the answers to step-3-wind.json
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
const src = readFileSync(process.argv[2], "utf8"), file = new URL("step-3-wind.json", import.meta.url), D = JSON.parse(readFileSync(file, "utf8"));
const world = { Float64Array, Math, Infinity, isFinite }; world.globalThis = world; vm.runInNewContext(src, world);
// the settings of date112.py: penalty, bounds of A, the deviation the record is scaled to, April 2004
const how = { penalty: 0.002, a_min: 0.1, a_max: 30, sd_there: Math.sqrt(0.3 / (2 * 2 * Math.sqrt(2.34))), start: 2004.25 };
const begins = Array.from({ length: 22 }, (_, i) => 64 + 3 * i);            // the 22 beginnings the Field tries, August 2009 to November 2014
const answers = {};
for (const k of ["all", "without_wind"]) {
  const at = (k0) => { const r = world.DATE112.fit(D[k], k0, how); return { begins_after_months: k0, year: isFinite(r.year) ? +r.year.toFixed(1) : null, gain: +r.gain.toFixed(2) }; };
  const all = begins.map(at), best = all.reduce((a, b) => (b.gain > a.gain ? b : a));
  answers[k] = { june_2011: at(86), best_beginning: best, earliest_year_of_any_beginning: Math.min(...all.map((r) => r.year ?? Infinity)) };
}
// first the Field's own two answers must come out again
if (Math.abs(answers.all.june_2011.year - 2357) > 0.1 || Math.abs(answers.all.best_beginning.year - 2068.9) > 0.1) throw new Error("the Field's own answers do not come out: " + JSON.stringify(answers.all));
writeFileSync(file, JSON.stringify({ ...D, method: { file: "field-research@c90c695 artifacts/cycle-023/with-no-change-coming/date112.js", sha256: createHash("sha256").update(src).digest("hex") }, answers }) + "\n");
console.log(JSON.stringify(answers, null, 1));
