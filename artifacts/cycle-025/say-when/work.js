'use strict';
const D = window.D, B = window.B, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (x, d) => x.toLocaleString('en-GB', d == null ? {} : { minimumFractionDigits: d, maximumFractionDigits: d });
const get = (p, o = D) => p.split('.').reduce((o, k) => o[k], o), plain = v => typeof v === 'number' ? fmt(v, Number.isInteger(v) ? 0 : 1) : String(v).replace(/ %$/, '\u00a0%');
const pct = x => Math.round(x * 100) + '\u00a0%';
$$('[data-n]').forEach(e => { e.textContent = plain(get(e.dataset.n)); });
$$('[data-b]').forEach(e => { const v = get(e.dataset.b, B); e.textContent = /^(19|20)\d\d$/.test(v) ? v : plain(v); });
$$('[data-p]').forEach(e => { e.textContent = pct(get(e.dataset.p)); });
$$('[data-q]').forEach(e => { const q = D.quotes[e.dataset.q].text, part = e.dataset.part; e.textContent = part && q.includes(part) ? part : q; });
$$('[data-e]').forEach(e => { const q = D.quotes[e.dataset.e].en, part = e.dataset.part; e.textContent = part && q.includes(part) ? part : q; });
$$('[data-u]').forEach(e => { e.href = D.quotes[e.dataset.u].url; });
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the visitor's line ----------
const lift = $('#lift'), at = (c, m) => c[Math.round(m * 2)];
const state = { line: 0, said: null };
const share = m => ({ wood: at(D.stand.curve, m), old: at(D.beside.curve, m) });
const metres = () => fmt(state.line, state.line % 1 ? 1 : 0);
function readLine() {
  state.line = +lift.value; const s = share(state.line); $('#line').textContent = metres() + ' m';
  $('#live').textContent = state.line === 0 ? (cam.cut ? 'The young wood is the lower one, on the left.' : 'The young wood stands inside the orange line.')
    : `In 2018 ${pct(s.wood)} of the young wood’s ground lay under trees higher than this, and ${pct(s.old)} of the old wood nearby.`;
  answer(); draw();
}
lift.addEventListener('input', () => { halt(); stand(LASER); if (state.said !== null && state.said !== 'not') state.said = +lift.value; readLine(); });
$('#when').addEventListener('click', () => { state.said = state.line; answer(); });
$('#not').addEventListener('click', () => { state.said = 'not'; answer(); });

// ---------- the visitor's day ----------
const Y = B.years, LASER = Y.indexOf(2018), GONE = Y.find((y, i) => y > 1990 && B.wood[i][0] < .25), when = { i: LASER, on: LASER, from: LASER, k: 1, run: 0 };      // i: the day chosen, on: the year on the stage
const woodThen = i => { const y = Y[i], p = B.wood[i][0]; return y > 2019 ? 'never' : y > 2011 ? 'itself' : p >= .7 ? 'return' : p <= .25 ? 'gain' : 'open'; };
const THEN = {
  return: (y, p) => `In ${y} another wood stood on ${pct(p)} of this ground. By ${GONE} it was gone.`,
  gain: (y, p) => `In ${y} nothing like a forest stood on ${pct(1 - p)} of this ground.`,
  open: (y, p) => `In ${y} ${pct(p)} of this ground looked like old forest. The pictures do not settle it.`,
  itself: y => y === 2018 ? 'This is the young wood itself, in the year of the laser.' : `In ${y} the young wood itself stood here.`,
  never: y => `In ${y} this ground lay open. The young wood had been cleared by July 2020.`,
};
function verdict() {     // one answer out of the two: a word and its reason
  if (state.said === null) return null; if (state.said === 'not') return ['Open', 'Height does not decide it, you say. Then what does, and who is asked?'];
  const y = Y[when.i], w = woodThen(when.i), s = share(state.line), tall = state.line === 0 ? 'In 2018 trees stood here.' : `In 2018 half of this ground or more lay under trees higher than ${metres()} metres.`;
  if (w === 'never') return ['Not missed', `In ${y}, on your day, the young wood was already gone.`];
  if (s.wood < .5) return [w === 'itself' ? 'No forest yet' : 'Not back yet', `In 2018 less than half of this ground lay under trees higher than ${metres()} metres.` + (s.old < .5 ? ' By that line the old wood nearby is no forest either.' : '') + (w === 'itself' ? ' Then nobody lost a forest when it was cleared.' : '')];
  return { return: ['Back', `A wood stood here in ${y}. By ${GONE} it was gone. ${tall}`], gain: ['New, not back', `In ${y} most of this ground lay open. Against that day the wood is new. ${tall}`], open: ['Not settled', `In ${y} the young wood was already coming up. ${tall}`], itself: ['A forest, then a loss', `The young wood is the forest of your day. ${tall}`] }[w];
}
function answer() {
  const v = verdict(); $('#verdict').innerHTML = v ? `<b>${v[0]}.</b> ${v[1]}${v[0] === 'Not missed' ? '' : ' By July 2020 it had been cleared. Brazil’s official count of lost forest has no entry for that.'}` : 'Set both, then say when.'; you(v);
}
function stand(i) {      // puts a year on the stage
  if (i !== when.on) { when.from = when.k < .5 ? when.from : when.on; when.on = i; when.k = calm ? 1 : 0; } const y = Y[i], n = B.pictures[y];
  $('#plate b').textContent = y; $('#plate span').textContent = i !== LASER ? `${n} satellite picture${n > 1 ? 's' : ''}` : when.i === LASER ? 'measured by laser' : `measured by laser; your day stays ${Y[when.i]}`; caption(); draw();
}
function turn(i) {       // the visitor chooses a day before
  i = Math.max(0, Math.min(Y.length - 1, i)); when.i = i; const y = Y[i]; $('#year').value = i; $('#yearis').textContent = i === LASER ? '2018, the year of the laser' : `${y}`; $('#year').setAttribute('aria-valuetext', y);
  $('#then').textContent = THEN[woodThen(i)](y, B.wood[i][0]); $$('#chips [data-y]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.y === y)); answer(); stand(i);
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
  $('#where').textContent = (cam.cut ? 'A slice 28 metres deep, seen from the side, the ground laid flat. ' : cam.rail ? (y <= B.rail.plain_until ? 'Straight ahead, through tall wood, the lane of the old railway. ' : y < B.rail.hidden_from ? 'Straight ahead the lane of the old railway is closing. ' : 'Straight ahead, under the tall wood, an abandoned railway. ') : '')
    + (y === 2018 ? (cam.cut ? 'On the left the young wood, on the right tall forest. Drag to move along the strip.' : cam.rail ? 'Turn the years back to see its lane.' : `${fmt(D.scene.points)} echoes of the laser. In front tall wood, behind it a road, open ground and, inside the orange line, the young wood. Colour is height. Drag to look around.`)
    : y < 2018 ? 'Dark: wood that still stood in 2018, at its height of 2018. Pale: wood gone before the laser came, drawn as tall as old wood nearby. Sand: open ground.' : 'Dark: what is left of the woods of 2018. Pale and low: wood that has come since, its height a guess. Sand: open ground.');
  $('#here').textContent = y > 2019 ? 'the young wood stood here' : y > 2008 ? 'the young wood' : 'the young wood’s ground';
}
const LAND = `uniform sampler2D A; uniform ivec2 net, yy; uniform float k;
int kind(int y, vec2 m){ if(y<0) return 2; ivec2 q=clamp(ivec2(m/10.),ivec2(0),net-1); return int(texelFetch(A,ivec2(q.x,q.y+y*net.y),0).r*255.+.5); }`;
const VS = `#version 300 es
in float s; in float w; in float z; in float h; in float b;
uniform mat4 vp; uniform vec2 slab, size; uniform float line, px, level, lid; out vec3 c; ${LAND}
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec2 crown(vec2 m){ vec2 q=floor(m/9.); float near=99., top=0.; for(int i=0;i<9;i++){ vec2 g=q+vec2(i%3-1,i/3-1); float d=length((g+vec2(rnd(g),rnd(g+17.3)))*9.-m); if(d<near){ near=d; top=mix(22.,36.,rnd(g+5.1)); } } near=smoothstep(0.,8.,near); return vec2(top*(1.-.48*near),near); }
void main(){
  vec3 p=vec3(s/32.,z/256.,w/64.); float H=h/5., r=rnd(vec2(s,w)); vec2 m=p.xz;
  if(b>31.5){ p.y+=lid; gl_Position=level>.5?vec4(2.,2.,2.,1.):vp*vec4(p,1.); c=vec3(.80,.29,.13); gl_PointSize=clamp(px*1.7/max(gl_Position.w,1.),2.6,7.); return; }
  float t=smoothstep(r*.45,r*.45+.55,k); int a=kind(yy.x,m), e=kind(yy.y,m); float g=0., f=0.; if(a==1||e==1){ f=rnd(vec2(w,s)); f=f<.62?.93+f*.113:.25+(f-.62)*1.7; vec2 q=crown(m); g=q.x*f; f*=1.-.55*q.y; }
  vec3 soil=vec3(.47,.38,.27), low=vec3(.60,.62,.30), mid=vec3(.36,.52,.25), top=vec3(.10,.27,.21), sand=vec3(.83,.74,.52), pale=mix(vec3(.47,.58,.52),vec3(.90,.94,.88),smoothstep(.2,.95,f));
  vec3 q=mix(soil,low,smoothstep(.3,2.5,H)); q=mix(q,mid,smoothstep(5.,14.,H)); q=mix(q,top,smoothstep(15.,30.,H));
  float up=mix(a==2?H:a==1?g*size.x:0.,e==2?H:e==1?g*size.y:0.,t); c=mix(a==2?q:a==1?pale:sand,e==2?q:e==1?pale:sand,t)*(.84+.32*r);
  p.y=(level>.5?0.:p.y-H)+up; gl_Position=vp*vec4(p,1.); float d=gl_Position.w; if(p.z<slab.x||p.z>slab.y) gl_Position=vec4(2.,2.,2.,1.);
  if(line>.2 && H<line) c=mix(c,vec3(.875,.898,.878),.80);
  gl_PointSize=clamp(px*1.25/max(d,1.),1.4,px*.016);
}`;
const FS = `#version 300 es
precision highp float; in vec3 c; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; if(dot(q,q)>.25) discard; o=vec4(c,1.); }`;
const VG = `#version 300 es
in vec3 p; uniform mat4 vp; uniform float line, level; out vec3 c; out float wz; ${LAND}
void main(){ gl_Position=vp*vec4(p.x,mix(p.y,-.3,level),p.z,1.); wz=p.z; vec3 g=vec3(.20,.22,.14), h=vec3(.42,.49,.43), s=vec3(.83,.74,.52); int a=kind(yy.x,p.xz), e=kind(yy.y,p.xz); c=mix(a==2?g:a==1?h:s,e==2?g:e==1?h:s,k); if(line>.2) c=mix(c,vec3(.875,.898,.878),.86); }`;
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
  const { grid: gr, gx, gy, ground: gz } = window.PTS, good = gz.filter(v => v > -900), mean = good.reduce((a, b) => a + b, 0) / good.length / 10, floor = (a, b) => { const v = gz[Math.min(gx - 1, Math.max(0, Math.round(a / gr))) + gx * Math.min(gy - 1, Math.max(0, Math.round(b / gr)))]; return v > -900 ? v / 10 : mean; }, flown = (a, b) => b > 0 && b < (gy - 1) * gr && gz[Math.min(gx - 1, Math.max(0, Math.round(a / gr))) + gx * Math.round(b / gr)] > -900;
  const ring = []; let bit = []; const keep = () => { if (bit.length > 40) ring.push(...bit); bit = []; }; for (const R of B.ring) { for (let i = 1; i < R.length; i++) { const [a, b] = R[i - 1], [c, d] = R[i], l = Math.hypot(c - a, d - b); for (let q = 0; q < l; q += 1.5) { const x = a + (c - a) * q / l - D.scene.from, y = b + (d - b) * q / l; if (flown(x, y - 26) && flown(x, y + 26)) bit.push([x, y, floor(x, y)]); else keep(); } } keep(); }      // not where only the measured strip ends, and no crumbs
  const n0 = window.PTS.n, n = n0 + ring.length, r = await unpack(), more = (a, f) => { const o = new a.constructor(n); o.set(a); ring.forEach((q, i) => { o[n0 + i] = f(q); }); return o; }, u16 = (i, f) => more(new Uint16Array(r.buffer, i * 2 * n0, n0), f), P = prog(VS, FS), Q = prog(VQ, FQ), vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const parts = [['s', u16(0, q => q[0] * 32), 2], ['w', u16(1, q => q[1] * 64), 2], ['z', u16(2, q => q[2] * 256), 2], ['h', more(new Uint8Array(r.buffer, 6 * n0, n0), () => 0), 1], ['b', more(new Uint8Array(r.buffer, 7 * n0, n0), () => 32), 1]];
  for (const [k, a, z] of parts) { const l = gl.getAttribLocation(P, k); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW); if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 1, z === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE, false, 0, 0); } }
  const qa = gl.createVertexArray(); gl.bindVertexArray(qa); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const ql = gl.getAttribLocation(Q, 'p'); gl.enableVertexAttribArray(ql); gl.vertexAttribPointer(ql, 2, gl.FLOAT, false, 0, 0);
  // the ground, a net of 10 m
  const vx = [], ix = []; for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) { const q = gz[j * gx + i]; vx.push(i * gr, (q < -900 ? 0 : q / 10) - .3, j * gr); if (i < gx - 1 && j < gy - 1) { const a = j * gx + i, k = [a, a + 1, a + gx, a + gx + 1]; if (k.every(v => gz[v] > -900)) ix.push(k[0], k[1], k[2], k[2], k[1], k[3]); } }
  const S = prog(VG, FG), ga = gl.createVertexArray(); gl.bindVertexArray(ga); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vx), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  { const l = gl.getAttribLocation(S, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 0, 0); } gl.bindVertexArray(null);
  // what stood where in each year: one sheet of 10 m cells for a year, the sheets below one another
  const at_ = await load(B.atlas), A = gl.createTexture(); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, A); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, at_.w, at_.h, 0, gl.RED, gl.UNSIGNED_BYTE, at_.a); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); gl.activeTexture(gl.TEXTURE0);
  sc = { n, P, Q, S, vao, qa, ga, tri: ix.length, ground: floor, fbo: null };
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
  const line = when.on === LASER && when.k === 1 ? state.line : 0, land = (p, u) => { gl.uniform1i(u('A'), 2); gl.uniform2i(u('net'), B.gx, B.gy); gl.uniform2i(u('yy'), when.from === LASER ? -1 : when.from, when.on === LASER ? -1 : when.on); gl.uniform1f(u('k'), when.k); }, size = i => i > LASER ? .28 : 1, lift_ = i => ({ return: 36, gain: 16, open: 22, itself: 22, never: 3 })[woodThen(i)], lid = lift_(when.from) + (lift_(when.on) - lift_(when.from)) * when.k;      // the line stands above whatever stood there
  const r = Math.min(devicePixelRatio || 1, 1.6), W = Math.round(stage.clientWidth * r), H = Math.round(stage.clientHeight * r); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; } target(W, H);
  const ex = cam.along, ez = cam.w, side = W / H > 1 ? 86 : 48, tall = side * H / W, ey = cam.cut ? tall * .78 : sc.ground(ex, ez) + cam.alt, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), F = [cy * cp, sp, sy * cp], R = [-sy, 0, cy], U = [-cy * sp, cp, -sy * sp];
  const V = new Float32Array([R[0], U[0], -F[0], 0, R[1], U[1], -F[1], 0, R[2], U[2], -F[2], 0, -(R[0] * ex + R[1] * ey + R[2] * ez), -(U[0] * ex + U[1] * ey + U[2] * ez), F[0] * ex + F[1] * ey + F[2] * ez, 1]);
  const n = 2, f = 2400, fov = W / H > 1 ? .82 : 1.02, t = 1 / Math.tan(fov / 2), far = cam.w - cam.cut, PM = cam.cut ? new Float32Array([far / side, 0, 0, 0, 0, far / tall, 0, 0, 0, 0, -2 * far / (f - n), 0, 0, 0, -far * (f + n) / (f - n), far]) : new Float32Array([t * H / W, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  gl.bindFramebuffer(gl.FRAMEBUFFER, sc.fbo); gl.viewport(0, 0, W, H); gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(sc.P);
  const u = k => gl.getUniformLocation(sc.P, k); gl.uniformMatrix4fv(u('vp'), false, mul(PM, V)); gl.uniform1f(u('line'), line); gl.uniform2f(u('size'), size(when.from), size(when.on)); gl.uniform1f(u('lid'), lid); land(sc.P, u); gl.uniform1f(u('px'), cam.cut ? H * far / tall / 2 : H * t / 2); const sl = cam.cut ? [cam.cut - 14, cam.cut + 14] : [-1e4, 1e4]; gl.uniform2f(u('slab'), ...sl); gl.uniform1f(u('level'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.vao); gl.drawArrays(gl.POINTS, 0, sc.n);
  gl.useProgram(sc.S); const g = k => gl.getUniformLocation(sc.S, k); gl.uniformMatrix4fv(g('vp'), false, mul(PM, V)); gl.uniform1f(g('line'), line); land(sc.S, g); gl.uniform2f(g('slab'), ...sl); gl.uniform1f(g('level'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.ga); gl.drawElements(gl.TRIANGLES, sc.tri, gl.UNSIGNED_SHORT, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.useProgram(sc.Q); const q = k => gl.getUniformLocation(sc.Q, k); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sc.ct); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sc.dt);
  gl.uniform1i(q('C'), 0); gl.uniform1i(q('Z'), 1); gl.uniform2f(q('one'), 1 / W, 1 / H); gl.uniform1f(q('n'), n); gl.uniform1f(q('f'), f); gl.uniform1f(q('flat_'), cam.cut ? 1 : 0); gl.bindVertexArray(sc.qa); gl.drawArrays(gl.TRIANGLES, 0, 3);
  { const [a, b] = cam.cut ? [1735, cam.cut] : [1000, 400], M = mul(PM, V), q = [a, cam.cut ? (lid > 30 ? 38 : 24) : sc.ground(a, b) + lid + 2, b, 1], [x, y, , w] = [0, 1, 2, 3].map(j => q.reduce((o, v, i) => o + v * M[i * 4 + j], 0)), e = $('#here'); e.hidden = !(w > 0 && Math.abs(x / w) < .86 && Math.abs(y / w) < .9); e.style.left = (x / w + 1) * 50 + '%'; e.style.top = (1 - y / w) * 50 + '%'; }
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
const signed = v => (v < 0 ? '−' : '+') + fmt(Math.round(Math.abs(v)));
function days() {
  const e = $('#days'), W = Math.max(300, e.parentNode.clientWidth), narrow = W < 620, L = narrow ? 8 : 250, R = W - (narrow ? 8 : 30), x = v => L + (v + 150) / 300 * (R - L), rh = narrow ? 74 : 56, top = 46, clear = `paint-order="stroke" stroke="${css('--paper')}" stroke-width="5" stroke-linejoin="round"`, S = B.signs, H = top + rh * 3 + (narrow ? 82 : 54), ink = css('--ink'), mute = css('--mute'), g = css('--again'), c = css('--cut');
  const rows = [[1984, 'Held against 1984', 'the first year with sharp pictures'], [2008, 'Held against July 2008', 'the day in Brazil’s forest law'], [2018, 'Held against 2018', 'the year of our laser']];
  let o = `<text x="${x(-6)}" y="14" text-anchor="end" font-size="13" fill="${c}">less forest now</text><text x="${x(6)}" y="14" font-size="13" fill="${ink}">more forest now</text>` + (narrow ? [0, 1, 2].map(i => [top + i * rh + 18, top + i * rh + 48]) : [[22, top + rh * 3 - 10]]).map(([a, b]) => `<line x1="${x(0)}" x2="${x(0)}" y1="${a}" y2="${b}" stroke="${ink}"/>`).join('');
  rows.forEach(([d, a, b], i) => { const y = top + i * rh + (narrow ? 34 : 14), w = S.own[d], two = S.second_book_2024[d], three = S.count_and_yearly_map_2024[d], col = v => v < 0 ? c : g;
    o += narrow ? `<text ${clear} x="0" y="${y - 22}" font-size="14" fill="${ink}" font-weight="600">${a}<tspan fill="${mute}" font-weight="400" font-size="12.5">, ${b}</tspan></text>` : `<text ${clear} x="0" y="${y - 1}" font-size="15" font-weight="600" fill="${ink}">${a}</text><text ${clear} x="0" y="${y + 16}" font-size="12.5" fill="${mute}">${b}</text>`;
    o += `<line x1="${x(w.from)}" x2="${x(w.to)}" y1="${y}" y2="${y}" stroke="${mute}" stroke-width="7" opacity=".38" stroke-linecap="round"/><line x1="${x(w.middle)}" x2="${x(w.middle)}" y1="${y - 8}" y2="${y + 8}" stroke="${mute}" stroke-width="3"/>`;
    if (two != null) { const near = Math.abs(two - three) < 24, lo = Math.min(two, three), hi = Math.max(two, three); o += `<circle cx="${x(two)}" cy="${y}" r="6.5" fill="${col(two)}"/><circle cx="${x(three)}" cy="${y}" r="6.5" fill="${css('--paper')}" stroke="${col(three)}" stroke-width="2.5"/>` + (near ? `<text ${clear} x="${narrow ? 0 : x(lo) - 12}" y="${y + 25}" font-size="13" fill="${ink}">${signed(two)} and ${signed(three)} hectares</text>` : `<text ${clear} x="${x(two)}" y="${y + 25}" text-anchor="middle" font-size="13" fill="${ink}">${signed(two)}</text><text ${clear} x="${x(three)}" y="${y + 25}" text-anchor="middle" font-size="13" fill="${ink}">${signed(three)} hectares</text>`); }
    if (two != null) { const v = S.never_felled_alone[d], q = x(v), left = d === 2008; o += `<path d="M${q},${y - 8}l7,8l-7,8l-7,-8z" fill="${css('--old')}"/><text ${clear} x="${q + (left ? -13 : 13)}" y="${y + 4.5}" ${left ? 'text-anchor="end"' : ''} font-size="13" fill="${ink}">${signed(v)}</text>`; }
    else o += `<text ${clear} x="${x(w.middle)}" y="${y + 25}" text-anchor="middle" font-size="13" fill="${ink}">${signed(w.middle)} hectares</text>`; });
  const ky = top + rh * 3 + 16, key = [[`<circle cx="7" cy="-4" r="6" fill="${ink}"/>`, 'official map of land use, to 2024'], [`<circle cx="7" cy="-4" r="5.5" fill="${css('--paper')}" stroke="${ink}" stroke-width="2.5"/>`, 'official count and a yearly map, to 2024'], [`<line x1="0" x2="26" y1="-4" y2="-4" stroke="${mute}" stroke-width="7" opacity=".45" stroke-linecap="round"/>`, 'our reading of the pictures, to August 2026'], [`<path d="M7,-12l7,8l-7,8l-7,-8z" fill="${css('--old')}"/>`, 'only forest never counted as cleared, to 2025']];
  let kx = narrow ? 0 : L; key.forEach(([m, w], i) => { o += `<g transform="translate(${narrow ? 0 : i === 3 ? L : kx},${ky + (narrow ? i * 19 : i === 3 ? 21 : 0)})">${m}<text x="${i === 2 ? 34 : 20}" y="0" font-size="12.5" fill="${mute}">${w}</text></g>`; kx += [218, 262, 0, 0][i]; });
  e.setAttribute('viewBox', `0 0 ${W} ${H}`); e.setAttribute('height', H); e.innerHTML = o;
  e.setAttribute('aria-label', `Change of forest on the strip in hectares. Held against 1984: ${signed(S.own[1984].middle)} by our reading, between ${signed(S.own[1984].from)} and ${signed(S.own[1984].to)}. Held against July 2008: ${signed(S.second_book_2024[2008])} by the official map of land use, ${signed(S.count_and_yearly_map_2024[2008])} by the official count and a yearly map, ours between ${signed(S.own[2008].from)} and ${signed(S.own[2008].to)}. Held against 2018: ${signed(S.second_book_2024[2018])}, ${signed(S.count_and_yearly_map_2024[2018])}, ours between ${signed(S.own[2018].from)} and ${signed(S.own[2018].to)}. Only forest that was never counted as cleared: ${signed(S.never_felled_alone[2008])} against 2008 and against 2018.`);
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
  e.innerHTML = [0, 10, 20].map(m => `<line x1="${L}" x2="${W - 6}" y1="${y0 - m * k}" y2="${y0 - m * k}" stroke="${css('--rule')}"/><text x="${L - 6}" y="${y0 - m * k + 4}" text-anchor="end" font-size="12" fill="${mute}">${m} m</text>`).join('') + `<path d="M${line(gr)}L${line([...tr].reverse())}Z" fill="${css('--old')}" opacity=".9"/><path d="M${line(gr)}L${(W - 6).toFixed(1)},${H - 14}L${L},${H - 14}Z" fill="#6d5a42"/><text x="${x(0)}" y="${H - 1}" text-anchor="middle" font-size="12.5" fill="${ink}">the railway’s bank</text>`;
}

// ---------- the wood at kilometre 6.9 ----------
{ const N = B.never, tag = { 1972: 'the oldest', [Y[0]]: 'the first sharp year', [N.least_year]: 'the least wooded of ' + N.pictures, 2007: 'before the second book', 2018: 'by laser' }, what = { 1972: 'even dark forest.', [Y[0]]: 'forest all round.', [N.least_year]: 'pale open ground comes up to it from the left and from below; inside the outline the forest is closed.', 2007: 'the same.', 2018: 'tall trees inside the outline and to the right of it, low growth on the left.' };
  $('#film').innerHTML = N.frames.map(([y]) => `<figure><span class="im"><img src="img/wood-${y}.jpg" width="400" height="300" alt="The wood at kilometre ${N.km} in ${y}: ${what[y]}"><svg class="over" viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden="true">${N.outline.map(r => `<path d="M${r.map(p => `${(p[0] * 400).toFixed(1)},${(p[1] * 300).toFixed(1)}`).join('L')}Z" fill="none" stroke="#fff" stroke-width="2.5"/>`).join('')}</svg></span><figcaption><b>${y}</b>, ${tag[y]}</figcaption></figure>`).join(''); }

// ---------- two books ----------
const KEY = [['--old', 'forest, never counted as cleared'], ['--again', 'forest again'], ['--use', 'pasture or fields'], ['--lost', 'counted as lost by 2008'], ['--cut', 'counted as lost in that year, or since the flight']];
$('#key').innerHTML = KEY.map(([k, t]) => `<li><i style="background:var(${k})"></i>${t}</li>`).join('') + '<li><i class="fr"></i>the young wood</li><li><i class="fr on"></i>two woods told of below</li>';
const years = Object.keys(window.STRIP.maps), shown = ['2008', '2018', '2024'], ras = {}, step = window.STRIP.step;
const rows = [['r0', 'laser', 'Laser: height of the wood, up to 40 m', ''], ['r1', 'count', 'Lost forest, all years to 2025', `${fmt(D.count.by_2007 + Object.values(D.count.later).reduce((a, b) => a + b, 0), 1)} ha`], ...shown.map(y => ['r2', y, y, `${fmt(D.map[y].forest_again, 1)} ha`])];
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
    x.strokeStyle = css('--ink'); x.lineWidth = dp; const f = c.width / (r.w * step); x.setLineDash([3 * dp, 3 * dp]); x.strokeRect(D.stand.from * f, dp / 2, (D.stand.to - D.stand.from) * f, c.height - dp); x.setLineDash([]); const v = c.height / (r.h * step); for (const [a, b, lo, hi] of [B.rail.box, B.never.box]) { x.strokeStyle = '#fff'; x.lineWidth = 3 * dp; x.strokeRect(a * f, c.height - hi * v, (b - a) * f, (hi - lo) * v); x.strokeStyle = '#14241c'; x.lineWidth = dp; x.strokeRect(a * f, c.height - hi * v, (b - a) * f, (hi - lo) * v); }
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
$$('[data-at]').forEach(b => b.addEventListener('click', () => { const [s, w] = b.dataset.at.split(',').map(Number); $('#place').value = s; tell(s, w); if (b.closest('p')) $('#ribs').scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' }); }));
$('#ribs').addEventListener('pointerdown', e => { if (e.target.tagName !== 'CANVAS') return; const b = e.target.getBoundingClientRect(), r = ras.count, s = (e.clientX - b.left) / b.width * r.w * step, w = (1 - (e.clientY - b.top) / b.height) * r.h * step; $('#place').value = s; tell(s, w); });

// ---------- who says when ----------
const Qt = D.quotes, st = D.stand, link = k => `<a href="${Qt[k].url}">${Qt[k].who}</a>`, say2 = (k, part, en) => { const of = (w, p) => p ? ` data-${w}="${k}" data-part="${p}"` : ''; return `<q lang="${Qt[k].lang}"${of('q', part)}>${part || Qt[k].text}</q>${Qt[k].en ? ` <span class="tr">(<span${of('e', en)}>${en || Qt[k].en}</span>)</span>` : ''}`; };
const WHO = [      // who, what it looks at, its words, what it holds the wood against, the wood at the flight, the ground in 2024, source
  ['The count of lost forest', 'whether it was ever cleared', `INPE’s PRODES keeps an ${say2('inpe_primary')}.`, 'The forest before any clearing. For losses up to 2007 it keeps no year.', 'lost', 'lost', 'inpe_primary'],
  ['The map of what stands on lost ground', 'the pictures of one year', `TerraClass calls it secondary forest where places ${say2('terraclass', 'sofreram corte raso, em algum momento da série histórica do Prodes', 'were clear-cut at some moment of the PRODES series')} and then began regrowing.`, 'The first book. Only what is lost there can come back here.', 'secondary forest', 'pasture', 'terraclass'],
  ['The yearly map of a network', 'what the years before were', `MapBiomas has the line that the official count lacks: ${say2('mapbiomas_loss', 'Loss of Secondary Vegetation')}.`, `Its first year, 1985, and it says so: <q>${Qt.mb_primary.text}</q>.`, `forest again, about ${B.yearly_map.wood_age_2018} years old`, 'lost a second time, in 2019 and 2020', 'mapbiomas_loss'],
  ['Brazil’s new count of recovery', 'whether the law protects it', `${say2('mma')}.`, 'No day, but an aim: 12 million hectares by 2030.', 'only if protected; we do not know', 'we found no rule', 'mma'],
  ['The United Nations’ definition of forest', 'height, cover, use', `${say2('fao')}, and no farming. In the wood all ${st.blocks} half-hectares pass by height and cover.`, 'Nothing. What stands counts, and what can still grow.', 'forest, if not farmed', 'not forest', 'fao'],
  ['The European Union', 'one day', `It asks whether a product was ${say2('eu')}.`, '31 December 2020. The wood was gone some months before.', 'not asked', 'not asked', 'eu'],
  ['Ecologists on 77 regrowing forests', 'twelve properties, each with its own clock', `${say2('poorter')}.`, 'Old forest, and no day.', 'the soil perhaps, nothing else', 'from the beginning', 'poorter'],
  ['The Mandate of Puyo', 'whose territory it is, and who follows up', `It asks states ${say2('puyo_restore')}.`, 'No day.', 'left open: not ours to fill in', 'left open', 'puyo_restore'],
];
$('#who').innerHTML = `<li class="h sans"><span>Who</span><span>In their words</span><span>Held against</span><span>The young wood of 2018, and its ground in 2024</span></li><li class="you" id="you"></li>` +
  WHO.map(r => `<li><p><b>${r[0]}</b><span class="s sans">looks at ${r[1]}</span><span class="s sans">${link(r[6])}</span></p><p>${r[2]}</p><p class="v" data-h="Held against">${r[3]}</p><p class="v" data-h="The young wood of 2018, and its ground in 2024">${r[4]}<br><span class="tr">${r[5]}</span></p></li>`).join('');
function you(v) {
  const s = share(state.line), y = Y[when.i], p = B.wood[when.i][0], said = state.said === 'not' ? 'not by height' : state.line === 0 ? 'whatever stands there' : `above ${metres()} metres`;
  $('#you').innerHTML = `<p><b>You</b><span class="s sans">look at ${state.said === 'not' ? 'something other than height' : 'height'}</span></p><p>${v ? said[0].toUpperCase() + said.slice(1) + '.' + (state.said === 'not' || state.line === 0 ? '' : ` ${pct(s.wood)} of the wood’s ground lay under something higher.`) : 'You have not said yet.'}</p><p class="v" data-h="Held against">${y === 2018 ? 'The year of the laser. Turn the years to choose another.' : `${y}. ${p < .25 ? 'Open ground.' : `A wood on ${pct(p)} of it.`}`}</p><p class="v" data-h="The young wood of 2018, and its ground in 2024">${v ? v[0][0].toLowerCase() + v[0].slice(1) : 'say when'}<br><span class="tr">gone</span></p>`;
  $('#yours').textContent = v ? `You said: ${said}, held against ${y}. For whom?` : 'You have not said when yet.';
}

readLine(); turn(LASER);
const still = () => { stage.style.backgroundImage = 'url(img/scene.jpg)'; canvas.hidden = true; $('#where').textContent = 'A still picture of 2018: this browser cannot draw the points. The years below still answer in words.'; stage.dataset.drawn = 'still'; document.querySelectorAll('#views,#plate,#here').forEach(e => { e.style.display = 'none'; }); sc = null; };
start().catch(still); canvas.addEventListener('webglcontextlost', still);
const figures = () => { days(); under(); }; figures();
Promise.all([['laser', window.STRIP.laser], ['count', window.STRIP.count], ...years.map(y => [y, window.STRIP.maps[y]])].map(async ([k, s]) => { ras[k] = await load(s); })).then(() => { const all = () => { paint(); tell(+$('#place').value); figures(); }; all(); $('#ribs').dataset.drawn = '1'; let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(all, 150); }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', all); });
