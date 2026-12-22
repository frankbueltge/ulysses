// Whose Call — the Atelier, cycle 022, state 4, presented. No library. Every number comes from data/work.js (built by build.py).
(function () {
  "use strict";
  const W = window.WC;
  const NS = "http://www.w3.org/2000/svg";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayWords = (c) => {
    if (c.precision !== "day") return `the year ${c.said}`;
    const [y, m, d] = c.said.split("-").map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
  };
  const decimal = (c) => {
    if (c.precision !== "day") return Number(c.said) + 0.5;
    const [y, m, d] = c.said.split("-").map(Number);
    return y + (m - 1) / 12 + (d - 1) / 365;
  };
  const DOC = W.docs;
  const srcOf = (q) => {
    const d = DOC[q.doc];
    let s = d.short || d.cite, depth = 0;
    if (!d.short) for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === "(") depth++; else if (ch === ")") depth--; else if (ch === "," && depth === 0) { s = s.slice(0, i); break; } }
    if (q.page) s += `, p. ${q.page} of the PDF`;
    if (d.kind === "extraction") s += " (read through an extraction service)";
    return s;
  };

  // ---- the facts written into the essay, read back by check_page.mjs
  for (const span of document.querySelectorAll("[data-f]")) {
    const v = W.facts[span.dataset.f];
    span.textContent = typeof v === "number" ? String(v) : v;
  }
  const COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
  for (const span of document.querySelectorAll("[data-w]")) {
    const v = COUNT[W.facts[span.dataset.w]], first = span === span.parentElement.firstChild;
    span.textContent = first ? v[0].toUpperCase() + v.slice(1) : v;
  }
  for (const dt of document.querySelectorAll("[data-day]")) dt.textContent = dayWords(dt.dataset.day === W.ruling.id ? W.ruling : W.calls.find((c) => c.id === dt.dataset.day));
  document.getElementById("fieldlink110").href = W.field110.tree;
  document.getElementById("fieldlink").href = W.field.tree;
  document.getElementById("fieldlink108").href = W.field108.tree;
  document.getElementById("fieldlink109").href = W.field109.tree;
  const NARROW = window.matchMedia("(max-width:640px)").matches;
  const onDay = (c) => (c.precision === "day" ? "on " : "in ") + dayWords(c);

  // ---- the word, the conditions, the reader: every rule is printed on its button
  const CONDS = W.conditions.map((c) => c.id);
  const on = new Set();
  let word = "any", reader = "kept";
  const condBox = document.getElementById("conds"), wordBox = document.getElementById("word"), readBox = document.getElementById("reader");
  const ruleButton = (box, attr, o, press) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset[attr] = o.id;
    b.innerHTML = `${esc(o.label)}<small>${esc(o.says)}</small>`;
    b.addEventListener("click", () => { press(); update(); });
    box.appendChild(b);
  };
  for (const o of W.words) ruleButton(wordBox, "w", o, () => { word = o.id; });
  for (const c of W.conditions) ruleButton(condBox, "c", c, () => { on.has(c.id) ? on.delete(c.id) : on.add(c.id); });
  for (const b of readBox.querySelectorAll("button")) b.addEventListener("click", () => { reader = b.dataset.r; update(); });
  document.getElementById("baserule").textContent = W.base;
  const WORDLAB = Object.fromEntries(W.words.map((o) => [o.id, o.label]));
  const key = () => word + "|" + CONDS.filter((c) => on.has(c)).join("+");
  const HOWWORDS = { any: "past saving, tipped or gone", past: "past saving", tipped: "past a tipping point", gone: "gone" };
  const NUMS = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth"];

  // ---- the record's bars, drawn once above the calls and once under its own rule (section IV)
  function record(svg, geo) {
    const { x, y, top, base, L, R, step } = geo;
    el("rect", { class: "dark", x: x(X0), y: top, width: x(1986) - x(X0), height: base - top }, svg);
    for (const p of [0, 25, 50, 75, 100]) {
      el("line", { class: "grid", x1: L, x2: R, y1: y(p), y2: y(p) }, svg);
      el("text", { class: "svgtext", x: L - 6, y: y(p) + 4, "text-anchor": "end" }, svg).textContent = p + "%";
    }
    const bars = {};
    for (const yr of W.years) {
      bars[yr.year] = el("rect", { class: "bar" + (yr.partial ? " part" : ""), x: x(yr.year) + 1, y: y(yr.share), width: Math.max(2, x(yr.year + 1) - x(yr.year) - 2), height: base - y(yr.share) }, svg);
      bars[yr.year].appendChild(el("title", {})).textContent = `${yr.year}: ${yr.share}% of reef pixels at bleaching level; ${yr.ever}% ever since 1986${yr.partial ? " (the year to November only)" : ""}`;
    }
    const pts = W.years.filter((v) => v.ever != null).map((v) => `${x(v.year + 1).toFixed(1)},${y(v.ever).toFixed(1)}`);
    el("polyline", { class: "ever", points: pts.join(" ") }, svg);
    el("line", { class: "ax", x1: L, x2: R, y1: base, y2: base }, svg);
    for (let t = 1980; t <= 2025; t += step) {
      el("line", { class: "ax", x1: x(t), x2: x(t), y1: base, y2: base + 5 }, svg);
      el("text", { class: "svgtext", x: x(t), y: base + 18, "text-anchor": "middle" }, svg).textContent = t;
    }
    return bars;
  }

  // ---- the time line
  const svg = document.getElementById("line");
  const X0 = 1980, X1 = 2027.5, L = 60, R = 985;
  const x = (t) => L + ((t - X0) / (X1 - X0)) * (R - L);
  const BT = 215, BB = 355; // bars: top and bottom
  record(svg, { x, y: (pct) => BB - (pct / 100) * (BB - BT), top: BT, base: BB, L, R, step: 5 });
  el("text", { class: "svgtext big", x: L, y: 32 }, svg).textContent = "said";
  el("text", { class: "svgtext big", x: L, y: BT - 8 }, svg).textContent = "said of";
  // the one loss of the defined size on record (the Field, study 108, C14 to C16), before the satellite record: an event, not a share
  const gal = W.field108.stated.filter((r) => r.loss >= 90);
  const galMin = Math.min(...gal.map((r) => r.loss));
  const gg = el("g", { class: "gal" }, svg);
  for (const [i, line] of ["no record yet;", "Galápagos,", "1982–83:", `${galMin} % or more`, "of its corals", "died"].entries())
    el("text", { x: x(1980) + 5, y: BT + 40 + i * 14 }, gg).textContent = line;
  gg.appendChild(el("title", {})).textContent = gal.map((r) => `${r.id}: ${r.what}, ${r.loss} % (${r.kind}), ${r.cite}`).join("\n");

  const OF = { OBIT: 2016.5, GTP25: 2016.5, GC18: 1985, EA20: 2016, RLE26: 1983 }; // the time a call dates its change to, where it gives one
  const lanes = { OR01: 28, BR12: 28, RLE26: 28, GH05: 51, OBIT: 51, GTP25: 51, VE09: 74, EA20: 74, GC18: 97, SR15: 120, GBE4: 143, PK25: 166 };
  const RUL = W.ruling;
  const marks = {}, at = {}, arcOf = {};
  const arcs = el("g", {}, svg); // under the labels, which carry a halo of the page's own colour
  for (const c of [...W.calls, RUL]) {
    const ruled = c === RUL;
    const g = el("g", { class: "call" + (c.context ? " ctx" : "") + (ruled ? " ruling" : ""), tabindex: "0", role: "link", "data-id": c.id }, svg);
    const cx = x(decimal(c)), cy = lanes[c.id];
    at[c.id] = cx;
    if (OF[c.id] != null) {
      const ox = x(OF[c.id]);
      const a = el("g", { class: "call arc" + (ruled ? " ruling" : ""), "data-of": c.id }, arcs);
      el("path", { class: "of", d: `M${cx},${cy + 7} C${cx},${BT - 22} ${ox},${BT - 52} ${ox},${BT - 4}` }, a);
      el("path", { class: "ofm", d: `M${ox - 4},${BT - 10} L${ox + 4},${BT - 10} L${ox},${BT - 2} Z` }, a);
      arcOf[c.id] = a;
    }
    if (ruled) el("rect", { x: cx - 7, y: cy - 7, width: 14, height: 14 }, g);
    else el("circle", { cx, cy, r: 7 }, g);
    const t = el("text", { x: cx - 11, y: cy + 4, "text-anchor": "end" }, g);
    t.textContent = `${c.short || c.word} · ${c.said.slice(0, 4)}`;
    g.appendChild(el("title", {})).textContent = `${c.who_long}, ${dayWords(c)}`;
    const go = () => document.getElementById("card-" + c.id).scrollIntoView({ behavior: "smooth", block: "start" });
    g.addEventListener("click", go);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    marks[c.id] = g;
  }
  // on a narrow screen the line scrolls; keep the call the answer names in view
  const lineBox = svg.parentElement;
  const centre = (id) => { const w = svg.getBoundingClientRect().width; lineBox.scrollLeft = (at[id] / 1000) * w - lineBox.clientWidth * 0.62; };

  // ---- the cards: the ruling first, then the calls and the two statements that never say tipped
  const cards = document.getElementById("cards"), ruleCard = document.getElementById("ruling");
  const condCells = {};
  const quoteHtml = (q) => `<blockquote><span class="q">${esc(q.text)}</span> <span class="src">${esc(q.role ? q.role + " · " : "")}${esc(srcOf(q))}</span></blockquote>`;
  const headHtml = (c) => `<div class="hd"><span class="word">${esc(c.word)}</span><span class="when">${esc(dayWords(c))} · ${esc(c.who_long)}</span></div>`;
  const LABW = { past: "past saving", tipped: "past a tipping point", gone: "gone" };
  {
    const d = document.createElement("article");
    d.className = "card rul"; d.id = "card-" + RUL.id;
    d.innerHTML = headHtml(RUL) + RUL.quotes.map(quoteHtml).join("") + `<p>${esc(RUL.note)}</p><div class="waits"><h4>What waits on it</h4>${RUL.waits.map(quoteHtml).join("")}</div>`;
    ruleCard.appendChild(d);
  }
  for (const c of W.calls) {
    const d = document.createElement("article");
    d.className = "card" + (c.context ? " ctxcard" : "");
    d.id = "card-" + c.id;
    // open: the call in its own words and the four marks; folded: the other passages, the reasons, what waits on it
    const shown = c.context ? c.quotes.length : 1;
    let h = headHtml(c) + c.quotes.slice(0, shown).map(quoteHtml).join("");
    if (c.context) {
      h += `<p class="note">${esc(c.not_a_call)}</p>`;
    } else {
      const lab = (k) => W.conditions.find((v) => v.id === k).label;
      h += `<div class="conds">${CONDS.map((k) => `<div class="cond" data-c="${k}"><b>${esc(lab(k))}</b></div>`).join("")}</div>`;
      h += `<p class="note">It says: <span class="saysw"></span>. It dates the change to: ${esc(c.of_when)}.</p>`;
      h += `<details class="waits"><summary class="note">its other words, the reasons, and what waits on it</summary>`;
      h += c.quotes.slice(shown).map(quoteHtml).join("");
      h += `<dl class="whys">${CONDS.map((k) => `<dt>${esc(lab(k))}</dt><dd>${esc(c.why[k])}</dd>`).join("")}</dl>`;
      h += `<h4>What waits on it</h4>` + (c.waits.length ? c.waits.map(quoteHtml).join("") : `<p>${esc(c.waits_note)}</p>`);
      if (c.answers_note) h += `<h4>What it answered</h4><p>${esc(c.answers_note)}</p>`;
      if (c.answers) {
        h += `<h4>The answer it met</h4>`;
        for (const q of c.answers) h += `<blockquote><span class="q">${esc(q.text)}</span> <span class="src">${esc(q.who)} · ${esc(srcOf(q))}</span></blockquote>`;
      }
      if (c.id === "OBIT") {
        const E = W.obituary_edit;
        h += `<div class="waits"><h4>The page then and now</h4><div class="edit"><div><span class="q">${esc(E.then)}</span><br><span class="src">12 October 2016 · ${esc(srcOf({ doc: E.then_doc }))}</span></div><div><span class="q">${esc(E.now)}</span><br><span class="src">22 December 2026 · ${esc(srcOf({ doc: E.now_doc }))}</span></div></div><p class="note" id="co2say">NOAA's annual mean at Mauna Loa for 2025: ${W.co2.mlo_2025} ppm; the global marine surface mean: ${W.co2.gl_2025} ppm. Neither record has reached 450.</p></div>`;
      }
      h += `</details>`;
    }
    d.innerHTML = h;
    cards.appendChild(d);
    condCells[c.id] = d;
  }

  // ---- the answer
  const answer = document.getElementById("answer");
  const condsay = document.getElementById("condsay");
  const LAST = W.calls.find((c) => c.id === "GTP25");
  let drawAll = () => {};
  function update() {
    for (const b of condBox.querySelectorAll("button")) b.setAttribute("aria-pressed", on.has(b.dataset.c) ? "true" : "false");
    for (const b of wordBox.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.w === word ? "true" : "false");
    for (const b of readBox.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.r === reader ? "true" : "false");
    const k = key(), res = W.combos[reader][k], codes = W.codes[reader];
    const other = W.combos[reader === "kept" ? "second" : "kept"][k];
    const pass = new Set(res.pass);
    for (const c of W.calls) {
      if (c.context) continue;
      marks[c.id].classList.toggle("pass", pass.has(c.id));
      marks[c.id].classList.toggle("fail", !pass.has(c.id));
      if (arcOf[c.id]) { arcOf[c.id].classList.toggle("pass", pass.has(c.id)); arcOf[c.id].classList.toggle("fail", !pass.has(c.id)); }
      const card = condCells[c.id];
      card.classList.toggle("pass", pass.has(c.id));
      card.querySelector(".saysw").textContent = ["past", "tipped", "gone"].filter((w) => codes[c.id][w]).map((w) => LABW[w]).join(", and ");
      for (const cell of card.querySelectorAll(".cond")) {
        const v = codes[c.id][cell.dataset.c];
        cell.classList.toggle("yes", !!v); cell.classList.toggle("no", !v);
        cell.classList.toggle("asked", on.has(cell.dataset.c));
      }
    }
    condsay.textContent = `${res.pass.length} of ${W.facts.n_calls} calls meet this.` + (on.size ? "" : " No condition is asked beyond the word.");
    const c = res.first && W.calls.find((v) => v.id === res.first);
    const firstWords = (id) => { const o = W.calls.find((v) => v.id === id); return `${dayWords(o)} (${o.who_long.split(",")[0]})`; };
    const differs = other.first !== res.first ? ` The other reading gives ${other.first ? firstWords(other.first) : "nobody"}.` : "";
    if (c) {
      answer.dataset.first = c.id;
      const n = res.pass.indexOf("GTP25") + 1;
      const tail = n ? `The report of ${dayWords(LAST)}, announced as the world's <span class="q">first climate tipping point</span>, comes ${n === res.pass.length ? NUMS[n] + " and last" : NUMS[n]}.` : `The report of ${dayWords(LAST)} does not meet this.`;
      answer.innerHTML = `On this setting the world's reefs were first said to be ${HOWWORDS[word]} ${c.precision === "day" ? "on" : "in"} <span class="day">${esc(dayWords(c))}</span>, by ${esc(c.who)}: <span class="q">${esc(c.word)}</span>. It dates the change to ${esc(c.of_when)}.<span class="who">${esc(c.who_long)}. ${tail}${esc(differs)}</span>`;
    } else if (on.has("standing")) {
      answer.dataset.first = "none";
      answer.innerHTML = `<span class="day">Nobody with standing</span> has said that the world's reefs are ${HOWWORDS[word]}. The one body here that has a procedure for it ruled ${onDay(RUL)}, and ruled the other way: <span class="q">${esc(RUL.quotes[0].text)}</span><span class="who">${esc(RUL.who_long)}. ${word === "past" || word === "tipped" ? "It rules on loss; for a reef still alive and past saving it has no category." : "By its categories, one ecoregion of 127 has collapsed."}</span>`;
    } else {
      answer.dataset.first = "none";
      const why = on.has("size") ? `No call says that 90 per cent is lost. Two bodies have counted reefs as reefs. The red list's categories put the loss since 1975 between ${W.facts.area_low} and ${W.facts.area_high} per cent of the assessed reef area (the Field, study 109); the monitoring network, by nearly the definition's rule, counted ${W.facts.lost_2008} per cent in 2008.` : "No call this work found meets all of it.";
      answer.innerHTML = `On this setting <span class="day">nobody has yet said</span> that the world's reefs are ${HOWWORDS[word]}.<span class="who">${why}${esc(differs)}</span>`;
    }
    centre(c ? c.id : on.has("standing") ? RUL.id : "GTP25");
    drawAll();
  }
  update();

  // ---- every setting at once: the four sets of conditions that have an answer; the other twelve have none on any word
  const byId = Object.fromEntries(W.calls.map((c) => [c.id, c]));
  const allT = document.getElementById("all"), live = W.grid.filter((g) => !g.blank);
  const condLab = (k) => W.conditions.find((v) => v.id === k).label;
  const surname = { OR01: "Ormond", GH05: "Goreau and Hilbertz", VE09: "Veron and others", OBIT: "Jacobsen", GC18: "Goreau, Hayes, Williams", EA20: "Eakin", PK25: "Pearce-Kelly and others" };
  allT.innerHTML = `<tr><th>first said to be</th>${live.map((g) => `<th>${g.set.length ? "with " + g.set.map(condLab).map(esc).join(" and ") : "no condition"}</th>`).join("")}</tr>` + W.words.map((w) =>
    `<tr><td>${esc(HOWWORDS[w.id])}</td>${live.map((g) => `<td><button type="button" data-w="${w.id}" data-set="${g.set.join("+")}"></button></td>`).join("")}</tr>`).join("");
  const allSay = document.getElementById("allsay"), NINE = W.calls.filter((c) => !c.context);
  const sayAll = () => {
    const at = Object.entries(W.combos[reader]), shown = live.map((g) => g.set.join("+"));
    const here = at.filter(([k]) => shown.includes(k.split("|")[1])), rest = at.filter(([k]) => !shown.includes(k.split("|")[1]));
    const firsts = [...new Set(here.map(([, v]) => v.first).filter(Boolean))], none = here.filter(([, v]) => !v.first).length;
    const years = firsts.map((id) => byId[id].said.slice(0, 4)).sort(), never = NINE.filter((c) => !firsts.includes(c.id)).map((c) => ({ BR12: "Bradbury's of 2012", GTP25: "the report of October 2025" })[c.id] || `${surname[c.id]}, ${c.said.slice(0, 4)}`);
    allSay.textContent = `These ${here.length} settings give ${COUNT[firsts.length]} different first calls, from ${years[0]} to ${years[years.length - 1]}, and ${COUNT[none]} give${none === 1 ? "s" : ""} nobody. First on none of them: ${never.join("; ")}. The other ${rest.length} settings ask for standing or for a loss of the defined size, and ${rest.every(([, v]) => !v.first) ? "every one of them gives nobody" : "some of them have an answer"}. Press an entry to set it above.`;
  };
  const allButtons = [...allT.querySelectorAll("button")];
  for (const b of allButtons) b.addEventListener("click", () => { word = b.dataset.w; on.clear(); for (const k of b.dataset.set.split("+")) if (k) on.add(k); update(); });
  drawAll = () => {
    sayAll();
    for (const b of allButtons) {
      const id = W.combos[reader][b.dataset.w + "|" + b.dataset.set].first;
      b.dataset.first = id || "none";
      b.innerHTML = id ? `<b>${byId[id].said.slice(0, 4)}</b> <span class="who2">${esc(surname[id])}</span>` : `<span class="who2">nobody</span>`;
      b.setAttribute("aria-pressed", b.dataset.w === word && b.dataset.set === CONDS.filter((k) => on.has(k)).join("+") ? "true" : "false");
    }
  };
  drawAll();

  // ---- how the first call moved while this work searched for it
  document.getElementById("trail").innerHTML = `<tr><th>searched on</th><th>first call: past saving, tipped or gone</th><th>first call: gone</th></tr>` + W.searches.map((s) => {
    const cell = (id) => `${esc(dayWords(byId[id]))}, ${esc(byId[id].who_long.split(",")[0])}`;
    return `<tr data-state="${s.state}"><td class="n">${esc(dayWords({ said: s.on, precision: "day" }))}</td><td>${cell(s.any)}</td><td>${cell(s.gone)}</td></tr>`;
  }).join("");

  // ---- a date on it (state 4): the network's counts, the date each put on what would follow, the red list's term, and the visitor's
  const FC = W.forecasts, RT = W.red_term;
  const dsvg = document.getElementById("dated");
  const DW = NARROW ? 360 : 1000, DL = NARROW ? 34 : 60, DR = NARROW ? 350 : 985, DT = 18, DB = NARROW ? 270 : 292;
  dsvg.setAttribute("viewBox", `0 0 ${DW} ${DB + 34}`);
  const D0 = 1990, D1 = 2082, dx = (t) => DL + ((t - D0) / (D1 - D0)) * (DR - DL), dy = (v) => DB - (v / 100) * (DB - DT);
  for (const v of [0, 25, 50, 75, 100]) {
    el("line", { class: "grid", x1: DL, x2: DR, y1: dy(v), y2: dy(v) }, dsvg);
    el("text", { class: "svgtext", x: DL - 5, y: dy(v) + 4, "text-anchor": "end" }, dsvg).textContent = v + "%";
  }
  el("line", { class: "thr90", x1: DL, x2: DR, y1: dy(90), y2: dy(90) }, dsvg);
  el("text", { class: "svgtext", x: DL + 6, y: dy(90) - 5 }, dsvg).textContent = "90 %, the defined loss";
  el("line", { class: "ax", x1: DL, x2: DR, y1: DB, y2: DB }, dsvg);
  for (let t = 1990; t <= 2080; t += NARROW ? 30 : 10) {
    el("line", { class: "ax", x1: dx(t), x2: dx(t), y1: DB, y2: DB + 5 }, dsvg);
    el("text", { class: "svgtext", x: dx(t), y: DB + 18, "text-anchor": "middle" }, dsvg).textContent = t;
  }
  const fcG = {};
  for (const f of FC) {
    const g = el("g", { class: "fc", "data-id": f.id }, dsvg), n = f.near_to, w = f.far_to, x0 = dx(f.year), y0 = dy(f.lost);
    el("path", { class: "wedge far", d: `M${x0},${y0} L${dx(w.from)},${dy(w.share)} L${dx(w.to)},${dy(w.share)} Z` }, g);
    el("path", { class: "wedge", d: `M${x0},${y0} L${dx(n.from)},${dy(n.share)} L${dx(n.to)},${dy(n.share)} Z` }, g);
    el("line", { class: "termbar far", x1: dx(w.from), x2: dx(w.to), y1: dy(w.share), y2: dy(w.share) }, g);
    el("line", { class: "termbar near", x1: dx(n.from), x2: dx(n.to), y1: dy(n.share), y2: dy(n.share) }, g);
    el("text", { class: "svgtext big", x: dx(n.to) + 8, y: dy(n.share) + 4 }, g).textContent = `${n.share} % by ${n.from}–${n.to}`;
    el("text", { class: "svgtext", x: dx(w.to) + 8, y: dy(w.share) + 4 }, g).textContent = `${w.share} % by ${w.from}–${w.to}`;
    fcG[f.id] = g;
  }
  el("polyline", { class: "cntline", points: W.counts.map((c) => `${dx(c.year)},${dy(c.lost - c.temporary)}`).join(" ") }, dsvg);
  for (const c of W.counts) {
    const g = el("g", { "data-count": c.year }, dsvg);
    if (c.temporary) {
      el("line", { class: "cntline", x1: dx(c.year), x2: dx(c.year), y1: dy(c.lost), y2: dy(c.lost - c.temporary), "stroke-dasharray": "2 2" }, g);
      el("circle", { class: "cnt open", cx: dx(c.year), cy: dy(c.lost), r: 4.5 }, g);
    }
    el("circle", { class: "cnt", cx: dx(c.year), cy: dy(c.lost - c.temporary), r: 4.5 }, g);
    el("title", {}, g).textContent = `${c.year}: ${c.lost} % counted as lost` + (c.temporary ? `, ${c.temporary} of them called temporary; ${c.lost - c.temporary} by the report of 2004` : "");
  }
  {
    const g = el("g", { class: "red2" }, dsvg), a = W.field109.area, xr = dx(2025);
    el("line", { x1: xr, x2: xr, y1: dy(a.low), y2: dy(a.high) }, g);
    for (const v of [a.low, a.high]) el("line", { x1: xr - 5, x2: xr + 5, y1: dy(v), y2: dy(v) }, g);
    el("rect", { x: dx(RT.term) - 6, y: dy(RT.share) - 5, width: 12, height: 10 }, g);
    el("text", { class: "svgtext", x: xr + 9, y: dy((a.low + a.high) / 2) + 4 }, g).textContent = NARROW ? `${a.low}–${a.high} %` : `red list: ${a.low} to ${a.high} %, 1975–2025`;
    el("text", { class: "svgtext", x: dx(RT.term) - 11, y: dy(RT.share) + 4, "text-anchor": "end" }, g).textContent = NARROW ? "a risk by 2075" : `red list: ${RT.share} % of its ecosystems at extremely high risk by ${RT.term}`;
    fcG[RT.id] = g;
  }
  const youG = el("g", { class: "yours" }, dsvg), last = W.counts[W.counts.length - 1];
  const youL = el("line", { x1: dx(last.year), y1: dy(last.lost) }, youG), youM = el("path", {}, youG), youT = el("text", { class: "svgtext" }, youG);
  const dateBox = document.getElementById("dates"), youBox = document.getElementById("youbox"), dateSay = document.getElementById("date-say");
  const yourX = document.getElementById("yourx"), yourV = document.getElementById("yourxv"), sayIt = document.getElementById("sayit");
  const WHO = [...FC.map((f) => [f.id, f.id]), [RT.id, "the red list, 2026"], ["you", "you"]];
  let who = "2000", said = null;
  for (const [id, lab] of WHO) {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.d = id; b.textContent = lab;
    b.addEventListener("click", () => { who = id; dated(); });
    dateBox.appendChild(b);
  }
  const listed = (cs) => cs.map((c, i) => `${c.lost}${i ? "" : " per cent"} in ${c.year}`).join(" and ");
  const LATE = `The words of its rule are not in the network's global reports of 2021 and 2025, which measure coral cover.`;
  function dated() {
    for (const b of dateBox.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.d === who ? "true" : "false");
    for (const k in fcG) fcG[k].classList.toggle("on", k === who);
    if (fcG[who]) dsvg.insertBefore(fcG[who], dsvg.querySelector(".cntline"));
    const you = who === "you", yr = Number(yourX.value);
    youBox.hidden = !you; youG.style.display = you || said ? "" : "none";
    yourV.textContent = String(yr);
    const X = dx(yr), Y = dy(90);
    youL.setAttribute("x2", X); youL.setAttribute("y2", Y);
    youM.setAttribute("d", `M${X},${Y - 7} L${X + 7},${Y} L${X},${Y + 7} L${X - 7},${Y} Z`);
    const left = X > DR - 90;
    youT.setAttribute("x", X + (left ? -11 : 11)); youT.setAttribute("y", Y + 18); youT.setAttribute("text-anchor", left ? "end" : "start"); youT.textContent = `yours, ${yr}`;
    dateSay.dataset.who = who; dateSay.dataset.said = said ? "1" : "0";
    sayIt.textContent = said ? "take it back" : "say it"; sayIt.dataset.said = said ? "1" : "0";
    const cell = document.querySelector("#brings [data-you=date]");
    if (cell) {
      const set = you || said, mark = cell.previousElementSibling;
      cell.textContent = set ? (said ? `${yr}, and said` : `${yr}, not yet said`) : "none until you set one";
      cell.parentElement.dataset.v = set ? "yes" : "no";
      [mark.className, mark.textContent] = SIGN[set ? "yes" : "no"];
    }
    if (you) {
      dateSay.innerHTML = said
        ? `On ${esc(said)} you said that nine tenths of the world's reefs will be lost by <b>${yr}</b>. It is the tenth call on this page, and it stands on the time line above. It has a line and a date, no count and no place to say it from. It settles nothing today. In ${yr} it could be settled, if somebody is counting reefs by that rule. You can take it back, and the page keeps no mark that you said it.`
        : `You would be saying that nine tenths of the world's reefs will be lost by <b>${yr}</b>. The line is the definition's, the date is yours, and nobody has given you the say. The last count by nearly that rule stood at ${last.lost} per cent, in ${last.year}.`;
      return;
    }
    if (who === RT.id) {
      dateSay.innerHTML = `${esc(RT.says)} By its categories <b>${W.facts.area_low} to ${W.facts.area_high} per cent</b> of the assessed reef area was lost from 1975 to 2025. When the date comes, the same body can count by the same rule.`;
      return;
    }
    const f = FC.find((v) => v.id === who), n = f.near_to;
    let h = `${esc(f.says)} That makes <b>${n.share} per cent between ${n.from} and ${n.to}</b>`;
    h += f.temporary ? `, or ${n.share - f.temporary} without the ${f.temporary} it called temporary. ` : ". ";
    if (f.counted_in_term.length) h += `Counted inside those years: <b>${listed(f.counted_in_term)}</b>.` + (f.temporary ? ` And the report of 2004 took the ${f.temporary} back: for 2000 it now gave ${f.lost - f.temporary}.` : "");
    else if (n.to < W.facts.record_last_year) h += `Those years are over, and <b>no count by this rule</b> fell into them. ${LATE}`;
    else h += `Those years run out in ${n.to}, and there has been <b>no count by this rule</b> since. ${LATE}`;
    dateSay.innerHTML = h;
  }
  // the visitor's call also stands on the time line of section I, until it is taken back; nothing is stored or sent
  let yourMark = null;
  function markYou(on_) {
    if (yourMark) { yourMark.remove(); yourMark = null; }
    if (!on_) return;
    const now = new Date(), cx = Math.min(x(X1) - 4, x(now.getFullYear() + now.getMonth() / 12 + now.getDate() / 365)), cy = 189;
    yourMark = el("g", { class: "call yours", "data-you": "1" }, svg);
    el("path", { class: "mk", d: `M${cx},${cy - 8} L${cx + 8},${cy} L${cx},${cy + 8} L${cx - 8},${cy} Z` }, yourMark);
    const t = el("text", { x: cx - 12, y: cy + 4, "text-anchor": "end" }, yourMark);
    t.textContent = `yours, lost by ${yourX.value} · ${now.getFullYear()}`;
  }
  yourX.addEventListener("input", () => { said = null; markYou(false); dated(); });
  sayIt.addEventListener("click", () => {
    if (said) { said = null; markYou(false); }
    else { const n = new Date(); said = `${n.getDate()} ${MONTHS[n.getMonth()]} ${n.getFullYear()}`; markYou(true); }
    dated();
  });
  document.getElementById("datequotes").innerHTML = [...FC, RT].map((f) => `<h4>${esc(f.id === RT.id ? "the red list, 2026" : f.said)}</h4>${f.quotes.map(quoteHtml).join("")}`).join("");
  // what each brought to its verdict
  const BR = W.brings, SIGN = { yes: ["y", "\u2713"], no: ["x", "\u2715"], part: ["p", "~"] };
  const COLS = [...BR.who, ["you", "you", ""]];
  document.getElementById("brings").innerHTML = `<tr class="head"><th></th>${COLS.map(([, a, b]) => `<th>${esc(a)}${b ? ", " + esc(b) : ""}</th>`).join("")}</tr>` + BR.rows.map((r) =>
    `<tr data-row="${r.id}"><td class="n">${esc(r.label)}</td>${COLS.map(([k, a]) => { const [v, t] = r[k], [cl, sg] = SIGN[v]; return `<td data-who="${k}" data-v="${v}"><span class="colh">${esc(a)} </span><span class="${cl}">${sg}</span> <span${k === "you" && r.id === "date" ? ' data-you="date"' : ""}>${esc(t)}</span></td>`; }).join("")}</tr>`).join("");
  dated();

  // ---- the record's own day, on its own copy of the bars
  let mode = "year";
  const rsvg = document.getElementById("rec");
  const RW = NARROW ? 360 : 1000, RL = NARROW ? 38 : 60, RR = NARROW ? 354 : 985;
  rsvg.setAttribute("viewBox", `0 0 ${RW} 180`);
  const ry = (pct) => 150 - (pct / 100) * 135;
  const bars = record(rsvg, { x: (t) => RL + ((t - X0) / (X1 - X0)) * (RR - RL), y: ry, top: 15, base: 150, L: RL, R: RR, step: NARROW ? 10 : 5 });
  const thr = el("line", { class: "thr", x1: RL, x2: RR, y1: ry(50), y2: ry(50) }, rsvg);
  const rx = document.getElementById("recx"), rxv = document.getElementById("recxv"), rsay = document.getElementById("rec-say");
  for (const b of document.querySelectorAll("#recmode button")) b.addEventListener("click", () => { mode = b.dataset.m; rec(); });
  rx.addEventListener("input", rec);
  function rec() {
    for (const b of document.querySelectorAll("#recmode button")) b.setAttribute("aria-pressed", b.dataset.m === mode ? "true" : "false");
    const v = Number(rx.value);
    rxv.textContent = v + " %";
    thr.setAttribute("y1", ry(v)); thr.setAttribute("y2", ry(v));
    const yr = W.record_days[mode][String(v)];
    for (const k in bars) bars[k].classList.toggle("hl", Number(k) === yr);
    rsay.dataset.year = yr == null ? "none" : String(yr);
    if (yr == null) {
      rsay.innerHTML = `On this rule the record gives <b>no year</b>: up to ${W.facts.record_last_year}, the share ${mode === "year" ? "in one year" : "ever since 1986"} never reached ${v} per cent of reef pixels.`;
    } else {
      const row = W.years.find((r) => r.year === yr);
      const s = mode === "year" ? row.share : row.ever;
      rsay.innerHTML = `On this rule the record dates the reefs' tipping to <b>${yr}</b>, when ${s} per cent of reef pixels stood at bleaching level ${mode === "year" ? "in that one year" : "at least once since 1986"}. It dates heat stress on the water, the sign; the loss is not in it.`;
    }
  }
  rec();

  // ---- counted from when (state 2): the Field's study 108
  const qd = W.quotes_more.find((q) => q.doc === "AM22SM"), qr = W.quotes_more.filter((q) => q.doc === "RLE22");
  document.getElementById("q-def").textContent = qd.text;
  document.getElementById("q-def-src").textContent = "(Armstrong McKay et al. 2022, supplementary materials, p. 14)";
  document.getElementById("q-rle1").textContent = qr[0].text.replace(/ based on.*$/, "");
  document.getElementById("q-rle2").textContent = qr[1].text.replace(/, based on.*$/, "");
  document.getElementById("q-rle-src").textContent = `(${srcOf(qr[0])}, criteria summary sheet 2.2, criteria C and D)`;
  const F8 = W.field108, SECT = F8.sectors;
  const fsvg = document.getElementById("from");
  // wide: name, bar and figure on one row; narrow: name and figure above the bar, so that the 90 per cent line stays in view
  const FL = NARROW ? 8 : 210, FR = NARROW ? 340 : 800, FT = 26, RH = NARROW ? 38 : 22, LX = NARROW ? 354 : 814, BY = NARROW ? 21 : 5, BH = 12;
  fsvg.setAttribute("viewBox", `0 0 ${NARROW ? 360 : 1000} ${FT + SECT.length * RH + 32}`);
  const fx = (v) => FL + (Math.max(0, Math.min(100, v)) / 100) * (FR - FL);
  for (const v of [0, 25, 50, 75, 100]) {
    el("line", { class: "grid", x1: fx(v), x2: fx(v), y1: FT - 6, y2: FT + SECT.length * RH }, fsvg);
    el("text", { class: "svgtext", x: fx(v), y: FT - 10, "text-anchor": "middle" }, fsvg).textContent = v + "%";
  }
  el("line", { class: "thr50", x1: fx(50), x2: fx(50), y1: FT - 6, y2: FT + SECT.length * RH }, fsvg);
  el("line", { class: "thr90", x1: fx(90), x2: fx(90), y1: FT - 6, y2: FT + SECT.length * RH + 6 }, fsvg);
  el("text", { class: "svgtext", x: fx(90), y: FT + SECT.length * RH + 20, "text-anchor": NARROW ? "end" : "middle" }, fsvg).textContent = "90 %, the defined loss";
  const rows = {};
  SECT.forEach((sc, i) => {
    const yy = FT + i * RH;
    el("text", { class: "svgtext big", x: NARROW ? FL : FL - 8, y: yy + 15, "text-anchor": NARROW ? "start" : "end" }, fsvg).textContent = sc.name;
    const g = el("g", { "data-code": sc.code }, fsvg);
    rows[sc.code] = {
      g,
      bar: el("rect", { class: "sec", x: FL, y: yy + BY, width: 0, height: BH }, g),
      rng: el("line", { class: "rng", x1: FL, x2: FL, y1: yy + BY + BH / 2, y2: yy + BY + BH / 2 }, g),
      gap: el("rect", { class: "gap", x: FL, y: yy + BY, width: FR - FL, height: BH }, g),
      lab: el("text", { class: "svgtext", x: LX, y: yy + 15, "text-anchor": NARROW ? "end" : "start" }, g),
      tip: g.appendChild(el("title", {})),
    };
  });
  let fto = "low";
  const fxIn = document.getElementById("fromx"), fxv = document.getElementById("fromxv"), fsay = document.getElementById("from-say");
  fxIn.max = String(Math.max(...Object.keys(F8.fromday.low).map(Number)));
  for (const b of document.querySelectorAll("#fromto button")) b.addEventListener("click", () => { fto = b.dataset.t; fromDraw(null); });
  fxIn.addEventListener("input", () => fromDraw(null));
  for (const b of document.querySelectorAll("#zeros button")) b.addEventListener("click", () => { fxIn.value = fxIn.min; fromDraw(Number(b.dataset.z)); });
  function fromDraw(zero) {
    for (const b of document.querySelectorAll("#fromto button")) b.setAttribute("aria-pressed", b.dataset.t === fto ? "true" : "false");
    for (const b of document.querySelectorAll("#zeros button")) b.setAttribute("aria-pressed", Number(b.dataset.z) === zero ? "true" : "false");
    const y0 = Number(fxIn.value);
    fxv.textContent = String(y0);
    const row = F8.fromday[fto][String(y0)];
    let n = 0, half = 0, best = null, hi90 = [];
    for (const sc of SECT) {
      const r = rows[sc.code], v = row[sc.code];
      r.g.dataset.loss = v ? String(v.loss) : "none";
      if (!v) {
        r.bar.setAttribute("width", 0); r.rng.setAttribute("x1", FL); r.rng.setAttribute("x2", FL);
        r.gap.style.display = ""; r.lab.setAttribute("x", LX); r.lab.textContent = NARROW ? "not surveyed" : `not surveyed in ${y0}`;
        r.tip.textContent = `${sc.name}: no report for ${y0}`;
        continue;
      }
      n++;
      if (v.loss >= 50) half++;
      if (v.hi >= 90) hi90.push(sc.name);
      if (!best || v.loss > best.v.loss) best = { sc, v };
      r.gap.style.display = "none";
      r.bar.setAttribute("width", Math.max(0, fx(v.loss) - FL));
      r.bar.setAttribute("class", "sec" + (v.loss < 0 ? " gain" : v.loss >= 50 ? " half" : ""));
      r.rng.setAttribute("x1", fx(v.lo)); r.rng.setAttribute("x2", fx(v.hi));
      r.lab.setAttribute("x", LX);
      r.lab.textContent = `${v.loss < 0 ? "gained " + -v.loss : v.loss} % by ${NARROW ? "" : "report year "}${v.to}`;
      r.tip.textContent = `${sc.name} (${sc.position}): ${v.loss} % of its ${y0} cover lost by ${v.to}; the intervals allow ${v.lo} to ${v.hi} %`;
    }
    fsay.dataset.y0 = String(y0); fsay.dataset.n = String(n); fsay.dataset.half = String(half);
    fsay.dataset.best = best ? best.sc.code : "none"; fsay.dataset.bestLoss = best ? String(best.v.loss) : "none";
    fsay.dataset.zero = zero == null ? "none" : String(zero);
    let h = "";
    if (zero != null) h += `The red list counts from <b>${zero}</b>. This record begins in ${fxIn.min}, so it cannot count from there; ${zero === 1750 ? "none of the time since 1750 before it is in it" : `the ${fxIn.min - zero} years before it are not in it`}. Shown: the nearest year it allows. `;
    h += `Counted from <b>${y0}</b> to ${fto === "low" ? "the lowest since" : "each sector's latest report"}: ${n} of ${SECT.length} sectors have a report for ${y0}. `;
    if (best) h += `The largest loss is <b>${best.v.loss} per cent</b>, ${best.sc.name}, by report year ${best.v.to}. ${half} of ${n} lost half or more; none lost 90 per cent${hi90.length ? `, though at the widest its intervals allow, ${hi90.join(" and ")} could` : ""}.`;
    // the end is chosen too: the same start, counted to the other end
    const far = Object.entries(F8.fromday[fto === "low" ? "last" : "low"][String(y0)]).filter(([, v]) => v).sort((a, b) => b[1].loss - a[1].loss)[0];
    if (far) {
      fsay.dataset.other = String(far[1].loss);
      const nm = SECT.find((sc) => sc.code === far[0]).name;
      h += ` Counted from the same year to ${fto === "low" ? "the latest report" : "the lowest since"}, the largest is ${far[1].loss < 0 ? "a gain" : `<b>${far[1].loss} per cent</b>, ${nm}`}.`;
    }
    fsay.innerHTML = h;
  }
  fromDraw(null);
  const tb = document.getElementById("stated");
  let th = `<tr><th>loss</th><th>counted from</th><th>to</th><th>what</th><th>source</th></tr>`;
  for (const r of F8.stated) {
    const sp = (a) => (a.span[0] === a.span[1] ? String(a.span[0]) : `${a.span[0]}–${a.span[1]}`) + (a.approx ? " (approx.)" : "");
    th += `<tr class="${r.loss >= 90 ? "big" : ""}" data-id="${esc(r.id)}"><td class="n">${r.loss < 0 ? "gained " + -r.loss : r.loss} %</td><td class="n">${esc(sp(r.from))}</td><td class="n">${esc(sp(r.to))}</td><td>${esc(r.what)}; ${esc(r.kind)}, ${esc(r.loss_how)}</td><td class="src">${esc(r.cite)}</td></tr>`;
  }
  tb.innerHTML = th;

  // ---- the check (state 3): what was checked, what held, what was corrected; and the two readings of the calls
  const VERD = { held: "held", corrected: "corrected", withdrawn: "withdrawn" };
  const checkRows = (rows) => `<tr><th></th><th>the work said</th><th>its sources say</th></tr>` + rows.map((r) => {
    const src = r.src.map((k) => esc(srcOf({ doc: k }))).concat(r.field ? ["the Field, " + (r.field === true ? "study 109" : r.field)] : []).join("; ");
    return `<tr class="${r.v}"><td class="n">${VERD[r.v]}</td><td>${esc(r.claim)}</td><td>${esc(r.found)}${src ? ` <span class="src">${src}</span>` : ""}</td></tr>`;
  }).join("");
  document.getElementById("checked").innerHTML = checkRows(W.check);
  document.getElementById("after").innerHTML = checkRows(W.after_check);
  const RLAB = { base: "counts as a call", past: "past saving", tipped: "past a tipping point", gone: "gone", ...Object.fromEntries(W.conditions.map((c) => [c.id, c.label])) };
  const whoOf = (id) => (id === RUL.id ? RUL : byId[id]);
  document.getElementById("differ").innerHTML = W.coding.reconciled.map((d) => `<li>${esc(whoOf(d.id).who_long)}, ${esc(whoOf(d.id).said.slice(0, 4))}, <i>${esc(RLAB[d.rule])}</i>: this work keeps ${d.kept ? "yes" : "no"}. ${esc(d.why)}</li>`).join("");
  document.getElementById("codinghow").textContent = W.coding.how;

  // ---- sources
  const ul = document.getElementById("sources");
  for (const k in DOC) {
    const d = DOC[k];
    const li = document.createElement("li");
    li.innerHTML = `${esc(d.cite)}. <a href="${esc(d.url)}">${esc(d.url.replace(/^https?:\/\//, "").slice(0, 70))}</a> <span class="src">${d.sha256 ? "sha256 " + d.sha256.slice(0, 12) + "…" : esc(d.how || "")}</span>`;
    ul.appendChild(li);
  }
  const li = document.createElement("li");
  li.innerHTML = `The Field, study 107, <cite>The Sign and the Loss</cite>, results107.json and pixels107.js at commit ${W.field.commit.slice(0, 7)} (NOAA Coral Reef Watch 5 km composites on ${W.field.pixels} reef pixels). <a href="${esc(W.field.tree)}">field-research</a>`;
  ul.appendChild(li);
  const li8 = document.createElement("li");
  li8.innerHTML = `The Field, study 108, codes108.json and results108.json at commit ${F8.commit.slice(0, 7)}: ${esc(F8.taken)}. <a href="${esc(F8.tree)}">field-research</a>`;
  ul.appendChild(li8);
  const li9 = document.createElement("li");
  li9.innerHTML = `The Field, study 109, results109.json at commit ${W.field109.commit.slice(0, 7)}: ${esc(W.field109.taken)}. <a href="${esc(W.field109.tree)}">field-research</a>`;
  ul.appendChild(li9);
  const li10 = document.createElement("li");
  li10.innerHTML = `The Field, reading 110, codes110.json at commit ${W.field110.commit.slice(0, 7)}: ${esc(W.field110.taken)}. <a href="${esc(W.field110.tree)}">field-research</a>`;
  ul.appendChild(li10);
})();
