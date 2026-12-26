// node bench.mjs <map-recall2 checkout> [functions to leave out, a+b c]: how long the graphics card takes to prepare and to draw the window rooms, old.glsl (main) against new.glsl. About a minute.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path';
const { chromium } = createRequire(path.resolve(process.argv[2], 'package.json'))('playwright');
const mac = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', quick = !!process.env.QUICK;
const cut = (g, n) => { const m = new RegExp('^(void|bool|vec3|float) ' + n + '\\(', 'm').exec(g), a = g.indexOf('{', m.index), eol = g.indexOf('\n', a), one = eol - a > 2 && g[eol - 1] === '}'; return g.slice(0, a) + { void: '{ }', bool: '{ return false; }', vec3: '{ return vec3(0.5); }', float: '{ return 0.5; }' }[m[1]] + g.slice(one ? eol : g.indexOf('\n}', a) + 2); };
const G = Object.fromEntries(['old', 'first', 'table', 'uniform', 'final'].map(k => [k, fs.readFileSync(path.join(import.meta.dirname, k + '.glsl'), 'utf8')]));
for (const n of process.argv.slice(3)) G['final without ' + n] = n.split('+').reduce(cut, G.final);
const U = Object.fromEntries(['uniform', 'final'].map(k => [k, JSON.parse(fs.readFileSync(path.join(import.meta.dirname, k + '.json'), 'utf8'))]));
const b = await chromium.launch({ headless: true, executablePath: process.env.PW_CHROME || (fs.existsSync(mac) ? mac : undefined), args: fs.existsSync(mac) ? ['--use-angle=metal', '--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); await p.goto('about:blank');
console.log(JSON.stringify(await p.evaluate(([G, quick, U]) => {
  const W = quick ? 160 : 1600, H = quick ? 100 : 1000, cv = document.createElement('canvas'), gl = cv.getContext('webgl2'); cv.width = W; cv.height = H; gl.viewport(0, 0, W, H);
  const px = new Uint8Array(4), done = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px), med = a => +a.sort((x, y) => x - y)[a.length >> 1].toFixed(3);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  // Forty windows on the screen, each another house; k makes every program a new one, so nothing comes from a cache.
  const make = (g, k) => { const s = (t, x) => { const o = gl.createShader(t); gl.shaderSource(o, x); gl.compileShader(o); return o; }, r = gl.createProgram();
    gl.attachShader(r, s(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
    gl.attachShader(r, s(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;out vec4 f;uniform float grand,go;${g}
void main(){vec2 q=gl_FragCoord.xy/vec2(${W / 8}.0,${H / 5}.0),i=floor(q),e=(fract(q)-0.5)*vec2(2.6,2.0);vec3 rd=normalize(vec3(e.x*0.4+0.3,e.y*0.5,1.0));
f=vec4(cityHomeRoom(e.x+3.0,e.y,1.0,rd,fract((i.x+i.y*8.0+go)*0.6180+${k}),0.004,grand)*0.01,1.0);}`));
    gl.linkProgram(r); if (!gl.getProgramParameter(r, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(r) || 'link'); return r; };
  const K = Object.keys(G), D = K.slice(0, 5), R = {}, P = {}; for (const k of K) R[k] = { prepare: [], ordinary: [], grand: [] };
  const base = Math.random().toFixed(5);
  for (let n = 0; n < (quick ? 1 : 5); n++) for (const k of n % 2 ? K : [...K].reverse()) { const t = performance.now(); P[k] = make(G[k], `${(+base + n * 0.001).toFixed(6)}`); gl.useProgram(P[k]); { const u = gl.getUniformLocation(P[k], 'HOME_PIECES'); if (u) gl.uniform4fv(u, U[k] ?? U.final); } gl.drawArrays(gl.TRIANGLES, 0, 3); done(); R[k].prepare.push(performance.now() - t); }
  const N = quick ? 2 : 30;
  for (let n = 0; n < (quick ? 1 : 12); n++) for (const k of n % 2 ? D : [...D].reverse()) for (const w of ['ordinary', 'grand']) {
    gl.useProgram(P[k]); gl.uniform1f(gl.getUniformLocation(P[k], 'grand'), w === 'grand' ? 1 : 0); const u = gl.getUniformLocation(P[k], 'go'); gl.clear(gl.COLOR_BUFFER_BIT); done();
    const t = performance.now(); for (let i = 0; i < N; i++) { gl.uniform1f(u, i * 40); gl.drawArrays(gl.TRIANGLES, 0, 3); } done(); R[k][w].push((performance.now() - t) / N); }
  const info = gl.getExtension('WEBGL_debug_renderer_info'), o = { card: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) };
  for (const k in R) o[k] = Object.fromEntries(Object.entries(R[k]).filter(e => e[1].length).map(([w, a]) => [w + 'Ms', med(a)])); return o;
}, [G, quick, U]), null, 1)); await b.close();
