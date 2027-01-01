// Runs scripts/perf/webkit-memory.ts itself (node:child_process, process.execPath with --import tsx) against
// stand-in programs, end to end. In a temporary folder the test writes two small node programs named Xvfb and
// WebKitWebDriver (first line #! plus process.execPath, mode 755) and puts that folder first in PATH; TMPDIR, the
// working folder and WEBKIT_MEMORY_PROC point at folders of the test. The stand-ins log their start and end with
// their pids, Xvfb holds a lock file for its display ("taken" + exit 1 when it is there already), the driver
// answers the WebDriver protocol on --port=, starts a child process (the fake WebKitWebProcess) whose comm/status/
// smaps appear under WEBKIT_MEMORY_PROC with a different RssAnon per run, ends it on DELETE and on SIGTERM, and
// writes two unstamped GC collector lines to stderr. Xvfb needs 60 ms and the driver 180 ms to close after
// SIGTERM (configurable via STANDIN_XVFB_CLOSE_MS / STANDIN_DRIVER_CLOSE_MS, keeping Driver > Xvfb), so a stop
// that waits for the Xvfb only lets the driver of the previous browser outlive the start of
// the next one. Within each --pairs case all four browsers share one display and port; distinct cases take distinct
// slots so the suite runs concurrently; after every case no webkit-memory-
// folder is left in TMPDIR and no stand-in process is alive (their pids are in the log, checked with
// process.kill(pid, 0)).
import test, { after, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(HERE, 'webkit-memory.ts');
/** tsx resolved from this package, so the script can run with the test folder as its working folder. */
const TSX = createRequire(import.meta.url).resolve('tsx');
const SYSTEM_PATH = ['/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin'].join(':');

/** Stand-in Xvfb: logs start/end, holds .X<display>-lock in TMPDIR ("taken" + exit 1 when taken), 60 ms to close. */
const XVFB = `#!${process.execPath}
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const line = s => fs.appendFileSync(process.env.STANDIN_LOG, s + '\\n');
const disp = process.argv[2];
const lock = path.join(os.tmpdir(), '.X' + disp.slice(1) + '-lock');
const closeMs = Number(process.env.STANDIN_XVFB_CLOSE_MS || 60);
line('start xvfb ' + process.pid + ' ' + disp);
if (fs.existsSync(lock)) { line('taken ' + process.pid); process.exit(1); }
fs.writeFileSync(lock, String(process.pid));
process.on('SIGTERM', () => setTimeout(() => {
  line('end xvfb ' + process.pid);
  try { fs.unlinkSync(lock); } catch (e) {}
  process.exit(0);
}, closeMs));
setInterval(() => {}, 1000);
`;

/**
 * Stand-in WebKitWebDriver: answers every request with {"value": ...} ({"sessionId":"s"} for POST /session),
 * starts a child process and writes <proc>/<pid>/{comm,status,smaps} for it (RssAnon different per run, counted
 * in <proc>/count), ends the child on DELETE and on SIGTERM (not when STANDIN_STUBBORN), writes two unstamped GC
 * collector lines to stderr, 180 ms to close after SIGTERM (> Xvfb's 60 ms). STANDIN_NO_SESSION answers /session
 * without a sessionId, STANDIN_NO_WEB starts no child.
 */
const DRIVER = `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path'), http = require('node:http'), cp = require('node:child_process');
const line = s => fs.appendFileSync(process.env.STANDIN_LOG, s + '\\n');
const proc = process.env.WEBKIT_MEMORY_PROC;
const port = Number(process.argv[2].split('=')[1]);
const closeMs = Number(process.env.STANDIN_DRIVER_CLOSE_MS || 180);
let run = 0;
try { run = Number(fs.readFileSync(path.join(proc, 'count'), 'utf8')); } catch (e) {}
fs.writeFileSync(path.join(proc, 'count'), String(run + 1));
const MB = [50, 90, 130, 310][run] || 500;
const kb1 = 10240 * (run + 1), kb2 = 20480 * (run + 1) + 512;
line('start driver ' + process.pid + ' ' + port);
let child = null;
http.createServer((q, r) => {
  let body = '';
  q.on('data', c => body += c);
  q.on('end', () => {
    const send = v => { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ value: v })); };
    if (q.method === 'POST' && q.url === '/session') {
      if (process.env.STANDIN_NO_SESSION) return send({});
      if (!process.env.STANDIN_NO_WEB) {
        child = process.env.STANDIN_STUBBORN
          ? cp.spawn(process.execPath, ['-e', 'process.on("SIGTERM", function () {}); setInterval(function () {}, 1000)'])
          : cp.spawn('sleep', ['300']);
        const d = path.join(proc, String(child.pid));
        fs.mkdirSync(d, { recursive: true });
        fs.writeFileSync(path.join(d, 'comm'), 'WebKitWebProces\\n');
        fs.writeFileSync(path.join(d, 'status'), 'Name:\\tWebKitWebProcess\\nRssAnon:\\t  ' + MB * 1024 + ' kB\\n');
        fs.writeFileSync(path.join(d, 'smaps'), 'stand-in smaps text\\n');
        line('child ' + process.pid + ' ' + child.pid);
        process.stderr.write('[GC<0x1>: START M ' + kb1 + 'kb => ' + (kb1 + 100) + 'kb\\n');
        process.stderr.write('[GC<0x1>: START M ' + kb2 + 'kb => ' + (kb2 + 100) + 'kb\\n');
        process.stderr.end();
      }
      return send({ sessionId: 's' });
    }
    if (q.method === 'DELETE') { if (child && !process.env.STANDIN_STUBBORN) child.kill(); return send(null); }
    send(null);
  });
}).listen(port, '127.0.0.1');
process.on('SIGTERM', () => setTimeout(() => {
  if (child && !process.env.STANDIN_STUBBORN) { try { child.kill(); } catch (e) {} }
  line('end driver ' + process.pid);
  process.exit(0);
}, closeMs));
`;

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'webkit-memory-run-'));
after(() => fs.rmSync(ROOT, { recursive: true, force: true }));

/** bin folders for PATH: both stand-ins, only the driver, only Xvfb. */
const BINS: Record<string, string> = {};
for (const [name, programs] of Object.entries({ both: ['Xvfb', 'WebKitWebDriver'], driver: ['WebKitWebDriver'], xvfb: ['Xvfb'] })) {
  const dir = path.join(ROOT, 'bin', name);
  fs.mkdirSync(dir, { recursive: true });
  for (const p of programs) {
    const f = path.join(dir, p);
    fs.writeFileSync(f, p === 'Xvfb' ? XVFB : DRIVER);
    fs.chmodSync(f, 0o755);
  }
  fs.symlinkSync('/usr/bin/pgrep', path.join(dir, 'pgrep')); // the script needs it, and case 4 runs without the system folders
  BINS[name] = dir;
}

interface Run { status: number | null; signal: string | null; stdout: string; stderr: string; }

/** One case folder: TMPDIR, the made-up proc folder, the working folder and the stand-in log live in it. */
function newCase(name: string): string {
  const c = path.join(ROOT, name);
  fs.mkdirSync(path.join(c, 'proc'), { recursive: true });
  fs.mkdirSync(path.join(c, 'cwd'), { recursive: true });
  return c;
}

function scriptEnv(c: string, bin: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    ...process.env,
    PATH: [bin, path.dirname(process.execPath), SYSTEM_PATH].join(':'),
    TMPDIR: c,
    WEBKIT_MEMORY_PROC: path.join(c, 'proc'),
    WEBKIT_MEMORY_BOOT_WAIT_MS: '10',
    STANDIN_LOG: path.join(c, 'log.txt'),
    ...extra,
  };
}

/** Run webkit-memory.ts with --seconds 0.2 in the case's working folder; bin picks the PATH stand-ins. */
function runScript(c: string, slot: number, args: string[], bin = BINS.both, extra: Record<string, string> = {}): Promise<Run> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', TSX, SCRIPT, '--root', '.', '--slot', String(slot), '--seconds', '0.2', ...args],
      { cwd: path.join(c, 'cwd'), env: scriptEnv(c, bin, extra) });
    const out: Buffer[] = [], err: Buffer[] = [];
    const timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error('webkit-memory timed out')); }, 45000);
    child.on('error', e => { clearTimeout(timer); reject(e); });
    child.stdout.on('data', (d: Buffer) => out.push(d));
    child.stderr.on('data', (d: Buffer) => err.push(d));
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      resolve({ status, signal, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') });
    });
  });
}

function logLines(c: string): string[] {
  try { return fs.readFileSync(path.join(c, 'log.txt'), 'utf8').split('\n').filter(Boolean); } catch { return []; }
}

/** Every stand-in pid the log names (the browsers and their child processes). */
function loggedPids(c: string): number[] {
  const pids: number[] = [];
  for (const l of logLines(c)) {
    let m = /^start \w+ (\d+)/.exec(l);
    if (m) pids.push(Number(m[1]));
    m = /^child \d+ (\d+)/.exec(l);
    if (m) pids.push(Number(m[1]));
  }
  return pids;
}

/** After a case: no webkit-memory- folder left in TMPDIR, and every logged pid is gone (process.kill(pid, 0)). */
async function assertClean(c: string): Promise<void> {
  assert.deepEqual(fs.readdirSync(c).filter(f => f.startsWith('webkit-memory-')), [], 'a webkit-memory- folder was left in TMPDIR');
  const deadline = Date.now() + 5000;
  for (const pid of loggedPids(c)) {
    let dead = false;
    while (!dead && Date.now() < deadline) {
      try { process.kill(pid, 0); } catch { dead = true; }
      if (!dead) await new Promise(k => setTimeout(k, 100));
    }
    assert.ok(dead, `stand-in process ${pid} is still alive`);
  }
}

/** Clean the case up, also when it failed: check first, then kill leftovers and remove the folder. */
async function finish(c: string): Promise<void> {
  try {
    await assertClean(c);
  } finally {
    for (const pid of loggedPids(c)) { try { process.kill(pid, 'SIGKILL'); } catch { /* already gone */ } }
    fs.rmSync(c, { recursive: true, force: true });
  }
}

/** Every stand-in of an earlier browser has ended before a new browser starts. The two stand-ins of one browser
 *  race to write their first line, so browsers are told apart by counting starts, not by line numbers: every
 *  second start opens a new browser (starts 1-2 are browser 1, 3-4 browser 2, ...). */
function assertStartsEnded(log: string): void {
  const live = new Map<number, number>(); // pid -> browser number its start opened or joined
  const lines = log.split('\n').filter(Boolean);
  let starts = 0;
  lines.forEach((l, i) => {
    const m = /^start (?:xvfb|driver) (\d+)/.exec(l);
    if (m) {
      const browser = Math.floor(starts / 2) + 1;
      starts += 1;
      if (starts % 2 === 1 && browser > 1) {
        for (const [pid, of] of live) assert.ok(of >= browser, `stand-in ${pid} of browser ${of} was still running when browser ${browser} started (line ${i})`);
      }
      live.set(Number(m[1]), browser);
      return;
    }
    const e = /^end \w+ (\d+)/.exec(l);
    if (e) live.delete(Number(e[1]));
  });
  assert.equal(live.size, 0, `these stand-ins never ended: ${[...live.keys()]}`);
}

async function waitFor(cond: () => boolean, ms: number, what: string): Promise<void> {
  const deadline = Date.now() + ms;
  while (!cond()) {
    if (Date.now() > deadline) throw new Error('timed out waiting for ' + what);
    await new Promise(k => setTimeout(k, 50));
  }
}

// RssAnon of run r (0-based, counted by the stand-in driver) is MB[r] MB; --pairs 2 runs A B B A, so the A runs
// are r 0 and 3 and the B runs r 1 and 2: peaks A 50, 310 (median 180), peaks B 90, 130 (median 110).
const MB = [50, 90, 130, 310];
const PEAK_LINES = [`peak A run 1 A: ${MB[0]} MB`, `peak B run 2 B: ${MB[1]} MB`, `peak B run 3 B: ${MB[2]} MB`, `peak A run 4 A: ${MB[3]} MB`];
const MEDIAN_LINE = `median A ${(MB[0] + MB[3]) / 2} MB, median B ${(MB[1] + MB[2]) / 2} MB, difference (B - A) ${(MB[1] + MB[2]) / 2 - (MB[0] + MB[3]) / 2} MB`;

function assertPairsOutput(r: Run): void {
  assert.equal(r.status, 0, r.stderr);
  let last = -1;
  for (const p of PEAK_LINES) {
    const i = r.stdout.indexOf(p);
    assert.notEqual(i, -1, `missing line: ${p}\nstdout:\n${r.stdout}`);
    assert.ok(i > last, `out of order: ${p}`);
    last = i;
  }
  assert.ok(r.stdout.includes(`peaks A: ${MB[0]}, ${MB[3]}`), r.stdout);
  assert.ok(r.stdout.includes(`peaks B: ${MB[1]}, ${MB[2]}`), r.stdout);
  assert.ok(r.stdout.includes(MEDIAN_LINE), r.stdout);
}

/** The heap table printed after `== heap ride <tag>`. */
function heapSection(stdout: string, tag: string): string {
  const start = stdout.indexOf(`== heap ride ${tag}\n`);
  assert.notEqual(start, -1, `no heap table for ${tag}\nstdout:\n${stdout}`);
  const rest = stdout.slice(start + 1);
  const next = rest.indexOf('== heap ');
  return next === -1 ? rest : rest.slice(0, next);
}

describe('webkit-memory stand-in runs', { concurrency: true }, () => {
  test('case 1: --pairs 2 runs A B B A with the right peaks and whole-MB medians, and every browser is stopped before the next starts', async () => {
    const c = newCase('pairs');
    try {
      const r = await runScript(c, 7, ['--pairs', '2', '--query-a', 'a=1', '--query-b', 'b=1']);
      assertPairsOutput(r);
      const log = fs.readFileSync(path.join(c, 'log.txt'), 'utf8');
      assert.ok(!log.includes('taken'), 'an Xvfb found its display lock taken:\n' + log);
      assertStartsEnded(log);
    } finally {
      await finish(c);
    }
  });

  test('case 2: the same with --heap: one heap table per run, from that run\'s own unstamped GC lines', async () => {
    const c = newCase('heap');
    try {
      const r = await runScript(c, 8, ['--pairs', '2', '--query-a', 'a=1', '--query-b', 'b=1', '--heap']);
      assertPairsOutput(r);
      assert.equal(r.stdout.match(/== heap /g)?.length, 4, r.stdout);
      const tags = ['run1A', 'run2B', 'run3B', 'run4A'];
      tags.forEach((tag, i) => {
        // run i wrote [GC<0x1>: START M 10240*(i+1)kb and 20480*(i+1)+512 kb: floor-divided to 10(i+1) and 20(i+1) MB
        assert.ok(heapSection(r.stdout, tag).includes(`first sizes {'0x1': [${10 * (i + 1)}, ${20 * (i + 1)}]}`), tag);
      });
    } finally {
      await finish(c);
    }
  });

  test('case 3: --smaps with a label that has a slash and a space writes the stand-in text into the working folder', async () => {
    const c = newCase('smaps');
    try {
      const r = await runScript(c, 9, ['--smaps', '--label', 'a/b c']);
      assert.equal(r.status, 0, r.stderr);
      assert.match(r.stdout, /smaps: /);
      const f = path.join(c, 'cwd', 'smaps-a_b_c-visit_1.txt');
      assert.equal(fs.readFileSync(f, 'utf8'), 'stand-in smaps text\n');
    } finally {
      await finish(c);
    }
  });

  /** Without the system folders, so that a machine with the real Xvfb or WebKitWebDriver still misses one. */
  const onlyStandIns = (bin: string) => ({ PATH: [bin, path.dirname(process.execPath)].join(':') });

  test('case 4: a missing Xvfb or WebKitWebDriver stops with one line naming the program and apt install, no stack', async () => {
    const noXvfb = newCase('no-xvfb');
    try {
      const r = await runScript(noXvfb, 10, [], BINS.driver, onlyStandIns(BINS.driver));
      assert.equal(r.status, 1, r.stdout);
      const lines = r.stderr.trim().split('\n');
      assert.equal(lines.length, 1, r.stderr);
      assert.match(lines[0], /Xvfb/);
      assert.match(lines[0], /apt install/);
      assert.ok(!/^\s+at /m.test(r.stderr), 'stderr has a stack:\n' + r.stderr);
    } finally {
      await finish(noXvfb);
    }
    const noDriver = newCase('no-driver');
    try {
      const r = await runScript(noDriver, 11, [], BINS.xvfb, onlyStandIns(BINS.xvfb));
      assert.equal(r.status, 1, r.stdout);
      const lines = r.stderr.trim().split('\n');
      assert.equal(lines.length, 1, r.stderr);
      assert.match(lines[0], /WebKitWebDriver/);
      assert.match(lines[0], /apt install/);
      assert.ok(!/^\s+at /m.test(r.stderr), 'stderr has a stack:\n' + r.stderr);
    } finally {
      await finish(noDriver);
    }
  });

  test('case 5: no session from the driver, and no web process, each stop with exit 1 and one clear line', async () => {
    const noSession = newCase('no-session');
    try {
      const r = await runScript(noSession, 12, [], BINS.both, { STANDIN_NO_SESSION: '1' });
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, /WebKitWebDriver gave no browser session: \{\}/);
    } finally {
      await finish(noSession);
    }
    const noWeb = newCase('no-web');
    try {
      const r = await runScript(noWeb, 13, [], BINS.both, { STANDIN_NO_WEB: '1' });
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, /no WebKitWebProcess was seen/);
      assert.ok(!r.stdout.includes('peak'), 'a peak was printed although nothing was measured:\n' + r.stdout);
    } finally {
      await finish(noWeb);
    }
  });

  test('case 6: a page process that outlives its driver is gone after the run, which still exits 0', async () => {
    const c = newCase('stubborn');
    try {
      const r = await runScript(c, 14, [], BINS.both, { STANDIN_STUBBORN: '1' });
      assert.equal(r.status, 0, r.stderr);
      assert.ok(r.stdout.includes(`== ride visit 1: peak ${MB[0]}`), r.stdout);
      assert.ok(logLines(c).some(l => /^child \d+ \d+/.test(l)), 'the stand-in started no page process');
    } finally {
      await finish(c); // finish's assertClean checks that the stubborn page process is dead
    }
  });

  test('case 7: SIGTERM in the middle of a run (--seconds 20) stops the script with exit 143', async () => {
    const c = newCase('sigterm');
    let child: ChildProcess | null = null;
    try {
      child = spawn(process.execPath, ['--import', TSX, SCRIPT, '--root', '.', '--slot', '15', '--seconds', '20'],
        { cwd: path.join(c, 'cwd'), env: scriptEnv(c, BINS.both) });
      let err = '';
      child.stderr!.on('data', d => err += d);
      await waitFor(() => logLines(c).some(l => /^child \d+ \d+/.test(l)), 15000, 'the run to start');
      await new Promise(k => setTimeout(k, 50)); // in the middle of the 20 s visit
      child.kill('SIGTERM');
      const code = await new Promise<number | null>(res => child!.once('exit', c2 => res(c2)));
      assert.equal(code, 143, err);
    } finally {
      if (child) child.kill('SIGKILL');
      await finish(c);
    }
  });
});
