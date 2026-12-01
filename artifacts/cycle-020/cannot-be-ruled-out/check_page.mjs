// Cannot Be Ruled Out — reads every asserted figure and quotation from the rendered page, presses each way of
// settling, and compares what a visitor sees with data/doubt.json. Run: node check_page.mjs
// (needs a headless browser library; the one used here is found at /opt/node-tools/node_modules or on NODE_PATH)
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
let chromium;
try { ({ chromium } = createRequire("/opt/node-tools/node_modules/")("playwright")); }
catch { ({ chromium } = createRequire(import.meta.url)("playwright")); }

const here = path.dirname(fileURLToPath(import.meta.url));
const D = JSON.parse(readFileSync(path.join(here, "data/doubt.json"), "utf8"));
let checks = 0, fails = 0;
function ok(cond, what) { checks++; if (!cond) { fails++; console.log("FAIL", what); } }
function norm(s) {
  return String(s).replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/[\u00ad\u200b]/g, "")
    .replace(/\s+/g, " ").trim();
}
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function day(iso) { const p = iso.split("-"); return (+p[2]) + " " + MON[+p[1] - 1]; }
function at(o, p) { return p.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o); }
function shown(v) { return /^\d{4}-\d\d-\d\d$/.test(String(v)) ? day(v) : String(v); }
function excerpt(full, part) { const a = norm(full), b = norm(part); return b.length >= 20 && a.includes(b); }

// doubt.js carries exactly doubt.json
const js = readFileSync(path.join(here, "data/doubt.js"), "utf8");
ok(JSON.stringify(JSON.parse(js.slice(js.indexOf("{"), js.lastIndexOf("}") + 1))) === JSON.stringify(D), "doubt.js equals doubt.json");
ok(D.counts.passages_found === D.counts.passages, "every passage found in its source");
// state 2: sealed.js carries exactly sealed.json
const SD = JSON.parse(readFileSync(path.join(here, "data/sealed.json"), "utf8"));
const sjs = readFileSync(path.join(here, "data/sealed.js"), "utf8");
ok(JSON.stringify(JSON.parse(sjs.slice(sjs.indexOf("{"), sjs.lastIndexOf("}") + 1))) === JSON.stringify(SD), "sealed.js equals sealed.json");
// the chip a row shows under a key, computed here from the data, independently of the page's script
const DOOR = { sender: "by its sender", outsiders: "by outsiders", "public body": "by a public body", court: "by a court filing", receiver: "by its receiver" };
function chipOf(key, f) {
  if (key === "now") {
    if (!f.openings.length) return "nothing open";
    const o = f.openings.filter((x) => x.what !== "existence")[0] || f.openings[0];
    return (o.what === "existence" ? "existence only" : o.what) + " · " + day(o.date) + " · " + DOOR[o.door];
  }
  const e = SD.keys.find((k) => k.id === key).effects[f.id];
  if (e.state === "opened") return "opened · " + day(e.date) + " · " + e.what;
  if (e.state === "could") return "could · " + e.when;
  if (e.state === "shut") return "shut · " + (e.when === "never" ? "no end named" : e.when);
  return "—";
}

// state 3: check.js carries exactly check.json
const C = JSON.parse(readFileSync(path.join(here, "data/check.json"), "utf8"));
const cjs = readFileSync(path.join(here, "data/check.js"), "utf8");
ok(JSON.stringify(JSON.parse(cjs.slice(cjs.indexOf("{"), cjs.lastIndexOf("}") + 1))) === JSON.stringify(C), "check.js equals check.json");
ok(Object.values(C.passages).every((p) => p.found === "exact"), "every passage the check rests on was found word for word");
ok(C.passages_I_IV.found === C.passages_I_IV.n && C.passages_I_IV.missing.length === 0, "sections I to IV: every passage found again");
const RECODED = Object.fromEntries(SD.settlings_asked.map((x) => [x.id, x.asked]));

const browser = await chromium.launch();
for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto("file://" + path.join(here, "index.html"));
  await page.waitForTimeout(400);
  ok(errors.length === 0, `${width}: no script errors (${errors.join(" | ")})`);

  // every figure stated in prose
  const ks = await page.$$eval("[data-k]", (ns) => ns.map((n) => [n.getAttribute("data-k"), n.textContent]));
  const inSource = (readFileSync(path.join(here, "index.html"), "utf8").match(/data-k="/g) || []).length;
  ok(ks.length === inSource && ks.length > 30, `${width}: every figure of the source rendered (${ks.length} of ${inSource})`);
  for (const [k, t] of ks) ok(t === shown(at(D, k)), `${width}: data-k ${k} shows ${t}, data ${at(D, k)}`);

  // every quotation is a contiguous excerpt of a passage found in its source
  const qs = await page.$$eval("q[data-q]", (ns) => ns.map((n) => [n.getAttribute("data-q"), n.textContent]));
  for (const [id, t] of qs) ok(D.passages[id] && (excerpt(D.passages[id].text, t) || norm(D.passages[id].text) === norm(t)), `${width}: quotation ${id}: ${t.slice(0, 50)}`);
  const want = new Set(["m-snow", "l-serious", "go-scope", "m-notexamine", "wh-clear", "wh-vague", "wh-dodge", "wh-initial", "wh-unclear", "eo-update", "go-threshold", "fine-precis", "fine-unfinished", "e2a-judgement"]);
  for (const id of want) ok(qs.some(([q]) => q === id), `${width}: quotation ${id} on the page`);
  // the quotation of the AI Act's research exclusion is the Field's passage of EU4
  const fq = await page.$eval('q[data-fq="euact"]', (n) => n.textContent);
  ok(D.duties.EU4.passages.some((p) => p.src === "euact" && excerpt(p.quote, fq)), `${width}: the research exclusion is the Field's passage of EU4`);
  // the words' passages are the Field's
  const wq = await page.$$eval("q[data-wq]", (ns) => ns.map((n) => [n.getAttribute("data-wq"), n.textContent]));
  ok(wq.length === 3, `${width}: three words`);
  for (const [w, t] of wq) ok(norm(t) === norm(D.words[w].quote), `${width}: word ${w} quoted as the Field quotes it`);

  // the rules: eight cards, every passage on them found
  const rules = await page.$$eval("#rules > li", (ns) => ns.length);
  ok(rules === D.counts.e2a_rules, `${width}: ${rules} rule cards`);
  // the concordance: the conditions per term and who settles them under the texts
  const tn = await page.$$eval("[data-tn]", (ns) => ns.map((n) => [n.getAttribute("data-tn"), n.textContent]));
  for (const [t, txt] of tn) {
    const cs = D.conditions.filter((c) => c.term === t);
    const ns = cs.filter((c) => c.who === "not said").length;
    ok((ns ? txt.includes(ns + " × no one named") : true) && (cs.length - ns ? txt.includes((cs.length - ns) + " × the maker alone") : true), `${width}: concordance ${t}: ${txt}`);
  }

  // each way of settling, pressed
  for (const mode of ["e2a", "record", "doubt"]) {
    await page.click(`button[data-mode="${mode}"]`);
    await page.waitForTimeout(80);
    const P = D.presets[mode];
    const stats = await page.$$eval("[data-stat]", (ns) => ns.map((n) => [n.getAttribute("data-stat"), n.textContent]));
    ok(stats.length === 12, `${width} ${mode}: twelve cells`);
    for (const [id, t] of stats) ok(t === { met: "set off", "in doubt": "in doubt", "not met": "not set off" }[P.cells[id]], `${width} ${mode}: cell ${id} shows ${t}, data ${P.cells[id]}`);
    const vs = Object.fromEntries(await page.$$eval("#say [data-v]", (ns) => ns.map((n) => [n.getAttribute("data-v"), n.textContent])));
    if (vs.met !== undefined) ok(vs.met === String(P.met), `${width} ${mode}: says ${vs.met} set off`);
    if (vs.in_doubt !== undefined) ok(vs.in_doubt === String(P.in_doubt), `${width} ${mode}: says ${vs.in_doubt} in doubt`);
    if (vs.due_before_harm !== undefined) ok(vs.due_before_harm === String(P.due_before_harm), `${width} ${mode}: says ${vs.due_before_harm} due before the harm`);
    if (vs.first_due !== undefined) ok(vs.first_due === day(P.first_due), `${width} ${mode}: says first due ${vs.first_due}`);
    if (mode === "record") {
      ok(vs.settled === String(D.counts.record_conditions_settled), `${width} record: ${vs.settled} conditions closed`);
      ok(vs.first_closing === day(D.counts.record_first_closing_public), `${width} record: first closing ${vs.first_closing}`);
    }
    const ticks = await page.$$eval("#time line.due", (ns) => ns.length);
    ok(ticks === P.met, `${width} ${mode}: ${ticks} report ticks on the time line, ${P.met} set off`);
  }
  // a condition settled by hand is written into the ledger, with its hour
  const before = await page.$eval("#ledger-n", (n) => n.textContent);
  await page.click('[data-cond="W1-COP3-1"]');
  const after = await page.$eval("#ledger-n", (n) => n.textContent);
  ok(+after === +before + 1, `${width}: the ledger counts a settling`);
  const line = await page.$eval("#ledger li", (n) => n.textContent);
  ok(/^\d\d:\d\d:\d\d settled yes/.test(line) && line.includes("No text names anyone to settle it."), `${width}: ledger line ${line.slice(0, 60)}`);
  await page.click('[data-cond="W1-COP3-1"]'); await page.click('[data-cond="W1-COP3-1"]');
  // the Field's two readers
  await page.click("#readers");
  const parted = await page.$$eval(".cell.parted", (ns) => ns.map((n) => n.getAttribute("data-cell")).sort());
  ok(JSON.stringify(parted) === JSON.stringify(D.readers.differed.slice().sort()), `${width}: parted cells ${parted}`);
  // the time line holds one row per settling, each opening on its passage
  const rows = await page.$$eval("#time [data-set]", (ns) => ns.map((n) => n.getAttribute("data-set")));
  ok(rows.length === D.settlings.length, `${width}: ${rows.length} settlings on the time line`);
  for (const s of D.settlings) {
    await page.click(`#time [data-set="${s.id}"]`, { force: true });
    const q = await page.$eval("#det q", (n) => [n.getAttribute("data-q"), n.textContent]);
    ok(q[0] === s.passage && norm(q[1]) === norm(D.passages[s.passage].text), `${width}: settling ${s.id} opens on its passage`);
  }
  // ---- state 2, section V: the sealed file
  const ss = await page.$$eval("[data-s]", (ns) => ns.map((n) => [n.getAttribute("data-s"), n.textContent]));
  const sIn = (readFileSync(path.join(here, "index.html"), "utf8").match(/data-s="/g) || []).length;
  ok(ss.length === sIn && ss.length >= 25, `${width}: every figure of section V rendered (${ss.length} of ${sIn})`);
  for (const [k, t] of ss) ok(t === shown(at(SD, k)), `${width}: data-s ${k} shows ${t}, data ${at(SD, k)}`);
  const sq = await page.$$eval("q[data-sq]", (ns) => ns.map((n) => [n.getAttribute("data-sq"), n.textContent]));
  for (const [id, t] of sq) ok(SD.passages[id] && (excerpt(SD.passages[id].text, t) || norm(SD.passages[id].text) === norm(t)), `${width}: section V quotation ${id}: ${t.slice(0, 50)}`);
  for (const id of ["a-78-1", "r-4-2", "r-4-7a", "r-4-7c", "a-78-2", "sb-f", "sb-g1", "lab-a1", "a-87", "wb-11-2d", "go-near", "go-corresp", "go-fraction", "wh-post", "field:nureg-2.8"])
    ok(sq.some(([q]) => q === id), `${width}: section V quotes ${id}`);
  const frows = await page.$$eval("#file [data-file]", (ns) => ns.map((n) => n.getAttribute("data-file")));
  ok(frows.length === SD.files.length + 1, `${width}: ${frows.length} rows in the file`);
  // each opening on record is drawn on its row at its date, by its door
  for (const f of SD.files) {
    const marks = await page.$$eval(`#file [data-file="${f.id}"] [data-open]`, (ns) => ns.map((n) => n.getAttribute("data-open")).sort());
    ok(JSON.stringify(marks) === JSON.stringify(f.openings.map((o) => o.date + "|" + o.door).sort()), `${width}: openings of ${f.id} drawn`);
  }
  for (const key of ["now"].concat(SD.keys.map((k) => k.id))) {
    await page.click(`#keys button[data-key="${key}"]`);
    await page.waitForTimeout(40);
    for (const f of SD.files) {
      const t = await page.$eval(`#file [data-chip="${f.id}"]`, (n) => n.textContent);
      ok(t === chipOf(key, f), `${width} ${key}: ${f.id} says "${t}", data "${chipOf(key, f)}"`);
    }
    const lst = await page.$$eval("#flist .lchip", (ns) => ns.map((n) => n.textContent));
    ok(JSON.stringify(lst) === JSON.stringify(SD.files.map((f) => chipOf(key, f))), `${width} ${key}: the list beside the figure says the same`);
    if (key !== "now") {
      const k = SD.keys.find((x) => x.id === key);
      const v = Object.fromEntries(await page.$$eval("#keysay [data-v]", (ns) => ns.map((n) => [n.getAttribute("data-v"), n.textContent])));
      for (const st of ["opened", "could", "shut"]) ok(v[st] === String(SD.files.filter((f) => k.effects[f.id].state === st).length), `${width} ${key}: says ${v[st]} ${st}`);
      // the key's own passages, and each file's under it, open with their text
      for (const f of SD.files.filter((f) => k.effects[f.id].passages.length)) {
        await page.click(`#file [data-file="${f.id}"]`, { force: true });
        const qs2 = await page.$$eval("#fdet q[data-sq]", (ns) => ns.map((n) => [n.getAttribute("data-sq"), n.textContent]));
        for (const pid of k.effects[f.id].passages) ok(qs2.some(([q, t]) => q === pid && norm(t) === norm(SD.passages[pid].text)), `${width} ${key}: ${f.id} quotes ${pid}`);
      }
    }
  }
  // the contrast row opens on the regulator's guidance as the Field quotes it
  await page.click('#file [data-file="N1"]', { force: true });
  const nq = await page.$eval("#fdet q[data-sq]", (n) => [n.getAttribute("data-sq"), n.textContent]);
  ok(nq[0] === "field:nureg-2.8" && norm(nq[1]) === norm(SD.passages["field:nureg-2.8"].text), `${width}: the regulator's row quotes NUREG-1022`);
  await page.click('#keys button[data-key="now"]');

  // ---- state 3: the check
  const st = await page.$eval("#state", (n) => n.textContent);
  ok(st.includes("STATE 3 OF 4") && st.includes("CHECK"), `${width}: the state label says ${st}`);
  const lede = await page.$eval(".lede", (n) => n.textContent);
  ok(lede.includes("by its own account") && lede.includes("alleges a fourth"), `${width}: the opening says three by the maker's account, four alleged`);
  const cs = await page.$$eval("[data-c]", (ns) => ns.map((n) => [n.getAttribute("data-c"), n.textContent]));
  ok(cs.length === 6, `${width}: ${cs.length} figures of the check in prose`);
  for (const [k, t] of cs) ok(t === shown(at(C, k)), `${width}: data-c ${k} shows ${t}, data ${at(C, k)}`);
  const items = await page.$$eval("#checklist > li", (ns) => ns.map((n) => [n.getAttribute("data-check"), n.getAttribute("data-verdict"), n.querySelector(".tag").textContent]));
  ok(items.length === C.items.length, `${width}: ${items.length} verdicts shown of ${C.items.length}`);
  for (const [id, v, tag] of items) ok(C.items.find((x) => x.id === id).verdict === v && tag === v, `${width}: verdict ${id} ${v}`);
  const weak = await page.$$eval("#checklist .tag.weakest", (ns) => ns.length);
  ok(weak === 1, `${width}: one claim marked the weakest`);
  const q3 = await page.$$eval("#checklist q[data-q3]", (ns) => ns.map((n) => [n.getAttribute("data-q3"), n.textContent]));
  for (const [id, t] of q3) ok(C.passages[id] && norm(C.passages[id].text) === norm(t), `${width}: check passage ${id}`);
  const sq3 = await page.$$eval("#checklist q[data-sq]", (ns) => ns.map((n) => [n.getAttribute("data-sq"), n.textContent]));
  const segs = C.items.flatMap((x) => x.finding.filter((g) => typeof g !== "string")).length;
  ok(q3.length + sq3.length === segs && segs >= 12, `${width}: ${q3.length + sq3.length} passages in the check, of ${segs}`);
  for (const [id, t] of sq3) ok(SD.passages[id] && norm(SD.passages[id].text) === norm(t), `${width}: check quotes section V passage ${id}`);
  const s3 = await page.$$eval("#srcs3 > li", (ns) => ns.length);
  ok(s3 === Object.keys(C.sources).length, `${width}: ${s3} sources the check read again listed`);
  // the two settlings the check recoded show the recoding in section II's panel
  for (const sid of ["s-initially", "s-lserious"]) {
    await page.click(`#time [data-set="${sid}"]`, { force: true });
    const meta = await page.$eval("#det .meta", (n) => n.textContent);
    ok(meta.includes("ASKED BY " + RECODED[sid].toUpperCase()) && RECODED[sid].startsWith("nobody"), `${width}: ${sid} shows ${meta.slice(0, 80)}`);
  }
  // the tenth file: empty until the visitor settles; then each key says what it does to it
  await page.click('#keys button[data-key="now"]');
  let yn = await page.$eval("#yours", (n) => [n.getAttribute("data-n"), n.textContent]);
  const led = +(await page.$eval("#ledger-n", (n) => n.textContent));
  ok(led > 0 || (yn[0] === "0" && yn[1].includes("is empty")), `${width}: the tenth file is empty before any settling (${yn[1].slice(0, 50)})`);
  await page.click('[data-cond="W2-CA4-1"]');
  await page.waitForTimeout(60);
  const led2 = +(await page.$eval("#ledger-n", (n) => n.textContent));
  yn = await page.$eval("#yours", (n) => [n.getAttribute("data-n"), n.textContent]);
  ok(yn[0] === String(led2) && led2 > 0 && yn[1].includes("held on this page by you alone"), `${width}: the tenth file counts ${yn[0]} settlings`);
  for (const k of SD.keys) {
    await page.click(`#keys button[data-key="${k.id}"]`);
    const y = await page.$eval("#yours", (n) => [n.getAttribute("data-key"), n.textContent]);
    ok(y[0] === k.id && y[1].includes(k.name + ":"), `${width}: the tenth file under ${k.id}: ${y[1].slice(40, 110)}`);
  }
  await page.click('#keys button[data-key="now"]');

  // no horizontal page scroll; wide figures scroll inside their frame
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}: page width ${sw}`);
  await page.close();
}
await browser.close();
console.log(`${checks - fails} of ${checks} checks passed`);
process.exit(fails ? 1 : 0);
