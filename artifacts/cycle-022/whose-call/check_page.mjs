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
const words = (c) => { const [y, m, d] = c.said.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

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

  // the two words by the sixteen sets of conditions (state 2)
  for (const word of ["past", "gone"]) for (let mask = 0; mask < 16; mask++) {
    const want = CONDS.filter((_, i) => mask & (1 << i));
    await page.click(`#word button[data-w=${word}]`);
    await page.evaluate((want) => {
      for (const b of document.querySelectorAll("#conds button")) {
        const pressed = b.getAttribute("aria-pressed") === "true";
        if (pressed !== want.includes(b.dataset.c)) b.click();
      }
    }, want);
    const key = word + "|" + want.join("+");
    const res = W.combos[key];
    const got = await page.evaluate(() => ({
      first: document.getElementById("answer").dataset.first,
      text: document.getElementById("answer").textContent,
      pass: [...document.querySelectorAll(".card.pass")].map((c) => c.id.replace("card-", "")),
      marks: [...document.querySelectorAll("#line .call.pass")].map((g) => g.dataset.id),
      say: document.getElementById("condsay").textContent,
    }));
    ok(got.first === (res.first || "none"), `${width} [${key}]: first ${got.first}, data ${res.first}`);
    ok(JSON.stringify(got.pass.sort()) === JSON.stringify([...res.pass].sort()), `${width} [${key}]: cards ${got.pass}`);
    ok(JSON.stringify(got.marks.sort()) === JSON.stringify([...res.pass].sort()), `${width} [${key}]: marks ${got.marks}`);
    if (res.first) {
      const c = W.calls.find((v) => v.id === res.first);
      ok(got.text.includes(words(c)) && got.text.includes(c.word), `${width} [${key}]: answer text ${got.text}`);
      ok(got.text.includes(word === "gone" ? "said to be gone" : "said to be past saving"), `${width} [${key}]: word in answer ${got.text}`);
      ok(word === "past" || c.says === "gone", `${width} [${key}]: ${c.id} says ${c.says}`);
      ok(c.met.whole === !got.text.includes("of a part"), `${width} [${key}]: part named ${got.text}`);
    } else {
      ok(got.text.includes("nobody has yet said"), `${width} [${key}]: answer text ${got.text}`);
    }
    ok(got.say.includes(`${res.pass.length} of ${W.facts.n_calls}`), `${width} [${key}]: count line ${got.say}`);
  }

  // every card's conditions as coded
  for (const c of W.calls.filter((v) => !v.context)) {
    const cells = await page.$$eval(`#card-${c.id} .cond`, (els) => els.map((e) => [e.dataset.c, e.classList.contains("yes")]));
    ok(cells.length === 4, `${width}: ${c.id} has ${cells.length} conditions`);
    for (const [k, yes] of cells) ok(yes === c.met[k], `${width}: ${c.id} ${k} shows ${yes}`);
  }
  const co2 = await page.textContent("#co2say");
  ok(co2.includes(String(W.co2.mlo_2025)) && co2.includes(String(W.co2.gl_2025)), `${width}: co2 line ${co2}`);

  // the record's own day, every share in both counts
  for (const mode of ["year", "ever"]) {
    await page.click(`#recmode button[data-m=${mode}]`);
    for (let v = 1; v <= 100; v++) {
      const got = await page.evaluate((v) => {
        const r = document.getElementById("recx"); r.value = String(v); r.dispatchEvent(new Event("input"));
        const s = document.getElementById("rec-say");
        return { year: s.dataset.year, text: s.textContent, hl: [...document.querySelectorAll("#line rect.bar.hl")].length };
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
  ok(gal.includes(`${Math.min(...F8.stated.filter((r) => r.loss >= 90).map((r) => r.loss))} % or more died`), `${width}: Galápagos mark ${gal}`);
  for (const q of ["q-def", "q-rle1", "q-rle2"]) {
    const t = await page.textContent("#" + q);
    ok(W.quotes_more.some((m) => m.text.startsWith(t) || m.text === t), `${width}: ${q} ${t}`);
  }

  // the bars against the record
  const bars = await page.$$eval("#line rect.bar title", (ts) => ts.map((t) => t.textContent));
  ok(bars.length === W.years.length, `${width}: ${bars.length} bars`);
  for (const [i, t] of bars.entries()) ok(t.startsWith(`${W.years[i].year}: ${W.years[i].share}%`), `${width}: bar ${t}`);

  if (shot && width === 1100) {
    await page.click("#recmode button[data-m=year]");
    await page.evaluate(() => { const r = document.getElementById("recx"); r.value = "50"; r.dispatchEvent(new Event("input")); window.scrollTo(0, 0); });
    await page.evaluate(() => { for (const b of document.querySelectorAll("#conds button")) if (b.getAttribute("aria-pressed") === "true") b.click(); });
    await page.click("#word button[data-w=past]");
    await page.click("#fromto button[data-t=low]");
    await page.evaluate(() => { const r = document.getElementById("fromx"); r.value = "1986"; r.dispatchEvent(new Event("input")); });
    await page.screenshot({ path: path.join(here, shot), fullPage: false, clip: { x: 0, y: 0, width: 1100, height: 1500 } });
    await page.setViewportSize({ width: 1100, height: 1500 });
    await page.screenshot({ path: path.join(here, shot) });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks at 1100 and 390 px, ${failed} failed`);
process.exit(failed ? 1 : 0);
