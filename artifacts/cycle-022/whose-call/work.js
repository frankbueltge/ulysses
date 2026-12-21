// Whose Call — the Atelier, cycle 022, state 2. No library. Every number comes from data/work.js (built by build.py).
(function () {
  "use strict";
  const W = window.WC;
  const NS = "http://www.w3.org/2000/svg";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const dayWords = (c) => {
    if (c.precision !== "day") return c.said;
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
    let s = d.cite, depth = 0;
    for (let i = 0; i < s.length; i++) { const ch = s[i]; if (ch === "(") depth++; else if (ch === ")") depth--; else if (ch === "," && depth === 0) { s = s.slice(0, i); break; } }
    if (q.page) s += `, p. ${q.page} of the PDF`;
    if (d.kind === "extraction") s += " (read through an extraction service)";
    return s;
  };

  // ---- the facts written into the essay, read back by check_page.mjs
  for (const span of document.querySelectorAll("[data-f]")) {
    const v = W.facts[span.dataset.f];
    span.textContent = typeof v === "number" ? String(v) : v;
  }
  document.getElementById("fieldlink").href = W.field.tree;
  document.getElementById("fieldlink108").href = W.field108.tree;

  // ---- the conditions
  const CONDS = W.conditions.map((c) => c.id);
  const on = new Set();
  const condBox = document.getElementById("conds");
  for (const c of W.conditions) {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.c = c.id; b.setAttribute("aria-pressed", "false"); b.textContent = c.label;
    b.title = c.says;
    b.addEventListener("click", () => { on.has(c.id) ? on.delete(c.id) : on.add(c.id); update(); });
    condBox.appendChild(b);
  }
  // ---- the word (state 2)
  let word = "past";
  const wordBox = document.getElementById("word");
  for (const o of W.word.options) {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.w = o.id; b.setAttribute("aria-pressed", o.id === word ? "true" : "false"); b.textContent = o.label;
    b.title = o.says;
    b.addEventListener("click", () => { word = o.id; update(); });
    wordBox.appendChild(b);
  }
  const WORDLAB = Object.fromEntries(W.word.options.map((o) => [o.id, o.label]));
  const key = () => word + "|" + CONDS.filter((c) => on.has(c)).join("+");

  // ---- the time line
  const svg = document.getElementById("line");
  const X0 = 1980, X1 = 2027.5, L = 60, R = 985;
  const x = (t) => L + ((t - X0) / (X1 - X0)) * (R - L);
  const BT = 150, BB = 300; // bars: top and bottom
  const y = (pct) => BB - (pct / 100) * (BB - BT);
  el("rect", { class: "dark", x: x(X0), y: BT, width: x(1986) - x(X0), height: BB - BT }, svg);
  for (const p of [0, 25, 50, 75, 100]) {
    el("line", { class: "grid", x1: L, x2: R, y1: y(p), y2: y(p) }, svg);
    el("text", { class: "svgtext", x: L - 6, y: y(p) + 4, "text-anchor": "end" }, svg).textContent = p + "%";
  }
  const bars = {};
  for (const yr of W.years) {
    bars[yr.year] = el("rect", { class: "bar", x: x(yr.year) + 1, y: y(yr.share), width: Math.max(2, x(yr.year + 1) - x(yr.year) - 2), height: BB - y(yr.share) }, svg);
    bars[yr.year].appendChild(el("title", {})).textContent = `${yr.year}: ${yr.share}% of reef pixels at bleaching level; ${yr.ever}% ever since 1986`;
  }
  const pts = W.years.filter((v) => v.ever != null).map((v) => `${x(v.year + 1).toFixed(1)},${y(v.ever).toFixed(1)}`);
  el("polyline", { class: "ever", points: pts.join(" ") }, svg);
  const thr = el("line", { class: "thr", x1: L, x2: R, y1: y(50), y2: y(50) }, svg);
  el("line", { class: "ax", x1: L, x2: R, y1: BB, y2: BB }, svg);
  for (let t = 1980; t <= 2025; t += 5) {
    el("line", { class: "ax", x1: x(t), x2: x(t), y1: BB, y2: BB + 5 }, svg);
    el("text", { class: "svgtext", x: x(t), y: BB + 18, "text-anchor": "middle" }, svg).textContent = t;
  }
  el("text", { class: "svgtext", x: x(1980) + 4, y: BT + 16 }, svg).textContent = "no";
  el("text", { class: "svgtext", x: x(1980) + 4, y: BT + 29 }, svg).textContent = "record";
  el("text", { class: "svgtext big", x: L, y: 34 }, svg).textContent = "said";
  el("text", { class: "svgtext big", x: L, y: BT - 8 }, svg).textContent = "said of";
  // the one loss of the defined size on record (the Field, study 108, C14 to C16), before the satellite record
  const gal = W.field108.stated.filter((r) => r.loss >= 90);
  const gg = el("g", { class: "gal" }, svg);
  el("rect", { x: x(1982.4), y: y(gal[0].loss), width: x(1983.6) - x(1982.4), height: BB - y(gal[0].loss) }, gg);
  const galMin = Math.min(...gal.map((r) => r.loss));
  for (const [i, line] of ["Galápagos", "corals", "1982–83:", `${galMin} % or`, "more died"].entries())
    el("text", { x: x(1984), y: BT + 40 + i * 13 }, gg).textContent = line;
  gg.appendChild(el("title", {})).textContent = gal.map((r) => `${r.id}: ${r.what}, ${r.loss} % (${r.kind}), ${r.cite}`).join("\n");

  const OF = { OBIT: 2016.5, GTP25: 2016.5, RLE26: 1983 };
  const marks = {};
  const lanes = { BR12: 58, OBIT: 30, SR15: 114, GBE4: 86, GTP25: 58, RLE26: 30 };
  for (const c of W.calls) {
    const g = el("g", { class: "call" + (c.context ? " ctx" : ""), tabindex: "0", role: "link", "data-id": c.id }, svg);
    const cx = x(decimal(c)), cy = lanes[c.id];
    if (OF[c.id] != null) {
      const ox = x(OF[c.id]);
      el("path", { class: "of", d: `M${cx},${cy + 7} C${cx},${BT - 30} ${ox},${BT - 60} ${ox},${BT - 4}` }, g);
      el("path", { class: "ofm", d: `M${ox - 4},${BT - 10} L${ox + 4},${BT - 10} L${ox},${BT - 2} Z` }, g);
    }
    el("circle", { cx, cy, r: 7 }, g);
    const t = el("text", { x: cx - 11, y: cy + 4, "text-anchor": "end" }, g);
    t.textContent = `${c.word} · ${c.said.slice(0, 4)}`;
    g.appendChild(el("title", {})).textContent = `${c.who_long}, ${dayWords(c)}`;
    const go = () => document.getElementById("card-" + c.id).scrollIntoView({ behavior: "smooth", block: "start" });
    g.addEventListener("click", go);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    marks[c.id] = g;
  }

  // ---- the cards
  const cards = document.getElementById("cards");
  const condCells = {};
  for (const c of W.calls) {
    const d = document.createElement("article");
    d.className = "card" + (c.context ? " ctxcard" : "");
    d.id = "card-" + c.id;
    let h = `<div class="hd"><span class="word">${esc(c.word)}</span><span class="when">${esc(dayWords(c))} · ${esc(c.who_long)}</span></div>`;
    for (const q of c.quotes) h += `<blockquote><span class="q">${esc(q.text)}</span> <span class="src">${esc(q.role)} · ${esc(srcOf(q))}</span></blockquote>`;
    if (c.context) {
      h += `<p class="note">${esc(c.not_a_call)}</p>`;
    } else {
      h += `<div class="conds">`;
      for (const k of CONDS) {
        const lab = W.conditions.find((v) => v.id === k).label;
        h += `<div class="cond ${c.met[k] ? "yes" : "no"}" data-c="${k}"><b>${esc(lab)}</b>${esc(c.why[k])}</div>`;
      }
      h += `</div><p class="note">Its word: ${esc(WORDLAB[c.says])}. Dates the change to: ${esc(c.of_when)}.</p>`;
      h += `<div class="waits"><h4>What waits on it</h4>`;
      if (c.waits.length) for (const q of c.waits) h += `<blockquote><span class="q">${esc(q.text)}</span> <span class="src">${esc(srcOf(q))}</span></blockquote>`;
      else h += `<p>${esc(c.waits_note)}</p>`;
      if (c.answers_note) h += `<h4>What it answered</h4><p>${esc(c.answers_note)}</p>`;
      if (c.answers) {
        h += `<h4>The answer it met</h4>`;
        for (const q of c.answers) h += `<blockquote><span class="q">${esc(q.text)}</span> <span class="src">${esc(q.who)} · ${esc(srcOf(q))}</span></blockquote>`;
      }
      h += `</div>`;
      if (c.id === "OBIT") {
        const E = W.obituary_edit;
        h += `<div class="waits"><h4>The page then and now</h4><div class="edit"><div><span class="q">${esc(E.then)}</span><br><span class="src">12 October 2016 · ${esc(srcOf({ doc: E.then_doc }))}</span></div><div><span class="q">${esc(E.now)}</span><br><span class="src">20 December 2026 · ${esc(srcOf({ doc: E.now_doc }))}</span></div></div><p class="note" id="co2say">NOAA's annual mean at Mauna Loa for 2025: ${W.co2.mlo_2025} ppm; the global marine surface mean: ${W.co2.gl_2025} ppm. Neither record has reached 450.</p></div>`;
      }
    }
    d.innerHTML = h;
    cards.appendChild(d);
    condCells[c.id] = d;
  }

  // ---- the answer
  const answer = document.getElementById("answer");
  const condsay = document.getElementById("condsay");
  function update() {
    for (const b of condBox.querySelectorAll("button")) b.setAttribute("aria-pressed", on.has(b.dataset.c) ? "true" : "false");
    for (const b of wordBox.querySelectorAll("button")) b.setAttribute("aria-pressed", b.dataset.w === word ? "true" : "false");
    const k = key();
    const res = W.combos[k];
    const pass = new Set(res.pass);
    for (const c of W.calls) {
      const g = marks[c.id];
      g.classList.remove("pass", "fail");
      if (!c.context) g.classList.add(pass.has(c.id) ? "pass" : "fail");
      const card = condCells[c.id];
      card.classList.toggle("pass", pass.has(c.id));
      for (const cell of card.querySelectorAll(".cond")) cell.classList.toggle("asked", on.has(cell.dataset.c));
    }
    const wsay = `The word: ${WORDLAB[word]}. `;
    condsay.textContent = on.size
      ? wsay + "Asked: " + W.conditions.filter((c) => on.has(c.id)).map((c) => c.label).join(", ") + ". " + `${res.pass.length} of ${W.facts.n_calls} calls meet them.`
      : wsay + `No condition asked beyond the word: ${res.pass.length} of ${W.facts.n_calls} calls count.`;
    if (res.first) {
      const c = W.calls.find((v) => v.id === res.first);
      answer.dataset.first = c.id;
      answer.innerHTML = `On these conditions the reefs were first said to be ${word === "gone" ? "gone" : "past saving"} on <span class="day">${esc(dayWords(c))}</span>, by ${esc(c.who)}: <span class="q">${esc(c.word)}</span>. It dates the change to ${esc(c.of_when)}.${c.met.whole ? "" : " It said this of a part, not of the world's reefs."}<span class="who">${esc(c.who_long)}</span>`;
    } else {
      answer.dataset.first = "none";
      answer.innerHTML = `On these conditions <span class="day">nobody has yet said</span> that the reefs are ${word === "gone" ? "gone" : "past saving"}.<span class="who">No call this work found meets them all. The one body with standing that called a collapse called it of a part.</span>`;
    }
  }
  update();

  // ---- the record's own day
  let mode = "year";
  const rx = document.getElementById("recx"), rxv = document.getElementById("recxv"), rsay = document.getElementById("rec-say");
  for (const b of document.querySelectorAll("#recmode button")) b.addEventListener("click", () => { mode = b.dataset.m; rec(); });
  rx.addEventListener("input", rec);
  function rec() {
    for (const b of document.querySelectorAll("#recmode button")) b.setAttribute("aria-pressed", b.dataset.m === mode ? "true" : "false");
    const v = Number(rx.value);
    rxv.textContent = v + " %";
    thr.setAttribute("y1", y(v)); thr.setAttribute("y2", y(v));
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
  const FL = 210, FR = 800, FT = 26, RH = 22, LX = 814;
  const fx = (v) => FL + (Math.max(0, Math.min(100, v)) / 100) * (FR - FL);
  for (const v of [0, 25, 50, 75, 100]) {
    el("line", { class: "grid", x1: fx(v), x2: fx(v), y1: FT - 6, y2: FT + SECT.length * RH }, fsvg);
    el("text", { class: "svgtext", x: fx(v), y: FT - 10, "text-anchor": "middle" }, fsvg).textContent = v + "%";
  }
  el("line", { class: "thr50", x1: fx(50), x2: fx(50), y1: FT - 6, y2: FT + SECT.length * RH }, fsvg);
  el("line", { class: "thr90", x1: fx(90), x2: fx(90), y1: FT - 6, y2: FT + SECT.length * RH + 6 }, fsvg);
  el("text", { class: "svgtext", x: fx(90), y: FT + SECT.length * RH + 20, "text-anchor": "middle" }, fsvg).textContent = "90 %, the defined loss";
  const rows = {};
  SECT.forEach((sc, i) => {
    const yy = FT + i * RH;
    el("text", { class: "svgtext big", x: FL - 8, y: yy + 15, "text-anchor": "end" }, fsvg).textContent = sc.name;
    const g = el("g", { "data-code": sc.code }, fsvg);
    rows[sc.code] = {
      g,
      bar: el("rect", { class: "sec", x: FL, y: yy + 5, width: 0, height: RH - 10 }, g),
      rng: el("line", { class: "rng", x1: FL, x2: FL, y1: yy + RH / 2, y2: yy + RH / 2 }, g),
      gap: el("rect", { class: "gap", x: FL, y: yy + 5, width: FR - FL, height: RH - 10 }, g),
      lab: el("text", { class: "svgtext", x: FL, y: yy + 15 }, g),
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
        r.gap.style.display = ""; r.lab.setAttribute("x", LX); r.lab.textContent = `not surveyed in ${y0}`;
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
      r.lab.textContent = v.loss < 0 ? `gained ${-v.loss} % by report year ${v.to}` : `${v.loss} % by report year ${v.to}`;
      r.tip.textContent = `${sc.name} (${sc.position}): ${v.loss} % of its ${y0} cover lost by ${v.to}; the intervals allow ${v.lo} to ${v.hi} %`;
    }
    fsay.dataset.y0 = String(y0); fsay.dataset.n = String(n); fsay.dataset.half = String(half);
    fsay.dataset.best = best ? best.sc.code : "none"; fsay.dataset.bestLoss = best ? String(best.v.loss) : "none";
    fsay.dataset.zero = zero == null ? "none" : String(zero);
    let h = "";
    if (zero != null) h += `The red list counts from <b>${zero}</b>. This record begins in ${fxIn.min}, so it cannot count from there; ${zero === 1750 ? "none of the time since 1750 before it is in it" : `the ${fxIn.min - zero} years before it are not in it`}. Shown: the nearest year it allows. `;
    h += `Counted from <b>${y0}</b> to ${fto === "low" ? "the lowest since" : "each sector's latest report"}: ${n} of ${SECT.length} sectors have a report for ${y0}. `;
    if (best) h += `The largest loss is <b>${best.v.loss} per cent</b>, ${best.sc.name}, by report year ${best.v.to}. ${half} of ${n} lost half or more; none lost 90 per cent${hi90.length ? `, though at the widest its intervals allow, ${hi90.join(" and ")} could` : ""}.`;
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
})();
