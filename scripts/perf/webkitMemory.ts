/**
 * The pure half of scripts/perf/webkit-memory.ts (the typed replacement for the rough .cache/webkit-memory/wk2.ts +
 * tl.py): the named options, reading RssAnon out of a /proc/<pid>/status text, tl.py's GC log → heap table, the median,
 * the A/B order of --pairs, and the script injected into /ride. No I/O here, so the tests exercise it all.
 */

/** Everything the driver needs, as named options (--seconds 30, --ram 2048, --state, ...). */
export interface Options {
  /** The checkout whose public/ is served. */
  root: string;
  /** Label in the result lines. */
  label: string;
  /** Extra query string for /ride (appended after the ride=free&travel=car&at=... part). */
  query: string;
  /** Seconds to sample each visit. */
  seconds: number;
  /** Visits per browser (single mode only). */
  visits: number;
  /** Slot: display :90+slot, WebDriver port 5500+slot. */
  slot: number;
  /** Serve /finished-ground/* from this folder instead (its `full` square and `touch` others). */
  finishedGround: string | null;
  /** Extra text appended inside the injected phone script. */
  inject: string;
  /** Append the game state (state, cellsBuilt, models, first errors) to each 5 s value. */
  state: boolean;
  /** Copy the WebKitWebProcess's smaps after each visit. */
  smaps: boolean;
  /** Print tl.py's heap table from the driver's stderr log (needs JSC_logGC=1 passed to the browser). */
  heap: boolean;
  /** JSC_forceRAMSize for the browser, in MB. */
  ramMb: number | null;
  /** --pairs N: run --query-a and --query-b alternately, N times each, fresh browser per run; null = single mode. */
  pairs: number | null;
  queryA: string | null;
  queryB: string | null;
  /** Keep the temporary folder instead of removing it. */
  keep: boolean;
  help: boolean;
}

const TEXT_OPTIONS = ['root', 'label', 'query', 'finished-ground', 'inject', 'query-a', 'query-b'] as const;
const FLAG_OPTIONS = ['state', 'smaps', 'heap', 'keep', 'help'] as const;
/** Whole-number options and their smallest allowed value. */
const INT_OPTIONS: Record<string, number> = { visits: 1, slot: 0, pairs: 1 };
/** Positive-real options (seconds may be fractional). */
const REAL_OPTIONS = ['seconds', 'ram'] as const;
type TextOption = (typeof TEXT_OPTIONS)[number];
type FlagOption = (typeof FLAG_OPTIONS)[number];

const isText = (n: string): n is TextOption => (TEXT_OPTIONS as readonly string[]).includes(n);
const isFlag = (n: string): n is FlagOption => (FLAG_OPTIONS as readonly string[]).includes(n);
const isInt = (n: string) => n in INT_OPTIONS;
const isReal = (n: string): n is (typeof REAL_OPTIONS)[number] => (REAL_OPTIONS as readonly string[]).includes(n);
const isKnown = (n: string) => isText(n) || isFlag(n) || isInt(n) || isReal(n);

/** A number the option can take: whole and at least `min`, or a positive real. Returns the error text or null. */
function numberError(name: string, raw: string): string | null {
  if (isInt(name)) {
    if (!/^\d+$/.test(raw)) return `--${name} expects a whole number, got "${raw}"`;
    const n = Number(raw);
    return n >= INT_OPTIONS[name] ? null : `--${name} expects at least ${INT_OPTIONS[name]}, got "${raw}"`;
  }
  if (!/^\d+(\.\d+)?$/.test(raw)) return `--${name} expects a number, got "${raw}"`;
  const n = Number(raw);
  return n > 0 ? null : `--${name} expects a positive number, got "${raw}"`;
}

/**
 * Parse the named options. Both `--seconds 30` and `--seconds=30` work; flags take no value. An unknown option, a
 * missing value or a bad number throws with a clear message (the driver turns that into exit 2).
 */
export function parseArgs(argv: readonly string[]): Options {
  const text: Partial<Record<TextOption, string>> = {};
  const flags = new Set<FlagOption>();
  const nums: Partial<Record<string, number>> = {};
  let i = 0;
  while (i < argv.length) {
    const a = argv[i++];
    if (!a.startsWith('--') || a === '--') throw new Error(`unknown argument "${a}" (options are named, e.g. --seconds 30; see --help)`);
    const eq = a.indexOf('=');
    const name = eq !== -1 ? a.slice(2, eq) : a.slice(2);
    if (!isKnown(name)) throw new Error(`unknown option --${name} (see --help)`);
    if (isFlag(name)) {
      if (eq !== -1) throw new Error(`--${name} takes no value`);
      flags.add(name);
      continue;
    }
    const value = eq !== -1 ? a.slice(eq + 1) : argv[i++];
    if (value === undefined) throw new Error(`--${name} needs a value`);
    if (isInt(name) || isReal(name)) {
      const err = numberError(name, value);
      if (err) throw new Error(err);
      nums[name] = Number(value);
    } else {
      text[name as TextOption] = value;
    }
  }
  if (flags.has('help')) return { root: '', label: 'ride', query: '', seconds: 30, visits: 1, slot: 0, finishedGround: null, inject: '', state: false, smaps: false, heap: false, ramMb: null, pairs: null, queryA: null, queryB: null, keep: false, help: true };
  if (text.root === undefined) throw new Error('missing --root <checkout> (the folder whose public/ is served; see --help)');
  const pairs = nums.pairs ?? null;
  if (pairs !== null && (text['query-a'] === undefined || text['query-b'] === undefined)) throw new Error('--pairs needs both --query-a and --query-b');
  if (pairs === null && (text['query-a'] !== undefined || text['query-b'] !== undefined)) throw new Error('--query-a/--query-b need --pairs N (each pair run is one visit, so --visits cannot be combined with --pairs)');
  if (pairs !== null && nums.visits !== undefined) throw new Error('--visits cannot be combined with --pairs (each pair run is one visit)');
  return {
    root: text.root, label: text.label ?? 'ride', query: text.query ?? '', seconds: nums.seconds ?? 30,
    visits: nums.visits ?? 1, slot: nums.slot ?? 0, finishedGround: text['finished-ground'] ?? null,
    inject: text.inject ?? '', state: flags.has('state'), smaps: flags.has('smaps'), heap: flags.has('heap'),
    ramMb: nums.ram ?? null, pairs, queryA: text['query-a'] ?? null, queryB: text['query-b'] ?? null,
    keep: flags.has('keep'), help: false,
  };
}

export const HELP = `webkit-memory: memory of a ride in WebKitGTK on Linux, as a phone
(serves <root>/public itself, opens /ride in MiniBrowser under WebKitWebDriver with the phone
answers injected and every WebGL2 upload stubbed, samples RssAnon of the WebKitWebProcess
every 120 ms: a value every 5 s, the peak and its time, per visit).

usage: node --import tsx scripts/perf/webkit-memory.ts --root <checkout> [options]
  --root <dir>           checkout whose public/ is served (required)
  --label <text>         label in the result lines (default "ride")
  --query <qs>           extra query string for /ride (default none)
  --seconds <n>          seconds to sample each visit (default 30)
  --visits <n>           visits per browser, single mode (default 1)
  --slot <n>             display :90+n, WebDriver port 5500+n (default 0; 2 runs two side by side)
  --finished-ground <f> serve /finished-ground/* from this folder (full + touch squares)
  --inject <js>          extra text inside the injected phone script
  --state                append game state to each 5 s value
  --smaps                copy the WebKitWebProcess's smaps after each visit
  --heap                 print tl.py's heap table from the driver's log (sets JSC_logGC=1)
  --ram <mb>             JSC_forceRAMSize for the browser, in MB
  --pairs <n>            with --query-a/--query-b: run A and B alternately, n times each
  --query-a <qs>         A's query (needs --pairs)
  --query-b <qs>         B's query (needs --pairs)
  --keep                 keep the temporary folder
  --help                 this text

examples:
  node --import tsx scripts/perf/webkit-memory.ts --root . --label baseline --seconds 30
  node --import tsx scripts/perf/webkit-memory.ts --root . --pairs 3 --query-a 'startHold=0' --query-b 'startHold=1'
  node --import tsx scripts/perf/webkit-memory.ts --root . --heap --ram 2048 --label heap2g
  node --import tsx scripts/perf/webkit-memory.ts --root . --finished-ground artifacts/ground --state --smaps --keep

One run differs from the next by up to 250 MB: with --pairs under 3 that noise is the difference.
Compare at least three pairs, or compare heaps (--heap).

Environment: WEBKIT_MEMORY_PROC — read <pid>/comm, <pid>/status and <pid>/smaps from this folder
instead of /proc (scripts/perf/webkitMemoryRun.test.ts points it at made-up proc files).`;

/** RssAnon of a /proc/<pid>/status text, in MB (the kB field / 1024); null when the line is absent. */
export function rssAnonMb(statusText: string): number | null {
  const m = /RssAnon:\s+(\d+)/.exec(statusText);
  return m ? Number(m[1]) / 1024 : null;
}

/** The folder whose <pid>/comm, <pid>/status and <pid>/smaps are read instead of /proc (the stand-in test sets it). */
export function procRoot(env: { WEBKIT_MEMORY_PROC?: string }): string {
  return env.WEBKIT_MEMORY_PROC ?? '/proc';
}

/** A name safe for a file name: every run of characters outside [A-Za-z0-9._-] becomes one _. */
export function safeFileName(name: string): string {
  return name.replace(/[^A-Za-z0-9._-]+/g, '_');
}

/** One GC line of the driver's log: heap id → (seconds since start, heap size in MB, kB floor-divided by 1024). */
export interface GcSample { t: number; mb: number }

export function parseGcLog(text: string): Map<string, GcSample[]> {
  const H = new Map<string, GcSample[]>();
  for (const m of text.matchAll(/@([\d.]+) \[GC<(0x\w+)>: START \w+ (\d+)kb/g)) {
    const list = H.get(m[2]) ?? [];
    list.push({ t: Number(m[1]), mb: Math.floor(Number(m[3]) / 1024) });
    H.set(m[2], list);
  }
  return H;
}

/** tl.py's table over a GC log: first sizes per heap, then heap size (MB) per 3 s bucket. */
export function heapTable(text: string): string {
  const H = parseGcLog(text);
  const ks = [...H.keys()];
  if (!ks.length) return 'no GC lines in the log';
  const firstSizes: Record<string, number[]> = {};
  for (const k of ks) firstSizes[k.slice(-8)] = H.get(k)!.slice(0, 4).map(x => x.mb);
  const dict = '{' + Object.entries(firstSizes).map(([k, v]) => `'${k}': [${v.join(', ')}]`).join(', ') + '}';
  const lines = ['first sizes ' + dict, 't    ' + ks.map(k => k.slice(-8).padStart(9)).join(' ')];
  const maxEnd = Math.max(...ks.map(k => H.get(k)![H.get(k)!.length - 1].t));
  for (let s = 0; s < Math.floor(maxEnd) + 3; s += 3) {
    const cells = ks.map(k => {
      let best = 0;
      for (const x of H.get(k)!) if (s - 3 < x.t && x.t <= s && x.mb > best) best = x.mb;
      return String(best).padStart(9);
    });
    lines.push(String(s).padEnd(4) + ' ' + cells.join(' '));
  }
  return lines.join('\n');
}

/** Median of the values (mean of the two middle ones for an even count); null when empty. */
export function median(values: readonly number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export type PairSide = 'A' | 'B';

/** The order --pairs N runs: A B A B ..., except every other pair starts with B (A B, B A, A B, ...). */
export function pairOrder(pairs: number): PairSide[] {
  const out: PairSide[] = [];
  for (let p = 0; p < pairs; p++) {
    if (p % 2 === 0) out.push('A', 'B');
    else out.push('B', 'A');
  }
  return out;
}

/** The script injected after <head> of /ride: phone answers, all WebGL2 uploads stubbed, the error lists, plus `extra`. */
export function injectScript(extra: string): string {
  return `<script>(()=>{const mm=window.matchMedia.bind(window);window.matchMedia=q=>{const m=mm(q);if(/coarse/.test(q)||/hover: *none/.test(q)){return new Proxy(m,{get:(t,k)=>k==='matches'?true:typeof t[k]==='function'?t[k].bind(t):t[k]})}return m};Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'});
const P=window.WebGL2RenderingContext&&WebGL2RenderingContext.prototype;if(P)for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements','drawBuffers','bufferData','bufferSubData','texImage2D','texImage3D','texSubImage2D','texSubImage3D','compressedTexImage2D','compressedTexImage3D','compressedTexSubImage2D','compressedTexSubImage3D','texStorage2D','texStorage3D','generateMipmap','renderbufferStorage','renderbufferStorageMultisample','blitFramebuffer','copyTexSubImage2D','copyTexSubImage3D'])P[k]=function(){};window.__errs=[];addEventListener('error',e=>__errs.push(e.message));addEventListener('unhandledrejection',e=>__errs.push(String(e.reason)));${extra}})()</script>`;
}
