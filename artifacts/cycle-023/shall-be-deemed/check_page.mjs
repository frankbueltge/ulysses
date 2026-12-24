// Shall Be Deemed — read the verdicts and figures back from the page a visitor sees, at 1100 and 390 px, and compare
// them with data/work.json and with a second reckoning made here from the record itself.
// Usage: node check_page.mjs [--shot process/N.png]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
let chromium;
try { ({ chromium } = createRequire("/opt/node-tools/node_modules/")("playwright")); }
catch { ({ chromium } = createRequire(import.meta.url)("playwright")); }

const here = path.dirname(fileURLToPath(import.meta.url));
const W = JSON.parse(readFileSync(path.join(here, "data/work.json"), "utf8"));
const D = JSON.parse(readFileSync(path.join(here, "data/decl.json"), "utf8"));
const FOUND = JSON.parse(readFileSync(path.join(here, "data/found.json"), "utf8"));
const url = pathToFileURL(path.join(here, "index.html")).href;
const shotArg = process.argv.indexOf("--shot");
const shot = shotArg > 0 ? process.argv[shotArg + 1] : null;
let checks = 0, failed = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.log("FAIL", msg); } };
const near = (a, b, e) => Math.abs(a - b) <= e;
const NUM = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// the record reckoned again here, plainly: when were these terms first met, and how low did it go?
const R = W.record, t00 = Date.UTC(2004, 3, 2);
const lastDay = (k) => { const d = new Date(t00 + (k * 5 + 4) * 864e5); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const means = Object.fromEntries(W.spans.filter((s) => s.steps <= R.length).map(({ steps: n }) => {
  const m = []; let s = 0;
  for (let i = 0; i < R.length; i++) { s += R[i]; if (i >= n) s -= R[i - n]; if (i >= n - 1) m.push([i, s / n]); }
  return [n, m];
}));
const firstMet = (cut, n) => { if (!means[n]) return ""; const L = W.mean * (1 - cut / 100) + 1e-9, h = means[n].find(([, m]) => m <= L); return h ? lastDay(h[0]) : ""; };

ok(FOUND.missing.length === 0, "a quotation is missing in found.json");
const quoted = D.statements.flatMap((s) => [...Object.values(s.fields), s.aside]).filter((f) => f && f.q).length + D.extra.length;
ok(FOUND.quotes.length === quoted, `found.json holds ${FOUND.quotes.length} of ${quoted} quotations`);

const browser = await chromium.launch();
await Promise.all([1100, 390].map(async (width) => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(url);
  ok(!outside.length, `${width}: asks another host: ${outside}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width + 1, `${width}: horizontal overflow ${sw}`);

  // the opening: the line most often named, over the shortest span
  const open = await page.evaluate(() => ({ v: document.getElementById("verdict").textContent, c: document.querySelector(".clause").textContent }));
  ok(open.v.includes("26 December 2009") && open.c.includes("6.0 Sv") && open.c.includes("ten days") && open.c.includes("17.0 Sv"), `${width}: opening ${open.v}`);

  // the hundred and hundred oceans the browser dealt are the ones build.py dealt
  const on = await page.evaluate(() => SBD.onsets.map((t) => +t.toFixed(1)));
  ok(on.length === 100 && on.every((t, i) => near(t, W.page_onsets[i], 0.051)), `${width}: onsets differ`);
  for (const q of W.page_check) {
    const got = await page.evaluate(([c, s, u]) => {
      SBD.set(c, s, u);
      const a = document.getElementById("say-a"), b = document.getElementById("say-b"), v = document.getElementById("verdict");
      return { a: a.dataset.n, ...b.dataset, met: v.dataset.met, back: v.dataset.back, ta: a.textContent, tb: b.textContent, tv: v.textContent, same: document.getElementById("same").hidden, cl: document.querySelector(".clause").textContent };
    }, [q.cut, W.spans.findIndex((s) => s.steps === q.steps), q.until]);
    const at = `${width} ${q.cut.toFixed(1)}/${q.steps}/${q.until}`;
    ok(+got.a === q.none_coming, `${at}: nothing coming ${got.a}, data ${q.none_coming}`);
    ok(+got.before === q.before && +got.after === q.after && +got.not === q.not, `${at}: a collapse begins ${got.before}/${got.after}/${got.not}, data ${q.before}/${q.after}/${q.not}`);
    ok(q.wait == null ? got.wait === "" : near(+got.wait, q.wait, 0.11), `${at}: wait ${got.wait}, data ${q.wait}`);
    ok(got.met === (q.met ? q.met.first : "") && got.met === firstMet(q.cut, q.steps), `${at}: met ${got.met}`);
    if (q.steps === 2920) ok(got.tv.includes(W.facts.forty_year_first) && W.facts.forty_year_first === lastDay(2919), `${at}: first possible day in ${got.tv}`);
    ok(got.back === (q.back || ""), `${at}: back ${got.back}, data ${q.back}`);
    ok(got.ta.startsWith(String(q.none_coming)), `${at}: text ${got.ta}`);
    for (const n of [q.before, q.after, q.not]) if (n) ok(new RegExp(`(^|\\D)${n}(is|are)`).test(got.tb), `${at}: ${n} not in ${got.tb}`);
    ok(got.same === !(q.none_coming + q.before + q.after === 0), `${at}: the box on silence`);
    ok(got.cl.includes(String(q.until)), `${at}: clause ${got.cl}`);
  }

  // every square: its number, its colour, its corner, and the verdict it sets above
  const cells = await page.$$eval("#plane .cell", (gs) => gs.map((g) => ({ c: +g.dataset.c, s: +g.dataset.s, corner: !!g.querySelector("path"), op: g.querySelector("rect").getAttribute("fill-opacity") })));
  const texts = Object.fromEntries(await page.$$eval("#plane text[data-of]", (ts) => ts.map((t) => [t.dataset.of, t.textContent])));
  ok(cells.length === W.spans.length * W.cuts.filter((c) => width > 700 || c % 10 === 0).length, `${width}: ${cells.length} squares`);
  for (const { c, s, corner, op } of cells) {
    const a = W.cuts.indexOf(c), f = W.grid.false[a][s], w = W.grid.wait[a][s], txt = texts[`${c}|${s}`];
    ok(txt === (f >= 1 ? String(Math.round(f)) : w == null ? "–" : String(Math.round(w))), `${width} ${c}/${s}: shows ${txt}`);
    ok((f >= 1) === (op !== "1" || f === 100), `${width} ${c}/${s}: colour`);
    const met = firstMet(c, W.spans[s].steps);
    ok(corner === (met !== ""), `${width} ${c}/${s}: corner ${corner}, record ${met}`);
    const got = await page.evaluate(([c, s]) => { document.querySelector(`#plane .cell[data-c="${c}"][data-s="${s}"]`).dispatchEvent(new MouseEvent("click", { bubbles: true })); return [document.getElementById("verdict").dataset.met, document.getElementById("o-cut").textContent, document.getElementById("o-span").textContent]; }, [c, s]);
    ok(got[0] === met && got[1] === `${c} per cent` && got[2] === W.spans[s].name, `${width} ${c}/${s}: sets ${got}`);
  }

  // the buttons and the sliders
  for (const id of await page.$$eval("#pre button", (bs) => bs.map((b) => b.dataset.p))) {
    await page.click(`#pre button[data-p=${id}]`);
    const pr = await page.$$eval("#pre button[aria-pressed=true]", (bs) => bs.map((b) => b.dataset.p));
    ok(pr.length === 1 && pr[0] === id, `${width}: ${id} presses ${pr}`);
  }
  ok(!(await page.isHidden("#same")), `${width}: count stopped in 2027, no box`);
  await page.evaluate(() => { for (const [id, v] of [["cut", 40], ["span", 2], ["until", 2200]]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input")); } });
  const sl = await page.evaluate(() => [document.getElementById("verdict").dataset.met, document.getElementById("say-a").dataset.n]);
  const want = W.page_check.find((q) => q.cut === 40 && q.steps === 18);
  ok(sl[0] === want.met.first && +sl[1] === want.none_coming, `${width}: sliders give ${sl}`);

  // the forms: a blank where the data has none, a word where it has one, and the sums
  for (const s of D.statements) {
    const tds = await page.$$eval(`#forms tr[data-id=${s.id}] td[data-k]`, (t) => t.map((e) => [e.dataset.k, e.classList.contains("blank"), e.textContent]));
    ok(tds.length === 6, `${width}: ${s.id} has ${tds.length} fields`);
    for (const [k, blank, tx] of tds) ok(s.fields[k] ? !blank && tx === s.fields[k].v : blank && tx === "", `${width}: ${s.id} ${k} shows ${tx}`);
  }
  const ten = D.statements.filter((s) => s.kind !== "comparison");
  for (const k of D.blanks_order) {
    const n = ten.filter((s) => s.fields[k]).length;
    ok(W.blanks[k] === n && (await page.textContent(`#forms [data-sum=${k}]`)) === String(n), `${width}: sum of ${k}`);
  }
  for (const [k, t] of await page.$$eval("[data-w]", (e) => e.map((v) => [v.dataset.w, v.textContent]))) ok(NUM[W.blanks[k]].toLowerCase() === t.toLowerCase(), `${width}: essay says ${t} for ${k}`);
  ok(W.blanks.stops === 0 && W.blanks.what === ten.length && W.blanks.term === ten.length && ten.filter((s) => s.fields.counter).every((s) => s.kind === "question"), "the essay's sentences on the blanks");

  // the figures in the text
  const F = Object.fromEntries(await page.$$eval("[data-f]", (e) => e.map((v) => [v.dataset.f, v.textContent])));
  const five = W.spans.findIndex((s) => s.name === "five years"), c15 = W.cuts.indexOf(15);
  const exp = { forty_year_first: W.facts.forty_year_first, last_day: W.facts.last_day, mean: W.mean, ysd: W.ysd, low_by: W.facts.wind_2009.low_by.toFixed(1), wind_by: W.facts.wind_2009.wind_by,
    quickest_clean_wait: Math.min(...W.quick.map((q) => q.wait)), quickest_clean_wait_kept: W.facts.quickest_clean_wait_kept, yearly_carry_over: W.facts.yearly_carry_over,
    alt_q: "15 per cent over five years", alt_a: Math.round(W.grid.false[c15][five]), alt_b: Math.round(W.alt.kept.false[c15][five]) };
  for (const k of new Set([...Object.keys(F), ...Object.keys(exp)])) ok(F[k] === String(exp[k]), `${width}: figure ${k} shows ${F[k]}, data ${exp[k]}`);
  ok(W.quick.some((q) => q.cut === 15 && q.name === "five years" && q.wait === exp.quickest_clean_wait), "the button's quickest safe terms");

  const small = await page.evaluate(() => Math.min(...[...document.querySelectorAll("#rec text, #plane text")].map((t) => parseFloat(getComputedStyle(t).fontSize) * t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width)));
  ok(small >= 9.5, `${width}: figure text at ${small.toFixed(1)} px`);
  ok(errors.length === 0, `${width}: page errors ${errors.join("; ")}`);
  if (shot && width === 1100) {
    await page.setViewportSize({ width: 1100, height: 1930 });
    await page.evaluate(() => { SBD.set(100 * (1 - 6 / WORK.mean), 1, 2109); scrollTo(0, 0); });
    await page.screenshot({ path: path.resolve(shot) });
  }
}));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
