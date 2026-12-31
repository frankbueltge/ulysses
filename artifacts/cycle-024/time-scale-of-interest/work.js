/* The Time Scale of Interest, as presented. No library. The page draws from data/data.js (built by build.py from the core's
   age model, from data/decl.json and decl2.json to decl4.json, and from two files of the siblings' figures) and from
   data/nouns.js (built by nouns.py). One second is 25 years of snow on the ice, and one year of frost in the ground. */
"use strict";
(() => {
const { W, D, docs, page } = window.TSI;
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const N = window.TSInouns, G = W.ground;
const LEN = W.core.length_m, SNOW = W.snow.now, FULL = W.snow.years_full, MELT = 10;   // with nobody there ice goes ten times as fast as it came
/* the two places: how high it stood, and the years in a second */
const PLACES = { ice: { len: LEN, rate: 25 }, ground: { len: G.bank_m, rate: 1 } };
let at = PLACES.ice;
/* the ground, y years after the thaw: metres frozen from above and from below, until they meet; metres it has risen */
const above = (y) => Math.min(G.frost * Math.sqrt(y), G.lake_m - G.below);
const below = (y) => G.below * Math.sqrt(Math.min(1, y / G.met));
const frozen = (y) => (y >= G.shut ? G.lake_m : above(y) + below(y));
const risen = (y) => Math.min(G.bank_m, y <= G.rise[1] ? y * G.rise[0] : G.rise[0] * G.rise[1] + (y - G.rise[1]) * G.grew);
const whole = (n) => Math.floor(n + 1e-9);
const num = (n) => Math.round(n).toLocaleString("en-US");
const some = (n, word) => `${num(n)} ${word}${Math.round(n) === 1 ? "" : "s"}`;
const years = (n) => some(n, "year");
const about = (n) => `about ${num(Math.round(n / 1000) * 1000)}`;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (n, k) => { const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/* ---------- the state: years gone by, the spans somebody waited, the snow that still lies, the visitor's interest ----------
   lies: the snow on the ground from the foot up, as [first year, years, whether somebody waited] */
const S = { place: "ice", on: false, years: 0, spans: [], lies: [], down: false, mode: "falls", T: 100, fromHold: false, view: LEN * 1.03, gone: 0, lin: false };
const waited = () => S.spans.reduce((s, [a, b]) => s + b - a, 0);
const snows = () => S.place === "ground" || S.down || S.mode === "falls";
const metres = () => (S.place === "ground" ? risen(S.years) : Math.min(LEN, S.lies.reduce((s, l) => s + l[1], 0) * SNOW));
const left = () => (S.place === "ground" ? G.years_full - S.years : FULL - S.lies.reduce((s, l) => s + l[1], 0));   // years until the height is back
const done = () => left() < 1e-6;

/* let some years pass, in which nothing about the visitor changes */
function pass(run) {
  if (snows()) {
    run = Math.min(run, left()); const l = S.lies[S.lies.length - 1];
    if (l && l[2] === S.down && Math.abs(l[0] + l[1] - S.years) < 1e-6) l[1] += run; else if (run > 0) S.lies.push([S.years, run, S.down]);
  } else for (let m = run * MELT; m > 0 && S.lies.length;) { const l = S.lies[S.lies.length - 1], q = Math.min(m, l[1]); l[1] -= q; m -= q; if (l[1] < 1e-9) S.lies.pop(); }
  S.years += run; if (S.down) S.spans[S.spans.length - 1][1] = S.years;
}
function press() {
  if (S.down || done()) return;
  S.on = true; S.down = true; S.spans.push([S.years, S.years]);
  for (const b of [$("hold"), $("hold2")]) b.classList.add("down");
  tell(true);
}
function release() {
  if (!S.down) return;
  const last = S.spans[S.spans.length - 1]; if (last[1] - last[0] < 1) pass(1 - (last[1] - last[0]));   // a touch is a year
  S.down = false;
  for (const b of [$("hold"), $("hold2")]) b.classList.remove("down");
  tell(true); draw();
}
/* let dt seconds pass */
function advance(dt) {
  if (S.on && !done()) { pass(dt * at.rate); if (done()) { if (S.down) release(); else tell(true); } }
  if (S.on) S.gone = Math.min(1, S.gone + dt * 1.6);
  const aim = S.on ? clamp(metres() / 0.62, 6, LEN * 1.03) : LEN * 1.03;
  S.view *= Math.pow(aim / S.view, 1 - Math.exp(-Math.min(dt, 5) * 1.5));
  if (S.fromHold || S.down) { const w = Math.max(1, waited()); if (Math.abs(w - S.T) > 0.4) { S.T = w; S.fromHold = true; interest(); } }
}

/* ---------- what the page says about it ---------- */
const TEXT = {
  ice: {
    suppose: "Suppose the ice of West Antarctica is gone and the sea stays out. Press, and snow falls as it falls there today, 25 years in a second. The whole height takes about ten minutes. Hold for as long as you are interested.",
    years: "years gone by", met: "metres back",
  },
  ground: {
    suppose: "Suppose this bank of the Lena delta is gone and the river stays away. Press, and the ground freezes as it did under a drained lake in Canada, one year in a second: two seconds to the first answer, nearly seven hours to the last.",
    years: "years gone", met: `of ${G.lake_m} metres frozen`,
  },
};
const cm = (m) => (m > 0 && m < 0.0999 ? (m * 100).toFixed(1).replace(/\.0$/, "") : num(m * 100));
const up = (m) => (m < 1 ? `${cm(m)} centimetres` : `${m.toFixed(1)} metres`);
function tellIce(say, w) {
  const with_ = `With an interest of ${years(Math.max(1, w))}, the height is irreversible.`;
  if (!S.on) say(`On the left stands the ice as it was drilled: ${num(LEN)} metres, ${num(W.core.years)} years of snow. On the right, nothing yet.`);
  else if (done()) say(`The height is back after `, [years(whole(S.years))], `. Somebody waited for ${num(w)} of them. No year of the old ice is in it.`);
  else if (!snows()) say(...(metres() < 0.005 ? [`Nobody is keeping it cold, and `, ["nothing is left"], ` of the ${years(w)} you waited.`] : [`Nobody is keeping it cold. The ice goes ten times as fast as it came: `, [`${num(metres())} metres`], ` are left.`]));
  else if (S.down) say(S.mode === "falls" ? "You are waiting. " : "You are keeping it cold. ", "It is white again since the first winter. Its height is ", [about(FULL)], ` years of today’s snow. ${with_}`);
  else say(`You let go after `, [years(w)], `. The snow has not noticed. It is white again since the first winter; its height is ${about(FULL)} years of today’s snow. ${with_}`);
}
function tellGround(say, w) {
  const y = whole(S.years), back = y < 1 ? "The first winter. " : y < 2 ? "Frozen again since the first winter. " : y < G.shut ? "Frozen again, and since the second year ‘permafrost’ again, as the word is defined. " : `Frozen again right through, ${G.lake_m} metres, since the tenth year. `;
  if (!S.on) say(`On the left stands a bank of the Lena as it was measured: ${G.bank_m} metres of frozen earth and ice, at its foot 52,000 years old. On the right, the ground without it, thawed.`);
  else if (done()) say(`The height is back after `, [years(y)], `. Somebody waited for ${num(w)} of them. No year of the old ground is in it.`);
  else say(S.down ? "" : `You let go after ${years(w)}. The winters go on. `, back, `The ground is `, [`${up(risen(Math.max(1, y)))} higher`], `. To stand as high again it takes ${about(G.years_full)} years, at its best pace.`);
}
function tell(loud) {
  const w = whole(waited()), y = whole(S.years), hands = S.spans.length, ground = S.place === "ground";
  $("cYears").textContent = num(y); $("cWait").textContent = num(w); $("cYearsL").textContent = TEXT[S.place].years; $("cMetL").textContent = TEXT[S.place].met;
  $("cMet").textContent = num(whole(ground ? frozen(y) : metres())); $("cUp").textContent = cm(risen(y));
  $("cUpBox").hidden = !ground; $("cYears").closest(".count").classList.toggle("four", ground); $("cWaitL").textContent = hands > 1 ? `waited for, ${hands} times` : "you waited";
  const v = $("verdict"); v.replaceChildren();
  (ground ? tellGround : tellIce)((...parts) => parts.forEach((p) => v.append(Array.isArray(p) ? el("b", "", p[0]) : p)), w);
  if (loud) $("aloud").textContent = S.down ? "" : v.textContent;             // read out when the hand is off, not at every frame
  $("barT").textContent = S.on ? `${years(y)}, ${num(w)} waited for` : "";
  /* the bar: how much of it is back, with the part somebody waited for */
  const bar = $("barG"), bits = []; let from = 0;
  if (ground) for (const [a, b] of S.spans) bits.push([frozen(a) / G.lake_m, frozen(b) / G.lake_m]);
  else for (const [, n, held] of S.lies) { if (held) bits.push([from / FULL, (from + n) / FULL]); from += n; }
  bar.firstElementChild.style.width = 100 * (ground ? frozen(S.years) / G.lake_m : metres() / LEN) + "%";
  while (bar.children.length - 1 < bits.length) bar.append(el("u"));
  while (bar.children.length - 1 > bits.length) bar.lastElementChild.remove();
  bits.forEach(([a, b], i) => { const u = bar.children[i + 1]; u.style.left = 100 * a + "%"; u.style.width = 100 * (b - a) + "%"; });
  const idle = done(), kept = !ground && S.mode === "kept"; $("hold").disabled = idle; $("hold2").disabled = idle;
  $("hold").textContent = idle ? "It is back" : S.down ? (kept ? "Keeping it cold" : "Waiting") : hands ? (kept ? "Press and keep it cold" : "Press and wait again") : "Press and hold to wait";
}
function restart(place) {
  release();
  if (place) { S.place = place; at = PLACES[place]; $("suppose").textContent = TEXT[place].suppose; $("sw").hidden = place === "ground"; }
  Object.assign(S, { on: false, years: 0, spans: [], lies: [], gone: 0, view: LEN * 1.03, fromHold: false, T: 100 });
  $("bar").classList.remove("on"); tell(); interest(); draw();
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
  let foot = 0; const lies = S.lies.map(([a, n, held]) => { const l = [foot, foot + n, held, a - foot]; foot += n; return l; }); let k = lies.length - 1;   // from, to, held, and what to add for the year
  for (let r = 0; r < rows; r++) {                         // from the top row down
    const h1 = top - r * mPer, h0 = Math.max(0, h1 - mPer), deep = clamp((top - h1) / 90, 0, 1);
    let c;
    if (kind === "old") {
      const a = ageAt(h0), b = ageAt(h1), per = Math.max(1e-6, a - b), n = b, fall = clamp(h1 / LEN, 0, 1);
      c = ramp(OLD, clamp(0.62 - 0.5 * fall + 0.62 * shade(n, OLDG, per), 0, 1));
    } else {
      const s0 = h0 / SNOW, s1 = h1 / SNOW; let held = false;
      while (k > 0 && lies[k][0] >= s1) k--;
      for (let j = k; j >= 0 && lies[j][1] > s0 && !held; j--) held = lies[j][2];
      const y0 = s0 + (lies[k] ? lies[k][3] : 0);
      let t = 0.12 + 0.62 * deep + 0.42 * shade(y0, NEWG, 1 / yearPx);
      if (yearPx > 3) { const f = y0 - Math.floor(y0); t += 0.34 * smooth(3, 9, yearPx) * (smooth(0.7, 0.98, f) - 0.25 * smooth(0, 0.3, f)); }
      c = ramp(held ? WARM : COLD, clamp(t, 0, 1));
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
const yearAt = (h) => { let s = h / SNOW; for (const [a, n] of S.lies) { if (s <= n) return a + s; s -= n; } return S.years; };   // the year whose snow lies this high
const nice = (x) => { const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return p * (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10); };
const flakes = Array.from({ length: 150 }, (_, i) => [hash(i, 21), hash(i, 22), 0.35 + hash(i, 23), 0.5 + 1.3 * hash(i, 24)]);
let wind = 0;
const F = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

function draw() { if (CW) (S.place === "ground" ? drawGround : drawIce)(); }
function drawIce() {
  const narrow = CW < 520, base = CH - (narrow ? 44 : 52), topPad = narrow ? 34 : 44, scale = (base - topPad) / S.view;
  const oldX = narrow ? 10 : 24, oldW = CW * (narrow ? 0.27 : 0.24), newX = CW * (narrow ? 0.45 : 0.42), stripW = narrow ? 13 : 20, stripX = CW - stripW - (narrow ? 12 : 34), newW = stripX - newX - (narrow ? 22 : 84);
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sky = cx.createLinearGradient(0, 0, 0, CH); sky.addColorStop(0, "#081018"); sky.addColorStop(1, "#12222f");
  cx.fillStyle = sky; cx.fillRect(0, 0, CW, CH);
  const hNew = metres(), topNew = base - hNew * scale;
  /* falling snow, over the place where it stays */
  const falls = S.on && !done() && snows();
  cx.fillStyle = "#dfeaf2";
  for (const [a, b, v, r] of flakes) {
    const y = ((b + wind * v) % 1) * (topNew + 10), x = newX + ((a + 0.04 * Math.sin(wind * 3 * v + a * 9) + 1) % 1) * newW;
    cx.globalAlpha = (falls ? 0.75 : 0.16) * (0.4 + 0.6 * v);
    cx.fillRect(x, y, r, falls ? r * 2.2 : r);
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
    if (h <= hNew - 9 / scale) halo(narrow ? num(yearAt(h)) : `year ${num(yearAt(h))}`, newX + newW / 2, y, "center", "#0b1620", "rgba(255,255,255,.62)");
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
    cx.fillStyle = "#f0a452"; let s = 0; for (const [, n, held] of S.lies) { s += n; if (held) { const y1 = base - ((s * SNOW) / LEN) * sH, q = Math.max(1, ((n * SNOW) / LEN) * sH); cx.fillRect(stripX - 3, Math.min(base - 1, y1), stripW + 6, q); } }
  }
  cx.fillStyle = "#93a7b5"; cx.textAlign = "right"; cx.fillText(`${num(LEN)} m`, CW - (narrow ? 4 : 14), sTop - 12);
  /* the years somebody waited, named */
  let top = 0, mark = null; for (const [, n, held] of S.lies) { top += n; if (held) mark = [top - n, top]; }
  if (mark && !narrow) {
    const y = base - ((mark[0] + mark[1]) / 2) * SNOW * scale, ly = clamp(y, 30, base - 8), x0 = newX + newW + 4;
    if (y > -20) { cx.strokeStyle = "#f0a452"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x0, y); cx.lineTo(x0 + 9, ly); cx.stroke(); cx.fillStyle = "#f0b06c"; cx.textAlign = "left"; cx.font = `12.5px ${F}`; cx.fillText(S.down ? "you wait" : "you", x0 + 12, ly - 1); if (!S.down) cx.fillText("waited", x0 + 12, ly + 12); }
  }
  /* how high the picture is, so that the way from the whole ice to the first snow can be seen */
  cx.textAlign = "left"; cx.font = `${narrow ? 11 : 13}px ${F}`; const high = `this picture: ${num(S.view)} metres high`;
  cx.fillStyle = "#0b151e"; cx.fillRect(oldX - 4, 0, cx.measureText(high).width + 10, narrow ? 23 : 33); cx.fillStyle = "#b6c6d1"; cx.fillText(high, oldX, narrow ? 16 : 22);
  if (narrow) tally(newX + newW / 2, 40);
}
/* on a phone the count stands in the picture, where the thumb does not cover it */
function tally(x, y) {
  if (!S.on) return;
  cx.textAlign = "center"; cx.textBaseline = "alphabetic"; cx.font = `22px Georgia,serif`; const t = years(whole(S.years)), u = `${num(whole(waited()))} waited for`, w = Math.max(cx.measureText(t).width, 84) + 14;
  cx.fillStyle = "rgba(8,16,24,.6)"; cx.fillRect(x - w / 2, y - 20, w, 44); cx.fillStyle = "#f2f7fa"; cx.fillText(t, x, y); cx.fillStyle = "#f0b06c"; cx.font = `12px ${F}`; cx.fillText(u, x, y + 16);
}
/* ---------- the frozen ground: up slowly, down fast, at one scale ---------- */
const bankAge = (h) => { const A = G.ages; let i = 1; while (i < A.length - 1 && A[i][0] < h) i++; const [[h0, a0], [h1, a1]] = [A[i - 1], A[i]]; return h1 > h0 ? a0 + ((a1 - a0) * (h - h0)) / (h1 - h0) : a1; };
const gaps = G.ages.filter((a, i) => i && a[0] === G.ages[i - 1][0]).map((a) => [a[0], G.ages[G.ages.indexOf(a) - 1][1] - a[1]]);
let still = null;                                          // the bank and the two grounds, drawn once for each size
function stage() {
  const narrow = CW < 520, top = narrow ? 30 : 40, foot = narrow ? 8 : 12, scale = (CH - top - foot) / (G.bank_m + G.lake_m + 2.5), base = top + (G.bank_m + 1) * scale;
  return { narrow, scale, base, bankW: CW * (narrow ? 0.27 : 0.25), x0: CW * (narrow ? 0.27 : 0.25), end: CW };
}
function paint() {
  const { scale: k, base, bankW } = stage(), make = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * DPR)); c.height = Math.max(1, Math.round(h * DPR)); const g = c.getContext("2d"); g.scale(DPR, DPR); return [c, g]; };
  const grain = (g, w, h, n, light, dark, seed) => { for (let i = 0; i < n; i++) { g.fillStyle = hash(i, seed) > 0.5 ? light : dark; g.globalAlpha = 0.1 + 0.25 * hash(i, seed + 1); g.fillRect(hash(i, seed + 2) * w, hash(i, seed + 3) * h, 1 + 5 * hash(i, seed + 4), 1); } g.globalAlpha = 1; };
  /* the bank: earth in bands, belts of ice bent up against the wedges, wedges as wide as a room */
  const H = G.bank_m * k, [bank, g] = make(bankW, H), wedges = [0.17, 0.75].map((x, i) => [x * bankW, (i ? 4.2 : 3.4) * k]);
  const soil = g.createLinearGradient(0, 0, 0, H); soil.addColorStop(0, "#6b5846"); soil.addColorStop(0.3, "#55463a"); soil.addColorStop(1, "#3c332d"); g.fillStyle = soil; g.fillRect(0, 0, bankW, H);
  grain(g, bankW, H, 900, "#93806a", "#2a231e", 40);
  const bend = (x) => wedges.reduce((s, [wx, w]) => s + Math.exp(-Math.pow((x - wx) / (w * 0.8), 2)), 0);
  for (let y = 5; y < H; y += Math.max(2.2, 0.42 * k * (0.7 + 0.6 * hash(Math.round(y), 50)))) {
    g.strokeStyle = `rgba(188,208,218,${0.12 + 0.35 * hash(Math.round(y), 51)})`; g.lineWidth = 0.6 + 1.2 * hash(Math.round(y), 52); g.beginPath();
    for (let x = 0; x <= bankW; x += 4) g.lineTo(x, y - 0.8 * k * bend(x)); g.stroke();
  }
  for (const [wx, w] of wedges) {
    const cap = 1.5 * k, edge = (y, side) => wx + side * (w / 2) * (0.35 + 0.65 * smooth(0, 3 * k, y - cap)) * (0.86 + 0.22 * hash(Math.floor(y / (1.6 * k)), 60 + side + wx) + 0.1 * Math.sin(y / (0.7 * k)));
    g.beginPath(); for (let y = cap; y <= H; y += 3) g.lineTo(edge(y, -1), y); for (let y = H; y >= cap; y -= 3) g.lineTo(edge(y, 1), y); g.closePath();
    const ice = g.createLinearGradient(wx - w / 2, 0, wx + w / 2, 0); ice.addColorStop(0, "#8fa6b2"); ice.addColorStop(0.45, "#cfdde4"); ice.addColorStop(1, "#7d95a2"); g.fillStyle = ice; g.fill();
    g.save(); g.clip(); for (let i = 0; i < 26; i++) { g.strokeStyle = hash(i, 71) > 0.5 ? "rgba(255,255,255,.4)" : "rgba(60,80,92,.35)"; g.lineWidth = 0.7; const x = wx + (hash(i, 72) - 0.5) * w; g.beginPath(); g.moveTo(x, cap); g.lineTo(wx + (x - wx) * 0.9, H); g.stroke(); } g.restore();
  }
  g.fillStyle = "#59653f"; g.fillRect(0, 0, bankW, Math.max(2, 0.25 * k));
  for (const [h] of gaps) { g.fillStyle = "rgba(10,14,18,.75)"; g.fillRect(0, H - h * k - 0.5, bankW, 1.5); }
  /* the ground below: thawed, and frozen */
  const D = CH - base, [mud, m] = make(CW, D), wet = m.createLinearGradient(0, 0, 0, D); wet.addColorStop(0, "#5a4634"); wet.addColorStop(1, "#33281f"); m.fillStyle = wet; m.fillRect(0, 0, CW, D); grain(m, CW, D, 2600, "#8a7055", "#1c1510", 80);
  const [hard, f] = make(CW, D), cold = f.createLinearGradient(0, 0, 0, D); cold.addColorStop(0, "#7e98a6"); cold.addColorStop(1, "#4a6373"); f.fillStyle = cold; f.fillRect(0, 0, CW, D); grain(f, CW, D, 2200, "#c4d6df", "#2c3f4b", 90);
  for (let y = 4, i = 0; y < D; y += 5 + 9 * hash(i, 95), i++) { f.strokeStyle = `rgba(220,234,241,${0.12 + 0.3 * hash(i, 96)})`; f.lineWidth = 0.8; let x = -40 * hash(i, 97); while (x < CW) { const l = 30 + 110 * hash(x, 98 + i); f.beginPath(); f.moveTo(x, y); f.quadraticCurveTo(x + l / 2, y + 2.4 * (hash(x, 99) - 0.5), x + l, y); f.stroke(); x += l + 14 + 40 * hash(x, 100 + i); } }
  still = { key: `${CW} ${CH} ${DPR}`, bank, mud, hard };
}
function drawGround() {
  const { narrow, scale: k, base, bankW, x0, end } = stage(); if (!still || still.key !== `${CW} ${CH} ${DPR}`) paint();
  const y = S.years, deep = above(y), under = y >= G.shut ? G.lake_m - deep : below(y), bottom = Math.min(CH, base + G.lake_m * k), run = S.on && !done(), season = y - Math.floor(y), winter = !S.on || season < 0.55, w = end - x0;
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  const sky = cx.createLinearGradient(0, 0, 0, base); sky.addColorStop(0, "#081018"); sky.addColorStop(1, "#1b303f"); cx.fillStyle = sky; cx.fillRect(0, 0, CW, CH);
  if (run) for (const [a, b, v, r] of flakes) { const fy = ((b + wind * v) % 1) * base, fx = x0 + ((a + 0.05 * Math.sin(wind * 3 * v + a * 9) + 1) % 1) * w; cx.fillStyle = "#dfeaf2"; cx.globalAlpha = (winter ? 0.7 : 0.12) * (0.4 + 0.6 * v); cx.fillRect(fx, fy, r, r * 2); }
  cx.globalAlpha = 1;
  /* below: old frost, the thawed bowl, the new frost with the years somebody waited */
  cx.drawImage(still.hard, 0, base, CW, CH - base); cx.fillStyle = "rgba(8,16,24,.45)"; cx.fillRect(0, base, CW, CH - base);
  cx.save(); cx.beginPath(); cx.moveTo(x0, base); cx.lineTo(x0 + 7 * k * 0.35, bottom - 9 * k); cx.quadraticCurveTo(x0 + 7 * k * 0.6, bottom, x0 + 12 * k * 0.6, bottom); cx.lineTo(end, bottom); cx.lineTo(end, base); cx.closePath(); cx.clip();
  cx.drawImage(still.mud, 0, base, CW, CH - base);
  if (deep > 0) {
    cx.save(); cx.beginPath(); cx.rect(x0, base, w, deep * k); cx.rect(x0, bottom - under * k, w, under * k); cx.clip(); cx.drawImage(still.hard, 0, base, CW, CH - base); cx.restore();
    for (const [a, b] of S.spans) { cx.fillStyle = "rgba(240,154,62,.66)"; const p = above(a) * k, q = above(b) * k; if (a < G.shut) { cx.fillRect(x0, base + p, w, Math.max(1, q - p)); const u = below(a) * k, v = (b >= G.shut ? G.lake_m - deep : below(b)) * k; if (v > u) cx.fillRect(x0, bottom - v, w, v - u); } }
    if (y < G.shut) { cx.fillStyle = "#eef6fa"; cx.fillRect(x0, base + deep * k - 1, w, 2); cx.fillRect(x0, bottom - under * k - 1, w, 2); }
    /* each summer thaws a little of the top again */
    if (run && !winter) { const d = 0.7 * k * Math.sin(((season - 0.55) / 0.45) * Math.PI); cx.save(); cx.beginPath(); cx.rect(x0, base, w, Math.max(0, d)); cx.clip(); cx.drawImage(still.mud, 0, base, CW, CH - base); cx.restore(); }
    /* wedges of new ice: they open in the first winter and stop after about twelve years, when plants hold the snow */
    const wide = 0.03 * Math.min(12, y);
    for (let i = 0; i < 7; i++) { const wx = x0 + w * (0.09 + 0.135 * i + 0.03 * hash(i, 31)), q = Math.max(1, wide * k); cx.fillStyle = "#f4fafd"; cx.beginPath(); cx.moveTo(wx - q / 2, base); cx.lineTo(wx + q / 2, base); cx.lineTo(wx, base + Math.min(2, deep) * k); cx.closePath(); cx.fill(); }
  }
  cx.restore();
  if (S.on) { const grown = clamp((y - 3) / 9, 0, 1); if (grown > 0) { cx.strokeStyle = "#7f8f5a"; cx.lineWidth = 1; for (let i = 0; i < 90; i++) { const px = x0 + w * hash(i, 33), t = (0.4 + 1.1 * hash(i, 34)) * k * grown; cx.beginPath(); cx.moveTo(px, base); cx.lineTo(px + (hash(i, 35) - 0.5) * 5, base - t); cx.stroke(); } } }
  if (S.down) {                                             // somebody, at the scale of the bank
    const X = x0 + w * 0.3, m = k * 1.75; cx.fillStyle = "#f0a452"; cx.beginPath(); cx.arc(X, base - m * 0.92, m * 0.085, 0, 7); cx.fill();
    cx.beginPath(); cx.moveTo(X - m * 0.1, base - m * 0.8); cx.lineTo(X + m * 0.1, base - m * 0.8); cx.lineTo(X + m * 0.17, base - m * 0.38); cx.lineTo(X + m * 0.1, base - m * 0.36); cx.lineTo(X + m * 0.09, base); cx.lineTo(X + m * 0.02, base); cx.lineTo(X, base - m * 0.34); cx.lineTo(X - m * 0.02, base); cx.lineTo(X - m * 0.09, base); cx.lineTo(X - m * 0.1, base - m * 0.36); cx.lineTo(X - m * 0.17, base - m * 0.38); cx.closePath(); cx.fill();
  }
  if (metres() * k >= 1) { cx.fillStyle = "#9cc4de"; cx.fillRect(x0, base - metres() * k, w, metres() * k); }
  cx.fillStyle = "#c9d6dd"; cx.fillRect(x0, base - 0.5, w, 1);
  /* the bank */
  const H = G.bank_m * k; cx.globalAlpha = 1 - 0.86 * S.gone; cx.drawImage(still.bank, 0, base - H, bankW, H); cx.globalAlpha = 1;
  if (S.gone > 0) { cx.save(); cx.strokeStyle = `rgba(190,214,230,${0.5 * S.gone})`; cx.setLineDash([4, 4]); cx.beginPath(); cx.moveTo(0, base - H); cx.lineTo(bankW, base - H); cx.lineTo(bankW, base); cx.stroke(); cx.restore(); }
  const fs = narrow ? 10.5 : 12.5; cx.font = `${fs}px ${F}`; cx.textBaseline = "middle";
  for (const h of narrow ? [3, 13, 22] : [2, 7, 12, 19, 23.4]) { const a = Math.max(500, bankAge(h)), t = num(a < 1000 ? 500 : Math.round(a / 1000) * 1000); halo(narrow ? t : `${t} years old`, bankW / 2, base - h * k, "center", "#f2f7fa"); }
  if (!narrow) { cx.textAlign = "left"; cx.fillStyle = "#93a7b5"; cx.font = `11.5px ${F}`; for (const [h, n] of gaps) cx.fillText(`${num(n)} years missing`, bankW + 8, base - h * k); }
  /* the ladder: what is back, and when */
  const lx = end - (narrow ? 10 : 26), mark = (dy, long, short, is, isLong) => {
    const yy = base + dy; cx.font = `${is ? "600 " : ""}${fs}px ${F}`; cx.textAlign = "right"; cx.textBaseline = "middle"; const t = narrow ? short : long, tw = cx.measureText(t).width;
    cx.strokeStyle = is ? "#ffffff" : "rgba(190,214,230,.6)"; cx.lineWidth = is ? 2 : 1; cx.setLineDash(is ? [] : [3, 4]); cx.beginPath(); cx.moveTo(x0 + (dy < 0 ? 0 : 0), yy); cx.lineTo(lx, yy); cx.stroke(); cx.setLineDash([]);
    cx.fillStyle = is ? "#f4fafd" : "rgba(8,16,24,.72)"; cx.fillRect(lx - tw - 12, yy + (dy < 0 ? 4 : -22), tw + 12, 18); cx.fillStyle = is ? "#0b1620" : "#d6e2ea"; cx.fillText(t, lx - 6, yy + (dy < 0 ? 13 : -13));
  };
  mark(-H, `as high again: ${about(G.years_full)} years`, `as high: ${about(G.years_full)} years`, done());
  mark(above(2) * k, "‘permafrost’ again, as the word is defined: 2 years", "‘permafrost’: 2 years", y >= 2);
  mark(above(G.shut) * k, "frozen right through: within ten years", "right through: 10 years", y >= G.shut);
  cx.font = `${narrow ? 11 : 13}px ${F}`; cx.textAlign = "center"; cx.textBaseline = "alphabetic"; cx.fillStyle = "#d6e2ea";
  if (S.down) { cx.textAlign = "left"; const tx = x0 + w * 0.3 + (narrow ? 8 : 14), ty = base - 1.75 * k - 4; cx.fillStyle = "rgba(8,16,24,.7)"; cx.fillRect(tx - 4, ty - 12, cx.measureText("you wait").width + 8, 17); cx.fillStyle = "#f0b06c"; cx.fillText("you wait", tx, ty); }
  if (narrow) tally(x0 + w * 0.62, base - H + 58);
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
const TAG = { irr: "irreversible", not: "not irreversible", may: "perhaps", more: "not said" }, KNOWN = { irr: "not told in time", not: "told in time", may: "perhaps" };
function source(id, where) { const d = docs[id], a = el("a", "", d.name); a.href = d.url; const s = el("span", "src"); s.append(a, `, ${d.year}${page[where] ? `, p. ${page[where]}` : ""}`); return s; }
function buildFigure() {
  const fig = $("fig"), F = W.field; fig.replaceChildren(); lanes.length = 0; S.axes = [];
  const axis = () => { const r = el("div", "r a"), l = el("div", "ax"); r.append(el("div", "t"), l, el("div")); fig.append(r); S.axes.push(l); };
  const group = (t) => fig.append(el("p", "gh", t));
  /* a row is one line: what, how long, and the verdict for this interest. Pressed, it gives its words and its source */
  const row = (title, say, src, bar, cls, tag, count = true, names = TAG) => {
    const r = el("details", "r"), m = el("summary"), lane = el("span", "lane"), g = el("span", "tag"), more = el("div", "say");
    if (say) more.append(el("q", "", say)); if (src) more.append(src);
    if (bar) { const i = el("i", cls); lane.append(i); lanes.push({ i, bar }); }
    const u = el("u"); lane.append(u); lanes.push({ u });
    m.append(el("span", "t", title), lane, g); r.append(m, more); fig.append(r);
    if (tag) lanes.push({ g, tag, count, names });
    return { lane, g };
  };
  const reck = (...t) => { const s = el("span", "src"); s.append(...t); return s; }, name = (id) => D.short[id];
  group("How long is human? And what stands in for it"); axis();
  for (const h of D.human) { const s = source(h.doc, h.id); if (h.read) s.append(`; the bar is our reading, ${h.read}`); row(name(h.id), h.say, s, h.years, "h"); }
  group("How long until it is back?");
  for (const b of D.back) { const s = source(b.doc, b.id); if (b.note) s.append(`; ${b.note}`); row(name(b.id), b.say, s, b.years, "b" + (b.open ? " open" : ""), b); }
  row("The height of this ice, told in snow", null, reck(`reckoned here, not counted above: ${about(FULL).slice(6)} years of today’s snow, ${about(W.snow.years_full_cold).slice(6)} of the last ice age’s`), [FULL, W.snow.years_full_cold], "b", { years: [FULL, W.snow.years_full_cold], open: false }, false);
  group("And what is “it”? One bank of frozen ground, three answers");
  row("‘Permafrost’, as the word is defined", "remains at or below 0°C for at least two consecutive years", source("AR6G", "pf21"), [2, 2], "b", { years: [2, 2], open: false }, false);
  row("Frost right through the thawed ground", "within a decade following drainage", (() => { const s = source("ONE11", "one3"); s.append(`; ${G.lake_m} metres, under a drained lake in Canada`); return s; })(), [G.met, G.shut], "b", { years: [G.met, G.shut], open: false }, false);
  row("The height of the bank", null, reck(`reckoned here: ${about(G.years_full).slice(6)} years at its faster pace, ${num(G.years_was)} as it was`), [G.years_full, G.years_was], "b", { years: [G.years_full, G.years_was], open: false }, false);
  group("How long until anybody could tell whether it runs on, once the warming has ended?");
  for (const [k, title] of [["west", "West Antarctica"], ["greenland", "Greenland"]]) {
    const f = F[k], a = el("a", "", "The Field, Would It Stop, its paper"), bar = [f.every_50, f.every_200]; a.href = F.paper;
    row(title, null, reck(`about ${f.about} years if a runaway loss doubles every hundred years, ${f.every_50} if every fifty, ${f.every_200} if every two hundred. Whoever knew how slowly harmless ice answers would need ${f.if_slowness_known.join(" to ")}, at a hundred. With made ice, and no forecast. `, a, ", 2026"), bar, "k", { years: bar, open: false }, false, KNOWN);
  }
  group("What no interest brings back");
  for (const g of D.forgood) {
    const own = g.id === "f3", x = row(g.what, own ? null : g.say, own ? reck(`${num(W.core.years)} of them in this core, the last from 2006`) : source(g.doc, g.id), null, "");
    x.lane.append(el("s", "", "no number of years")); x.g.append(el("b", "", "irreversible")); x.g.classList.add("irr");
  }
  axis();
}
/* ---------- one loss and its seven readers: an interest that begins on the day of reading ---------- */
const FROM = 2012, TO = 2032, yearOf = (s) => { const [y, m, d] = s.split("-").map(Number); return y + (m - 1) / 12 + (d - 1) / 365.25; }, at_ = (y) => clamp((100 * (y - FROM)) / (TO - FROM), 0, 100);
const seven = [], LOSS = [yearOf(D.loss.from), yearOf(D.loss.to)];
function buildReaders() {
  const host = $("seven"), top = el("div", "top"), ax = el("div", "ax");
  for (const y of [2012, 2017, 2022, 2027, 2032]) { const s = el("span", "", y); s.style.left = at_(y) + "%"; ax.append(s); }
  const e = el("em", "", "the loss"); e.style.left = (at_(LOSS[0]) + at_(LOSS[1])) / 2 + "%"; ax.append(e);
  top.append(el("div", "d"), el("div", "w"), ax, el("div", "tag")); host.append(top);
  for (const q of D.readers) {
    const p = el("div", "p"), a = el("a", "", q.to[0].toUpperCase() + q.to.slice(1)), w = el("div", "w"), lane = el("div", "lane"), loss = el("em"), i = el("i"), b = el("b"), g = el("div", "tag"), d = yearOf(q.date);
    a.href = docs[q.doc].url; w.append(a, ". ", q.say);
    loss.style.left = at_(LOSS[0]) + "%"; loss.style.width = at_(LOSS[1]) - at_(LOSS[0]) + "%"; b.style.left = i.style.left = at_(d) + "%"; lane.append(loss, i, b);
    p.append(el("div", "d", q.day || new Date(q.date + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })), w, lane, g); host.append(p); seven.push({ q, d, i, g });
  }
  for (const c of [1, 4, 10, 25, 100]) { const b = el("button", "", years(c)); b.type = "button"; b.dataset.t = c; b.setAttribute("aria-label", `An interest of ${years(c)}`); b.onclick = () => choose(c); $("chips2").append(b); }
}
const reaches = (q, T) => (q.wait <= 0 ? "after" : T >= q.wait ? "in" : "before");
function readers(T) {
  for (const { q, d, i, g } of seven) {
    const r = reaches(q, T); i.style.width = Math.max(0.4, at_(d + T) - at_(d)) + "%"; i.className = (r === "in" ? "" : "past") + (d + T > TO ? " on" : "");
    g.className = "tag " + r; g.replaceChildren(el("b", "", { in: "reaches the loss", before: "over before it", after: "told after it" }[r]));
  }
  const hit = seven.filter(({ q }) => reaches(q, T) === "in").map(({ q }) => q.id), t = $("readT"); t.replaceChildren(`With an interest of ${years(T)} the loss lay ahead and within reach for `);
  t.append(el("b", "", ["none", "one", "two"][hit.length] + " of the seven"), hit.length === 0 ? ". It came later than their interest lasted, or they were told afterwards." : hit.length === 1 ? ": the reader of March 2021. That reader was told that “no talik has developed so far”." : ": the reader of 2013, who was given a calculation, and the reader of March 2021, who was told that “no talik has developed so far”.");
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
  for (const b of [...$("chips").children, ...$("chips2").children]) b.setAttribute("aria-pressed", String(!S.fromHold && +b.dataset.t === Math.round(T)));
  for (const l of lanes) {
    if (l.u) l.u.style.left = x + "%";
    if (l.tag) { const v = verdictOf(l.tag, T); if (l.count) n[v]++; l.g.className = "tag " + v; l.g.replaceChildren(el("b", "", l.names[v])); }
  }
  const all = n.irr + n.not + n.may + n.more, t = $("tally"); t.replaceChildren();
  t.append(`With an interest of ${years(T)}, `, el("b", "", `the loss is irreversible by ${n.irr} of these ${all} answers`), n.not ? ` and not by ${n.not}.` : ".", n.may + n.more ? ` The other ${n.may + n.more === 1 ? "one leaves" : `${n.may + n.more} leave`} it open.` : "", " Three more losses stay whatever you choose.");
  readers(T);
  /* the two clauses */
  $("pairNew").querySelector(".h").style.width = clamp((100 * T) / 90000, 0, 100) + "%";
  $("pairNew").querySelector("span").textContent = `your interest: ${years(T)}`;
  const sheet = D.back.find((b) => b.id === "b7"), v = verdictOf(sheet, T);
  $("newV").textContent = { irr: `Irreversible, for an interest of ${years(T)}.`, may: `Perhaps, for an interest of ${years(T)}: the words allow both.`, not: `Not irreversible, for an interest of ${years(T)}.` }[v];
}
const choose = (c) => { S.fromHold = false; S.T = c; $("T").value = Math.log10(c); interest(); };
function buildRest() {
  const chips = [1, 4, 25, 100, 1000, 10000, 100000];
  for (const c of chips) { const b = el("button", "", num(c)); b.type = "button"; b.dataset.t = c; b.setAttribute("aria-label", `An interest of ${years(c)}`); b.onclick = () => choose(c); $("chips").append(b); }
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
  put("p2", page.h2); put("p6", page.h6); put("fw", W.field.west.about); put("fg", W.field.greenland.about); put("only1", word[W.readers.only_one[0]]); put("only2", word[W.readers.only_one[1]]); put("alt1", word[W.readers.only_one_by_the_network[0]]); put("alt2", word[W.readers.only_one_by_the_network[1]]);
  const [west, green] = W.may.sheets; put("rw", west.range.join(" to ")); put("rg", green.range.join(" to ")); put("uw", west.until[0]); put("ug", green.until[0]); put("m1", west.until.slice(1).join(" and ")); put("m2", green.until.slice(1).join(" and ")); put("gm", G.bank_m);
  put("srcOld", `Glossary of 2013, p. ${page.cl13}; in the same sense 2014, 2018 and twice in 2019`); put("srcNew", `Glossary of 2021, p. ${page.rule21}; word for word again 2022 and 2023`); put("yrs", num(W.core.years)); put("lowm", num(W.lowest.metres)); put("lowy", num(W.lowest.years)); put("lown", num(W.lowest.metres / SNOW));
  put("full1", num(FULL)); put("full2", num(W.snow.years_full_cold)); put("bed", num(Math.round(-W.core.bed_m / 100) * 100)); put("nq", num(C.quotes));
  for (const [k, d] of Object.entries(docs).sort((a, b) => a[1].year - b[1].year)) { const li = el("li"), a = el("a", "", d.name); a.href = d.url; li.append(a, `, ${d.year}`); $("srcs").append(li); }
}

/* ---------- section two: irreversible, what? ---------- */
const KINDS = [["movement", "Something that moves"], ["loss", "Loss, removal, destruction"], ["change", "A change, of any kind"], ["follows", "What follows from it"]];
const phrase = (q, bits) => {                              // the sentence, with the words that were read marked in it
  const flat = (s) => s.replace(/[‐‑–]/g, "-").toLowerCase(), low = flat(q), hit = [];
  for (const [w, cls] of bits) if (w) { let i = low.indexOf(flat(w)); if (cls === "") { const k = low.indexOf("irrevers"); let best = i; for (; i >= 0; i = low.indexOf(flat(w), i + 1)) if (Math.abs(i - k) < Math.abs(best - k)) best = i; i = best; } if (i >= 0) hit.push([i, i + w.length, cls]); }
  hit.sort((a, b) => a[0] - b[0] || (b[2] > a[2] ? 1 : -1)); const out = []; let at = 0;
  for (const [a, b, cls] of hit) { if (a < at) continue; out.push(q.slice(at, a), el("mark", cls, q.slice(a, b))); at = b; }
  out.push(q.slice(at)); return out;
};
function buildWall() {
  const C = N.count, put = (id, t) => { $(id).textContent = t; }; let need = 3;
  put("n259", num(C.sentences)); put("n221", num(C.texts));
  put("ourBack", C.first.back); put("keptBack", C.kept.back); put("ourRuns", C.first.runs); put("keptRuns", C.kept.runs); put("moved", C.kind_moved);
  const show = (r, b) => {
    for (const x of $("wall").querySelectorAll("button")) { x.setAttribute("aria-pressed", String(x === b)); x.tabIndex = x === b ? 0 : -1; }
    let q = r.q; const k = q.toLowerCase().indexOf("irrevers");  // a long passage is cut around the word, at a space
    if (q.length > 420) { let a = Math.max(0, k - 210), z = Math.min(q.length, k + 210); while (a > 0 && q[a - 1] !== " ") a--; while (z < q.length && q[z] !== " ") z++; q = (a ? "… " : "") + q.slice(a, z) + (z < r.q.length ? " …" : ""); }
    const p = el("p"), s = el("p", "src"), a = el("a", "", r.title.length > 130 ? r.title.slice(0, 126).replace(/\s\S*$/, "") + " …" : r.title); a.href = r.doi || `https://openalex.org/${r.id.split(".")[0]}`;
    const [go, no, ask] = r.votes, say = [[no, "it does not come back"], [go, "it goes on by itself"], [ask, "it is only asked, or denied"]].filter(([n]) => n).map(([n, t]) => `${t}: ${n} of 3 readers`);
    p.append("“", ...phrase(q, [[r.called, ""], [r.runs, "go"], [r.back, "no"], [r.asks, "ask"]]), "”"); s.append(a, `${r.year ? `, ${r.year}` : ""}`, el("span", "votes", say.length ? say.join("; ") : "Neither sense, by all three readers")); $("one").replaceChildren(p, s);
  };
  const rows = N.rows.map((r, i) => ({ r, i })).sort((a, b) => (a.r.year || 9999) - (b.r.year || 9999) || a.i - b.i), of = new Map();
  for (const [kind, name] of KINDS) {
    $("wall").append(el("h3", "", `${name}: ${C.kinds[kind]}`)); const p = el("p"); $("wall").append(p);
    for (const { r } of rows) if (r.kind === kind) { const b = el("button", "", r.called); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.onclick = () => show(r, b); of.set(r.id, [r, b]); p.append(b, " "); }
  }
  const paint = () => {                                      // a word has its full colour when enough readers say so, and a dotted line when fewer do
    for (const [r, b] of of.values()) { const [go, no, ask] = r.votes, c = (n, k) => (n >= need ? k : n ? `few ${k}few` : ""); b.className = [c(no, "no"), c(go, "go"), ask >= need && "ask"].filter(Boolean).join(" "); b.setAttribute("aria-label", `${r.called}, ${r.year || "no year"}${no >= need ? ", does not come back" : ""}${go >= need ? ", goes on by itself" : ""}${ask >= need ? ", only asked or denied" : ""}`); }
    for (const b of $("need").children) b.setAttribute("aria-pressed", String(+b.dataset.n === need));
    const n = C.at_least[need]; $("needT").replaceChildren(el("b", "no", `${n.back} say that it does not come back`), ", ", el("b", "go", `${n.runs} that it goes on by itself`), `, ${n.both} of them both. ${n.asks} only ask or deny. ${n.rest} say neither.`);
  };
  for (const [n, t] of [[1, "one"], [2, "two"], [3, "all three"]]) { const b = el("button", "", t); b.type = "button"; b.dataset.n = n; b.setAttribute("aria-label", `Colour a word when ${t} of three readers ${n === 1 ? "says" : "say"} so`); b.onclick = () => { need = n; paint(); }; $("need").append(b); }
  paint();
  const pig = N.rows.find((r) => r.q.startsWith("The irreversible phase ended")), first = N.rows.find((r) => r.back.startsWith("does not re-advance"));
  $("wall").addEventListener("keydown", (e) => {              // one stop for the tabulator, the arrows go from word to word
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], all = [...$("wall").querySelectorAll("button")], i = all.indexOf(e.target); if (!step || i < 0) return;
    e.preventDefault(); const b = all[clamp(i + step, 0, all.length - 1)]; b.click(); b.focus({ preventScroll: true });
    const y = b.getBoundingClientRect(), top = $("one").offsetHeight + 8; if (y.top < top || y.bottom > innerHeight - 80) scrollBy(0, y.top - innerHeight * 0.55);
  });
  $("pig").onclick = () => { show(...of.get(pig.id)); $("one").scrollIntoView({ block: "start" }); }; show(...of.get(first.id));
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
for (const r of document.querySelectorAll("input[name=mode]")) r.addEventListener("change", () => { S.mode = document.querySelector("input[name=mode]:checked").value; tell(true); });
$("again").onclick = () => restart();
for (const r of document.querySelectorAll("input[name=place]")) r.addEventListener("change", () => restart(document.querySelector("input[name=place]:checked").value));

buildFigure(); buildReaders(); buildRest(); buildWall(); place(); size(); restart("ice");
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
window.TSIwork = { stop() { run = false; }, advance(dt) { advance(dt); tell(); draw(); }, state: () => ({ place: S.place, frozen: S.place === "ground" ? frozen(S.years) : null, years: S.years, waited: waited(), metres: metres(), T: S.T, mode: S.mode, spans: S.spans.length, view: S.view }), ageAt, bankAge };
})();
