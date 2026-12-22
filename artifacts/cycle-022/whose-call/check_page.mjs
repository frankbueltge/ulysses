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

const browser = await chromium.launch();
for (const width of [1100, 390]) {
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
  const small = await page.evaluate(() => Math.min(...[...document.querySelectorAll("#line text, #from text, #rec text")].filter((t) => t.textContent).map((t) => parseFloat(getComputedStyle(t).fontSize) * t.ownerSVGElement.getBoundingClientRect().width / t.ownerSVGElement.viewBox.baseVal.width)));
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
}
await browser.close();
console.log(`${checks} checks at 1100 and 390 px, ${failed} failed`);
process.exit(failed ? 1 : 0);
