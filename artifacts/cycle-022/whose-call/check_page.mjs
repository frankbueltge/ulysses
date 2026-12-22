// Whose Call — read every verdict and figure back from the page a visitor sees, at 1100 and 390 px,
// and compare it with data/work.json. Usage: node check_page.mjs [--shot process/N.png]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
let chromium;
try { ({ chromium } = createRequire("/opt/node-tools/node_modules/")("playwright")); }
catch { ({ chromium } = createRequire(import.meta.url)("playwright")); }

const here = path.dirname(fileURLToPath(import.meta.url));
const W = JSON.parse(readFileSync(path.join(here, "data/work.json"), "utf8"));
const url = pathToFileURL(path.join(here, "index.html")).href;
const shotArg = process.argv.indexOf("--shot");
const shot = shotArg > 0 ? process.argv[shotArg + 1] : null;

let checks = 0, failed = 0;
const ok = (cond, msg) => { checks++; if (!cond) { failed++; console.log("FAIL", msg); } };
const CONDS = W.conditions.map((c) => c.id);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const words = (c) => { if (c.precision !== "day") return `the year ${c.said}`; const [y, m, d] = c.said.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const HOW = { any: "past saving, tipped or gone", past: "past saving", tipped: "past a tipping point", gone: "gone" };

const COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

const browser = await chromium.launch();
await Promise.all([1100, 390].map(async (width) => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  ok(errors.length === 0, `${width}: page errors ${errors.join("; ")}`);
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width + 1, `${width}: horizontal overflow ${sw}`);

  // the essay's figures
  for (const [k, v] of await page.$$eval("[data-f]", (els) => els.map((e) => [e.dataset.f, e.textContent]))) {
    ok(String(W.facts[k]) === v, `${width}: essay figure ${k} shows ${v}, data ${W.facts[k]}`);
  }

  // both readings, the four words, the sixteen sets of conditions (state 3); the first readings of states 1 and 2 are gone
  for (const reader of ["kept", "second"]) {
    await page.click(`#reader button[data-r=${reader}]`);
    const codes = W.codes[reader];
    for (const word of W.words.map((w) => w.id)) for (let mask = 0; mask < 16; mask++) {
      const want = CONDS.filter((_, i) => mask & (1 << i));
      const got = await page.evaluate(([word, want]) => {
        document.querySelector(`#word button[data-w=${word}]`).click();
        for (const b of document.querySelectorAll("#conds button")) if ((b.getAttribute("aria-pressed") === "true") !== want.includes(b.dataset.c)) b.click();
        return {
          first: document.getElementById("answer").dataset.first,
          text: document.getElementById("answer").textContent,
          pass: [...document.querySelectorAll(".card.pass")].map((c) => c.id.replace("card-", "")),
          marks: [...document.querySelectorAll("#line .call.pass[data-id]")].map((g) => g.dataset.id),
          say: document.getElementById("condsay").textContent,
        };
      }, [word, want]);
      const key = word + "|" + want.join("+"), at = `${width} ${reader} [${key}]`;
      // the answer worked out here from the codes, and not taken from build.py's table
      const meet = W.calls.filter((c) => !c.context && codes[c.id].base && (word === "any" || codes[c.id][word]) && want.every((k) => codes[c.id][k])).map((c) => c.id);
      const res = W.combos[reader][key];
      ok(JSON.stringify([...meet].sort()) === JSON.stringify([...res.pass].sort()) && (meet[0] || null) === res.first, `${at}: data table ${res.pass}`);
      ok(got.first === (meet[0] || "none"), `${at}: first ${got.first}, data ${meet[0]}`);
      ok(got.first !== "GTP25", `${at}: the report of 2025 comes first`);
      ok(JSON.stringify(got.pass.sort()) === JSON.stringify([...meet].sort()), `${at}: cards ${got.pass}`);
      ok(JSON.stringify(got.marks.sort()) === JSON.stringify([...meet].sort()), `${at}: marks ${got.marks}`);
      ok(got.text.includes(HOW[word]), `${at}: word in answer ${got.text}`);
      if (meet.length) {
        const c = W.calls.find((v) => v.id === meet[0]);
        ok(got.text.includes(words(c)) && got.text.includes(c.word), `${at}: answer text ${got.text}`);
      } else if (want.includes("standing")) {
        ok(got.text.includes("Nobody with standing") && got.text.includes(W.ruling.quotes[0].text), `${at}: ruling in answer ${got.text}`);
      } else {
        ok(got.text.includes("nobody has yet said"), `${at}: answer text ${got.text}`);
        if (want.includes("size")) ok(got.text.includes(`${W.field109.area.low} and ${W.field109.area.high} per cent`), `${at}: area ${got.text}`);
      }
      const other = W.combos[reader === "kept" ? "second" : "kept"][key].first;
      if (!want.includes("standing")) ok(got.text.includes("The other reading gives") === (other !== (meet[0] || null)), `${at}: other reading ${got.text}`);
      ok(got.say.includes(`${meet.length} of ${W.facts.n_calls}`), `${at}: count line ${got.say}`);
    }
    // every card's conditions as this reading has them
    for (const c of W.calls.filter((v) => !v.context)) {
      const cells = await page.$$eval(`#card-${c.id} .cond`, (els) => els.map((e) => [e.dataset.c, e.classList.contains("yes")]));
      ok(cells.length === 4, `${width}: ${c.id} has ${cells.length} conditions`);
      for (const [k, yes] of cells) ok(yes === !!codes[c.id][k], `${width} ${reader}: ${c.id} ${k} shows ${yes}`);
    }
  }
  await page.click("#reader button[data-r=kept]");
  // the rules a visitor reads are the rules declared
  const rules = await page.$$eval("#word button small, #conds button small", (els) => els.map((e) => e.textContent));
  ok(JSON.stringify(rules) === JSON.stringify([...W.words, ...W.conditions].map((r) => r.says)), `${width}: rules ${rules}`);
  // the ruling, the search's trail, the check's table, the four judgements that differ
  const rul = await page.textContent("#card-RLE26");
  for (const q of W.ruling.quotes) ok(rul.includes(q.text), `${width}: ruling misses ${q.text}`);
  const trail = await page.$$eval("#trail tr[data-state]", (trs) => trs.map((t) => t.textContent));
  ok(trail.length === W.searches.length, `${width}: trail ${trail.length}`);
  for (const [i, t] of trail.entries()) for (const id of [W.searches[i].any, W.searches[i].gone]) ok(t.includes(words(W.calls.find((c) => c.id === id))), `${width}: trail ${t}`);
  const chk = await page.$$eval("#checked tr[class]", (trs) => trs.map((t) => [t.className, t.children[1].textContent]));
  ok(chk.length === W.check.length && chk.every(([v, c], i) => v === W.check[i].v && c === W.check[i].claim), `${width}: check table`);
  const differ = await page.$$eval("#differ li", (ls) => ls.length);
  ok(differ === W.coding.reconciled.length && differ === W.coding.cells - W.coding.agree, `${width}: ${differ} differing judgements`);
  const co2 = await page.textContent("#co2say");
  ok(co2.includes(String(W.co2.mlo_2025)) && co2.includes(String(W.co2.gl_2025)), `${width}: co2 line ${co2}`);
  // the call the answer names is in view on the scrolling line
  const inView = await page.evaluate(() => { const g = document.querySelector("#line .call[data-id=OR01] circle").getBoundingClientRect(), b = document.querySelector("#line").parentElement.getBoundingClientRect(); document.querySelector("#word button[data-w=any]").click(); for (const x of document.querySelectorAll("#conds button[aria-pressed=true]")) x.click(); const h = document.querySelector("#line .call[data-id=OR01] circle").getBoundingClientRect(); return h.left >= b.left && h.right <= b.right; });
  ok(inView, `${width}: the first call is out of view`);
  const small = await page.evaluate(() => Math.min(...[...document.querySelectorAll("#line text, #from text, #rec text, #dated text")].filter((t) => t.textContent && t.getClientRects().length).map((t) => parseFloat(getComputedStyle(t).fontSize) * t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width)));
  ok(small >= 9.5, `${width}: figure text at ${small.toFixed(1)} px`);

  // the record's own day, every share in both counts
  for (const mode of ["year", "ever"]) {
    await page.click(`#recmode button[data-m=${mode}]`);
    for (let v = 1; v <= 100; v++) {
      const got = await page.evaluate((v) => {
        const r = document.getElementById("recx"); r.value = String(v); r.dispatchEvent(new Event("input"));
        const s = document.getElementById("rec-say");
        return { year: s.dataset.year, text: s.textContent, hl: [...document.querySelectorAll("#rec rect.bar.hl")].length };
      }, v);
      const want = W.record_days[mode][String(v)];
      ok(got.year === (want == null ? "none" : String(want)), `${width} ${mode} ${v}: year ${got.year}, data ${want}`);
      if (want != null) {
        const row = W.years.find((r) => r.year === want);
        const s = mode === "year" ? row.share : row.ever;
        ok(got.text.includes(`${want}`) && got.text.includes(`${s} per cent`), `${width} ${mode} ${v}: text ${got.text}`);
        ok(got.hl === 1, `${width} ${mode} ${v}: ${got.hl} bars lit`);
        ok(s >= v, `${width} ${mode} ${v}: share ${s} below the rule`);
      }
    }
  }
  // counted from when (state 2): every year, both ends, read from the page against the Field's study 108
  const F8 = W.field108;
  for (const to of ["low", "last"]) {
    await page.click(`#fromto button[data-t=${to}]`);
    for (const y0 of Object.keys(F8.fromday[to])) {
      const got = await page.evaluate((y0) => {
        const r = document.getElementById("fromx"); r.value = y0; r.dispatchEvent(new Event("input"));
        const s = document.getElementById("from-say");
        return { ...s.dataset, text: s.textContent, losses: [...document.querySelectorAll("#from g[data-code]")].map((g) => [g.dataset.code, g.dataset.loss]) };
      }, y0);
      const row = F8.fromday[to][y0];
      const have = Object.entries(row).filter(([, v]) => v);
      const best = have.reduce((a, b) => (!a || b[1].loss > a[1].loss ? b : a), null);
      ok(got.y0 === y0 && got.n === String(have.length), `${width} ${to} ${y0}: n ${got.n}, data ${have.length}`);
      ok(got.half === String(have.filter(([, v]) => v.loss >= 50).length), `${width} ${to} ${y0}: half ${got.half}`);
      ok(got.best === (best ? best[0] : "none") && got.bestLoss === (best ? String(best[1].loss) : "none"), `${width} ${to} ${y0}: best ${got.best} ${got.bestLoss}`);
      if (best) ok(got.text.includes(`${best[1].loss} per cent`) && got.text.includes("none lost 90 per cent"), `${width} ${to} ${y0}: text ${got.text}`);
      const far = Object.values(F8.fromday[to === "low" ? "last" : "low"][y0]).filter(Boolean).map((v) => v.loss);
      if (far.length) ok(got.other === String(Math.max(...far)), `${width} ${to} ${y0}: other end ${got.other}, data ${Math.max(...far)}`);
      ok(have.every(([, v]) => v.loss < 90), `${width} ${to} ${y0}: a loss of 90 or more in the data`);
      for (const [code, loss] of got.losses) ok(loss === (row[code] ? String(row[code].loss) : "none"), `${width} ${to} ${y0}: ${code} shows ${loss}`);
    }
  }
  for (const z of ["1976", "1750"]) {
    await page.click(`#zeros button[data-z="${z}"]`);
    const got = await page.evaluate(() => ({ ...document.getElementById("from-say").dataset, text: document.getElementById("from-say").textContent }));
    ok(got.zero === z && got.y0 === "1986" && got.text.includes("cannot count from there"), `${width} zero ${z}: ${got.text}`);
  }
  const fbest = F8.best;
  ok(W.facts.best_loss === fbest.loss && W.facts.best_from === fbest.from && W.facts.best_to === fbest.to, `${width}: best facts`);
  const rowsStated = await page.$$eval("#stated tr[data-id]", (trs) => trs.map((t) => [t.dataset.id, t.querySelector("td").textContent]));
  ok(rowsStated.length === F8.stated.length, `${width}: ${rowsStated.length} stated losses`);
  for (const [id, txt] of rowsStated) {
    const r = F8.stated.find((v) => v.id === id);
    ok(txt === (r.loss < 0 ? `gained ${-r.loss} %` : `${r.loss} %`), `${width}: stated ${id} shows ${txt}`);
  }
  const gal = await page.$$eval("#line .gal text", (ts) => ts.map((t) => t.textContent).join(" "));
  ok(gal.replace(/\s+/g, " ").includes(`${Math.min(...F8.stated.filter((r) => r.loss >= 90).map((r) => r.loss))} % or more of its corals died`), `${width}: Galápagos mark ${gal}`);
  for (const q of ["q-def", "q-rle1", "q-rle2"]) {
    const t = await page.textContent("#" + q);
    ok(W.quotes_more.some((m) => m.text.startsWith(t) || m.text === t), `${width}: ${q} ${t}`);
  }

  // every setting at once (state 4): sixteen buttons in both readings, each against the codes, each setting the switches
  for (const [k, v] of await page.$$eval("[data-w]", (els) => els.filter((e) => e.tagName === "SPAN").map((e) => [e.dataset.w, e.textContent]))) ok(COUNT[W.facts[k]] === v.toLowerCase(), `${width}: ${k} reads ${v}`);
  for (const [id, t] of await page.$$eval("[data-day]", (els) => els.map((e) => [e.dataset.day, e.textContent]))) ok(t === words(id === W.ruling.id ? W.ruling : W.calls.find((c) => c.id === id)), `${width}: day of ${id} reads ${t}`);
  ok((await page.$$("#all button")).length === W.words.length * 4, `${width}: buttons in the table of settings`);
  const seen = new Set();
  for (const reader of ["second", "kept"]) {
    await page.click(`#reader button[data-r=${reader}]`);
    const codes = W.codes[reader];
    for (const b of await page.$$eval("#all button", (els) => els.map((e) => ({ ...e.dataset, text: e.textContent })))) {
      const want = b.set.split("+").filter(Boolean);
      const meet = W.calls.filter((c) => !c.context && codes[c.id].base && (b.w === "any" || codes[c.id][b.w]) && want.every((k) => codes[c.id][k]));
      ok(b.first === (meet.length ? meet[0].id : "none"), `${width} ${reader}: table [${b.w}|${b.set}] ${b.first}`);
      ok(meet.length ? b.text.startsWith(meet[0].said.slice(0, 4)) : b.text === "nobody", `${width} ${reader}: table text ${b.text}`);
      if (reader === "kept" && meet.length) seen.add(meet[0].id);
      const got = await page.evaluate(([w, set]) => {
        document.querySelector(`#all button[data-w="${w}"][data-set="${set}"]`).click();
        return { first: document.getElementById("answer").dataset.first, on: [...document.querySelectorAll("#conds button[aria-pressed=true]")].map((x) => x.dataset.c).join("+"), word: document.querySelector("#word button[aria-pressed=true]").dataset.w, lit: [...document.querySelectorAll("#all button[aria-pressed=true]")].map((x) => x.dataset.w + "|" + x.dataset.set).join() };
      }, [b.w, b.set]);
      ok(got.first === b.first && got.on === b.set && got.word === b.w && got.lit === `${b.w}|${b.set}`, `${width} ${reader}: table sets ${JSON.stringify(got)}`);
    }
  }
  for (const reader of ["second", "kept"]) {
    await page.click(`#reader button[data-r=${reader}]`);
    const t = await page.textContent("#allsay"), codes = W.codes[reader], calls = W.calls.filter((c) => !c.context);
    const firstOf = (w, want) => (calls.find((c) => codes[c.id].base && (w === "any" || codes[c.id][w]) && want.every((k) => codes[c.id][k])) || {}).id;
    const f = { shown: [], rest: [] };
    for (const w of W.words) for (let mask = 0; mask < 16; mask++) { const want = CONDS.filter((_, i) => mask & (1 << i)); f[want.includes("standing") || want.includes("size") ? "rest" : "shown"].push(firstOf(w.id, want)); }
    const n = new Set(f.shown.filter(Boolean)).size, none = f.shown.filter((v) => !v).length;
    ok(f.rest.every((v) => !v) && f.rest.length === W.facts.n_blank && f.shown.length === W.facts.n_live && t.includes(`The other ${f.rest.length} settings`) && t.includes("every one of them gives nobody"), `${width} ${reader}: ${t}`);
    ok(t.includes(`These ${f.shown.length} settings give ${COUNT[n]} different first calls`) && t.includes(`and ${COUNT[none]} give`), `${width} ${reader}: ${t}`);
    if (reader === "kept") ok(n === W.facts.n_firsts && seen.size === n && t.includes("Bradbury's of 2012; the report of October 2025."), `${width}: ${t}`);
  }
  ok(!seen.has("GTP25") && !seen.has("BR12") && W.calls.filter((c) => !c.context).length - seen.size === 2, `${width}: never first ${[...seen]}`);
  await page.evaluate(() => document.querySelector('#all button[data-w="any"][data-set=""]').click());

  // a date on it (state 4): each count, each term worked out here from the declared years, and what was counted inside it
  const LAST_YEAR = 2026;
  for (const f of W.forecasts) {
    const got = await page.evaluate((id) => {
      document.querySelector(`#dates button[data-d="${id}"]`).click();
      const s = document.getElementById("date-say");
      return { who: s.dataset.who, text: s.textContent, on: [...document.querySelectorAll("#dated .fc.on")].map((g) => g.dataset.id).join(), box: document.getElementById("youbox").getClientRects().length, lab: [...document.querySelectorAll("#dated .fc.on text")].map((t) => t.textContent) };
    }, f.id);
    const near = f.lost + f.near, from = f.year + f.near_in[0], to = f.year + f.near_in[1], far = near + f.far;
    ok(got.who === f.id && got.on === f.id && got.box === 0, `${width} date ${f.id}: ${JSON.stringify(got)}`);
    ok(got.text.includes(`${near} per cent between ${from} and ${to}`), `${width} date ${f.id}: term ${got.text}`);
    ok(got.lab[0] === `${near} % by ${from}–${to}` && got.lab[1] === `${far} % by ${f.year + f.far_in[0]}–${f.year + f.far_in[1]}`, `${width} date ${f.id}: labels ${got.lab}`);
    const inside = W.forecasts.filter((g) => g.year > f.year && g.year >= from && g.year <= to);
    if (inside.length) for (const g of inside) ok(got.text.includes(String(g.year)) && got.text.includes(String(g.lost)), `${width} date ${f.id}: count of ${g.year} in ${got.text}`);
    else ok(got.text.includes("no count by this rule") && got.text.includes(to < LAST_YEAR ? "are over" : `run out in ${to}`), `${width} date ${f.id}: ${got.text}`);
  }
  await page.click(`#dates button[data-d="${W.red_term.id}"]`);
  const rt = await page.textContent("#date-say");
  ok(rt.includes(`${W.red_term.share} per cent`) && rt.includes(`by ${W.red_term.term}`) && rt.includes(`${W.field109.area.low} to ${W.field109.area.high} per cent`), `${width}: red list term ${rt}`);
  const dq = await page.textContent("#datequotes");
  for (const f of [...W.forecasts, W.red_term]) for (const q of f.quotes) ok(dq.includes(q.text), `${width}: quotation missing ${q.text}`);
  // the visitor's own call: said, moved, said again, taken back; it leaves nothing behind and touches none of the nine
  await page.click('#dates button[data-d="you"]');
  const you = async (y, press) => page.evaluate(([y, press]) => {
    const r = document.getElementById("yourx");
    if (y) { r.value = String(y); r.dispatchEvent(new Event("input")); }
    if (press) document.getElementById("sayit").click();
    const c = document.querySelector('#brings [data-you="date"]');
    return { text: document.getElementById("date-say").textContent, said: document.getElementById("date-say").dataset.said, btn: document.getElementById("sayit").textContent, marks: [...document.querySelectorAll("#line .yours")].map((g) => g.textContent).join(), cell: c.textContent, v: c.parentElement.dataset.v, nine: document.querySelectorAll("#line .call[data-id]").length, stored: localStorage.length + sessionStorage.length + document.cookie.length };
  }, [y, press]);
  for (const y of [2027, 2050, 2080]) {
    const a = await you(y, false), b = await you(null, true), c = await you(null, true);
    ok(a.said === "0" && a.marks === "" && a.text.includes(`lost by ${y}`) && a.cell === `${y}, not yet said`, `${width} you ${y}: before ${JSON.stringify(a)}`);
    ok(b.said === "1" && b.btn === "take it back" && b.marks.includes(`lost by ${y}`) && b.text.includes("the tenth call on this page") && b.cell === `${y}, and said`, `${width} you ${y}: said ${JSON.stringify(b)}`);
    ok(c.said === "0" && c.btn === "say it" && c.marks === "" && c.nine === a.nine && a.nine === b.nine && c.stored === 0, `${width} you ${y}: taken back ${JSON.stringify(c)}`);
  }
  await you(null, true);
  const moved = await you(2060, false);
  ok(moved.said === "0" && moved.marks === "", `${width}: moving the date takes the call back`);
  await you(2050, false);
  await page.click('#dates button[data-d="2000"]');
  const cellOff = await page.$eval('#brings [data-you="date"]', (c) => [c.textContent, c.parentElement.dataset.v]);
  ok(cellOff[0] === "none until you set one" && cellOff[1] === "no", `${width}: the visitor's cell ${cellOff}`);
  // what each brought: every mark, and the sentence that one column is full
  const br = await page.$$eval("#brings tr[data-row]", (trs) => trs.map((t) => [t.dataset.row, Object.fromEntries([...t.querySelectorAll("td[data-who]")].map((d) => [d.dataset.who, d.dataset.v]))]));
  ok(br.length === W.brings.rows.length, `${width}: ${br.length} rows brought`);
  for (const [id, v] of br) { const r = W.brings.rows.find((x) => x.id === id); for (const k of ["red", "net", "rep"]) ok(v[k] === r[k][0], `${width}: ${id} ${k} ${v[k]}`); }
  const full = ["red", "net", "rep", "you"].filter((k) => br.every(([, v]) => v[k] === "yes"));
  ok(full.join() === "red" && (await page.textContent("#bringsay")).startsWith("One column is full"), `${width}: full columns ${full}`);
  const aft = await page.$$eval("#after tr[class]", (trs) => trs.map((t) => [t.className, t.children[1].textContent]));
  ok(aft.length === W.after_check.length && aft.every(([v, c], i) => v === W.after_check[i].v && c === W.after_check[i].claim), `${width}: corrections after the check`);
  ok((await page.getAttribute("#fieldlink110", "href")) === W.field110.tree, `${width}: link to the Field's reading`);

  // the bars against the record
  const bars = await page.$$eval("#rec rect.bar title", (ts) => ts.map((t) => t.textContent));
  ok(bars.length === W.years.length, `${width}: ${bars.length} bars`);
  const part = await page.$$eval("rect.bar.part title", (ts) => ts.map((t) => t.textContent));
  ok(part.length === 2 && part.every((t) => t.startsWith("2026") && t.includes("to November only")), `${width}: partial year ${part}`);
  for (const [i, t] of bars.entries()) ok(t.startsWith(`${W.years[i].year}: ${W.years[i].share}%`), `${width}: bar ${t}`);

  if (shot && width === 1100) {
    await page.click("#recmode button[data-m=year]");
    await page.evaluate(() => { const r = document.getElementById("recx"); r.value = "50"; r.dispatchEvent(new Event("input")); window.scrollTo(0, 0); });
    await page.evaluate(() => { for (const b of document.querySelectorAll("#conds button")) if (b.getAttribute("aria-pressed") === "true") b.click(); });
    await page.click("#word button[data-w=any]");
    await page.click("#fromto button[data-t=low]");
    await page.evaluate(() => { const r = document.getElementById("fromx"); r.value = "1993"; r.dispatchEvent(new Event("input")); });
    await page.setViewportSize({ width: 1100, height: 1500 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(here, shot) });
  }
  await page.close();
}));
await browser.close();
console.log(`${checks} checks at 1100 and 390 px, ${failed} failed`);
process.exit(failed ? 1 : 0);
