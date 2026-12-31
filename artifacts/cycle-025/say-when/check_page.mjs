// Say When: read the page a visitor sees, at 1100 and 390 px, move its controls, and compare it with data/work.json and
// with a second reckoning made here from the rasters and points the page itself draws (hectares, heights, the two books).
// Usage: node check_page.mjs [--shot process/N.png]
// PLAYWRIGHT=<folder that holds the module> and CHANNEL=<an installed browser> say where to find both.
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
let chromium;
for (const [from, name] of [[process.env.PLAYWRIGHT, "playwright-core"], ["/opt/node-tools/node_modules/", "playwright"], [import.meta.url, "playwright"]]) if (from && !chromium) try { ({ chromium } = createRequire(from)(name)); } catch {}
const here = path.dirname(fileURLToPath(import.meta.url)), D = JSON.parse(readFileSync(path.join(here, "data/work.json"), "utf8")), Q = JSON.parse(readFileSync(path.join(here, "data/quotes.json"), "utf8"));
const shot = process.argv.includes("--shot") ? process.argv[process.argv.indexOf("--shot") + 1] : null;
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log("FAIL", m); } }, eq = (a, b, m) => ok(a === b, `${m}: ${JSON.stringify(a)} is not ${JSON.stringify(b)}`), near = (a, b, t, m) => ok(Math.abs(a - b) <= t, `${m}: ${a} against ${b}`);
const get = p => p.split(".").reduce((o, k) => o[k], D), num = v => v.toLocaleString("en-GB", Number.isInteger(v) ? {} : { minimumFractionDigits: 1, maximumFractionDigits: 1 }), flat = s => s.replace(/\s+/g, " ").trim();
const browser = await chromium.launch({ channel: process.env.CHANNEL, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });

for (const width of [1100, 390]) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce", colorScheme: "light", hasTouch: width < 500 }), errs = []; page.on("pageerror", e => errs.push(e.message)); page.on("requestfailed", r => errs.push(r.url()));
  const asked = []; page.on("request", r => asked.push(r.url()));
  await page.goto(pathToFileURL(path.join(here, "index.html")).href); await page.waitForSelector("#stage[data-drawn]", { timeout: 60000 }); await page.waitForSelector("#ribs[data-drawn]", { timeout: 60000 }); await page.waitForTimeout(400);
  const T = s => page.$eval(s, e => e.innerText).then(flat), at = `${width} px, `;
  eq(await page.$eval("#stage", e => e.dataset.drawn), "1", at + "the points are drawn"); ok(asked.every(u => u.startsWith("file:") || u.startsWith("data:") || u.startsWith("blob:")), at + "nothing is asked from another host");
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), at + "no sideways scrolling");
  // every number and every quotation in the text
  for (const [k, t] of await page.$$eval("[data-n]", e => e.map(x => [x.dataset.n, x.textContent]))) eq(t, num(get(k)), at + k);
  for (const [k, t] of await page.$$eval("[data-p]", e => e.map(x => [x.dataset.p, x.textContent]))) eq(t, Math.round(get(k) * 100) + " %", at + k);
  for (const [k, t, l] of await page.$$eval("[data-q]", e => e.map(x => [x.dataset.q, x.textContent, x.lang || "en"]))) { eq(t, Q[k].text, at + k); eq(l, Q[k].lang, at + k + " language"); ok(Q[k].found, k + " was found in its source"); if (Q[k].lang !== "en") ok(await page.$(`[data-e="${k}"]`), at + k + " has its translation"); }
  for (const [k, t] of await page.$$eval("[data-e]", e => e.map(x => [x.dataset.e, x.textContent]))) eq(t, Q[k].en, at + k + " translation");
  const who = await T("#who"), all = Object.entries(Q).filter(([, q]) => q.text); for (const k of ["inpe_primary", "terraclass", "mapbiomas_loss", "mma", "fao", "eu", "jrc", "poorter", "boulton_out"]) ok(who.includes(Q[k].text), at + "table quotes " + k);
  ok(all.every(([, q]) => q.found && q.url.startsWith("https://")), "every passage found, with an address");
  const body = await T("body"); for (const [k, q] of all) ok(body.includes(flat(q.text)), at + k + " is on the page"); ok(!/undefined|NaN|\/Users\//.test(body), at + "no holes in the text");
  eq((await page.$$("#who li")).length, 12, at + "ten rules, the visitor, the head");
  // a second reckoning from what is served
  const S = await page.evaluate(() => { const c = ras.count, st = step, H = st * st / 1e4, m = y => ras[y], sum = f => { let k = 0; for (let i = 0; i < c.a.length; i++) if (f(i)) k++; return k * H; }; const o = { flown: sum(i => c.a[i]), old: sum(i => c.a[i] === 2), late: sum(i => c.a[i] === 3), gone: sum(i => c.a[i] === 2 && m(2018).a[i] === 2 && m(2024).a[i] === 3), tall: sum(i => c.a[i] === 2 && ras.laser.a[i] > 26) }; for (const y of years) o[y] = sum(i => c.a[i] === 2 && m(y).a[i] === 2); return o; });
  near(S.flown, D.strip.ha, 22, at + "hectares measured"); near(S.old, D.count.by_2007 + D.count.later["2008"], 12, at + "hectares in the first book"); near(S.late, D.count.after_flight, 1.2, at + "hectares added since"); near(S.gone, D.gone_2024.ha, 3, at + "hectares lost again"); ok(S.gone > 4 * S.late, at + "lost again is more than four times what was added");
  for (const y of Object.keys(D.map)) near(S[y], D.map[y].forest_again, 10, at + "second book " + y); near(D.gone_2024.ha, D.regrown_2018.ha * S.gone / S[2018], 3, "share lost again");
  const rows = await page.$$eval(".row", e => e.map(x => [x.querySelector(".lab").textContent, x.querySelector(".num").textContent])); eq(rows.length, 11, at + "rows"); eq(rows[1][1], num(D.count.by_2007) + " ha", at + "first book"); for (const [y, t] of rows.slice(2)) eq(t, D.map[y].forest_again.toFixed(1) + " ha", at + y);
  // the points: a wood on its own, its middle height from the echoes that are highest in their square of 4 m
  const P = await page.evaluate(async () => { delete window.PTS; const s = document.createElement("script"); s.src = "data/points.js"; await new Promise(r => { s.onload = r; document.head.append(s); }); const n = window.PTS.n, r = await unpack(), a = new Uint16Array(r.buffer, 0, n), w = new Uint16Array(r.buffer, 2 * n, n), h = new Uint8Array(r.buffer, 6 * n, n), b = new Uint8Array(r.buffer, 7 * n, n), q = [new Map(), new Map()]; let gone = 0, wood = 0; for (let i = 0; i < n; i++) { if (b[i] & 4) { wood++; if (b[i] & 8) gone++; } const m = b[i] & 4 ? q[0] : (b[i] & 16) && !(b[i] & 1) && a[i] < 12800 ? q[1] : null; if (!m) continue; const k = (a[i] / 128 | 0) * 1000 + (w[i] / 256 | 0); m.set(k, Math.max(m.get(k) || 0, h[i] / 5)); } const med = m => { const v = [...m.values()].sort((x, y) => x - y); return v[v.length >> 1]; }; return { n, wood, gone, young: med(q[0]), old: med(q[1]) }; });
  eq(P.n, D.scene.points, at + "points"); near(P.young, D.stand.median, 2.5, at + "middle height of the young wood"); near(P.old, D.beside.median, 3.5, at + "middle height of the old wood"); eq(P.gone, P.wood, at + "the young wood is wholly pasture on the map of 2024");
  // the visitor's line
  const lift = v => page.$eval("#lift", (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, v), pct = x => Math.round(x * 100) + " %";
  eq(await page.$eval("#answer", e => e.hidden), true, at + "no answer before the visitor's"); ok((await T("#you")).includes("You have not said yet"), at + "table waits");
  for (const v of [5, 12, 13, 22, 40]) { await lift(v); const t = await T("#live"); ok(t.startsWith(pct(D.stand.curve[v * 2])) && t.includes(pct(D.beside.curve[v * 2])), at + "line at " + v + ": " + t); }
  await lift(12); await page.click("#when"); ok((await T("#said")).includes("was back."), at + "back at 12 m"); ok((await T("#you")).includes("forest again"), at + "table: forest again"); ok(D.stand.curve[24] >= .5 && D.stand.curve[25] < .5, "half the wood stands above 12 metres and not above 12.5");
  await lift(13); ok((await T("#said")).includes("was not back yet"), at + "not back at 13 m"); ok((await T("#you")).includes("not yet"), at + "table: not yet"); await page.click("#not"); ok((await T("#said")).includes("height does not decide it"), at + "the other answer"); await lift(0);
  // the views, and the ground of 2024
  const look = async () => { await page.waitForTimeout(700); return page.locator("#stage").screenshot(); }; await page.click('[data-v="over"]'); const a = await look(); ok(a.length > 60000, at + "the scene is a picture"); eq(await page.$eval("#rule", e => e.hidden), true, at + "no scale from above");
  await page.click('[data-v="cut"]'); const c = await look(); ok(!a.equals(c), at + "the slice is another picture"); eq((await page.$$("#rule i")).length, 5, at + "scale of the slice"); await page.click("#day"); eq(await page.$eval("#day", e => e.getAttribute("aria-pressed")), "true", at + "the day is pressed"); const d = await look(); ok(!c.equals(d) && d.length < c.length, at + "the slice of 2024 is emptier"); ok((await T("#where")).includes("taken away"), at + "the scene says what it leaves out"); await page.click("#day");
  // along the strip
  for (const [v, t] of [[3700, "lost by 2008, for good. Second book: pasture or fields from 2008 to 2010, forest again from 2012 to 2018, pasture or fields from 2020 to 2024"], [2000, "never counted as lost. Second book: forest from 2008 to 2024"]]) { await page.$eval("#place", (e, v) => { e.value = v; e.dispatchEvent(new Event("input")); }, v); ok((await T("#story")).includes(t), at + "kilometre " + v / 1000 + ": " + await T("#story")); }
  // pictures, names, sizes
  for (const [w, alt] of await page.$$eval("main img", e => e.map(x => [x.naturalWidth, x.alt]))) { eq(w, 750, at + "picture"); ok(alt.length > 30, at + "picture has words"); }
  ok(await page.$$eval("button", e => e.filter(x => x.offsetParent).every(x => x.getBoundingClientRect().height >= 44)), at + "buttons a finger can hit"); ok(await page.$$eval("input", e => e.every(x => x.labels.length)), at + "controls have names"); ok(await page.$$eval("main a", e => e.every(x => x.href.startsWith("https://"))), at + "links leave by https");
  eq(errs.length, 0, at + "errors " + errs.join(" | "));
  if (shot && width === 1100) { // one picture of the whole page, put together from screens: longer pages are cut off by the browser
    await page.reload(); await page.waitForSelector("#stage[data-drawn]"); await page.waitForSelector("#ribs[data-drawn]"); await page.waitForTimeout(800); const h = await page.evaluate(() => document.documentElement.scrollHeight), parts = []; for (let y = 0; y < h; y += 900) { await page.evaluate(v => scrollTo(0, v), y); await page.waitForTimeout(200); parts.push([await page.evaluate(() => scrollY), (await page.screenshot({ type: "png" })).toString("base64")]); }
    const p2 = await browser.newPage(); const url = await p2.evaluate(async ([h, parts]) => { const c = document.createElement("canvas"); c.width = 1100; c.height = h; const g = c.getContext("2d"); for (const [y, b] of parts) { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); g.drawImage(i, 0, y); } return c.toDataURL("image/png"); }, [h, parts]); writeFileSync(path.join(here, shot), Buffer.from(url.split(",")[1], "base64")); console.log("picture", shot, 1100, "x", h); }
  await page.close(); console.log(width, "px:", n, "checks so far,", bad, "failed");
}
await browser.close(); process.exit(bad ? 1 : 0);
