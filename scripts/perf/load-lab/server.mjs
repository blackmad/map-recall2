// A stand-in for the deployed site with a known link speed (thread "Make the city load faster", 2026-12-22).
// Serves this checkout as the site lays it out (/ride = canal-drive/index.html, /data = public/data) over HTTP/2 with
// brotli for the types Cloudflare compresses, and shapes EVERY response through one link: `--mbps` shared fairly by
// the open responses and `--rtt` before the first byte. Browser-side throttling (CDP) misses requests made in workers,
// which is most of ours. GET /__log returns every request since the last /__reset, workers' included.
//
//   node scripts/perf/load-lab/server.mjs --port 4871 [--mbps 50] [--rtt 30] [--root <checkout>] [--glb-raw]
import http2 from 'node:http2';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const port = Number(opt('port', '4871')), root = path.resolve(opt('root', path.join(import.meta.dirname, '../../..')));
let mbps = Number(opt('mbps', '50')), rtt = Number(opt('rtt', '30'));
const glbRaw = argv.includes('--glb-raw');

const lab = path.join(os.tmpdir(), 'load-lab');
fs.mkdirSync(path.join(lab, 'br'), { recursive: true });
const certFile = path.join(lab, 'cert.pem'), keyFile = path.join(lab, 'key.pem');
if (!fs.existsSync(certFile)) execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '365', '-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1', '-keyout', keyFile, '-out', certFile], { stdio: 'ignore' });

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.geojson': 'application/geo+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
const COMPRESS = new Set(['.html', '.js', '.mjs', '.css', '.json', '.geojson', '.svg', '.wasm', ...(glbRaw ? [] : ['.glb'])]);
const memo = new Map();
function load(file) {
  const st = fs.statSync(file), key = `${file}:${st.mtimeMs}:${st.size}`;
  const hit = memo.get(file); if (hit?.key === key) return hit;
  const raw = fs.readFileSync(file), ext = path.extname(file);
  const sha = crypto.createHash('sha1').update(raw).digest('hex');
  let body = raw, enc = null;
  if (COMPRESS.has(ext)) {
    const br = path.join(lab, 'br', sha);
    if (!fs.existsSync(br)) fs.writeFileSync(br, zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }));
    body = fs.readFileSync(br); enc = 'br';
  }
  const v = { key, body, enc, etag: `"${sha}"`, raw: raw.length, type: TYPES[ext] || 'application/octet-stream' };
  memo.set(file, v); return v;
}
const resolveFile = p => {
  const rel = p === '/' ? '/landing.html' : p === '/ride' ? '/index.html' : p;
  const f = rel.startsWith('/data/') ? path.join(root, 'public', rel) : path.join(root, 'public/canal-drive', rel);
  return path.normalize(f).startsWith(path.join(root, 'public')) && fs.existsSync(f) && fs.statSync(f).isFile() ? f : null;
};

// One link: every tick hands the tick's bytes out in rounds of CHUNK over the open responses.
const CHUNK = 8192; let active = [], credit = 0, last = performance.now();
setInterval(() => {
  const now = performance.now(), perMs = mbps * 1e6 / 8 / 1000;
  credit = Math.min(credit + (now - last) * perMs, perMs * 50 + CHUNK); last = now;
  if (!active.length) { credit = Math.min(credit, perMs * 5); return; }
  while (active.length && credit > 0) {
    for (const r of [...active]) {
      if (credit <= 0) break;
      const n = Math.min(CHUNK, r.body.length - r.at);
      if (!r.res.destroyed) r.res.write(r.body.subarray(r.at, r.at + n));
      r.at += n; credit -= n;
      if (r.at >= r.body.length || r.res.destroyed) { r.done(); active = active.filter(x => x !== r); }
    }
    if (active.length) active.push(active.shift());
  }
}, 2);

let log = [], t0 = performance.now();
const server = http2.createSecureServer({ cert: fs.readFileSync(certFile), key: fs.readFileSync(keyFile), allowHTTP1: true }, (req, res) => {
  const u = new URL(req.url, 'https://x'), p = decodeURIComponent(u.pathname);
  if (p === '/__log') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(log)); return; }
  if (p === '/__reset') { log = []; t0 = performance.now(); if (u.searchParams.has('mbps')) mbps = Number(u.searchParams.get('mbps')); if (u.searchParams.has('rtt')) rtt = Number(u.searchParams.get('rtt')); res.writeHead(200); res.end('ok'); return; }
  const e = { url: req.url, at: Math.round(performance.now() - t0), end: null, bytes: 0, raw: 0, status: 200 }; log.push(e);
  setTimeout(() => {
    try {
      const f = resolveFile(p);
      if (!f) { e.status = 404; e.end = Math.round(performance.now() - t0); res.writeHead(404, { 'content-type': 'text/html' }); res.end('not found'); return; }
      const v = load(f), immutable = /-h[0-9a-f]{10}/.test(p);
      const head = { etag: v.etag, 'cache-control': immutable ? 'public, max-age=31536000, immutable' : /^\/(models|data|room-kit)\//.test(p) ? 'public, max-age=600' : 'public, max-age=0, must-revalidate' };
      if (req.headers['if-none-match'] === v.etag) { e.status = 304; e.end = Math.round(performance.now() - t0); res.writeHead(304, head); res.end(); return; }
      e.bytes = v.body.length; e.raw = v.raw;
      res.writeHead(200, { ...head, 'content-type': v.type, 'content-length': v.body.length, ...(v.enc ? { 'content-encoding': v.enc } : {}) });
      if (req.method === 'HEAD') { e.end = e.at; res.end(); return; }
      active.push({ res, body: v.body, at: 0, done: () => { e.end = Math.round(performance.now() - t0); res.end(); } });
    } catch (err) { console.error(p, err.message); try { res.writeHead(500); res.end(); } catch { /* sent */ } }
  }, rtt);
});
server.on('sessionError', () => {});
const spki = execFileSync('bash', ['-c', `openssl x509 -in ${certFile} -pubkey -noout | openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64`]).toString().trim();
server.listen(port, '127.0.0.1', () => { fs.writeFileSync(path.join(lab, 'spki'), spki); console.log(`load-lab https://127.0.0.1:${port} root=${root} mbps=${mbps} rtt=${rtt}`); });
