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
  // Taken before patching: the tracer's own writes and native font-dir scans must not trace themselves.
  const writeSync = fs.writeSync;
  const readdirSync = fs.readdirSync;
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
  // A native addon can read files where no wrapper sees it, so a unit that loads one is not cached. sharp and
  // @napi-rs/canvas (skia.*.node) are the two exceptions worth making: sharp hands every path inside one options object
  // to three native functions, and @napi-rs/canvas only touches paths through GlobalFonts.{registerFromPath,loadFontsFromDir},
  // Image.prototype.src, CanvasElement.prototype.savePng and LottieAnimation.{loadFromFile,loadFromData}.
  // An SVG file (or inline SVG referring to external files) is refused: the renderer may load the files it refers to.
  const SHARP = /[\\/](?:@img[\\/]sharp-[^\\/]+|sharp[\\/]src[\\/]build[\\/]Release)[\\/](?:lib[\\/])?sharp[^\\/]*\.node$/;
  const SKIA = /[\\/]@napi-rs[\\/]canvas(?:-[^\\/]+)?[\\/]skia\.[^\\/]+\.node$/;
  const EXTERNAL_SVG_HREF = /href\s*=\s*["'](?!data:|#)/i;
  const checkInlineSvgBytes = (buf, who) => {
    if (buf.byteLength > 4 && buf.byteLength < (8 << 20)) {
      const head = buf.subarray(0, Math.min(buf.byteLength, 256)).toString('latin1').trimStart();
      if (head.startsWith('<') && EXTERNAL_SVG_HREF.test(buf.toString('latin1'))) flag(`${who} renders an SVG that refers to other files`);
    }
  };
  const sharpPaths = (value, key, depth) => {
    if (value == null || depth > 8) return;
    if (typeof value === 'string') {
      if (!value || value.length > 4096) return;
      if (key === 'fileOut') write(value);
      else if (/file|path|icc|profile|font/i.test(key)) { read(value); if (/\.svgz?$/i.test(value)) flag(`sharp reads an SVG file: ${value}`); }
      return;
    }
    if (typeof value !== 'object') return;
    if (ArrayBuffer.isView(value)) {
      // An SVG handed over as bytes: fine unless it points at something that is not inline.
      checkInlineSvgBytes(Buffer.from(value.buffer, value.byteOffset, value.byteLength), 'sharp');
      return;
    }
    if (value instanceof ArrayBuffer) return;
    if (Array.isArray(value)) { for (const item of value) sharpPaths(item, key, depth + 1); return; }
    for (const name of Object.keys(value)) sharpPaths(value[name], name, depth + 1);
  };
  const skiaFontDir = dir => {
    const name = text(dir);
    if (name === undefined) return;
    const full = path.resolve(name);
    list(full, true);
    read(full);
    try {
      for (const entry of readdirSync(full, { recursive: true })) read(path.join(full, String(entry)));
    } catch { /* missing or not a directory: read(full) already recorded the probe */ }
  };
  const skiaImageSrc = value => {
    if (typeof value === 'string') {
      const trimmed = value.trimStart();
      if (!trimmed) return;
      if (/^data:/i.test(trimmed)) {
        if (/^data:image\/svg\+xml/i.test(trimmed)) {
          const comma = trimmed.indexOf(',');
          if (comma >= 0) {
            const meta = trimmed.slice(0, comma), raw = trimmed.slice(comma + 1);
            let body = raw;
            if (/;base64/i.test(meta)) body = Buffer.from(raw, 'base64').toString('latin1');
            else { try { body = decodeURIComponent(raw); } catch { /* raw */ } }
            if (EXTERNAL_SVG_HREF.test(body)) flag('canvas Image renders an SVG that refers to other files');
          }
        }
        return;
      }
      if (/^https?:\/\//i.test(trimmed)) { flag(`network: ${trimmed.slice(0, 80)}`); return; }
      if (trimmed.startsWith('<')) {
        if (EXTERNAL_SVG_HREF.test(trimmed)) flag('canvas Image renders an SVG that refers to other files');
        return;
      }
      const target = /^file:/i.test(trimmed) ? new URL(trimmed) : value;
      read(target);
      if (/\.svgz?(?:[?#]|$)/i.test(trimmed)) flag(`canvas Image reads an SVG file: ${value}`);
      return;
    }
    if (ArrayBuffer.isView(value)) checkInlineSvgBytes(Buffer.from(value.buffer, value.byteOffset, value.byteLength), 'canvas Image');
    else if (value instanceof ArrayBuffer) checkInlineSvgBytes(Buffer.from(value), 'canvas Image');
  };
  const dlopen = process.dlopen;
  process.dlopen = function (module, filename, ...rest) {
    const result = Reflect.apply(dlopen, this, [module, filename, ...rest]);
    try {
      const file = text(filename);
      const full = file ? path.resolve(file) : '?';
      let followed = false;
      const native = module?.exports;
      const doors = ['pipeline', 'metadata', 'stats'];
      if (SHARP.test(full) && native && doors.every(name => typeof native[name] === 'function')) {
        const before = doors.map(name => native[name]);
        for (const name of doors) wrap(native, name, args => sharpPaths(args[0], '', 0));
        followed = doors.every((name, index) => native[name] !== before[index]);
      } else if (SKIA.test(full) && native) {
        const fonts = native.GlobalFonts, canvasProto = native.CanvasElement?.prototype, lottie = native.LottieAnimation;
        const srcDesc = Object.getOwnPropertyDescriptor(native.Image?.prototype, 'src');
        if (
          typeof fonts?.registerFromPath === 'function' &&
          typeof fonts?.loadFontsFromDir === 'function' &&
          typeof canvasProto?.savePng === 'function' &&
          typeof lottie?.loadFromFile === 'function' &&
          typeof lottie?.loadFromData === 'function' &&
          typeof srcDesc?.set === 'function'
        ) {
          const before = [fonts.registerFromPath, fonts.loadFontsFromDir, canvasProto.savePng, lottie, srcDesc.set];
          wrap(fonts, 'registerFromPath', args => read(args[0]));
          wrap(fonts, 'loadFontsFromDir', args => skiaFontDir(args[0]));
          wrap(canvasProto, 'savePng', args => write(args[0]));
          const loadFromFile = (...args) => {
            try { read(args[0]); flag(`canvas LottieAnimation.loadFromFile: ${args[0]}`); } catch { /* never the unit's problem */ }
            return Reflect.apply(lottie.loadFromFile, lottie, args);
          };
          const loadFromData = (...args) => {
            try {
              if (args[1] && typeof args[1] === 'object' && args[1].resourcePath) {
                read(args[1].resourcePath);
                flag(`canvas LottieAnimation resourcePath: ${args[1].resourcePath}`);
              }
            } catch { /* never the unit's problem */ }
            return Reflect.apply(lottie.loadFromData, lottie, args);
          };
          // LottieAnimation's static methods are non-configurable on the native constructor itself, so replace the
          // exported constructor on `native` with a delegating constructor whose static methods record and flag paths.
          const LottieWrapper = function LottieAnimation(...args) {
            return Reflect.construct(lottie, args, new.target === LottieWrapper ? lottie : (new.target || lottie));
          };
          LottieWrapper.prototype = lottie.prototype;
          LottieWrapper.loadFromFile = loadFromFile;
          LottieWrapper.loadFromData = loadFromData;
          native.LottieAnimation = LottieWrapper;
          const wrappedSet = function (value) {
            try { skiaImageSrc(value); } catch { /* never the unit's problem */ }
            return Reflect.apply(srcDesc.set, this, [value]);
          };
          Object.defineProperty(native.Image.prototype, 'src', { ...srcDesc, set: wrappedSet });
          const after = [fonts.registerFromPath, fonts.loadFontsFromDir, canvasProto.savePng, native.LottieAnimation, Object.getOwnPropertyDescriptor(native.Image.prototype, 'src')?.set];
          followed = after.every((fn, index) => typeof fn === 'function' && fn !== before[index]);
        }
      }
      if (!followed) flag(`native addon: ${full}`);
    } catch { flag('native addon: ?'); }
    return result;
  };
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
