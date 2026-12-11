/**
 * Input tracer for the gate's result cache (scripts/gate/results.ts, scripts/check-canal.ts).
 *
 * The runner loads this into every Node process of a unit (`NODE_OPTIONS=--import=<this file>`, worker threads and
 * child processes included) with GATE_TRACE_OUT set to a directory. Each process and thread then appends to its
 * own JSON-lines file there: the modules it loaded, the files it read, listed, probed and wrote, the child processes
 * it started, and anything else its verdict could depend on that the runner cannot follow (a network connection, a
 * native addon). Without GATE_TRACE_OUT it does nothing.
 *
 * Every record is written before the call it describes is made, one write each, so a thread that is terminated or a
 * process that is killed has still said everything it did (tsx's loader thread and worker pools never see 'exit').
 *
 * Plain JavaScript on purpose: it runs before any loader (tsx, type stripping) in processes it does not own, so it
 * must not depend on one. It records and never decides; the rules are in results.ts.
 *
 * It must not change what a unit does: every wrapper calls straight through and swallows its own errors.
 */
import { createRequire, registerHooks, syncBuiltinESMExports } from 'node:module';
import { fileURLToPath } from 'node:url';
import { isMainThread, threadId } from 'node:worker_threads';

const OUT = process.env.GATE_TRACE_OUT;
if (OUT) {
  const require = createRequire(import.meta.url);
  const fs = require('node:fs');
  const path = require('node:path');
  const childProcess = require('node:child_process');
  const net = require('node:net');
  // Taken before patching: the tracer's own writes must not trace themselves.
  const writeSync = fs.writeSync;
  let fd;
  try {
    fs.mkdirSync(OUT, { recursive: true });
    fd = fs.openSync(path.join(OUT, `${process.pid}-${threadId}-${Math.random().toString(36).slice(2, 8)}.jsonl`), 'a');
  } catch { /* no trace file: the runner sees an untraced unit and does not cache it */ }
  /** One record, one write, now. */
  const emit = record => { try { if (fd !== undefined) writeSync(fd, `${JSON.stringify(record)}\n`); } catch { /* never the unit's problem */ } };
  const now = () => performance.timeOrigin + performance.now();
  emit({ h: { pid: process.pid, thread: threadId, main: isMainThread, cwd: process.cwd(), argv: process.argv.slice(0, 8), execArgv: process.execArgv } });

  /** First read and first write of each path are recorded with their time: a read after the unit's own write is its own output. */
  const reads = new Set(), writes = new Set();
  /** Directories listed: path → recursive? */
  const lists = new Map();
  const globs = new Set(), modules = new Set(), flagged = new Set();
  const flag = what => { if (!flagged.has(what)) { flagged.add(what); emit({ f: what }); } };
  const module = file => { if (!modules.has(file)) { modules.add(file); emit({ m: file }); } };

  const text = value => {
    try {
      if (typeof value === 'string') return value;
      if (value instanceof URL) return fileURLToPath(value);
      if (Buffer.isBuffer(value)) return value.toString();
    } catch { /* not a path */ }
    return undefined;
  };
  const touch = (value, write) => {
    const name = text(value);
    if (name === undefined) return;
    const full = path.resolve(name);
    const seen = write ? writes : reads;
    if (seen.has(full)) return;
    seen.add(full);
    emit(write ? { w: full, t: now() } : { r: full, t: now() });
  };
  const list = (value, recursive) => {
    const name = text(value);
    if (name === undefined) return;
    const full = path.resolve(name);
    if (lists.get(full) === true || lists.get(full) === recursive) return;
    lists.set(full, recursive);
    emit({ l: full, rec: recursive });
  };
  const read = value => touch(value, false), write = value => touch(value, true);
  const writing = mode => (typeof mode === 'number' ? (mode & 3) !== 0 || (mode & 0x200) !== 0 : typeof mode === 'string' ? /[wa+]/.test(mode) : false);
  const openMode = (value, mode) => { if (writing(mode)) { write(value); if (typeof mode === 'string' && mode.includes('+') && mode.startsWith('r')) read(value); } else read(value); };
  const optionFlag = options => (options && typeof options === 'object' ? options.flag ?? options.flags : undefined);

  /** Wrap `object[name]`: `note(args)` first, then the original, untouched. */
  const wrap = (object, name, note) => {
    const original = object?.[name];
    if (typeof original !== 'function') return;
    const wrapped = function (...args) { try { note(args); } catch { /* never the unit's problem */ } return Reflect.apply(original, this, args); };
    try { Object.defineProperty(wrapped, 'name', { value: original.name }); Object.setPrototypeOf(wrapped, Object.getPrototypeOf(original)); for (const key of Reflect.ownKeys(original)) if (!(key in wrapped)) Object.defineProperty(wrapped, key, Object.getOwnPropertyDescriptor(original, key)); } catch { /* cosmetic */ }
    try { object[name] = wrapped; } catch { /* frozen */ }
  };
  const each = (names, note) => { for (const name of names) { wrap(fs, name, note); wrap(fs, `${name}Sync`, note); wrap(fs.promises, name, note); } };

  each(['readFile', 'stat', 'lstat', 'access', 'realpath', 'readlink', 'statfs'], args => read(args[0]));
  wrap(fs, 'existsSync', args => read(args[0]));
  wrap(fs, 'exists', args => read(args[0]));
  wrap(fs, 'createReadStream', args => read(args[0]));
  wrap(fs, 'openAsBlob', args => read(args[0]));
  each(['open'], args => openMode(args[0], args[1]));
  each(['writeFile'], args => { const mode = optionFlag(args[2]); if (mode && !writing(mode)) read(args[0]); else write(args[0]); });
  each(['appendFile', 'truncate', 'mkdir', 'rm', 'rmdir', 'unlink', 'utimes', 'chmod', 'mkdtemp'], args => write(args[0]));
  wrap(fs, 'createWriteStream', args => write(args[0]));
  each(['rename', 'link'], args => { write(args[0]); write(args[1]); });
  each(['symlink'], args => write(args[1]));
  each(['copyFile'], args => { read(args[0]); write(args[1]); });
  each(['cp'], args => { list(args[0], true); read(args[0]); write(args[1]); });
  each(['readdir', 'opendir'], args => list(args[0], Boolean(args[1] && typeof args[1] === 'object' && args[1].recursive)));
  each(['glob'], args => {
    const options = args[1] && typeof args[1] === 'object' ? args[1] : {};
    // A glob with a function option (exclude) cannot be replayed from its description.
    if (Object.values(options).some(value => typeof value === 'function')) flag('fs.glob with a function option');
    const key = JSON.stringify([args[0], path.resolve(text(options.cwd) ?? '.')]);
    if (!globs.has(key)) { globs.add(key); emit({ g: JSON.parse(key) }); }
  });
  wrap(fs, 'watch', () => flag('fs.watch'));
  wrap(fs, 'watchFile', () => flag('fs.watchFile'));

  for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
    wrap(childProcess, name, args => {
      const shell = name === 'exec' || name === 'execSync';
      const list = Array.isArray(args[1]) ? args[1].map(String) : [];
      const options = (Array.isArray(args[1]) ? args[2] : args[1]) ?? {};
      const env = options && typeof options === 'object' ? options.env : undefined;
      emit({ s: {
        via: name,
        file: name === 'fork' ? process.execPath : String(args[0]),
        args: list.slice(0, 6),
        shell: shell || Boolean(options && typeof options === 'object' && options.shell),
        // A child given its own environment without the tracer's variables runs untraced.
        untraced: Boolean(env && (env.GATE_TRACE_OUT !== OUT || !String(env.NODE_OPTIONS ?? '').includes('trace.mjs'))),
        cwd: options && typeof options === 'object' && options.cwd ? path.resolve(text(options.cwd) ?? String(options.cwd)) : undefined,
      } });
    });
  }

  wrap(net.Socket.prototype, 'connect', args => {
    const first = args[0];
    const target = Array.isArray(first) ? first[0] : first;
    if (target && typeof target === 'object') { if (target.path) return; flag(`network: ${target.host ?? 'localhost'}:${target.port}`); }
    else if (typeof target === 'number') flag(`network: ${typeof args[1] === 'string' ? args[1] : 'localhost'}:${target}`);
  });
  wrap(process, 'dlopen', args => { const file = text(args[1]); flag(`native addon: ${file ? path.resolve(file) : '?'}`); });
  wrap(process, 'chdir', args => flag(`chdir: ${args[0]}`));

  syncBuiltinESMExports();

  // Every module, ES or CommonJS, by the URL it was loaded from. The hook adds nothing and changes nothing.
  try {
    registerHooks({
      load(url, context, nextLoad) {
        try { if (url.startsWith('file:')) module(fileURLToPath(url)); } catch { /* not a file */ }
        return nextLoad(url, context);
      },
    });
  } catch (error) { flag(`no module hooks: ${error?.message}`); }

  // CommonJS modules a loader hook may not have seen, when the process does get to exit.
  process.on('exit', code => { try { for (const name of Object.keys(require.cache)) module(name); emit({ x: code }); } catch { /* best effort */ } });
}
