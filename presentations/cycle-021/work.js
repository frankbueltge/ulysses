// Already Behind Us — the page. Reads window.RANGE (written by build.py). The verdict rules below are the
// same as build.py's; for the five sourced readings of the warming the page shows build.py's table, and for a
// warming the visitor drags it computes with these rules (check_page.mjs compares both with build.py's probes).
// State 3 (the check, 17 December 2026): the fifth reading runs on two codings of the lines, this work's and the
// Field's blind readers', and keeps a verdict only where both agree unless the visitor picks one; each value carries
// its role (a point, a central value, the lower or upper end of an interval); the check's record is drawn from data.
// State 4 (the presentation, 18 December 2026): a claim about a named part is read only against lines of that part;
// section VI lets the visitor set that rule against the one of state 3 and shows the works behind the line it turns on.
(function () {
  "use strict";
  const R = window.RANGE;
  const E = Object.fromEntries(R.elements.map((e) => [e.id, e]));
  const P = Object.fromEntries(R.passages.map((p) => [p.id, p]));
  const OWN = Object.fromEntries(R.own.map((o) => [o.id, o]));
  const F = Object.fromEntries(R.fine.map((o) => [o.id, o]));
  const W = R.warming.map((m) => m.value);
  const LN = R.lines, DEF = R.defs;
  const EPS = 1e-9;
  const st = { reading: "rule", shape: "flat", coder: "both", warm: "1", own: 1.4 };
  const slot = () => (st.reading === "lines" ? st.coder : st.shape);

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
  // the fifth reading: a range read as the lines it was cut from (mirror of build.py's lines_verdict). A point, a
  // central value or an upper end grounds "crossed"; any value, a lower end included, grounds "may".
  function linesVerdict(kind, part, lines, w, where) {
    const match = part ? ["own", "part"] : ["own"];
    const pts = [];
    for (const l of lines) {
      const moved = !!where && part && l.place && !where.includes(l.place);
      for (const p of l.pts) pts.push([p[0], moved && p[1] === "part" ? "other" : p[1], p[2], p[3]]);
    }
    const ind = pts.filter((p) => match.includes(p[1]) && ["point", "central", "hi"].includes(p[2])).map((p) => p[0]);
    const anyv = pts.filter((p) => match.includes(p[1])).map((p) => p[0]);
    const reach = new Set(pts.filter((p) => p[0] <= w + EPS && ["own", "part", "other"].includes(p[1])).map((p) => p[1]));
    if (kind === "not") {
      if (ind.some((v) => v <= w + EPS)) return "lines-against";
      if (pts.some((p) => p[1] === "no" && p[0] >= w - EPS)) return "lines-no";
      return "lines-quiet";
    }
    if (kind === "point" || kind === "likely") {
      if (ind.some((v) => v <= w + EPS)) return !part && ind.every((v) => v <= w + EPS) ? "lines-all" : "lines-own";
      if (anyv.some((v) => v <= w + EPS)) return "lines-modal";
    } else if (kind === "may") {
      if (anyv.some((v) => v <= w + EPS)) return "lines-own";
    }
    const rest = [...reach].filter((s) => !match.includes(s));
    if (!rest.length) return "lines-none";
    if (rest.length === 1 && rest[0] === "part") return "lines-part";
    if (rest.length === 1 && rest[0] === "other") return "lines-other";
    return "lines-equivocal";
  }
  function reachOf(lines, w) {
    const n = {};
    for (const l of lines) for (const [v, s, r] of l.pts) if (v <= w + EPS) {
      n[s] = (n[s] || 0) + 1;
      if (s === "own" && ["point", "central", "hi"].includes(r)) n.ownpt = (n.ownpt || 0) + 1;
    }
    return n;
  }
  function reachWord(n) {
    return n.ownpt ? "a line of its change" : n.own ? "its change only as a lower end" : n.part && n.other ? "only a part or a sign" : n.part ? "only a part" : n.other ? "only a sign" : "no line";
  }
  const nums = (n) => `${n.own || 0} its change · ${n.part || 0} a part · ${n.other || 0} a sign`;
  const short = (n) => `${n.own || 0} · ${n.part || 0} · ${n.other || 0}`;
  function per(p, w, reading, sl, rule) {
    if (!p.elements.length) return { "-": verdict("none", null, null, w, "rule", "flat") };
    const where = rule === "any" ? null : p.place;
    const o = {};
    for (const x of p.elements) {
      if (p.kind === "estimate" || p.kind === "bound" || p.kind === "none") o[x] = verdict(p.kind, p.value, E[x], w, reading === "lines" ? "rule" : reading, sl);
      else if (reading === "lines") {
        const a = linesVerdict(p.kind, p.part, LN.atelier[x], w, where), b = linesVerdict(p.kind, p.part, LN.field[x], w, where);
        o[x] = sl === "atelier" ? a : sl === "field" ? b : a === b ? a : "coders-differ";
      } else o[x] = verdict(p.kind, p.value, E[x], w, reading, sl);
    }
    return o;
  }
  function current() {
    if (st.warm === "own") {
      const t = {};
      for (const p of R.passages) t[p.id] = per(p, st.own, st.reading, slot());
      return t;
    }
    return R.table[st.reading + "|" + slot() + "|" + st.warm];
  }
  function count(t) {
    const o = {};
    for (const id in t) for (const k in t[id]) o[t[id][k]] = (o[t[id][k]] || 0) + 1;
    return o;
  }
  function wNow() { return st.warm === "own" ? st.own : st.warm === "all" ? null : W[+st.warm]; }
  window.__verdictFor = (w, reading, sl) => { const t = {}; for (const p of R.passages) t[p.id] = per(p, w, reading, sl); return count(t); };

  // ---- words
  const LABEL = {
    beyond: "says more than its rule allows", within: "", asfact: "a chance written as a fact",
    "arith-true": "true by arithmetic", "arith-false": "false by arithmetic", "settled-true": "settled true",
    "settled-false": "settled false", completion: "true only on a completion", nopoint: "names a point this reading denies",
    norange: "no range to read it against", varies: "depends on which warming counts",
    "lines-own": "a line of its own sense at or below", "lines-all": "every line of its own sense at or below",
    "lines-modal": "only a lower end of its own sense: “may”, not more",
    "lines-part": "only through a part", "lines-other": "only through a sign or another change",
    "lines-equivocal": "only through a part or a sign", "lines-none": "no line at or below",
    "lines-against": "a line of its own sense at or below contradicts it",
    "lines-no": "a line says it did not happen at or above", "lines-quiet": "no line says either way",
    "coders-differ": "the two codings differ",
  };
  function labelFor(v) {
    if (v === "beyond" && st.reading === "chance") return "says more than the chance";
    if (v !== "within") return LABEL[v];
    return { rule: "says no more than its rule", chance: "says no more than the chance", completion: "settled true", nopoint: "stands as a chance, with no number" }[st.reading];
  }
  const fmt = (x) => x.toFixed(2).replace(/0$/, "") + "°C";
  const pct = (p) => (p >= 1 ? "100" : p <= 0 ? "0" : (Math.round(p * 1000) / 10).toFixed(1).replace(/\.0$/, "")) + " %";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const DOCN = { AM22SM: "2022 supplement", R25: "2025 report", B26: "Cryosphere Briefing 2026", AM22: "Armstrong McKay et al. 2022", R23: "2023 report", IPCC10: "IPCC guidance 2010", EX25: "Exeter release", K25: "Kopp et al. 2025" };
  const pg = (p) => (p && p.length && p[0] ? (p.length > 1 ? "pp. " : "p. ") + p.join(", ") : "");
  const CODERN = { atelier: "this work’s coding", field: "the Field’s readers’ coding" };

  const READ = {
    rule: () => `<b>A rule for words.</b> The 2022 assessment whose numbers the report draws: <span class="q">“${esc(OWN["AM22-rule"].text)}”</span> (Armstrong McKay et al., <i>Science</i> 2022, Materials and Methods). The range is a convention for two words, “possible” past the lower bound and “likely” past the central estimate. The rule has no word for “crossed”, even past the top of a range.`,
    chance: () => `<b>A chance.</b> The report’s Monte Carlo is built from the bounds, and on this reading the point is one unknown number somewhere between them: <span class="q">“${esc(OWN["R25-mc-how"].text)}”</span> (2025 report, ${pg(OWN["R25-mc-how"].pages)}). The report names the bounds, not the shape between them, so this work draws two shapes and says so. “Likely” is heard as the IPCC uses it: <span class="q">“the probability of this outcome can range from ≥66%”</span>.`,
    completion: () => `<b>An unfinished word.</b> Fine: <span class="q">“${esc(F["F-deficiency"].text)}”</span> (1975, ${F["F-deficiency"].where}); <span class="q">“${esc(F["F-true"].text)}”</span> (${F["F-true"].where}). Inside a range nothing is settled: to write “crossed” there is to finish <span class="q">“an unfinished picture, with marginal notes for completion”</span>. Past the top, every completion agrees.`,
    lines: () => `<b>The lines it was cut from.</b> The 2022 assessment argued each range line by line in its supplement. This reading asks what each line dates, against the change the supplement itself defines for the element; for reefs: <span class="q">“${esc(DEF.REEF.text)}”</span> (${pg(DEF.REEF.pages)}). Some lines date that change, some a part of it, some a sign or another change. Fine sets vagueness apart from <span class="q">“generality, undecidability, and ambiguity”</span>: where the lines date different changes, a range is not only an unfinished word but several questions placed on one axis. A sentence holds in its own sense only through a line that dates what it speaks of; a “crossed” only through a point, a central value or an upper end at or below the warming, a “may” through any value, a lower end included. Two codings of what each line dates stand side by side, this work’s and the Field’s blind readers’; by default a verdict stands only where both agree.`,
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
  document.getElementById("ask-shape").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { st.shape = b.dataset.shape; render(); } });
  document.getElementById("ask-coder").addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { st.coder = b.dataset.coder; render(); } });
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
  const SN = { own: "its change", part: "a part", other: "a sign / other", no: "did not happen", none: "names no change" };
  const RN = { point: "", central: "central", lo: "lower end", hi: "upper end" };
  const TIE = { min: "the 2022 lower bound", central: "the 2022 central estimate", max: "the 2022 upper bound" };
  function valuesOf(l) {
    if (!l.pts.length) return "no value";
    return l.pts.map(([v, s, r]) => v + "°C" + (RN[r] ? " " + RN[r] : "") + (s !== l.sense ? " (" + SN[s] + ")" : "")).join(", ");
  }
  function lineItem(l, coder) {
    const meta = [l.id, DOCN[l.doc] || l.doc, l.kind];
    if (l.placed) meta.push("no value of its own: placed at " + TIE[l.placed]);
    if (l.echo) meta.push("an echo of the 2022 range");
    if (l.committed) meta.push("a commitment");
    if (l.recoded) meta.push("recoded at the check (5 December: " + SN[l.first] + ")");
    if (l.values_from) meta.push("values from: " + l.values_from);
    if (l.note) meta.push(l.note);
    if (l.place) meta.push("its part: " + R.sector[l.place] + " (" + l.place_why + ")");
    return `<li data-coder="${coder}"><span class="sense s-${l.sense}">${SN[l.sense]}</span> <span class="lv">${esc(valuesOf(l))}</span> “${esc(l.quote)}” <span class="pmeta">${meta.map(esc).join(" · ")}</span></li>`;
  }
  for (const e of R.elements) {
    const row = document.createElement("div"); row.className = "row"; row.dataset.el = e.id;
    const rests = e.rests.length ? e.rests.join(", ") : "none named";
    row.innerHTML = `<div class="rname">${esc(e.name)}<span class="rnum">${e.central} (${e.min}–${e.max}) · rests on: ${rests}</span></div>`;
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "band"); svg.setAttribute("viewBox", "0 0 1000 28"); svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `${e.name}: range ${e.min} to ${e.max}°C, central ${e.central}°C`);
    row.appendChild(svg);
    const val = document.createElement("div"); val.className = "rval"; row.appendChild(val);
    const det = document.createElement("details"); det.className = "lines"; det.hidden = true;
    const more = DEF[e.id + "+"] ? ` And: “${esc(DEF[e.id + "+"].text)}” (${pg(DEF[e.id + "+"].pages)}).` : "";
    const la = LN.atelier[e.id], lb = LN.field[e.id];
    det.innerHTML = `<summary>${la.length} lines in this work’s list, ${lb.length} in the Field’s, in their own words</summary><p class="def">The change the 2022 supplement defines: “${esc(DEF[e.id].text)}” (${pg(DEF[e.id].pages)}).${more}</p>` +
      `<div class="lst" data-coder="atelier"><p class="lh">${CODERN.atelier} (${la.length} lines: the Field’s list of 5 December, with the lines that replaced a 2022 number since)</p><ol>${la.map((l) => lineItem(l, "atelier")).join("")}</ol></div>` +
      `<div class="lst" data-coder="field"><p class="lh">${CODERN.field} (${lb.length} lines: the Field’s check of 17 December, four blind readers, reconciled)</p><ol>${lb.map((l) => lineItem(l, "field")).join("")}</ol></div>`;
    row.appendChild(det);
    ranges.appendChild(row);
    rows[e.id] = { svg, val, det };
  }
  function el(tag, attrs, parent) { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.appendChild(n); return n; }
  function marks(svg, lines, w, lanes) {
    const ms = [];
    for (const l of lines) for (const [v, s, r, pl] of l.pts) if (s !== "none") ms.push([v, s, r, pl]);
    ms.sort((p, q) => p[0] - q[0]);
    const used = {};
    for (const [v, s, r, pl] of ms) {
      const xx = X(Math.min(Math.max(v, 0.7), 10));
      const key = Math.round(xx / 9);
      used[key] = (used[key] || 0) + 1;
      const yy = lanes[(used[key] - 1) % lanes.length];
      const cls = (pl ? " pl" : "") + (w !== null && v <= w + EPS ? " on" : "");
      if (s === "no") { el("line", { x1: xx - 7, x2: xx + 7, y1: yy, y2: yy, class: "m-no" + cls }, svg); continue; }
      if (r === "lo" || r === "hi") {
        const d = r === "lo" ? 8 : -8;
        el("polyline", { points: `${xx + d},${yy - 4} ${xx},${yy - 4} ${xx},${yy + 4} ${xx + d},${yy + 4}`, class: "m-br m-br-" + s + cls }, svg);
      } else if (s === "own") el("line", { x1: xx, x2: xx + 0.01, y1: yy, y2: yy, class: "m-own" + cls }, svg);
      else if (s === "part") { el("line", { x1: xx, x2: xx + 0.01, y1: yy, y2: yy, class: "m-part" + cls }, svg); el("line", { x1: xx, x2: xx + 0.01, y1: yy, y2: yy, class: "m-hole" }, svg); }
      else el("line", { x1: xx, x2: xx, y1: yy - 4, y2: yy + 4, class: "m-other" + cls }, svg);
    }
  }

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
      if (st.coder === "both") {
        el("line", { x1: 0, x2: 1000, y1: 14, y2: 14, class: "b-lane" }, svg);
        marks(svg, LN.atelier[e.id], w, [7, 3, 11]);
        marks(svg, LN.field[e.id], w, [21, 25, 17]);
      } else marks(svg, LN[st.coder][e.id], w, [14, 6, 22, 2, 26]);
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
      const cs = st.coder === "both" ? ["atelier", "field"] : [st.coder];
      const words = new Set();
      const by = cs.map((cd) => { const ns = ws.map((x) => reachOf(LN[cd][e.id], x)); ns.forEach((n) => words.add(reachWord(n))); return [cd, ns]; });
      const wl = [...words];
      if (st.coder === "both") {
        const wa = [...new Set(by[0][1].map(reachWord))].join(" / "), wb = [...new Set(by[1][1].map(reachWord))].join(" / ");
        html = wa === wb ? `<span class="big">${wa}</span>` : `<span class="big">the codings differ</span><br>this work: ${wa} · the Field: ${wb}`;
        if (w !== null) html += `<br>this work: ${short(by[0][1][0])}<br>the Field: ${short(by[1][1][0])}<br><span class="k3">its change · a part · a sign</span>`;
      } else {
        html = `<span class="big">${wl.join(" / ")}</span>`;
        if (w !== null) html += `<br>at or below: ${nums(by[0][1][0])}`;
      }
      k = wl.includes("a line of its change") ? "k-own" : wl.includes("its change only as a lower end") ? "k-open" : wl.some((x) => x !== "no line") ? "k-crossed" : "k-none";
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
      const note = [p.part ? "a part of the element" : "", p.note, p.check === "added" ? "added at the check, 17 December" : p.check === "recoded" ? "recoded at the check, 17 December" : ""].filter(Boolean).join("; ");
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
    { w: "w1", word: `${reef.am22.central} → ${reef.central}`, when: "2023", src: "R23", pages: OWN["R23-reef"].pages, q: reef.changed_quote,
      note: "The number moved under the word, set by the bleaching of 2015–2017, an observation of the reefs: a sign of the trigger the supplement names, not of the loss it defines. At 1.4°C the rule now says “likely”." },
    { w: "w2", word: "likely", when: "13 Oct 2025", src: "R25", pages: P.C13.pages, q: P.C13.quote,
      note: `The rule applied: past the central estimate, “likely”. Elsewhere: “${OWN["R25-wmo"].text}” (${pg(OWN["R25-wmo"].pages)}).` },
    { w: "w2", word: "> 99 %", when: "13 Oct 2025", src: "R25", pages: OWN["R25-mc"].pages, q: OWN["R25-mc"].text,
      note: "A chance, for warming held at 1.5°C, computed from the bounds: the top of the range read as a wall." },
    { w: "w3", word: "crossing", when: "13 Oct 2025", src: "R25", pages: P.C01.pages, q: P.C01.quote,
      note: "The indicative, in the present tense, with the reefs’ dieback beside it." },
    { w: "w4", word: "crossed", when: "13 Oct 2025", src: "R25", pages: P.C19.pages, q: P.C19.quote,
      note: "The estimate named as the point. No reading the report declares licenses it at 1.4°C, and no line of the 2022 supplement dates the loss it names." },
    { w: "w5", word: "reached", when: "13 Oct 2025", src: "EX25", pages: [], q: OWN["EX-title"].text + " … " + OWN["EX-lede"].text,
      note: `To whom: “${OWN["EX-whom"].text}”; “${OWN["EX-agenda"].text}” The same release keeps the chance: “${OWN["EX-chance"].text}”` },
  ];
  const lad = document.getElementById("ladder");
  for (const L of LAD) {
    const li = document.createElement("li");
    li.innerHTML = `<div><div class="word ${L.w}">${esc(L.word)}</div><span class="when">${L.when}</span><span class="doc">${DOCN[L.src]}${L.pages && L.pages.length && L.pages[0] ? ", " + pg(L.pages) : ""}</span></div><div><blockquote>“${esc(L.q)}”</blockquote><div class="note">${esc(L.note)}</div></div>`;
    lad.appendChild(li);
  }

  // ---- the check (state 3): what state 2 claimed and what a second reading found, from data/check.json
  const CK = R.check;
  const cl = document.getElementById("checklist");
  for (const it of CK.items) {
    const li = document.createElement("li");
    li.dataset.id = it.id; li.dataset.verdict = it.verdict;
    li.innerHTML = `<div class="ck-h"><b class="cv cv-${it.verdict}">${it.verdict}</b>${it.weakest ? ' <span class="wk">the weakest claim</span>' : ""} <span class="note">${esc(it.where)}</span></div><div class="was">State 2: “${esc(it.claim)}”</div><div class="found">${esc(it.finding)}</div>`;
    cl.appendChild(li);
  }
  document.getElementById("ck-counts").textContent = `${CK.items.length} claims read again: ${CK.counts.held} held, ${CK.counts.corrected} corrected, ${CK.counts.added} added`;

  // ---- sources
  const srcs = document.getElementById("sources");
  for (const k of ["R25", "B26", "AM22", "AM22SM", "R23", "IPCC10", "EX25", "K25", "F75"]) {
    const d = R.docs[k], ck = R.checked_docs[k];
    const li = document.createElement("li");
    let h = d.sha256 ? ` <span class="h">sha256 ${d.sha256}</span>` : "";
    if (ck && ck.same === false) h += ` <span class="h">read again 17 December 2026, another copy served: sha256 ${ck.sha256}</span>`;
    if (ck && ck.same === null) h += ` <span class="h">read 17 December 2026: sha256 ${ck.sha256}</span>`;
    li.innerHTML = `${esc(d.cite)} — <a href="${esc(d.url)}">${esc(d.url)}</a>${d.copy ? ` (copy read: <a href="${esc(d.copy)}">${esc(d.copy)}</a>)` : ""}${h}`;
    srcs.appendChild(li);
  }
  for (const [f, label, file] of [[R.field, "study 104, state 1", "codes104.json"], [R.field2, "study 104, state 2", "codes104s2.json"], [R.field3, "check 105 (17 December 2026)", "codes105.json"]]) {
    const li = document.createElement("li");
    li.innerHTML = `The Field, ${label}, at commit ${f.commit.slice(0, 12)}: <a href="${esc(f.tree)}">${esc(f.tree)}</a> <span class="h">${file} sha256 ${f.sha256[file]}</span>`;
    srcs.appendChild(li);
  }
  document.getElementById("field-link").href = R.field.tree;
  document.getElementById("field2-link").href = R.field2.tree;
  document.getElementById("field3-link").href = R.field3.tree;
  document.getElementById("field4-link").href = R.field4.tree;
  for (const k of ["W46", "W50", "W120", "TC14"]) {
    const d = R.present.docs[k];
    const li = document.createElement("li");
    li.innerHTML = `${esc(d.cite)} — <a href="${esc(d.url)}">${esc(d.url)}</a>${d.read ? ` (read: <a href="${esc(d.read)}">${esc(d.read)}</a>)` : ""} <span class="h">read 18 December 2026: sha256 ${d.sha256}</span>`;
    srcs.appendChild(li);
  }
  {
    const li = document.createElement("li");
    li.innerHTML = `The Field, reading 106 and its paper (18 December 2026), at commit ${R.field4.commit.slice(0, 12)}: <a href="${esc(R.field4.tree)}">${esc(R.field4.tree)}</a> <span class="h">codes106.json sha256 ${R.field4.sha256["codes106.json"]}</span>`;
    srcs.appendChild(li);
  }

  // ---- VI, which part (state 4, the presentation)
  const PW = R.present.passages.reduce((o, x) => ((o[x.id] = x), o), {});
  const workCards = document.getElementById("wp-works");
  const WORKQ = { "46": ["W46-site", "W46-loss", "W46-model"], "50": ["W50-loss"], "120": ["W120-model", "W120-indirect", "W120-when"] };
  const WDOC = { "46": "W46", "50": "W50", "120": "W120" };
  for (const wk of R.field4.works) {
    const d = R.present.docs[WDOC[wk.ref]];
    const li = document.createElement("li");
    li.dataset.ref = wk.ref;
    const kind = wk.model ? "a model" : "a record";
    li.innerHTML = `<div class="wk-h"><b>(${esc(wk.ref)})</b> ${esc(d.cite.split(";")[0])} <span class="tag t-${wk.model ? "model" : "record"}">${kind}</span></div>` +
      `<div class="wk-w"><span class="note">where:</span> ${esc(wk.where)}</div>` +
      `<ul class="wq">${WORKQ[wk.ref].map((id) => `<li>“${esc(PW[id].text)}” <span class="pmeta">${PW[id].found ? "found again, 18 December" : "not found"}</span></li>`).join("")}</ul>` +
      `<div class="wk-why"><span class="note">the Field:</span> ${esc(wk.why)}</div>`;
    workCards.appendChild(li);
  }
  const st6 = { rule: "named", warm: "4" };
  const askRule = document.getElementById("ask-part");
  const askW6 = document.getElementById("ask-warm6");
  R.warming.forEach((m, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.dataset.warm = String(i); b.textContent = `${m.label} · ${fmt(m.value)}`;
    askW6.appendChild(b);
  });
  askRule.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { st6.rule = b.dataset.rule; render6(); } });
  askW6.addEventListener("click", (ev) => { const b = ev.target.closest("button"); if (b) { st6.warm = b.dataset.warm; render6(); } });
  const grid = document.getElementById("wp-grid");
  const PC = R.passages.filter((p) => p.place);
  const X6 = (t) => ((t - 0.7) / (2.0 - 0.7)) * 1000;
  for (const p of PC) {
    const row = document.createElement("div"); row.className = "wp-row"; row.dataset.id = p.id;
    row.innerHTML = `<div class="wp-q">“${esc(p.quote)}” <span class="pmeta">${esc(DOCN[p.doc] || p.doc)}${pg(p.pages) ? ", " + pg(p.pages) : ""} · names ${esc(p.place_words)}</span></div>`;
    for (const c of ["atelier", "field"]) {
      const cell = document.createElement("div"); cell.className = "wp-cell"; cell.dataset.coder = c;
      cell.innerHTML = `<p class="lh">${CODERN[c]}</p>`;
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "wp-band"); svg.setAttribute("viewBox", "0 0 1000 34"); svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `the part-lines behind this claim in ${CODERN[c]}, 0.7 to 2°C`);
      cell.appendChild(svg);
      const v = document.createElement("div"); v.className = "wp-v"; cell.appendChild(v);
      row.appendChild(cell);
    }
    grid.appendChild(row);
  }
  function render6() {
    for (const b of askRule.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.rule === st6.rule));
    for (const b of askW6.querySelectorAll("button")) b.setAttribute("aria-pressed", String(b.dataset.warm === st6.warm));
    const w = W[+st6.warm];
    for (const p of PC) {
      const row = grid.querySelector(`[data-id="${p.id}"]`);
      for (const c of ["atelier", "field"]) {
        const cell = row.querySelector(`[data-coder="${c}"]`);
        const v = R.which[p.id][`${st6.rule}|${c}|${st6.warm}`];
        cell.dataset.v = v;
        const where = st6.rule === "named" ? p.place : null;
        const svg = cell.querySelector("svg"); svg.innerHTML = "";
        el("line", { x1: 0, x2: 1000, y1: 17, y2: 17, class: "wp-axis" }, svg);
        el("line", { x1: X6(w), x2: X6(w), y1: 0, y2: 34, class: "wp-w" }, svg);
        const items = [];
        for (const l of LN[c].WAIS) {
          if (!l.pts.some((q) => q[1] === "part")) continue;
          const counts = !(where && l.place && !where.includes(l.place));
          for (const [val, sense, role] of l.pts) if (sense === "part") {
            const x = X6(Math.min(Math.max(val, 0.7), 2.0));
            const g = el("g", { class: "wp-m " + (counts ? "counts" : "elsewhere") + (val <= w + EPS ? " reached" : "") }, svg);
            const big = role === "hi" || role === "point" || role === "central";
            el("line", { x1: x, x2: x, y1: big ? 3 : 10, y2: big ? 31 : 24 }, g);
            const t = el("title", {}, g); t.textContent = `${l.id}: ${val}°C ${RN[role] || "point"}${l.place ? ", " + R.sector[l.place] : ", no part named"}${counts ? "" : ", another part for this claim"}`;
          }
          items.push(`<li class="${counts ? "counts" : "elsewhere"}">${esc(l.id)} ${esc(valuesOf(l))}${l.place ? " · " + esc(R.sector[l.place]) : " · no part named"}${counts ? "" : " · <b>another part for this claim</b>"}</li>`);
        }
        cell.querySelector(".wp-v").innerHTML = `<span class="vlabel v-${v}">${esc(LABEL[v])}</span><ul class="wp-l">${items.join("")}</ul>`;
      }
    }
    const d = R.differ_rule[st6.rule][+st6.warm];
    const say = document.getElementById("wp-say");
    say.dataset.agree = String(R.claims - d);
    say.innerHTML = `At ${fmt(w)}, ${st6.rule === "named" ? "a part read as the part the claim names" : "a part read as any part (state 3)"}: the two codings give the same verdict to <b>${R.claims - d}</b> of ${R.claims} claims.` +
      (d ? ` They part on the Amundsen sector’s denial: this work’s coding lets the interglacial line contradict it, the Field’s readers’ does not.` : " On none do they part.");
  }
  render6();
  for (const n of document.querySelectorAll("[data-f]")) n.textContent = String(R.facts[n.dataset.f]);

  // ---- render
  function render() {
    for (const b of document.querySelectorAll("#ask-reading button")) b.setAttribute("aria-pressed", String(b.dataset.reading === st.reading));
    for (const b of document.querySelectorAll("#ask-shape button")) b.setAttribute("aria-pressed", String(b.dataset.shape === st.shape));
    for (const b of document.querySelectorAll("#ask-coder button")) b.setAttribute("aria-pressed", String(b.dataset.coder === st.coder));
    document.getElementById("ask-shape").hidden = st.reading !== "chance";
    document.getElementById("ask-coder").hidden = st.reading !== "lines";
    document.getElementById("slot-none").hidden = st.reading === "chance" || st.reading === "lines";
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
    for (const e of R.elements) {
      drawRow(e);
      const det = rows[e.id].det;
      det.hidden = st.reading !== "lines";
      for (const d of det.querySelectorAll(".lst")) d.hidden = !(st.coder === "both" || st.coder === d.dataset.coder);
    }
    document.getElementById("legend").textContent = {
      rule: "Light: the rule says “possible”. Dark: it says “likely”. Dashed: past the top of the range, the rule has no further word.",
      chance: "Outline: the shape assumed between the bounds (drawn on the log scale). Filled: the chance that the point lies below the warming; the figure on the right is computed in degrees.",
      completion: "Dashed box: open, no completion settled. Solid bar: past the top, settled on every completion. Red mark: the central estimate, the completion the report’s indicatives use.",
      nopoint: "Ticks: a chance with no edge. The dark mark is the central estimate, which on this reading marks nothing in the system.",
      lines: `● a point or central value of the change the supplement defines · ○ a part of it · | a sign or another change · – it did not happen there · [ ] the lower or upper end of a cited interval · faint: a line with no value of its own, placed at the 2022 number it supports · dashed box: the judged range.${st.coder === "both" ? " Upper lane: this work’s coding; lower lane: the Field’s readers’." : ""} Marks at or below the warming turn red; values beyond the scale stand at its edge. Open a row for every line in its own words.`,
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
    const RDN = { rule: "a rule for words", chance: `a chance (${st.shape === "flat" ? "flat" : "peaked"})`, completion: "an unfinished word", nopoint: "no point at all", lines: `the lines it was cut from (${st.coder === "both" ? "both codings, a verdict only where they agree" : CODERN[st.coder]})` }[st.reading];
    const parts = [];
    const add = (k, txt) => { if (n[k]) parts.push(`<b data-k="${k}">${n[k]}</b> ${txt}`); };
    add("beyond", st.reading === "chance" ? "say more than the chance" : "say more than their rule allows");
    add("asfact", "write a chance as a fact");
    add("nopoint", "name a point this reading denies");
    add("completion", "are true only on a completion");
    add("varies", "depend on which warming counts");
    add("lines-own", "have a line of their own sense at or below");
    add("lines-all", "have every line of their own sense at or below");
    add("lines-modal", "have only a lower end of their own sense at or below, which says “may”, not more");
    add("lines-part", "hold only through a part");
    add("lines-other", "hold only through a sign or another change");
    add("lines-equivocal", "hold only through a part or a sign");
    add("lines-none", "have no line at or below");
    add("lines-against", "are denials a line of their own sense contradicts");
    add("lines-no", "are denials a line supports");
    add("lines-quiet", "are denials no line speaks to");
    add("coders-differ", "get different verdicts from the two codings");
    add("within", { rule: "say no more than their rule", chance: "say no more than the chance", completion: "", nopoint: "stand as a chance" }[st.reading] || "say no more");
    add("settled-true", "are settled true");
    add("settled-false", "are settled false");
    add("arith-true", "are true by arithmetic on a number");
    add("arith-false", "are false by arithmetic on a number");
    add("norange", "have no range to read them against");
    document.getElementById("count").innerHTML = `Read as ${RDN}, ${where}: of ${R.claims} claims, ${parts.join(", ")}.`;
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
