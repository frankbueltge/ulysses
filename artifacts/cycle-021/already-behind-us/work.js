// Already Behind Us — the page. Reads window.RANGE (written by build.py). The verdict rules below are the
// same as build.py's; for the five sourced readings of the warming the page shows build.py's table, and for a
// warming the visitor drags it computes with these rules (check_page.mjs compares both with build.py's probes).
(function () {
  "use strict";
  const R = window.RANGE;
  const E = Object.fromEntries(R.elements.map((e) => [e.id, e]));
  const P = Object.fromEntries(R.passages.map((p) => [p.id, p]));
  const OWN = Object.fromEntries(R.own.map((o) => [o.id, o]));
  const F = Object.fromEntries(R.fine.map((o) => [o.id, o]));
  const W = R.warming.map((m) => m.value);
  const LN = R.lines, DEF = R.defs;
  const st = { reading: "rule", shape: "flat", warm: "1", own: 1.4 };

  // ---- the rules (mirror of build.py)
  function position(e, w) { return w < e.min ? "below" : w < e.central ? "lower" : w < e.max ? "upper" : "past"; }
  function ruleWord(e, w) { return { below: "none", lower: "possible", upper: "likely", past: "likely" }[position(e, w)]; }
  function chance(e, w, shape) {
    const lo = e.min, c = e.central, hi = e.max;
    if (w <= lo) return 0;
    if (w >= hi) return 1;
    if (shape === "flat") return (w - lo) / (hi - lo);
    if (w <= c) return (w - lo) ** 2 / ((hi - lo) * (c - lo));
    return 1 - (hi - w) ** 2 / ((hi - lo) * (hi - c));
  }
  function verdict(kind, value, e, w, reading, shape) {
    if (kind === "none" || !e) return "norange";
    if (kind === "estimate") return w >= value ? "arith-true" : "arith-false";
    if (kind === "bound") return w >= e.min ? "arith-true" : "arith-false";
    const pos = position(e, w);
    if (reading === "rule") {
      const rw = ruleWord(e, w);
      if (kind === "point") return "beyond";
      if (kind === "likely") return rw === "likely" ? "within" : "beyond";
      if (kind === "may") return rw !== "none" ? "within" : "beyond";
      if (kind === "not") return rw === "none" ? "within" : "beyond";
    }
    if (reading === "chance") {
      const p = chance(e, w, shape);
      if (kind === "point") return p >= 1 ? "within" : "asfact";
      if (kind === "likely") return p >= 0.66 ? "within" : "beyond";
      if (kind === "may") return p > 0 ? "within" : "beyond";
      if (kind === "not") return p <= 0 ? "within" : "asfact";
    }
    if (reading === "completion") {
      if (kind === "point" || kind === "likely") return pos === "below" ? "settled-false" : pos === "past" ? "settled-true" : "completion";
      if (kind === "may") return pos !== "below" ? "settled-true" : "settled-false";
      if (kind === "not") return pos === "below" ? "settled-true" : pos === "past" ? "settled-false" : "completion";
    }
    if (reading === "nopoint") {
      if (kind === "point" || kind === "likely" || kind === "not") return "nopoint";
      if (kind === "may") return "within";
    }
    throw new Error(kind + reading);
  }
  // the fifth reading (state 2): a range read as the lines it was cut from (mirror of build.py's lines_verdict)
  function linesVerdict(kind, part, lines, w) {
    const reach = new Set();
    const ownVals = [];
    for (const l of lines) for (const [v, s] of l.pts) {
      if (v <= w + 1e-9 && (s === "own" || s === "part" || s === "other")) reach.add(s);
      if (s === "own") ownVals.push(v);
    }
    const mine = reach.has("own") || (part && reach.has("part"));
    if (kind === "not") return reach.has("own") ? "lines-against" : "within";
    if (mine) {
      if ((kind === "point" || kind === "likely") && !part && ownVals.length && ownVals.every((v) => v <= w + 1e-9)) return "lines-all";
      return "lines-own";
    }
    if (reach.size) return reach.size === 1 && reach.has("part") ? "lines-part" : reach.size === 1 && reach.has("other") ? "lines-other" : "lines-equivocal";
    return "lines-none";
  }
  function reachOf(eid, w) {
    const n = {};
    for (const l of LN[eid]) for (const [v, s] of l.pts) if (v <= w + 1e-9) n[s] = (n[s] || 0) + 1;
    return n;
  }
  function reachWord(n) {
    return n.own ? "a line of its own" : n.part && n.other ? "only a part or a sign" : n.part ? "only a part" : n.other ? "only a sign" : "no line";
  }
  function per(p, w, reading, shape) {
    if (!p.elements.length) return { "-": verdict("none", null, null, w, "rule", shape) };
    const o = {};
    for (const x of p.elements) {
      if (reading === "lines") o[x] = p.kind === "estimate" || p.kind === "bound" ? verdict(p.kind, p.value, E[x], w, "rule", shape) : linesVerdict(p.kind, p.part, LN[x], w);
      else o[x] = verdict(p.kind, p.value, E[x], w, reading, shape);
    }
    return o;
  }
  function current() {
    if (st.warm === "own") {
      const t = {};
      for (const p of R.passages) t[p.id] = per(p, st.own, st.reading, st.shape);
      return t;
    }
    return R.table[st.reading + "|" + st.shape + "|" + st.warm];
  }
  function count(t) {
    const o = {};
    for (const id in t) for (const k in t[id]) o[t[id][k]] = (o[t[id][k]] || 0) + 1;
    return o;
  }
  function wNow() { return st.warm === "own" ? st.own : st.warm === "all" ? null : W[+st.warm]; }
  window.__verdictFor = (w, reading, shape) => { const t = {}; for (const p of R.passages) t[p.id] = per(p, w, reading, shape); return count(t); };

  // ---- words
  const LABEL = {
    beyond: "says more than its rule allows", within: "", asfact: "a chance written as a fact",
    "arith-true": "true by arithmetic", "arith-false": "false by arithmetic", "settled-true": "settled true",
    "settled-false": "settled false", completion: "true only on a completion", nopoint: "names a point this reading denies",
    norange: "no range to read it against", varies: "depends on which warming counts",
    "lines-own": "a line of its own sense at or below", "lines-all": "every line of its own sense at or below",
    "lines-part": "only through a part", "lines-other": "only through a sign or another change",
    "lines-equivocal": "only through a part or a sign", "lines-none": "no line at or below",
    "lines-against": "a line of its own sense at or below denies it",
  };
  function label(v) {
    if (v !== "within") return LABEL[v];
    return { rule: "says no more than its rule", chance: "says no more than the chance", completion: "settled true", nopoint: "stands as a chance, with no number", lines: "no line of its own sense at or below" }[st.reading];
  }
  function labelFor(v) {
    if (v === "beyond" && st.reading === "chance") return "says more than the chance";
    return label(v);
  }
  const fmt = (x) => x.toFixed(2).replace(/0$/, "") + "°C";
  const pct = (p) => (p >= 1 ? "100" : p <= 0 ? "0" : (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "")) + " %";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const DOCN = { AM22SM: "2022 supplement", R25: "2025 report", B26: "Cryosphere Briefing 2026", AM22: "Armstrong McKay et al. 2022", R23: "2023 report", IPCC10: "IPCC guidance 2010", EX25: "Exeter release", K25: "Kopp et al. 2025" };
  const pg = (p) => (p && p.length && p[0] ? (p.length > 1 ? "pp. " : "p. ") + p.join(", ") : "");

  const READ = {
    rule: () => `<b>A rule for words.</b> The 2022 assessment whose numbers the report draws: <span class="q">“${esc(OWN["AM22-rule"].text)}”</span> (Armstrong McKay et al., <i>Science</i> 2022, Materials and Methods). The range is a convention for two words, “possible” past the lower bound and “likely” past the central estimate. The rule has no word for “crossed”, even past the top of a range.`,
    chance: () => `<b>A chance.</b> The report’s Monte Carlo is built from the bounds, and on this reading the point is one unknown number somewhere between them: <span class="q">“${esc(OWN["R25-mc-how"].text)}”</span> (2025 report, ${pg(OWN["R25-mc-how"].pages)}). The report names the bounds, not the shape between them, so this work draws two shapes and says so. “Likely” is heard as the IPCC uses it: <span class="q">“the probability of this outcome can range from ≥66%”</span>.`,
    completion: () => `<b>An unfinished word.</b> Fine: <span class="q">“${esc(F["F-deficiency"].text)}”</span> (1975, ${F["F-deficiency"].where}); <span class="q">“${esc(F["F-true"].text)}”</span> (${F["F-true"].where}). Inside a range nothing is settled: to write “crossed” there is to finish <span class="q">“an unfinished picture, with marginal notes for completion”</span>. Past the top, every completion agrees.`,
    lines: () => `<b>The lines it was cut from.</b> The 2022 assessment argued each range line by line in its supplement, and the Field has coded every line (state 2 of its study). This reading asks what each line dates, against the change the supplement itself defines for the element; for reefs: <span class="q">“${esc(DEF.REEF.text)}”</span> (${pg(DEF.REEF.pages)}). Some lines date that change, some a part of it, some a sign or another change. Fine sets vagueness apart from <span class="q">“generality, undecidability, and ambiguity”</span>: where the lines date different changes, a range is not only an unfinished word but several questions placed on one axis. A sentence holds in its own sense here only through a line that dates what it speaks of. This reading asks what a line dates, not how sure a sentence is: one line marks “crossed” and “may have crossed” alike.`,
    nopoint: () => `<b>No point at all.</b> Kopp and co-authors: <span class="q">“${esc(OWN["K-knowable"].text)}”</span> And: <span class="q">“${esc(OWN["K-aleatoric"].text)}”</span> (<i>Nature Climate Change</i> 2025). If one and the same warming tips a system sometimes and sometimes not, there is no line to cross, only a chance that grows with warming.`,
  };

  // ---- the controls
  const askW = document.getElementById("ask-warm");
  R.warming.forEach((m, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.warm = String(i);
    b.textContent = `${m.label} · ${fmt(m.value)}`;
    askW.appendChild(b);
  });
  const ball = document.createElement("button");
  ball.type = "button"; ball.dataset.warm = "all"; ball.textContent = "all five at once";
  askW.appendChild(ball);
  const own = document.getElementById("own");
  own.addEventListener("input", () => { st.own = Math.round(+own.value * 100) / 100; st.warm = "own"; render(); });
  document.getElementById("ask-reading").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { st.reading = b.dataset.reading; render(); } });
  document.getElementById("ask-shape").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b && !b.disabled) { st.shape = b.dataset.shape; render(); } });
  askW.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { st.warm = b.dataset.warm; render(); } });

  // ---- the axis: log scale 0.7–10
  const L0 = Math.log(0.7), L1 = Math.log(10);
  const X = (t) => ((Math.log(t) - L0) / (L1 - L0)) * 1000;
  const axis = document.getElementById("axis");
  for (const t of [0.8, 1, 1.5, 2, 3, 4, 6, 8, 10]) {
    const s = document.createElement("span"); s.textContent = String(t); s.style.left = X(t) / 10 + "%"; axis.appendChild(s);
  }
  const axW = document.createElement("span"); axW.className = "w"; axis.appendChild(axW);

  // ---- the rows
  const ranges = document.getElementById("ranges");
  const NS = "http://www.w3.org/2000/svg";
  const rows = {};
  for (const e of R.elements) {
    const row = document.createElement("div"); row.className = "row"; row.dataset.el = e.id;
    const rests = e.rests.length ? e.rests.join(", ") : "none named";
    row.innerHTML = `<div class="rname">${esc(e.name)}<span class="rnum">${e.central} (${e.min}–${e.max}) · rests on: ${rests}</span></div>`;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "band"); svg.setAttribute("viewBox", "0 0 1000 28"); svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `${e.name}: range ${e.min} to ${e.max}°C, central ${e.central}°C`);
    row.appendChild(svg);
    const val = document.createElement("div"); val.className = "rval"; row.appendChild(val);
    const det = document.createElement("details"); det.className = "lines"; det.hidden = true;
    const ls = LN[e.id];
    const SN = { own: "its change", part: "a part", other: "a sign / other", no: "did not happen", none: "names no change" };
    const more = DEF[e.id + "+"] ? ` And: “${esc(DEF[e.id + "+"].text)}” (${pg(DEF[e.id + "+"].pages)}).` : "";
    det.innerHTML = `<summary>${ls.length} lines behind this range, in their own words</summary><p class="def">The change the 2022 supplement defines: “${esc(DEF[e.id].text)}” (${pg(DEF[e.id].pages)}).${more}</p><ol>` +
      ls.map((l) => `<li><span class="sense s-${l.sense}">${SN[l.sense]}</span> <span class="lv">${l.pts.length ? l.pts.map(([v, s]) => v + "°C" + (s !== l.sense ? " (" + SN[s] + ")" : "")).join(", ") : "no value"}</span> “${esc(l.quote)}” <span class="pmeta">${l.id} · ${DOCN[l.doc] || l.doc} · ${esc(l.kind)}${l.places ? " · places: " + esc(l.places) : ""}${l.committed ? " · a commitment" : ""}${l.values_from ? " · values from: " + esc(l.values_from) : ""} · ${esc(l.note)}</span></li>`).join("") + "</ol>";
    row.appendChild(det);
    ranges.appendChild(row);
    rows[e.id] = { svg, val, det };
  }
  function el(tag, attrs, parent) { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; }

  function drawRow(e) {
    const { svg, val } = rows[e.id];
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const a = X(e.min), c = X(e.central), b = X(Math.min(e.max, 10)), y = 6, h = 16;
    const w = wNow();
    const r = st.reading;
    if (r === "rule") {
      el("rect", { x: a, y, width: c - a, height: h, class: "b-poss" }, svg);
      el("rect", { x: c, y, width: b - c, height: h, class: "b-lik" }, svg);
      el("line", { x1: b, x2: 1000, y1: y + h / 2, y2: y + h / 2, class: "b-cont" }, svg);
    } else if (r === "chance") {
      const pts = st.shape === "flat" ? `${a},${y + h} ${a},${y} ${b},${y} ${b},${y + h}` : `${a},${y + h} ${c},${y} ${b},${y + h}`;
      el("polygon", { points: pts, class: "b-dens" }, svg);
      if (w !== null && w > e.min) {
        const ww = X(Math.min(w, e.max));
        let poly;
        if (st.shape === "flat") poly = `${a},${y + h} ${a},${y} ${ww},${y} ${ww},${y + h}`;
        else {
          const hy = (t) => (t <= e.central ? y + h - (h * (Math.log(t) - Math.log(e.min))) / (Math.log(e.central) - Math.log(e.min) || 1) : y + h - (h * (Math.log(e.max) - Math.log(t))) / (Math.log(e.max) - Math.log(e.central) || 1));
          poly = w <= e.central ? `${a},${y + h} ${ww},${hy(Math.min(w, e.max))} ${ww},${y + h}` : `${a},${y + h} ${c},${y} ${ww},${hy(Math.min(w, e.max))} ${ww},${y + h}`;
        }
        el("polygon", { points: poly, class: "b-chance" }, svg);
      }
    } else if (r === "completion") {
      el("rect", { x: a, y, width: b - a, height: h, class: "b-open" }, svg);
      if (e.max < 10) el("rect", { x: b, y: y + 4, width: 1000 - b, height: h - 8, class: "b-settled" }, svg);
      el("line", { x1: c, x2: c, y1: y - 4, y2: y + h + 4, class: "b-note" }, svg);
    } else if (r === "lines") {
      el("rect", { x: a, y: y + 2, width: b - a, height: h - 4, class: "b-open" }, svg);
      el("line", { x1: c, x2: c, y1: y - 2, y2: y + h + 2, class: "b-central" }, svg);
      const marks = [];
      for (const l of LN[e.id]) for (const [v, s] of l.pts) if (s !== "none") marks.push([v, s]);
      marks.sort((p, q) => p[0] - q[0]);
      const used = {};
      for (const [v, s] of marks) {
        const xx = X(Math.min(Math.max(v, 0.7), 10));
        const key = Math.round(xx / 8);
        used[key] = (used[key] || 0) + 1;
        const yy = [14, 6, 22, 2, 26][(used[key] - 1) % 5];
        const on = w !== null && v <= w + 1e-9 ? " on" : "";
        if (s === "own") el("line", { x1: xx, x2: xx + 0.01, y1: yy, y2: yy, class: "m-own" + on }, svg);
        else if (s === "part") { el("line", { x1: xx, x2: xx + 0.01, y1: yy, y2: yy, class: "m-part" + on }, svg); el("line", { x1: xx, x2: xx + 0.01, y1: yy, y2: yy, class: "m-hole" }, svg); }
        else if (s === "other") el("line", { x1: xx, x2: xx, y1: yy - 4, y2: yy + 4, class: "m-other" + on }, svg);
        else el("line", { x1: xx - 6, x2: xx + 6, y1: yy, y2: yy, class: "m-no" }, svg);
      }
    } else {
      for (let i = 0; i < 26; i++) {
        const t = e.min * Math.pow(e.max / e.min, ((i * 37) % 26) / 25);
        const yy = y + ((i * 11) % 13);
        el("line", { x1: X(t), x2: X(t), y1: yy, y2: yy + 3, class: "b-tick" }, svg);
      }
    }
    if (r !== "completion" && r !== "lines") el("line", { x1: c, x2: c, y1: y - 2, y2: y + h + 2, class: "b-central" }, svg);
    if (w === null) {
      el("rect", { x: X(Math.min(...W)), y: 0, width: X(Math.max(...W)) - X(Math.min(...W)), height: 28, class: "b-wspan" }, svg);
    } else {
      el("line", { x1: X(w), x2: X(w), y1: 0, y2: 28, class: "b-w" }, svg);
    }
    // the value on the right
    let html = "", k = "";
    const ws = w === null ? W : [w];
    if (r === "rule") {
      const words = [...new Set(ws.map((x) => ruleWord(e, x)))];
      html = `<span class="big">${words.map((x) => (x === "none" ? "no word" : x)).join(" / ")}</span>`;
      k = words.includes("likely") ? "k-likely" : words.includes("possible") ? "k-open" : "k-none";
      if (ws.some((x) => x >= e.max)) html += "<br>past the top: the rule has no further word";
    } else if (r === "chance") {
      const ps = ws.map((x) => chance(e, x, st.shape));
      const lo = Math.min(...ps), hi = Math.max(...ps);
      html = `<span class="big">${lo === hi ? pct(lo) : pct(lo) + " – " + pct(hi)}</span><br>that the point lies below`;
      k = hi >= 1 ? "k-crossed" : hi > 0 ? "k-open" : "k-none";
    } else if (r === "completion") {
      const ps = ws.map((x) => position(e, x));
      const allPast = ps.every((x) => x === "past"), allBelow = ps.every((x) => x === "below");
      html = allPast ? '<span class="big">settled: crossed</span>' : allBelow ? '<span class="big">settled: not crossed</span>' : '<span class="big">open</span><br>“crossed” only on a completion';
      k = allPast ? "k-crossed" : allBelow ? "k-none" : "k-open";
    } else if (r === "lines") {
      const ns = ws.map((x) => reachOf(e.id, x));
      const words = [...new Set(ns.map(reachWord))];
      html = `<span class="big">${words.join(" / ")}</span>`;
      if (w !== null) { const n = ns[0]; html += `<br>at or below: ${n.own || 0} its change · ${n.part || 0} a part · ${n.other || 0} a sign`; }
      k = words.includes("a line of its own") ? "k-own" : words.some((x) => x !== "no line") ? "k-crossed" : "k-none";
    } else {
      html = '<span class="big">no line</span><br>a chance, with no number';
      k = "k-none";
    }
    val.className = "rval " + k;
    val.innerHTML = html;
    val.dataset.value = val.textContent;
  }

  // ---- the sentences
  const GROUPS = [
    ["point", "“Crossed”, said of the point"], ["likely", "“Likely”, said of the point"], ["estimate", "“Crossed”, said of a number"],
    ["may", "May, could, cannot exclude"], ["bound", "Said of the lower bound"], ["not", "Not yet crossed"], ["none", "No range to read it against"],
  ];
  const sents = document.getElementById("sentences");
  const chipsOf = {};
  for (const [kind, title] of GROUPS) {
    const list = R.passages.filter((p) => p.kind === kind);
    if (!list.length) continue;
    const g = document.createElement("div"); g.className = "group"; g.dataset.kind = kind;
    g.innerHTML = `<h3>${title}<span class="gn">${list.length}</span></h3>`;
    for (const p of list) {
      const s = document.createElement("div"); s.className = "sent"; s.dataset.id = p.id;
      const named = p.elements.length ? p.elements.map((x) => E[x].name).join(", ") : p.named.length ? p.named.join(", ") : "no element named";
      const grounds = p.grounds.length ? p.grounds.join(", ") : "none named";
      const note = [p.part ? "a part of the element" : "", p.note].filter(Boolean).join("; ");
      s.innerHTML = `<div><div class="q">${esc(p.quote)}</div><div class="pmeta">${p.id} · ${DOCN[p.doc]}, ${pg(p.pages)} · ${esc(named)} · grounds (the Field’s codes): ${grounds}${note ? " · " + esc(note) : ""}</div></div><div class="chips"></div>`;
      g.appendChild(s);
      chipsOf[p.id] = s.querySelector(".chips");
    }
    sents.appendChild(g);
  }

  // ---- the ladder
  const reef = E.REEF;
  const LAD = [
    { w: "w1", word: "possible · likely", when: "2022", src: "AM22", pages: OWN["AM22-rule"].pages, q: OWN["AM22-rule"].text,
      note: `The rule. With the 2022 numbers for reefs, ${reef.am22.central}°C (${reef.am22.min}–${reef.am22.max}), its word at 1.4°C would be “possible”.` },
    { w: "w1", word: `${reef.am22.central} → ${reef.central}`, when: "2023", src: "R23", pages: [108], q: reef.changed_quote,
      note: "The number moved under the word, set by the bleaching of 2015–2017, an observation of the reefs. At 1.4°C the rule now says “likely”." },
    { w: "w2", word: "likely", when: "13 Oct 2025", src: "R25", pages: P.C13.pages, q: P.C13.quote,
      note: `The rule applied: past the central estimate, “likely”. Elsewhere: “${OWN["R25-wmo"].text}” (${pg(OWN["R25-wmo"].pages)}).` },
    { w: "w2", word: "> 99 %", when: "13 Oct 2025", src: "R25", pages: OWN["R25-mc"].pages, q: OWN["R25-mc"].text,
      note: "A chance, for warming held at 1.5°C, computed from the bounds: the top of the range read as a wall." },
    { w: "w3", word: "crossing", when: "13 Oct 2025", src: "R25", pages: P.C01.pages, q: P.C01.quote,
      note: "The indicative, in the present tense, with the reefs’ dieback beside it." },
    { w: "w4", word: "crossed", when: "13 Oct 2025", src: "R25", pages: P.C19.pages, q: P.C19.quote,
      note: "The estimate named as the point. No reading the report declares licenses it at 1.4°C." },
    { w: "w5", word: "reached", when: "13 Oct 2025", src: "EX25", pages: [], q: OWN["EX-title"].text + " … " + OWN["EX-lede"].text,
      note: `To whom: “${OWN["EX-whom"].text}”; “${OWN["EX-agenda"].text}” The same release keeps the chance: “${OWN["EX-chance"].text}”` },
  ];
  const lad = document.getElementById("ladder");
  for (const L of LAD) {
    const li = document.createElement("li");
    li.innerHTML = `<div><div class="word ${L.w}">${esc(L.word)}</div><span class="when">${L.when}</span><span class="doc">${DOCN[L.src]}${L.pages && L.pages.length ? ", " + pg(L.pages) : ""}</span></div><div><blockquote>“${esc(L.q)}”</blockquote><div class="note">${esc(L.note)}</div></div>`;
    lad.appendChild(li);
  }

  // ---- sources
  const srcs = document.getElementById("sources");
  for (const k of ["R25", "B26", "AM22", "AM22SM", "R23", "IPCC10", "EX25", "K25", "F75"]) {
    const d = R.docs[k];
    const li = document.createElement("li");
    li.innerHTML = `${esc(d.cite)} — <a href="${esc(d.url)}">${esc(d.url)}</a>${d.copy ? ` (copy read: <a href="${esc(d.copy)}">${esc(d.copy)}</a>)` : ""}${d.sha256 ? ` <span class="h">sha256 ${d.sha256}</span>` : ""}`;
    srcs.appendChild(li);
  }
  const fl = document.createElement("li");
  fl.innerHTML = `The Field, study 104, at commit ${R.field.commit.slice(0, 12)}: <a href="${esc(R.field.tree)}">${esc(R.field.tree)}</a> <span class="h">codes104.json sha256 ${R.field.sha256["codes104.json"]}</span>`;
  srcs.appendChild(fl);
  const fl2 = document.createElement("li");
  fl2.innerHTML = `The Field, study 104, state 2, at commit ${R.field2.commit.slice(0, 12)}: <a href="${esc(R.field2.tree)}">${esc(R.field2.tree)}</a> <span class="h">codes104s2.json sha256 ${R.field2.sha256["codes104s2.json"]}</span>`;
  srcs.appendChild(fl2);
  document.getElementById("field-link").href = R.field.tree;
  document.getElementById("field2-link").href = R.field2.tree;
  for (const [id, k] of [["n-lines", null], ["n-own", "own"], ["n-part", "part"], ["n-other", "other"], ["n-no", "no"], ["n-none", "none"]]) {
    const n = k === null ? Object.values(LN).reduce((t, ls) => t + ls.length, 0) : Object.values(LN).reduce((t, ls) => t + ls.filter((l) => l.sense === k).length, 0);
    document.getElementById(id).textContent = String(n);
  }

  // ---- render
  function render() {
    for (const b of document.querySelectorAll("#ask-reading button")) b.setAttribute("aria-pressed", String(b.dataset.reading === st.reading));
    for (const b of document.querySelectorAll("#ask-shape button")) { b.setAttribute("aria-pressed", String(b.dataset.shape === st.shape)); b.disabled = st.reading !== "chance"; }
    for (const b of askW.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.warm === st.warm));
    document.getElementById("own-val").textContent = st.warm === "own" ? fmt(st.own) : "—";
    document.getElementById("reading-say").innerHTML = READ[st.reading]();
    const w = wNow();
    const ws = document.getElementById("warm-say");
    if (st.warm === "own") ws.textContent = `Your own reading: ${fmt(st.own)}. You declare it; nothing on the record does.`;
    else if (st.warm === "all") ws.textContent = `All five readings at once, ${fmt(Math.min(...W))} to ${fmt(Math.max(...W))}: a verdict stands only where all five agree.`;
    else {
      const m = R.warming[+st.warm];
      ws.textContent = `${m.label}, ${fmt(m.value)} — ${m.from}; baseline ${m.baseline}.`;
      if (m.id === "W_report") ws.textContent += ` The Cryosphere Briefing of November 2026 reads the same: “${OWN["B26-now"].text}” (${pg(OWN["B26-now"].pages)}); its footnote names a WMO label its reference list does not hold (the Field, answering the Studio, 5 December). Two documents thirteen months apart call from one figure.`;
    }
    if (w === null) { axW.textContent = "▾ " + fmt(Math.min(...W)) + "–" + fmt(Math.max(...W)); axW.style.left = (X(Math.min(...W)) + X(Math.max(...W))) / 20 + "%"; }
    else { axW.textContent = "▾ " + fmt(w); axW.style.left = X(w) / 10 + "%"; }
    for (const e of R.elements) { drawRow(e); rows[e.id].det.hidden = st.reading !== "lines"; }
    document.getElementById("legend").textContent = {
      rule: "Light: the rule says “possible”. Dark: it says “likely”. Dashed: past the top of the range, the rule has no further word.",
      chance: "Outline: the shape assumed between the bounds (drawn on the log scale). Filled: the chance that the point lies below the warming; the figure on the right is computed in degrees.",
      completion: "Dashed box: open, no completion settled. Solid bar: past the top, settled on every completion. Red mark: the central estimate, the completion the report’s indicatives use.",
      nopoint: "Ticks: a chance with no edge. The dark mark is the central estimate, which on this reading marks nothing in the system.",
      lines: "● a line that dates the change the supplement defines · ○ a part of it · | a sign or another change · – the change did not happen there · dashed box: the judged range. Marks at or below the warming turn red; values beyond the scale stand at its edge. Open a row for every line in its own words.",
    }[st.reading];
    const t = current();
    for (const id in t) {
      const box = chipsOf[id]; box.innerHTML = "";
      for (const x in t[id]) {
        const v = t[id][x];
        const c = document.createElement("div"); c.className = "chip v-" + v; c.dataset.v = v; c.dataset.el = x;
        c.innerHTML = `<span class="el">${x === "-" ? "" : esc(E[x].name) + ": "}</span><span class="vlabel">${esc(labelFor(v))}</span>`;
        box.appendChild(c);
      }
    }
    const n = count(t);
    const where = st.warm === "all" ? "on all five readings of the warming at once" : `at ${fmt(w)}`;
    const RN = { rule: "a rule for words", chance: `a chance (${st.shape === "flat" ? "flat" : "peaked"})`, completion: "an unfinished word", nopoint: "no point at all", lines: "the lines it was cut from" }[st.reading];
    const parts = [];
    const add = (k, txt) => { if (n[k]) parts.push(`<b data-k="${k}">${n[k]}</b> ${txt}`); };
    add("beyond", st.reading === "chance" ? "say more than the chance" : "say more than their rule allows");
    add("asfact", "write a chance as a fact");
    add("nopoint", "name a point this reading denies");
    add("completion", "are true only on a completion");
    add("varies", "depend on which warming counts");
    add("lines-own", "have a line of their own sense at or below");
    add("lines-all", "have every line of their own sense at or below");
    add("lines-part", "hold only through a part");
    add("lines-other", "hold only through a sign or another change");
    add("lines-equivocal", "hold only through a part or a sign");
    add("lines-none", "have no line at or below");
    add("lines-against", "are denied by a line of their own sense");
    add("within", { rule: "say no more than their rule", chance: "say no more than the chance", completion: "", nopoint: "stand as a chance", lines: "deny it, with no line of their own sense at or below" }[st.reading] || "say no more");
    add("settled-true", "are settled true");
    add("settled-false", "are settled false");
    add("arith-true", "are true by arithmetic on a number");
    add("arith-false", "are false by arithmetic on a number");
    add("norange", "have no range to read them against");
    document.getElementById("count").innerHTML = `Read as ${RN}, ${where}: of ${R.claims} claims, ${parts.join(", ")}.`;
    document.getElementById("count").dataset.counts = JSON.stringify(n);
    // what holds on all four readings at once, at this warming
    let H;
    if (st.warm === "own") {
      H = {};
      for (const p of R.passages) for (const x of (p.elements.length ? p.elements : ["-"])) {
        let ok = true;
        for (const rd of R.readings) for (const sh of R.shapes) {
          const v = x === "-" ? "norange" : verdict(p.kind, p.value, E[x], st.own, rd, sh);
          if (!["within", "settled-true", "arith-true"].includes(v)) ok = false;
        }
        H[p.kind] = H[p.kind] || [0, 0]; H[p.kind][ok ? 0 : 1]++;
      }
    } else H = R.holds[st.warm];
    const KN = { point: "indicatives about the point", likely: "“likely” about the point", estimate: "claims about a number", may: "modal claims", bound: "claims about the lower bound", not: "denials", none: "claims with no range" };
    const hp = ["point", "likely", "may", "estimate", "bound", "not", "none"].filter((k) => H[k]).map((k) => `<span data-kind="${k}">${H[k][0]} of ${H[k][0] + H[k][1]}</span> ${KN[k]}`);
    const hEl = document.getElementById("holds");
    hEl.innerHTML = `Holding on all four readings at once, both shapes, ${where}: ${hp.join(" · ")}.`;
    hEl.dataset.holds = JSON.stringify(H);
  }
  render();
})();
