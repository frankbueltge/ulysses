// Shall Be Deemed — read the verdicts and figures back from the page a visitor sees, at 1100 and 390 px, and compare
// them with data/work.json and with a second reckoning made here from the record itself.
// Usage: node check_page.mjs [--width 390] [--shot process/N.png]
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
const D4 = JSON.parse(readFileSync(path.join(here, "data/decl4.json"), "utf8")), FOUND4 = JSON.parse(readFileSync(path.join(here, "data/found4.json"), "utf8"));
const RELEASES = JSON.parse(readFileSync(path.join(here, "data/releases.json"), "utf8")).releases;
const url = pathToFileURL(path.join(here, "index.html")).href;
const shotArg = process.argv.indexOf("--shot");
const shot = shotArg > 0 ? process.argv[shotArg + 1] : null;
let checks = 0, failed = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.log("FAIL", msg); } };
const near = (a, b, e) => Math.abs(a - b) <= e;
const NUM = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty", "Twenty-one", "Twenty-two", "Twenty-three", "Twenty-four", "Twenty-five", "Twenty-six", "Twenty-seven", "Twenty-eight", "Twenty-nine", "Thirty"];
const SAFE = [W.model.safe.cut, W.spans.findIndex((s) => s.steps === W.model.safe.steps)], TERMS = `${W.model.safe.cut} per cent over ${W.spans[SAFE[1]].name}`;
const pathOf = (p) => String(p.split(".").reduce((o, k) => o[k], W));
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

// the count's own record, day by day and without any shortcut: what could anyone read on a given day, what was the mean
// with every day not yet told at zero, and when would the terms be met if nobody told another day?
const DAY = 864e5, dayN = (iso) => Math.round((Date.parse(iso) - t00) / DAY), iso = (n) => new Date(t00 + n * DAY), dateOf = (n) => `${iso(n).getUTCDate()} ${MON[iso(n).getUTCMonth()]} ${iso(n).getUTCFullYear()}`;
const TODAY = "2026-12-24", REL = RELEASES.map((r) => ({ on: dayN(r.on), end: dayN(r.to) + 1 })), flow = (d) => (d < R.length * 5 ? R[Math.floor(d / 5)] : W.mean);
const toldOn = (n, rel = REL) => Math.max(0, ...rel.filter((r) => r.on <= n).map((r) => r.end));
const cumul = [0]; for (let d = 0; d < 30000; d++) cumul.push(cumul[d] + flow(d));
const meanOn = (n, span, rel = REL) => { const hi = Math.min(n + 1, toldOn(n, rel)), lo = n + 1 - span; return hi > lo ? (cumul[hi] - cumul[lo]) / span : 0; };
const quietly = (cut, steps, rel = REL) => {
  const span = steps * 5, L = W.mean * (1 - cut / 100) + 1e-9, now = dayN(TODAY), n0 = Math.max(Math.min(...rel.map((r) => r.on)), span - 1); let met = 0, first = "", low = [Infinity, 0], n;
  for (n = n0; n <= now; n++) { const m = meanOn(n, span, rel); if (m <= L) { met++; first ||= dateOf(n); } if (m < low[0]) low = [m, n]; }
  for (n = Math.max(n0, now); L > 0 && meanOn(n, span, rel) > L; n++);
  return { met, days: Math.max(0, now - n0 + 1), first, low, due: L > 0 ? dateOf(n) : "", now: now >= n0 ? meanOn(now, span, rel) : null };
};
const late = []; for (let n = Math.min(...REL.map((r) => r.on)); n <= dayN(TODAY); n++) late.push(n + 1 - toldOn(n));

// the last clause on one made-up ocean: every step inside a gap is a step without flow
const emptied = (C, gaps, cut, steps) => {
  const x = C.slice(1).map((c, k) => (gaps.some(([a, z]) => k >= a && k < z) ? 0 : c - C[k])), L = W.mean * (1 - cut / 100) + 1e-9; let s = 0;
  for (let k = 0; k < x.length; k++) { s += x[k]; if (k >= steps) s -= x[k - steps]; if (k >= Math.max(R.length, steps - 1) && s / steps <= L + 1e-9) return W.start_year + (k + 1) / 73; }
  return Infinity;
};

// the two sides, played again here from the words of the page: who pays stops the count just before the terms are met,
// unless silence is a yes; who waits stops it on the first day, if silence is a yes; a third party stops when its money ends
const play = (v, hold, quiet, until) => {
  const stop = hold === "third" ? (until >= 2200 ? Infinity : until) : hold === "pays" ? (quiet === "yes" ? Infinity : v) : quiet === "yes" ? 2024.25 : Infinity;
  if (hold === "pays" ? v < stop : v <= stop) return v <= 2200 ? v : Infinity;
  return stop <= 2200 && quiet === "yes" ? stop : Infinity;
};

ok(FOUND.missing.length === 0, "a quotation is missing in found.json");
const quoted = D.statements.flatMap((s) => [...Object.values(s.fields), s.aside]).filter((f) => f && f.q).length + D.extra.length;
ok(FOUND.quotes.length === quoted, `found.json holds ${FOUND.quotes.length} of ${quoted} quotations`);
ok(FOUND4.missing.length === 0 && FOUND4.quotes.length === D4.extra.length && FOUND4.fields.agree_with_the_register === RELEASES.length && RELEASES.length === 14, "found4.json: a quotation or a release is missing");

// the figures on lateness, reckoned a second time
const LT = W.late, span10 = W.spans[SAFE[1]].steps, six = 100 * (1 - 6 / W.mean);
ok(late.length === LT.days && Math.min(...late) === LT.least && Math.max(...late) === LT.most && Math.round(late.reduce((a, b) => a + b, 0) / late.length) === LT.mean && late.at(-1) === LT.now, `lateness ${late.length} ${Math.min(...late)} ${Math.max(...late)} ${late.at(-1)}`);
for (const q of LT.terms) { const m = quietly(q.cut, q.steps); ok(m.met === q.met && m.days === q.days && m.first === (q.first || "") && m.due === q.due && (q.low == null || (near(m.low[0], q.low, 0.006) && dateOf(m.low[1]) === q.low_on)), `${q.cut}/${q.steps}: ${JSON.stringify(m)} against ${JSON.stringify(q)}`); }
ok(LT.unread_days === dayN("2024-11-30") + 1 - R.length * 5 && LT.last_day === "30 November 2024", "the days that were not read");
ok(W.late_grid.rows.every((r) => [[LT.least, 9], [LT.mean, 10], [LT.most, 11]].every(([d, k]) => { const a = W.late_grid.lags.filter((g) => g * 365 <= d).length - 1; return r.false[k] >= r.false[a] && r.false[k] <= r.false[a + 1]; })), "the real lateness lies between two columns");
{ const k = W.cuts.indexOf(SAFE[0]), g = W.late_grid.rows.find((r) => r.cut === SAFE[0] && r.steps === span10); ok(g.false[0] === W.grid.weak.false[k][SAFE[1]] && g.wait[0] === Math.round(W.grid.weak.wait[k][SAFE[1]]), `told at once ${g.false[0]} ${g.wait[0]}, section IV ${W.grid.weak.false[k][SAFE[1]]} ${W.grid.weak.wait[k][SAFE[1]]}`); }
const last = W.late_grid.rows.find((r) => near(r.cut, six, 1e-6) && r.steps === span10);
ok([9, 10, 11].every((k) => last.false[k] === 0), "6 Sv over ten years: none, not even at the greatest lateness so far");

const browser = await chromium.launch();
const only = process.argv.indexOf("--width");
await Promise.all((only > 0 ? [+process.argv[only + 1]] : [1100, 390]).map(async (width) => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const errors = [], outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("request", (q) => { if (!q.url().startsWith("file:")) outside.push(q.url()); });
  await page.goto(url); await page.evaluate((d) => SBD.today(d), TODAY);
  ok(!outside.length, `${width}: asks another host: ${outside}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width + 1, `${width}: horizontal overflow ${sw}`);

  // the opening: the terms this work ends on, and the date they give
  const open = await page.evaluate(() => ({ v: document.getElementById("verdict").textContent, c: document.querySelector(".clause").textContent }));
  const mine = quietly(six, span10), live = () => page.textContent("[data-live=due]");
  ok(open.v.includes(mine.due) && open.v.includes(`${LT.now} days ago`) && open.v.includes("30 November 2024") && mine.met === 0 && await live() === mine.due, `${width}: opening ${open.v}, reckoned ${mine.due}`);
  ok(open.c.includes("6.0 Sv") && open.c.includes("ten years") && open.c.includes("17.0 Sv") && open.c.includes("the side that pays. Every day that nobody has counted in public shall be deemed a day without flow.") && !open.c.includes("If the counting stops"), `${width}: opening ${open.c}`);
  ok((await page.$$eval("#rec .stamp text", (t) => t.map((e) => e.textContent))).join() === `DEEMED COLLAPSED,${mine.due}`, `${width}: the stamp`);
  // the last clause held against the count's own record, on other terms: what the page says and what is reckoned here
  for (const [c, s] of [[SAFE[0], SAFE[1]], [15, 6], [15, 7], [30, 7], [six, 8], [six, 0], [100, 7], [six, 10], [115, 7], [130, 0]]) {
    const n = W.spans[s].steps, m = quietly(c, n), g = await page.evaluate(([c, s]) => { SBD.set(c, s, 2109, "pays", "zero"); const v = document.getElementById("verdict"); return { ...v.dataset, t: v.textContent }; }, [c, s]), at = `${width} silent ${c.toFixed(1)}/${n}`;
    ok(g.due === m.due && +g.late === m.met && +g.days === m.days, `${at}: ${JSON.stringify(g)}, reckoned ${JSON.stringify(m)}`);
    ok(!m.due ? g.t.includes("they are never met") : g.met ? g.t.includes("The water has already met") : m.met ? g.t.includes(`${String(m.met).replace(/\B(?=(\d{3})+$)/g, ",")} of the`) : g.t.includes(m.due), `${at}: ${g.t}`);
  }
  ok(await live() === mine.due, `${width}: the date in the essay moved with the terms`);

  // the hundred and hundred oceans the browser dealt are the ones build.py dealt
  const on = await page.evaluate(() => SBD.onsets.map((t) => +t.toFixed(1)));
  ok(on.length === 100 && on.every((t, i) => near(t, W.page_onsets[i], 0.051)), `${width}: onsets differ`);
  let world = "weak";
  const go = async (w) => { if (w !== world) { await page.click(`[data-world=${w}]`); world = w; ok((await page.$$eval("[data-world][aria-pressed=true]", (b) => b.map((e) => e.dataset.world))).join() === `${w},${w}`, `${width}: the switch to ${w}`); } };
  for (const q of W.page_check) {
    await go(q.world);
    const got = await page.evaluate(([c, s, u, h, k]) => {
      SBD.set(c, s, u, h, k);
      const a = document.getElementById("say-a"), b = document.getElementById("say-b"), v = document.getElementById("verdict");
      return { a: a.dataset.n, ...b.dataset, met: v.dataset.met, back: v.dataset.back, ta: a.textContent, tb: b.textContent, tv: v.textContent, same: document.getElementById("same").hidden, cl: document.querySelector(".clause").textContent };
    }, [q.cut, W.spans.findIndex((s) => s.steps === q.steps), q.until, q.hold, q.quiet]);
    const at = `${width} ${q.world} ${q.cut.toFixed(1)}/${q.steps}/${q.until}/${q.hold}/${q.quiet}`;
    ok(+got.a === q.none_coming, `${at}: nothing coming ${got.a}, data ${q.none_coming}`);
    ok(+got.before === q.before && +got.after === q.after && +got.not === q.not, `${at}: a collapse begins ${got.before}/${got.after}/${got.not}, data ${q.before}/${q.after}/${q.not}`);
    ok(q.wait == null ? got.wait === "" : near(+got.wait, q.wait, 0.11), `${at}: wait ${got.wait}, data ${q.wait}`);
    ok(got.met === (q.met ? q.met.first : "") && got.met === firstMet(q.cut, q.steps), `${at}: met ${got.met}`);
    if (q.steps === 2920) ok(got.tv.includes(W.facts.forty_year_first) && W.facts.forty_year_first === lastDay(2919), `${at}: first possible day in ${got.tv}`);
    ok(got.back === (q.back || ""), `${at}: back ${got.back}, data ${q.back}`);
    ok(got.ta.startsWith(String(q.none_coming)) && got.ta.includes("o collapse is coming"), `${at}: text ${got.ta}`);
    for (const n of [q.before, q.after, q.not]) if (n) ok(new RegExp(`(^|\\D)${n}(is|are)`).test(got.tb), `${at}: ${n} not in ${got.tb}`);
    ok(got.same === !q.same, `${at}: the box on silence`);
    ok(got.cl.includes({ third: q.until === 2200 ? "a third party that is paid to the end" : `a third party while its money lasts, until ${q.until}`, pays: "the side that pays", waits: "the side that waits" }[q.hold]) && got.cl.includes({ nil: "nothing is said", no: "deemed not to have", yes: "stops, it shall be deemed to have collapsed, until somebody has counted again for as long as these terms ask.", zero: ". Every day that nobody has counted in public shall be deemed a day without flow." }[q.quiet]), `${at}: clause ${got.cl}`);
    if (q.quiet === "zero") { // the last clause, on every tenth ocean of both kinds, with the steps emptied here
      const n = q.steps, stop = q.hold === "pays" || q.until >= 2200 && q.hold === "third" ? null : Math.floor(((q.hold === "third" ? q.until : 2024.25) - W.start_year) * 73 + 1e-9);
      if (n <= 1460) for (const i of [0, 45, 90]) for (const coming of [false, true]) {
        const [C, v] = await page.evaluate(([coming, i]) => [SBD.ocean(coming, i), SBD.outcomes()[coming ? "b" : "a"][i]], [coming, i]), m = emptied(C, stop === null ? [] : [[stop, C.length]], q.cut, n);
        ok(m <= 2200 ? near(m, v, 0.001) : v === null || v > 2200, `${at}: ocean ${i} ${coming}: ${v}, emptied here ${m}`);
      }
      continue;
    }
    // the same verdicts, with the two sides played by the rule above
    const vs = await page.evaluate(() => { const v = SBD.verdicts(), m = (q) => (q === Infinity ? 1e9 : q); return { a: v.a.map(m), b: v.b.map(m) }; });
    const mine = ["a", "b"].map((k) => vs[k].map((v) => play(v, q.hold, q.quiet, q.until)));
    ok(mine[0].filter((v) => v <= 2200).length === q.none_coming && mine[1].filter((v) => v <= 2200).length === q.before + q.after, `${at}: played again ${mine.map((m) => m.filter((v) => v <= 2200).length)}`);
  }

  // every square: its number, its colour, its corner, and the verdict it sets above; in each of the three worlds
  for (const wd of ["level", "both", "weak"]) {
  await go(wd);
  const cells = await page.$$eval("#plane .cell", (gs) => gs.map((g) => ({ c: +g.dataset.c, s: +g.dataset.s, corner: !!g.querySelector("path"), op: g.querySelector("rect").getAttribute("fill-opacity") })));
  const texts = Object.fromEntries(await page.$$eval("#plane text[data-of]", (ts) => ts.map((t) => [t.dataset.of, t.textContent])));
  ok(cells.length === W.spans.length * W.cuts.filter((c) => width > 700 || c % 10 === 0).length, `${width}: ${cells.length} squares`);
  for (const { c, s, corner, op } of cells) {
    const a = W.cuts.indexOf(c), f = W.grid[wd].false[a][s], w = W.grid[wd].wait[a][s], txt = texts[`${c}|${s}`];
    ok(txt === (f >= 1 ? String(Math.round(f)) : w == null ? "–" : String(Math.round(w))), `${width} ${wd} ${c}/${s}: shows ${txt}`);
    ok((f >= 1) === (op !== "1" || f === 100), `${width} ${c}/${s}: colour`);
    const met = firstMet(c, W.spans[s].steps);
    ok(corner === (met !== ""), `${width} ${c}/${s}: corner ${corner}, record ${met}`);
    if (wd !== "weak") continue;
    const got = await page.evaluate(([c, s]) => { document.querySelector(`#plane .cell[data-c="${c}"][data-s="${s}"]`).dispatchEvent(new MouseEvent("click", { bubbles: true })); return [document.getElementById("verdict").dataset.met, document.getElementById("o-cut").textContent, document.getElementById("o-span").textContent]; }, [c, s]);
    ok(got[0] === met && got[1] === `${c} per cent` && got[2] === W.spans[s].name, `${width} ${c}/${s}: sets ${got}`);
  }
  }

  // the buttons and the sliders
  for (const id of await page.$$eval("#pre button", (bs) => bs.map((b) => b.dataset.p))) {
    await page.click(`#pre button[data-p=${id}]`);
    const pr = await page.$$eval("#pre button[aria-pressed=true]", (bs) => bs.map((b) => b.dataset.p));
    ok(pr.length === 1 && pr[0] === id, `${width}: ${id} presses ${pr}`);
  }
  for (const id of ["funds", "purse"]) { await page.click(`#pre button[data-p=${id}]`); ok(!(await page.isHidden("#same")), `${width}: ${id}, no box`); }
  ok((await page.textContent("#same")).includes(`in ${W.nine.safe.cells[3].stopped_none} of the oceans on the left and in ${W.nine.safe.cells[3].stopped_begins} of`), `${width}: where the side that pays stopped the count`);
  await page.click("#pre button[data-p=six]");
  await page.evaluate(() => { for (const [id, v] of [["cut", 40], ["span", 2], ["until", 2200]]) { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event("input")); } });
  const sl = await page.evaluate(() => [document.getElementById("verdict").dataset.met, document.getElementById("say-a").dataset.n]);
  const want = W.page_check.find((q) => q.cut === 40 && q.steps === 18);
  ok(sl[0] === want.met.first && +sl[1] === want.none_coming, `${width}: sliders give ${sl}`);

  // who holds the count: the two groups of choices
  for (const [k, v, t] of [["hold", "waits", "the side that waits for the money"], ["quiet", "yes", "it shall be deemed to have collapsed"], ["hold", "third", "a third party"], ["quiet", "no", "it shall be deemed not to have collapsed"], ["quiet", "zero", "Every day that nobody has counted in public shall be deemed a day without flow"]]) {
    await page.check(`input[name=${k}][value=${v}]`, { force: true });
    ok((await page.textContent(`#o-${k}`)).startsWith(t), `${width}: ${k} ${v} does not reach the clause`);
  }
  ok(!(await page.isDisabled("#until")), `${width}: the third party's slider`);
  await page.evaluate(() => SBD.set(45, 7, 2109, "pays", "nil")); ok(await page.isDisabled("#until"), `${width}: the third party's slider is live without one`);

  // the nine squares, on both sets of terms, and what a press of each sets
  for (const [name, set] of Object.entries(W.nine)) {
    await go(set.world);
    await page.evaluate(([c, s, u, w]) => { SBD.set(c, s, u); SBD.which(w); }, [set.cut, W.spans.findIndex((s) => s.steps === set.steps), set.until, set.cut === SAFE[0] ? "safe" : "own"]);
    const sq = await page.$$eval("#nine button", (b) => b.map((e) => ({ h: e.dataset.h, q: e.dataset.q, a: +e.dataset.a, b: +e.dataset.b, same: e.dataset.same === "true", heavy: e.classList.contains("water"), m: +e.dataset.misread, t: e.querySelector(".t").textContent, n: [...e.querySelectorAll("[data-n]")].map((n) => +n.textContent) })));
    ok(sq.length === 9, `${width}: ${sq.length} squares for the last two blanks`);
    for (const c of set.cells) {
      const g = sq.find((e) => e.h === c.hold && e.q === c.quiet), at = `${width} ${name} ${c.hold}/${c.quiet}`;
      ok(g.a === c.none_coming && g.b === c.begins && g.n[0] === g.a && g.n[1] === g.b, `${at}: shows ${g.n}, data ${c.none_coming} ${c.begins}`);
      ok(g.same === c.same && (g.t === "the water makes no difference") === c.same && g.t.includes("misread") === (g.heavy && c.misread >= 100) && g.m === c.misread, `${at}: ${g.t}`);
      // the essay's rule: the water decides to the end where the count is paid for to the end, or silence counts against whoever holds it
      ok(g.heavy === ((c.hold === "third" && set.until === 2200) || (c.hold === "pays" && c.quiet === "yes") || (c.hold === "waits" && c.quiet !== "yes")), `${at}: heavy frame`);
    }
    const eq = (h) => { const f = (q) => set.cells.find((c) => c.hold === h && c.quiet === q); return ["none_coming", "begins", "stopped_none", "stopped_begins"].every((k) => f("nil")[k] === f("no")[k]); };
    ok(["third", "pays", "waits"].every(eq), `${name}: the first two columns differ`);
  }
  await go("weak");
  await page.evaluate(() => { SBD.set(40, 2, 2109); SBD.which("safe"); });
  await page.click('#nine button[data-h=pays][data-q=yes]');
  ok(await page.evaluate(() => document.body.dataset.at) === `${SAFE.join("|")}|2109|pays|yes` && (await page.$$eval("#nine [aria-pressed=true]", (b) => b.length)) === 1, `${width}: a press on the squares`);
  const stake = await page.evaluate(() => ({ ...document.getElementById("stake").dataset })); ok(+stake.a === W.nine.safe.cells[5].none_coming && +stake.b === 100 - W.nine.safe.cells[5].begins, `${width}: the stake ${JSON.stringify(stake)}`);

  // the clause, tried: both ways to stop, both wordings, against the reckoning of build.py
  for (const q of W.tried) {
    const g = await page.evaluate(([h, w, n]) => { if (n) SBD.pause(n); const b = document.querySelector(`.try[data-h=${h}][data-w=${w}]`); return { ...b.dataset, say: b.querySelector(".say").textContent }; }, [q.hold, q.word, q.pause]);
    const at = `${width} tried ${q.hold} ${q.word} ${q.pause}`, long = (d) => (d < 730 ? `${Math.round(d)} days` : `${Math.round(d / 365)} years`);
    ok(+g.deemed === q.begins.deemed_days && +g.blind === q.begins.blind_days && +g.calm === q.none_coming.deemed_days && +g.calmBlind === q.none_coming.blind_days, `${at}: ${JSON.stringify(g)}`);
    ok(g.say.includes(long(q.hold === "pays" ? q.begins.deemed_days : q.none_coming.deemed_days)), `${at}: says ${g.say}`);
    // by the words of the page: a pause costs its own length and, under the new wording, the whole span on top
    if (q.word === "zero") { ok(q.hold === "pays" ? g.say.includes("gain nothing") && q.begins.deemed_days > 0.99 * W.tried.find((x) => x.hold === "pays" && x.word === "whole").begins.deemed_days : true, `${at}: what five days gain`); continue; }
    if (q.hold === "third") ok(q.none_coming.deemed_days === 365 * (q.pause + (q.word === "whole" ? 10 : 0)), `${at}: the price of a pause`);
  }

  // a pause under the last clause: free up to four years, as the text says, and not beyond
  const free = await page.evaluate(() => [4, 5].map((n) => { SBD.pause(n); return +document.querySelector(".try[data-h=third][data-w=zero]").dataset.calm; }));
  ok(free[0] === 0 && free[1] > 0, `${width}: a pause of 4 and of 5 years costs ${free}`);

  // how late the count may come: every square of the figure, and what a press sets
  const lt = await page.$$eval("#lateness .cell", (g) => g.map((e) => ({ c: +e.dataset.cut, n: +e.dataset.steps, t: [...e.querySelectorAll("[data-late]")].map((x) => x.textContent) })));
  ok(lt.length === W.late_grid.rows.length && W.late_grid.rows.every((r, i) => lt[i].c === r.cut && lt[i].n === r.steps && lt[i].t.every((t, j) => t === String(r.false[j] >= 1 ? Math.round(r.false[j]) : r.wait[j]))), `${width}: the figure on lateness`);
  await page.evaluate(() => document.querySelectorAll("#lateness .cell")[0].dispatchEvent(new MouseEvent("click", { bubbles: true })));
  ok(await page.evaluate(() => document.body.dataset.at) === `${SAFE.join("|")}|2109|pays|zero`, `${width}: a press on the figure on lateness`);

  // signing under the last clause: who holds the count may stop it and take it up again; the days between are without flow
  for (const [hold, side, coming, i, stopAt, again] of [["pays", "pays", true, 40, null, null], ["pays", "pays", true, 40, 2050, 2053], ["pays", "pays", false, 12, 2040, 2041], ["pays", "pays", false, 12, 2040, null], ["pays", "waits", true, 7, null, null], ["third", "waits", false, 30, null, null], ["waits", "pays", false, 30, null, null], ["waits", "waits", true, 60, 2060, 2075]]) {
    const g = await page.evaluate(([cut, hold, side, coming, i, stopAt, again]) => { SBD.set(cut, 7, 2109, hold, "zero"); SBD.sign({ side, coming, i, stopAt, again, instant: true }); const t = document.getElementById("told"); return { ...t.dataset, text: t.textContent, C: SBD.ocean(coming, i) }; }, [six, hold, side, coming, i, stopAt, again]);
    const k = (y) => Math.floor((y - W.start_year) * 73 + 1e-9), end = g.C.length, gaps = hold === side ? (stopAt ? [[k(stopAt), again ? k(again) : end]] : []) : hold === "third" ? [[k(2109), end]] : hold === "waits" ? [[k(2024.25), end]] : [];
    const want = emptied(g.C, gaps, six, span10), at = `${width} sign zero ${hold} ${side} ${coming} ${stopAt || ""}-${again || ""}`;
    ok(want <= 2200 ? near(+g.v, want, 0.001) : g.v === "", `${at}: verdict ${g.v}, reckoned ${want}`);
    ok(want <= 2200 ? g.text.includes(`Deemed collapsed in ${Math.floor(want)}`) && (g.by === "terms") === g.text.includes("The terms were met") : g.text.includes("Never deemed collapsed"), `${at}: ${g.text}`);
  }

  // signing: every holder and silence, both sides, oceans of both kinds; told once by the page and once by the rule above
  const t0s = await page.evaluate(() => SBD.onsets);
  for (const hold of ["third", "pays", "waits"]) for (const quiet of ["nil", "no", "yes"]) for (const side of ["pays", "waits"]) for (const coming of [false, true]) for (const i of [3, 71]) for (const stopAt of hold === side ? [null, 2041.5] : [null]) {
    const g = await page.evaluate(([hold, quiet, side, coming, i, stopAt]) => { SBD.set(45, 7, 2109, hold, quiet); SBD.sign({ side, coming, i, stopAt, instant: true }); const t = document.getElementById("told"); return { ...t.dataset, text: t.textContent, raw: SBD.verdicts()[coming ? "b" : "a"][i] === Infinity ? 1e9 : SBD.verdicts()[coming ? "b" : "a"][i], you: document.querySelectorAll(".side.you").length, who: document.querySelector(".side.you b").textContent }; }, [hold, quiet, side, coming, i, stopAt]);
    const at = `${width} sign ${hold}/${quiet} ${side} ${coming ? "coming" : "not"} ${i} ${stopAt || ""}`;
    const want = hold === side ? (stopAt && stopAt < g.raw ? (quiet === "yes" ? stopAt : Infinity) : g.raw <= 2200 ? g.raw : Infinity) : play(g.raw, hold, quiet, 2109), t0 = coming ? t0s[i] : null;
    ok(want <= 2200 ? near(+g.v, want, 0.001) : g.v === "", `${at}: verdict ${g.v}, by the rule ${want}`);
    const hush = (hold === side ? !!(stopAt && stopAt < g.raw) : hold === "third" ? !(want < 2109) : hold === "pays" ? quiet !== "yes" && g.raw <= 2200 : quiet === "yes");
    ok(g.right === (hush ? "none" : String(want <= 2200 ? !!t0 && want >= t0 : !t0)), `${at}: right ${g.right}`);
    ok(g.you === 1 && g.who === (side === "pays" ? "The side that pays" : "The side that waits for the money"), `${at}: you are ${g.who}`);
    ok(want <= 2200 ? g.text.includes(`Deemed collapsed in ${Math.floor(want)}`) && g.text.includes(side === "pays" ? "You paid" : "You were paid") : /^(Never deemed|Deemed not to have) collapsed/.test(g.text) && !/You paid|You were paid/.test(g.text), `${at}: ${g.text}`);
    ok(!t0 ? g.text.includes("No collapse was coming") : t0 >= 2200 || g.text.includes(String(Math.floor(t0))), `${at}: the beginning, ${g.text}`);
    if (g.text.includes("Had somebody")) ok(want === Infinity && g.raw <= 2200 && g.text.includes(String(Math.floor(g.raw))), `${at}: the count that was not made`);
  }
  // a signing that runs, stopped by the button
  await page.evaluate(() => { SBD.set(45, 7, 2109, "pays", "nil"); SBD.sign({ side: "pays", coming: true, i: 80 }); });
  await page.waitForTimeout(600); ok(!(await page.isHidden("#halt")) && (await page.isHidden("#sign")), `${width}: no button to stop the count`);
  await page.click("#halt"); ok((await page.textContent("#told")).includes("You stopped the count in 20") && !(await page.isHidden("#sign")), `${width}: stopping the count`);
  ok((await page.$$eval("#led li", (l) => l.length)) === 5 && (await page.textContent("#tally")).startsWith("Signed "), `${width}: the list of signings`);

  // the same under the last clause: the button stops the count, then takes it up again, and the signing runs on
  await page.evaluate((c) => { SBD.set(c, 7, 2109, "pays", "zero"); SBD.sign({ side: "pays", coming: true, i: 80 }); }, six);
  await page.waitForTimeout(500); await page.click("#halt"); ok((await page.textContent("#halt")) === "Count again" && !(await page.isHidden("#halt")), `${width}: stopping under the last clause`);
  await page.waitForTimeout(900); await page.click("#halt"); const gp = await page.evaluate(() => SBD.counted().gaps); ok((await page.textContent("#halt")) === "Stop the count" && gp.length === 1 && gp[0][1] < 14308, `${width}: counting again, ${JSON.stringify(gp)}`);

  // asking the register: somebody has, nobody has, no answer
  await page.evaluate((c) => SBD.set(c, 7, 2109, "pays", "zero"), six);
  const answer = (extra) => JSON.stringify({ data: [...extra, ...RELEASES].map((r) => ({ attributes: { doi: r.doi, titles: [{ title: `RAPID-MOCHA-WBTS${r.v ? ` (${r.v})` : ""}.` }], dates: [{ date: `2004-04-01/${r.to}`, dateType: "Collected" }], registered: `${r.on}T09:00:00.000Z` } })) });
  let body = answer([]), status = 200; const asked = [];
  await page.route("https://api.datacite.org/**", (r) => { asked.push(r.request().url()); return r.fulfill({ status, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body }); });
  const press = async () => { await page.click("#ask"); await page.waitForFunction(() => !document.getElementById("ask").disabled); return page.textContent("#asked"); };
  let said = await press(); ok(said.includes("Nobody has. 14 releases are registered.") && said.includes("v2024-2") && said.includes("30 November 2024") && await live() === mine.due, `${width}: asked, ${said}`);
  status = 500; said = await press(); ok(said.startsWith("DataCite did not answer") && await live() === mine.due, `${width}: no answer, ${said}`);
  const more = { doi: "10.5285/not-a-release", v: "v2026", to: "2026-02-10", on: "2026-12-20" }; status = 200; body = answer([more]); said = await press();
  const moved = quietly(six, span10, [...REL, { on: dayN(more.on), end: dayN(more.to) + 1 }]).due;
  ok(said.includes("Somebody has.") && said.includes("10 February 2026") && moved !== mine.due && await live() === moved && (await page.textContent("#verdict")).includes(moved), `${width}: somebody has counted, ${said} ${await live()} against ${moved}`);
  ok(asked.length === 3 && asked.every((u) => u.startsWith("https://api.datacite.org/dois?query=")) && outside.length === 3, `${width}: outside requests ${outside}`);

  // the forms: a blank where the data has none, a word where it has one, and the sums
  for (const s of D.statements) {
    const tds = await page.$$eval(`#forms tr[data-id=${s.id}] td[data-k]`, (t) => t.map((e) => [e.dataset.k, e.className]));
    const said = await page.$$eval(`#forms tr[data-for=${s.id}] dd`, (t) => t.map((e) => [e.dataset.r, e.classList.contains("gap") ? null : e.firstChild.textContent, !!e.querySelector("small")])), read = Object.fromEntries(said);
    ok(tds.length === 6, `${width}: ${s.id} has ${tds.length} fields`);
    for (const [k, c] of tds) { const f = s.fields[k]; ok(c === (!f ? "blank" : f.one ? "one" : f.v.startsWith("no span") ? "none" : "on") && read[k] === (f ? f.v : null) && said.find((e) => e[0] === k)[2] === !!(f && f.one), `${width}: ${s.id} ${k} shows ${c}, ${read[k]}`); }
  }
  await page.click("#forms tr[data-id=HO26] button");
  ok((await page.$$eval("#forms tr.read:not([hidden])", (r) => r.map((e) => e.dataset.for))).join() === "HO26" && (await page.isVisible("#forms tr[data-for=HO26] dl")), `${width}: pressing a statement`);
  const rows = D.statements.filter((s) => s.kind !== "comparison");
  ok(rows.every((s, i) => !i || s.date >= rows[i - 1].date), "the statements are not in order");
  for (const k of D.blanks_order) {
    const n = rows.filter((s) => s.fields[k]).length;
    ok(W.blanks[k] === n && (await page.textContent(`#forms [data-sum=${k}]`)) === String(n), `${width}: sum of ${k}`);
  }
  for (const [k, t] of await page.$$eval("#essay [data-w]", (e) => e.map((v) => [v.dataset.w, v.textContent]))) ok(NUM[W.blanks[k]].toLowerCase() === t.toLowerCase(), `${width}: essay says ${t} for ${k}`);
  for (const [k, t] of await page.$$eval("#essay [data-w1]", (e) => e.map((v) => [v.dataset.w1, v.textContent]))) ok(NUM[W.blanks.one[k]].toLowerCase() === t.toLowerCase(), `${width}: essay says ${t} for one reader's ${k}`);
  ok(rows.filter((s) => s.fields.line?.v.startsWith("below 6 Sv")).length === 3 && W.blanks.n === 29 && rows.filter((s) => /abstract only/.test(s.who)).length === 3, "three lines at 6 Sv, 29 statements, three abstracts and one record's description");
  ok(W.blanks.stops === 0 && W.blanks.what === rows.length && W.blanks.term === rows.length && rows.filter((s) => s.fields.counter).every((s) => s.kind === "question") && rows.filter((s) => s.fields.span?.v.startsWith("no span")).length === 2 && rows.filter((s) => s.from === "field").length === 19, "the essay's sentences on the blanks");

  // the figures in the text
  const F = Object.fromEntries(await page.$$eval("[data-f]", (e) => e.map((v) => [v.dataset.f, v.textContent])));
  const exp = { forty_year_first: W.facts.forty_year_first, last_day: W.facts.last_day, mean: W.mean, ysd: W.ysd, low_by: W.facts.wind_2009.low_by.toFixed(1), wind_by: W.facts.wind_2009.wind_by, yearly_carry_over: W.facts.yearly_carry_over,
    stops: `${W.facts.stops.map((q) => `${q.from.split(" ")[0]} to ${q.to} (${q.wind_by} of ${q.low_by} Sv)`).join(", ").replace(/, (?=[^,]*$)/, " and ")}` };
  for (const k of new Set([...Object.keys(F), ...Object.keys(exp)])) ok(F[k] === String(exp[k]), `${width}: figure ${k} shows ${F[k]}, data ${exp[k]}`);
  for (const [p, v] of await page.$$eval("[data-n]:not(b)", (e) => e.map((v) => [v.dataset.n, v.textContent]))) if (p.includes(".")) ok(v.replace(",", "") === pathOf(p), `${width}: ${p} shows ${v}`);
  const P = await page.$$eval("[data-p]:not(button)", (e) => e.map((v) => [v.dataset.p, v.textContent]));
  ok(P.length > 20, `${width}: ${P.length} figures read from the data`);
  for (const [p, v] of P) ok(v === pathOf(p) && v !== "undefined", `${width}: ${p} shows ${v}, data ${pathOf(p)}`);
  // what the text says around those figures
  ok(W.found.quotes === FOUND.quotes.length + FOUND4.quotes.length && Object.values(W.grid.level.false).flat().length === 286 && ["level", "weak"].every((w) => W.red[w] === W.grid[w].false.flat().filter((v) => v >= 1).length), "the count of red squares");
  ok(W.terms.safe.top.false === 100 && W.terms.six_ten.weak.false === 0 && W.quick.weak.some((q) => q.cut === SAFE[0] && q.steps === W.model.safe.steps && q.wait === W.best.weak) && W.terms.was.level.wait === W.best.level, "the terms the text calls quickest");
  ok((await page.textContent("#which button[data-w=safe]")) === TERMS && (await page.$$eval("#pre .lab", (l) => l.map((e) => e.textContent))).some((x) => x.includes(TERMS)), `${width}: the terms on the buttons`);
  ok(W.facts.christmas_mean > -0.05 && W.facts.christmas_mean < 0.05, "Christmas 2009 did not average nothing");

  const small = await page.evaluate(() => Math.min(...[...document.querySelectorAll("#rec text, #plane text, #life text, #lateness text")].map((t) => parseFloat(getComputedStyle(t).fontSize) * t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width)));
  ok(small >= 9.5, `${width}: figure text at ${small.toFixed(1)} px`);
  ok(errors.length === 0, `${width}: page errors ${errors.join("; ")}`);
  if (shot && width === 1100) {
    await page.reload(); await page.evaluate((d) => { SBD.today(d); document.getElementById("now").style.display = "none"; }, TODAY);
    await page.setViewportSize({ width: 1100, height: 1300 }); await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: path.resolve(shot) });
  }
}));
await browser.close();
console.log(`${checks} checks, ${failed} failed`);
process.exit(failed ? 1 : 0);
