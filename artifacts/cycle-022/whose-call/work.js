// Whose Call — the Atelier, cycle 022, state 1. No library. Every number comes from data/work.js (built by build.py).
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
  const key = () => CONDS.filter((c) => on.has(c)).join("+");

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
  el("text", { class: "svgtext", x: x(1983), y: BT + 16, "text-anchor": "middle" }, svg).textContent = "no record";
  el("text", { class: "svgtext big", x: L, y: 34 }, svg).textContent = "said";
  el("text", { class: "svgtext big", x: L, y: BT - 8 }, svg).textContent = "said of";

  const OF = { OBIT: 2016.5, GTP25: 2016.5, RLE26: 1983 };
  const marks = {};
  const lanes = { OBIT: 30, SR15: 114, GBE4: 86, GTP25: 58, RLE26: 30 };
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
      h += `</div><p class="note">Dates the change to: ${esc(c.of_when)}.</p>`;
      h += `<div class="waits"><h4>What waits on it</h4>`;
      if (c.waits.length) for (const q of c.waits) h += `<blockquote><span class="q">${esc(q.text)}</span> <span class="src">${esc(srcOf(q))}</span></blockquote>`;
      else h += `<p>${esc(c.waits_note)}</p>`;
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
    condsay.textContent = on.size
      ? "Asked: " + W.conditions.filter((c) => on.has(c.id)).map((c) => c.label).join(", ") + ". " + `${res.pass.length} of ${W.facts.n_calls} calls meet them.`
      : `No condition asked beyond the words: all ${W.facts.n_calls} calls count.`;
    if (res.first) {
      const c = W.calls.find((v) => v.id === res.first);
      answer.dataset.first = c.id;
      answer.innerHTML = `On these conditions the reefs were first said to have tipped on <span class="day">${esc(dayWords(c))}</span>, by ${esc(c.who)}: <span class="q">${esc(c.word)}</span>. It dates the change to ${esc(c.of_when)}.<span class="who">${esc(c.who_long)}</span>`;
    } else {
      answer.dataset.first = "none";
      answer.innerHTML = `On these conditions <span class="day">nobody has yet said</span> that the reefs tipped.<span class="who">No call this work found meets them all. The one body with standing that called a collapse called it of a part.</span>`;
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
})();
