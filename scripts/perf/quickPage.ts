// What the quick checks share (quick-counts.ts, pop-in.ts): the game served from a checkout, a browser that draws in
// software, and a page with the date and the dice fixed.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info'];
export const CHROME = [process.env.PW_CHROME, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/opt/pw-browsers/chromium'].find(p => p && fs.existsSync(p));

const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
/** The built game of a checkout, as the site serves it. */
export const gameServer = (root: string) => http.createServer((req, res) => {
  const p = decodeURIComponent((req.url ?? '/').replace(/\?.*/, ''));
  const rel = p === '/ride' ? 'canal-drive/index.html' : p.startsWith('/data/') || p.startsWith('/canal-drive/') ? p.slice(1) : `canal-drive${p}`;
  const f = path.join(root, 'public', path.normalize(rel));
  if (!f.startsWith(path.join(root, 'public')) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] ?? 'application/octet-stream', 'content-length': fs.statSync(f).size });
  fs.createReadStream(f).pipe(res);
});

/** Runs in the page before the game, after no-draw.js: the date and the dice are fixed, shader links are told apart. */
export const init = () => {
  const P = WebGL2RenderingContext.prototype as any;
  // A program linked while three.js is drawing stalls that frame; one linked ahead of its first draw does not.
  const links = (window as any).__links = { ahead: 0, inFrame: 0, late: new Map<WebGLProgram, number>() }, link = P.linkProgram;
  P.linkProgram = function (p: WebGLProgram) {
    const lim = (Error as any).stackTraceLimit; (Error as any).stackTraceLimit = 60;
    const inFrame = /renderBufferDirect/.test(new Error().stack ?? ''); (Error as any).stackTraceLimit = lim;
    if (inFrame) { links.inFrame++; links.late.set(p, Math.round(performance.now())); } else links.ahead++;
    return link.call(this, p);
  };
  let seed = 0x5eed1234; Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
  const Real = Date, start = performance.now(), base = Date.UTC(2026, 5, 18, 10), now = () => Math.floor(base + performance.now() - start);
  const Shifted: any = function (...a: any[]) { return new.target ? (a.length ? new (Real as any)(...a) : new Real(now())) : new Real(now()).toString(); };
  Object.setPrototypeOf(Shifted, Real); Shifted.prototype = Real.prototype; Shifted.now = now; (window as any).Date = Shifted;
  const long: number[][] = (window as any).__long = [];
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch { /* no long tasks */ }
};
