/* The Time Scale of Interest, state 1. No library. The page draws from data/data.js (built by build.py from the core's
   age model and from data/decl.json). One second of holding or of snow is 25 years. */
"use strict";
(() => {
const { W, D, docs, page } = window.TSI;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const LEN = W.core.length_m, SNOW = W.snow.now, FULL = W.snow.years_full, RATE = 25, NOW = 2026;
const num = (n) => Math.round(n).toLocaleString("en-US");
const years = (n) => `${num(n)} ${Math.round(n) === 1 ? "year" : "years"}`;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- the state: years gone by, the spans somebody waited, the visitor's interest ---------- */
const S = { on: false, years: 0, spans: [], down: false, mode: "falls", T: 100, fromHold: false, view: LEN * 1.03, gone: 0, lin: false };
const waited = () => S.spans.reduce((s, [a, b]) => s + b - a, 0);
const done = () => S.years >= FULL;
const metres = () => Math.min(LEN, S.years * SNOW);

function press() {
  if (S.down || done()) return;
  S.on = true; S.down = true; S.spans.push([S.years, S.years]);
  for (const b of [$("hold"), $("hold2")]) b.classList.add("down");
  tell();
}
function release() {
  if (!S.down) return;
  S.down = false;
  for (const b of [$("hold"), $("hold2")]) b.classList.remove("down");
  const last = S.spans[S.spans.length - 1];
  if (last && last[1] - last[0] < 1) { const add = Math.min(1, FULL - last[0]); S.years = Math.max(S.years, last[0] + add); last[1] = last[0] + add; }
  tell(); draw();
}
/* let dt seconds pass */
function advance(dt) {
  if (S.on && !done()) {
    const run = S.down || S.mode === "falls" ? Math.min(dt * RATE, FULL - S.years) : 0;
    S.years += run;
    if (S.down) S.spans[S.spans.length - 1][1] = S.years;
    if (done() && S.down) release();
  }
  if (S.on) S.gone = Math.min(1, S.gone + dt * 1.6);
  const aim = S.on ? clamp(metres() / 0.62, 6, LEN * 1.03) : LEN * 1.03;
  S.view *= Math.pow(aim / S.view, 1 - Math.exp(-Math.min(dt, 5) * 3.6));
  if (S.fromHold || S.down) { const w = Math.max(1, waited()); if (Math.abs(w - S.T) > 0.4) { S.T = w; S.fromHold = true; interest(); } }
}

/* ---------- what the page says about it ---------- */
function tell() {
  const w = waited(), y = S.years, hands = S.spans.length;
  $("cYears").textContent = num(y); $("cWait").textContent = num(w); $("cMet").textContent = num(metres());
  $("cWaitL").textContent = hands > 1 ? `waited for, ${hands} times` : "you waited";
  const v = $("verdict"); v.replaceChildren();
  const say = (...parts) => parts.forEach((p) => v.append(Array.isArray(p) ? el("b", "", p[0]) : p));
  if (!S.on) say(`On the left stands the ice as it was drilled: ${num(LEN)} metres, ${num(W.core.years)} years of snow. On the right, nothing yet.`);
  else if (done()) say(`The height is back after `, [years(FULL)], `. Somebody waited for ${num(w)} of them. No year of the old ice is in it.`);
  else if (S.down) say(S.mode === "falls" ? "You are waiting. " : "You are keeping it cold. ", `With an interest of `, [years(Math.max(1, w))], `, this ice is irreversible: its height needs at least ${num(FULL)}.`);
  else if (S.mode === "falls") say(`You let go after `, [years(w)], `. The snow has not noticed. With your interest this ice is irreversible: its height needs at least ${num(FULL)} years.`);
  else say(`Nobody is keeping it cold, and nothing stays. The ice stands at `, [`${num(metres())} metres`], ` of ${num(LEN)}, and the years go uncounted.`);
  $("barT").textContent = !S.on ? "" : `${num(y)} years, ${num(w)} waited for, ${num(metres())} of ${num(LEN)} m`;
  $("barG").firstElementChild.style.width = (100 * metres()) / LEN + "%";
  while ($("barG").children.length - 1 < hands) $("barG").append(el("u"));
  while ($("barG").children.length - 1 > hands) $("barG").lastElementChild.remove();
  S.spans.forEach(([a, b], i) => { const u = $("barG").children[i + 1]; u.style.left = (100 * a) / FULL + "%"; u.style.width = (100 * (b - a)) / FULL + "%"; });
  const idle = done(); $("hold").disabled = idle; $("hold2").disabled = idle;
  $("hold").textContent = idle ? "It is back" : S.down ? (S.mode === "falls" ? "Waiting" : "Keeping it cold") : hands ? (S.mode === "falls" ? "Press and wait again" : "Press and keep it cold") : "Press and hold to wait";
}

/* ---------- the drawing ---------- */
const cv = $("ice"), cx = cv.getContext("2d");
const strip = document.createElement("canvas"); strip.width = 1;
const sx = strip.getContext("2d");
let CW = 0, CH = 0, DPR = 1;
const P = W.core.profile;                                  // [metres above the bottom, years before 2026]
function ageAt(h) {
  let lo = 0, hi = P.length - 1;
  if (h <= P[0][0]) return P[0][1];
  if (h >= P[hi][0]) return P[hi][1];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P[m][0] <= h) lo = m; else hi = m; }
  return P[lo][1] + ((P[hi][1] - P[lo][1]) * (h - P[lo][0])) / (P[hi][0] - P[lo][0]);
}
const OLDG = [1, 10, 100, 1000, 5000], NEWG = [1, 5, 25, 100, 500, 2500];
function shade(n, groups, perPx) {                         // light and dark of a layer, from the groups of years a pixel can hold
  let v = 0, s = 0;
  for (let i = 0; i < groups.length; i++) {
    const t = groups[i] / perPx, w = smooth(1.3, 5, t) * (1 - 0.72 * smooth(40, 300, t));
    if (w > 0) { v += w * (hash(Math.floor(n / groups[i]), i + 1) - 0.5); s += w; }
  }
  return s ? v / Math.pow(s, 0.6) : 0;
}
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const COLD = [[236, 244, 249], [126, 178, 210], [58, 112, 150]], WARM = [[255, 226, 178], [240, 164, 82], [198, 112, 38]], OLD = [[214, 230, 240], [112, 160, 190], [44, 88, 122]];
const ramp = (c, t) => (t < 0.5 ? mix(c[0], c[1], t * 2) : mix(c[1], c[2], t * 2 - 1));

function column(kind, x, w, base, scale, top, alpha, wavy) {
  /* one column of ice, a row of pixels at a time: kind "old" or "new"; top in metres */
  const rows = Math.max(1, Math.min(CH * DPR, Math.ceil(top * scale * DPR)));
  if (strip.height !== CH * DPR) strip.height = CH * DPR;
  const img = sx.createImageData(1, rows), d = img.data, mPer = 1 / (scale * DPR), yearPx = SNOW * scale * DPR;
  let span = S.spans.length - 1, prev = null;
  for (let r = 0; r < rows; r++) {                         // from the top row down
    const h1 = top - r * mPer, h0 = Math.max(0, h1 - mPer), deep = clamp((top - h1) / 90, 0, 1);
    let c;
    if (kind === "old") {
      const a = ageAt(h0), b = ageAt(h1), per = Math.max(1e-6, a - b), n = b, fall = clamp(h1 / LEN, 0, 1);
      c = ramp(OLD, clamp(0.62 - 0.5 * fall + 0.62 * shade(n, OLDG, per), 0, 1));
    } else {
      const y0 = h0 / SNOW, y1 = h1 / SNOW;
      while (span > 0 && S.spans[span][0] >= y1) span--;
      const held = span >= 0 && S.spans[span][0] < y1 && S.spans[span][1] > y0;
      let t = 0.12 + 0.62 * deep + 0.42 * shade(y0, NEWG, 1 / yearPx);
      if (yearPx > 3) { const f = y0 - Math.floor(y0); t += 0.34 * smooth(3, 9, yearPx) * (smooth(0.7, 0.98, f) - 0.25 * smooth(0, 0.3, f)); }
      c = ramp(held ? WARM : COLD, clamp(t, 0, 1));
      prev = held;
    }
    d[r * 4] = c[0]; d[r * 4 + 1] = c[1]; d[r * 4 + 2] = c[2]; d[r * 4 + 3] = 255;
  }
  sx.putImageData(img, 0, 0);
  cx.save(); cx.globalAlpha = alpha; cx.imageSmoothingEnabled = false;
  const n = wavy ? Math.max(40, Math.round(w / 3)) : 1, hpx = rows / DPR, y = base - hpx;
  const amp = wavy ? clamp(SNOW * scale * 0.42, 0.7, 7) * smooth(0, 30, hpx) : 0;
  const tops = [];
  cx.beginPath(); cx.rect(x, 0, w, base); cx.clip();
  for (let i = 0; i < n; i++) {
    const u = i / n, off = amp * (Math.sin(u * 7.1 + 0.6) + 0.55 * Math.sin(u * 17.3 + 2) + 0.3 * Math.sin(u * 41 + 1));
    tops.push([x + u * w, y + off]);
    cx.drawImage(strip, 0, 0, 1, rows, x + u * w, y + off, w / n + 0.7, hpx);
    if (off < 0) cx.drawImage(strip, 0, rows - 1, 1, 1, x + u * w, base + off - 1, w / n + 0.7, 2 - off);   // the waves leave no gap at the foot
  }
  const g = cx.createLinearGradient(x, 0, x + w, 0);       // light from behind, on the ice only
  g.addColorStop(0, "rgba(4,12,20,.55)"); g.addColorStop(0.22, "rgba(4,12,20,.08)"); g.addColorStop(0.55, "rgba(255,255,255,.10)"); g.addColorStop(0.85, "rgba(4,12,20,.12)"); g.addColorStop(1, "rgba(4,12,20,.55)");
  cx.fillStyle = g; cx.beginPath(); cx.moveTo(x, base);
  for (const [tx, ty] of tops) { cx.lineTo(tx, ty); cx.lineTo(tx + w / n, ty); }
  cx.lineTo(x + w, base); cx.closePath(); cx.fill();
  cx.restore();
}
const nice = (x) => { const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return p * (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10); };
const flakes = Array.from({ length: 150 }, (_, i) => [hash(i, 21), hash(i, 22), 0.35 + hash(i, 23), 0.5 + 1.3 * hash(i, 24)]);
let wind = 0;
const F = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

function draw() {
  if (!CW) return;
  const narrow = CW < 520, base = CH - (narrow ? 44 : 52), topPad = narrow ? 34 : 44, scale = (base - topPad) / S.view;
  const oldX = narrow ? 10 : 24, oldW = CW * (narrow ? 0.27 : 0.24), newX = CW * (narrow ? 0.45 : 0.42), stripW = narrow ? 13 : 20, stripX = CW - stripW - (narrow ? 12 : 34), newW = stripX - newX - (narrow ? 22 : 84);
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sky = cx.createLinearGradient(0, 0, 0, CH); sky.addColorStop(0, "#081018"); sky.addColorStop(1, "#12222f");
  cx.fillStyle = sky; cx.fillRect(0, 0, CW, CH);
  const hNew = metres(), topNew = base - hNew * scale;
  /* falling snow, over the place where it stays */
  const snows = S.on && !done() && (S.down || S.mode === "falls");
  cx.fillStyle = "#dfeaf2";
  for (const [a, b, v, r] of flakes) {
    const y = ((b + wind * v) % 1) * (topNew + 10), x = newX + ((a + 0.04 * Math.sin(wind * 3 * v + a * 9) + 1) % 1) * newW;
    cx.globalAlpha = (snows ? 0.75 : 0.16) * (0.4 + 0.6 * v);
    cx.fillRect(x, y, r, snows ? r * 2.2 : r);
  }
  cx.globalAlpha = 1;
  column("old", oldX, oldW, base, scale, Math.min(LEN, S.view * 1.05), 1 - 0.72 * S.gone, false);
  if (S.gone > 0) { cx.save(); cx.strokeStyle = `rgba(190,214,230,${0.45 * S.gone})`; cx.setLineDash([4, 4]); cx.strokeRect(oldX + 0.5, Math.max(-2, base - LEN * scale), oldW - 1, Math.min(base + 2, LEN * scale)); cx.restore(); }
  if (hNew > 0) column("new", newX, newW, base, scale, hNew, 1, true);
  /* the ground */
  cx.fillStyle = "#05090d"; cx.fillRect(0, base, CW, CH - base);
  cx.fillStyle = "#2b3d4a"; cx.fillRect(0, base, CW, 1);
  /* heights, and what each height held */
  const fs = narrow ? 10.5 : 12.5; cx.font = `${fs}px ${F}`; cx.textBaseline = "middle";
  const step = nice(S.view / (narrow ? 4.4 : 5)), mid = (oldX + oldW + newX) / 2;
  for (let h = step; h < S.view * 1.02; h += step) {
    const y = base - h * scale; if (y < 14) break;
    if (h > LEN) break;
    cx.fillStyle = "rgba(147,167,181,.5)"; cx.fillRect(oldX + oldW, y, 6, 1); cx.fillRect(newX - 6, y, 6, 1);
    cx.textAlign = "center"; cx.fillStyle = "#93a7b5"; cx.fillText(`${num(h)} m`, mid, y);
    const a = ageAt(h); halo(narrow ? num(a) : `${num(a)} years old`, oldX + oldW / 2, y, "center", "#f2f7fa");
    if (h <= hNew - 9 / scale) halo(narrow ? `${num(h / SNOW)}` : `year ${num(h / SNOW)}`, newX + newW / 2, y, "center", "#0b1620", "rgba(255,255,255,.62)");
  }
  /* captions */
  cx.textBaseline = "alphabetic"; cx.fillStyle = "#93a7b5"; cx.textAlign = "center"; cx.font = `${narrow ? 11 : 13}px ${F}`;
  cx.fillText(narrow ? "the old ice" : S.on ? "the ice that was there" : "the ice that is there", oldX + oldW / 2, base + 19);
  cx.fillText(S.on ? (narrow ? "new snow" : "the snow that comes back") : "", newX + newW / 2, base + 19);
  cx.textAlign = "right"; cx.fillText("to scale", CW - (narrow ? 4 : 14), base + 19);
  /* the whole height to scale */
  const sTop = topPad, sH = base - sTop;
  cx.fillStyle = "#16242f"; cx.fillRect(stripX, sTop, stripW, sH);
  cx.strokeStyle = "rgba(190,214,230,.4)"; cx.strokeRect(stripX - 0.5, sTop - 0.5, stripW + 1, sH + 1);
  if (hNew > 0) {
    const p = Math.max(1, (hNew / LEN) * sH); cx.fillStyle = "#9cc4de"; cx.fillRect(stripX, base - p, stripW, p);
    cx.fillStyle = "#f0a452"; for (const [a, b] of S.spans) { const y1 = base - ((b * SNOW) / LEN) * sH, q = Math.max(1, (((b - a) * SNOW) / LEN) * sH); cx.fillRect(stripX - 3, Math.min(base - 1, y1), stripW + 6, q); }
  }
  cx.fillStyle = "#93a7b5"; cx.textAlign = "right"; cx.fillText(`${num(LEN)} m`, CW - (narrow ? 4 : 14), sTop - 12);
  /* the years somebody waited, named */
  if (S.spans.length && !narrow) {
    const [a, b] = S.spans[S.spans.length - 1], y = base - ((a + b) / 2) * SNOW * scale, ly = clamp(y, 30, base - 8), x0 = newX + newW + 4;
    if (y > -20) { cx.strokeStyle = "#f0a452"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x0, y); cx.lineTo(x0 + 9, ly); cx.stroke(); cx.fillStyle = "#f0b06c"; cx.textAlign = "left"; cx.font = `12.5px ${F}`; cx.fillText(S.down ? "you wait" : "you", x0 + 12, ly - 1); if (!S.down) cx.fillText("waited", x0 + 12, ly + 12); }
  }
}
function halo(t, x, y, align, ink, back) {
  cx.textAlign = align; const w = cx.measureText(t).width + 10;
  cx.fillStyle = back || "rgba(8,16,24,.55)"; cx.fillRect(x - w / 2, y - 9, w, 18);
  cx.fillStyle = ink; cx.fillText(t, x, y + 0.5);
}
function size() {
  const r = cv.parentElement.getBoundingClientRect(); CW = Math.round(r.width); CH = Math.round(r.height); DPR = Math.min(2, window.devicePixelRatio || 1);
  cv.width = CW * DPR; cv.height = CH * DPR; draw();
}

/* ---------- section one: whose time ---------- */
const pos = (y) => (S.lin ? (100 * y) / 90000 : (100 * Math.log10(Math.max(1, y))) / 5);
const lanes = [];
const verdictOf = (r, T) => (T < r.years[0] ? "irr" : r.open ? "more" : T > r.years[1] ? "not" : "may");
const TAG = { irr: ["irreversible", ""], not: ["not irreversible", ""], may: ["perhaps", "the words allow both"], more: ["not said", "the source gives only the least"] };
function source(id, where) { const d = docs[id], a = el("a", "", d.name); a.href = d.url; const s = el("span", "src"); s.append(a, `, ${d.year}${page[where] ? `, p. ${page[where]}` : ""}`); return s; }
function buildFigure() {
  const fig = $("fig"); fig.replaceChildren(); lanes.length = 0;
  const axis = () => { const r = el("div", "r a"), t = el("div", "t"), l = el("div", "ax"); r.append(t, l, el("div")); fig.append(r); return l; };
  S.axes = [];
  const group = (t, scale = true) => { fig.append(el("p", "gh", t)); if (scale) S.axes.push(axis()); };
  const row = (title, say, src, bar, cls, tag) => {
    const r = el("div", "r"), t = el("div", "t"), lane = el("div", "lane"), g = el("div", "tag");
    t.append(title ? el("span", "", title) : "", say ? el("q", "", say) : "", src || "");
    if (bar) { const i = el("i", cls); lane.append(i); lanes.push({ i, bar }); }
    const u = el("u"); lane.append(u); lanes.push({ u });
    r.append(t, lane, g); fig.append(r);
    if (tag) lanes.push({ g, tag });
    return { r, lane, g };
  };
  group("How long is human? Six answers");
  for (const h of D.human) row("", h.say, source(h.doc, h.id), h.years, "h");
  group("How long until it is back?");
  for (const b of D.back) row(b.what, b.say, source(b.doc, b.id), b.years, "b" + (b.open ? " open" : ""), b);
  row("The height of this ice, from snow alone", null, el("span", "src", `reckoned here: at least ${num(FULL)} years`), [FULL, W.snow.years_full_cold], "b open", { years: [FULL, W.snow.years_full_cold], open: true });
  group("How long until anyone could tell whether the loss runs on by itself?");
  const f = () => { const s = el("span", "src"), a = el("a", "", "The Field, Would It Stop"); a.href = W.field.url; s.append(a, ", 2026"); return s; };
  row("West Antarctica", null, f(), [1, W.field.west], "f").g.textContent = years(W.field.west);
  row("Greenland", null, f(), [1, W.field.greenland], "f").g.textContent = years(W.field.greenland);
  group("What no interest brings back", false);
  for (const g of D.forgood) {
    const own = g.id === "f3";
    const x = row(g.what, own ? null : g.say, own ? el("span", "src", `${num(W.core.years)} of them in this core, the last from 2006`) : source(g.doc, g.id), null, "");
    x.lane.append(el("s", "", "no number of years")); x.g.innerHTML = "<b>irreversible</b>"; x.g.classList.add("irr");
  }
}
function place() {
  $("fig").classList.toggle("lin", S.lin);
  for (const host of S.axes) host.replaceChildren(...(S.lin ? [0, 30000, 60000, 90000] : [1, 10, 100, 1000, 10000, 100000]).map((y, i, a) => { const s = el("span", "", i === 1 && !S.lin ? "10 years" : i === a.length - 1 && S.lin ? `${num(y)} years` : num(y)); s.style.left = pos(y) + "%"; return s; }));
  for (const l of lanes) if (l.i) { const a = pos(l.bar[0]), b = pos(l.bar[1]); l.i.style.left = a + "%"; l.i.style.width = Math.max(0, b - a) + "%"; }
  interest();
}
function interest() {
  const T = Math.max(1, S.T), x = clamp(pos(T), 0, 100), n = { irr: 0, not: 0, may: 0, more: 0 };
  $("Tout").textContent = years(T) + (S.fromHold ? ", as long as you waited" : "");
  if (document.activeElement !== $("T") || S.fromHold) $("T").value = Math.log10(T);
  for (const b of $("chips").children) b.setAttribute("aria-pressed", String(!S.fromHold && +b.dataset.t === Math.round(T)));
  for (const l of lanes) {
    if (l.u) l.u.style.left = x + "%";
    if (l.tag) { const v = verdictOf(l.tag, T); n[v]++; l.g.className = "tag " + v; l.g.replaceChildren(el("b", "", TAG[v][0]), TAG[v][1] ? el("span", "src", TAG[v][1]) : ""); l.g.lastChild.className === "src" && (l.g.lastChild.style.display = "block"); }
  }
  const all = n.irr + n.not + n.may + n.more, t = $("tally"); t.replaceChildren();
  t.append(`With an interest of ${years(T)}, `, el("b", "", `${n.irr} of ${all} losses are irreversible`), n.not ? ` and ${n.not} ${n.not === 1 ? "is" : "are"} not.` : ".", n.may + n.more ? ` For ${n.may + n.more} the sources leave it open.` : "", " Three more stay lost whatever you choose.");
  /* the two clauses */
  $("pairNew").querySelector(".h").style.width = clamp((100 * T) / 90000, 0, 100) + "%";
  $("pairNew").querySelector("span").textContent = `your interest: ${years(T)}`;
  const sheet = D.back.find((b) => b.id === "b7"), v = verdictOf(sheet, T);
  $("newV").textContent = { irr: `Irreversible, for an interest of ${years(T)}.`, may: `Perhaps, for an interest of ${years(T)}: the words allow both.`, not: `Not irreversible, for an interest of ${years(T)}.` }[v];
}
function buildRest() {
  const chips = [1, 4, 25, 100, 1000, 10000, 100000];
  for (const c of chips) { const b = el("button", "", num(c)); b.type = "button"; b.dataset.t = c; b.setAttribute("aria-label", `An interest of ${years(c)}`); b.onclick = () => { S.fromHold = false; S.T = c; $("T").value = Math.log10(c); interest(); }; $("chips").append(b); }
  $("T").addEventListener("input", () => { S.fromHold = false; const v = Math.pow(10, +$("T").value); S.T = v < 100 ? Math.round(v) : +v.toPrecision(2); interest(); });
  for (const b of $("scale").children) b.onclick = () => { S.lin = b.dataset.s === "lin"; for (const c of $("scale").children) c.setAttribute("aria-pressed", String(c === b)); place(); };
  const pair = (host, rows) => { for (const [t, a, b, cls] of rows) { const s = el("span", "", t), l = el("div", "l"), i = el("i", cls); i.style.left = (100 * a) / 90000 + "%"; i.style.width = (100 * (b - a)) / 90000 + "%"; l.append(i); host.append(s, l); } };
  pair($("pairOld"), [["breaking: centuries to millennia", 200, 9000, ""], ["mending: tens of thousands of years", 20000, 90000, ""]]);
  pair($("pairNew"), [["your interest", 0, 100, "h"], ["mending: tens of thousands of years", 20000, 90000, ""]]);
  const C = W.counts, word = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen"], Up = (s) => s[0].toUpperCase() + s.slice(1);
  $("lead24").textContent = `${C.said} sentences from ${word[C.docs]} texts, 2013 to 2026, that call the loss of ice, or what follows from it, irreversible. ${Up(word[C.years])} say for how long. ${Up(word[C.whom])} say for whom, and in ${word[C.human]} of these the whom is “human”; ${word[C.human_no_years]} of the ${word[C.human]} give no number of years. ${Up(word[C.loses])} names people who lose something. The climate panel itself says for how long in ${word[C.panel21_years]} of its ${word[C.panel21]} sentences of 2021.`;
  const said = [...D.said].sort((a, b) => docs[a.doc].year - docs[b.doc].year);
  for (const s of said) {
    const d = el("details"), m = el("summary"), line = el("span", "line"), blank = () => { const x = el("span", "blank"); x.setAttribute("role", "img"); x.setAttribute("aria-label", "not said"); return x; };
    line.append("irreversible for ", s.years ? el("span", "yr", s.years.q) : blank(), ", for ", s.whom ? el("span", s.whom.loses ? "" : "hu", s.whom.q) : blank());
    m.append(el("span", "k", docs[s.doc].year), line, el("span", "k", s.on));
    const src = source(s.doc, s.id), p2 = el("p", "src"); p2.append(...src.childNodes); if (s.years && s.years.note) p2.append(`; the length of time ${s.years.note}`);
    d.append(m, el("p", "", `“${s.q}”`), p2); $("rows").append(d);
  }
  for (const a of document.querySelectorAll("a[data-doc]")) a.href = docs[a.dataset.doc].url;
  const put = (id, t) => { $(id).textContent = t; };
  put("p2", page.h2); put("p6", page.h6); put("mins", (FULL / RATE / 60).toFixed(1).replace(/\.0$/, "")); put("fw", W.field.west); put("fg", W.field.greenland); put("yrs", num(W.core.years)); put("lowm", num(W.lowest.metres)); put("lowy", num(W.lowest.years)); put("lown", num(W.lowest.metres / SNOW));
  put("full1", num(FULL)); put("full2", num(W.snow.years_full_cold)); put("bed", num(Math.round(-W.core.bed_m / 100) * 100)); put("nq", num(C.quotes));
  for (const [k, d] of Object.entries(docs).sort((a, b) => a[1].year - b[1].year)) { const li = el("li"), a = el("a", "", d.name); a.href = d.url; li.append(a, `, ${d.year}`); $("srcs").append(li); }
}

/* ---------- hands ---------- */
for (const b of [$("hold"), $("hold2")]) {
  b.addEventListener("pointerdown", (e) => { if (e.button > 0) return; e.preventDefault(); b.focus({ preventScroll: true }); try { b.setPointerCapture(e.pointerId); } catch {} press(); });
  for (const ev of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(ev, release);
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  b.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) press(); } });
  b.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(); } });
  b.addEventListener("blur", release);
}
window.addEventListener("blur", release);
for (const r of document.querySelectorAll("input[name=mode]")) r.addEventListener("change", () => { S.mode = document.querySelector("input[name=mode]:checked").value; tell(); });
$("again").onclick = () => { release(); Object.assign(S, { on: false, years: 0, spans: [], gone: 0, view: LEN * 1.03, fromHold: false, T: 100 }); tell(); interest(); draw(); };

buildFigure(); buildRest(); place(); size(); tell();
new ResizeObserver(size).observe(cv.parentElement);
let seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; $("bar").classList.toggle("on", !seen && S.on); }, { threshold: 0.02 }).observe(document.querySelector(".stage"));
let last = performance.now(), run = true;
function frame(now) {
  if (!run) return;
  const dt = Math.max(0, (now - last) / 1000); last = now;           // time also passes while the page is in another tab
  const before = S.years;
  advance(dt); wind += Math.min(dt, 0.1) * 0.42;
  if (S.years !== before) { tell(); $("bar").classList.toggle("on", !seen && S.on); }
  if (seen) draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
/* for check_page.mjs: stop the clock and let time pass by hand */
window.TSIwork = { stop() { run = false; }, advance(dt) { advance(dt); tell(); draw(); }, state: () => ({ years: S.years, waited: waited(), metres: metres(), T: S.T, mode: S.mode, spans: S.spans.length, view: S.view }), ageAt };
})();
