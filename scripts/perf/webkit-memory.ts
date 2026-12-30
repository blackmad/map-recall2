// Memory of a ride in WebKitGTK on Linux, as a phone with 2 GB (the typed replacement for the rough
// .cache/webkit-memory/wk2.ts + tl.py + README.md). Serves <root>/public itself, opens /ride in MiniBrowser under
// WebKitWebDriver with the phone answers injected (coarse pointer / hover:none, maxTouchPoints 5, the iPhone
// userAgent) and every WebGL2 upload stubbed out, then samples RssAnon of the WebKitWebProcess every 120 ms: a value
// every 5 s, the peak and its time, per visit. GPU uploads are stubbed, so about 300 MB is software drawing that an
// iPhone does in another process. Needs on the Linux box: apt install webkit2gtk-driver libwebkit2gtk-4.1-0 xvfb
//
//   node --import tsx scripts/perf/webkit-memory.ts --root <checkout> --label <name> [--query 'startHold=0'] [--seconds 30] [--visits 1] [--slot 0]
//   node --import tsx scripts/perf/webkit-memory.ts --root . --pairs 3 --query-a 'startHold=0' --query-b 'startHold=1'   # A B, B A, A B ... fresh browser per run, peaks then whole-MB medians
//   node --import tsx scripts/perf/webkit-memory.ts --root . --heap --ram 2048    # one tl.py heap table per run, from that run's driver log, browser capped at 2048 MB
//   node --import tsx scripts/perf/webkit-memory.ts --root . --finished-ground <folder> --state --smaps --keep --inject 'window.x=1'
//
// All options are named (--help lists them); it works in its own mkdtemp folder, removed at the end unless --keep.
// Xvfb and WebKitWebDriver are waited for (the driver's port must answer within 10 s) and really exited (SIGTERM,
// SIGKILL after 5 s) before the next browser starts; a missing program or one that dies during a run stops with one
// clear line and exit 1 after cleaning up. --smaps writes smaps-<label>-<run or visit>.txt into the current folder.
// One run differs from the next by up to 250 MB: with --pairs under 3 that noise is the difference, so compare at least
// three pairs, or compare heaps (--heap). The pure parts live in webkitMemory.ts beside this file.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execSync, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import type { AddressInfo } from 'node:net';
import { HELP, heapTable, injectScript, median, pairOrder, parseArgs, procRoot, rssAnonMb, safeFileName, type Options } from './webkitMemory.ts';

let opts: Options;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (e) {
  console.error(`webkit-memory: ${e instanceof Error ? e.message : String(e)}`);
  process.exit(2);
}
if (opts.help) {
  console.log(HELP);
  process.exit(0);
}

const T: Record<string, string> = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const INJECT = injectScript(opts.inject);
const STATE_JS = 'const g=window.canalRecallGame,i=window.__canalPerf?.snapshot?.()??{};return [g?.state,g?.vectorMap?._ownGround?.stats?.cellsBuilt,i.models,(window.__errs||[]).slice(0,3)]';
const PROC = procRoot(process.env);

const srv = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url!.replace(/\?.*/, ''));
  const f = opts.finishedGround && p.includes('/finished-ground/') ? p.replace(/.*finished-ground/, opts.finishedGround) : path.join(opts.root, 'public', p === '/ride' ? 'canal-drive/index.html' : p.startsWith('/data/') || p.startsWith('/canal-drive/') ? p : 'canal-drive' + p);
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) return void r.writeHead(404).end();
  let b = fs.readFileSync(f);
  if (p === '/ride') b = Buffer.from(b.toString().replace(/<head[^>]*>/, m => m + INJECT));
  r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream', 'content-length': b.length });
  r.end(b);
});

// Cleanup shared by the normal end and SIGINT/SIGTERM: stop the stand-in processes for real, close the server,
// remove the temporary folder (unless --keep). Runs once.
let live: { xv: ChildProcess; dr: ChildProcess } | null = null;
let tmpDir: string | null = null;
let cleaned = false;

function exited(c: ChildProcess): Promise<void> {
  return new Promise(res => {
    if (c.exitCode !== null || c.signalCode !== null) return res();
    c.once('exit', () => res());
    c.once('close', () => res());
  });
}

/** Every process below `p`, through pgrep; none when it is gone. */
function descendants(p: number): number[] {
  try { return execSync(`pgrep -P ${p}`).toString().trim().split('\n').map(Number).flatMap(x => [x, ...descendants(x)]); } catch { return []; }
}

/** SIGTERM, wait for the 'exit' event of both, SIGKILL after 5 s; then whatever the browser left behind (a page process outlives its driver). */
async function stopProcs(xv: ChildProcess, dr: ChildProcess): Promise<void> {
  const below = dr.pid && dr.exitCode === null ? descendants(dr.pid) : [];
  const both = Promise.all([exited(xv), exited(dr)]);
  xv.kill();
  dr.kill();
  const killer = setTimeout(() => { xv.kill('SIGKILL'); dr.kill('SIGKILL'); }, 5000);
  await both;
  clearTimeout(killer);
  for (const p of below) try { process.kill(p, 'SIGKILL'); } catch { /* already gone */ }
}

async function cleanup(): Promise<void> {
  if (cleaned) return;
  cleaned = true;
  if (live) {
    const p = live;
    live = null;
    await stopProcs(p.xv, p.dr);
  }
  srv.close();
  if (tmpDir) {
    const t = tmpDir;
    tmpDir = null;
    if (opts.keep) console.log(`kept ${t}`);
    else fs.rmSync(t, { recursive: true, force: true });
  }
}
process.on('SIGINT', () => void cleanup().then(() => process.exit(130)));
process.on('SIGTERM', () => void cleanup().then(() => process.exit(143)));

type Call = (m: string, u: string, b?: unknown) => Promise<unknown>;
interface Rig { call: Call; S: string; js: (x: string) => Promise<unknown>; web: () => number[] }

/**
 * One browser on this slot: Xvfb + WebKitWebDriver + a session, `run` inside, then the session closed and both
 * processes really exited (so the next browser can take the display and the port). A missing program, or one that
 * exits by itself during the run, rejects with one clear line.
 */
async function withBrowser<T>(tag: string, port: number, run: (rig: Rig) => Promise<T>): Promise<T> {
  const N = opts.slot, disp = 90 + N, wd = 5500 + N;
  const home = path.join(tmpDir!, 'home' + N);
  const env: NodeJS.ProcessEnv = { ...process.env, DISPLAY: ':' + disp, LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_COMPOSITING_MODE: '', HOME: home, no_proxy: '127.0.0.1', NO_PROXY: '127.0.0.1' };
  if (opts.heap) env.JSC_logGC = '1';
  if (opts.ramMb != null) env.JSC_forceRAMSize = String(opts.ramMb * 1024 * 1024);
  fs.mkdirSync(home, { recursive: true });
  const gcFd = fs.openSync(path.join(tmpDir!, 'gc-' + tag + '.log'), 'w');
  const gcerrFd = fs.openSync(path.join(tmpDir!, 'gcerr-' + tag + '.log'), 'w');
  const xv = spawn('Xvfb', [':' + disp, '-screen', '0', '1280x1024x24'], { stdio: 'ignore' });
  const dr = spawn('WebKitWebDriver', ['--port=' + wd], { env, stdio: ['ignore', gcFd, 'pipe'] });
  // WebKit's collector lines carry no time: each gets `@<seconds since the browser started>` in front, which heapTable reads.
  const started = Date.now();
  const stamped = new Promise<void>(res => createInterface({ input: dr.stderr! }).on('line', l => fs.writeSync(gcerrFd, `@${((Date.now() - started) / 1000).toFixed(2)} ${l}\n`)).on('close', () => res()));
  live = { xv, dr };
  let stopping = false;
  const problem = new Promise<never>((_, reject) => {
    const fail = (msg: string) => { if (!stopping) { stopping = true; reject(new Error(msg)); } };
    xv.on('error', () => fail('cannot start Xvfb (not installed or not in PATH) — install with: apt install webkit2gtk-driver libwebkit2gtk-4.1-0 xvfb'));
    dr.on('error', () => fail('cannot start WebKitWebDriver (not installed or not in PATH) — install with: apt install webkit2gtk-driver libwebkit2gtk-4.1-0 xvfb'));
    xv.on('exit', (c, s) => { if (!stopping) fail(`Xvfb exited by itself during the run (code ${c}, signal ${s})`); });
    dr.on('exit', (c, s) => { if (!stopping) fail(`WebKitWebDriver exited by itself during the run (code ${c}, signal ${s})`); });
  });
  const state: { call?: Call; S?: string } = {};
  try {
    const work = (async (): Promise<T> => {
      const bootWaitMs = Number(process.env.WEBKIT_MEMORY_BOOT_WAIT_MS ?? 1200);
      if (bootWaitMs > 0) await new Promise(k => setTimeout(k, bootWaitMs));
      const pollMs = Math.min(200, Math.max(15, bootWaitMs || 15));
      const deadline = Date.now() + 10_000;
      let up = false;
      while (Date.now() < deadline) {
        up = await fetch(`http://127.0.0.1:${wd}/status`).then(r => r.ok).catch(() => false);
        if (up) break;
        await new Promise(k => setTimeout(k, pollMs));
      }
      if (!up) throw new Error(`WebKitWebDriver did not answer on port ${wd} within 10 s`);
      const call: Call = async (m, u, b) => { const r = await fetch(`http://127.0.0.1:${wd}${u}`, { method: m, body: b !== undefined ? JSON.stringify(b) : undefined }); return (await r.json() as { value: unknown }).value; };
      const s = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation'] } } } }) as { sessionId?: string };
      if (!s.sessionId) throw new Error(`WebKitWebDriver gave no browser session: ${JSON.stringify(s)}`);
      const S = '/session/' + s.sessionId;
      state.call = call;
      state.S = S;
      const js = (x: string) => Promise.race([call('POST', S + '/execute/sync', { script: x, args: [] }).catch(() => null), new Promise(k => setTimeout(() => k('busy'), 700))]);
      await call('POST', S + '/window/rect', { width: 393, height: 852 });
      await call('POST', S + '/timeouts', { pageLoad: 300, script: 5000 });
      const web = () => descendants(dr.pid!).filter(p => { try { return /WebKitWebPro/.test(fs.readFileSync(`${PROC}/${p}/comm`, 'utf8')); } catch { return false; } });
      return await run({ call, S, js, web });
    })();
    return await Promise.race([work, problem]);
  } finally {
    stopping = true;
    const pages = dr.pid && dr.exitCode === null ? descendants(dr.pid) : [];
    if (state.call && state.S) await state.call('DELETE', state.S).catch(() => {});
    // The page process can lose its parent while the session closes, so the list is taken before that.
    await stopProcs(xv, dr);
    for (const p of pages) try { process.kill(p, 'SIGKILL'); } catch { /* already gone */ }
    live = null;
    await Promise.race([stamped, new Promise(k => setTimeout(k, 1000))]);
    fs.closeSync(gcFd);
    fs.closeSync(gcerrFd);
  }
}

/** One visit: navigate, sample RssAnon every 120 ms for --seconds, return the peak in MB. */
async function oneVisit(rig: Rig, port: number, label: string, runId: string, query: string, v: number): Promise<number> {
  const rss = (p: number) => { try { return rssAnonMb(fs.readFileSync(`${PROC}/${p}/status`, 'utf8')) ?? 0; } catch { return 0; } };
  const t0 = Date.now();
  void rig.call('POST', rig.S + '/url', { url: `http://127.0.0.1:${port}/ride?ride=free&travel=car&at=52.37437,4.88373,180&v=${v}${query ? '&' + query : ''}` }).catch(() => {});
  let peak = 0, at = 0, last = 0, seen = false;
  const out: string[] = [];
  const sampleMs = Math.min(120, Math.max(20, Math.round(opts.seconds * 400)));
  while (Date.now() - t0 < opts.seconds * 1000) {
    const w = rig.web();
    if (w.length) seen = true;
    const m = Math.max(0, ...w.map(rss)), t = (Date.now() - t0) / 1000;
    if (m > peak) { peak = m; at = t; }
    if (t - last >= 5) {
      last = t;
      out.push(`${t.toFixed(0)}s ${Math.round(m)}${opts.state ? ' ' + JSON.stringify(await rig.js(STATE_JS)) : ''}`);
    }
    await new Promise(k => setTimeout(k, sampleMs));
  }
  if (!seen) throw new Error(`no WebKitWebProcess was seen during ${label} ${runId} — nothing was measured`);
  if (opts.smaps) {
    const file = `smaps-${safeFileName(label)}-${safeFileName(runId)}.txt`;
    fs.writeFileSync(file, fs.readFileSync(`${PROC}/${rig.web()[0]}/smaps`));
    console.log(`smaps: ${path.resolve(file)}`);
  }
  console.log(`== ${label} ${runId}: peak ${Math.round(peak)} at ${at.toFixed(0)}s [pids ${rig.web()}] | ${out.join(' | ')}`);
  return peak;
}

async function main(): Promise<void> {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'webkit-memory-'));
  tmpDir = tmp;
  try {
    await new Promise<void>(k => srv.listen(0, () => k()));
    const port = (srv.address() as AddressInfo).port;
    const tags: string[] = [];
    if (opts.pairs !== null) {
      const peaksA: number[] = [], peaksB: number[] = [], order = pairOrder(opts.pairs);
      for (const [i, which] of order.entries()) {
        const query = which === 'A' ? opts.queryA! : opts.queryB!;
        const runId = `run ${i + 1} ${which}`, tag = `run${i + 1}${which}`;
        tags.push(tag);
        const peak = await withBrowser(tag, port, rig => oneVisit(rig, port, opts.label, runId, query, 0));
        (which === 'A' ? peaksA : peaksB).push(peak);
        console.log(`peak ${which} ${runId}: ${Math.round(peak)} MB`);
      }
      const medA = median(peaksA) ?? 0, medB = median(peaksB) ?? 0;
      console.log(`peaks A: ${peaksA.map(x => Math.round(x)).join(', ')}`);
      console.log(`peaks B: ${peaksB.map(x => Math.round(x)).join(', ')}`);
      console.log(`median A ${Math.round(medA)} MB, median B ${Math.round(medB)} MB, difference (B - A) ${Math.round(medB - medA)} MB`);
      if (opts.pairs < 3) console.log('warning: one run differs from the next by up to 250 MB; with fewer than 3 pairs that noise is the difference — compare at least three pairs, or compare heaps (--heap)');
    } else {
      const tag = `slot${opts.slot}`;
      tags.push(tag);
      await withBrowser(tag, port, async rig => {
        for (let v = 0; v < opts.visits; v++) await oneVisit(rig, port, opts.label, `visit ${v + 1}`, opts.query, v);
      });
    }
    if (opts.heap) for (const tag of tags) {
      console.log(`== heap ${opts.label} ${tag}`);
      console.log(heapTable(fs.readFileSync(path.join(tmp, 'gcerr-' + tag + '.log'), 'utf8')));
    }
  } finally {
    await cleanup();
  }
}

main().then(() => process.exit(0), e => { console.error(e instanceof Error ? e.message : String(e)); process.exit(1); });
