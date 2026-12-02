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
// state 4: present.js carries exactly present.json, and every passage of section VI was found word for word
const PR = JSON.parse(readFileSync(path.join(here, "data/present.json"), "utf8"));
const pjs = readFileSync(path.join(here, "data/present.js"), "utf8");
ok(JSON.stringify(JSON.parse(pjs.slice(pjs.indexOf("{"), pjs.lastIndexOf("}") + 1))) === JSON.stringify(PR), "present.js equals present.json");
ok(PR.counts.passages_found === PR.counts.passages && Object.values(PR.passages).every((p) => p.found.startsWith("word for word")), "section VI: every passage found");
// state 5: after.js carries exactly after.json; every passage found; the prose's claims hold in the data
const AF = JSON.parse(readFileSync(path.join(here, "data/after.json"), "utf8"));
const ajs = readFileSync(path.join(here, "data/after.js"), "utf8");
ok(JSON.stringify(JSON.parse(ajs.slice(ajs.indexOf("{"), ajs.lastIndexOf("}") + 1))) === JSON.stringify(AF), "after.js equals after.json");
ok(Object.values(AF.passages).every((p) => p.found.startsWith("word for word")), "state 5: every passage found");
ok(AF.counts.answered_posted_after_answer === 0 && AF.counts.answered_rows === 3, "state 5: no answered row posted after its answer");
ok(AF.counts.reports_read === AF.scan.length && AF.counts.reports_missing === 0, "state 5: every report of the span read");
ok(AF.counts.postings_total === Object.values(AF.rows).reduce((n, r) => n + r.postings.length, 0), "state 5: the postings counted");
for (const r of PR.log.concat([PR.edge])) ok(r.pages.every((d8) => AF.rows[String(r.n)].postings.some((p) => p.d8 === d8)), `state 5: every report state 4 read for EN ${r.n} is among the postings`);
ok(JSON.stringify(AF.rows["58330"].new_pages) === JSON.stringify(AF.studio.days), "state 5: the two later days are the Studio's");
const moved = Object.entries(AF.rows).filter(([, r]) => r.postings.some((p) => p.removed)).map(([k]) => k);
ok(JSON.stringify(moved) === JSON.stringify(["58330"]) && AF.counts.abb_changed_in_place === AF.rows["58330"].postings.filter((p) => p.removed).length, "state 5: only the closed row changed words already posted, on " + AF.counts.abb_changed_in_place + " days");
const lagsSorted = PR.log.map((r) => r.lag).sort((a, b) => a - b);
ok(PR.lag === (lagsSorted[1] + lagsSorted[2]) / 2, "the lag laid over the case is the median of the four");
for (const c of PR.case) { const due = Date.parse(c.due), pos = Date.parse(c.posted); ok((pos - due) / 864e5 === PR.lag, `${c.cell}: posted ${PR.lag} days after due`); }
for (const x of PR.p21) ok((Date.parse(x.due) - Date.parse(x.date)) / 864e5 === 60 && (Date.parse(x.posted) - Date.parse(x.due)) / 864e5 === PR.lag, `${x.word}: 60 days, then the lag`);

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
  ok(st.includes("STATE 5") && st.includes("PRESENTED") && st.includes("ANSWERED 2 DECEMBER"), `${width}: the state label says ${st}`);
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

  // ---- state 4, section VI: a doubt with a day
  const ps = await page.$$eval("[data-p]", (ns) => ns.map((n) => [n.getAttribute("data-p"), n.textContent]));
  const pIn = (readFileSync(path.join(here, "index.html"), "utf8").match(/data-p="/g) || []).length;
  ok(ps.length === pIn && ps.length >= 25, `${width}: every figure of section VI rendered (${ps.length} of ${pIn})`);
  for (const [k, t] of ps) ok(t === shown(at(PR, k)), `${width}: data-p ${k} shows ${t}, data ${at(PR, k)}`);
  const pq = await page.$$eval("q[data-pq]", (ns) => ns.map((n) => [n.getAttribute("data-pq"), n.textContent]));
  for (const [id, t] of pq) ok(PR.passages[id] && (excerpt(PR.passages[id].text, t) || norm(PR.passages[id].text) === norm(t)), `${width}: section VI quotation ${id}: ${t.slice(0, 50)}`);
  for (const id of ["rule-60", "rule-interim", "rule-state", "rule-discovery", "n58330-status", "n58330-end", "n58118-open"])
    ok(pq.some(([q]) => q === id), `${width}: section VI quotes ${id}`);
  const lrows = await page.$$eval("#pub [data-log]", (ns) => ns.map((n) => n.getAttribute("data-log")));
  ok(JSON.stringify(lrows) === JSON.stringify(PR.log.map((r) => String(r.n)).concat([String(PR.edge.n)])), `${width}: the log's rows ${lrows}`);
  for (const r of PR.log) {
    const marks = await page.$$eval(`#pub [data-log="${r.n}"] [data-mark]`, (ns) => ns.map((n) => n.getAttribute("data-mark")).sort());
    const want = ["posted|" + r.posted, (r.end === "answered" ? "answered|" : "closed|") + r.end_posted].concat(r.named ? ["named|" + r.named] : []).sort();
    ok(JSON.stringify(marks) === JSON.stringify(want), `${width}: marks of EN ${r.n} ${marks}`);
    const end = await page.$eval(`#pub [data-lend="${r.n}"]`, (n) => n.textContent);
    ok(end === (r.end === "answered" ? "answered · " + r.open_in_public + " d" : "closed, no result"), `${width}: EN ${r.n} ends "${end}"`);
    await page.click(`#pub [data-log="${r.n}"]`, { force: true });
    const dq = await page.$$eval("#pdet q[data-pq]", (ns) => ns.map((n) => [n.getAttribute("data-pq"), n.textContent]));
    for (const pid of new Set(Object.values(r.passages))) ok(dq.some(([q, t]) => q === pid && norm(t) === norm(PR.passages[pid].text)), `${width}: EN ${r.n} opens on ${pid}`);
  }
  await page.click(`#pub [data-log="${PR.edge.n}"]`, { force: true });
  ok((await page.$eval("#pdet q[data-pq]", (n) => n.getAttribute("data-pq"))) === PR.edge.passages.open, `${width}: the edge opens on its passage`);
  for (const mode of ["doubt", "record", "e2a"]) {
    await page.click(`button[data-mode="${mode}"]`);
    await page.waitForTimeout(60);
    const met = D.cells.filter((c) => D.presets[mode].cells[c.id] === "met").map((c) => c.id);
    const owed = PR.case.filter((c) => met.includes(c.cell)).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
    for (const door of ["ai", "log", "p21"]) {
      await page.click(`#doors button[data-door="${door}"]`);
      await page.waitForTimeout(40);
      const crows = await page.$$eval("#pub [data-case]", (ns) => ns.map((n) => n.getAttribute("data-case")));
      const v = Object.fromEntries(await page.$$eval("#doorsay [data-v]", (ns) => ns.map((n) => [n.getAttribute("data-v"), n.textContent])));
      if (door === "p21") {
        ok(JSON.stringify(crows) === JSON.stringify(["W1", "W2", "W3"]), `${width} ${mode} p21: the three words`);
        ok(v.first_public === day(PR.counts.p21_first_public) && v.after_harm === String(PR.counts.p21_first_public_days_after_harm)
          && v.before_harm === String(PR.counts.p21_public_before_harm) && v.longest === String(PR.counts.p21_longest_clock), `${width} ${mode} p21: says ${JSON.stringify(v)}`);
        for (const x of PR.p21) ok((await page.$eval(`#pub [data-cend="${x.word}"]`, (n) => n.textContent)) === "posted " + day(x.posted), `${width} ${mode} p21: ${x.word}`);
        await page.click('#pub [data-case="W1"]', { force: true });
        ok(norm(await page.$eval("#pdet q[data-wq6]", (n) => n.textContent)) === norm(D.words.W1.quote), `${width} ${mode} p21: the first word quoted as the Field quotes it`);
        continue;
      }
      ok(JSON.stringify(crows) === JSON.stringify(owed.map((c) => c.cell)), `${width} ${mode} ${door}: rows ${crows}, owed ${owed.map((c) => c.cell)}`);
      ok(v.n === String(owed.length), `${width} ${mode} ${door}: says ${v.n} owed`);
      if (!owed.length) { ok((await page.$$eval("#pub [data-none]", (ns) => ns.length)) === 1, `${width} ${mode} ${door}: says nothing is owed`); continue; }
      if (door === "ai") {
        ok(v.public === "0" && v.first_due === day(owed[0].due), `${width} ${mode} ai: ${JSON.stringify(v)}`);
        for (const c of owed) ok((await page.$eval(`#pub [data-cend="${c.cell}"]`, (n) => n.textContent)) === "shut · no end named", `${width} ${mode} ai: ${c.cell} shut`);
        await page.click(`#pub [data-case="${owed[0].cell}"]`, { force: true });
        const lq = await page.$$eval("#pdet q[data-sq]", (ns) => ns.map((n) => [n.getAttribute("data-sq"), n.textContent]));
        for (const pid of PR.doors.ai.locks[owed[0].duty]) ok(lq.some(([q, t]) => q === pid && norm(t) === norm(SD.passages[pid].text)), `${width} ${mode} ai: the lock ${pid} quoted`);
      } else {
        ok(v.first_public === day(owed[0].posted) && v.before_harm === String(owed.filter((c) => c.posted < PR.harm).length), `${width} ${mode} log: ${JSON.stringify(v)}`);
        for (const c of owed) ok((await page.$eval(`#pub [data-cend="${c.cell}"]`, (n) => n.textContent)) === "posted " + day(c.posted), `${width} ${mode} log: ${c.cell}`);
        if (mode === "e2a") ok(v.first_public === day(PR.counts.e2a_first_public) && v.before_harm === String(PR.counts.e2a_public_before_harm), `${width}: medicines' rule under the log's door says what the prose says`);
      }
    }
  }
  // ---- state 5: the log after the close
  const as = await page.$$eval("[data-a]", (ns) => ns.map((n) => [n.getAttribute("data-a"), n.textContent]));
  const aIn = (readFileSync(path.join(here, "index.html"), "utf8").match(/data-a="/g) || []).length;
  ok(as.length === aIn && as.length >= 13, `${width}: every figure of the state of 2 December rendered (${as.length} of ${aIn})`);
  for (const [k, t] of as) ok(t === shown(at(AF, k)), `${width}: data-a ${k} shows ${t}, data ${at(AF, k)}`);
  const aq = await page.$$eval("#after q[data-aq]", (ns) => ns.map((n) => [n.getAttribute("data-aq"), n.textContent]));
  ok(aq.length >= 8, `${width}: ${aq.length} quotations in the state of 2 December`);
  for (const [id, t] of aq) ok(AF.passages[id] && norm(AF.passages[id].text) === norm(t), `${width}: state 5 quotation ${id}`);
  await page.click('#doors button[data-door="ai"]');
  for (const [k, r] of Object.entries(AF.rows)) {
    const ticks = await page.$$eval(`#pub [data-log="${k}"] [data-post]`, (ns) => ns.map((n) => n.getAttribute("data-post")));
    ok(JSON.stringify(ticks) === JSON.stringify(r.postings.map((p) => p.day)), `${width}: EN ${k} carries ${ticks.length} report ticks`);
    const am = await page.$$eval(`#pub [data-log="${k}"] [data-amend]`, (ns) => ns.map((n) => n.getAttribute("data-amend")));
    const end = (PR.log.find((x) => String(x.n) === k) || {}).end_posted;
    const want = end ? r.postings.filter((p) => p.day > end).map((p) => p.day) : [];
    ok(JSON.stringify(am) === JSON.stringify(want), `${width}: EN ${k} amended after its end on ${am}`);
  }
  ok(width < 620 || (await page.$eval('#pub [data-amtx="58330"]', (n) => n.textContent)) === "amended twice after, no result added", `${width}: the closed row says it was amended twice`);
  for (const [k, r] of Object.entries(AF.rows)) {
    await page.click(`#pub [data-log="${k}"]`, { force: true });
    const btn = await page.$$eval(`#pdet [data-reader="${k}"] .days button`, (ns) => ns.map((n) => [n.getAttribute("data-day"), n.className]));
    ok(JSON.stringify(btn.map((b) => b[0])) === JSON.stringify(r.postings.map((p) => p.day)), `${width}: EN ${k} readable on ${btn.length} days`);
    for (let i = 0; i < r.postings.length; i++) {
      const p = r.postings[i];
      ok((btn[i][1] === "moved") === (p.removed > 0), `${width}: EN ${k} ${p.day} marked ${btn[i][1] || "unmoved"}`);
      await page.click(`#pdet [data-reader="${k}"] .days button[data-day="${p.day}"]`);
      const got = await page.$eval(`#pdet [data-reader="${k}"]`, (n) => ({
        said: n.querySelector(".daysay").textContent,
        del: [...n.querySelectorAll(".entry del")].map((x) => x.textContent),
        ins: [...n.querySelectorAll(".entry ins")].map((x) => x.textContent),
        add: [...n.querySelectorAll(".entry .w-added")].map((x) => x.textContent).join(" "),
        body: (() => { const c = n.querySelector(".entry").cloneNode(true); c.querySelectorAll("del, .ehead").forEach((x) => x.remove()); return c.textContent; })(),
      }));
      ok(JSON.stringify(got.del) === JSON.stringify(p.segs.filter((g) => g[0] === "removed").map((g) => g[1])), `${width}: EN ${k} ${p.day} strikes ${got.del}`);
      ok(JSON.stringify(got.ins) === JSON.stringify(p.segs.filter((g) => g[0] === "changed").map((g) => g[1])), `${width}: EN ${k} ${p.day} puts in ${got.ins}`);
      ok(norm(got.add) === norm(p.segs.filter((g) => g[0] === "added").map((g) => g[1]).join(" ")) && norm(got.add).split(" ").filter(Boolean).length === p.added, `${width}: EN ${k} ${p.day} adds ${p.added} words`);
      ok(norm(got.body) === norm(p.segs.filter((g) => g[0] !== "removed").map((g) => g[1]).join(" ")), `${width}: EN ${k} ${p.day} reads as posted`);
      ok(got.said.startsWith("Posted " + day(p.day)) && (i === 0 || p.same_as_prev || got.said.includes(p.added + " words added")) && (!p.removed || got.said.includes(p.removed + " words already posted taken out")), `${width}: EN ${k} ${p.day} says ${got.said.slice(0, 90)}`);
    }
  }
  await page.click('#pub [data-log="58330"]', { force: true });
  const dq5 = await page.$$eval("#pdet q[data-aq]", (ns) => ns.map((n) => [n.getAttribute("data-aq"), n.textContent]));
  for (const pid of ["a-when", "a-endUsers", "a-amended", "a-palo", "a-unknown"]) ok(dq5.some(([q, t]) => q === pid && norm(t) === norm(AF.passages[pid].text)), `${width}: the closed row quotes ${pid} after its close`);
  const s5 = await page.$$eval("#srcs5 > li", (ns) => ns.length);
  ok(s5 === Object.keys(AF.sources).length + 2, `${width}: ${s5} sources of the state of 2 December listed`);

  // a duty set off by hand in section I appears in section VI
  await page.click('button[data-mode="doubt"]');
  await page.click('#doors button[data-door="log"]');
  const w1 = D.cells.find((c) => c.id === "W1-COP3").conditions;
  for (const id of w1) await page.click(`[data-cond="${id}"]`);
  await page.waitForTimeout(60);
  const handRows = await page.$$eval("#pub [data-case]", (ns) => ns.map((n) => n.getAttribute("data-case")));
  ok(JSON.stringify(handRows) === JSON.stringify(["W1-COP3"]), `${width}: settled by hand, section VI owes ${handRows}`);
  await page.click('button[data-mode="doubt"]');
  await page.click('#doors button[data-door="ai"]');

  // no horizontal page scroll; wide figures scroll inside their frame
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  ok(sw <= width, `${width}: page width ${sw}`);
  await page.close();
}
await browser.close();
console.log(`${checks - fails} of ${checks} checks passed`);
process.exit(fails ? 1 : 0);
