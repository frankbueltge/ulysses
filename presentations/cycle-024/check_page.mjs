// The Time Scale of Interest: read the page a visitor sees, at 1100 and 390 px, and compare it with the data and with a
// second reckoning made here (the words of each source are turned into years again by the rule in data/decl.json; the frost,
// the bank, the ranges, the seven readers and the counts of the 259 sentences are reckoned again from the figures and the table).
// Usage: node check_page.mjs [--width 390] [--shot process/N.png]
// PLAYWRIGHT=<folder that holds the module> and CHANNEL=<an installed browser> say where to find both.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
let chromium;
for (const [from, name] of [[process.env.PLAYWRIGHT, "playwright-core"], ["/opt/node-tools/node_modules/", "playwright"], [import.meta.url, "playwright"]]) if (from && !chromium) try { ({ chromium } = createRequire(from)(name)); } catch {}

const here = path.dirname(fileURLToPath(import.meta.url)), read = (f) => JSON.parse(readFileSync(path.join(here, f), "utf8"));
const D2 = read("data/decl2.json"), D3 = read("data/decl3.json"), D4 = read("data/decl4.json"), D = { ...read("data/decl.json") }; D.back = [...D.back, ...D2.back].filter((b) => !b.withdrawn).sort((a, b) => a.years[0] - b.years[0] || a.years[1] - b.years[1]); Object.assign(D.docs, D2.docs, D3.docs, D4.docs);
const W = read("data/work.json"), FOUND = read("data/found.json"), FOUND2 = read("data/found2.json"), FOUND3 = read("data/found3.json"), FOUND4 = read("data/found4.json"), N = JSON.parse(readFileSync(path.join(here, "data/nouns.js"), "utf8").replace(/^window\.TSInouns=|;\s*$/g, ""));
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
const QUOTES = [...FOUND.quotes, ...FOUND2.quotes, ...FOUND3.quotes, ...FOUND4.quotes].map((q) => plain(q.q).toLowerCase());

ok(FOUND.missing.length + FOUND2.missing.length + FOUND3.missing.length + FOUND4.missing.length === 0, "every quotation found in its source");
// the ground: 5.5 metres of frost from above after two winters, slowing with the square root of time; from below what is left
// of 32 metres at year ten, reached at year five; up half a centimetre a year for twenty years, then a metre in a thousand
const BANK = 24.2, above = (y) => 5.5 * Math.sqrt(Math.min(y, 10) / 2), BELOW = 32 - above(10), frozen = (y) => (y >= 10 ? 32 : above(y) + BELOW * Math.sqrt(Math.min(1, y / 5))), HIGH = 20 + (BANK - 0.1) / 0.001;
near(W.ground.frost, 5.5 / Math.SQRT2, 0.001, "frost in the first year"); near(W.ground.below, BELOW, 0.01, "frost from below"); ok(32 - frozen(5) < 4 && frozen(9.9) < 32, "nearly met after five years, met at ten"); near(W.ground.years_full, HIGH, 1, "years for the bank's height");
// the seven readers: the days between the reading and the first winter of the loss, and what an interest of T years reaches
const DAYS = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000 / 365.25, reach = (q, T, from = D4.loss.from) => (q.date >= from ? "told after it" : DAYS(q.date, from) <= T ? "reaches the loss" : "over before it"), alone = (T, from) => D4.readers.filter((q) => reach(q, T, from) === "reaches the loss").map((q) => q.id).join() === "r2";
const span = (from) => { const t = [...Array(60)].map((_, i) => i + 1).filter((T) => alone(T, from)); return [t[0], t.at(-1)]; };
ok(D4.readers.filter((q) => reach(q, 4, "2023-10-01") === "reaches the loss").map((q) => q.id).join() === "r2,r3", "from the winter after, two readers"); ok(D4.readers.length === 7 && D4.readers.every((q, i) => !i || q.date > D4.readers[i - 1].date), "seven readers, in the order of their days");
// two of the siblings' figures, held to the words that stand on the page
ok(W.studio.tries === 48 && W.studio.years.join() === "2004,2005,2006,2007,2008,2014,2016,2017" && W.studio.times_at_most === 3 && W.studio.since_2018_close_it_in === 1 && W.studio.warmest_of_the_eight.toFixed(2) === "0.07" && W.studio.coldest_of_the_eight.toFixed(2) === "-0.47", "the Studio's kind of year");
const FW = [["west", 96, [81, 116], "42 to 77"], ["greenland", 173, [96, 229], "71 to 112"]]; ok(FW.every(([k, a, [b, c], d]) => W.field[k].about === a && W.field[k].every_50 === b && W.field[k].every_200 === c && W.field[k].if_slowness_known.join(" to ") === d), "the Field's waits");
const until = (top, pace) => Math.floor(2025 + (top - 1.37) / pace * 10);
for (const m of W.may.sheets) ok([0.27, 0.4, 0.2].every((q, i) => until(m.range[1], q) === m.until[i]), `the range of ${m.what} ends`);
const table = (f) => readFileSync(path.join(here, f), "utf8").replace(/\n$/, "").split("\n").slice(1).map((l) => l.split("\t")), TSV = table("data/nouns.tsv"), SEC = new Map(table("data/second.tsv").map((l) => [l[0], l]));
ok(TSV.length === N.rows.length && SEC.size === TSV.length && TSV.every((t, i) => t[0] === N.rows[i].id && [t[2], SEC.get(t[0])[2]].includes(N.rows[i].called)), "the tables and the page's file agree");
// the votes counted again from the two tables: ours, C and D for the three marks; ours, E and F for the kind
const VOTE = TSV.map((t) => { const s = SEC.get(t[0]), n = (...x) => x.filter(Boolean).length, ask = n(t[5], s[7], s[10]), two = ask >= 2, ks = [t[1], s[1], s[3]]; return { id: t[0], go: two ? 0 : n(t[3], s[5], s[8]), no: two ? 0 : n(t[4], s[6], s[9]), ask, kind: ks.find((k, i) => ks.indexOf(k) !== i), moved: ks.find((k, i) => ks.indexOf(k) !== i) !== t[1], ours: t, s }; }), votes = (f) => VOTE.filter(f).length;
ok(FULL === W.snow.years_full, "years to fill the height");
for (const r of [...D.human.filter((h) => !h.read), ...D.back]) { const [a, b] = words(r.say); ok(a === r.years[0] && b === r.years[1], `${r.id}: "${r.say}" read as ${a} to ${b}, declared ${r.years}`); }

const browser = await chromium.launch(process.env.CHANNEL ? { channel: process.env.CHANNEL } : {});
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
  ok((await counts()).join() === `75,75,${Math.floor(75 * SNOW)}`, tag("three seconds by keyboard")); let v = await text("#verdict");
  ok(v.includes("75 years") && v.includes("irreversible") && v.includes("about 15,000 years of today’s snow"), tag("the sentence after letting go")); ok((await page.locator("#aloud").textContent()) === v.replace(/\s+/g, " "), tag("read aloud once")); ok((await text("#Tout")).startsWith("75 years"), tag("the interest is what was waited"));
  await step(30); ok((await counts()).join() === `825,75,${Math.floor(825 * SNOW)}`, tag("thirty seconds of nobody"));
  // the drawing: a warm band where somebody waited, cold ice above, night above that
  for (let i = 0; i < 20; i++) await step(0.0001);
  await page.evaluate(() => { for (let i = 0; i < 40; i++) TSIwork.advance(0.05); });
  const s = await st(), px = await page.evaluate(({ snow, view }) => {
    const c = document.getElementById("ice"), g = c.getContext("2d"), r = c.width / c.getBoundingClientRect().width, w = c.width / r, h = c.height / r, n = w < 520, base = h - (n ? 44 : 52), k = (base - (n ? 34 : 44)) / view, x = w * (n ? 0.45 : 0.42) + 26;
    const at = (years) => [...g.getImageData(Math.round(x * r), Math.round((base - years * snow * k) * r), 1, 1).data]; return { held: at(40), alone: at(400), sky: at(1050) };
  }, { snow: SNOW, view: s.view });
  ok(px.held[0] > px.held[2] + 60, tag(`the waited years are warm (${px.held})`)); ok(px.alone[2] > px.alone[0] + 20, tag(`the others are cold (${px.alone})`)); ok(px.sky[0] + px.sky[1] + px.sky[2] < 190 || px.sky[0] > 200, tag("night above"));
  // kept cold: with nobody there ice goes ten times as fast as it came, and the years go on
  await page.check("input[value=kept]"); const k0 = await st(); await step(1); const k1 = await st(); near(k1.years - k0.years, 25, 0.01, tag("the years go on")); near(k0.metres - k1.metres, 250 * SNOW, 0.1, tag("ten years of snow gone in every one")); ok((await text("#verdict")).startsWith("Nobody is keeping it cold. The ice goes ten times"), tag("and the page says so"));
  await step(20); ok((await st()).metres === 0 && (await text("#verdict")).includes("nothing is left of the 75 years"), tag("nothing is left"));
  await page.click("#again"); await page.check("input[value=falls]"); await page.focus("#hold"); await page.keyboard.down("Space"); for (let i = 0; i < 6; i++) await step(0.5); await page.keyboard.up("Space"); await step(2000); const c = await counts(); ok(c[0] === FULL && c[1] === 75 && c[2] === Math.floor(LEN), tag(`the whole height: ${c}`)); ok((await text("#verdict")).includes("No year of the old ice"), tag("the end")); ok(await page.locator("#hold").isDisabled(), tag("nothing left to wait for"));
  await ground(page, tag, st, step, text);
  // the figure, for several interests
  const rows = await page.locator("#fig .r:not(.a)").count(); ok(rows === D.human.length + D.back.length + 1 + 3 + 2 + D.forgood.length, tag("rows of the figure"));
  const want = D.back.map((b) => ({ years: b.years, open: b.open })), ours = [[FULL, Math.ceil(LEN / 0.1)], [2, 2], [5, 10], [Math.round(HIGH), 52000]];
  for (const lg of [0, 0.3, 0.61, 1.4, 1.96, 2, 2.4, 3, 3.4, 3.8, 4, 4.25, 4.7, 5]) {
    await page.locator("#T").fill(String(lg)); const T = await page.evaluate(() => TSIwork.state().T);
    const got = await page.evaluate(() => [...document.querySelectorAll("#fig .r:not(.a)")].map((r) => ({ tag: r.querySelector(".tag b")?.textContent, line: parseFloat(r.querySelector(".lane u").style.left), bar: r.querySelector(".lane i") && [parseFloat(r.querySelector(".lane i").style.left), parseFloat(r.querySelector(".lane i").style.width)] })));
    const back = got.slice(D.human.length, D.human.length + want.length); let irr = 0;
    back.forEach((g, i) => { const w = verdict(want[i].years, want[i].open, T); irr += w === "irreversible"; ok(g.tag === w, tag(`interest ${T}, row ${i}: ${g.tag}, reckoned ${w}`)); near(g.bar[0], pos(want[i].years[0]), 0.02, tag(`bar ${i} begins`)); near(g.bar[0] + g.bar[1], pos(want[i].years[1]), 0.02, tag(`bar ${i} ends`)); });
    got.forEach((g) => near(g.line, pos(T), 0.02, tag(`the line at ${T}`)));
    ours.forEach((y, i) => { const g = got[D.human.length + want.length + i]; ok(g.tag === verdict(y, false, T), tag(`reckoned here, ${i}, at ${T}: ${g.tag}`)); near(g.bar[0], pos(y[0]), 0.02, tag(`its bar ${i}`)); near(g.bar[0] + g.bar[1], pos(y[1]), 0.02, tag(`its end ${i}`)); });
    FW.forEach(([k, , y], i) => { const g = got[D.human.length + want.length + ours.length + i], w = { irreversible: "not told in time", "not irreversible": "told in time", perhaps: "perhaps" }[verdict(y, false, T)]; ok(g.tag === w, tag(`${k} told, at ${T}: ${g.tag}`)); near(g.bar[0], pos(y[0]), 0.02, tag(`${k} begins`)); near(g.bar[0] + g.bar[1], pos(y[1]), 0.02, tag(`${k} ends`)); });
    // the seven readers for the same interest: verdict, where the bar begins, how far it runs, and the sentence above
    const sev = await page.evaluate(() => [...document.querySelectorAll("#seven .p")].map((p) => ({ t: p.querySelector(".tag").textContent, a: parseFloat(p.querySelector(".lane i").style.left), w: parseFloat(p.querySelector(".lane i").style.width), l: parseFloat(p.querySelector(".lane em").style.left) }))), YR = (d) => 5 * (2012 + DAYS("2012-01-01", d) - 2012);
    D4.readers.forEach((q, i) => { ok(sev[i].t === reach(q, T), tag(`reader ${q.id} at ${T}: ${sev[i].t}`)); near(sev[i].a, YR(q.date), 0.3, tag(`${q.id} begins`)); near(sev[i].w, Math.max(0.4, Math.min(100 - sev[i].a, 5 * T)), 0.3, tag(`${q.id} runs`)); near(sev[i].l, YR(D4.loss.from), 0.3, tag("the loss")); });
    const hits = D4.readers.filter((q) => reach(q, T) === "reaches the loss").length; ok((await text("#readT")).startsWith(`With an interest of ${fmt(T)} year`) && (await text("#readT")).includes(`${["none", "one", "two"][hits]} of the seven`), tag(`the seven at ${T}: ${await text("#readT")}`));
    got.slice(-3).forEach((g) => ok(g.tag === "irreversible", tag("what no interest brings back")));
    const tally = await text("#tally"); ok(tally.includes(`irreversible by ${irr} of these ${want.length} answers`) && tally.includes(fmt(T)), tag(`the count at ${T}: ${tally}`));
    const sheet = verdict(D.back.at(-1).years, false, T), nv = await text("#newV"); ok(nv.toLowerCase().startsWith(sheet), tag(`the new clause at ${T}: ${nv}`));
  }
  await page.click('#scale [data-s="lin"]'); const lin = await page.evaluate(() => parseFloat(document.querySelectorAll("#fig .lane i")[1].style.left)); near(lin, 100 / 900, 0.01, tag("to scale, a century")); await page.click('#scale [data-s="log"]');
  // the wall: every sentence of the table, its word, its colour and its marks
  for (const need of [1, 2, 3]) {                          // the colours and the sentence above the wall, for one, two and three readers
    await page.locator(`#need [data-n="${need}"]`).click(); const say = await text("#needT"), cls = await page.locator("#wall button").evaluateAll((bs) => ["go", "no", "ask", "few"].map((c) => bs.filter((b) => b.classList.contains(c)).length));
    const g = votes((v) => v.go >= need), b = votes((v) => v.no >= need), q = votes((v) => v.ask >= need), both = votes((v) => v.go >= need && v.no >= need), rest = votes((v) => v.go < need && v.no < need && v.ask < need);
    ok(cls[0] === g && cls[1] === b && cls[2] === q && cls[3] === votes((v) => (v.go && v.go < need) || (v.no && v.no < need)), tag(`colours for ${need}: ${cls}`)); ok(say === `${b} say that it does not come back, ${g} that it goes on by itself, ${both} of them both. ${q} only ask or deny. ${rest} say neither.`, tag(`the sentence for ${need}: ${say}`));
  }
  const wall = await page.locator("#wall button").evaluateAll((bs) => bs.map((b) => { b.click(); const o = document.getElementById("one"); return { w: b.textContent, go: b.classList.contains("go"), no: b.classList.contains("no"), ask: b.classList.contains("ask"), votes: o.querySelector(".votes").textContent, tab: b.tabIndex, q: o.querySelector("p").textContent, marks: [...o.querySelectorAll("mark")].map((m) => [m.className, m.textContent]), src: o.querySelector("a").href, on: b.getAttribute("aria-pressed") }; }));
  ok(wall.length === TSV.length && wall.length === 259, tag("259 words")); const left = [...N.rows];
  for (const b of wall) {
    const q = plain(b.q).replace(/^"(… )?|( …)?"$/g, ""), i = left.findIndex((r) => r.called === b.w && r.votes.map((n) => n >= 3).join() === [b.go, b.no, b.ask].join() && plain(r.q).includes(q)); ok(i >= 0 && b.on === "true" && b.tab === 0, tag(`a word and its sentence: ${b.w}, ${q.slice(0, 60)}`)); const r = left.splice(i, 1)[0];
    if (r) { const v = VOTE.find((x) => x.id === r.id); ok([v.go, v.no, v.ask].join() === r.votes.join() && [[v.no, "does not come back"], [v.go, "goes on by itself"], [v.ask, "only asked, or denied"]].every(([n, t]) => (n ? b.votes.includes(`${t}: ${n} of 3 readers`) : !b.votes.includes(t))) && (v.go + v.no + v.ask > 0 || b.votes.startsWith("Neither")), tag(`the votes of ${r.id}: ${b.votes}`)); }
    ok(/irrevers/i.test(b.q), tag(`the sentence shows the word: ${q.slice(0, 60)}`)); if (r?.runs) ok(b.marks.some(([c, t]) => c === "go" || (c && (t.includes(r.runs) || r.runs.includes(t)))) || b.q.length > 380, tag(`runs on, marked: ${r.runs}`)); if (r?.back) ok(b.marks.some(([c, t]) => c === "no" || (c && (t.includes(r.back) || r.back.includes(t)))) || b.q.length > 380, tag(`does not come back, marked: ${r.back}`)); ok(b.src.startsWith("https://"), tag("its source"));
  }
  for (const f of await page.locator(".fold > summary").all()) await f.click();
  await page.evaluate(() => { for (const d of document.querySelectorAll("#fig details")) d.open = true; });
  const heads = await page.locator("#wall h3").allInnerTexts(); ["movement", "loss", "change", "follows"].forEach((k, i) => ok(heads[i].endsWith(`: ${votes((v) => v.kind === k)}`), tag(`${heads[i]}`)));
  for (const [id, n] of [["n259", 259], ["n221", new Set(TSV.map((t) => t[0].split(".")[0])).size], ["ourBack", votes((v) => v.ours[4])], ["keptBack", votes((v) => v.ours[4] && v.s[6] && v.s[9])], ["ourRuns", votes((v) => v.ours[3])], ["keptRuns", votes((v) => v.ours[3] && v.s[5] && v.s[8])], ["moved", votes((v) => v.moved)]]) ok((await text(`#${id}`)) === String(n), tag(`${id} is ${n}`));
  ok((await page.locator('#wall button[tabindex="0"]').count()) === 1, tag("one stop for the tabulator")); await page.locator("#wall button").nth(3).click(); await page.keyboard.press("ArrowRight"); ok(await page.evaluate(() => { const b = document.querySelectorAll("#wall button")[4]; return document.activeElement === b && b.getAttribute("aria-pressed") === "true"; }), tag("the arrow goes to the next word"));
  const lum = (c) => { const [x, y, z] = c.match(/[\d.]+/g).map((v) => (v = +v / 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * x + 0.7152 * y + 0.0722 * z; }, inks = await page.evaluate(() => ["#wall .go:not([aria-pressed=true])", "#wall .no:not(.go):not([aria-pressed=true])", "#wall button:not(.go):not(.no):not([aria-pressed=true])", "body"].map((q) => getComputedStyle(document.querySelector(q))[q === "body" ? "backgroundColor" : "color"])), paper = lum(inks[3]);
  for (const i of [0, 1, 2]) { const [a, b] = [lum(inks[i]), paper].sort((p, q) => q - p), c = (a + 0.05) / (b + 0.05); ok(c >= 4.5, tag(`contrast of the words ${inks[i]}: ${c.toFixed(2)}`)); }
  await page.click("#pig"); ok((await text("#one")).includes("The irreversible phase ended by the early 1990s"), tag("the glacier's sentence"));
  // the rows, opened: each has its source, with the page where one is known
  const open = await page.locator("#fig .r:not(.a) .say").allInnerTexts(), known = [...D.human.map((h) => [h.id, h.say]), ...D.back.map((b) => [b.id, b.say])];
  known.forEach(([id, say], i) => { const f = [...FOUND.quotes, ...FOUND2.quotes, ...FOUND3.quotes].find((q) => q.where === id); ok(plain(open[i]).includes(plain(say)) && (!f?.page || open[i].includes(`p. ${f.page}`)), tag(`row ${id} gives its words and page: ${open[i]}`)); });
  // the sentences
  const lit = await page.locator("#rows details").evaluateAll((ds) => ds.map((d) => { d.open = true; return { n: d.querySelectorAll("summary .blank").length, year: d.querySelector(".k").textContent, q: d.querySelector("p").textContent, line: d.querySelector(".line").textContent, src: d.querySelector("p.src").textContent }; }));
  ok(lit.length === D.said.length, tag("sentences")); const blanks = D.said.reduce((s, x) => s + !x.years + !x.whom, 0); ok(lit.reduce((s, x) => s + x.n, 0) === blanks, tag("blanks"));
  for (const l of lit) { const q = plain(l.q).replace(/^"|"$/g, ""), f = FOUND.quotes.find((x) => plain(x.q) === q); ok(!!f, tag(`sentence in its source: ${q}`)); if (f) { ok(+l.year === D.docs[f.doc].year, tag(`year of ${f.where}`)); if (f.page) ok(l.src.includes(`p. ${f.page}`), tag(`page of ${f.where}`)); } }
  for (let i = 1; i < lit.length; i++) ok(+lit[i].year >= +lit[i - 1].year, tag("in the order of the years"));
  const word = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"], lead = (await text("#lead24")).toLowerCase(), n = (f) => word[D.said.filter(f).length], hum = (s) => s.whom && /human/.test(s.whom.q), p21 = (s) => s.doc.startsWith("AR6");
  for (const bit of [`${D.said.length} sentences from ${word[new Set(D.said.map((s) => s.doc)).size]} texts`, `${n((s) => s.years)} say for how long`, `${n((s) => s.whom)} say for whom, and in ${n(hum)} of these`, `${n((s) => hum(s) && !s.years)} of the ${n(hum)} give no number`, `${n((s) => s.whom?.loses)} names people`, `in ${n((s) => p21(s) && s.years)} of its ${n(p21)} sentences`]) ok(lead.includes(bit), tag(`the count says "${bit}"`));
  // numbers in the text
  const has = async (sel, t) => ok((await text(sel)) === t, tag(`${sel} ${await text(sel)} against ${t}`));
  await has("#yrs", fmt(W.core.years)); await has("#lowm", "22"); await has("#lowy", fmt(age(0) - age(22))); await has("#lown", "100"); await has("#full1", fmt(FULL)); await has("#full2", fmt(Math.ceil(LEN / 0.1))); await has("#bed", "1,700"); await has("#nq", String(QUOTES.length)); await has("#rw", "1 to 3"); await has("#rg", "0.8 to 3.4"); await has("#uw", String(until(3, 0.27))); await has("#ug", String(until(3.4, 0.27))); await has("#only1", word[span()[0]]); await has("#only2", word[span()[1]]); ok((await page.locator("#after").textContent()).includes("It names summers"), tag("the misread table is named")); ok(await page.evaluate(() => { const t = document.body.cloneNode(true); t.querySelectorAll("s,script").forEach((n) => n.remove()); return !/a year earlier|one year to eight/.test(t.textContent); }), tag("the misread table stands only struck through")); await has("#m1", "2065 and 2106"); await has("#m2", "2075 and 2126"); await has("#gm", "24.2"); await has("#srcOld", "Glossary of 2013, p. 10; in the same sense 2014, 2018 and twice in 2019"); await has("#srcNew", "Glossary of 2021, p. 22; word for word again 2022 and 2023"); await has("#fw", "96"); await has("#fg", "173");
  near(1766 - LEN - 50, W.core.bed_m, 0.01, tag("the bed below the sea"));
  for (const [id, h] of [["#p2", "h2"], ["#p6", "h6"]]) await has(id, String(FOUND.quotes.find((q) => q.where === h).page));
  // every quotation on the page stands in the list of those found
  const own = ["substantially longer than the time scale of interest", "the irreversible phase ended by the early 1990s"];
  for (const q of await page.evaluate(() => { const t = document.querySelector("main").innerText + "\n" + document.querySelector(".told").innerText; return [...t.matchAll(/“([^”]{9,})”/g)].map((m) => m[1]); })) {
    const p = plain(q).toLowerCase().replace(/^\.\.\. |^… /, ""); ok(QUOTES.some((x) => x.includes(p)) || own.includes(p) || N.rows.some((r) => plain(r.q).toLowerCase().includes(p)), tag(`quotation: ${q}`));
  }
  for (const a of await page.locator("a").evaluateAll((as) => as.map((a) => a.getAttribute("href")))) ok(/^https:\/\//.test(a || "") || a === "#check", tag(`link ${a}`));
  near(await page.evaluate(() => document.documentElement.scrollWidth), width, 0, tag("no sideways scroll"));
  await page.reload(); const size = await page.evaluate(() => [document.documentElement.scrollHeight, document.querySelector("main").innerText.split(/\s+/).filter(Boolean).length]), was = width > 600 ? [10277, 3416] : [15760, 3416]; ok(size[0] < was[0] * 0.85 && size[1] < was[1] * 0.85, tag(`shorter than state 3 by more than a seventh: ${size} against ${was}`)); console.log(tag(`${size[0]} px high, ${size[1]} words to read; state 3 had ${was[0]} and ${was[1]}`));
  await page.close();
}
// the frozen ground: a year in a second, from above and from below, met in the tenth year
async function ground(page, tag, st, step, text) {
  await page.check("input[value=ground]", { force: true }); ok((await st()).place === "ground" && (await st()).years === 0, tag("the ground begins at nothing")); ok((await text("#verdict")).includes("24.2 metres"), tag("the bank as measured")); ok(!(await page.locator("#sw").isVisible()), tag("no switch: these winters need nobody"));
  await page.focus("#hold"); await page.keyboard.down("Space"); for (let i = 0; i < 12; i++) await step(0.25);
  const say = async () => (await Promise.all(["#cYears", "#cWait", "#cMet", "#cUp"].map((s) => text(s)))).join("|");
  ok((await say()) === `3|3|${Math.floor(frozen(3))}|1.5`, tag(`three seconds of frost: ${await say()}`)); let v = await text("#verdict"); ok(v.includes("since the second year") && v.includes("1.5 centimetres higher") && v.includes("about 24,000 years"), tag(`its sentence: ${v}`));
  const pic = await page.evaluate(([f, u]) => { const c = document.getElementById("ice"), g = c.getContext("2d"), r = c.width / c.getBoundingClientRect().width, w = c.width / r, h = c.height / r, n = w < 520, top = n ? 30 : 40, k = (h - top - (n ? 8 : 12)) / (24.2 + 32 + 2.5), base = top + 25.2 * k, x = w * 0.5; const at = (m) => { const d = g.getImageData(Math.round(x * r), Math.round((base + m * k) * r) - 1, 3, 3).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i++) if (i % 4 < 3) s[i % 4] += d[i] / 9; return s.map(Math.round); }; return { held: at(f * 0.45), low: at(32 - u * 0.5), mud: at((f + 32 - u) / 2), sky: at(-12) }; }, [above(3), BELOW * Math.sqrt(0.6)]);
  ok(pic.held[0] > pic.held[2] + 60, tag(`the frost somebody waited for is warm (${pic.held})`)); ok(pic.low[0] > pic.low[2] + 60, tag(`and so is the frost from below (${pic.low})`)); ok(pic.mud[0] < 130 && pic.mud[0] > pic.mud[2], tag(`between them the thawed ground (${pic.mud})`)); ok(pic.sky[0] < 70 && pic.sky[2] > pic.sky[0], tag(`and nothing where the bank was (${pic.sky})`));
  await page.keyboard.up("Space"); for (let i = 0; i < 38; i++) await step(1); ok((await say()) === "41|3|32|12", tag(`forty-one years: ${await say()}`)); v = await text("#verdict"); ok(v.includes("since the tenth year") && v.includes("12 centimetres higher"), tag(`frozen right through: ${v}`));
  await step(30000); v = await text("#verdict"); ok(Math.round((await st()).years) === Math.round(HIGH) && v.includes("No year of the old ground"), tag(`the bank's height: ${v}`));
  ok(await page.evaluate(() => { const a = (h) => TSIwork.bankAge(h); return Math.abs(a(0) - 52000) < 1 && Math.abs(a(16.9) - 36000) < 100 && Math.abs(a(17) - 28900) < 200 && a(24.2) === 0; }), tag("the ages of the bank"));
  await page.check("input[value=ice]", { force: true }); ok((await st()).years === 0 && !(await page.locator("#cUpBox").isVisible()) && (await page.locator("#sw").isVisible()), tag("and back to the ice"));
}
const only = arg("--width"); await Promise.all((only ? [+only] : [1100, 390]).map(look)); 
if (shot) {                                                // the picture for PROCESS.json: whose time and since when, for an interest of four years
  const page = await browser.newPage({ viewport: { width: 1100, height: 1400 }, colorScheme: "light" });
  await page.goto(url); await page.evaluate(() => TSIwork.stop()); await page.locator('#chips2 [data-t="4"]').click(); await page.addStyleTag({ content: ".dial{position:static}.bar{display:none}" });
  const [y0, y1] = await page.evaluate(() => [document.querySelector("#whose").getBoundingClientRect().top + scrollY - 24, document.querySelector("#what").getBoundingClientRect().top + scrollY - 30]);
  await page.screenshot({ path: path.join(here, shot), fullPage: true, clip: { x: 0, y: y0, width: 1100, height: y1 - y0 } });
}
await browser.close();
console.log(`${checks} checks, ${failed} failed`); process.exit(failed ? 1 : 0);
