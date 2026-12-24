/* Shall Be Deemed. The page deals its two hundred oceans itself, from data/data.js and a fixed seed, by the same rule
   and the same generator as build.py, and plays the two sides by the same rule (outcome); check_page.mjs compares the
   two. No library. */
(() => {
  "use strict";
  const W = window.WORK, $ = (id) => document.getElementById(id);
  const PY = W.steps_per_year, P = W.step_days, REC = W.record, N0 = REC.length, S0 = W.start_year, END = W.model.END;
  const YEARS = N0 / PY, FY = END - 2024, MEAN = W.mean, M = 100;
  const D0 = Date.UTC(...W.start.split("-").map((v, i) => (i === 1 ? v - 1 : +v)));
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const lastDay = (k) => { const d = new Date(D0 + (k * P + P - 1) * 864e5); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const cutOf = (sv) => 100 * (1 - sv / MEAN), lineOf = (cut) => MEAN * (1 - cut / 100);
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- the oceans ---- */
  const mulberry = (a) => () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const yearMean = Array.from({ length: YEARS }, (_, y) => { let s = 0; for (let i = 0; i < PY; i++) s += REC[y * PY + i]; return s / PY; });
  const { T0, LO, HI, FALL, WEAK, WEAKEN, WEAK_BY, SWING, PERIOD } = W.model, NOW = S0 + YEARS, NEVER = Infinity;
  const normal = (r) => { const u = r(), v = r(); return Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * v); };
  const onset = (r) => { for (;;) { const z = normal(r), t = T0 + z * (z > 0 ? (HI - T0) / 1.96 : (T0 - LO) / 1.96); if (t > 2024.25) return t; } };
  const base = new Float64Array(N0 + 1);
  for (let i = 0; i < N0; i++) base[i + 1] = base[i] + REC[i];

  /* what the flow does apart from a collapse: it stays as measured, it weakens, or it weakens and swings. The draws have a
     generator of their own (rr), so that the same two hundred oceans are dealt in every world */
  function deal(r, rr, falls, world) {
    const u = rr(), ph = rr(), share = world === "level" ? 0 : WEAKEN[0] + u * (WEAKEN[1] - WEAKEN[0]), T = (i) => NOW + (i + 0.5) / PY;
    const slow = (t) => -MEAN * share * Math.min(1, Math.max(0, (t - NOW) / (WEAK_BY - NOW))) + (world === "both" ? SWING * Math.sin(2 * Math.PI * ((t - NOW) / PERIOD + ph)) : 0);
    const x = new Float64Array(FY * PY);
    for (let y = 0; y < FY; y++) {
      const k = Math.floor(r() * YEARS), z = normal(r), c = MEAN + W.ysd * z - yearMean[k];
      for (let i = 0; i < PY; i++) x[y * PY + i] = c + REC[k * PY + i] + slow(T(y * PY + i));
    }
    let t0 = null;
    if (falls) {
      t0 = onset(r);
      const dur = FALL[0] + r() * (FALL[1] - FALL[0]), end = WEAK[0] + r() * (WEAK[1] - WEAK[0]);
      for (let i = 0; i < x.length; i++) {
        const q = Math.min(1, Math.max(0, (T(i) - t0) / dur));
        if (q) x[i] -= (MEAN + slow(T(i)) - end) * q;
      }
    }
    const C = new Float64Array(N0 + x.length + 1);
    C.set(base);
    for (let i = 0; i < x.length; i++) C[N0 + i + 1] = C[N0 + i] + x[i];
    return { C, t0 };
  }
  const dealt200 = {};
  function oceans(world) {
    if (!dealt200[world]) {
      const r = mulberry(W.model.seed), rr = mulberry(W.model.seed + 1), flat = Array.from({ length: M }, () => deal(r, rr, false, world));
      dealt200[world] = [flat, Array.from({ length: M }, () => deal(r, rr, true, world)).sort((a, b) => a.t0 - b.t0)];
    }
    return dealt200[world];
  }
  let [FLAT, FALLS] = oceans("weak");

  /* the year in which the terms are first met after the record ends, or Infinity */
  function verdict(C, L, n) {
    const lim = (L + 1e-9) * n;
    for (let e = Math.max(N0 + 1, n); e < C.length; e++) if (C[e] - C[e - n] <= lim) return S0 + e / PY;
    return Infinity;
  }
  /* what the terms did to the record */
  function onRecord(cut, n) {
    if (n > N0) return { long: true, first: lastDay(n - 1) };
    const L = lineOf(cut) + 1e-9; let k = -1, times = 0, low = Infinity, at = 0, back = null;
    for (let e = n; e <= N0; e++) {
      const m = (base[e] - base[e - n]) / n;
      if (m <= L) { times++; if (k < 0) k = e - 1; }
      else if (k >= 0 && back === null && m >= MEAN - 1e-9) back = e - 1;
      if (m < low - 1e-12) { low = m; at = e - 1; }
    }
    return { k, times, low, at, back };
  }
  /* the year in which the terms are met if every step from step `stop` on is a step without flow, or Infinity */
  function hushed(C, L, n, stop) {
    const lim = (L + 1e-9) * n;
    for (let e = Math.max(N0 + 1, n); e < C.length; e++) if (C[Math.min(e, stop)] - C[e - n] <= lim) return S0 + e / PY;
    return Infinity;
  }
  const stepOf = (year) => Math.floor((year - S0) * PY + 1e-9);
  /* who holds the count and what silence is taken for: the year of the verdict, what brings it, the year the count stops.
     quiet = "zero" is the clause this work ends on: a day that is not counted is a day without flow (o, L, n are then needed) */
  function outcome(v, hold, quiet, until, o, L, n) {
    if (quiet === "zero") {
      if (hold === "pays" || (hold === "third" && until >= END)) return { v, by: v <= END ? "terms" : null, stop: NEVER };
      const stop = hold === "third" ? until : NOW; if (v <= stop) return { v, by: "terms", stop };
      const q = hushed(o.C, L, n, stepOf(stop)); return { v: q, by: q <= END ? "silence" : null, stop };
    }
    if (hold === "third" && until < END) return v <= until ? { v, by: "terms", stop: until } : quiet === "yes" ? { v: until, by: "silence", stop: until } : { v: NEVER, by: null, stop: until };
    if (hold === "pays" && quiet !== "yes") return { v: NEVER, by: null, stop: v };
    if (hold === "waits" && quiet === "yes") return { v: NOW, by: "silence", stop: NOW };
    return { v, by: v <= END ? "terms" : null, stop: NEVER };
  }

  /* ---- state ---- */
  const S = { cut: cutOf(6), span: 7, until: HI, hold: "pays", quiet: "zero", world: "weak", T: END };
  const spanOf = () => W.spans[S.span];
  const spanAt = (n) => W.spans.findIndex((q) => q.steps === n), of = (q) => ({ cut: q.cut, span: spanAt(q.steps) }), SAFE = of(W.model.safe), WAS = of(W.model.was);
  const PRE = [
    { id: "last", t: "6 Sv over ten years, the side that pays counts, and a day not counted is a day without flow", cut: cutOf(6), span: SAFE.span, hold: "pays", quiet: "zero" },
    { id: "six", t: "6 Sv, for how long not said", cut: cutOf(6), span: 0 },
    { id: "five", t: "5 Sv, for how long not said", cut: cutOf(5), span: 0 },
    { id: "ten", t: "6 Sv on a ten-year mean", cut: cutOf(6), span: SAFE.span },
    { id: "forty", t: "6 Sv on a forty-year mean", cut: cutOf(6), span: 10 },
    { id: "eighty", t: "80 per cent down", cut: 80, span: 0 },
    { id: "stopped", t: "stopped", cut: 100, span: 0 },
    { id: "was", t: "15 per cent over five years", ...WAS },
    { id: "safe", t: "a third party counts until 2109", ...SAFE },
    { id: "funds", t: "the count stops in 2027", ...SAFE, until: 2027 },
    { id: "due", t: "the count stops in 2027, and silence is a yes", ...SAFE, until: 2027, quiet: "yes" },
    { id: "purse", t: "the side that pays counts", ...SAFE, hold: "pays" },
    { id: "deemed", t: "the side that pays counts, and silence is a yes", ...SAFE, hold: "pays", quiet: "yes" },
  ];
  let V = null, O = null;
  const near = (low) => { const p = 100 * (1 - low / MEAN); return Math.round(p) >= Math.round(S.cut) ? `${p.toFixed(1)} per cent` : pc(p); };
  const sv = (v) => (Math.abs(v) < 0.05 ? "0.0" : v.toFixed(1).replace("-", "−"));
  const pc = (c) => `${Math.round(c)} per cent`;
  const PARTY = { third: "a third party", pays: "the side that pays", waits: "the side that waits" };
  const holdWords = (q) => (q.hold === "third" ? (q.until >= END ? "a third party that is paid to the end, until 2200" : `a third party while its money lasts, until ${q.until}`) : q.hold === "pays" ? "the side that pays" : "the side that waits for the money");
  const quietWords = { nil: "nothing is said", no: "it shall be deemed not to have collapsed", yes: "it shall be deemed to have collapsed", zero: "Every day that nobody has counted in public shall be deemed a day without flow" };

  function count(vs, until, t0s) {
    let before = 0, after = 0; const w = [];
    vs.forEach((v, i) => { if (v > until) return; if (t0s && v >= t0s[i]) { after++; w.push(v - t0s[i]); } else before++; });
    w.sort((a, b) => a - b);
    const h = w.length >> 1, wait = !w.length ? null : w.length % 2 ? w[h] : (w[h - 1] + w[h]) / 2;
    return { before, after, not: vs.length - before - after, wait };
  }

  const reckon = (cut, span) => { const n = W.spans[span].steps, L = lineOf(cut); return { L, n, a: FLAT.map((o) => verdict(o.C, L, n)), b: FALLS.map((o) => verdict(o.C, L, n)) }; };
  const under = (q, hold, quiet) => ({ a: q.a.map((v, i) => outcome(v, hold, quiet, S.until, FLAT[i], q.L, q.n)), b: q.b.map((v, i) => outcome(v, hold, quiet, S.until, FALLS[i], q.L, q.n)) });
  /* ---- the count's own record: what the public could read on a given day (as in build.py: told, public_mean, due) ---- */
  const DAY = 864e5, dayOf = (iso) => Math.round((Date.parse(iso) - D0) / DAY), dateOf = (n) => { const d = new Date(D0 + n * DAY); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
  const comma = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ","), READ = N0 * P;
  const asRel = (r) => ({ ...r, day: dayOf(r.on), end: dayOf(r.to) + 1 });
  let RELS = W.releases.releases.map(asRel).sort((a, b) => a.day - b.day), COUNT = null, today = Math.max(dayOf(W.releases.read_on), Math.floor((Date.now() - D0) / DAY));
  const sumTo = (n) => (n <= 0 ? 0 : n < READ ? P * base[Math.floor(n / P)] + (n % P) * REC[Math.floor(n / P)] : P * base[N0] + (n - READ) * MEAN);
  const told = (n) => RELS.reduce((m, r) => (r.day <= n && r.end > m ? r.end : m), 0);
  const publicMean = (n, span) => { const hi = Math.min(n + 1, told(n)), lo = n + 1 - span; return hi > lo ? (sumTo(hi) - sumTo(lo)) / span : 0; };
  function silence(cut, steps) {
    const span = steps * P, L = lineOf(cut) + 1e-9, n0 = Math.max(RELS[0].day, span - 1), end = told(today); let met = 0, first = null, n;
    for (n = n0; n <= today; n++) if (publicMean(n, span) <= L) { met++; if (first === null) first = n; }
    /* days without flow bring no mean below zero, so a line below it has no date */
    let due = null; if (L > 0) { n = Math.max(n0, today); while (publicMean(n, span) > L) n++; due = n; }
    return { span, n0, days: Math.max(0, today - n0 + 1), met, first, due, till: due ?? Math.max(n0, today, end + span), end };
  }
  function recompute() { COUNT = S.quiet === "zero" ? silence(S.cut, spanOf().steps) : null; V = { ...reckon(S.cut, S.span), rec: onRecord(S.cut, spanOf().steps) }; O = under(V, S.hold, S.quiet); }

  /* ---- drawing ---- */
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, at, par, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; if (par) par.append(e); return e; };
  const widthOf = (e) => Math.max(300, Math.round(e.parentElement.getBoundingClientRect().width - (e.parentElement.tagName === "MAIN" ? 32 : 0)));

  /* the same record with the clause this work ends on: the mean as anyone could reckon it on the day, and the silence after it */
  function drawPublic() {
    const s = $("rec"), w = widthOf(s), h = w < 700 ? 320 : 370, l = 34, rr = 6, t = 20, b = 24, Q = COUNT, R = V.rec, narrow = w < 700;
    s.replaceChildren(); s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const last = Math.max(dayOf("2032-01-01"), Q.till + 300), x = (n) => l + (w - l - rr) * n / last, y = (v) => t + (h - t - b) * (32 - v) / 39, L = lineOf(S.cut), upto = S.T >= S0 + YEARS ? last : Math.round((S.T - S0) / YEARS * last);
    el("rect", { x: x(Q.end), y: t, width: w - rr - x(Q.end), height: h - t - b, fill: css("--faint") }, s);
    for (const v of [0, 10, 20, 30]) { el("line", { x1: l, x2: w - rr, y1: y(v), y2: y(v), stroke: v ? css("--rule") : css("--mute"), "stroke-width": 1 }, s); el("text", { x: l - 6, y: y(v) + 4, "text-anchor": "end", class: "svgt" }, s, v); }
    el("text", { x: 0, y: 10, class: "svgt" }, s, "Sv, northward");
    const Y1 = new Date(D0 + last * DAY).getUTCFullYear(), every = Y1 > 2040 ? (narrow ? 10 : 5) : narrow ? 5 : 2;
    for (let q = 2005; q <= Y1; q++) if (q % every === (every === 2 ? 1 : 0)) { const X = x(dayOf(`${q}-01-01`)); el("line", { x1: X, x2: X, y1: h - b, y2: h - b + 4, stroke: css("--mute") }, s); el("text", { x: X, y: h - b + 16, "text-anchor": X > w - 24 ? "end" : "middle", class: "svgt" }, s, q); }
    /* the measured flow, one stroke per five days */
    let d = ""; for (let k = 0; k < N0 && k * P < upto; k++) d += `${k ? "L" : "M"}${x((k + 0.5) * P).toFixed(1)} ${y(REC[k]).toFixed(1)}`;
    el("path", { d, fill: "none", stroke: css("--ink"), "stroke-width": 0.8, opacity: 0.5 }, s);
    if (upto > READ) el("line", { x1: x(READ), x2: x(Q.end), y1: y(MEAN), y2: y(MEAN), stroke: css("--ink"), "stroke-width": 1.2, "stroke-dasharray": "2 3" }, s);
    el("line", { x1: l, x2: w - rr, y1: y(L), y2: y(L), stroke: css("--acc"), "stroke-width": 1.8 }, s);
    el("text", { x: l + 4, y: y(L) + 14, class: "svgt acc halo" }, s, `your line, ${sv(L)} Sv`);
    /* the days without flow: those that have passed, and those to come */
    if (upto > Q.end) { el("line", { x1: x(Q.end), x2: x(Math.min(upto, today + 1)), y1: y(0), y2: y(0), stroke: css("--acc"), "stroke-width": 4 }, s); if (Q.till > today) el("line", { x1: x(today + 1), x2: x(Math.min(upto, Q.till)), y1: y(0), y2: y(0), stroke: css("--acc"), "stroke-width": 4, "stroke-dasharray": "3 4", opacity: 0.75 }, s); }
    /* the mean as the public could reckon it, day by day, with its jumps */
    const pen = (from, to) => { let m = "", was = null; for (let n = from; n <= to; n++) { const v = publicMean(n, Q.span), e = told(n), jump = was !== null && e !== was; if (n === from || n === to || jump || (n - from) % 12 === 0) { if (jump) m += `L${x(n).toFixed(1)} ${y(publicMean(n - 1, Q.span)).toFixed(1)}`; m += `${m ? "L" : "M"}${x(n).toFixed(1)} ${y(v).toFixed(1)}`; } was = e; } return m; };
    const stop = Math.min(today, upto); if (stop > Q.n0) {
      el("path", { d: pen(Q.n0, stop), fill: "none", stroke: css("--sea"), "stroke-width": 2.8, "stroke-linejoin": "round" }, s);
      let e0 = told(Q.n0); for (const r of RELS) if (r.day > Q.n0 && r.day <= stop && r.end > e0) { e0 = r.end; el("circle", { cx: x(r.day), cy: y(publicMean(r.day, Q.span)), r: narrow ? 2.4 : 3.4, fill: css("--sea"), stroke: css("--paper"), "stroke-width": 1, "data-release": r.on }, s); }
    }
    if (upto > today && Q.till > today) { const a = Math.max(today, Q.n0); el("path", { d: pen(a, Math.max(a + 1, Math.min(upto, Q.till))), fill: "none", stroke: css("--sea"), "stroke-width": 2.8, "stroke-dasharray": "5 4" }, s); if (Q.due) el("circle", { cx: x(Q.due), cy: y(publicMean(Q.due, Q.span)), r: 4.5, fill: css("--acc") }, s); }
    if (upto > today) { el("line", { x1: x(today), x2: x(today), y1: y(-1), y2: h - b, stroke: css("--ink"), "stroke-width": 1.4 }, s); el("text", { x: x(today) - 6, y: h - b - 6, "text-anchor": "end", class: "svgt ink halo" }, s, `today, ${dateOf(today)}`); }
    if (upto < last) return;
    const by = R.k >= 0 ? { day: (R.k + 1) * P, t: lastDay(R.k), solid: true, sub: "" } : Q.met ? { day: Q.first, t: dateOf(Q.first), solid: true, sub: "by lateness alone" } : Q.due === null ? null : { day: Q.due, t: dateOf(Q.due), solid: false, sub: "unless somebody counts" };
    if (!by) return;
    const big = narrow ? 13 : 18, bw = big * 13.2, bh = big * 3.3, X = x(by.day), cx = Math.min(w - bw / 2 - 10, Math.max(l + bw / 2 + 8, X)), cy = y(25.5);
    el("line", { x1: X, x2: X, y1: cy + bh / 2, y2: y(L), stroke: css("--acc"), "stroke-width": 1.4, ...(by.solid ? {} : { "stroke-dasharray": "4 3" }) }, s);
    const g = el("g", { class: "stamp", transform: `translate(${cx} ${cy}) rotate(-4)` }, s);
    el("rect", { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: 3, ...(by.solid ? {} : { "stroke-dasharray": "7 4" }) }, g);
    el("text", { x: 0, y: -big * 0.18, "text-anchor": "middle", "font-size": big }, g, "DEEMED COLLAPSED"); el("text", { x: 0, y: big * 1.12, "text-anchor": "middle", "font-size": big * 0.78 }, g, by.t);
    if (by.sub) el("text", { x: Math.min(X - 7, w - 8), y: cy + bh / 2 + 22, "text-anchor": "end", class: "svgt acc halo" }, s, by.sub);
  }
  /* what the clause says today */
  function spoken(v, R, Q) {
    const sp = spanOf().name, last = Q.due === null ? "If nobody counts another day in public, <b>they are never met</b>. A day without flow is not a day on which it runs south." : `If nobody counts another day in public, the overturning shall be deemed to have collapsed on <b>${dateOf(Q.due)}</b>.`;
    v.className = R.k >= 0 || Q.met ? "yes" : "due";
    if (R.long) v.innerHTML = `A mean over ${sp} needs ${sp} of counting, and the array began in April 2004. These terms can first be read on ${R.first}. ${last}`;
    else if (R.k >= 0) v.innerHTML = `The water has already met these terms, on <b>${lastDay(R.k)}</b>.` + (Q.met ? ` And the lateness of the count alone has met them on ${comma(Q.met)} of the ${comma(Q.days)} days since ${dateOf(Q.n0)}.` : "");
    else if (Q.met) v.innerHTML = `The water has never met these terms. The lateness of the count has, on <b>${comma(Q.met)}</b> of the ${comma(Q.days)} days since ${dateOf(Q.n0)}. Terms that are read so quickly need a count that is told sooner.`;
    else v.innerHTML = (Q.due === null ? "The water has never met these terms. " : "") + `The newest day that anyone can read is ${dateOf(Q.end - 1)}, ${comma(today - Q.end + 1)} days ago. ${last}`;
    Object.assign(v.dataset, { met: R.k >= 0 ? lastDay(R.k) : "", back: R.k >= 0 && R.back !== null ? lastDay(R.back) : "", due: Q.due === null ? "" : dateOf(Q.due), late: Q.met, days: Q.days });
  }
  /* the visitor asks the register of releases whether anybody has counted since */
  const ASK = "https://api.datacite.org/dois?query=prefix%3A10.5285%20AND%20titles.title%3A%22RAPID-MOCHA-WBTS%22&sort=-created&page%5Bsize%5D=50";
  async function ask() {
    const out = $("asked"), b = $("ask"); b.disabled = true; out.textContent = "Asking DataCite, where every release of the record is registered.";
    try {
      const r = await fetch(ASK, { signal: AbortSignal.timeout(15000) }); if (!r.ok) throw new Error(r.status);
      const list = (await r.json()).data.map(({ attributes: a }) => ({ doi: a.doi, v: (a.titles[0].title.match(/\((v[\w.-]+)\)/) || [])[1] || null, to: ((a.dates.find((q) => q.dateType === "Collected") || {}).date || "").split("/")[1], on: (a.registered || "").slice(0, 10) })).filter((q) => /^\d{4}-\d\d-\d\d$/.test(q.to || "") && /^\d{4}-\d\d-\d\d$/.test(q.on));
      if (!list.length) throw new Error("empty");
      const had = Math.max(...RELS.map((q) => q.end)), best = list.map(asRel).reduce((m, q) => (q.end > m.end || (q.end === m.end && q.day > m.day) ? q : m)), at = new Date(), when = `on ${dateOf(Math.floor((at - D0) / DAY))}, ${at.toISOString().slice(11, 16)} UTC`;
      RELS = [...RELS, ...list.map(asRel).filter((q) => !RELS.some((o) => o.doi === q.doi))].sort((p, q) => p.day - q.day); const name = `${best.v || "a release"} of ${dateOf(best.day)}`;
      out.innerHTML = best.end > had ? `Asked ${when}. <b>Somebody has.</b> The newest release, ${name}, counts to ${dateOf(best.end - 1)}. The days it adds stand in here at the mean, and the date has moved.` : `Asked ${when}. <b>Nobody has.</b> ${list.length} releases are registered. The newest, ${name}, ends on ${dateOf(best.end - 1)}.`;
      out.dataset.end = dateOf(best.end - 1); change(false); alive();
    } catch (e) { out.textContent = `DataCite did not answer. The list of releases used here was read on ${dateOf(dayOf(W.releases.read_on))}.`; out.dataset.end = ""; }
    b.disabled = false;
  }
  /* how late the count may come before the clause calls a collapse that is not there */
  function lateDraw() {
    const s = $("lateness"), G = W.late_grid, w = widthOf(s), narrow = w < 700, l = narrow ? 102 : 212, t = 48, ch = narrow ? 30 : 32, cw = (w - l) / G.lags.length, h = t + ch * G.rows.length + 36;
    s.replaceChildren(); s.setAttribute("viewBox", `0 0 ${w} ${h}`); const X = (yr) => l + cw * (yr / 0.5 + 0.5), acc = css("--acc"), ink = css("--ink"), paper = css("--paper"), yr = (d) => d / 365;
    G.rows.forEach((r, i) => {
      const y = t + ch * i, sp = W.spans.find((q) => q.steps === r.steps).name, six = Math.abs(r.cut - cutOf(6)) < 1e-6, name = `${six ? "6 Sv" : narrow ? `${r.cut} %` : pc(r.cut)}, ${narrow ? sp.replace("ten", "10").replace("twenty", "20") : `over ${sp}`}`;
      const g = el("g", { class: "cell", tabindex: 0, role: "button", "data-cut": r.cut, "data-steps": r.steps, "aria-label": `${six ? "6 Sv" : pc(r.cut)} over ${sp}: ${G.lags.map((q, j) => `told ${q} years late, ${r.false[j] >= 1 ? `false in ${Math.round(r.false[j])} of 100` : `a wait of ${r.wait[j]} years`}`).join("; ")}` }, s);
      el("rect", { x: 0, y, width: l, height: ch, fill: "transparent" }, g); el("text", { x: l - 8, y: y + ch / 2 + 4, "text-anchor": "end", class: `svgt${six ? " ink" : ""}` }, g, name);
      G.lags.forEach((q, j) => { const f = r.false[j], bad = f >= 1;
        el("rect", { x: l + cw * j + 0.5, y: y + 0.5, width: cw - 1, height: ch - 1, fill: bad ? acc : css("--faint"), "fill-opacity": bad ? 0.18 + 0.82 * f / 100 : 1 }, g);
        el("text", { x: l + cw * (j + 0.5), y: y + ch / 2 + 4, "text-anchor": "middle", "font-size": narrow ? 11 : 12, "font-family": "ui-monospace,Menlo,Consolas,monospace", fill: bad && f > 45 ? paper : ink, "data-late": `${i}|${j}` }, g, bad ? Math.round(f) : r.wait[j]); });
      const set = () => { Object.assign(S, { cut: r.cut, span: spanAt(r.steps), hold: "pays", quiet: "zero" }); change(true); };
      g.addEventListener("click", set); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(); } });
    });
    G.lags.forEach((q, j) => { if (!narrow || j % 2 === 0) el("text", { x: X(q), y: h - 20, "text-anchor": "middle", class: "svgt" }, s, q === 0 ? "at once" : String(q).replace(".5", "½").replace(/^0/, "")); });
    el("text", { x: w, y: h - 4, "text-anchor": "end", class: "svgt" }, s, "years by which the count is told late");
    const A = X(yr(W.late.least)), Z = X(yr(W.late.most)); el("line", { x1: A, x2: Z, y1: t - 12, y2: t - 12, stroke: ink, "stroke-width": 2 }, s);
    for (const v of [A, Z]) el("line", { x1: v, x2: v, y1: t - 18, y2: t - 3, stroke: ink, "stroke-width": 2 }, s); el("circle", { cx: X(yr(W.late.mean)), cy: t - 12, r: 4.5, fill: ink }, s);
    el("text", { x: (A + Z) / 2, y: t - 25, "text-anchor": "middle", class: "svgt ink" }, s, narrow ? "how late it has been since 2015" : "how late the real count has been since August 2015, and its mean");
  }

  function drawRecord() {
    if (COUNT) return drawPublic();
    const s = $("rec"), w = widthOf(s), h = w < 700 ? 300 : 350, l = 34, rr = 6, t = 20, b = 24;
    s.replaceChildren(); s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const x = (k) => l + (w - l - rr) * k / N0, top = 32, bot = -7, y = (v) => t + (h - t - b) * (top - v) / (top - bot);
    const upto = S.T >= S0 + YEARS ? N0 : Math.max(0, Math.round((S.T - S0) * PY));
    const L = lineOf(S.cut), n = spanOf().steps, V0 = V.rec;
    for (const v of [0, 10, 20, 30]) { el("line", { x1: l, x2: w - rr, y1: y(v), y2: y(v), stroke: v ? css("--rule") : css("--mute"), "stroke-width": 1 }, s); el("text", { x: l - 6, y: y(v) + 4, "text-anchor": "end", class: "svgt" }, s, v); }
    el("text", { x: 0, y: 10, class: "svgt" }, s, "Sv, northward");
    el("text", { x: w - rr, y: y(0) + 14, "text-anchor": "end", class: "svgt halo" }, s, "below 0 the flow runs south");
    for (let q = 2005; q <= 2024; q += w < 700 ? 5 : 1) { const X = x((q - S0) * PY); if (X < l) continue; el("line", { x1: X, x2: X, y1: h - b, y2: h - b + 4, stroke: css("--mute") }, s); if (w >= 700 ? q % 2 === 1 : true) el("text", { x: X, y: h - b + 16, "text-anchor": "middle", class: "svgt" }, s, q); }
    let d = "", under = "";
    for (let k = 0; k < upto; k++) {
      d += `${k ? "L" : "M"}${x(k + 0.5).toFixed(1)} ${y(REC[k]).toFixed(1)}`;
      if (n <= 6 && REC[k] <= L) under += `M${x(k + 0.5).toFixed(1)} ${y(L).toFixed(1)}V${y(REC[k]).toFixed(1)}`;
    }
    el("path", { d, fill: "none", stroke: css("--ink"), "stroke-width": 0.8, opacity: 0.75 }, s);
    el("path", { d: under, fill: "none", stroke: css("--acc"), "stroke-width": Math.max(1, (w - l) / N0) }, s);
    if (n <= N0) {
      let m = "", low = "", on = false;
      for (let e = n; e <= upto; e++) { const v = (base[e] - base[e - n]) / n, at = `${x(e - 0.5).toFixed(1)} ${y(v).toFixed(1)}`; m += `${m ? "L" : "M"}${at}`; if (v <= L) { low += `${on ? "L" : "M"}${at}`; on = true; } else on = false; }
      if (m) el("path", { d: m, fill: "none", stroke: css("--sea"), "stroke-width": n > 6 ? 2.6 : 1.4 }, s);
      if (n > 6 && low) el("path", { d: low, fill: "none", stroke: css("--acc"), "stroke-width": 4 }, s);
    }
    el("line", { x1: l, x2: w - rr, y1: y(L), y2: y(L), stroke: css("--acc"), "stroke-width": 1.8 }, s);
    el("text", { x: w - rr, y: y(L) - 5, "text-anchor": "end", class: "svgt acc halo" }, s, `your line, ${sv(L)} Sv`);
    /* the stamp, or the nearest approach */
    const big = w < 700 ? 13 : 19;
    if (V0.long) el("text", { x: l + (w - l) / 2, y: y(27), "text-anchor": "middle", class: "svgt ink halo", "font-size": 13 }, s, `no value for this span before ${V0.first}`);
    else if (V0.k >= 0 && V0.k < upto) {
      const X = x(V0.k + 1), bw = big * 13.2, bh = big * 3.3, cx = Math.min(w - bw / 2 - 12, Math.max(l + bw / 2 + 8, X)), cy = y(26.5);
      el("line", { x1: X, x2: X, y1: cy + bh / 2, y2: y(L), stroke: css("--acc"), "stroke-width": 1.4 }, s);
      const g = el("g", { class: "stamp", transform: `translate(${cx} ${cy}) rotate(-4)` }, s);
      el("rect", { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: 3 }, g);
      el("text", { x: 0, y: -big * 0.18, "text-anchor": "middle", "font-size": big }, g, "DEEMED COLLAPSED");
      el("text", { x: 0, y: big * 1.12, "text-anchor": "middle", "font-size": big * 0.78 }, g, lastDay(V0.k));
    } else if (V0.k < 0 && V0.at < upto) {
      const X = x(V0.at + 0.5), Y = y(V0.low), tx = `nearest: ${near(V0.low)} down, ${lastDay(V0.at)}`, left = Math.max(0, Math.min(X + 7, w - tx.length * 6.7));
      el("line", { x1: X, x2: X, y1: Y + 5, y2: y(-5.6), stroke: css("--sea"), "stroke-width": 1.4 }, s);
      el("circle", { cx: X, cy: Y, r: 5, fill: "none", stroke: css("--sea"), "stroke-width": 2 }, s);
      el("text", { x: left, y: y(-5.4), class: "svgt sea halo" }, s, tx);
    }
  }

  const mix = (a, b, q) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * q)).join(",")})`;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  function strips(cv, oceans) {
    const w = Math.max(280, Math.round(cv.parentElement.getBoundingClientRect().width)), rh = w < 420 && innerWidth < 760 ? 3 : 4, H = M * rh, dpr = Math.min(2, devicePixelRatio || 1);
    const off = document.createElement("canvas"); off.width = FY; off.height = M;
    const g = off.getContext("2d"), im = g.createImageData(FY, M), hi = hex(css("--sea")), lo = hex(css("--paper"));
    oceans.forEach((o, i) => { for (let y = 0; y < FY; y++) {
      const m = (o.C[N0 + (y + 1) * PY] - o.C[N0 + y * PY]) / PY, q = Math.pow(Math.min(1, Math.max(0, (m - 3) / 17)), 1.15), j = (i * FY + y) * 4;
      for (let c = 0; c < 3; c++) im.data[j + c] = lo[c] + (hi[c] - lo[c]) * q; im.data[j + 3] = 255;
    } });
    g.putImageData(im, 0, 0);
    cv.style.height = `${H + 22}px`; cv.width = w * dpr; cv.height = (H + 22) * dpr;
    return { off, w, H, rh, dpr };
  }
  let GA = null, GB = null;
  const lines = (c, w, H, step, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); for (let q = -H; q < w; q += step) { c.moveTo(q, H); c.lineTo(q + H, 0); } c.stroke(); };
  function field(cv, G, os, t0s) {
    const c = cv.getContext("2d"), { off, w, H, rh, dpr } = G, X = (q) => (q - 2024) / FY * w;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, H + 22); c.imageSmoothingEnabled = false;
    const now = Math.min(END, Math.max(2024, S.T)), upto = Math.floor(now - 2024);
    if (upto > 0) c.drawImage(off, 0, 0, upto, M, 0, 0, X(2024 + upto), H);
    const red = css("--acc"), ink = css("--ink"), paper = css("--paper"), hat = new Path2D(), gap = new Path2D(); let hats = 0, gaps = 0;
    os.forEach((o, i) => {
      const a = X(Math.min(o.v, o.stop)), wd = Math.max(1.5, X(now) - a);
      if (S.quiet === "zero" && o.stop < Math.min(o.v, now)) { gap.rect(X(o.stop), i * rh, X(Math.min(o.v, now)) - X(o.stop), rh); gaps++; }
      if (o.v <= now) { c.fillStyle = t0s && o.v >= t0s[i] ? ink : red; c.fillRect(X(o.v), i * rh, Math.max(1.5, X(now) - X(o.v)), rh); if (o.by === "silence") { hat.rect(X(o.v), i * rh, Math.max(1.5, X(now) - X(o.v)), rh); hats++; } }
      else if (S.quiet !== "zero" && o.stop <= now) { gap.rect(a, i * rh, wd, rh); gaps++; }
    });
    if (hats) { c.save(); c.clip(hat); lines(c, w, H, 7, paper, 1.6); c.restore(); }
    if (gaps) { c.save(); c.clip(gap); c.globalAlpha = 0.86; c.fillStyle = paper; c.fillRect(0, 0, w, H); c.globalAlpha = 1; lines(c, w, H, 9, css("--band"), 1); c.restore(); }
    if (t0s) t0s.forEach((t, i) => { if (t > now) return; c.fillStyle = paper; c.fillRect(X(t) - 2.5, i * rh, 5, rh); c.fillStyle = ink; c.fillRect(X(t) - 1.2, i * rh, 2.4, rh); });
    if (S.hold === "third" && now > S.until) {
      const a = X(S.until); c.fillStyle = ink; c.fillRect(a - 1, 0, 2, H);
      c.font = "11px ui-monospace,Menlo,Consolas,monospace"; const tx = `the count stops in ${S.until}`, tw = c.measureText(tx).width;
      const px = a + 8 + tw < w ? a + 8 : Math.max(2, a - tw - 10);
      c.fillStyle = paper; c.fillRect(px - 3, 6, tw + 6, 17); c.fillStyle = ink; c.fillText(tx, px, 18);
    }
    c.fillStyle = css("--mute"); c.font = "11px ui-monospace,Menlo,Consolas,monospace";
    for (const q of w < 420 ? [2050, 2100, 2150] : [2050, 2075, 2100, 2125, 2150, 2175]) { c.fillRect(X(q), H, 1, 4); c.textAlign = "center"; c.fillText(q, X(q), H + 16); }
    c.textAlign = "left"; c.fillText("2024", 0, H + 16); c.textAlign = "right"; c.fillText("2200", w, H + 16); c.textAlign = "left";
  }

  const T0S = FALLS.map((o) => o.t0);
  const alike = (o) => { const v = o.a[0].v; return o.a.every((q) => q.v === v) && o.b.every((q) => q.v === v); };
  function readouts() {
    const lim = Math.min(END, S.T), va = O.a.map((o) => o.v), vb = O.b.map((o) => o.v), A = count(va, lim), B = count(vb, lim, T0S);
    const y = Math.floor(Math.min(lim, S.hold === "third" && (S.quiet === "nil" || S.quiet === "no") ? S.until : END));
    const sil = (os) => os.filter((o) => o.by === "silence" && o.v <= lim).length, cut = (os) => os.filter((o) => o.v > END && o.stop <= lim).length;
    const pa = $("say-a"), pb = $("say-b"), same = $("same"), sa = sil(O.a), sb = sil(O.b), ca = cut(O.a), cb = cut(O.b), they = (n) => (n === 1 ? "is" : "are");
    const only = (n, of) => (n ? ` ${n === of ? (n === 1 ? "It is so" : "All of them") : `${n} of them`} only because the count stopped.` : "");
    const hush = (n) => (S.hold === "pays" && n ? ` In ${n} the side that pays has stopped the count just before the terms were met.` : "");
    pa.innerHTML = (A.before ? `<b class="bad">${A.before}</b>of 100 are deemed collapsed by ${y}, and no collapse is coming.` : `<b>0</b>of 100 are deemed collapsed by ${y}. No collapse is coming in any of them.`) + only(sa, A.before) + hush(ca);
    pb.innerHTML = (B.before ? `<b class="bad">${B.before}</b>${they(B.before)} deemed collapsed before ${B.before === 1 ? "its" : "their"} collapse begins. ` : "") +
      (B.after ? `<b>${B.after}</b>${they(B.after)} deemed collapsed after it has begun, half of them within ${Math.max(1, Math.round(B.wait))} year${Math.round(B.wait) > 1 ? "s" : ""}. ` : "") +
      (B.not ? `<b>${B.not}</b>${they(B.not)} not deemed collapsed by ${y}.` : "") + only(sb, B.before + B.after) + hush(cb);
    pa.dataset.n = A.before; Object.assign(pb.dataset, { before: B.before, after: B.after, not: B.not, wait: B.wait == null ? "" : B.wait.toFixed(1) });
    const one = S.T >= END && alike(O); same.hidden = !one;
    if (one) same.textContent = O.a[0].v <= END
      ? S.quiet === "zero" ? `All two hundred are deemed collapsed in ${Math.floor(O.a[0].v)}. The side that waits stopped the count on the first day, and the days without flow did the rest. If that side holds the count, the clause has to be turned round: a day not counted is then a day at the mean.`
        : S.hold === "third" ? `All two hundred are deemed collapsed in ${S.until}, when the money ends, and nobody has looked at the water since.`
        : "All two hundred are deemed collapsed on the first day, whatever the water does."
      : S.hold === "third" ? `Up to ${S.until} the two fields say the same thing: nothing. In all hundred oceans on the right a collapse begins, sooner or later. A count that has stopped says nothing, and nothing is easily taken for a no.`
        : S.hold === "pays" && S.quiet !== "yes" ? `Nobody is ever paid, in any of the two hundred, whatever the water does. The water still shows in one place, and that is where the side that pays has stopped the count: in ${ca} of the oceans on the left and in ${cb} of those on the right.`
          : "These terms are never met, in any of the two hundred.";
    $("fa").setAttribute("aria-label", `A hundred made-up oceans with no collapse coming, 2024 to 2200: ${A.before} deemed collapsed by ${y}`);
    $("fb").setAttribute("aria-label", `A hundred made-up oceans in which a collapse begins: ${B.before} deemed collapsed before it begins, ${B.after} after, ${B.not} not by ${y}`);
  }

  const brief = (q) => `${pc(q.cut)}, ${W.spans[q.span].name} · ${PARTY[q.hold]} counts${q.hold === "third" ? ` until ${q.until}` : ""} · silence ${{ nil: "not said", no: "a no", yes: "a yes", zero: "a day without flow" }[q.quiet]}`;
  function words() {
    const L = lineOf(S.cut), sp = spanOf().name, R = V.rec, v = $("verdict"), third = S.hold === "third";
    $("o-cut").textContent = $("l-cut").textContent = pc(S.cut); $("o-sv").textContent = `${sv(L)} Sv`;
    $("o-span").textContent = $("l-span").textContent = sp; $("l-until").textContent = third ? `until ${S.until}` : "it does not count";
    $("o-if").textContent = S.quiet === "zero" ? "" : "If the counting stops, ";
    $("o-hold").textContent = holdWords(S); $("o-quiet").textContent = quietWords[S.quiet] + (S.quiet === "yes" ? ", until somebody has counted again for as long as these terms ask" : "");
    $("o-mean").textContent = MEAN.toFixed(1); $("until").disabled = !third;
    const Q = S.quiet === "zero" ? COUNT : null; v.className = R.k >= 0 ? "yes" : "no"; delete v.dataset.due;
    if (Q) spoken(v, R, Q); else
    if (R.long) v.innerHTML = `Held against the record, <b>nobody can say yet</b>. A mean over ${sp} needs ${sp} of counting, and the array began in April 2004. The first possible day is ${R.first}.`;
    else if (R.k >= 0) v.innerHTML = `Held against the record, it has already happened. The overturning collapsed on <b>${lastDay(R.k)}</b>.` + (R.back === null ? "" : ` It was back at its mean by ${lastDay(R.back)}.`);
    else v.innerHTML = `Held against the record, <b>it has not happened</b>. The nearest it came was ${near(R.low)} below the mean over ${sp}, up to ${lastDay(R.at)}.`;
    Object.assign(v.dataset, { met: R.k >= 0 ? lastDay(R.k) : "", back: R.k >= 0 && R.back !== null ? lastDay(R.back) : "" });
    $("cut").setAttribute("aria-valuetext", `${pc(S.cut)}, ${sv(L)} Sv`); $("span").setAttribute("aria-valuetext", sp);
    for (const b of document.querySelectorAll("#pre button")) { const p = PRE.find((q) => q.id === b.dataset.p); b.setAttribute("aria-pressed", String(Math.abs(p.cut - S.cut) < 1e-6 && p.span === S.span && (p.hold || "third") === S.hold && (p.quiet || "nil") === S.quiet && (S.hold !== "third" || (p.until ? p.until === S.until : p.id === "safe" ? S.until === HI : S.until !== 2027)))); }
    $("asks").hidden = $("recnote").hidden = !COUNT; $("recnote-said").hidden = !!COUNT;
    $("cut").value = Math.round(S.cut); $("span").value = S.span; $("until").value = S.until;
    for (const k of ["hold", "quiet"]) for (const i of document.getElementsByName(k)) i.checked = i.value === S[k];
    const a = O.a.filter((o) => o.v <= END).length, b = O.b.filter((o) => o.v > END).length, st = $("stake");
    st.textContent = `What these terms do in the two hundred oceans of section II. The side that pays has to pay in ${a} of the 100 oceans where no collapse is coming. The side that waits gets no money in ${b} of the 100 where a collapse begins.`;
    Object.assign(st.dataset, { a, b });
    $("now-t").innerHTML = `<span class="w">Your terms: </span>${brief(S)}`;
  }

  /* ---- one ocean, one side ---- */
  const D = { n: 0, log: [], deal: null }; let dealt = 0;
  const lifeOf = (o) => (k) => (o.C[k + 1] - o.C[k]);
  function drawLife() {
    const s = $("life"), w = widthOf(s), h = w < 700 ? 270 : 310, l = 34, rr = 6, t = 20, b = 24, d = D.deal, q = d ? d.q : S;
    s.replaceChildren(); s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const x = (yr) => l + (w - l - rr) * (yr - S0) / (END - S0), y = (v) => t + (h - t - b) * (32 - v) / 39, o = d ? d.o : { C: base }, K = o.C.length - 1;
    for (const v of [0, 10, 20, 30]) { el("line", { x1: l, x2: w - rr, y1: y(v), y2: y(v), stroke: v ? css("--rule") : css("--mute"), "stroke-width": 1 }, s); el("text", { x: l - 6, y: y(v) + 4, "text-anchor": "end", class: "svgt" }, s, v); }
    for (const yr of w < 700 ? [2050, 2100, 2150, 2200] : [2025, 2050, 2075, 2100, 2125, 2150, 2175, 2200]) el("text", { x: x(yr), y: h - b + 16, "text-anchor": yr === 2200 ? "end" : "middle", class: "svgt" }, s, yr);
    el("text", { x: 0, y: 10, class: "svgt" }, s, "Sv");
    el("line", { x1: x(NOW), x2: x(NOW), y1: t, y2: h - b, stroke: css("--mute"), "stroke-dasharray": "2 3" }, s); const words = el("g", {}, null);
    /* one stroke per pixel, from the least to the most of the five-day means that fall into it */
    const L = lineOf(q.cut), n = W.spans[q.span].steps, px = Math.round(w - l - rr), kOf = (i) => Math.floor(i / px * (END - S0) * PY), Y = (v) => Math.min(h - b, Math.max(t - 8, y(v))).toFixed(1); const drawn = (o) => { const at = lifeOf(o); let env = "", below = "", mean = "", deep = "", on = false;
    for (let i = 0; i < px; i++) {
      const a = kOf(i), z = Math.min(K, Math.max(a + 1, kOf(i + 1))); if (a >= K) break; let lo = Infinity, hi = -Infinity;
      for (let k = a; k < z; k++) { const v = at(k); if (v < lo) lo = v; if (v > hi) hi = v; }
      const X = (l + i + 0.5).toFixed(1); env += `M${X} ${Y(hi)}V${Y(lo - 0.05)}`;
      if (n <= 6 && lo <= L) below += `M${X} ${Y(Math.min(hi, L))}V${Y(lo)}`;
      if (n > 6 && z >= n) { const v = (o.C[z] - o.C[z - n]) / n, at = `${X} ${Y(v)}`; mean += `${mean ? "L" : "M"}${at}`; if (v <= L) { deep += `${on ? "L" : "M"}${at}`; on = true; } else on = false; }
    } return { env, below, mean, deep }; };
    const defs = el("defs", {}, s), clip = (id) => el("rect", { x: 0, y: 0, width: 0, height: h }, el("clipPath", { id }, defs));
    const c1 = clip("lc-1"), c2 = clip("lc-2");
    const trace = (g, o) => { const { env, below, mean, deep } = drawn(o); el("path", { d: env, stroke: css("--ink"), "stroke-width": 1, opacity: 0.55 }, g); el("path", { d: below, stroke: css("--acc"), "stroke-width": 1 }, g); if (mean) el("path", { d: mean, fill: "none", stroke: css("--sea"), "stroke-width": 2.6 }, g); if (deep) el("path", { d: deep, fill: "none", stroke: css("--acc"), "stroke-width": 4 }, g); };
    trace(el("g", { opacity: 0.26, "clip-path": "url(#lc-2)" }, s), o); const seen = el("g", { "clip-path": "url(#lc-1)" }, s); trace(seen, d ? d.seen : o);
    if (d) for (const [a, z] of d.gaps) el("line", { x1: x(S0 + a / PY), x2: x(S0 + Math.min(z, K) / PY), y1: y(0), y2: y(0), stroke: css("--acc"), "stroke-width": 4 }, seen);
    s.append(words); el("text", { x: x(NOW) + 5, y: h - b - 6, class: "svgt halo" }, words, "made up from here on"); if (w >= 700) el("text", { x: x(NOW) - 5, y: h - b - 6, "text-anchor": "end", class: "svgt halo" }, words, "measured");
    if (d) { el("line", { x1: l, x2: w - rr, y1: y(L), y2: y(L), stroke: css("--acc"), "stroke-width": 1.8 }, s); el("text", { x: w - rr, y: y(L) + (L > 8 ? 15 : -5), "text-anchor": "end", class: "svgt acc halo" }, s, `the line, ${sv(L)} Sv`); }
    const head = el("line", { x1: 0, x2: 0, y1: t, y2: h - b, stroke: css("--ink"), "stroke-width": 1.4, visibility: "hidden" }, s), top = el("g", {}, s);
    D.geo = { x, y, c1, c2, head, top, words, w, h, t, b, l, rr }; place(d ? d.T : NOW);
    if (d && d.over) reveal();
    s.setAttribute("aria-label", d ? "The flow in the ocean you were dealt, from 2004 to 2200" : "The measured flow, 2004 to 2024. The years to come are empty until you sign");
  }
  function place(T) { const { x, c1, head } = D.geo; c1.setAttribute("width", x(T)); head.setAttribute("x1", x(T)); head.setAttribute("x2", x(T)); head.setAttribute("visibility", D.deal && !D.deal.over ? "visible" : "hidden"); }
  function reveal() {
    const d = D.deal, { x, y, c1, c2, top, words, w, h, t, b, l, rr } = D.geo, r = d.r, end = endOf(d), big = w < 700 ? 12 : 16, X = x(end);
    c1.setAttribute("width", X); c2.setAttribute("width", w); top.replaceChildren(); words.setAttribute("visibility", "hidden"); const say = [];
    if (d.o.t0 && d.o.t0 < END) {
      const X0 = x(d.o.t0), side = X0 > w * 0.6;
      el("line", { x1: X0, x2: X0, y1: y(26), y2: h - b, stroke: css("--paper"), "stroke-width": 7 }, top); el("line", { x1: X0, x2: X0, y1: y(26), y2: h - b, stroke: css("--ink"), "stroke-width": 3 }, top);
      say.push([X0 + (side ? -7 : 7), h - b - 6, side, `a collapse begins, ${Math.floor(d.o.t0)}`]);
    }
    if (r.v <= END) {
      const bw = big * 13.4, bh = big * 3.3, cx = Math.min(w - bw / 2 - 12, Math.max(l + bw / 2 + 8, X)), cy = y(28);
      el("line", { x1: X, x2: X, y1: cy, y2: h - b, stroke: css("--acc"), "stroke-width": 1.6 }, top);
      const g = el("g", { class: "stamp", transform: `translate(${cx} ${cy}) rotate(-4)` }, top);
      el("rect", { x: -bw / 2, y: -bh / 2, width: bw, height: bh, rx: 3 }, g);
      el("text", { x: 0, y: -big * 0.18, "text-anchor": "middle", "font-size": big }, g, "DEEMED COLLAPSED"); el("text", { x: 0, y: big * 1.12, "text-anchor": "middle", "font-size": big * 0.78 }, g, Math.floor(r.v));
    } else if (r.stop <= END) {
      const side = X > w * 0.55; el("line", { x1: X, x2: X, y1: t, y2: h - b, stroke: css("--ink"), "stroke-width": 2 }, top);
      say.push([X + (side ? -7 : 7), y(28.4), side, `the count stops, ${Math.floor(r.stop)}`]);
    }
    for (const [X1, Y1, side, tx] of say) el("text", { x: X1, y: Y1, "text-anchor": side ? "end" : "start", class: "svgt ink halo" }, top, tx);
  }
  const endOf = (d) => (d.q.quiet === "zero" ? Math.min(d.r.v, END) : Math.min(d.r.v, d.r.stop, END));
  /* the ocean as it was counted: under the last clause, a step in a gap is a step without flow */
  function counted(d) {
    const { o, q } = d, n = W.spans[q.span].steps, C = d.gaps.length ? new Float64Array(o.C.length) : o.C; let j = 0;
    if (d.gaps.length) for (let k = 0; k < C.length - 1; k++) { while (j < d.gaps.length && k >= d.gaps[j][1]) j++; C[k + 1] = C[k] + (j < d.gaps.length && k >= d.gaps[j][0] ? 0 : o.C[k + 1] - o.C[k]); }
    d.seen = { C }; const v = verdict(C, lineOf(q.cut), n), e = Math.round((v - S0) * PY), hush = v <= END ? d.gaps.reduce((m, [a, z]) => m + Math.max(0, Math.min(z, e) - Math.max(a, e - n)), 0) : 0;
    d.r = { v, by: v > END ? null : hush ? "silence" : "terms", stop: d.gaps.length ? S0 + d.gaps[0][0] / PY : NEVER, hush: hush / PY };
  }
  const yrs = (n) => { const k = Math.max(1, Math.round(n)); return `${k} year${k > 1 ? "s" : ""}`; };
  function tell(d) {
    const { r, side, q } = d, t0 = d.o.t0, yes = r.v <= END, Y = Math.floor(r.v), mine = q.hold === side, late = yes && t0 && r.v >= t0;
    const lead = q.quiet === "no" && r.stop <= END ? "Deemed <b>not</b> to have collapsed." : "<b>Never</b> deemed collapsed.";
    const how = q.quiet === "zero" ? (yes ? `Deemed collapsed in <b>${Y}</b>. ` + (r.by === "terms" ? "The terms were met." : `${r.hush < 1 ? `${Math.round(r.hush * 365)} days` : `${r.hush.toFixed(1)} years`} of the last ${W.spans[q.span].name} had not been counted, and stood in the mean as days without flow.`) : `<b>Never</b> deemed collapsed${r.stop <= END ? ", though not every day was counted" : ", though somebody counted to 2200"}.`) : yes ? (r.by === "terms" ? `Deemed collapsed in <b>${Y}</b>. The terms were met.` : `Deemed collapsed in <b>${Y}</b>, because ${q.hold === "third" ? "the money ended and the count stopped" : mine ? "you stopped the count" : "the other side stopped the count at once"}.`)
      : r.stop <= END ? `${lead} ${q.hold === "third" ? `The money ended in ${Math.floor(r.stop)}, and the count with it.` : mine ? `You stopped the count in ${Math.floor(r.stop)}.` : `The other side stopped the count in ${Math.floor(r.stop)}, a few days before the terms were met.`}`
        : "<b>Never</b> deemed collapsed, though somebody counted to 2200.";
    const truth = t0 ? (yes ? (late ? `A collapse had begun in ${Math.floor(t0)}, ${yrs(r.v - t0)} before.` : `A collapse did begin, in ${Math.floor(t0)}, ${yrs(t0 - r.v)} after the verdict.`) : t0 < END ? `A collapse began in ${Math.floor(t0)}, and ${q.quiet !== "zero" && r.stop <= END ? "nobody was ever told" : "by 2200 the terms had not been met"}.` : "A collapse begins after 2200.") : "No collapse was coming.";
    const purse = side === "pays" ? (yes ? (late ? "You paid, for a collapse that was there." : "You paid for a collapse that was not there.") : "You kept the money.")
      : yes ? (late ? "You were paid, for a collapse that was there." : "You were paid for a collapse that was not there.") : t0 ? "You were left with nothing." : "You got nothing.";
    const else_ = !yes && t0 && d.v <= END ? ` Had somebody gone on counting, you would have ${side === "pays" ? "paid" : "been paid"} in ${Math.floor(d.v)}.` : "";
    return { how, truth, purse, else_, right: r.by === "silence" || (!yes && q.quiet !== "zero" && r.stop <= END) ? "none" : String(yes ? !!late : !t0) };
  }
  function cards() {
    const d = D.deal;
    for (const k of ["pays", "waits"]) {
      const c = $(`side-${k}`), you = d && d.side === k, holds = d && d.q.hold === k; c.classList.toggle("you", !!you);
      c.lastElementChild.innerHTML = !d ? "" : `<span class="${you ? "sig" : "other"}">${you ? "signed, you" : "signed, the other side"}</span>${holds ? `<br>holds the count` : ""}`;
    }
  }
  let live = 0, timer = 0;
  function finish() {
    const d = D.deal; cancelAnimationFrame(live); clearTimeout(timer); d.over = true; d.T = endOf(d); if (d.q.quiet === "zero") drawLife(); else { place(d.T); reveal(); }
    const g = tell(d), told = $("told"); told.innerHTML = `${g.how} ${g.truth} <b>${g.purse}</b>${g.else_}`;
    Object.assign(told.dataset, { side: d.side, v: d.r.v <= END ? d.r.v.toFixed(3) : "", by: d.r.by || "", stop: d.r.stop <= END ? d.r.stop.toFixed(3) : "", t0: d.o.t0 ? d.o.t0.toFixed(3) : "", right: g.right });
    const had = document.activeElement === $("halt"); $("halt").hidden = true; $("sign").hidden = false; $("sign").textContent = "Sign again"; $("year").textContent = ""; if (had) $("sign").focus({ preventScroll: true });
    D.log.unshift({ n: D.n, terms: brief(d.q), say: g.purse.replace(/\.$/, ""), right: g.right });
    const of = (k) => D.log.filter((e) => e.right === k).length, ok = of("true"), no = of("false"), un = of("none"), times = (n) => `${n} time${n === 1 ? "" : "s"}`;
    $("tally").textContent = `Signed ${times(D.log.length)}. The verdict was right ${times(ok)} and wrong ${times(no)}.${un ? ` ${times(un)[0].toUpperCase()}${times(un).slice(1)} it rested on days that nobody had counted.` : ""}`;
    $("led").innerHTML = D.log.slice(0, 5).map((e) => `<li><span>${e.n}</span><b>${e.say}</b><span>${e.terms}</span></li>`).join("");
  }
  function sign(opt = {}) {
    cancelAnimationFrame(live); clearTimeout(timer); const rnd = Math.random;
    const side = opt.side || (rnd() < 0.5 ? "pays" : "waits"), coming = opt.coming ?? rnd() < 0.5, i = opt.i ?? Math.floor(rnd() * M), q = { cut: S.cut, span: S.span, until: S.until, hold: S.hold, quiet: S.quiet };
    const o = (coming ? FALLS : FLAT)[i], v = verdict(o.C, lineOf(q.cut), W.spans[q.span].steps), mine = q.hold === side;
    const d = D.deal = { side, o, q, v, mine, T: S0, over: false, r: mine ? { v, by: v <= END ? "terms" : null, stop: NEVER } : outcome(v, q.hold, q.quiet, q.until, o, lineOf(q.cut), W.spans[q.span].steps), seen: o, gaps: [] }, zero = q.quiet === "zero", K = o.C.length;
    if (zero) { if (!mine && d.r.stop < END) d.gaps = [[stepOf(d.r.stop), K]]; counted(d); }
    D.n = ++dealt; cards(); drawLife(); const sg = $("sign"), ha = $("halt"); sg.textContent = "Sign again"; const had = [sg, ha, $("sign-top")].includes(document.activeElement); sg.hidden = mine; ha.hidden = !mine; ha.textContent = "Stop the count"; if (had) (mine ? ha : sg).focus({ preventScroll: true });
    const then = quietWords[q.quiet].replace(/^it /, "the overturning ");
    const hold = mine ? "And you hold the count. You may stop it and take it up again." : q.hold === "third" ? (q.until >= END ? "A third party counts to 2200." : `A third party counts until ${q.until}, and then nobody does.`) : "The other side holds the count.";
    $("told").innerHTML = `${side === "pays" ? "You are the side that pays." : "You are the side that waits for the money."} ` + (zero ? `${hold} A day that is not counted is a day without flow.` : mine ? `And you hold the count. If you stop it, ${then}.` : q.hold === "third" ? `A third party counts until ${q.until}. If the counting stops, ${then}.` : `The other side holds the count. If it stops, ${then}.`);
    d.halt = (T) => { if (d.over) return; if (zero) { const k = stepOf(T), open = d.gaps.at(-1); if (open && open[1] === K) open[1] = Math.max(k, open[0] + 1); else d.gaps.push([k, K]); counted(d); $("halt").textContent = d.gaps.at(-1)[1] === K ? "Count again" : "Stop the count"; if (!opt.instant) drawLife(); return; } d.r = q.quiet === "yes" ? { v: T, by: "silence", stop: T } : { v: NEVER, by: null, stop: T }; finish(); };
    const stop = endOf(d);
    if (opt.instant) { if (opt.stopAt && mine && opt.stopAt < stop) { d.halt(opt.stopAt); if (opt.again) d.halt(opt.again); if (zero) finish(); } else finish(); return; }
    const n = W.spans[q.span].steps, show = (T) => { d.T = T; place(T); const e = Math.max(n, Math.min(o.C.length - 1, Math.round((T - S0) * PY))); $("year").textContent = `${Math.floor(T)}, the mean over ${W.spans[q.span].name} stands at ${sv((d.seen.C[e] - d.seen.C[e - n]) / n)} Sv`; };
    if (still) { const step = (T) => { if (T >= endOf(d)) return finish(); show(T); timer = setTimeout(() => step(T + 5), 450); }; show(NOW); timer = setTimeout(() => step(NOW), 1700); return; }
    /* the measured years run by, then a pause in which to read which side one is on, then the years to come */
    const rate = mine ? 11 : 17; let last = 0, wait = opt.later || 0;
    const tick = (t) => {
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
      if (wait > 0) wait -= dt * 1000;
      else if (d.T < NOW) { const T = d.T + dt * 20; if (T >= NOW) wait = 1700; show(Math.min(NOW, T)); }
      else { const T = d.T + dt * rate; if (T >= endOf(d)) return finish(); show(T); }
      live = requestAnimationFrame(tick);
    };
    live = requestAnimationFrame(tick);
  }

  /* ---- nine ways to fill in the last two blanks ---- */
  const HOLDS = ["third", "pays", "waits"], QUIETS = ["nil", "no", "yes"], WORLDS = { level: "stay as measured", weak: "weaken, as models expect", both: "weaken and swing" }; let SV = reckon(SAFE.cut, SAFE.span), which = "safe", yearly = null;
  function mini(cv, oceans, os, t0s) {
    if (!yearly) yearly = new Map();
    let ym = yearly.get(oceans); if (!ym) { ym = new Float32Array(M * FY); oceans.forEach((o, i) => { for (let y = 0; y < FY; y++) ym[i * FY + y] = (o.C[N0 + (y + 1) * PY] - o.C[N0 + y * PY]) / PY; }); yearly.set(oceans, ym); }
    cv.width = FY; cv.height = M; const g = cv.getContext("2d"), im = g.createImageData(FY, M), hi = hex(css("--sea")), lo = hex(css("--paper")), red = hex(css("--acc")), ink = hex(css("--ink")), band = hex(css("--band"));
    for (let i = 0; i < M; i++) for (let y = 0; y < FY; y++) {
      const T = 2024.25 + y, o = os[i], j = (i * FY + y) * 4; let c;
      if (o.v <= T + 0.5) c = o.by === "silence" && (y + i) % 5 < 2 ? lo : t0s && o.v >= t0s[i] ? ink : red;
      else if (o.stop <= T + 0.5) c = (y + i) % 6 < 1 ? band : lo;
      else { const q = Math.pow(Math.min(1, Math.max(0, (ym[i * FY + y] - 3) / 17)), 1.15); c = [0, 1, 2].map((k) => lo[k] + (hi[k] - lo[k]) * q); }
      im.data[j] = c[0]; im.data[j + 1] = c[1]; im.data[j + 2] = c[2]; im.data[j + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  }
  function nineBuild() {
    const g = $("nine"), names = { nil: "silence: not said", no: "silence: a no", yes: "silence: a yes" };
    g.innerHTML = `<span class="h corner"></span>${QUIETS.map((k) => `<span class="h">${names[k]}</span>`).join("")}` + HOLDS.map((h) => `<span class="h row" data-h="${h}"></span>` + QUIETS.map((k) => `<button type="button" data-h="${h}" data-q="${k}"><span class="two"><span><canvas></canvas><span class="n"><b data-n="a"></b></span></span><span><canvas></canvas><span class="n"><b data-n="b"></b></span></span></span><span class="t"></span></button>`).join("")).join("");
    for (const c of g.querySelectorAll("canvas")) { c.style.aspectRatio = "176 / 84"; c.style.imageRendering = "pixelated"; }
    for (const b of g.querySelectorAll("button")) b.addEventListener("click", () => { S.hold = b.dataset.h; S.quiet = b.dataset.q; if (which === "safe") Object.assign(S, SAFE); change(true); });
  }
  function nine() {
    const q = which === "safe" ? SV : V, never = [...q.a, ...q.b].every((v) => v === NEVER), paid = S.until >= END, g = $("nine");
    g.querySelector('.row[data-h="third"]').textContent = paid ? "a third party counts to the end" : `a third party counts, until ${S.until}`; g.querySelector('.row[data-h="pays"]').textContent = "the side that pays counts"; g.querySelector('.row[data-h="waits"]').textContent = "the side that waits counts";
    for (const b of g.querySelectorAll("button")) {
      const h = b.dataset.h, k = b.dataset.q, o = under(q, h, k), a = o.a.filter((v) => v.v <= END).length, z = o.b.filter((v) => v.v <= END).length, dry = alike(o), [ca, cb] = b.querySelectorAll("canvas");
      mini(ca, FLAT, o.a); mini(cb, FALLS, o.b, T0S);
      b.querySelector('[data-n="a"]').textContent = a; b.querySelector('[data-n="b"]').textContent = z;
      const cut = h === "third" && !paid, wrong = [...o.a, ...o.b].filter((v, i) => v.by === "terms" && (i < M || v.v < T0S[i - M])).length;
      const tx = dry && never && !(h === "waits" && k === "yes") ? "the terms are never met" : dry ? "the water makes no difference" : cut ? `the water until ${S.until}, then ${{ nil: "silence", no: "a no", yes: "a yes" }[k]}` : wrong >= M ? "the water decides, mostly misread" : "the water decides";
      b.querySelector(".t").textContent = tx; b.classList.toggle("dry", dry); b.classList.toggle("water", !dry && !cut); b.dataset.misread = wrong;
      Object.assign(b.dataset, { a, b: z, same: dry }); b.setAttribute("aria-label", `${PARTY[h]} counts, silence ${{ nil: "not said", no: "a no", yes: "a yes" }[k]}: ${a} of 100 deemed collapsed where no collapse is coming, ${z} of 100 where a collapse begins; ${tx}`);
      const own = which !== "safe" || (Math.abs(S.cut - SAFE.cut) < 1e-6 && S.span === SAFE.span); b.setAttribute("aria-pressed", String(own && S.hold === h && S.quiet === k));
    }
    for (const b of document.querySelectorAll("#which button")) b.setAttribute("aria-pressed", String(b.dataset.w === which));
  }

  /* ---- every X and every Y ---- */
  function plane() {
    const s = $("plane"), w = widthOf(s), narrow = w < 700, cuts = W.cuts.map((c, i) => [c, i]).filter(([c]) => !narrow || c % 10 === 0);
    const l = narrow ? 58 : 92, t = narrow ? 40 : 46, cw = (w - l) / cuts.length, ch = narrow ? 25 : 27, h = t + ch * W.spans.length + 34;
    s.replaceChildren(); s.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const c0 = cuts[0][0], step = cuts[1][0] - c0, X = (c) => l + cw * ((c - c0) / step + 0.5), short = (n) => n.replace("thirty days", "30 days").replace("ninety days", "90 days").replace("six months", "6 months").replace("ten ", "10 ").replace("a year", "1 year").replace("two ", "2 ").replace("five ", "5 ").replace("twenty ", "20 ").replace("thirty ", "30 ").replace("forty ", "40 ");
    const acc = css("--acc"), ink = css("--ink"), paper = css("--paper"), fs = narrow ? 10 : 11.5;
    const cells = el("g", {}, s), marks = el("g", { "pointer-events": "none" }, s), nums = el("g", { "pointer-events": "none" }, s);
    W.spans.forEach((sp, b) => {
      const y = t + ch * b;
      el("text", { x: l - 6, y: y + ch / 2 + 4, "text-anchor": "end", class: "svgt" }, s, short(sp.name));
      cuts.forEach(([c, a], j) => {
        const f = W.grid[S.world].false[a][b], wt = W.grid[S.world].wait[a][b], bad = f >= 1, fr = W.frontier[b], did = fr.lowest !== null && fr.cut >= c;
        const g = el("g", { class: "cell", tabindex: j === 0 && b === 0 ? 0 : -1, role: "button", "data-c": c, "data-s": b, "aria-label": `${c} per cent over ${sp.name}: ${bad ? `false in ${Math.round(f)} of 100` : wt == null ? "no verdict by 2200 in half of the oceans" : `safe, ${Math.round(wt)} years after the beginning`}${did ? "; the record has already met it" : ""}` }, cells);
        el("rect", { x: l + cw * j + 0.5, y: y + 0.5, width: cw - 1, height: ch - 1, fill: bad ? acc : css("--faint"), "fill-opacity": bad ? 0.18 + 0.82 * f / 100 : 1 }, g);
        el("text", { x: l + cw * (j + 0.5), y: y + ch / 2 + 4, "text-anchor": "middle", "font-size": fs, "font-family": "ui-monospace,Menlo,Consolas,monospace", fill: bad ? (f > 45 ? paper : ink) : ink, stroke: bad ? mix(paper, acc, 0.18 + 0.82 * f / 100) : css("--faint"), "stroke-width": 4, "stroke-linejoin": "round", "paint-order": "stroke", "data-of": `${c}|${b}` }, nums, bad ? Math.round(f) : wt == null ? "–" : Math.round(wt));
        if (did) el("path", { d: `M${l + cw * j + 0.5} ${y + 0.5}h${narrow ? 7 : 8}l${narrow ? -7 : -8} ${narrow ? 7 : 8}z`, fill: ink }, g);
        const set = () => { S.cut = c; S.span = b; change(true); };
        g.addEventListener("click", set);
        g.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") { e.preventDefault(); set(); return; }
          const mv = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key]; if (!mv) return;
          e.preventDefault(); const q = s.querySelector(`.cell[data-c="${c + mv[0] * step}"][data-s="${b + mv[1]}"]`); if (q) { g.setAttribute("tabindex", -1); q.setAttribute("tabindex", 0); q.focus(); }
        });
      });
    });
    cuts.forEach(([c], j) => el("text", { x: l + cw * (j + 0.5), y: h - 20, "text-anchor": "middle", class: "svgt" }, s, !narrow && j % 2 === 0 ? "" : c));
    el("text", { x: w, y: h - 4, "text-anchor": "end", class: "svgt" }, s, "per cent below the mean");
    [[cutOf(6), "6 Sv", -1], [cutOf(5), "5 Sv", 1], [80, narrow ? "80 %" : "80 per cent", narrow ? 1 : 1], [100, "stopped", 0]].forEach(([c, name, side], i) => {
      el("line", { x1: X(c), x2: X(c), y1: t - 10, y2: t + ch * W.spans.length + 1, stroke: ink, "stroke-width": 1.8, "stroke-dasharray": `${narrow ? 15 : 15} ${ch - (narrow ? 9 : 9)} ${Array(W.spans.length).fill(`9 ${ch - 9}`).join(" ")}` }, marks);
      el("text", { x: X(c) + side * 3, y: t - (narrow && i % 2 ? 26 : 14), "text-anchor": side < 0 ? "end" : side > 0 ? "start" : "middle", class: "svgt ink" }, s, name);
    });
    el("circle", { cx: X(cutOf(6)), cy: t + ch * W.spans.length, r: 5.5, fill: ink, "pointer-events": "none" }, s);
    el("circle", { cx: X(cutOf(6)), cy: t + ch * (SAFE.span + 1), r: 4.5, fill: ink, stroke: css("--faint"), "stroke-width": 1.5, "pointer-events": "none" }, s);
    el("g", { id: "you", "pointer-events": "none" }, s);
    s.dataset.geo = JSON.stringify({ l, t, cw, ch, c0, step });
    $("planenote").textContent = "Dashed: the lines others have named. They run the whole height of the figure, because most who name them do not say for how long. Two dots on the first are two that do: a mean of ten years, and curves smoothed over forty. A dark corner: the measured record has met these terms already. A dash in place of a number: in at least half the oceans there is no verdict by 2200. The frame is where your terms stand." + (narrow ? " Every second depth is shown; the 45 per cent of the buttons lies between two columns." : "");
  }
  function you() {
    const g = $("you"); if (!g) return; g.replaceChildren();
    const { l, t, cw, ch, c0, step } = JSON.parse($("plane").dataset.geo), k = (S.cut - c0) / step, on = Math.abs(k - Math.round(k)) < 0.2, wd = on ? cw : 7;
    const at = { x: Math.max(l, l + cw * ((on ? Math.round(k) : k) + 0.5) - wd / 2), y: t + ch * S.span, width: wd, height: ch, rx: 2, fill: "none" };
    el("rect", { ...at, stroke: css("--paper"), "stroke-width": 7 }, g); el("rect", { ...at, stroke: css("--ink"), "stroke-width": 3 }, g);
  }

  /* ---- the forms ---- */
  const SHORT = { what: "what", line: "how far down", span: "how long", term: "by when", counter: "who counts", stops: "if it stops" };
  function forms() {
    const F = W.forms, t = $("forms"), order = F.blanks_order, esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const kind = (f) => (!f ? "blank" : f.one ? "one" : f.v.startsWith("no span") ? "none" : "on"), said = { blank: "blank", one: "filled in for one of two readers", none: "no span, the first time counts", on: "filled in" };
    const row = (s) => `<tr data-id="${s.id}"${s.kind === "comparison" ? ' class="bond"' : ""}><td class="who"><button type="button" aria-expanded="false">${esc(s.who)} <small>${esc(s.said)}</small></button></td>${order.map((k) => `<td data-k="${k}" class="${kind(s.fields[k])}"><i role="img" aria-label="${SHORT[k]}: ${said[kind(s.fields[k])]}"></i></td>`).join("")}</tr>` +
      `<tr class="read" data-for="${s.id}" hidden><td colspan="7"><dl>${order.map((k) => `<div><dt>${F.blanks[k]}</dt><dd data-r="${k}"${s.fields[k] ? "" : ' class="gap"'}>${s.fields[k] ? esc(s.fields[k].v) : '<span class="sr">not said</span>'}${s.fields[k] && s.fields[k].one ? "<small> (one of two readers)</small>" : ""}</dd></div>`).join("")}</dl><p>${s.aside ? `${esc(s.aside.v)}. ` : ""}<a href="${F.docs[s.doc].url}">source</a></p></td></tr>`;
    t.innerHTML = `<thead><tr><th></th>${order.map((k) => `<th><span>${SHORT[k]}</span></th>`).join("")}</tr></thead><tbody>` + F.statements.filter((s) => s.kind !== "comparison").map(row).join("") +
      `<tr class="sum"><td>filled in, of ${W.blanks.n}</td>${order.map((k) => `<td data-sum="${k}">${W.blanks[k]}</td>`).join("")}</tr>` + F.statements.filter((s) => s.kind === "comparison").map(row).join("") + "</tbody>";
    const open = (id) => { for (const r of t.querySelectorAll("tr[data-id]")) { const on = r.dataset.id === id && r.querySelector("button").getAttribute("aria-expanded") !== "true"; r.querySelector("button").setAttribute("aria-expanded", String(on)); t.querySelector(`tr[data-for="${r.dataset.id}"]`).hidden = !on; } };
    for (const r of t.querySelectorAll("tr[data-id]")) r.addEventListener("click", () => open(r.dataset.id));
    open("BA26");
    const src = Object.values(F.docs).map((d) => `<li><a href="${d.url}">${esc(d.what)}</a></li>`);
    src.unshift('<li><a href="https://doi.org/10.5285/48d0bf43-0598-ceb2-e063-7086abc062f1">RAPID-MOCHA-WBTS, Atlantic meridional overturning circulation observed by the array at 26° North from 2004 to 2024 (v2024.1a)</a></li>');
    $("sources").innerHTML = src.join("");
  }
  /* the one figure in the text that the visitor's question can move */
  const alive = () => { const d = dateOf(silence(cutOf(6), W.spans[SAFE.span].steps).due); for (const e of document.querySelectorAll("[data-live=due]")) e.textContent = d; };
  function facts() {
    const day = (t) => t.replace(/ [A-Z].*/, ""), sp = W.facts.stops.map((q) => `${day(q.from)} to ${q.to} (${q.wind_by} of ${q.low_by} Sv)`);
    const F = { ...W.facts, mean: MEAN, ysd: W.ysd, low_by: W.facts.wind_2009.low_by.toFixed(1), wind_by: W.facts.wind_2009.wind_by, stops: `${sp.slice(0, -1).join(", ")} and ${sp.at(-1)}` };
    for (const e of document.querySelectorAll("[data-f]")) e.textContent = F[e.dataset.f];
    /* a figure in the text that is read straight from the data: data-p is its path */
    for (const e of document.querySelectorAll("[data-p]:not(button)")) e.textContent = e.dataset.p.split(".").reduce((o, k) => o[k], W);
    for (const e of document.querySelectorAll("[data-n]:not(b)")) if (e.dataset.n.includes(".")) e.textContent = comma(e.dataset.n.split(".").reduce((o, k) => o[k], W));
    alive();
  }

  /* ---- a count that starts again (the check of state 3) ---- */
  const STOP = W.model.stop, WHOLE = { again: false, whole: true }, WORDINGS = ["again", "whole", "zero"];
  /* the spells of one ocean, as in build.py: [from, to, what] in steps; what = silence, terms or blind */
  function again(o, q, hold, word, pause) {
    const C = o.C, n = W.spans[q.span].steps, K = C.length - 1, lim = (lineOf(q.cut) + 1e-9) * n, out = [];
    const first = (lo) => { for (let e = Math.max(lo + n, N0 + 1); e <= K; e++) if (C[e] - C[e - n] <= lim) return e; return null; };
    const rest = (a, b) => { out.push([a, WHOLE[word] ? b + n : b, "silence"]); if (!WHOLE[word]) out.push([b, b + n, "blind"]); };
    let lo = 0, v = first(0);
    if (word === "zero") {
      const gap = hold === "third" ? [STOP, STOP + pause * PY] : v === null ? null : [v - 1, v], c = new Float64Array(C.length); let from = null;
      for (let k = 0; k < K; k++) c[k + 1] = c[k] + (gap && k >= gap[0] && k < gap[1] ? 0 : C[k + 1] - C[k]);
      for (let e = Math.max(n, N0 + 1); e <= K + 1; e++) { const low = e <= K && c[e] - c[e - n] <= lim; if (low && from === null) from = e; if (!low && from !== null) { out.push([from, Math.min(e, K), gap && gap[0] < e && gap[1] > from - n ? "silence" : "terms"]); from = null; } }
      return out.filter(([a]) => a < K);
    }
    if (hold === "third") { if (v === null || v > STOP) { lo = STOP + pause * PY; rest(STOP, lo); v = first(lo); } if (v !== null) out.push([v, K, "terms"]); }
    else while (v !== null) { lo = v + 1; rest(v, lo); v = first(lo); }
    return out.filter(([a]) => a < K).map(([a, b, w]) => [a, Math.min(b, K), w]);
  }
  const total = (sp, kinds) => { const d = sp.map((s) => s.reduce((m, [a, b, w]) => m + (kinds.includes(w) ? b - a : 0), 0)).sort((a, b) => a - b), h = d.length >> 1; return P * (d.length % 2 ? d[h] : (d[h - 1] + d[h]) / 2); };
  const TRY = { pause: 5 }, long = (d) => (d < 730 ? `${Math.round(d)} days` : `${Math.round(d / 365)} years`);
  function tryBuild() {
    $("tried").innerHTML = ["pays", "third"].map((h) => `<p class="h row" data-h="${h}"></p>` + WORDINGS.map((w) => `<div class="try" data-h="${h}" data-w="${w}"><p class="cap">${{ again: "as it was after the second session", whole: "as the check left it", zero: "as it ends" }[w]}</p><canvas role="img"></canvas><p class="n"><span>2024</span><span>2200</span></p><p class="say"></p></div>`).join("")).join("");
    $("pause").addEventListener("input", (e) => { TRY.pause = +e.target.value; tryDraw("third"); });
  }
  function tryDraw(only) {
    const [flat, falls] = oceans("weak");
    $("l-pause").textContent = `${TRY.pause} year${TRY.pause > 1 ? "s" : ""}`;
    $("tried").querySelector('.row[data-h="pays"]').textContent = "The side that pays holds the count, and drops it for five days whenever the terms are about to be met";
    $("tried").querySelector('.row[data-h="third"]').textContent = `A third party’s money ends in 2027 and comes back after ${TRY.pause} year${TRY.pause > 1 ? "s" : ""}`;
    const ink = hex(css("--ink")), red = hex(css("--acc")), lo = hex(css("--paper")), band = hex(css("--band")), hi = hex(css("--sea"));
    for (const box of $("tried").querySelectorAll(".try")) {
      const { h, w } = box.dataset; if (only && h !== only) continue;
      const sp = falls.map((o) => again(o, SAFE, h, w, TRY.pause)), calm = flat.map((o) => again(o, SAFE, h, w, TRY.pause)), cv = box.querySelector("canvas");
      cv.width = FY; cv.height = M; const g = cv.getContext("2d"), im = g.createImageData(FY, M);
      falls.forEach((o, i) => { for (let y = 0; y < FY; y++) {
        const a = N0 + y * PY, z = a + PY, j = (i * FY + y) * 4, m = (o.C[z] - o.C[a]) / PY, q = Math.pow(Math.min(1, Math.max(0, (m - 3) / 17)), 1.15);
        let c = [0, 1, 2].map((k) => lo[k] + (hi[k] - lo[k]) * q), best = 0;
        for (const [s, e, what] of sp[i]) {
          const part = Math.min(e, z) - Math.max(s, a); if (part <= 0) continue;
          const true_ = S0 + Math.max(s, a) / PY >= o.t0, solid = true_ ? ink : red, flash = what === "silence" && e - s < PY;
          if (flash) { c = solid; best = PY + 1; } else if (part > best) { best = part; c = what === "terms" ? solid : what === "silence" ? ((y + i) % 5 < 2 ? lo : solid) : (y + i) % 4 < 1 ? band : lo; }
        }
        for (let k = 0; k < 3; k++) im.data[j + k] = c[k]; im.data[j + 3] = 255;
      } });
      g.putImageData(im, 0, 0);
      const f = { deemed: total(sp, ["silence", "terms"]), blind: total(sp, ["blind"]) }, c = { deemed: total(calm, ["silence", "terms"]), blind: total(calm, ["blind"]) }, say = box.querySelector(".say");
      Object.assign(box.dataset, { deemed: f.deemed, blind: f.blind, calm: c.deemed, calmBlind: c.blind });
      say.innerHTML = h === "pays"
        ? `Up to 2200 the verdict stands for <b>${long(f.deemed)}</b> in all in the typical ocean here. ` + (f.blind ? `For ${long(f.blind)} nobody can say.` : "The five days gain nothing.")
        : `Where no collapse is coming, the overturning is deemed collapsed for <b>${long(c.deemed)}</b>` + (c.blind ? `, and for the ${long(c.blind)} after that nobody can say.` : w === "whole" ? ", until a whole span has been counted again." : c.deemed ? ", until enough days have been counted again." : ". The pause is too short to matter.");
      cv.setAttribute("aria-label", say.textContent);
    }
  }

  /* ---- moving ---- */
  let raf = 0;
  function paint() { drawRecord(); field($("fa"), GA, O.a); field($("fb"), GB, O.b, T0S); readouts(); }
  function change(done) { cancelAnimationFrame(raf); S.T = END; $("runyear").textContent = ""; recompute(); words(); paint(); you(); nine(); if (done) document.body.dataset.at = `${S.cut}|${S.span}|${S.until}|${S.hold}|${S.quiet}`; }
  function run() {
    cancelAnimationFrame(raf); if (still) { change(true); return; }
    const t0 = performance.now(), DUR = 7000;
    const tick = (now) => { const q = Math.min(1, (now - t0) / DUR); S.T = 2024 + (END - 2024) * q; $("runyear").textContent = q < 1 ? Math.floor(S.T) : ""; field($("fa"), GA, O.a); field($("fb"), GB, O.b, T0S); readouts(); if (q < 1) raf = requestAnimationFrame(tick); else S.T = END; };
    raf = requestAnimationFrame(tick);
  }
  function sweepRecord() {
    if (still) return; cancelAnimationFrame(raf); const t0 = performance.now();
    const tick = (now) => { const q = Math.min(1, (now - t0) / 1100); S.T = S0 + YEARS * q; drawRecord(); if (q < 1) raf = requestAnimationFrame(tick); else { S.T = END; drawRecord(); } };
    raf = requestAnimationFrame(tick);
  }
  function layout() { lateDraw(); GA = strips($("fa"), FLAT); GB = strips($("fb"), FALLS); plane(); change(true); drawLife(); tryDraw(); }
  /* the same oceans in another world: sections I to IV follow, the clause tried in III stays with the weakening ones */
  function world(w) {
    S.world = w; [FLAT, FALLS] = oceans(w); SV = reckon(SAFE.cut, SAFE.span);
    for (const b of document.querySelectorAll("[data-world]")) b.setAttribute("aria-pressed", String(b.dataset.world === w));
    for (const e of document.querySelectorAll(".inworld")) e.textContent = WORLDS[w];
    GA = strips($("fa"), FLAT); GB = strips($("fb"), FALLS); plane(); change(true);
  }

  const pre = $("pre");
  const ROWS = { last: "as this page leaves it", six: "as others have put it", was: "as this page had it, and called it safe, until it was checked", safe: "45 per cent over ten years, as the check left it, and a holder for the count" };
  for (const p of PRE) { if (ROWS[p.id]) { const q = document.createElement("span"); q.className = "lab row"; q.textContent = ROWS[p.id]; pre.append(q); }
    const b = document.createElement("button"); b.type = "button"; b.dataset.p = p.id; b.textContent = p.t; b.addEventListener("click", () => { Object.assign(S, { cut: p.cut, span: p.span, hold: p.hold || "third", quiet: p.quiet || "nil", until: p.until || (p.id === "safe" || S.until === 2027 ? HI : S.until) }); change(true); sweepRecord(); }); pre.append(b); }
  for (const k of ["cut", "span", "until"]) $(k).addEventListener("input", (e) => { S[k] = +e.target.value; change(true); });
  for (const k of ["hold", "quiet"]) for (const i of document.getElementsByName(k)) i.addEventListener("change", () => { S[k] = i.value; change(true); });
  for (const b of document.querySelectorAll("#which button")) b.addEventListener("click", () => { which = b.dataset.w; nine(); });
  for (const b of document.querySelectorAll("[data-world]")) b.addEventListener("click", () => world(b.dataset.world));
  $("run").addEventListener("click", run); $("sign").addEventListener("click", () => sign()); $("sign-top").addEventListener("click", () => { $("sign-h").scrollIntoView({ behavior: still ? "auto" : "smooth" }); sign({ later: 700 }); }); $("halt").addEventListener("click", () => D.deal.halt(Math.max(NOW, D.deal.T))); $("ask").addEventListener("click", ask);
  const legend = () => { for (const [id, v] of [["lg-blue", `linear-gradient(90deg,${css("--sea")},${css("--paper")})`], ["lg-red", css("--acc")], ["lg-ink", css("--ink")], ["lg-hat", `repeating-linear-gradient(135deg,${css("--acc")} 0 3px,${css("--paper")} 3px 5px)`], ["lg-gap", `repeating-linear-gradient(135deg,${css("--band")} 0 1px,${css("--paper")} 1px 6px)`], ["lg-tick", css("--ink")]]) { const i = $(id); i.style.background = v; if (id === "lg-tick") i.style.width = "3px"; if (id === "lg-blue" || id === "lg-gap") i.style.outline = `1px solid ${css("--rule")}`; } };
  forms(); facts(); legend(); nineBuild(); tryBuild(); cards(); layout(); world(S.world);
  new IntersectionObserver(([e]) => $("now").classList.toggle("on", !e.isIntersecting && e.boundingClientRect.top < 0)).observe($("terms"));
  let ww = innerWidth; addEventListener("resize", () => { if (innerWidth !== ww) { ww = innerWidth; layout(); } });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { legend(); layout(); });
  window.SBD = { today(iso) { today = dayOf(iso); change(true); }, count: () => COUNT, counted: () => D.deal && { gaps: D.deal.gaps, r: D.deal.r }, ocean: (coming, i) => Array.from((coming ? FALLS : FLAT)[i].C), set(cut, span, until, hold = "third", quiet = "nil") { Object.assign(S, { cut, span, until, hold, quiet }); change(true); }, sign, onsets: T0S, verdicts: () => V, outcomes: () => ({ a: O.a.map((o) => o.v), b: O.b.map((o) => o.v) }), world, pause(n) { TRY.pause = n; $("pause").value = n; tryDraw(); }, which(w) { which = w; nine(); } };
})();
