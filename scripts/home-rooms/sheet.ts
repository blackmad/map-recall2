/**
 * Stills of the made-up home rooms without the page or the game, in seconds:
 *   node --import tsx scripts/home-rooms/sheet.ts [out dir] [view,view] — a view is home|grand:kind[:seed[:sill]]
 * `kind` and `sill` are the numbers of HOME_TASTE / GRAND_TASTE and HOME_SILL. `TASTE=wall,cloth,wood,lamp,back,left,right` and
 * `EYE=x,back` (metres along the front and before it) change what is drawn; the whole room is shown, without the wall around the pane.
 */
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { HOME_ART } from '../../src/canalRecall/look/homeArt.js';
import { HOME_PIECES } from '../../src/canalRecall/look/homeFurniture.js';
import { HOME_ROOM_GLSL } from '../../src/canalRecall/look/homeRooms.js';

const out = process.argv[2] ?? 'artifacts/home-rooms/sheet', views = (process.argv[3] ?? 'home:0,grand:0').split(',');
fs.mkdirSync(out, { recursive: true });
const art = `data:image/webp;base64,${fs.readFileSync(path.join('public/canal-drive', HOME_ART.file)).toString('base64')}`;
const [ex, ez] = (process.env.EYE ?? '0,1.9').split(',').map(Number);
const FS = `#version 300 es
precision highp float; out vec4 frag;
uniform vec4 A, B; uniform vec3 V; uniform float grand;
${HOME_ROOM_GLSL}
void main() {
  vec3 sum = vec3(0.0);
  for (int k = 0; k < 4; k++) {
    vec2 p = (gl_FragCoord.xy + vec2(k % 2 == 0 ? -0.25 : 0.25, k < 2 ? -0.25 : 0.25) - vec2(480.0, 320.0)) / 640.0 * 2.75 + vec2(0.0, 1.45);
    vec3 rd = homeRay(normalize(vec3(p, 0.0) - vec3(${ex.toFixed(3)}, 1.6, ${(-ez).toFixed(3)}))), o = vec3(p.x + 2.3, p.y, 0.0);
    vec3 c = homeDraw(grand, o, rd, grand > 0.5 ? 3.2 : 2.8, grand > 0.5 ? 5.1 : 4.5, HomeTaste(A.x, A.y, A.z, A.w, B.x, B.y, B.z, B.w), V.x, 0.0043);
    sum += homeSill(c, o, rd, 0.42, V.x, V.y);
  }
  frag = vec4(pow(clamp(sum * 0.25 * 1.15, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
const browser = await chromium.launch({ executablePath: process.env.PW_CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
const page = await browser.newPage();
await page.setContent('<canvas id="c" width="960" height="640"></canvas>');
await page.evaluate('window.__name = f => f'); // tsx names functions through a helper the page lacks
await page.evaluate(async ([fsText, pieces, src]) => {
  const gl = (document.getElementById('c') as HTMLCanvasElement).getContext('webgl2', { preserveDrawingBuffer: true })!;
  const sh = (t: number, s: string) => { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) ?? 'shader'); return x; };
  const p = gl.createProgram()!; gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fsText as string)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(p, n); gl.uniform4fv(u('homePieces'), pieces as number[]);
  const im = new Image(); im.src = src as string; await im.decode(); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1f(u('homeArtReady'), 1);
  (window as unknown as { shot: (g: number, a: number[], b: number[], v: number[]) => string }).shot = (g, a, b, v) => { gl.uniform1f(u('grand'), g); gl.uniform4fv(u('A'), a); gl.uniform4fv(u('B'), b); gl.uniform3fv(u('V'), v); gl.drawArrays(gl.TRIANGLES, 0, 3); return (gl.canvas as HTMLCanvasElement).toDataURL('image/png'); };
}, [FS, [...HOME_PIECES], art] as const);
for (const v of views) {
  const [tab, kind, seed = '0.31', sill = '0'] = v.split(':'), [wall, cloth, wood, lamp, back, left, right] = (process.env.TASTE ?? `${Number(kind) % 6},${(Number(kind) + 1) % 6},${Number(kind) % 4},${Number(kind) % 5},0,0,0`).split(',').map(Number);
  const t0 = Date.now(), url = await page.evaluate(([g, a, b, w]) => (window as unknown as { shot: (...q: unknown[]) => string }).shot(g, a, b, w), [tab === 'grand' ? 1 : 0, [Number(kind), wall, cloth, wood], [lamp, back, left, right], [Number(seed), Number(sill), 0]] as const);
  if (v === views[0]) console.log(`first still ${Date.now() - t0} ms, shader prepared in it`);
  fs.writeFileSync(path.join(out, `${v.replaceAll(':', '-')}.png`), Buffer.from(url.split(',')[1], 'base64'));
}
await browser.close();
