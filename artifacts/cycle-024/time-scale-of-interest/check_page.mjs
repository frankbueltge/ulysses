// The Time Scale of Interest: read the page a visitor sees, at 1100 and 390 px, and compare it with the data and with a
// second reckoning made here (the words of each source are turned into years again by the rule in data/decl.json).
// Usage: node check_page.mjs [--width 390] [--shot process/N.png]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
let chromium;
try { ({ chromium } = createRequire("/opt/node-tools/node_modules/")("playwright")); }
catch { ({ chromium } = createRequire(import.meta.url)("playwright")); }

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const W = read("data/work.json"), D = read("data/decl.json"), FOUND = read("data/found.json");
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const shot = arg("--shot"), url = pathToFileURL(path.join(here, "index.html")).href;
let checks = 0, failed = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.log("FAIL", msg); } };
const near = (a, b, e, msg) => ok(Math.abs(a - b) <= e, `${msg}: ${a} against ${b}`);
const plain = (s) => s.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").replace(/[–—−]/g, "-").replace(/\s+/g, " ").trim();
const int = (s) => +String(s).replace(/[^\d]/g, "");
const fmt = (n) => Math.round(n).toLocaleString("en-US");

// the second reckoning
const LEN = W.core.length_m, SNOW = 0.22, FULL = Math.ceil(LEN / SNOW), RATE = 25;
const UNIT = [[/tens of thousands of years/g, [20000, 90000]], [/several hundred years/g, [300, 900]], [/thousands of years|millennia/g, [2000, 9000]], [/centuries/g, [200, 900]], [/one century/g, [100, 100]], [/decades/g, [20, 90]], [/years(?= to| or)/g, [2, 9]]];
function words(s) {
  const span = s.match(/(\d+)[–-](\d+) years/); if (span) return [+span[1], +span[2]];
  const hit = []; let t = s;
  for (const [re, [a, b]] of UNIT) if (re.test(t)) { re.lastIndex = 0; hit.push(a, b); t = t.replace(re, ""); }
  return [Math.min(...hit), Math.max(...hit)];
}
const verdict = ([a, b], open, T) => (T < a ? "irreversible" : open ? "not said" : T > b ? "not irreversible" : "perhaps");
const pos = (y) => (100 * Math.log10(y)) / 5;
const age = (h) => { const P = W.core.profile, i = Math.max(1, P.findIndex((p) => p[0] >= h)), [a, b] = [P[i - 1], P[i]]; return a[1] + ((b[1] - a[1]) * (h - a[0])) / (b[0] - a[0]); };
const QUOTES = FOUND.quotes.map((q) => plain(q.q).toLowerCase());

ok(FOUND.missing.length === 0, "every quotation found in its source");
ok(FULL === W.snow.years_full, "years to fill the height");
for (const r of [...D.human.slice(1), ...D.back]) { const [a, b] = words(r.say); ok(a === r.years[0] && b === r.years[1], `${r.id}: "${r.say}" read as ${a} to ${b}, declared ${r.years}`); }

const browser = await chromium.launch();
async function look(width) {
  const page = await browser.newPage({ viewport: { width, height: width > 600 ? 860 : 844 } }), text = (s) => page.locator(s).innerText();
  page.on("pageerror", (e) => ok(false, `${width}: ${e.message}`)); page.on("request", (r) => ok(r.url().startsWith("file:"), `${width}: asks another host, ${r.url()}`));
  await page.goto(url);
  const tag = (s) => `${width}: ${s}`, st = () => page.evaluate(() => TSIwork.state()), step = (s) => page.evaluate((dt) => TSIwork.advance(dt), s);
  const counts = async () => (await Promise.all(["#cYears", "#cWait", "#cMet"].map((s) => text(s)))).map(int);
  // a real hand, on the real clock
  await page.locator("#hold").scrollIntoViewIfNeeded(); const box = await page.locator("#hold").boundingBox();
  if (width < 600) { const v = await page.locator(".view").boundingBox(); ok(v.y > -v.height * 0.5 && v.y + v.height <= box.y + 1, tag("the ice is in sight while the button is held")); }
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.waitForTimeout(700);
  const held = await st(); ok(held.waited > 5 && held.waited === held.years, tag("holding counts every year as waited for"));
  await page.mouse.up(); const let1 = await st(); await page.waitForTimeout(500); const let2 = await st();
  ok(let2.waited === let1.waited && let2.years > let1.years + 4, tag("after letting go the snow goes on and the count of the waited stops"));
  await page.evaluate(() => TSIwork.stop());
  // by hand from here on
  await page.click("#again"); ok((await counts()).join() === "0,0,0", tag("begin again")); ok((await text("#verdict")).includes(fmt(W.core.years)), tag("the old ice's years"));
  await page.focus("#hold"); await page.keyboard.down("Space"); for (let i = 0; i < 6; i++) await step(0.5); await page.keyboard.up("Space");
  ok((await counts()).join() === `75,75,${Math.round(75 * SNOW)}`, tag("three seconds by keyboard")); let v = await text("#verdict");
  ok(v.includes("75 years") && v.includes("irreversible") && v.includes(fmt(FULL)), tag("the sentence after letting go")); ok((await text("#Tout")).startsWith("75 years"), tag("the interest is what was waited"));
  await step(30); ok((await counts()).join() === `825,75,${Math.round(825 * SNOW)}`, tag("thirty seconds of nobody"));
  // the drawing: a warm band where somebody waited, cold ice above, night above that
  for (let i = 0; i < 20; i++) await step(0.0001);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) TSIwork.advance(0.05); });
  const s = await st(), px = await page.evaluate(({ snow, view }) => {
    const c = document.getElementById("ice"), g = c.getContext("2d"), r = c.width / c.getBoundingClientRect().width, w = c.width / r, h = c.height / r, n = w < 520, base = h - (n ? 44 : 52), k = (base - (n ? 34 : 44)) / view, x = w * (n ? 0.45 : 0.42) + 26;
    const at = (years) => [...g.getImageData(Math.round(x * r), Math.round((base - years * snow * k) * r), 1, 1).data]; return { held: at(40), alone: at(400), sky: at(1250) };
  }, { snow: SNOW, view: s.view });
  ok(px.held[0] > px.held[2] + 60, tag(`the waited years are warm (${px.held})`)); ok(px.alone[2] > px.alone[0] + 20, tag(`the others are cold (${px.alone})`)); ok(px.sky[0] + px.sky[1] + px.sky[2] < 190 || px.sky[0] > 200, tag("night above"));
  // kept cold: nothing grows without a hand
  await page.check("input[value=kept]"); const k0 = await st(); await step(20); const k1 = await st(); ok(k0.years === k1.years, tag("with the switch on somebody, nothing grows alone")); ok((await text("#verdict")).startsWith("Nobody is keeping it cold"), tag("and the page says so"));
  await page.check("input[value=falls]"); await step(2000); const c = await counts(); ok(c[0] === FULL && c[1] === 75 && c[2] === Math.round(LEN), tag(`the whole height: ${c}`)); ok((await text("#verdict")).includes("No year of the old ice"), tag("the end")); ok(await page.locator("#hold").isDisabled(), tag("nothing left to wait for"));
  // the figure, for several interests
  const rows = await page.locator("#fig .r:not(.a)").count(); ok(rows === D.human.length + D.back.length + 1 + 2 + D.forgood.length, tag("rows of the figure"));
  const want = [...D.back.map((b) => ({ years: b.years, open: b.open })), { years: [FULL, Math.ceil(LEN / 0.1)], open: true }];
  for (const lg of [0, 0.3, 0.61, 1.4, 1.96, 2, 2.4, 3, 3.4, 3.8, 4, 4.25, 4.7, 5]) {
    await page.locator("#T").fill(String(lg)); const T = await page.evaluate(() => TSIwork.state().T);
    const got = await page.evaluate(() => [...document.querySelectorAll("#fig .r:not(.a)")].map((r) => ({ tag: r.querySelector(".tag b")?.textContent, line: parseFloat(r.querySelector(".lane u").style.left), bar: r.querySelector(".lane i") && [parseFloat(r.querySelector(".lane i").style.left), parseFloat(r.querySelector(".lane i").style.width)] })));
    const back = got.slice(D.human.length, D.human.length + want.length); let irr = 0;
    back.forEach((g, i) => { const w = verdict(want[i].years, want[i].open, T); irr += w === "irreversible"; ok(g.tag === w, tag(`interest ${T}, row ${i}: ${g.tag}, reckoned ${w}`)); near(g.bar[0], pos(want[i].years[0]), 0.02, tag(`bar ${i} begins`)); near(g.bar[0] + g.bar[1], pos(want[i].years[1]), 0.02, tag(`bar ${i} ends`)); });
    got.forEach((g) => near(g.line, pos(T), 0.02, tag(`the line at ${T}`)));
    got.slice(-3).forEach((g) => ok(g.tag === "irreversible", tag("what no interest brings back")));
    const tally = await text("#tally"); ok(tally.includes(`${irr} of ${want.length} losses are irreversible`) && tally.includes(fmt(T)), tag(`the count at ${T}: ${tally}`));
    const sheet = verdict(D.back.at(-1).years, false, T), nv = await text("#newV"); ok(nv.toLowerCase().startsWith(sheet), tag(`the new clause at ${T}: ${nv}`));
  }
  await page.click('#scale [data-s="lin"]'); const lin = await page.evaluate(() => parseFloat(document.querySelectorAll("#fig .lane i")[2].style.left)); near(lin, 100 / 900, 0.01, tag("to scale, a century")); await page.click('#scale [data-s="log"]');
  // the sentences
  const lit = await page.locator("#rows details").evaluateAll((ds) => ds.map((d) => { d.open = true; return { n: d.querySelectorAll("summary .blank").length, year: d.querySelector(".k").textContent, q: d.querySelector("p").textContent, line: d.querySelector(".line").textContent, src: d.querySelector("p.src").textContent }; }));
  ok(lit.length === D.said.length, tag("sentences")); const blanks = D.said.reduce((s, x) => s + !x.years + !x.whom, 0); ok(lit.reduce((s, x) => s + x.n, 0) === blanks, tag("blanks"));
  for (const l of lit) { const q = plain(l.q).replace(/^"|"$/g, ""), f = FOUND.quotes.find((x) => plain(x.q) === q); ok(!!f, tag(`sentence in its source: ${q}`)); if (f) { ok(+l.year === D.docs[f.doc].year, tag(`year of ${f.where}`)); if (f.page) ok(l.src.includes(`p. ${f.page}`), tag(`page of ${f.where}`)); } }
  for (let i = 1; i < lit.length; i++) ok(+lit[i].year >= +lit[i - 1].year, tag("in the order of the years"));
  const word = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"], lead = (await text("#lead24")).toLowerCase(), n = (f) => word[D.said.filter(f).length], hum = (s) => s.whom && /human/.test(s.whom.q), p21 = (s) => s.doc.startsWith("AR6");
  for (const bit of [`${D.said.length} sentences from ${word[new Set(D.said.map((s) => s.doc)).size]} texts`, `${n((s) => s.years)} say for how long`, `${n((s) => s.whom)} say for whom, and in ${n(hum)} of these`, `${n((s) => hum(s) && !s.years)} of the ${n(hum)} give no number`, `${n((s) => s.whom?.loses)} names people`, `in ${n((s) => p21(s) && s.years)} of its ${n(p21)} sentences`]) ok(lead.includes(bit), tag(`the count says "${bit}"`));
  // numbers in the text
  const has = async (sel, t) => ok((await text(sel)) === t, tag(`${sel} ${await text(sel)} against ${t}`));
  await has("#mins", (FULL / RATE / 60).toFixed(1)); await has("#yrs", fmt(W.core.years)); await has("#lowm", "22"); await has("#lowy", fmt(age(0) - age(22))); await has("#lown", "100"); await has("#full1", fmt(FULL)); await has("#full2", fmt(Math.ceil(LEN / 0.1))); await has("#bed", "1,700"); await has("#nq", String(FOUND.quotes.length)); await has("#fw", String(W.field.west)); await has("#fg", String(W.field.greenland));
  near(1766 - LEN - 50, W.core.bed_m, 0.01, tag("the bed below the sea"));
  for (const [id, h] of [["#p2", "h2"], ["#p6", "h6"]]) await has(id, String(FOUND.quotes.find((q) => q.where === h).page));
  // every quotation on the page stands in the list of those found
  const own = ["substantially longer than the time scale of interest"];
  for (const q of await page.evaluate(() => { const t = document.querySelector("main").innerText + "\n" + document.querySelector(".told").innerText; return [...t.matchAll(/“([^”]{9,})”/g)].map((m) => m[1]); })) {
    const p = plain(q).toLowerCase().replace(/^\.\.\. |^… /, ""); ok(QUOTES.some((x) => x.includes(p)) || own.includes(p), tag(`quotation: ${q}`));
  }
  for (const a of await page.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) ok(/^https:\/\//.test(a || ""), tag(`link ${a}`));
  near(await page.evaluate(() => document.documentElement.scrollWidth), width, 0, tag("no sideways scroll"));
  await page.close();
}
const only = arg("--width"); await Promise.all((only ? [+only] : [1100, 390]).map(look)); 
if (shot) {                                                // the picture for PROCESS.json: three times somebody waited
  const page = await browser.newPage({ viewport: { width: 1100, height: 1930 }, colorScheme: "light" });
  await page.goto(url); await page.evaluate(() => TSIwork.stop()); await page.focus("#hold");
  for (const [hold, leave] of [[4, 9], [6, 5], [2, 4]]) {
    await page.keyboard.down("Space"); for (let i = 0; i < 20; i++) await page.evaluate((s) => TSIwork.advance(s), hold / 20);
    await page.keyboard.up("Space"); for (let i = 0; i < 30; i++) await page.evaluate((s) => TSIwork.advance(s), leave / 30);
  }
  await page.locator("#hold").blur(); await page.screenshot({ path: path.join(here, shot) });
}
await browser.close();
console.log(`${checks} checks, ${failed} failed`); process.exit(failed ? 1 : 0);
