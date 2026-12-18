// Already Behind Us — reads what a visitor sees and compares it with data/range.json (written by build.py).
// For every reading of a range, both shapes of the chance, both codings of the lines and their agreement, and every
// warming (the five sourced readings and all five at once) it presses the buttons, reads the counts from the visible
// sentence, every claim's mark under the sentences, the line of what holds on all four readings, and every element's
// value on the right; it drags the visitor's own warming to thirteen values and compares with build.py's probes; it
// finds every quotation on the page in the data, reads every figure the prose states against build.py's, and reads
// the check's record; since state 4 it reads section VI on both rules for a part and every sourced warming. Writes process/<n>.png (1100 px wide) when given --shot <n>.
// Run: python3 -m http.server 8765 (from the repository root), then node check_page.mjs [--shot 3 [--reading lines]];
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
const CK = JSON.parse(readFileSync(path.join(here, "data/check.json"), "utf8"));
const URL = process.env.PAGE_URL || "http://127.0.0.1:8765/artifacts/cycle-021/already-behind-us/index.html";
let checks = 0, fails = 0;
function ok(cond, what) { checks++; if (!cond) { fails++; console.log("FAIL", what); } }
const norm = (s) => String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, " ").trim();
const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());
const pct = (p) => (p >= 1 ? "100" : p <= 0 ? "0" : (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "")) + " %";
const word = (n) => (n.ownpt ? "a line of its change" : n.own ? "its change only as a lower end" : n.part && n.other ? "only a part or a sign" : n.part ? "only a part" : n.other ? "only a sign" : "no line");
const nums = (n) => `${n.own || 0} its change · ${n.part || 0} a part · ${n.other || 0} a sign`;
const short = (n) => `${n.own || 0} · ${n.part || 0} · ${n.other || 0}`;
const slots = (reading) => (reading === "lines" ? D.coders : D.shapes);
const CODERS = ["atelier", "field"];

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
  ok(quotes.length === D.passages.length && quotes.length === 41, `${width}: ${quotes.length} sentences shown`);
  const dq = new Set(D.passages.map((p) => norm(p.quote)));
  for (const q of quotes) ok(dq.has(norm(q)), `${width}: quotation not in data: ${q.slice(0, 60)}`);

  // every figure the prose states is build.py's
  const facts = await page.$$eval("[data-f]", (xs) => xs.map((x) => [x.dataset.f, x.textContent]));
  ok(facts.length >= 30, `${width}: ${facts.length} figures in the prose`);
  for (const [k, v] of facts) ok(k in D.facts && String(D.facts[k]) === v, `${width}: figure ${k} shows ${v} vs ${D.facts[k]}`);

  // the check's record, as the visitor reads it
  const items = await page.$$eval("#checklist li", (xs) => xs.map((x) => [x.dataset.id, x.dataset.verdict, x.textContent]));
  ok(items.length === CK.items.length && CK.items.length === 16, `${width}: ${items.length} checked claims`);
  for (const [id, v, txt] of items) {
    const it = CK.items.find((c) => c.id === id);
    ok(it && it.verdict === v && norm(txt).includes(norm(it.finding)) && norm(txt).includes(norm(it.claim)), `${width}: check item ${id}`);
  }
  const ckc = await page.$eval("#ck-counts", (x) => x.textContent);
  ok(ckc === `${CK.items.length} claims read again: ${CK.counts.held} held, ${CK.counts.corrected} corrected, ${CK.counts.added} added`, `${width}: check counts ${ckc}`);
  ok(CK.items.filter((c) => c.weakest).map((c) => c.id).join() === "reefs", `${width}: the weakest claim is the reefs'`);

  // the lists of lines under each row, for each coding
  await page.click("button[data-reading=lines]");
  for (const coder of D.coders) {
    await page.click(`button[data-coder=${coder}]`);
    const lists = await page.$$eval(".row", (rs) => rs.map((r) => [r.dataset.el, [...r.querySelectorAll("details.lines .lst")].filter((d) => !d.hidden).map((d) => d.querySelectorAll("li").length), r.querySelector("details.lines").hidden]));
    for (const [el, ns, hid] of lists) {
      const want = (coder === "both" ? CODERS : [coder]).map((c) => D.lines[c][el].length);
      ok(JSON.stringify(ns) === JSON.stringify(want) && !hid, `${width} ${coder}: ${el} lists ${ns} lines vs ${want} (hidden ${hid})`);
    }
  }
  const lq = await page.$$eval("details.lines li", (xs) => xs.map((x) => [x.dataset.coder, x.textContent]));
  const allL = CODERS.flatMap((c) => Object.values(D.lines[c]).flat().map((l) => [c, norm(l.quote)]));
  ok(lq.length === allL.length && lq.every(([c, t]) => allL.some(([c2, q]) => c2 === c && norm(t).includes(q))), `${width}: every listed line quotes the data (${lq.length} of ${allL.length})`);
  for (const c of CODERS) ok(Object.values(D.lines[c]).flat().length === D.n_lines[c], `${width}: ${c} has ${D.n_lines[c]} lines`);
  await page.click(`button[data-warm="1"]`);
  const wsay = await page.$eval("#warm-say", (x) => x.textContent);
  ok(wsay.includes("Warming is now around 1.4°C") && wsay.includes("p. 3"), `${width}: the briefing's reading of the warming`);

  for (const reading of D.readings_all) {
    await page.click(`button[data-reading=${reading}]`);
    for (const sl of slots(reading)) {
      if (reading === "chance") await page.click(`button[data-shape=${sl}]`);
      else if (reading === "lines") await page.click(`button[data-coder=${sl}]`);
      else if (sl === "peaked") continue; // the shape only acts on the chance
      const keys = [...D.warming.map((_, i) => String(i)), "all"];
      for (const wk of keys) {
        await page.click(`button[data-warm="${wk}"]`);
        const key = `${reading}|${sl}|${wk}`;
        // the counts, as the visitor reads them
        const shown = await page.$$eval("#count b", (bs) => Object.fromEntries(bs.map((b) => [b.dataset.k, +b.textContent])));
        ok(same(shown, D.counts[key]), `${width} ${key}: counts shown ${JSON.stringify(shown)} vs ${JSON.stringify(D.counts[key])}`);
        const claimsShown = await page.$eval("#count", (c) => +(c.textContent.match(/of (\d+) claims/) || [])[1]);
        ok(claimsShown === D.claims, `${width} ${key}: claims ${claimsShown}`);
        // every claim's mark
        const chips = await page.$$eval(".sent", (ss) => ss.map((s) => [s.dataset.id, [...s.querySelectorAll(".chip")].map((c) => [c.dataset.el, c.dataset.v, c.textContent])]));
        for (const [id, cs] of chips) for (const [el, v, txt] of cs) ok(D.table[key][id][el] === v && txt.length > 0, `${width} ${key} ${id} ${el}: ${v} vs ${D.table[key][id][el]}`);
        // what holds on all four readings
        const holds = await page.$$eval("#holds span", (xs) => Object.fromEntries(xs.map((x) => [x.dataset.kind, x.textContent])));
        for (const k in D.holds[wk]) ok(holds[k] === `${D.holds[wk][k][0]} of ${D.holds[wk][k][0] + D.holds[wk][k][1]}`, `${width} ${key} holds ${k}: ${holds[k]}`);
        // every element's value on the right, for one sourced warming
        if (wk !== "all") {
          const vals = await page.$$eval(".row", (rs) => rs.map((r) => [r.dataset.el, r.querySelector(".rval").textContent]));
          for (const [el, txt] of vals) {
            const t = D.el_table[el][+wk];
            if (reading === "chance") ok(txt.startsWith(pct(t[sl])), `${width} ${key} ${el}: ${txt} vs ${pct(t[sl])}`);
            if (reading === "rule") ok(txt.startsWith(t.rule === "none" ? "no word" : t.rule), `${width} ${key} ${el}: ${txt} vs ${t.rule}`);
            if (reading === "completion") ok(txt.startsWith(t.pos === "past" ? "settled: crossed" : t.pos === "below" ? "settled: not crossed" : "open"), `${width} ${key} ${el}: ${txt}`);
            if (reading === "lines") {
              if (sl === "both") {
                const na = D.el_lines.atelier[el][+wk], nb = D.el_lines.field[el][+wk];
                const head = word(na) === word(nb) ? word(na) : "the codings differ";
                ok(txt.startsWith(head) && txt.includes(`this work: ${short(na)}`) && txt.includes(`the Field: ${short(nb)}`), `${width} ${key} ${el}: ${txt} vs ${head}`);
              } else {
                const n = D.el_lines[sl][el][+wk];
                ok(txt.startsWith(word(n)) && txt.includes(`at or below: ${nums(n)}`), `${width} ${key} ${el}: ${txt} vs ${word(n)}`);
              }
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
    else if (pr.reading === "lines") await page.click(`button[data-coder=${pr.shape}]`);
    else if (pr.shape === "peaked") continue;
    await page.$eval("#own", (el, w) => { el.value = String(w); el.dispatchEvent(new Event("input")); }, pr.w);
    const shown = await page.$$eval("#count b", (bs) => Object.fromEntries(bs.map((b) => [b.dataset.k, +b.textContent])));
    ok(same(shown, pr.counts), `${width} own ${pr.w} ${pr.reading} ${pr.shape}: ${JSON.stringify(shown)} vs ${JSON.stringify(pr.counts)}`);
  }
  // VI, which part (state 4): every cell's verdict and the agreement line, on both rules and every sourced warming;
  // the three works behind the line, each quotation as present.py found it
  const works = await page.$$eval("#wp-works > li", (xs) => xs.map((x) => [x.dataset.ref, x.textContent]));
  ok(works.length === 3 && works.map((w) => w[0]).join() === "46,50,120", `${width}: the three works behind the line`);
  for (const [ref, txt] of works) {
    const wk = D.field4.works.find((w) => w.ref === ref);
    ok(norm(txt).includes(norm(wk.where)) && norm(txt).includes(wk.model ? "a model" : "a record"), `${width}: work ${ref} where and kind`);
  }
  const wq = await page.$$eval("#wp-works .wq li", (xs) => xs.map((x) => x.textContent));
  ok(wq.length === 7 && wq.every((t) => D.present.passages.some((p) => p.found && norm(t).includes(norm(p.text)))), `${width}: ${wq.length} quotations of the works, each found again`);
  for (const rule of D.part_rules) {
    await page.click(`#ask-part button[data-rule=${rule}]`);
    for (let wi = 0; wi < D.warming.length; wi++) {
      await page.click(`#ask-warm6 button[data-warm="${wi}"]`);
      const cells = await page.$$eval(".wp-row", (rs) => rs.flatMap((r) => [...r.querySelectorAll(".wp-cell")].map((c) => [r.dataset.id, c.dataset.coder, c.dataset.v])));
      ok(cells.length === 6, `${width} ${rule} ${wi}: ${cells.length} cells`);
      for (const [id, c, v] of cells) ok(D.which[id][`${rule}|${c}|${wi}`] === v, `${width} ${rule} ${wi} ${id} ${c}: ${v} vs ${D.which[id][`${rule}|${c}|${wi}`]}`);
      const agree = await page.$eval("#wp-say", (x) => +x.querySelector("b").textContent);
      ok(agree === D.claims - D.differ_rule[rule][wi], `${width} ${rule} ${wi}: agreement ${agree}`);
    }
  }
  ok(D.differ_rule.named.every((d) => d === 0) && D.differ_rule.any[4] === 1, `${width}: the rule moves one verdict, on the last twelve months`);
  const progress = await page.$eval("#progress", (x) => x.textContent);
  ok(progress.startsWith("presented") && D.state === 4, `${width}: presented, state ${D.state}`);
  ok(errors.length === 0, `${width}: console errors ${errors.join(" | ")}`);

  // legibility: on first view the reef row stands within two screens of the top of the controls
  await page.goto(URL);
  await page.waitForSelector("#count b");
  const gap = await page.evaluate(() => document.querySelector('.row[data-el="REEF"]').getBoundingClientRect().top - document.getElementById("ask-reading").getBoundingClientRect().top);
  ok(gap < (width < 600 ? 700 : 400), `${width}: the reef row stands ${Math.round(gap)} px below the controls`);
  console.log(`${width}: reef row ${Math.round(gap)} px below the controls; essay at ${Math.round(await page.evaluate(() => document.getElementById("essay").getBoundingClientRect().top + scrollY))} of ${await page.evaluate(() => document.documentElement.scrollHeight)} px`);

  // the process shot, as a visitor first meets the work
  const shot = process.argv.indexOf("--shot");
  if (width === 1100 && shot > 0) {
    const rd = process.argv.indexOf("--reading"); // the shot may open on the reading the state changed
    if (rd > 0) await page.click(`button[data-reading=${process.argv[rd + 1]}]`);
    await page.screenshot({ path: path.join(here, "process", `${process.argv[shot + 1]}.png`), fullPage: true });
  }
  await page.close();
}
await browser.close();
console.log(`${checks} checks, ${fails} failed`);
process.exit(fails ? 1 : 0);
