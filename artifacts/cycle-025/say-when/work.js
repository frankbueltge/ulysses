'use strict';
const D = window.D, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (x, d) => x.toLocaleString('en-GB', d == null ? {} : { minimumFractionDigits: d, maximumFractionDigits: d });
const get = p => p.split('.').reduce((o, k) => o[k], D);
const pct = x => Math.round(x * 100) + ' %';
$$('[data-n]').forEach(e => { const v = get(e.dataset.n); e.textContent = fmt(v, Number.isInteger(v) ? 0 : 1); });
$$('[data-p]').forEach(e => { e.textContent = pct(get(e.dataset.p)); });
$$('[data-q]').forEach(e => { e.textContent = D.quotes[e.dataset.q].text; });
$$('[data-e]').forEach(e => { e.textContent = D.quotes[e.dataset.e].en; });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the visitor's line ----------
const lift = $('#lift'), at = (c, m) => c[Math.round(m * 2)];
const state = { line: 0, said: null, today: 0, target: 0 };
const share = m => ({ wood: at(D.stand.curve, m), old: at(D.beside.curve, m) });
function readLine() {
  state.line = +lift.value; const s = share(state.line); $('#line').textContent = fmt(state.line, state.line % 1 ? 1 : 0) + ' m';
  $('#live').textContent = state.line === 0 ? (cam.cut ? 'The young wood is the lower one, on the left.' : 'The young wood is the smooth one behind the open ground.')
    : `${pct(s.wood)} of the young wood still stands above the mist, and ${pct(s.old)} of the old one beside it.`;
  draw();
}
lift.addEventListener('input', () => { readLine(); if (state.said !== null) say(state.said === 'not' ? 'not' : 'when'); });
function say(kind) {
  state.said = kind === 'not' ? 'not' : state.line; const s = share(state.line), back = s.wood >= .5;
  $('#answer').hidden = false;
  $('#said').textContent = kind === 'not' ? 'You say: height does not decide it.'
    : state.line === 0 ? 'You say: whatever stands there. Then the wood was back.'
      : `You say: at ${fmt(state.line, state.line % 1 ? 1 : 0)} metres. By your line the young wood ${back ? 'was back' : 'was not back yet'}.`;
  $('#told').textContent = 'By July 2020 it had been cleared, and the map of that year calls it pasture. The official count of lost forest has no entry for that.';
  you();
}
$('#when').addEventListener('click', () => say('when'));
$('#not').addEventListener('click', () => say('not'));
$('#day').addEventListener('click', e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on);
  e.currentTarget.textContent = on ? 'Show the day of the flight' : 'Show the ground as it is mapped for 2024'; state.target = on ? 1 : 0; if (calm) state.today = state.target; caption(); draw(); });

// ---------- the scene ----------
const canvas = $('#view'), stage = $('#stage'), cam = { along: 0, yaw: 0, pitch: -.2, alt: 70, w: 380, cut: 0 }; let gl, sc = null, drift = !calm;
function caption() {
  const far = state.target ? ' What stood on ground that the map of 2024 shows as pasture is taken away.' : '';
  $('#where').textContent = (cam.cut ? `A slice 28 metres deep, seen from the side, the ground laid flat.${Math.abs(cam.along - 1760) < 60 ? ' On the left the wood that has grown again, on the right old forest.' : ''} Drag to move along the strip.` : `${fmt(D.scene.points)} echoes of the laser. In front, old forest. Behind it a road, open ground, and the smooth wood that has grown again. Colour is height. Drag to look around.`) + far;
}
const VS = `#version 300 es
in float s; in float w; in float z; in float h; in float b;
uniform mat4 vp; uniform vec2 slab; uniform float line, today, px, level; out vec3 c;
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec3 p=vec3(s/32.,z/256.,w/64.); float H=h/5.; int k=int(b+.5); p.y=mix(p.y,H,level); bool gone=(k&8)!=0;
  float r=rnd(vec2(s,w)); gl_Position=vp*vec4(p,1.); float d=gl_Position.w; if(p.z<slab.x||p.z>slab.y){ gl_Position=vec4(2.,2.,2.,1.); }
  vec3 soil=vec3(.47,.38,.27), low=vec3(.60,.62,.30), mid=vec3(.36,.52,.25), top=vec3(.10,.27,.21);
  c=mix(soil,low,smoothstep(.3,2.5,H)); c=mix(c,mid,smoothstep(5.,14.,H)); c=mix(c,top,smoothstep(15.,30.,H)); c*=.84+.32*r;
  vec3 air=vec3(.875,.898,.878); if(line>.2 && H<line) c=mix(c,air,.80);
  if(gone && today>0.){ if(H>.9 && r<today*1.02) gl_Position=vec4(2.,2.,2.,1.); else if(H<=.9) c=mix(c,vec3(.80,.70,.47)*(.9+.2*r),today); }
  gl_PointSize=clamp(px*1.25/max(d,1.),1.4,px*.016);
}`;
const FS = `#version 300 es
precision highp float; in vec3 c; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; if(dot(q,q)>.25) discard; o=vec4(c,1.); }`;
const VG = `#version 300 es
in vec3 p; in float lost; uniform mat4 vp; uniform float line, today, level; out vec3 c; out float wz; void main(){ gl_Position=vp*vec4(p.x,mix(p.y,-.3,level),p.z,1.); wz=p.z; c=mix(vec3(.20,.22,.14),vec3(.74,.65,.43),lost*today); if(line>.2) c=mix(c,vec3(.875,.898,.878),.86); }`;
const FG = `#version 300 es
precision highp float; in vec3 c; in float wz; uniform vec2 slab; out vec4 o; void main(){ if(wz<slab.x||wz>slab.y) discard; o=vec4(c,1.); }`;
const VQ = `#version 300 es
in vec2 p; out vec2 u; void main(){ u=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FQ = `#version 300 es
precision highp float; uniform sampler2D C; uniform highp sampler2D Z; uniform vec2 one; uniform float n,f,flat_; in vec2 u; out vec4 o;
float L(vec2 q){ float z=texture(Z,q).r; return z>=1.?1e5:flat_>0.?n+z*(f-n):2.*n*f/(f+n-(2.*z-1.)*(f-n)); }
void main(){ vec3 air=mix(vec3(.90,.915,.89),vec3(.80,.84,.84),clamp(u.y*1.5-.55,0.,1.)); float d=L(u); if(d>9e4){ o=vec4(air,1.); return; }
  float s=0.,l=log2(d); for(int i=0;i<8;i++){ float a=float(i)*.7854; float e=L(u+vec2(cos(a),sin(a))*one*1.6); s+=max(0.,l-log2(e)); }
  vec3 c=texture(C,u).rgb*exp(-min(s*1.5,1.25)); o=vec4(mix(c,air,1.-exp(-pow(d/980.,1.7))),1.); }`;
const prog = (v, f) => { const p = gl.createProgram(); [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p; };
async function unpack() {
  const b = Uint8Array.from(atob(window.PTS.z), c => c.charCodeAt(0)); window.PTS.z = '';
  return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
}
async function start() {
  gl = canvas.getContext('webgl2', { antialias: false, alpha: false }); if (!gl || !window.DecompressionStream) throw Error('no drawing');
  const n = window.PTS.n, r = await unpack(), u16 = i => new Uint16Array(r.buffer, i * 2 * n, n), P = prog(VS, FS), Q = prog(VQ, FQ), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const parts = [['s', u16(0), 2], ['w', u16(1), 2], ['z', u16(2), 2], ['h', new Uint8Array(r.buffer, 6 * n, n), 1], ['b', new Uint8Array(r.buffer, 7 * n, n), 1]];
  for (const [k, a, z] of parts) { const l = gl.getAttribLocation(P, k); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 1, z === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE, false, 0, 0); } }
  const qa = gl.createVertexArray(); gl.bindVertexArray(qa); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ql = gl.getAttribLocation(Q, 'p'); gl.enableVertexAttribArray(ql); gl.vertexAttribPointer(ql, 2, gl.FLOAT, false, 0, 0);
  // the ground, a net of 10 m
  const { grid: gr, gx, gy, ground: gz, lost } = window.PTS, vx = [], ix = []; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const q = gz[j * gx + i]; vx.push(i * gr, (q < -900 ? 0 : q / 10) - .3, j * gr, lost[j * gx + i]); if (i < gx - 1 && j < gy - 1) { const a = j * gx + i, k = [a, a + 1, a + gx, a + gx + 1]; if (k.every(v => gz[v] > -900)) ix.push(k[0], k[1], k[2], k[2], k[1], k[3]); } }
  const S = prog(VG, FG), ga = gl.createVertexArray(); gl.bindVertexArray(ga); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vx), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  [['p', 3, 0], ['lost', 1, 12]].forEach(([k, z, o]) => { const l = gl.getAttribLocation(S, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, z, gl.FLOAT, false, 16, o); }); gl.bindVertexArray(null);
  const good = gz.filter(v => v > -900), mean = good.reduce((a, b) => a + b, 0) / good.length / 10;
  sc = { n, P, Q, S, vao, qa, ga, tri: ix.length, ground: (a, b) => { const v = gz[Math.min(gx - 1, Math.max(0, Math.round(a / gr))) + gx * Math.min(gy - 1, Math.max(0, Math.round(b / gr)))]; return v > -900 ? v / 10 : mean; }, fbo: null };
  view('edge', true); caption(); draw(); if (drift) requestAnimationFrame(tick);
}
function target(W, H) {
  if (sc.W === W && sc.H === H) return; sc.W = W; sc.H = H; if (sc.fbo) { gl.deleteFramebuffer(sc.fbo); gl.deleteTexture(sc.ct); gl.deleteTexture(sc.dt); }
  const tex = (i, f, t) => { const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, i, W, H, 0, f, t, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return x; };
  sc.ct = tex(gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); sc.dt = tex(gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); sc.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sc.ct, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sc.dt, 0);
}
const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[i * 4 + j] += b[i * 4 + k] * a[k * 4 + j]; return o; };
let queued = false; function draw() { if (sc && !queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } }
function render() {
  if (Math.abs(state.target - state.today) > .002) { state.today += (state.target - state.today) * .06; draw(); } else state.today = state.target;
  const r = Math.min(devicePixelRatio || 1, 1.6), W = Math.round(stage.clientWidth * r), H = Math.round(stage.clientHeight * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } target(W, H);
  const ex = cam.along, ez = cam.w, side = W / H > 1 ? 86 : 48, tall = side * H / W, ey = cam.cut ? tall * .78 : sc.ground(ex, ez) + cam.alt, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), F = [cy * cp, sp, sy * cp], R = [-sy, 0, cy], U = [-cy * sp, cp, -sy * sp];
  const V = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -(R[0] * ex + R[1] * ey + R[2] * ez), -(U[0] * ex + U[1] * ey + U[2] * ez), F[0] * ex + F[1] * ey + F[2] * ez, 1]);
  const n = 2, f = 2400, fov = W / H > 1 ? .82 : 1.02, t = 1 / Math.tan(fov / 2), far = cam.w - cam.cut, PM = cam.cut ? new Float32Array([far / side, 0, 0, 0, 0, far / tall, 0, 0, 0, 0, -2 * far / (f - n), 0, 0, 0, -far * (f + n) / (f - n), far]) : new Float32Array([t * H / W, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fbo); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(sc.P);
  const u = k => gl.getUniformLocation(sc.P, k); gl.uniformMatrix4fv(u('vp'), false, mul(PM, V)); gl.uniform1f(u('line'), state.line); gl.uniform1f(u('today'), state.today); gl.uniform1f(u('px'), cam.cut ? H * far / tall / 2 : H * t / 2); const sl = cam.cut ? [cam.cut - 14, cam.cut + 14] : [-1e4, 1e4]; gl.uniform2f(u('slab'), ...sl); gl.uniform1f(u('level'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.vao); gl.drawArrays(gl.POINTS, 0, sc.n);
  gl.useProgram(sc.S); const g = k => gl.getUniformLocation(sc.S, k); gl.uniformMatrix4fv(g('vp'), false, mul(PM, V)); gl.uniform1f(g('line'), state.line); gl.uniform1f(g('today'), state.today); gl.uniform2f(g('slab'), ...sl); gl.uniform1f(g('level'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.ga); gl.drawElements(gl.TRIANGLES, sc.tri, gl.UNSIGNED_SHORT, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(sc.Q); const q = k => gl.getUniformLocation(sc.Q, k); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sc.ct); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sc.dt);
  gl.uniform1i(q('C'), 0); gl.uniform1i(q('Z'), 1); gl.uniform2f(q('one'), 1 / W, 1 / H); gl.uniform1f(q('n'), n); gl.uniform1f(q('f'), f); gl.uniform1f(q('flat_'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.qa); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const rule = $('#rule'); rule.hidden = !cam.cut; if (cam.cut) { const k = stage.clientHeight / tall / 2, y0 = stage.clientHeight * .89; rule.innerHTML = '<b></b>' + [0, 10, 20, 30, 40].map(h => `<i><span>${h} m</span></i>`).join(''); rule.firstChild.style.top = y0 + 'px'; [...rule.querySelectorAll('i')].forEach((e, i) => { e.style.top = (y0 - i * 10 * k) + 'px'; }); }
  stage.dataset.drawn = '1';
}
function view(v, first) {
  const S = { over: { along: 60, w: 380, alt: 250, pitch: -.42, yaw: 0 }, edge: { along: 150, w: 330, alt: 92, pitch: -.24, yaw: .06 }, cut: { along: 1760, w: 470, alt: 0, pitch: 0, yaw: -Math.PI / 2, cut: 320 } }[v];
  if (!first) drift = false; cam.cut = 0; Object.assign(cam, S); $('#along').value = cam.along; caption(); readLine();
}
$$('#views button').forEach(b => b.addEventListener('click', () => view(b.dataset.v)));
$('#along').addEventListener('input', e => { drift = false; cam.along = +e.target.value; caption(); draw(); });
let hold = null;
stage.addEventListener('pointerdown', e => { drift = false; hold = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!hold) return; if (cam.cut) { cam.along = Math.max(0, Math.min(2000, cam.along - (e.clientX - hold[0]) * .5)); $('#along').value = cam.along; hold = [e.clientX, e.clientY]; caption(); draw(); return; } cam.yaw -= (e.clientX - hold[0]) * .0035; if (e.pointerType !== 'touch') cam.pitch = Math.max(-1.3, Math.min(.9, cam.pitch + (e.clientY - hold[1]) * .003)); hold = [e.clientX, e.clientY]; draw(); });
['pointerup', 'pointercancel'].forEach(k => stage.addEventListener(k, () => { hold = null; }));
let last = 0; function tick(t) { if (!drift) return; if (last && document.visibilityState === 'visible' && scrollY < innerHeight) { cam.along = Math.min(560, cam.along + (t - last) * .006); $('#along').value = cam.along; draw(); } last = t; if (cam.along < 560) requestAnimationFrame(tick); }
new ResizeObserver(draw).observe(stage);

// ---------- pictures from above ----------
const fr = D.frame, X = s => (s - fr.s[0]) / (fr.s[1] - fr.s[0]) * 100, Y = w => (fr.w[0] - w) / (fr.w[0] - fr.w[1]) * 60;
const outline = 'M' + fr.stand.map(p => `${X(p[0]).toFixed(2)},${Y(p[2]).toFixed(2)}`).join('L') + 'L' + [...fr.stand].reverse().map(p => `${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join('L') + 'Z';
const told = { '2018-07-18': 'A wood, smoother than the old forest around it.', '2019-07-08': 'Still a wood. A track runs through it.', '2020-07-17': 'Cleared, with roads and fences.', '2026-08-20': 'Pasture, and more of the old forest gone.' };
const long = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
$('#pics').innerHTML = D.pictures.map(p => `<figure><span class="im"><img src="${p.file}" width="750" height="450" alt="The place from above on ${long(p.day)}. ${told[p.day]}"><svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true"><path d="${outline}" fill="none" stroke="#fff" stroke-width="1.3" vector-effect="non-scaling-stroke"/></svg></span><figcaption><b>${long(p.day)}</b><br>${told[p.day]}</figcaption></figure>`).join('');

// ---------- two books ----------
const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const KEY = [['--old', 'forest, never counted as cleared'], ['--again', 'forest again'], ['--use', 'pasture or fields'], ['--lost', 'counted as lost by 2008'], ['--cut', 'counted as lost in that year, or since the flight']];
$('#key').innerHTML = KEY.map(([k, t]) => `<li><i style="background:var(${k})"></i>${t}</li>`).join('');
const years = Object.keys(window.STRIP.maps), ras = {}, step = window.STRIP.step;
const rows = [['r0', 'laser', 'Laser: height of the wood, up to 40 m', ''], ['r1', 'count', 'Lost forest, all years to 2025', `${fmt(D.count.by_2007, 1)} ha`], ...years.map(y => ['r2', y, y, `${fmt(D.map[y].forest_again, 1)} ha`])];
for (const [box, k, lab, num] of rows) $('#' + box).insertAdjacentHTML('beforeend', `<div class="row"><span class="lab">${lab}</span><canvas data-k="${k}"></canvas><span class="num">${num}</span></div>`);
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, o = new Uint8Array(i.width * i.height); for (let j = 0; j < o.length; j++) o[j] = d[j * 4]; ok({ w: i.width, h: i.height, a: o }); }; i.onerror = no; i.src = src; });
function paint() {
  const C = Object.fromEntries(KEY.map(([k]) => [k, hex(css(k))])), none = null;
  const pal = { count: [none, C['--old'], C['--lost'], C['--cut']], map: [none, C['--old'], C['--again'], C['--use'], C['--cut'], [122, 158, 178], [190, 190, 184]] };
  for (const [, k] of rows) {
    const r = ras[k], c = document.querySelector(`canvas[data-k="${k}"]`), t = document.createElement('canvas'); t.width = r.w; t.height = r.h; const g = t.getContext('2d'), im = g.createImageData(r.w, r.h);
    for (let j = 0; j < r.a.length; j++) { const y = r.h - 1 - (j / r.w | 0), i = (y * r.w + j % r.w) * 4, v = r.a[j]; let q;
      if (k === 'laser') { if (!v) continue; const h = Math.min(1, (v - 1) / 5 / 40), a = [226, 200, 143], b = [96, 140, 62], e = [16, 46, 34]; q = h < .3 ? a.map((x, n) => x + (b[n] - x) * h / .3) : b.map((x, n) => x + (e[n] - x) * (h - .3) / .7); } else q = (k === 'count' ? pal.count : pal.map)[v];
      if (!q) continue; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const wd = Math.max(300, c.clientWidth), dp = Math.min(2, devicePixelRatio || 1), narrow = wd < 500; c.width = wd * dp; c.height = Math.round(wd * r.h / r.w * (narrow ? 1.7 : 1) * dp); const x = c.getContext('2d'); x.imageSmoothingEnabled = k === 'laser' || c.width < r.w; x.drawImage(t, 0, 0, c.width, c.height);
    x.strokeStyle = css('--ink'); x.lineWidth = dp; const f = c.width / (r.w * step); x.setLineDash([3 * dp, 3 * dp]); x.strokeRect(D.stand.from * f, dp / 2, (D.stand.to - D.stand.from) * f, c.height - dp);
  }
}
const NAME = { 0: null, 1: 'forest', 2: 'forest again', 3: 'pasture or fields', 4: 'cleared that year', 5: 'water', 6: 'not seen' };
function tell(s, w) {
  const r = ras.count, i = Math.min(r.w - 1, s / step | 0), col = k => { const q = ras[k]; let y = w == null ? null : Math.min(q.h - 1, w / step | 0); if (y == null) { const ys = []; for (let j = 0; j < q.h; j++) if (ras.count.a[j * q.w + i]) ys.push(j); y = ys.length ? ys[ys.length >> 1] : 0; } return q.a[y * q.w + i]; };
  const c = col('count'), km = fmt(s / 1000, 1), pin = $('#pin'), cv = document.querySelector('canvas[data-k="count"]'), b = $('#ribs').getBoundingClientRect(), q = cv.getBoundingClientRect(); pin.hidden = false; pin.style.left = (q.left - b.left + s / (r.w * step) * q.width) + 'px';
  if (!c) { $('#story').textContent = `Kilometre ${km}: outside what the aircraft measured.`; return; }
  const seq = []; for (const y of years) { const n = NAME[col(y)] || 'not seen'; if (seq.length && seq[seq.length - 1].n === n) seq[seq.length - 1].b = y; else seq.push({ n, a: y, b: y }); }
  $('#story').textContent = `Kilometre ${km}. First book: ${c === 1 ? 'never counted as lost' : c === 2 ? 'lost by 2008, for good' : 'lost in 2020 or 2021'}. Second book: ${seq.map(e => `${e.n} ${e.a === e.b ? 'in ' + e.a : 'from ' + e.a + ' to ' + e.b}`).join(', ')}.`;
}
$('#place').addEventListener('input', e => tell(+e.target.value));
$('#ribs').addEventListener('pointerdown', e => { if (e.target.tagName !== 'CANVAS') return; const b = e.target.getBoundingClientRect(), r = ras.count, s = (e.clientX - b.left) / b.width * r.w * step, w = (1 - (e.clientY - b.top) / b.height) * r.h * step; $('#place').value = s; tell(s, w); });

// ---------- who says when ----------
const Qt = D.quotes, st = D.stand, link = k => `<a href="${Qt[k].url}">${Qt[k].who}</a>`, say2 = k => `<q lang="${Qt[k].lang}">${Qt[k].text}</q>${Qt[k].en ? ` <span class="tr">(${Qt[k].en}; translation ours)</span>` : ''}`;
const WHO = [
  ['The count of lost forest', 'whether it was ever cleared', `INPE’s PRODES keeps an ${say2('inpe_primary')}. A place that has been in it stays in it.`, 'lost', 'lost'],
  ['The map of what stands on lost ground', 'the pictures of one year', `TerraClass calls it secondary forest where places ${say2('terraclass')}.`, 'secondary forest', 'pasture'],
  ['The yearly map of a network', 'what the years before were', `MapBiomas keeps the line that the official count lacks. Among its classes are ${say2('mapbiomas_loss')}. The rule, not its map at this place, which we could not open.`, 'secondary vegetation', 'lost a second time'],
  ['Brazil’s new count of recovery', 'whether the law protects it', `${say2('mma')}. The count began on 11 December 2026.`, 'only if protected; we do not know', 'no'],
  ['The United Nations’ definition of forest', 'height, cover, use', `${say2('fao')}, and no farming. All ${st.blocks} half-hectares that we could lay out inside the wood pass by height and cover. What the land is used for, a laser cannot see.`, 'forest, if not farmed', 'not forest'],
  ['The European Union', 'one day, 31 December 2020', `It asks whether a product was ${say2('eu')}. What grew back before is not a question.`, 'not asked', 'cleared before the day: not asked'],
  ['The satellite map of the world’s moist forests', 'whether trees stay for three years', `${say2('jrc')}. A class of its own beside undisturbed forest. The rule, not its map at this place, which we have not read.`, 'regrowth', 'deforested'],
  ['Ecologists on 77 regrowing forests', 'twelve properties, each with its own clock', `${say2('poorter')}. By the maps most of this wood had been forest again for less than ten years.`, 'the soil perhaps, nothing else', 'from the beginning'],
  ['The study behind “recovers less well”', 'how fast a cell of the satellite gets over a dry spell', `It leaves out ${say2('boulton_out')}. This strip has pasture in it.`, 'not asked', 'not asked'],
  ['The Mandate of Puyo', 'whose territory it is, and who follows up', `It asks for the repair and restoration of territories, and names no height and no year.`, 'left open: not ours to fill in', 'left open'],
];
const SRC = ['inpe_primary', 'terraclass', 'mapbiomas_loss', 'mma', 'fao', 'eu', 'jrc', 'poorter', 'boulton_out', 'puyo_restore'];
$('#who').innerHTML = `<li class="h sans"><span>Who</span><span>In their words</span><span>The wood on the day of the flight</span><span>The same ground, 2024</span></li><li class="you" id="you"></li>` +
  WHO.map((r, i) => `<li><p><b>${r[0]}</b><span class="s sans">looks at ${r[1]}</span><span class="s sans">${link(SRC[i])}</span></p><p>${r[2]}</p><p class="v" data-h="On the day of the flight">${r[3]}</p><p class="v" data-h="The same ground, 2024">${r[4]}</p></li>`).join('');
function you() {
  const s = share(state.line), v = state.said === null ? ['—', '—'] : state.said === 'not' ? ['open', 'open'] : [s.wood >= .5 ? 'forest again' : 'not yet', 'gone'];
  $('#you').innerHTML = `<p><b>You</b><span class="s sans">look at ${state.said === 'not' ? 'something other than height' : 'height'}</span></p><p>${state.said === null ? 'You have not said yet. Lift the line under the scene.' : state.said === 'not' ? 'Height does not decide it. Then what does, and who is asked?' : state.line === 0 ? 'Whatever stands there.' : `Above ${fmt(state.line, state.line % 1 ? 1 : 0)} metres. ${pct(s.wood)} of the wood’s ground lay under something higher.`}</p><p class="v" data-h="On the day of the flight">${v[0]}</p><p class="v" data-h="The same ground, 2024">${v[1]}</p>`;
}
const seen = new Set(); $('#srcs').innerHTML = Object.values(Qt).filter(q => q.url && !seen.has(q.url) && seen.add(q.url)).map(q => `<li><a href="${q.url}">${q.who.replace(/^the same.*$/, 'the same')}</a>, read on 31 December 2026</li>`).join('');

readLine(); you(); caption();
const still = () => { stage.style.backgroundImage = 'url(img/scene.jpg)'; canvas.hidden = true; $('#where').textContent = 'A still picture: this browser cannot draw the points.'; stage.dataset.drawn = 'still'; document.querySelectorAll('#views,#along,label[for=along],#day').forEach(e => { e.style.display = 'none'; }); sc = null; };
start().catch(still); canvas.addEventListener('webglcontextlost', still);
Promise.all([['laser', window.STRIP.laser], ['count', window.STRIP.count], ...years.map(y => [y, window.STRIP.maps[y]])].map(async ([k, s]) => { ras[k] = await load(s); })).then(() => { paint(); tell(+$('#place').value); $('#ribs').dataset.drawn = '1'; let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { paint(); tell(+$('#place').value); }, 150); }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', paint); });
