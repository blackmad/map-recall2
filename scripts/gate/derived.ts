/**
 * Remember one item's result by the values it was computed from (`.cache/gate/derived`, shared by every worktree).
 *
 * The gate's result cache (results.ts) answers for a whole unit. A check that looks at every item of a collection
 * (every landmark against the buildings round it) reads every item, so it runs again in full when one is added:
 * three such audits were 39 % of the work real commits made the gate repeat (`gate:report -- --replay`, 2026-12-11).
 * This is the finer grain, inside the unit: the check still runs, but for each item it asks here first.
 *
 *   const memo = new Derived<Hit[]>('landmark-abutters', codeKey({ files, closures }).key);
 *   const hits = await memo.through([spec, ownRings, buildingsNearby, owners, factsHash], () => score(...));
 *
 * Rules that keep it honest:
 *   - the key is made of the VALUES the computation takes, not of file names: everything `compute` reads must be in
 *     `inputs`, or be code covered by the code key. A value read from a file goes in as the value, or as the file's
 *     content hash (`fileKey`), never as its path or its time;
 *   - the code key covers the text of the files that implement the computation and of everything they import
 *     (`codeKey`), the installed packages and Node's major version. Data registries stay out of it by passing their
 *     values as inputs; a registry inside the closure only costs speed (every edit forgets everything);
 *   - results are plain JSON, and a fresh result is returned after the same round trip a remembered one made, so a
 *     hit and a miss cannot differ in shape;
 *   - `GATE_DERIVED=off` computes everything and reads nothing (the gate sets it for `--no-cache`, and CI is off by
 *     default); `GATE_DERIVED=verify` computes everything and throws if a remembered result differs (the gate sets
 *     it for `--cache=verify`).
 *
 * The gate's tracer sees the reads here; results.ts leaves `.cache/gate/derived` out of a unit's inputs, because
 * every entry is a function of values the unit also read in that run to make the key.
 */
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import { importsOf } from './replay.ts';

export const ROOT = resolve(import.meta.dirname, '..', '..');
export const DERIVED_DIR = join(ROOT, '.cache', 'gate', 'derived');
export type Mode = 'on' | 'off' | 'verify';

export function derivedMode(env: NodeJS.ProcessEnv = process.env): Mode {
  const asked = env.GATE_DERIVED;
  if (asked === 'on' || asked === 'off' || asked === 'verify') return asked;
  if (asked) throw new Error(`GATE_DERIVED=${asked}: one of on, off, verify`);
  return env.CI ? 'off' : 'on';
}

const sha = (text: string | Uint8Array) => createHash('sha256').update(text).digest('hex');

/** One text for one value, whatever order its keys were written in. Maps and sets count as their sorted contents. */
export function canonical(value: unknown): string {
  if (value === null) return 'null';
  switch (typeof value) {
    case 'undefined': return 'undefined';
    case 'number': return Number.isFinite(value) && !Object.is(value, -0) ? JSON.stringify(value) : `"number:${Object.is(value, -0) ? '-0' : String(value)}"`;
    case 'string': case 'boolean': return JSON.stringify(value);
    case 'bigint': return `"bigint:${value}"`;
    case 'object': break;
    default: throw new Error(`derived: a ${typeof value} cannot be part of a key`);
  }
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value instanceof Set) return `{"set":[${[...value].map(canonical).sort().join(',')}]}`;
  if (value instanceof Map) return `{"map":[${[...value].map(([key, item]) => `[${canonical(key)},${canonical(item)}]`).sort().join(',')}]}`;
  if (ArrayBuffer.isView(value)) return `{"bytes":"${sha(new Uint8Array(value.buffer, value.byteOffset, value.byteLength))}"}`;
  const object = value as Record<string, unknown>;
  return `{${Object.keys(object).sort().filter(key => object[key] !== undefined).map(key => `${JSON.stringify(key)}:${canonical(object[key])}`).join(',')}}`;
}

const fileKeys = new Map<string, string>();
/** The content of a file as a key part: its hash, or `absent`. Read once per process. */
export function fileKey(path: string): string {
  const full = resolve(ROOT, path);
  let key = fileKeys.get(full);
  if (key === undefined) {
    try { key = sha(readFileSync(full)); } catch { key = 'absent'; }
    fileKeys.set(full, key);
  }
  return key;
}

type Transpiler = { transpileModule(text: string, options: { compilerOptions: Record<string, unknown> }): { outputText: string } };
let transpiler: Transpiler | undefined;
/**
 * A TypeScript source as the JavaScript that runs, for reading its imports: `import type`, type-only names and
 * `import('./x').T` in a type are gone, every other import stays, used or not (`verbatimModuleSyntax`). Without
 * this a module that only names another module's type drags that module, and all it imports, into the code key.
 */
function runtimeText(file: string, text: string): string {
  if (!/\.[cm]?tsx?$/.test(file)) return text;
  transpiler ??= createRequire(import.meta.url)('typescript') as Transpiler;
  return transpiler.transpileModule(text, { compilerOptions: { target: 99, module: 99, verbatimModuleSyntax: true, jsx: 1 } }).outputText;
}

/** The files in the checkout a source file imports at run time, by relative path. */
export function runtimeImports(file: string, root = ROOT): string[] {
  const known = { has: (name: string) => { try { return statSync(join(root, name)).isFile(); } catch { return false; } } };
  return importsOf(file, runtimeText(file, readFileSync(join(root, file), 'utf8')), known);
}

/**
 * The code a derivation is made of: the text of `files`, and of `closures` with everything they reach through
 * relative imports at run time, with the installed packages and Node's major version. Paths are relative to the
 * checkout.
 */
export function codeKey(code: { files?: readonly string[]; closures?: readonly string[] }, root = ROOT): { key: string; files: string[] } {
  const at = (file: string) => join(root, file);
  const known = { has: (file: string) => { try { return statSync(at(file)).isFile(); } catch { return false; } } };
  const seen = new Set<string>(code.files ?? []);
  const queue = [...(code.closures ?? [])];
  for (const entry of queue) seen.add(entry);
  while (queue.length) {
    const file = queue.shift() as string;
    let text: string;
    try { text = readFileSync(at(file), 'utf8'); } catch { throw new Error(`derived: ${file} is named as code and cannot be read`); }
    for (const next of importsOf(file, runtimeText(file, text), known)) if (!seen.has(next)) { seen.add(next); queue.push(next); }
  }
  const files = [...seen].sort();
  const hash = createHash('sha256').update(`node ${process.versions.node.split('.')[0]}\0`);
  let packages = 'none';
  try { packages = sha(readFileSync(at(join('node_modules', '.package-lock.json')))); } catch { /* no lockfile copy: packages are not part of the key */ }
  hash.update(`packages ${packages}\0`);
  for (const file of files) {
    let bytes: Buffer;
    try { bytes = readFileSync(at(file)); } catch { throw new Error(`derived: ${file} is named as code and cannot be read`); }
    hash.update(`${file}\0${sha(bytes)}\0`);
  }
  return { key: hash.digest('hex'), files };
}

/**
 * One kind of derivation: its results, remembered by their inputs.
 *
 * Stored as one append-only file per kind and code key (`<kind>/<code>.jsonl`, a line per result): the audits ask
 * about some 17,000 models a run, and a file each would cost 4 KB apiece and a read apiece. The file is read once,
 * a new result is appended as one line, and a line torn by two writers is skipped when read.
 */
export class Derived<T> {
  reused = 0;
  computed = 0;
  private readonly kind: string;
  private readonly code: string;
  private readonly file: string;
  private readonly mode: Mode;
  private known: Map<string, string> | undefined;
  private touched = false;

  constructor(kind: string, code: string, options: { dir?: string; mode?: Mode } = {}) {
    if (!/^[\w.-]+$/.test(kind)) throw new Error(`derived: kind "${kind}" must be a plain name`);
    this.kind = kind;
    this.code = code;
    this.file = join(options.dir ?? DERIVED_DIR, kind, `${sha(code).slice(0, 32)}.jsonl`);
    this.mode = options.mode ?? derivedMode();
  }

  /** Every remembered result, by key, as the JSON text of its value. */
  private load(): Map<string, string> {
    if (this.known) return this.known;
    this.known = new Map();
    let text = '';
    try { text = readFileSync(this.file, 'utf8'); } catch { /* nothing remembered yet */ }
    for (const line of text.split('\n')) {
      // `<64 hex> <json>`: anything else is a torn line.
      if (line.length < 66 || line[64] !== ' ') continue;
      const value = line.slice(65);
      try { JSON.parse(value); } catch { continue; }
      this.known.set(line.slice(0, 64), value);
    }
    return this.known;
  }

  /**
   * The remembered result for these inputs, else `compute()`'s, remembered. `label` names the item in an error.
   * Inputs that cost something to gather can be given as a function: it is not called when the memory is off.
   */
  async through(inputs: unknown | (() => unknown), compute: () => T | Promise<T>, label = ''): Promise<T> {
    const key = this.mode === 'off' ? '' : sha(`${this.kind}\0${canonical(typeof inputs === 'function' ? (inputs as () => unknown)() : inputs)}`);
    const stored = this.mode === 'off' ? undefined : this.load().get(key);
    if (stored !== undefined && this.mode === 'on') {
      this.reused += 1;
      // Touched once a run, so `prune` keeps what is in use. A failure (read-only cache) costs nothing.
      if (!this.touched) { this.touched = true; try { const now = new Date(); utimesSync(this.file, now, now); } catch { /* keep going */ } }
      return JSON.parse(stored) as T;
    }
    const text = JSON.stringify(await compute());
    if (text === undefined) throw new Error(`derived ${this.kind}: a result must be JSON`);
    this.computed += 1;
    if (this.mode === 'verify' && stored !== undefined && stored !== text) {
      throw new Error(`derived ${this.kind}${label ? ` (${label})` : ''}: the remembered result differs from a fresh one. The key misses something the computation reads; fix the key, then delete ${relative(ROOT, this.file)}.`);
    }
    if (this.mode !== 'off' && stored !== text) {
      this.load().set(key, text);
      try {
        mkdirSync(dirname(this.file), { recursive: true });
        appendFileSync(this.file, `${key} ${text}\n`);
      } catch { /* a cache that cannot be written is only slower */ }
    }
    return JSON.parse(text) as T;
  }

  /** `812 remembered, 5 computed` for the audit's last line. */
  summary(): string { return this.mode === 'off' ? 'memory off' : `${this.reused} remembered, ${this.computed} computed${this.mode === 'verify' ? ' and compared' : ''}`; }
}

/** Forget the files (one per kind and code key) nobody has asked in `days` days. Returns how many went. */
export function prune(days = 7, dir = DERIVED_DIR, now = Date.now()): number {
  let gone = 0;
  const walk = (at: string) => {
    let names: string[];
    try { names = readdirSync(at); } catch { return; }
    for (const name of names) {
      const path = join(at, name);
      let stat;
      try { stat = statSync(path); } catch { continue; }
      if (stat.isDirectory()) walk(path);
      else if (now - stat.mtimeMs > days * 86_400_000) { try { rmSync(path); gone += 1; } catch { /* someone else's turn */ } }
    }
  };
  if (existsSync(dir)) walk(dir);
  return gone;
}
