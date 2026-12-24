/* Shall Be Deemed. The page deals its two hundred oceans itself, from data/data.js and a fixed seed, by the same rule
   and the same generator as build.py; check_page.mjs compares the two. No library. */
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
  const { T0, LO, HI, FALL, WEAK } = W.model;
  const normal = (r) => { const u = r(), v = r(); return Math.sqrt(-2 * Math.log(1 - u)) * Math.cos(2 * Math.PI * v); };
  const onset = (r) => { for (;;) { const z = normal(r), t = T0 + z * (z > 0 ? (HI - T0) / 1.96 : (T0 - LO) / 1.96); if (t > 2024.25) return t; } };
  const base = new Float64Array(N0 + 1);
  for (let i = 0; i < N0; i++) base[i + 1] = base[i] + REC[i];

  function deal(r, falls) {
    const x = new Float64Array(FY * PY);
    for (let y = 0; y < FY; y++) {
      const k = Math.floor(r() * YEARS), z = normal(r), c = MEAN + W.ysd * z - yearMean[k];
      for (let i = 0; i < PY; i++) x[y * PY + i] = c + REC[k * PY + i];
    }
    let t0 = null;
    if (falls) {
      t0 = onset(r);
      const dur = FALL[0] + r() * (FALL[1] - FALL[0]), end = WEAK[0] + r() * (WEAK[1] - WEAK[0]);
      for (let i = 0; i < x.length; i++) {
        const q = (S0 + YEARS + (i + 0.5) / PY - t0) / dur;
        x[i] -= (MEAN - end) * Math.min(1, Math.max(0, q));
      }
    }
    const C = new Float64Array(N0 + x.length + 1);
    C.set(base);
    for (let i = 0; i < x.length; i++) C[N0 + i + 1] = C[N0 + i] + x[i];
    return { C, t0 };
  }
  const r = mulberry(W.model.seed);
  const FLAT = Array.from({ length: M }, () => deal(r, false));
  const FALLS = Array.from({ length: M }, () => deal(r, true)).sort((a, b) => a.t0 - b.t0);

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

  /* ---- state ---- */
  const S = { cut: cutOf(6), span: 0, until: HI, T: END };
  const spanOf = () => W.spans[S.span];
  const PRE = [
    { id: "six", t: "6 Sv, for how long not said", cut: cutOf(6), span: 0 },
    { id: "five", t: "5 Sv, for how long not said", cut: cutOf(5), span: 0 },
    { id: "forty", t: "6 Sv on a forty-year mean", cut: cutOf(6), span: 10 },
    { id: "eighty", t: "80 per cent down", cut: 80, span: 0 },
    { id: "stopped", t: "stopped", cut: 100, span: 0 },
    { id: "safe", t: "the quickest safe terms: 15 per cent over five years", cut: 15, span: 6 },
    { id: "funds", t: "the same, if the count stops in 2027", cut: 15, span: 6, until: 2027 },
  ];
  let V = null;
  const sv = (v) => (Math.abs(v) < 0.05 ? "0.0" : v.toFixed(1).replace("-", "−"));
  const pc = (c) => `${Math.round(c)} per cent`;

  function count(vs, until, t0s) {
    let before = 0, after = 0; const w = [];
    vs.forEach((v, i) => { if (v > until) return; if (t0s && v >= t0s[i]) { after++; w.push(v - t0s[i]); } else before++; });
    w.sort((a, b) => a - b);
    const h = w.length >> 1, wait = !w.length ? null : w.length % 2 ? w[h] : (w[h - 1] + w[h]) / 2;
    return { before, after, not: vs.length - before - after, wait };
  }

  function recompute() {
    const n = spanOf().steps, L = lineOf(S.cut);
    V = { a: FLAT.map((o) => verdict(o.C, L, n)), b: FALLS.map((o) => verdict(o.C, L, n)), rec: onRecord(S.cut, n) };
  }

  /* ---- drawing ---- */
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, at, par, text) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (text != null) e.textContent = text; if (par) par.append(e); return e; };
  const widthOf = (e) => Math.max(300, Math.round(e.parentElement.getBoundingClientRect().width - (e.parentElement.tagName === "MAIN" ? 32 : 0)));

  function drawRecord() {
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
      if (REC[k] <= L) under += `M${x(k + 0.5).toFixed(1)} ${y(L).toFixed(1)}V${y(REC[k]).toFixed(1)}`;
    }
    el("path", { d, fill: "none", stroke: css("--ink"), "stroke-width": 0.8, opacity: 0.75 }, s);
    el("path", { d: under, fill: "none", stroke: css("--acc"), "stroke-width": Math.max(1, (w - l) / N0) }, s);
    if (n <= N0) {
      let m = "";
      for (let e = n; e <= upto; e++) m += `${m ? "L" : "M"}${x(e - 0.5).toFixed(1)} ${y((base[e] - base[e - n]) / n).toFixed(1)}`;
      if (m) el("path", { d: m, fill: "none", stroke: css("--sea"), "stroke-width": n > 6 ? 2.6 : 1.4 }, s);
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
      const X = x(V0.at + 0.5), Y = y(V0.low), end = X > w * 0.6;
      el("line", { x1: X, x2: X, y1: Y + 5, y2: y(-5.6), stroke: css("--sea"), "stroke-width": 1.4 }, s);
      el("circle", { cx: X, cy: Y, r: 5, fill: "none", stroke: css("--sea"), "stroke-width": 2 }, s);
      el("text", { x: X + (end ? -7 : 7), y: y(-5.4), "text-anchor": end ? "end" : "start", class: "svgt sea halo" }, s, `nearest: ${pc(100 * (1 - V0.low / MEAN))} down, ${lastDay(V0.at)}`);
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
  function field(cv, G, vs, t0s) {
    const c = cv.getContext("2d"), { off, w, H, rh, dpr } = G, X = (q) => (q - 2024) / FY * w;
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, H + 22); c.imageSmoothingEnabled = false;
    const now = Math.min(END, Math.max(2024, S.T)), upto = Math.floor(now - 2024);
    if (upto > 0) c.drawImage(off, 0, 0, upto, M, 0, 0, X(2024 + upto), H);
    const red = css("--acc"), ink = css("--ink"), end = Math.min(S.until, now);
    vs.forEach((v, i) => { if (v > end) return; c.fillStyle = t0s && v >= t0s[i] ? ink : red; const a = X(v); c.fillRect(a, i * rh, Math.max(1.5, X(now) - a), rh); });
    if (t0s) t0s.forEach((t, i) => { if (t > now) return; c.fillStyle = css("--paper"); c.fillRect(X(t) - 2.5, i * rh, 5, rh); c.fillStyle = ink; c.fillRect(X(t) - 1.2, i * rh, 2.4, rh); });
    /* nobody counts any more */
    if (now > S.until) {
      const a = X(S.until); c.save(); c.globalAlpha = 0.86; c.fillStyle = css("--paper"); c.fillRect(a, 0, X(now) - a, H); c.restore();
      c.save(); c.beginPath(); c.rect(a, 0, X(now) - a, H); c.clip(); c.strokeStyle = css("--band"); c.lineWidth = 1; c.beginPath();
      for (let q = a - H; q < w; q += 9) { c.moveTo(q, H); c.lineTo(q + H, 0); } c.stroke(); c.restore();
      c.fillStyle = ink; c.fillRect(a - 1, 0, 2, H);
      c.font = "11px ui-monospace,Menlo,Consolas,monospace"; const tx = `nobody counts after ${S.until}`, tw = c.measureText(tx).width;
      const px = a + 8 + tw < w ? a + 8 : Math.max(2, a - tw - 10);
      c.fillStyle = css("--paper"); c.fillRect(px - 3, 6, tw + 6, 17); c.fillStyle = ink; c.fillText(tx, px, 18);
    }
    c.fillStyle = css("--mute"); c.font = "11px ui-monospace,Menlo,Consolas,monospace";
    for (const q of w < 420 ? [2050, 2100, 2150] : [2050, 2075, 2100, 2125, 2150, 2175]) { c.fillRect(X(q), H, 1, 4); c.textAlign = "center"; c.fillText(q, X(q), H + 16); }
    c.textAlign = "left"; c.fillText("2024", 0, H + 16); c.textAlign = "right"; c.fillText("2200", w, H + 16); c.textAlign = "left";
  }

  const T0S = FALLS.map((o) => o.t0);
  function readouts() {
    const until = Math.min(S.until, S.T), A = count(V.a, until), B = count(V.b, until, T0S), y = Math.floor(until);
    const pa = $("say-a"), pb = $("say-b"), same = $("same");
    pa.innerHTML = A.before ? `<b class="bad">${A.before}</b>of 100 are declared collapsed by ${y}, and none is.` : `<b>0</b>of 100 are declared collapsed by ${y}. None is.`;
    pb.innerHTML = (B.before ? `<b class="bad">${B.before}</b>${B.before === 1 ? "is" : "are"} declared before ${B.before === 1 ? "its" : "their"} collapse begins. ` : "") +
      (B.after ? `<b>${B.after}</b>${B.after === 1 ? "is" : "are"} declared after it has begun${`, half of them within ${Math.max(1, Math.round(B.wait))} year${Math.round(B.wait) > 1 ? "s" : ""}`}. ` : "") +
      (B.not ? `<b>${B.not}</b>${B.not === 1 ? "is" : "are"} not declared by ${y}.` : "");
    pa.dataset.n = A.before; Object.assign(pb.dataset, { before: B.before, after: B.after, not: B.not, wait: B.wait == null ? "" : B.wait.toFixed(1) });
    const begun = T0S.filter((t, i) => t <= 2200 && V.b[i] > until).length, quiet = A.before + B.before + B.after === 0 && S.T >= END;
    same.hidden = !quiet;
    if (quiet) same.textContent = `Up to ${S.until} the two fields say the same thing: nothing. In all hundred oceans on the right a collapse begins, sooner or later. A count that has stopped says nothing, and nothing is easily taken for a no.`;
    same.dataset.begun = begun;
    $("fa").setAttribute("aria-label", `A hundred made-up oceans with nothing coming, 2024 to 2200: ${A.before} declared collapsed by ${y}`);
    $("fb").setAttribute("aria-label", `A hundred made-up oceans in which a collapse begins: ${B.before} declared before it begins, ${B.after} after, ${B.not} not by ${y}`);
  }

  function words() {
    const L = lineOf(S.cut), sp = spanOf().name, R = V.rec, v = $("verdict");
    $("o-cut").textContent = $("l-cut").textContent = pc(S.cut); $("o-sv").textContent = `${sv(L)} Sv`;
    $("o-span").textContent = $("l-span").textContent = sp; $("o-until").textContent = $("l-until").textContent = S.until;
    $("o-mean").textContent = MEAN.toFixed(1);
    v.className = R.k >= 0 ? "yes" : "no";
    if (R.long) v.innerHTML = `On these terms <b>nobody can say yet</b>. A mean over ${sp} needs ${sp} of counting, and the array began in April 2004. The first possible day is ${R.first}.`;
    else if (R.k >= 0) v.innerHTML = `On these terms it has already happened. The overturning collapsed on <b>${lastDay(R.k)}</b>.` + (R.back === null ? "" : ` It was back at its mean by ${lastDay(R.back)}.`);
    else v.innerHTML = `On these terms <b>it has not happened</b>. The nearest it came was ${pc(100 * (1 - R.low / MEAN))} below the mean over ${sp}, up to ${lastDay(R.at)}.`;
    Object.assign(v.dataset, { met: R.k >= 0 ? lastDay(R.k) : "", back: R.k >= 0 && R.back !== null ? lastDay(R.back) : "" });
    $("cut").setAttribute("aria-valuetext", `${pc(S.cut)}, ${sv(L)} Sv`); $("span").setAttribute("aria-valuetext", sp);
    for (const b of document.querySelectorAll("#pre button")) { const p = PRE.find((q) => q.id === b.dataset.p); b.setAttribute("aria-pressed", String(Math.abs(p.cut - S.cut) < 1e-6 && p.span === S.span && (p.until ? p.until === S.until : S.until !== 2027))); }
    $("cut").value = Math.round(S.cut); $("span").value = S.span; $("until").value = S.until;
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
        const f = W.grid.false[a][b], wt = W.grid.wait[a][b], bad = f >= 1, fr = W.frontier[b], did = fr.lowest !== null && fr.cut >= c;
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
      el("line", { x1: X(c), x2: X(c), y1: t - 10, y2: t + ch * W.spans.length, stroke: ink, "stroke-width": 1.6, "stroke-dasharray": "5 3" }, marks);
      el("text", { x: X(c) + side * 3, y: t - (narrow && i % 2 ? 26 : 14), "text-anchor": side < 0 ? "end" : side > 0 ? "start" : "middle", class: "svgt ink" }, s, name);
    });
    el("circle", { cx: X(cutOf(6)), cy: t + ch * W.spans.length, r: 5.5, fill: ink, "pointer-events": "none" }, s);
    el("g", { id: "you", "pointer-events": "none" }, s);
    s.dataset.geo = JSON.stringify({ l, t, cw, ch, c0, step });
    $("planenote").textContent = "Dashed: the lines others have named. They run the whole height of the figure, because they do not say for how long. The dot at the foot of the first is the one paper that does: 6 Sv on a curve smoothed over forty years. A black corner: the measured record has met these terms already. A dash: in at least half the oceans there is no verdict by 2200.";
  }
  function you() {
    const g = $("you"); if (!g) return; g.replaceChildren();
    const { l, t, cw, ch, c0, step } = JSON.parse($("plane").dataset.geo), x = l + cw * ((S.cut - c0) / step + 0.5), y = t + ch * (S.span + 0.5);
    el("circle", { cx: Math.max(l + 6, x), cy: y, r: 11, fill: "none", stroke: css("--paper"), "stroke-width": 6 }, g);
    el("circle", { cx: Math.max(l + 6, x), cy: y, r: 11, fill: "none", stroke: css("--ink"), "stroke-width": 2.4 }, g);
  }

  /* ---- the forms ---- */
  function forms() {
    const F = W.forms, t = $("forms"), order = F.blanks_order, esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    let h = `<thead><tr><th></th>${order.map((k) => `<th>${F.blanks[k]}</th>`).join("")}</tr></thead><tbody>`;
    const row = (s) => `<tr data-id="${s.id}"${s.kind === "comparison" ? ' class="bond"' : ""}><td class="who"><a href="${F.docs[s.doc].url}">${esc(s.who)}</a><small>${esc(s.said)}</small>${s.aside ? `<small>${esc(s.aside.v)}</small>` : ""}</td>${order.map((k) => s.fields[k] ? `<td data-k="${k}" data-l="${F.blanks[k]}">${esc(s.fields[k].v)}</td>` : `<td class="blank" data-k="${k}" data-l="${F.blanks[k]}"><span role="img" aria-label="not said"></span></td>`).join("")}</tr>`;
    h += F.statements.filter((s) => s.kind !== "comparison").map(row).join("");
    h += `<tr class="sum"><td class="who">filled in, of ${W.blanks.n}</td>${order.map((k) => `<td data-l="${F.blanks[k]}" data-sum="${k}">${W.blanks[k]}</td>`).join("")}</tr>`;
    h += F.statements.filter((s) => s.kind === "comparison").map(row).join("") + "</tbody>";
    t.innerHTML = h;
    const src = Object.values(F.docs).map((d) => `<li><a href="${d.url}">${esc(d.what)}</a></li>`);
    src.unshift('<li><a href="https://doi.org/10.5285/48d0bf43-0598-ceb2-e063-7086abc062f1">RAPID-MOCHA-WBTS, Atlantic meridional overturning circulation observed by the array at 26° North from 2004 to 2024 (v2024.1a)</a></li>');
    $("sources").innerHTML = src.join("");
  }
  function facts() {
    const a = W.cuts.indexOf(15), b = W.spans.findIndex((s) => s.name === "five years");
    const F = { ...W.facts, mean: MEAN, ysd: W.ysd, low_by: W.facts.wind_2009.low_by.toFixed(1), wind_by: W.facts.wind_2009.wind_by,       alt_q: "15 per cent over five years", alt_a: Math.round(W.grid.false[a][b]), alt_b: Math.round(W.alt.kept.false[a][b]) };
    for (const e of document.querySelectorAll("[data-f]")) e.textContent = F[e.dataset.f];
  }

  /* ---- moving ---- */
  let raf = 0;
  function paint() { drawRecord(); field($("fa"), GA, V.a); field($("fb"), GB, V.b, T0S); readouts(); }
  function change(done) { cancelAnimationFrame(raf); S.T = END; $("runyear").textContent = ""; recompute(); words(); paint(); you(); if (done) document.body.dataset.at = `${S.cut}|${S.span}|${S.until}`; }
  function run() {
    cancelAnimationFrame(raf); if (still) { change(true); return; }
    const t0 = performance.now(), DUR = 7000;
    const tick = (now) => { const q = Math.min(1, (now - t0) / DUR); S.T = 2024 + (END - 2024) * q; $("runyear").textContent = q < 1 ? Math.floor(S.T) : ""; field($("fa"), GA, V.a); field($("fb"), GB, V.b, T0S); readouts(); if (q < 1) raf = requestAnimationFrame(tick); else S.T = END; };
    raf = requestAnimationFrame(tick);
  }
  function sweepRecord() {
    if (still) return; cancelAnimationFrame(raf); const t0 = performance.now();
    const tick = (now) => { const q = Math.min(1, (now - t0) / 1100); S.T = S0 + YEARS * q; drawRecord(); if (q < 1) raf = requestAnimationFrame(tick); else { S.T = END; drawRecord(); } };
    raf = requestAnimationFrame(tick);
  }
  function layout() { GA = strips($("fa"), FLAT); GB = strips($("fb"), FALLS); plane(); change(true); }

  const pre = $("pre");
  for (const p of PRE) { if (p.id === "safe") { const q = document.createElement("span"); q.className = "lab row"; q.textContent = "and as this work found"; pre.append(q); }
    const b = document.createElement("button"); b.type = "button"; b.dataset.p = p.id; b.textContent = p.t; b.addEventListener("click", () => { S.cut = p.cut; S.span = p.span; S.until = p.until || (S.until === 2027 ? HI : S.until); change(true); sweepRecord(); }); pre.append(b); }
  $("cut").addEventListener("input", (e) => { S.cut = +e.target.value; change(true); });
  $("span").addEventListener("input", (e) => { S.span = +e.target.value; change(true); });
  $("until").addEventListener("input", (e) => { S.until = +e.target.value; change(true); });
  $("run").addEventListener("click", run);
  const legend = () => { for (const [id, v] of [["lg-blue", null], ["lg-red", "--acc"], ["lg-ink", "--ink"], ["lg-tick", "--ink"]]) { const i = $(id); i.style.background = v ? css(v) : `linear-gradient(90deg,${css("--sea")},${css("--paper")})`; if (id === "lg-tick") i.style.width = "3px"; if (!v) i.style.outline = `1px solid ${css("--rule")}`; } };
  forms(); facts(); legend(); layout();
  let ww = innerWidth; addEventListener("resize", () => { if (innerWidth !== ww) { ww = innerWidth; layout(); } });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { legend(); layout(); });
  window.SBD = { set(cut, span, until) { S.cut = cut; S.span = span; S.until = until; change(true); }, onsets: T0S };
})();
