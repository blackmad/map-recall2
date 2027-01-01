/**
 * Names what a ride's hitches were busy with. The saved rides of 1 Jan 2027 said no more than "world sync 139 ms" for a stop that
 * David saw, and nothing for those under 0.1 s. This listens for one ride to the engine's own phases (engine/framePhases.ts), to
 * every graphics call that holds the page, and to clean-ups of memory. Safari has no profiler that a page can read.
 */

import { HITCH_KINDS, HR_WHERE, hitchRecorder } from '../engine/hitchRecorder.ts';

/** A frame that took this long is a hitch the rider sees: three refreshes of the screen in place of one. */
export const HITCH_MS = 50;
/** A graphics call is kept from this length. Safari sends most calls on without waiting, so a long one waited for the chip. */
const SLOW_CALL_MS = 3;
/** A step of a frame is named from this length. */
const NAMED_MS = 4;

type Phases = Record<string, number>;
/** The steps of one frame, longest first, a step without the steps that were measured inside it. */
export function stepsOf(phases: Phases): [name: string, ms: number][] {
  const own: Phases = {};
  let sync = 0, labels = 0, shadow = 0;
  for (const [k, ms] of Object.entries(phases)) {
    if (k.startsWith('labels:') && k.includes('(inside')) continue;
    if (k.startsWith('sync: ')) { sync += ms; own[k.slice(6)] = ms; }
    else if (k.startsWith('labels: ')) { labels += ms; own[k] = ms; }
    else if (k.includes('(inside render main)')) { shadow += ms; own['shadow map'] = ms; }
    else own[k] = ms;
  }
  if (own['game frame'] !== undefined) own['game frame'] -= sync;
  if (own.labels !== undefined) own.labels -= labels;
  if (own['three render main'] !== undefined) own['three render main'] -= shadow;
  return Object.entries(own).filter(([, ms]) => ms > 0).sort((a, b) => b[1] - a[1]);
}

export interface CleanUp { t: number; full: boolean }
/**
 * Tells of every clean-up of memory at the next look: two objects that nothing holds are asked whether they are still there. One is new
 * each time, so any clean-up takes it. The other was held until two clean-ups had passed, and only a full one takes such an old object.
 * (The earlier watcher here waited for a callback of a registry that nothing held, so it was cleaned up itself and told of none.)
 */
export class CleanUpWatch {
  readonly seen: CleanUp[] = [];
  private young: WeakRef<object> | null = null;
  private old: WeakRef<object> | null = null;
  private ageing: object | null = null;
  private passed = 0;
  constructor(private readonly ref: ((o: object) => WeakRef<object>) | null = typeof WeakRef === 'undefined' ? null : o => new WeakRef(o)) {}
  look(now: number): void {
    if (!this.ref) return;
    const full = this.old !== null && this.old.deref() === undefined, any = this.young !== null && this.young.deref() === undefined;
    if (full) this.old = null;
    if (full || any) { this.seen.push({ t: now, full }); this.passed++; }
    if (any || !this.young) this.young = this.ref({});
    if (this.ageing && this.passed >= 2) { this.old = this.ref(this.ageing); this.ageing = null; }
    if (!this.old && !this.ageing) { this.ageing = {}; this.passed = 0; }
  }
}

export interface SlowCall { t: number; name: string; ms: number }
export interface Sent { t: number; pictures: number; pictureKB: number; shapes: number; shapeKB: number; programs: number }
const PICTURES = ['texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'compressedTexImage3D', 'compressedTexSubImage3D', 'texStorage2D', 'texStorage3D', 'generateMipmap', 'copyTexSubImage2D'];
const SHAPES = ['bufferData', 'bufferSubData'];
const DRAWS = ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements'];
const OTHERS = ['compileShader', 'linkProgram', 'getProgramParameter', 'getShaderParameter', 'getProgramInfoLog', 'getShaderInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'getParameter', 'getError',
  'checkFramebufferStatus', 'readPixels', 'getBufferSubData', 'clientWaitSync', 'getSyncParameter', 'getQueryParameter', 'finish', 'flush', 'fenceSync', 'blitFramebuffer', 'clear', 'renderbufferStorageMultisample', 'createTexture', 'createBuffer', 'deleteTexture', 'deleteBuffer', 'bindFramebuffer'];

/** Times the calls of one WebGL context from now on and counts what is sent to the graphics chip. */
export class CallWatch {
  readonly slow: SlowCall[] = [];
  /** What was sent since the last `take`. */
  private now: Sent = { t: 0, pictures: 0, pictureKB: 0, shapes: 0, shapeKB: 0, programs: 0 };
  private drawn = new WeakSet<object>();
  private program: object | null = null;
  constructor(private readonly clock: () => number = () => performance.now()) {}
  watch(gl: Record<string, unknown>): void {
    const wrap = (name: string, count?: (args: ArrayLike<unknown>) => void) => {
      const own = gl[name];
      if (typeof own !== 'function') return;
      const clock = this.clock, slow = this.slow;
      gl[name] = function (this: unknown) {
        const t = clock(), out = own.apply(gl, arguments), ms = clock() - t;
        if (ms >= SLOW_CALL_MS) slow.push({ t, name, ms });
        count?.(arguments);
        return out;
      };
    };
    const kb = (args: ArrayLike<unknown>) => { for (let i = args.length - 1; i >= 0; i--) { const a = args[i]; if (ArrayBuffer.isView(a) || a instanceof ArrayBuffer) return a.byteLength / 1024; } return 0; };
    for (const n of PICTURES) wrap(n, a => { this.now.pictures++; this.now.pictureKB += kb(a); });
    for (const n of SHAPES) wrap(n, a => { this.now.shapes++; this.now.shapeKB += kb(a) || (n === 'bufferData' && typeof a[1] === 'number' ? a[1] / 1024 : 0); });
    for (const n of DRAWS) wrap(n, () => { if (this.program && !this.drawn.has(this.program)) { this.drawn.add(this.program); this.now.programs++; } });
    for (const n of OTHERS) wrap(n);
    const use = gl.useProgram;
    if (typeof use === 'function') gl.useProgram = (p: object | null) => { this.program = p; return use.call(gl, p); };
  }
  take(t: number): Sent { const out = { ...this.now, t }; this.now = { t: 0, pictures: 0, pictureKB: 0, shapes: 0, shapeKB: 0, programs: 0 }; return out; }
}

/** How long after its time the frame in progress began, ms. Read here and not by a getter in hitchRecorder.ts: the ground code imports
 *  that file, and a change there repeats hours of ground checks. */
const lagOf = (rec: NonNullable<ReturnType<typeof hitchRecorder>>): number => rec.lag[rec['row']] / 50;

/** The work that named itself (engine/hitchRecorder.ts marks) between two moments, longest first; what ran outside of a frame first says so. */
export function marksIn(rec: { events: number; et: ArrayLike<number>; ems: ArrayLike<number>; ekind: ArrayLike<number>; ewhere: ArrayLike<number>; eid: ArrayLike<number>; labels: ReadonlyArray<string | null> } | null, from: number, to: number): { name: string; ms: number; outside: boolean }[] {
  const out: { name: string; ms: number; outside: boolean }[] = [], n = rec?.et.length ?? 0;
  for (let k = (rec?.events ?? 0) - 1, left = 200; rec && k >= 0 && left > 0; k--, left--) {
    const i = k % n;
    if (rec.et[i] + rec.ems[i] <= from || rec.et[i] > to || rec.ems[i] < NAMED_MS) continue;
    const kind = HITCH_KINDS[rec.ekind[i]] ?? 'other', id = rec.eid[i] ? rec.labels[rec.eid[i]] ?? '' : '';
    out.push({ name: `${kind}${id ? ` ${id.slice(0, 14)}` : ''}`, ms: rec.ems[i], outside: rec.ewhere[i] === HR_WHERE.offFrame });
  }
  return out.sort((a, b) => b.ms - a.ms);
}

/** Spans in which the page could not answer a timer: something held it, named or not. */
export interface Held { from: number; to: number }
const TICK_MS = 4, HELD_MS = 12;
/**
 * A timer every few ms that looks how late it is. Without it a wait for the graphics chip and work that no step or mark names (a message
 * from a worker, a clean-up of memory) read the same: on David's iPhone the page ran at full speed in gaps that said `waited` (1 Jan 2027).
 */
export class HeldWatch {
  readonly held: Held[] = [];
  private last = 0;
  tick(now: number): void { if (this.last && now - this.last >= HELD_MS) this.held.push({ from: this.last + TICK_MS, to: now }); this.last = now; }
  start(clock: () => number): () => void { const id = setInterval(() => this.tick(clock()), TICK_MS); return () => clearInterval(id); }
}
/** The ms between two moments in which the page was held. */
export const heldIn = (held: readonly Held[], from: number, to: number): number => held.reduce((a, h) => a + Math.max(0, Math.min(to, h.to) - Math.max(from, h.from)), 0);

/** One drawn frame: when it was drawn, page ms, how long after the one before, and what the page did in it. */
export interface Drawn { t: number; ms: number; busy: number; steps: [string, number][]; sent: Sent }

/**
 * The hitches in the order of the ride, `12.0s 139F building detail centre 120, texSubImage2D 95; 13.6s 135 waited, 3 pictures 4096 kB`:
 * seconds into the ride, its length in ms, `c` with a small clean-up of memory, `F` with a full one, then the longest steps and calls.
 * `unnamed` is time in which something held the page that no step names, `waited` is time in which nothing did: then follows what the chip was sent in that frame and the two before.
 */
export function hitchesText(frames: readonly Drawn[], from: number, calls: readonly SlowCall[], cleanUps: readonly CleanUp[], held: readonly Held[] = []): string {
  const out: string[] = [];
  frames.forEach((f, i) => {
    if (f.ms < HITCH_MS) return;
    const inIt = <T extends { t: number }>(xs: readonly T[]) => xs.filter(x => x.t > f.t - f.ms && x.t <= f.t);
    const cleaned = inIt(cleanUps), mark = cleaned.some(c => c.full) ? 'F' : cleaned.length ? 'c' : '';
    const what = f.steps.filter(([, ms]) => ms >= NAMED_MS).map(([k, ms]) => `${k.replace('beforeRender ', '').slice(0, 30)} ${Math.round(ms)}`);
    const byCall = new Map<string, number>();
    for (const c of inIt(calls)) byCall.set(c.name, (byCall.get(c.name) ?? 0) + c.ms);
    what.push(...[...byCall].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, ms]) => `${k} ${Math.round(ms)}`));
    const unnamed = Math.max(0, heldIn(held, f.t - f.ms, f.t) - f.busy), waited = Math.max(0, f.ms - f.busy - unnamed);
    if (unnamed >= NAMED_MS) what.push(`unnamed ${Math.round(unnamed)}`);
    if (waited >= f.ms / 2) {
      const before = frames.slice(Math.max(0, i - 2), i + 1).map(x => x.sent), sum = (k: Exclude<keyof Sent, 't'>) => Math.round(before.reduce((a, s) => a + s[k], 0));
      what.push(`waited ${Math.round(waited)}`, `pictures ${sum('pictures')}/${sum('pictureKB')}`, `shapes ${sum('shapes')}/${sum('shapeKB')}`);
      if (sum('programs')) what.push(`new programs ${sum('programs')}`);
    }
    out.push(`${((f.t - from) / 1000).toFixed(1)}s ${Math.round(f.ms)}${mark} ${what.join(', ')}`);
  });
  return out.join('; ');
}

/** Listens for one ride. `start` once the ride is ready, `drawn` after every drawn frame, `text` at its end. */
export class RideWatch {
  readonly frames: Drawn[] = [];
  readonly cleanUps = new CleanUpWatch();
  readonly calls: CallWatch;
  readonly held = new HeldWatch();
  /** Ends the timer. */
  stop: () => void = () => {};
  private phases: Phases = {};
  private from = 0;
  constructor(private readonly clock: () => number = () => performance.now()) { this.calls = new CallWatch(clock); }
  start(gl: unknown): void {
    this.from = this.clock();
    this.stop = this.held.start(this.clock);
    // The engine asks for its phase recorder by this name in every frame.
    (globalThis as { __canalRecallFramePhaseRecorder?: unknown }).__canalRecallFramePhaseRecorder = {
      add: (k: string, ms: number) => { this.phases[k] = (this.phases[k] ?? 0) + ms; },
      end: () => { this.phases = {}; },
      report: () => null,
    };
    if (gl) this.calls.watch(gl as Record<string, unknown>);
  }
  /**
   * Called from the host's `render`, near the end of a frame, `ms` after the one before. The phases of that frame so far are its own; what
   * ran after the last `render` (a slow listener) comes in the next.
   */
  drawn(t: number, ms: number): void {
    this.cleanUps.look(t);
    const sent = this.calls.take(t);
    if (ms < HITCH_MS) { this.frames.push({ t, ms, busy: 0, steps: [], sent }); return; }
    // `lag`: how long after its time the frame began, because the page was still held by something outside of it.
    const rec = hitchRecorder(), late = rec ? lagOf(rec) : 0, marks = marksIn(rec, t - ms, t), steps = stepsOf(this.phases);
    const named = [...steps, ...(late ? [['before the frame', late] as [string, number]] : [])].sort((a, b) => b[1] - a[1]).slice(0, 2);
    this.frames.push({ t, ms, busy: late + steps.reduce((a, [, m]) => a + m, 0), steps: [...named, ...marks.slice(0, 1).map(m => [`${m.outside ? 'outside: ' : ''}${m.name}`, m.ms] as [string, number])], sent });
  }
  text(from = this.from): string { this.held.tick(this.clock()); return hitchesText(this.frames.filter(f => f.t >= from), from, this.calls.slow, this.cleanUps.seen, this.held.held); }
  cleanUpText(from = this.from): string { const s = this.cleanUps.seen.filter(c => c.t >= from); return `cleaned ${s.filter(c => c.full).length} full, ${s.filter(c => !c.full).length} small`; }
}
