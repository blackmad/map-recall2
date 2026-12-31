// The room shuffler page (scripts/home-rooms/build.ts). ROOMS comes from rooms.js, written from the game's own shader text.
{
const $ = id => document.getElementById(id), R = window.ROOMS;
const homeParts = T => ({ kind: ['Room', T.kind], lamp: ['Hanging lamp', T.lamp], cloth: ['Couch colour', T.cloth], wall: ['Wall', T.wall], wood: ['Wood', T.wood], back: ['Back wall', T.back], left: ['Left corner', T.left], right: ['Right corner', T.right], sill: ['Window sill', R.sill], pane: ['Window', ['Two tall sashes', 'One wide pane', 'Post-war window', 'Small pane']], cover: ['Covering', ['Open', 'Curtains drawn back', 'Blind half down', 'Blind shut']] });
const PARTS = {
  home: homeParts(R.taste), grand: homeParts(R.grandTaste),
  shop: { kind: ['Shop', R.shops.map(s => s[1])], size: ['Width', ['Narrow', 'Normal', 'Wide']] },
};
const TAGS = { home: ['Couch', 'TV', 'Table and chairs', 'Hanging lamp', 'Kitchen', 'Colours', 'Too empty', 'Too busy', 'Too dark', 'Looks fake'], shop: ['Goods', 'Counter', 'Lights', 'Colours', 'Too empty', 'Too busy', 'Too dark', 'Looks fake', 'Wrong for this shop'] };
TAGS.grand = [...TAGS.home.map(t => t === 'TV' ? 'Paintings' : t), 'Not grand enough', 'Too grand'];
const S = { tab: 'home', keep: { home: {}, grand: {}, shop: {} }, room: {}, past: { home: [], grand: [], shop: [] }, x: 0.35, near: false };
const rnd = n => Math.floor(Math.random() * n);
const deal = (tab, old) => {
  const r = { seed: Math.round(Math.random() * 1e4) / 1e4 };
  for (const k in PARTS[tab]) {
    r[k] = rnd(PARTS[tab][k][1].length);
    if (tab !== 'shop' && k === 'cover') r[k] = Math.random() < 0.7 ? 0 : 1 + rnd(3);
    if (old && S.keep[tab][k]) r[k] = old[k];
  }
  // Never the same room kind twice running, unless it is kept.
  if (old && !S.keep[tab].kind && r.kind === old.kind) r.kind = (r.kind + 1) % PARTS[tab].kind[1].length;
  return r;
};

// ---- the picture: homes in a shader, shops through the game's own shop kit
const gl = $('cv').getContext('webgl2', { antialias: false, preserveDrawingBuffer: true });
let prog, U = {};
const VS = `#version 300 es
in vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float; out vec4 frag;
uniform vec2 res, eye; uniform vec4 taste, pane; uniform vec3 extra; uniform vec3 more; uniform float seed, scale, grand;
${R.glsl}
float n2(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
vec3 brick(vec2 p) {
  float row = floor(p.y / 0.062); vec2 q = vec2(p.x / 0.22 + 0.5 * mod(row, 2.0), p.y / 0.062), i = floor(q), g = fract(q);
  vec3 k = mix(vec3(0.21, 0.075, 0.045), vec3(0.32, 0.13, 0.08), n2(i));
  return g.x < 0.045 || g.y < 0.16 ? vec3(0.40, 0.35, 0.29) : k;
}
vec3 look(vec2 fc) {
  vec2 p = (fc - 0.5 * res) / res.y * scale + vec2(0.0, 1.45);
  vec3 ro = vec3(eye.x, 1.6, -eye.y), rd = normalize(vec3(p, 0.0) - ro);
  // pane = (half width, half height, how many, gap between); the panes stand side by side on one sill.
  float hw = pane.x, hh = pane.y, sill = hh > 0.95 ? 0.42 : 0.72, step1 = 2.0 * hw + pane.w, n = pane.z;
  float i = clamp(floor(p.x / step1 + 0.5 * n), 0.0, n - 1.0), cx = (i - 0.5 * (n - 1.0)) * step1;
  vec2 q = vec2(p.x - cx, p.y - sill - hh); float edge = max(abs(q.x) - hw, abs(q.y) - hh);
  if (edge > 0.09) {
    vec3 c = brick(p);
    if (abs(q.x) < hw + 0.16 && q.y < -hh - 0.09 && q.y > -hh - 0.17) c = vec3(0.50, 0.47, 0.42);
    if (abs(q.x) < hw + 0.09 && q.y > hh + 0.09 && q.y < hh + 0.32) { float a = fract(q.x / 0.066); c = a < 0.13 ? vec3(0.40, 0.35, 0.29) : vec3(0.27, 0.10, 0.06); }
    if (p.y < 0.32) c = vec3(0.16, 0.16, 0.16);
    if (p.y < 0.0) { vec2 t = fract(p / vec2(0.3, 0.12)); c = min(t.x, t.y) < 0.04 ? vec3(0.20) : vec3(0.36, 0.35, 0.33); }
    return c * 1.15;
  }
  vec3 frame = vec3(0.84, 0.83, 0.78);
  if (edge > 0.0) return frame * (q.y > hh ? 0.62 : 1.0);
  if (hh > 0.95 && abs(q.y - 0.12) < 0.028) return frame;
  float H = 2.0 * hh + sill + 0.34, D = 4.5, nv = -rd.z * -1.0;
  vec3 o = vec3(p.x + 2.3, p.y, 0.0), r = homeRay(rd);
  HomeTaste T = HomeTaste(taste.x, taste.y, taste.z, taste.w, more.x, more.y, extra.x, extra.y);
  vec3 c = homeDraw(grand, o, r, grand > 0.5 ? H + float(${R.grandRoom.riseM}) : H, grand > 0.5 ? D + float(${R.grandRoom.deepM}) : D, T, seed, scale / res.y);
  c = homeSill(c, o, r, sill, seed, extra.z);
  float cover = more.z; vec3 linen = vec3(0.74, 0.71, 0.64);
  if (cover > 0.5 && cover < 1.5) { float d = hw - abs(q.x); if (d < 0.26 * min(hw, 0.9)) c = linen * (0.72 + 0.28 * sin(q.x * 95.0)); }
  if (cover > 1.5 && q.y > (cover > 2.5 ? -hh : 0.15 * hh)) c = linen * (0.94 + 0.06 * step(0.12, fract(q.y / 0.05)));
  if (q.y > hh - 0.07) c *= 0.6;
  float refl = min(0.92, ${R.reflMin} + ${R.reflGain} * pow(1.0 - nv, 5.0));
  return mix(c, mix(vec3(0.42, 0.38, 0.34), vec3(0.66, 0.76, 0.86), smoothstep(0.0, 0.25, -rd.y * -1.0 + 0.1)), refl);
}
void main() {
  vec3 c = vec3(0.0);
  for (int k = 0; k < 4; k++) c += look(gl_FragCoord.xy + vec2(k == 0 || k == 2 ? -0.25 : 0.25, k < 2 ? -0.25 : 0.25));
  frag = vec4(pow(clamp(c * 0.25, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
const setup = () => {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  for (const u of ['res', 'eye', 'taste', 'pane', 'more', 'extra', 'seed', 'scale', 'grand', 'homeArtReady']) U[u] = gl.getUniformLocation(prog, u);
  gl.uniform4fv(gl.getUniformLocation(prog, 'homePieces'), R.pieces);
  const im = new Image(); im.src = R.art;
  im.decode().then(() => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1f(U.homeArtReady, 1); draw();
  }).catch(() => { /* the drawn shapes stay */ });
};
const PANES = [[0.62, 1.1, 2, 0.34], [1.35, 0.95, 1, 0], [1.1, 0.8, 1, 0], [0.55, 0.85, 1, 0]];
const size = () => { const b = $('view').getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); return [Math.max(2, Math.round(b.width * d)), Math.max(2, Math.round(b.height * d))]; };
const drawHome = r => {
  const [w, h] = size(), c = $('cv'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  gl.viewport(0, 0, w, h); gl.uniform2f(U.res, w, h); gl.uniform2f(U.eye, S.x * (S.near ? 1.6 : 3), S.near ? 2.2 : 5);
  gl.uniform4f(U.taste, r.kind, r.wall, r.cloth, r.wood); gl.uniform3f(U.more, r.lamp, r.back, r.cover); gl.uniform3f(U.extra, r.left ?? 0, r.right ?? 0, r.sill ?? 0); gl.uniform4f(U.pane, ...PANES[r.pane]);
  gl.uniform1f(U.seed, r.seed); gl.uniform1f(U.grand, S.tab === 'grand' ? 1 : 0);
  // The whole window fits a narrow phone picture too.
  const wide = PANES[r.pane][0] * 2 * PANES[r.pane][2] + PANES[r.pane][3] + 0.3;
  gl.uniform1f(U.scale, Math.max(S.near ? 2.35 : 3.3, wide * h / w)); gl.drawArrays(gl.TRIANGLES, 0, 3);
};
let kit, shooting = false, again = false;
const drawShop = async r => {
  if (shooting) { again = true; return; }
  shooting = true; const slow = setTimeout(() => { $('busy').hidden = false; }, 250);
  try {
    kit ??= import('./shops.js'); await kit;
    const [key, , trade] = R.shops[r.kind], W = [3.6, 5.6, 7.6][r.size], D = 4.2, [w, h] = size(), far = S.near ? 2.2 : 4.4;
    const fov = 2 * Math.atan(Math.max(1.35, (W / 2 + 0.2) * h / w) / far) * 180 / Math.PI;
    const url = await window.shoot([{ id: `r${r.seed}`, key, trade, seed: `s${r.seed}`, at: [0, 0], ax: [1, 0], ay: [0, 1], z0: 0, W, D, H: 2.7, tl: 0, tr: 0, sill: 0.35, bays: [[-W / 2 + 0.1, W / 2 - 0.1]] }], { eye: [-S.x * 2.4, D + far, 1.6], at: [-S.x * 0.3, D - 1, 1.3], fov: Math.min(fov, 82) }, [w, h]);
    if (S.tab === 'shop') { $('im').src = url; $('im').hidden = false; }
  } catch (e) { say(`This shop did not load (${e.message}).`); }
  clearTimeout(slow); $('busy').hidden = true; shooting = false;
  if (again) { again = false; if (S.tab === 'shop') drawShop(S.room.shop); }
};
let queued = false;
const draw = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; $('cv').hidden = S.tab === 'shop'; if (S.tab !== 'shop') { $('im').hidden = true; if (prog) drawHome(S.room[S.tab]); } else drawShop(S.room.shop); }); };

// ---- feedback: one document per room, written one at a time
let db = null, me = null, chain = Promise.resolve(), timer;
const say = t => { $('status').textContent = t; };
const blank = () => ({ verdict: '', tags: [], id: '' });
let F = blank();
const words = (tab, r) => tab !== 'shop' ? `${PARTS[tab].kind[1][r.kind]}, ${PARTS[tab].pane[1][r.pane].toLowerCase()}, lamp: ${PARTS[tab].lamp[1][r.lamp].toLowerCase()}` : `${R.shops[r.kind][1]}, ${PARTS.shop.size[1][r.size].toLowerCase()}`;
const store = () => {
  const note = $('note').value.trim();
  if (!F.verdict && !F.tags.length && !note) return;
  if (!db) { say('Not saved: this page has no connection to its storage. Your note is still here.'); return; }
  F.id ||= `${Date.now().toString(36)}-${rnd(1e6).toString(36)}`;
  const id = F.id, room = S.room[S.tab], doc = { tab: S.tab, room: { ...room }, words: words(S.tab, room), shop: S.tab === 'shop' ? R.shops[room.kind][0] : '', verdict: F.verdict, tags: [...F.tags], note, near: S.near, x: Math.round(S.x * 100) / 100, version: R.version, at: new Date().toISOString() };
  say('Saving');
  chain = chain.then(() => db.doc(`feedback/${id}`).set(doc)).then(() => { if (F.id === id) say('Saved.'); }, e => say(`Not saved: ${e.message || e}. Your note is still here.`));
};
const later = () => { clearTimeout(timer); timer = setTimeout(store, 900); };
const flush = () => { clearTimeout(timer); store(); };
const list = docs => {
  $('none').hidden = docs.length > 0; $('list').textContent = '';
  for (const d of docs) {
    const v = d.data(), li = document.createElement('li'), t = document.createElement('span'), b = document.createElement('b'), go = document.createElement('button');
    b.textContent = [{ good: 'Good', nearly: 'Nearly', no: 'No' }[v.verdict], v.words].filter(Boolean).join(': ');
    t.append(b, [(v.tags || []).join(', '), v.note].filter(Boolean).join('. ')); go.textContent = 'Show';
    go.onclick = () => { leave(); S.tab = PARTS[v.tab] ? v.tab : 'home'; S.room[S.tab] = { ...deal(S.tab), ...v.room }; S.x = v.x ?? 0.9; S.near = !!v.near; F = { id: d.id, verdict: v.verdict || '', tags: [...(v.tags || [])] }; $('note').value = v.note || ''; show(); scrollTo({ top: 0 }); };
    li.append(t, go); $('list').append(li);
  }
};

// ---- controls
const leave = () => { if (F.id || F.verdict || F.tags.length || $('note').value.trim()) flush(); };
const fresh = r => { leave(); S.past[S.tab].push(S.room[S.tab]); S.room[S.tab] = r; F = blank(); $('note').value = ''; say(''); show(); };
const show = () => {
  const r = S.room[S.tab];
  for (const t of ['home', 'grand', 'shop']) $(`t-${t}`).setAttribute('aria-pressed', S.tab === t);
  $('name').textContent = words(S.tab, r); $('back').disabled = !S.past[S.tab].length; $('dist').textContent = S.near ? 'Further' : 'Closer';
  for (const b of document.querySelectorAll('.rate button')) b.classList.toggle('on', b.dataset.v === F.verdict);
  $('tags').textContent = '';
  for (const t of TAGS[S.tab]) { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', F.tags.includes(t)); b.onclick = () => { F.tags = F.tags.includes(t) ? F.tags.filter(x => x !== t) : [...F.tags, t]; b.setAttribute('aria-pressed', F.tags.includes(t)); later(); }; $('tags').append(b); }
  $('parts').textContent = '';
  for (const [k, [label, names]] of Object.entries(PARTS[S.tab])) {
    const d = document.createElement('div'), l = document.createElement('label'), s = document.createElement('select'), kl = document.createElement('label'), kb = document.createElement('input');
    d.className = 'part'; l.textContent = label; l.htmlFor = s.id = `p-${k}`; names.forEach((n, i) => s.add(new Option(n, i))); s.value = r[k];
    s.onchange = () => fresh({ ...S.room[S.tab], [k]: +s.value });
    kl.className = 'lock'; kb.type = 'checkbox'; kb.id = `k-${k}`; kb.checked = !!S.keep[S.tab][k]; kb.onchange = () => { S.keep[S.tab][k] = kb.checked; }; kl.append(kb, 'Keep');
    d.append(l, s, kl); $('parts').append(d);
  }
  draw();
};
$('shuffle').onclick = () => fresh(deal(S.tab, S.room[S.tab]));
$('back').onclick = () => { const p = S.past[S.tab].pop(); if (!p) return; leave(); S.room[S.tab] = p; F = blank(); $('note').value = ''; say(''); show(); };
$('dist').onclick = () => { S.near = !S.near; show(); };
for (const t of ['home', 'grand', 'shop']) $(`t-${t}`).onclick = () => { if (S.tab === t) return; leave(); S.tab = t; F = blank(); $('note').value = ''; say(''); show(); };
for (const b of document.querySelectorAll('.rate button')) b.onclick = () => { F.verdict = F.verdict === b.dataset.v ? '' : b.dataset.v; for (const o of document.querySelectorAll('.rate button')) o.classList.toggle('on', o.dataset.v === F.verdict); flush(); };
$('save').onclick = () => { if (!$('note').value.trim() && !F.verdict && !F.tags.length) { say('Write a note first.'); $('note').focus(); } else flush(); };
let drag = null;
$('view').onpointerdown = e => { drag = [e.clientX, S.x]; $('view').setPointerCapture(e.pointerId); $('hint').hidden = true; };
$('view').onpointermove = e => { if (!drag) return; S.x = Math.max(-1.4, Math.min(1.4, drag[1] - (e.clientX - drag[0]) / $('view').clientWidth * 2.4)); draw(); };
$('view').onpointerup = $('view').onpointercancel = () => { drag = null; };
addEventListener('keydown', e => { if (/TEXTAREA|SELECT|INPUT/.test(e.target.tagName)) return; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { S.x = Math.max(-1.4, Math.min(1.4, S.x + (e.key === 'ArrowRight' ? 0.1 : -0.1))); draw(); } else if (e.key === 's') $('shuffle').click(); });
const onSize = new ResizeObserver(() => draw());
const start = d => {
  if (d?.room) { Object.assign(S, d.S); S.keep.grand ??= {}; S.past.grand ??= []; F = d.F; $('note').value = d.note; }
  S.room.home ??= { ...deal('home'), kind: 1, pane: 0, cover: 0 }; S.room.grand ??= { ...deal('grand'), kind: 0, pane: 0, cover: 0 }; S.room.shop ??= deal('shop');
  if (gl) { try { setup(); } catch (e) { say(`The rooms cannot be drawn on this device (${e.message}).`); } } else say('This browser cannot draw the rooms: it has no WebGL 2.');
  show(); onSize.observe($('view'));
};
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ room: true, S, F, note: $('note').value }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
window.claude?.use?.('db').then(x => {
  db = x; if (!db) { say('Feedback cannot be saved here: open the page signed in.'); return; }
  db.collection('feedback').orderBy('at', 'desc').limit(100).onSnapshot(s => list(s.docs), e => say(`Your saved feedback did not load: ${e.message || e}`));
});
}
