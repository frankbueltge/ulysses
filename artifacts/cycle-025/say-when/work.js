'use strict';
const D = window.D, B = window.B, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (x, d) => x.toLocaleString('en-GB', d == null ? {} : { minimumFractionDigits: d, maximumFractionDigits: d });
const get = (p, o = D) => p.split('.').reduce((o, k) => o[k], o), plain = v => typeof v === 'number' ? fmt(v, Number.isInteger(v) ? 0 : 1) : v;
const pct = x => Math.round(x * 100) + ' %';
$$('[data-n]').forEach(e => { e.textContent = plain(get(e.dataset.n)); });
$$('[data-b]').forEach(e => { const v = get(e.dataset.b, B); e.textContent = /^(19|20)\d\d$/.test(v) ? v : plain(v); });
$$('[data-p]').forEach(e => { e.textContent = pct(get(e.dataset.p)); });
$$('[data-q]').forEach(e => { const q = D.quotes[e.dataset.q].text, part = e.dataset.part; e.textContent = part && q.includes(part) ? part : q; });
$$('[data-e]').forEach(e => { e.textContent = D.quotes[e.dataset.e].en; });
$$('[data-u]').forEach(e => { e.href = D.quotes[e.dataset.u].url; });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the visitor's line ----------
const lift = $('#lift'), at = (c, m) => c[Math.round(m * 2)];
const state = { line: 0, said: null };
const share = m => ({ wood: at(D.stand.curve, m), old: at(D.beside.curve, m) });
const metres = () => fmt(state.line, state.line % 1 ? 1 : 0);
function readLine() {
  state.line = +lift.value; const s = share(state.line); $('#line').textContent = metres() + ' m';
  $('#live').textContent = state.line === 0 ? (cam.cut ? 'The young wood is the lower one, on the left.' : 'The young wood is the smooth one behind the open ground.')
    : `${pct(s.wood)} of the young wood still stands above the mist, and ${pct(s.old)} of the old wood nearby.`;
  draw();
}
lift.addEventListener('input', () => { halt(); stand(LASER); readLine(); if (state.said !== null) say(state.said === 'not' ? 'not' : 'when'); });
function say(kind) {
  state.said = kind === 'not' ? 'not' : state.line; const back = share(state.line).wood >= .5;
  $('#answer').hidden = false;
  $('#answer').textContent = (kind === 'not' ? 'You say: height does not decide it.' : state.line === 0 ? 'You say: whatever stands there. Then the young wood was back.'
    : `You say: at ${metres()} metres. By your line the young wood ${back ? 'was back' : 'was not back yet'}.`) + ' By July 2020 it had been cleared, and the official count of lost forest has no entry for that.';
  you();
}
$('#when').addEventListener('click', () => say('when'));
$('#not').addEventListener('click', () => say('not'));

// ---------- the visitor's day ----------
const Y = B.years, LASER = Y.indexOf(2018), when = { i: LASER, on: LASER, from: LASER, k: 1, run: 0 };      // i: the day chosen, on: the year on the stage
const woodThen = i => { const y = Y[i], p = B.wood[i][0]; return y > 2019 ? 'never' : y > 2011 ? 'itself' : p >= .7 ? 'return' : p <= .25 ? 'gain' : 'open'; };
const WOOD = {
  return: (y, p) => `Held against ${y}, the young wood was <b>a return</b>. A wood had stood on ${pct(p)} of its ground. We have no height for that one.`,
  gain: (y, p) => `Held against ${y}, the young wood was <b>a gain</b>. On ${pct(1 - p)} of its ground nothing like a forest stood.`,
  open: (y, p) => `Held against ${y}, <b>the pictures do not settle it</b>. ${pct(p)} of the young wood’s ground already looked like old forest.`,
  itself: y => `Held against ${y === 2018 ? 'the day of the flight' : y}, the young wood <b>is itself what stood there before</b>. Its clearing by July 2020 is the loss.`,
  never: y => `Held against ${y}, <b>there was nothing to lose</b>. The young wood was gone.`,
};
function stand(i) {      // puts a year on the stage
  if (i !== when.on) { when.from = when.k < .5 ? when.from : when.on; when.on = i; when.k = calm ? 1 : 0; } const y = Y[i], n = B.pictures[y];
  $('#plate b').textContent = y; $('#plate span').textContent = i === LASER ? 'measured by laser' : `from ${n} picture${n > 1 ? 's' : ''} by satellite`; caption(); draw();
}
function turn(i) {       // the visitor chooses a day before
  i = Math.max(0, Math.min(Y.length - 1, i)); when.i = i; const y = Y[i]; $('#year').value = i; $('#yearis').textContent = i === LASER ? '2018, the year of the laser' : `${y}`; $('#year').setAttribute('aria-valuetext', y);
  $('#wood').innerHTML = WOOD[woodThen(i)](y, B.wood[i][0]);
  $('#tall').textContent = y <= B.rail.plain_until ? 'Through the tall wood in front runs a lane: the old railway.' : y < B.rail.hidden_from ? 'In the tall wood in front the lane of the old railway is closing.' : 'In the tall wood in front nothing shows any more where the railway ran.';
  $$('#chips [data-y]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === y)); you(); stand(i);
}
$('#chips').innerHTML = [[1985, 'the yearly map begins'], [1988, 'the count begins'], [2008, 'the forest law’s day'], [2018, 'the laser'], [2020, 'Europe’s day']].map(([y, t]) => `<button type="button" data-y="${y}">${y}, ${t}</button>`).join('');
const halt = () => { clearInterval(when.run); when.run = 0; $('#run').textContent = 'Let the years run'; };
$('#year').addEventListener('input', e => { halt(); drift = false; turn(+e.target.value); });
$$('#chips [data-y]').forEach(b => b.addEventListener('click', () => { halt(); drift = false; turn(Y.indexOf(+b.dataset.y)); }));
$('#run').addEventListener('click', () => { if (when.run) return halt(); drift = false; turn(0); $('#run').textContent = 'Stop'; when.run = setInterval(() => { if (when.i >= Y.length - 1) halt(); else turn(when.i + 1); }, 420); });

// ---------- the scene ----------
const canvas = $('#view'), stage = $('#stage'), cam = { along: 0, yaw: 0, pitch: -.2, alt: 70, w: 380, cut: 0 }; let gl, sc = null, drift = !calm;
function caption() {
  if (stage.dataset.drawn === 'still') return; const y = Y[when.on];
  $('#where').textContent = (cam.cut ? 'A slice 28 metres deep, seen from the side, the ground laid flat. ' : '') + (y === 2018 ? (cam.cut ? 'On the left the young wood, on the right tall forest. Drag to move along the strip.' : cam.rail ? 'The railway ran straight ahead, through what is now tall wood. Turn the years back.' : `${fmt(D.scene.points)} echoes of the laser. In front tall wood, behind it a road, open ground, and the smooth young wood. Colour is height. Drag to look around.`)
    : y < 2018 ? 'Standing: the same wood as in 2018, drawn at its height of 2018. Flat, with the dots of a map: a wood that was gone before the laser came. We have no height for it. Pale: open ground.' : 'Standing: what is left of the woods of 2018. Pale: open ground. Flat, with the dots of a map: wood that has come since.');
}
const LAND = `uniform sampler2D A; uniform ivec2 net, yy; uniform float k;
int kind(int y, vec2 m){ if(y<0) return 2; ivec2 q=clamp(ivec2(m/10.),ivec2(0),net-1); return int(texelFetch(A,ivec2(q.x,q.y+y*net.y),0).r*255.+.5); }
vec3 flat_(int q, vec2 m){ return q==0 ? vec3(.83,.74,.52) : mix(vec3(.13,.25,.20),vec3(.47,.60,.47),smoothstep(3.2,4.6,length(mod(m+vec2(mod(floor(m.y/16.),2.)*8.,0.),16.)-8.))); }`;
const VS = `#version 300 es
in float s; in float w; in float z; in float h; in float b;
uniform mat4 vp; uniform vec2 slab; uniform float line, px, level; out vec3 c; ${LAND}
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec3 p=vec3(s/32.,z/256.,w/64.); float H=h/5., r=rnd(vec2(s,w)), t=smoothstep(r*.45,r*.45+.55,k); vec2 m=p.xz;
  int a=kind(yy.x,m), e=kind(yy.y,m); float up=mix(a==2?1.:0.,e==2?1.:0.,t), low_=mix(p.y-H,0.,level); p.y=mix(low_,mix(p.y,H,level),up);
  gl_Position=vp*vec4(p,1.); float d=gl_Position.w; if(p.z<slab.x||p.z>slab.y) gl_Position=vec4(2.,2.,2.,1.);
  vec3 soil=vec3(.47,.38,.27), low=vec3(.60,.62,.30), mid=vec3(.36,.52,.25), top=vec3(.10,.27,.21);
  c=mix(soil,low,smoothstep(.3,2.5,H)); c=mix(c,mid,smoothstep(5.,14.,H)); c=mix(c,top,smoothstep(15.,30.,H));
  c=mix(mix(a==2?c:flat_(a,m),e==2?c:flat_(e,m),t),c,up); c*=.84+.32*r;
  if(line>.2 && H<line) c=mix(c,vec3(.875,.898,.878),.80);
  gl_PointSize=clamp(px*1.25/max(d,1.),1.4,px*.016);
}`;
const FS = `#version 300 es
precision highp float; in vec3 c; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; if(dot(q,q)>.25) discard; o=vec4(c,1.); }`;
const VG = `#version 300 es
in vec3 p; uniform mat4 vp; uniform float line, level; out vec3 c; out float wz; ${LAND}
void main(){ gl_Position=vp*vec4(p.x,mix(p.y,-.3,level),p.z,1.); wz=p.z; vec3 g=vec3(.20,.22,.14); int a=kind(yy.x,p.xz), e=kind(yy.y,p.xz); c=mix(a==2?g:flat_(a,p.xz),e==2?g:flat_(e,p.xz),k); if(line>.2) c=mix(c,vec3(.875,.898,.878),.86); }`;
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
  const { grid: gr, gx, gy, ground: gz } = window.PTS, vx = [], ix = []; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const q = gz[j * gx + i]; vx.push(i * gr, (q < -900 ? 0 : q / 10) - .3, j * gr); if (i < gx - 1 && j < gy - 1) { const a = j * gx + i, k = [a, a + 1, a + gx, a + gx + 1]; if (k.every(v => gz[v] > -900)) ix.push(k[0], k[1], k[2], k[2], k[1], k[3]); } }
  const S = prog(VG, FG), ga = gl.createVertexArray(); gl.bindVertexArray(ga); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vx), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  { const l = gl.getAttribLocation(S, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
  // what stood where in each year: one sheet of 10 m cells for a year, the sheets below one another
  const at_ = await load(B.atlas), A = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, A); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, at_.w, at_.h, 0, gl.RED, gl.UNSIGNED_BYTE, at_.a); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0);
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
  if (when.k < 1) { when.k = Math.min(1, when.k + (when.run ? .09 : .04)); draw(); }
  const line = when.on === LASER && when.k === 1 ? state.line : 0, land = (p, u) => { gl.uniform1i(u('A'), 2); gl.uniform2i(u('net'), B.gx, B.gy); gl.uniform2i(u('yy'), when.from === LASER ? -1 : when.from, when.on === LASER ? -1 : when.on); gl.uniform1f(u('k'), when.k); };
  const r = Math.min(devicePixelRatio || 1, 1.6), W = Math.round(stage.clientWidth * r), H = Math.round(stage.clientHeight * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } target(W, H);
  const ex = cam.along, ez = cam.w, side = W / H > 1 ? 86 : 48, tall = side * H / W, ey = cam.cut ? tall * .78 : sc.ground(ex, ez) + cam.alt, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), F = [cy * cp, sp, sy * cp], R = [-sy, 0, cy], U = [-cy * sp, cp, -sy * sp];
  const V = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -(R[0] * ex + R[1] * ey + R[2] * ez), -(U[0] * ex + U[1] * ey + U[2] * ez), F[0] * ex + F[1] * ey + F[2] * ez, 1]);
  const n = 2, f = 2400, fov = W / H > 1 ? .82 : 1.02, t = 1 / Math.tan(fov / 2), far = cam.w - cam.cut, PM = cam.cut ? new Float32Array([far / side, 0, 0, 0, 0, far / tall, 0, 0, 0, 0, -2 * far / (f - n), 0, 0, 0, -far * (f + n) / (f - n), far]) : new Float32Array([t * H / W, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fbo); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(sc.P);
  const u = k => gl.getUniformLocation(sc.P, k); gl.uniformMatrix4fv(u('vp'), false, mul(PM, V)); gl.uniform1f(u('line'), line); land(sc.P, u); gl.uniform1f(u('px'), cam.cut ? H * far / tall / 2 : H * t / 2); const sl = cam.cut ? [cam.cut - 14, cam.cut + 14] : [-1e4, 1e4]; gl.uniform2f(u('slab'), ...sl); gl.uniform1f(u('level'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.vao); gl.drawArrays(gl.POINTS, 0, sc.n);
  gl.useProgram(sc.S); const g = k => gl.getUniformLocation(sc.S, k); gl.uniformMatrix4fv(g('vp'), false, mul(PM, V)); gl.uniform1f(g('line'), line); land(sc.S, g); gl.uniform2f(g('slab'), ...sl); gl.uniform1f(g('level'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.ga); gl.drawElements(gl.TRIANGLES, sc.tri, gl.UNSIGNED_SHORT, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(sc.Q); const q = k => gl.getUniformLocation(sc.Q, k); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sc.ct); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sc.dt);
  gl.uniform1i(q('C'), 0); gl.uniform1i(q('Z'), 1); gl.uniform2f(q('one'), 1 / W, 1 / H); gl.uniform1f(q('n'), n); gl.uniform1f(q('f'), f); gl.uniform1f(q('flat_'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.qa); gl.drawArrays(gl.TRIANGLES, 0, 3);
  const rule = $('#rule'); rule.hidden = !cam.cut; if (cam.cut) { const k = stage.clientHeight / tall / 2, y0 = stage.clientHeight * .89; rule.innerHTML = '<b></b>' + [0, 10, 20, 30, 40].map(h => `<i><span>${h} m</span></i>`).join(''); rule.firstChild.style.top = y0 + 'px'; [...rule.querySelectorAll('i')].forEach((e, i) => { e.style.top = (y0 - i * 10 * k) + 'px'; }); }
  stage.dataset.drawn = '1';
}
function view(v, first) {
  const S = { over: { along: 60, w: 380, alt: 250, pitch: -.42, yaw: 0 }, edge: { along: 150, w: 330, alt: 92, pitch: -.24, yaw: .06 }, rail: { along: 120, w: 850, alt: 120, pitch: -.36, yaw: -1.13 }, cut: { along: 1760, w: 470, alt: 0, pitch: 0, yaw: -Math.PI / 2, cut: 320 } }[v];
  if (!first) drift = false; cam.cut = 0; cam.rail = v === 'rail'; Object.assign(cam, S); caption(); readLine();
}
$$('#views button').forEach(b => b.addEventListener('click', () => view(b.dataset.v)));
const go = (by, turnBy) => { drift = false; cam.along = Math.max(0, Math.min(2000, cam.along + by)); if (!cam.cut) cam.yaw += turnBy; draw(); };
stage.addEventListener('keydown', e => { if (e.target !== stage) return; const m = { ArrowUp: [25, 0], ArrowDown: [-25, 0], ArrowLeft: cam.cut ? [-25, 0] : [0, -.08], ArrowRight: cam.cut ? [25, 0] : [0, .08] }[e.key]; if (m) { e.preventDefault(); go(...m); } });
let hold = null;
stage.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drift = false; hold = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); });
stage.addEventListener('pointermove', e => { if (!hold) return; const dx = e.clientX - hold[0], dy = e.clientY - hold[1]; hold = [e.clientX, e.clientY]; if (cam.cut) go(-dx * .5, 0); else go(e.pointerType === 'touch' ? 0 : dy * 1.2, -dx * .0035); });
['pointerup', 'pointercancel'].forEach(k => stage.addEventListener(k, () => { hold = null; }));
let last = 0; function tick(t) { if (!drift) return; if (last && document.visibilityState === 'visible' && scrollY < innerHeight) { cam.along = Math.min(560, cam.along + (t - last) * .006); draw(); } last = t; if (cam.along < 560) requestAnimationFrame(tick); }
new ResizeObserver(draw).observe(stage);

// ---------- three days, one strip ----------
const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const signed = v => (v < 0 ? '−' : '+') + fmt(Math.abs(Math.round(v)));
function days() {
  const e = $('#days'), W = Math.max(300, e.parentNode.clientWidth), narrow = W < 620, L = narrow ? 8 : 250, R = W - (narrow ? 8 : 30), x = v => L + (v + 150) / 300 * (R - L), rh = narrow ? 74 : 56, top = 46, clear = `paint-order="stroke" stroke="${css('--paper')}" stroke-width="5" stroke-linejoin="round"`, S = B.signs, H = top + rh * 3 + (narrow ? 62 : 34), ink = css('--ink'), mute = css('--mute'), g = css('--again'), c = css('--cut');
  const rows = [[1984, 'Held against 1984', 'the first year with pictures this sharp'], [2008, 'Held against July 2008', 'the day in Brazil’s forest law'], [2018, 'Held against 2018', 'the year of our laser']];
  let o = `<text x="${x(-6)}" y="14" text-anchor="end" font-size="13" fill="${c}">less forest now</text><text x="${x(6)}" y="14" font-size="13" fill="${ink}">more forest now</text><line x1="${x(0)}" x2="${x(0)}" y1="22" y2="${top + rh * 3 - 10}" stroke="${ink}"/>`;
  rows.forEach(([d, a, b], i) => { const y = top + i * rh + (narrow ? 34 : 14), w = S.own[d], two = S.second_book_2024[d], three = S.count_and_yearly_map_2024[d], col = v => v < 0 ? c : g;
    o += narrow ? `<text ${clear} x="0" y="${y - 22}" font-size="14" fill="${ink}" font-weight="600">${a}<tspan fill="${mute}" font-weight="400" font-size="12.5">, ${b}</tspan></text>` : `<text ${clear} x="0" y="${y - 1}" font-size="15" font-weight="600" fill="${ink}">${a}</text><text ${clear} x="0" y="${y + 16}" font-size="12.5" fill="${mute}">${b}</text>`;
    o += `<line x1="${x(w.from)}" x2="${x(w.to)}" y1="${y}" y2="${y}" stroke="${mute}" stroke-width="7" opacity=".38" stroke-linecap="round"/><line x1="${x(w.middle)}" x2="${x(w.middle)}" y1="${y - 8}" y2="${y + 8}" stroke="${mute}" stroke-width="3"/>`;
    if (two != null) { const near = Math.abs(two - three) < 24, lo = Math.min(two, three), hi = Math.max(two, three); o += `<circle cx="${x(two)}" cy="${y}" r="6.5" fill="${col(two)}"/><circle cx="${x(three)}" cy="${y}" r="6.5" fill="${css('--paper')}" stroke="${col(three)}" stroke-width="2.5"/>` + (near ? `<text ${clear} x="${x(lo) - 12}" y="${y + 25}" font-size="13" fill="${ink}">${signed(two)} and ${signed(three)} hectares</text>` : `<text ${clear} x="${x(two)}" y="${y + 25}" text-anchor="middle" font-size="13" fill="${ink}">${signed(two)}</text><text ${clear} x="${x(three)}" y="${y + 25}" text-anchor="middle" font-size="13" fill="${ink}">${signed(three)} hectares</text>`); }
    else o += `<text ${clear} x="${x(w.middle)}" y="${y + 25}" text-anchor="middle" font-size="13" fill="${ink}">${signed(w.middle)} hectares</text>`; });
  const ky = top + rh * 3 + 16, key = [[`<circle cx="7" cy="-4" r="6" fill="${ink}"/>`, 'official map of land use, to 2024'], [`<circle cx="7" cy="-4" r="5.5" fill="${css('--paper')}" stroke="${ink}" stroke-width="2.5"/>`, 'official count and a yearly map, to 2024'], [`<line x1="0" x2="26" y1="-4" y2="-4" stroke="${mute}" stroke-width="7" opacity=".45" stroke-linecap="round"/>`, 'our reading of the pictures, to August 2026']];
  let kx = narrow ? 0 : L; key.forEach(([m, w], i) => { o += `<g transform="translate(${narrow ? 0 : kx},${ky + (narrow ? i * 19 : 0)})">${m}<text x="${i === 2 ? 34 : 20}" y="0" font-size="12.5" fill="${mute}">${w}</text></g>`; kx += [218, 262, 0][i]; });
  e.setAttribute('viewBox', `0 0 ${W} ${H}`); e.setAttribute('height', H); e.innerHTML = o;
  e.setAttribute('aria-label', `Change of forest on the strip in hectares. Held against 1984: ${signed(S.own[1984].middle)} by our reading, between ${signed(S.own[1984].from)} and ${signed(S.own[1984].to)}. Held against July 2008: ${signed(S.second_book_2024[2008])} by the official map of land use, ${signed(S.count_and_yearly_map_2024[2008])} by the official count and a yearly map, ours between ${signed(S.own[2008].from)} and ${signed(S.own[2008].to)}. Held against 2018: ${signed(S.second_book_2024[2018])}, ${signed(S.count_and_yearly_map_2024[2018])}, ours between ${signed(S.own[2018].from)} and ${signed(S.own[2018].to)}.`);
}

// ---------- the railway ----------
{ const P = (a, w, h) => a.map(p => `${(p[0] * w).toFixed(1)},${(p[1] * h).toFixed(1)}`).join(' '), halo = 'paint-order="stroke" stroke="#14241c" stroke-width="5" stroke-linejoin="round" fill="#fff" font-size="24"';
  $('#wide').innerHTML = `<polygon points="${P(B.wide.strip, 979, 612)}" fill="none" stroke="#fff" stroke-width="2"/><polygon points="${P(B.wide.near, 979, 612)}" fill="none" stroke="#fff" stroke-width="4"/><text x="226" y="376" text-anchor="end" ${halo}>the railway</text><text x="640" y="424" ${halo}>the road</text><text x="556" y="120" ${halo} visibility="hidden">the strip</text>`;
  const [a, b] = B.line_ends.map(p => [p[0] * 360, p[1] * 294]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y0 = [a[0] - u[0] * a[1] / u[1], 0], y1 = [a[0] + u[0] * (294 - a[1]) / u[1], 294];
  $('#near').innerHTML = `<path d="M${y0[0]},${y0[1]}l${u[0] * 34},${u[1] * 34}M${y1[0]},${y1[1]}l${-u[0] * 34},${-u[1] * 34}" stroke="#fff" stroke-width="3.5" fill="none"/>`; }
function under() {
  const e = $('#under'), W = Math.max(260, e.parentNode.clientWidth), H = 190, L = 34, x = v => L + (v + 100) / 200 * (W - L - 6), y0 = 156, k = 4.9, p = B.rail.profile, ink = css('--ink'), mute = css('--mute'), gr = p.map(q => [x(q[0]), y0 - (q[1] || 0) * 10 * k]), tr = p.map(q => [x(q[0]), y0 - q[2] * k]);
  const line = a => a.map(q => q.map(v => v.toFixed(1)).join(',')).join('L'), bank = B.rail.bank.height_m;
  e.setAttribute('viewBox', `0 0 ${W} ${H}`); e.setAttribute('height', H); e.setAttribute('aria-label', `A cut across the railway: the trees are ${fmt(p[0][2], 1)} metres high at one end, ${fmt(p[25][2], 1)} above the railway and ${fmt(p[50][2], 1)} at the other. In the ground, only at the railway, a bank of ${Math.round(bank * 100)} centimetres.`);
  e.innerHTML = [0, 10, 20].map(m => `<line x1="${L}" x2="${W - 6}" y1="${y0 - m * k}" y2="${y0 - m * k}" stroke="${css('--rule')}"/><text x="${L - 6}" y="${y0 - m * k + 4}" text-anchor="end" font-size="12" fill="${mute}">${m} m</text>`).join('') + `<path d="M${line(gr)}L${line([...tr].reverse())}Z" fill="${css('--old')}" opacity=".9"/><path d="M${line(gr)}L${(W - 6).toFixed(1)},${H - 14}L${L},${H - 14}Z" fill="#6d5a42"/><text x="${x(0)}" y="${H - 1}" text-anchor="middle" font-size="12.5" fill="${ink}">the railway’s bank, ${Math.round(bank * 100)} centimetres</text>`;
}

// ---------- two books ----------
const KEY = [['--old', 'forest, never counted as cleared'], ['--again', 'forest again'], ['--use', 'pasture or fields'], ['--lost', 'counted as lost by 2008'], ['--cut', 'counted as lost in that year, or since the flight']];
$('#key').innerHTML = KEY.map(([k, t]) => `<li><i style="background:var(${k})"></i>${t}</li>`).join('') + '<li><i class="fr"></i>the young wood</li><li><i class="fr on"></i>the wood on the railway</li>';
const years = Object.keys(window.STRIP.maps), shown = ['2008', '2018', '2024'], ras = {}, step = window.STRIP.step;
const rows = [['r0', 'laser', 'Laser: height of the wood, up to 40 m', ''], ['r1', 'count', 'Lost forest, all years to 2025', `${fmt(D.count.by_2007, 1)} ha`], ...shown.map(y => ['r2', y, y, `${fmt(D.map[y].forest_again, 1)} ha`])];
for (const [box, k, lab, num] of rows) $('#' + box).insertAdjacentHTML('beforeend', `<div class="row"><span class="lab">${lab}</span><canvas data-k="${k}"></canvas><span class="num">${num}</span></div>`);
function load(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); const d = g.getImageData(0, 0, i.width, i.height).data, o = new Uint8Array(i.width * i.height); for (let j = 0; j < o.length; j++) o[j] = d[j * 4]; ok({ w: i.width, h: i.height, a: o }); }; i.onerror = no; i.src = src; }); }
function paint() {
  const C = Object.fromEntries(KEY.map(([k]) => [k, hex(css(k))])), none = null;
  const pal = { count: [none, C['--old'], C['--lost'], C['--cut']], map: [none, C['--old'], C['--again'], C['--use'], C['--cut'], [122, 158, 178], [190, 190, 184]] };
  for (const [, k] of rows) {
    const r = ras[k], c = document.querySelector(`canvas[data-k="${k}"]`), t = document.createElement('canvas'); t.width = r.w; t.height = r.h; const g = t.getContext('2d'), im = g.createImageData(r.w, r.h);
    for (let j = 0; j < r.a.length; j++) { const y = r.h - 1 - (j / r.w | 0), i = (y * r.w + j % r.w) * 4, v = r.a[j]; let q;
      if (k === 'laser') { if (!v) continue; const h = Math.min(1, (v - 1) / 5 / 40), a = [226, 200, 143], b = [96, 140, 62], e = [16, 46, 34]; q = h < .3 ? a.map((x, n) => x + (b[n] - x) * h / .3) : b.map((x, n) => x + (e[n] - x) * (h - .3) / .7); } else q = (k === 'count' ? pal.count : pal.map)[v];
      if (!q) continue; im.data[i] = q[0]; im.data[i + 1] = q[1]; im.data[i + 2] = q[2]; im.data[i + 3] = 255; }
    g.putImageData(im, 0, 0); const wd = Math.max(300, c.clientWidth), dp = Math.min(2, devicePixelRatio || 1), narrow = wd < 500; c.width = wd * dp; c.height = Math.round(wd * r.h / r.w * (narrow ? 1.7 : 1) * dp); const x = c.getContext('2d'); x.imageSmoothingEnabled = k === 'laser' || c.width < r.w; x.drawImage(t, 0, 0, c.width, c.height);
    x.strokeStyle = css('--ink'); x.lineWidth = dp; const f = c.width / (r.w * step); x.setLineDash([3 * dp, 3 * dp]); x.strokeRect(D.stand.from * f, dp / 2, (D.stand.to - D.stand.from) * f, c.height - dp); x.setLineDash([]); const [a, b, lo, hi] = B.rail.box, v = c.height / (r.h * step); x.strokeStyle = '#fff'; x.lineWidth = 3 * dp; x.strokeRect(a * f, c.height - hi * v, (b - a) * f, (hi - lo) * v); x.strokeStyle = '#14241c'; x.lineWidth = dp; x.strokeRect(a * f, c.height - hi * v, (b - a) * f, (hi - lo) * v);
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
const Qt = D.quotes, st = D.stand, link = k => `<a href="${Qt[k].url}">${Qt[k].who}</a>`, say2 = k => `<q lang="${Qt[k].lang}">${Qt[k].text}</q>${Qt[k].en ? ` <span class="tr">(${Qt[k].en})</span>` : ''}`;
const WHO = [      // who, what it looks at, its words, what it holds the wood against, the wood at the flight, the ground in 2024, source
  ['The count of lost forest', 'whether it was ever cleared', `INPE’s PRODES keeps an ${say2('inpe_primary')}. A place that has been in it stays in it.`, 'The forest before any clearing. For losses up to 2007 it keeps no year.', 'lost', 'lost', 'inpe_primary'],
  ['The map of what stands on lost ground', 'the pictures of one year', `TerraClass calls it secondary forest where places ${say2('terraclass')}.`, 'The first book. Only what is lost there can come back here.', 'secondary forest', 'pasture', 'terraclass'],
  ['The yearly map of a network', 'what the years before were', `MapBiomas has the line that the official count lacks. Among its classes are ${say2('mapbiomas_loss')}. We read a map made from it.`, 'Its first year, 1985.', `forest again, about ${B.yearly_map.wood_age_2018} years old`, 'lost a second time, in 2019 and 2020', 'mapbiomas_loss'],
  ['Brazil’s new count of recovery', 'whether the law protects it', `${say2('mma')}, since 11 December 2026.`, 'No day. The aim is a number of hectares by 2030.', 'only if protected; we do not know', 'no', 'mma'],
  ['The United Nations’ definition of forest', 'height, cover, use', `${say2('fao')}, and no farming. All ${st.blocks} half-hectares that we could lay out inside the wood pass by height and cover.`, 'Nothing. What stands counts, and what can still grow.', 'forest, if not farmed', 'not forest', 'fao'],
  ['The European Union', 'one day', `It asks whether a product was ${say2('eu')}.`, '31 December 2020. The wood was gone some months before.', 'not asked', 'not asked', 'eu'],
  ['The satellite map of the world’s moist forests', 'whether trees stay for three years', `${say2('jrc')}. Its map we could not open.`, `Its first pictures, about 1982. So ${say2('jrc_old')}.`, 'regrowth', 'deforested', 'jrc'],
  ['Ecologists on 77 regrowing forests', 'twelve properties, each with its own clock', `${say2('poorter')}.`, 'Old forest, and no day. The soil comes back first, the species last.', 'the soil perhaps, nothing else', 'from the beginning', 'poorter'],
  ['The study behind “recovers less well”', 'how fast a cell of the satellite gets over a dry spell', `It leaves out ${say2('boulton_out')}. This strip has pasture in it.`, 'The start of its own record, 1991.', 'not asked', 'not asked', 'boulton_out'],
  ['The Mandate of Puyo', 'whose territory it is, and who follows up', `It asks states ${say2('puyo_restore')}. It names no height.`, 'A time before the states. No day.', 'left open: not ours to fill in', 'left open', 'puyo_restore'],
];
$('#who').innerHTML = `<li class="h sans"><span>Who</span><span>In their words</span><span>Held against</span><span>The young wood of 2018, and its ground in 2024</span></li><li class="you" id="you"></li>` +
  WHO.map(r => `<li><p><b>${r[0]}</b><span class="s sans">looks at ${r[1]}</span><span class="s sans">${link(r[6])}</span></p><p>${r[2]}</p><p class="v" data-h="Held against">${r[3]}</p><p class="v" data-h="The young wood of 2018, and its ground in 2024">${r[4]}<br><span class="tr">${r[5]}</span></p></li>`).join('');
function you() {
  const s = share(state.line), high = s.wood >= .5, y = Y[when.i], w = woodThen(when.i);
  const v = state.said === null ? 'say how high' : state.said === 'not' ? 'open' : w === 'never' ? 'not asked: gone by then' : !high ? 'not yet' : { return: 'back', gain: 'new, not back', open: 'not settled', itself: 'the forest itself' }[w];
  $('#you').innerHTML = `<p><b>You</b><span class="s sans">look at ${state.said === 'not' ? 'something other than height' : 'height'}</span></p><p>${state.said === null ? 'You have not said yet how high. Lift the mist under the scene.' : state.said === 'not' ? 'Height does not decide it. Then what does, and who is asked?' : state.line === 0 ? 'Whatever stands there.' : `Above ${metres()} metres. ${pct(s.wood)} of the wood’s ground lay under something higher.`}</p><p class="v" data-h="Held against">${y === 2018 ? 'The year of the laser. Turn the years to choose another.' : `${y}. ${B.wood[when.i][0] < .25 ? 'Open ground.' : `A wood on ${pct(B.wood[when.i][0])} of it.`}`}</p><p class="v" data-h="The young wood of 2018, and its ground in 2024">${v}<br><span class="tr">gone</span></p>`;
}

readLine(); turn(LASER);
const still = () => { stage.style.backgroundImage = 'url(img/scene.jpg)'; canvas.hidden = true; $('#where').textContent = 'A still picture of 2018: this browser cannot draw the points. The years below still answer in words.'; stage.dataset.drawn = 'still'; document.querySelectorAll('#views,#plate').forEach(e => { e.style.display = 'none'; }); sc = null; };
start().catch(still); canvas.addEventListener('webglcontextlost', still);
const figures = () => { days(); under(); }; figures();
Promise.all([['laser', window.STRIP.laser], ['count', window.STRIP.count], ...years.map(y => [y, window.STRIP.maps[y]])].map(async ([k, s]) => { ras[k] = await load(s); })).then(() => { const all = () => { paint(); tell(+$('#place').value); figures(); }; all(); $('#ribs').dataset.drawn = '1'; let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(all, 150); }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', all); });
