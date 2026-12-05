// Already Behind Us — reads what a visitor sees and compares it with data/range.json (written by build.py).
// For every reading of a range, both shapes and every warming (the five sourced readings and all five at
// once) it presses the buttons, reads the counts from the visible sentence, every claim's mark under the 31
// sentences, the line of what holds on all four readings, and every element's value on the right; it drags
// the visitor's own warming to twelve values and compares with build.py's probes; it finds every quotation
// on the page in the data. Writes process/<n>.png (1100 px wide) when given --shot <n>.
// Since state 2 it also reads the fifth reading (the lines a range was cut from): every element's word and
// counts, the list of lines under each row, and the essay's counts of lines by what they date.
// Run: python3 -m http.server 8765 (from the repository root), then node check_page.mjs [--shot 1 [--reading lines]];
// or PAGE_URL=file:///…/index.html node check_page.mjs, which needs no server.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
let chromium;
try { ({ chromium } = createRequire("/opt/node-tools/node_modules/")("playwright")); }
catch { ({ chromium } = createRequire(import.meta.url)("playwright")); }

const here = path.dirname(fileURLToPath(import.meta.url));
const D = JSON.parse(readFileSync(path.join(here, "data/range.json"), "utf8"));
const URL = process.env.PAGE_URL || "http://127.0.0.1:8765/artifacts/cycle-021/already-behind-us/index.html";
let checks = 0, fails = 0;
function ok(cond, what) { checks++; if (!cond) { fails++; console.log("FAIL", what); } }
const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const pct = (p) => (p >= 1 ? "100" : p <= 0 ? "0" : (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "")) + " %";

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(URL);
  await page.waitForSelector("#count b");

  // no horizontal scroll
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}: page is ${sw} px wide`);

  // every quotation on the page is in the data, word for word
  const quotes = await page.$$eval(".sent .q", (xs) => xs.map((x) => x.textContent));
  ok(quotes.length === D.passages.length, `${width}: ${quotes.length} sentences shown`);
  const dq = new Set(D.passages.map((p) => norm(p.quote)));
  for (const q of quotes) ok(dq.has(norm(q)), `${width}: quotation not in data: ${q.slice(0, 60)}`);

  // state 2: the counts of lines in the essay, the lists under each row, the briefing's reading of the warming
  const nShown = await page.$$eval("#n-lines,#n-own,#n-part,#n-other,#n-no,#n-none", (xs) => Object.fromEntries(xs.map((x) => [x.id, +x.textContent])));
  const allL = Object.values(D.lines).flat();
  ok(nShown["n-lines"] === allL.length, `${width}: lines ${nShown["n-lines"]} vs ${allL.length}`);
  for (const k of ["own", "part", "other", "no", "none"]) ok(nShown["n-" + k] === allL.filter((l) => l.sense === k).length && D.sense_totals[k] === nShown["n-" + k], `${width}: ${k} ${nShown["n-" + k]}`);
  await page.click("button[data-reading=lines]");
  const lists = await page.$$eval(".row", (rs) => rs.map((r) => [r.dataset.el, r.querySelectorAll("details.lines li").length, r.querySelector("details.lines").hidden]));
  for (const [el, n, hid] of lists) ok(n === D.lines[el].length && !hid, `${width}: ${el} lists ${n} lines (hidden ${hid})`);
  const lq = await page.$$eval("details.lines li", (xs) => xs.map((x) => x.textContent));
  const dl = [...new Set(allL.map((l) => norm(l.quote)))];
  ok(lq.length === allL.length && lq.every((t) => dl.some((q) => norm(t).includes(q))), `${width}: every listed line quotes the data`);
  await page.click(`button[data-warm="1"]`);
  const wsay = await page.$eval("#warm-say", (x) => x.textContent);
  ok(wsay.includes("Warming is now around 1.4°C") && wsay.includes("p. 3"), `${width}: the briefing's reading of the warming`);

  for (const reading of D.readings_all) {
    await page.click(`button[data-reading=${reading}]`);
    for (const shape of D.shapes) {
      if (reading === "chance") await page.click(`button[data-shape=${shape}]`);
      else if (shape === "peaked") continue; // the shape only acts on the chance
      const keys = [...D.warming.map((_, i) => String(i)), "all"];
      for (const wk of keys) {
        await page.click(`button[data-warm="${wk}"]`);
        const key = `${reading}|${shape}|${wk}`;
        // the counts, as the visitor reads them
        const shown = await page.$$eval("#count b", (bs) => Object.fromEntries(bs.map((b) => [b.dataset.k, +b.textContent])));
        ok(same(shown, D.counts[key]), `${width} ${key}: counts shown ${JSON.stringify(shown)} vs ${JSON.stringify(D.counts[key])}`);
        const claimsShown = await page.$eval("#count", (c) => +(c.textContent.match(/of (\d+) claims/) || [])[1]);
        ok(claimsShown === D.claims, `${width} ${key}: claims ${claimsShown}`);
        // every claim's mark
        const chips = await page.$$eval(".sent", (ss) => ss.map((s) => [s.dataset.id, [...s.querySelectorAll(".chip")].map((c) => [c.dataset.el, c.dataset.v])]));
        for (const [id, cs] of chips) for (const [el, v] of cs) ok(D.table[key][id][el] === v, `${width} ${key} ${id} ${el}: ${v} vs ${D.table[key][id][el]}`);
        // what holds on all four readings
        const holds = await page.$$eval("#holds span", (xs) => Object.fromEntries(xs.map((x) => [x.dataset.kind, x.textContent])));
        for (const k in D.holds[wk]) ok(holds[k] === `${D.holds[wk][k][0]} of ${D.holds[wk][k][0] + D.holds[wk][k][1]}`, `${width} ${key} holds ${k}: ${holds[k]}`);
        // every element's value on the right, for one sourced warming
        if (wk !== "all") {
          const vals = await page.$$eval(".row", (rs) => rs.map((r) => [r.dataset.el, r.querySelector(".rval").textContent]));
          for (const [el, txt] of vals) {
            const t = D.el_table[el][+wk];
            if (reading === "chance") ok(txt.startsWith(pct(t[shape])), `${width} ${key} ${el}: ${txt} vs ${pct(t[shape])}`);
            if (reading === "rule") ok(txt.startsWith(t.rule === "none" ? "no word" : t.rule), `${width} ${key} ${el}: ${txt} vs ${t.rule}`);
            if (reading === "completion") ok(txt.startsWith(t.pos === "past" ? "settled: crossed" : t.pos === "below" ? "settled: not crossed" : "open"), `${width} ${key} ${el}: ${txt}`);
            if (reading === "lines") {
              const n = D.el_lines[el][+wk];
              const word = n.own ? "a line of its own" : n.part && n.other ? "only a part or a sign" : n.part ? "only a part" : n.other ? "only a sign" : "no line";
              ok(txt.startsWith(word) && txt.includes(`${n.own || 0} its change · ${n.part || 0} a part · ${n.other || 0} a sign`), `${width} ${key} ${el}: ${txt} vs ${word}`);
            }
          }
        } else if (reading === "completion") {
          const vals = await page.$$eval(".row", (rs) => rs.map((r) => [r.dataset.el, r.querySelector(".rval").textContent]));
          for (const [el, txt] of vals) {
            const s = D.settled[el];
            ok(txt.startsWith(s === "true" ? "settled: crossed" : s === "false" ? "settled: not crossed" : "open"), `${width} all ${el}: ${txt} vs ${s}`);
          }
        }
      }
    }
  }

  // the visitor's own warming: the page's rules against build.py's probes
  for (const pr of D.probes) {
    await page.click(`button[data-reading=${pr.reading}]`);
    if (pr.reading === "chance") await page.click(`button[data-shape=${pr.shape}]`);
    else if (pr.shape === "peaked") continue;
    await page.$eval("#own", (el, w) => { el.value = String(w); el.dispatchEvent(new Event("input")); }, pr.w);
    const shown = await page.$$eval("#count b", (bs) => Object.fromEntries(bs.map((b) => [b.dataset.k, +b.textContent])));
    ok(same(shown, pr.counts), `${width} own ${pr.w} ${pr.reading} ${pr.shape}: ${JSON.stringify(shown)} vs ${JSON.stringify(pr.counts)}`);
  }
  ok(errors.length === 0, `${width}: console errors ${errors.join(" | ")}`);

  // the process shot, as a visitor first meets the work
  const shot = process.argv.indexOf("--shot");
  if (width === 1100 && shot > 0) {
    await page.goto(URL);
    await page.waitForSelector("#count b");
    const rd = process.argv.indexOf("--reading"); // the shot may open on the reading the state added
    if (rd > 0) await page.click(`button[data-reading=${process.argv[rd + 1]}]`);
    await page.screenshot({ path: path.join(here, "process", `${process.argv[shot + 1]}.png`), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
