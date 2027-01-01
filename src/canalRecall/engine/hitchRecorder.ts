// The always-on hitch flight recorder (smoothness P-A, spec: docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md §2).
//
// Struct-of-typed-arrays rings, written on the frame path without allocating:
//   - one row per animation-frame callback (8,192 rows, ~68 s at 120 Hz): rAF stamp, entry lag, callback ms, flags,
//     eight fixed phase slots, the costliest beforeRender participant, arrival ms and kinds charged since the previous
//     row, declared upload, program and geometry/texture deltas, detail notch, pixel ratio, camera eye, bearing, speed;
//   - one row per arrival mark of at least 0.5 ms or 64 kB (2,048 rows): `hitchMark(kind, t0, ms, bytes?, id?)`, which is
//     also the arrival scheduler's future `spent()` (migration step 0: account only, no behaviour change);
//   - long-animation-frame entries (64 rows), the 1 Hz FinalizationRegistry GC canary, and a 4 Hz heap sample;
//   - machine pressure (dump v3): Compute Pressure 'cpu' state changes (256 rows, `pressure(t, state)`), and a per-second
//     main-thread steal sample (512 rows): the median and max of ≤ 4 Hz MessageChannel round trips minus our own frame
//     callbacks' ms meanwhile (`steal(ms)`, `stealSecond(t)`), i.e. how long the page waited for a thread it did not use.
// `dumpLast(seconds)` encodes the last seconds as one string, `"hr1:" + base64(deflate-raw(binary))`, for a feedback
// note's `context.hitch` (a Firestore map takes no typed arrays and indexes every array element); `decodeDump` reverses
// it and `evidenceOf` turns it into hitchClassify.ts's neutral evidence, the one classifier the harness also uses.
//
// One recorder per page on `globalThis.__canalHitchRecorder`: every bundle that marks (engine, three-buildings, own
// ground, trees, landmarks) has its own copy of this module and reaches the same rings. `?hitchRecorder=0` turns all of
// it off: `hitchRecorder()` is then null, and every call site pays one null check.

/** Arrival and event kinds, closed (≤ 32: a frame's kinds are one u32 mask). Append only: dumps store the index. */
export const HITCH_KINDS = [
  'landmark-parse', 'landmark-add', 'landmark-level', 'chunk-stage', 'chunk-install', 'baked-install', 'far-install',
  'ground-slice', 'ground-install', 'bases-buildings', 'bases-baked', 'bases-extras', 'features-set', 'detail-regroup',
  'tree-rebuild', 'ribbon-rebuild', 'label-place', 'shadow-redraw', 'notch-step', 'pixel-ratio-step', 'tier-probe',
  'program', 'upload', 'worker-message', 'reroute', 'gc-canary', 'loaf', 'hitch-key', 'pause', 'forced', 'other',
  // The building-tile streamer's own publish work (buildingTilesBrowser.ts), its step in the mark's id: `style` (facade +
  // roof styling slices), `flush` (the resident list handed on), `deliver` (the game's feature listeners besides the
  // facade regroup, which marks itself `features-set`). The last free slot: the next kind needs a wider mask.
  'tiles-publish',
] as const;
export type HitchKind = typeof HITCH_KINDS[number];
const KIND_INDEX: Record<string, number> = Object.create(null);
HITCH_KINDS.forEach((k, i) => { KIND_INDEX[k] = i; });
export const kindIndex = (kind: string): number => KIND_INDEX[kind] ?? KIND_INDEX.other;

/** Governor and probe work: a `step` class, not an arrival. */
export const STEP_KINDS: ReadonlySet<string> = new Set(['notch-step', 'pixel-ratio-step', 'tier-probe']);
/** Not main-thread work at all: stamps. */
export const STAMP_KINDS: ReadonlySet<string> = new Set(['gc-canary', 'loaf', 'hitch-key', 'pause']);
/** Steady per-frame work that is marked for its ms but is not an arrival: label placement runs on a timer whatever streams in,
 * so it falls to the `frame` class (executor's ruling on the lane's open question, 2026-11-29). */
export const FRAME_WORK_KINDS: ReadonlySet<string> = new Set(['label-place']);
/** Kinds whose ms are arrival work (everything else that is neither a step, a stamp nor steady frame work). */
export const isArrivalKind = (kind: string): boolean => !STEP_KINDS.has(kind) && !STAMP_KINDS.has(kind) && !FRAME_WORK_KINDS.has(kind) && kind !== 'program';
const NOT_ARRIVAL_MASK = HITCH_KINDS.reduce((m, k, i) => (isArrivalKind(k) ? m : m | (1 << i)), 0) >>> 0;
/** Kinds stored as events whatever their size (steps, stamps, programs); frame work obeys the size floor like arrivals. */
const ALWAYS_STORE_MASK = HITCH_KINDS.reduce((m, k, i) => (isArrivalKind(k) || FRAME_WORK_KINDS.has(k) ? m : m | (1 << i)), 0) >>> 0;

/** Row flags. */
export const HR_FLAG = { drawn: 1, capSkip: 2, idle: 4, covered: 8, pacedSkip: 16, riding: 32, aerial: 64, hitchKey: 128 } as const;

/** The fixed phase slots (framePhases.ts names its own detail under `?framePhases=1`). */
export const PHASE_SLOTS = ['sim steps', 'game frame', 'world sync', 'beforeRender', 'shadow pass', 'submit', 'labels', 'post + listeners'] as const;
export const PH = { sim: 0, game: 1, sync: 2, beforeRender: 3, shadow: 4, submit: 5, labels: 6, post: 7 } as const;

/** Where a mark ran. */
export const HR_WHERE = { inFrame: 0, inFrameUnscheduled: 1, offFrame: 2, idle: 3 } as const;

/** LoAF script invoker codes. */
export const INVOKERS = ['other', 'user-callback', 'event-listener', 'resolve-promise', 'reject-promise', 'classic-script', 'module-script', 'frame-callback'] as const;

export const FRAME_SLOTS = 8192;
export const EVENT_SLOTS = 2048;
export const LOAF_SLOTS = 64;
export const HEAP_SLOTS = 512;
export const PRESSURE_SLOTS = 256;
export const STEAL_SLOTS = 512;
/** Compute Pressure states; dumps store the index (0 = no reading). Append only. */
export const PRESSURE_STATES = ['unknown', 'nominal', 'fair', 'serious', 'critical'] as const;
export type PressureState = typeof PRESSURE_STATES[number];
/** Steal samples kept per second (the probe runs at 4 Hz; spare room for timer catch-up). */
const STEAL_SCRATCH = 16;
/**
 * The label table's capacity. Labels are interned, never recycled while a ring row points at them (format v2): v1 reused
 * 256 slots as a ring while older LoAF and event rows still pointed at them, so 26-35 % of LoAF script ms in David's
 * 11-29 dumps decoded with stale landmark names. When the table is full, slots no ring row refers to are freed; if
 * none is, a new label reads LABEL_OTHER.
 */
export const LABEL_SLOTS = 4096;
/** The overflow label's index (slot 1; 0 = none). */
export const LABEL_OTHER = 1;
/**
 * The dump format: 3 = v2 plus the `pressure` and `steal` groups (machine pressure); 2 = interned labels, bpTop as Uint16
 * (v1: a 256-slot ring, bpTop Uint8). All decode alike: groups are appended after the v2 ones, so a v2 reader ignores
 * them, and a v1/v2 dump decodes with both groups empty.
 */
export const DUMP_VERSION = 3;
/** A mark is stored as an event from this many ms or bytes; smaller work still adds to its frame's ms and mask. */
export const EVENT_MIN_MS = 0.5;
export const EVENT_MIN_BYTES = 64 * 1024;
/** The dump's hard cap, characters. */
export const DUMP_MAX_CHARS = 256 * 1024;

/** 0.02 ms units, saturating at 65535 (1.31 s). */
const q02 = (ms: number): number => { const v = ms * 50 + 0.5; return v <= 0 ? 0 : v >= 65535 ? 65535 : v | 0; };
const sat16 = (v: number): number => (v <= 0 ? 0 : v >= 65535 ? 65535 : (v + 0.5) | 0);
const sat8 = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0);

type Column = { name: string; a: Float64Array | Float32Array | Uint32Array | Uint16Array | Int16Array | Uint8Array; w: number };
const typeName = (a: Column['a']): string => a.constructor.name;

export interface RendererInfoLike { programs?: { length: number } | null; memory?: { geometries?: number; textures?: number } }

export class HitchRecorder {
  // ---- frame ring ----
  readonly t = new Float64Array(FRAME_SLOTS);
  readonly lag = new Uint16Array(FRAME_SLOTS);
  readonly cpu = new Uint16Array(FRAME_SLOTS);
  readonly flags = new Uint8Array(FRAME_SLOTS);
  readonly ph = new Uint16Array(FRAME_SLOTS * 8);
  readonly bpTop = new Uint16Array(FRAME_SLOTS);
  readonly bpMs = new Uint16Array(FRAME_SLOTS);
  readonly arrMs = new Uint16Array(FRAME_SLOTS);
  readonly arrMask = new Uint32Array(FRAME_SLOTS);
  readonly upKB = new Uint16Array(FRAME_SLOTS);
  readonly dProg = new Uint8Array(FRAME_SLOTS);
  readonly dGeo = new Uint8Array(FRAME_SLOTS);
  readonly notch = new Uint8Array(FRAME_SLOTS);
  readonly pr = new Uint8Array(FRAME_SLOTS);
  readonly ex = new Float32Array(FRAME_SLOTS);
  readonly ey = new Float32Array(FRAME_SLOTS);
  readonly brg = new Int16Array(FRAME_SLOTS);
  readonly v = new Uint16Array(FRAME_SLOTS);
  /** Rows written, ever. */
  frames = 0;
  // ---- event ring ----
  readonly et = new Float64Array(EVENT_SLOTS);
  readonly ems = new Float32Array(EVENT_SLOTS);
  readonly ekind = new Uint8Array(EVENT_SLOTS);
  readonly ewhere = new Uint8Array(EVENT_SLOTS);
  readonly ewaited = new Uint16Array(EVENT_SLOTS);
  readonly ebytes = new Uint32Array(EVENT_SLOTS);
  readonly eid = new Uint16Array(EVENT_SLOTS);
  events = 0;
  // ---- LoAF ring ----
  readonly lt = new Float64Array(LOAF_SLOTS);
  readonly ldur = new Float32Array(LOAF_SLOTS);
  readonly lblock = new Float32Array(LOAF_SLOTS);
  readonly lrender = new Float32Array(LOAF_SLOTS);
  readonly lstyle = new Float32Array(LOAF_SLOTS);
  readonly lsms = new Float32Array(LOAF_SLOTS * 3);
  readonly lsid = new Uint16Array(LOAF_SLOTS * 3);
  readonly lsinv = new Uint8Array(LOAF_SLOTS * 3);
  loafs = 0;
  // ---- heap ring ----
  readonly ht = new Float64Array(HEAP_SLOTS);
  readonly hmb = new Float32Array(HEAP_SLOTS);
  heaps = 0;
  private heapDistinct = 0;
  private lastHeap = -1;
  // ---- machine pressure: Compute Pressure state changes, and the per-second main-thread steal ----
  readonly pt = new Float64Array(PRESSURE_SLOTS);
  readonly pstate = new Uint8Array(PRESSURE_SLOTS);
  pressures = 0;
  private lastPressure = -1;
  /** What the page's Compute Pressure observer did: 'absent', 'starting', 'observing', 'rejected: <name>', 'off'. */
  pressureStatus = 'off';
  readonly st = new Float64Array(STEAL_SLOTS);
  /** Median and max steal of the second, 0.02 ms units; samples taken. */
  readonly smed = new Uint16Array(STEAL_SLOTS);
  readonly smax = new Uint16Array(STEAL_SLOTS);
  readonly sn = new Uint8Array(STEAL_SLOTS);
  steals = 0;
  private readonly stealBuf = new Float64Array(STEAL_SCRATCH);
  private stealN = 0;
  // ---- labels: strings by reference; 0 = none ----
  readonly labels: (string | null)[] = [null, 'other'];
  private readonly labelIndex = new Map<string, number>([['other', LABEL_OTHER]]);
  /** Freed slots (by collectLabels), reused before the table grows. */
  private readonly labelFree: number[] = [];
  /** Labels that fell back to LABEL_OTHER (the table full of referenced labels). */
  labelOverflows = 0;
  // ---- the frame in progress ----
  private inFrame = false;
  private row = 0;
  /**
   * Double scratch in a typed array, never boxed: [entry, pending arrival ms, pending upload kB, eye x, eye y, mark t0,
   * mark ms, participant start, end of the last main-thread work the recorder saw, frame callback ms summed ever]. Doubles passed to a call V8 did not inline are boxed by the caller (a HeapNumber each),
   * so the frame-path API takes none: phases are `open`/`close(slot)`, marks `begin()`/`end(kind)`, motion is written
   * into `motion` and committed. `mark(kind, t0, ms)` and `setMotion` remain for after-the-fact and off-frame callers.
   */
  private readonly d = new Float64Array(10);
  /** Phase slot start times, and an inner slot's value at open (openExcept). */
  private readonly ps = new Float64Array(8);
  private readonly psIn = new Uint16Array(8);
  /** begin/end stack. */
  private readonly stk = new Float64Array(16);
  private sp = 0;
  /** Write [x m, y m, bearing deg, speed m/s] here, then `commitMotion()`. */
  readonly motion = new Float64Array(4);
  private pendMask = 0;
  private lastProg = -1;
  private lastGeo = -1;
  // ---- state copied into every row ----
  private sNotch = 0;
  private sPr = 64;
  private sFlags = 0;
  private sBrg = 0;
  private sV = 0;
  /** Origin of the camera eye columns, metres (set at the first motion sample). */
  origin: [number, number] | null = null;
  /** Times of hitch-key presses (performance.now()). */
  readonly keyTimes: number[] = [];
  private keyPending = false;
  /** The ride's learned display period, if a caller knows it (FrameCap); else the decoder learns it. */
  period: number | null = null;
  /** Tests: a fake clock. Null calls performance.now() directly: a closure's double return is boxed when not inlined. */
  private readonly clock: (() => number) | null;

  constructor(clock: (() => number) | null = null) {
    this.clock = clock;
  }
  now(): number { return this.clock === null ? performance.now() : this.clock(); }

  /** How long after its time the frame in progress began, ms. */
  get lagMs(): number { return this.lag[this.row] / 50; }

  // ---- frame hooks (FrameHost.frame) ----
  /** At callback entry: `stamp` is the rAF timestamp. */
  frameBegin(stamp: number): void {
    const now = this.now();
    const i = this.frames & (FRAME_SLOTS - 1);
    this.row = i;
    this.d[0] = now;
    this.inFrame = true;
    this.t[i] = stamp;
    this.lag[i] = q02(now - stamp);
    const p = i * 8;
    this.ph[p] = 0; this.ph[p + 1] = 0; this.ph[p + 2] = 0; this.ph[p + 3] = 0;
    this.ph[p + 4] = 0; this.ph[p + 5] = 0; this.ph[p + 6] = 0; this.ph[p + 7] = 0;
    this.bpTop[i] = 0; this.bpMs[i] = 0;
    // A begin() whose end() an exception skipped does not outlive its frame.
    this.sp = 0;
  }
  /** Start timing phase `slot` (PH). */
  open(slot: number): void { this.ps[slot] = this.now(); }
  /** Add the time since `open(slot)` to the slot. */
  close(slot: number): void {
    if (!this.inFrame) return;
    const k = this.row * 8 + slot;
    this.ph[k] = sat16(this.ph[k] + (this.now() - this.ps[slot]) * 50);
  }
  /** `open(slot)`, remembering slot `inner` as it stands, so `closeExcept` leaves out what `inner` gains meanwhile. */
  openExcept(slot: number, inner: number): void {
    this.ps[slot] = this.now();
    this.psIn[slot] = this.inFrame ? this.ph[this.row * 8 + inner] : 0;
  }
  closeExcept(slot: number, inner: number): void {
    if (!this.inFrame) return;
    const k = this.row * 8 + slot;
    const gained = this.ph[this.row * 8 + inner] - this.psIn[slot];
    const add = (this.now() - this.ps[slot]) * 50 - (gained > 0 ? gained : 0);
    this.ph[k] = sat16(this.ph[k] + (add > 0 ? add : 0));
  }
  /** Add `ms` to phase slot `slot` of the frame in progress. */
  phase(slot: number, ms: number): void {
    if (!this.inFrame) return;
    const k = this.row * 8 + slot;
    this.ph[k] = sat16(this.ph[k] + ms * 50);
  }
  /** Around one beforeRender participant: keeps the costliest of the frame. */
  participantBegin(): void { this.d[7] = this.now(); }
  participantEnd(label: number): void {
    if (!this.inFrame) return;
    const q = q02(this.now() - this.d[7]);
    if (q > this.bpMs[this.row]) { this.bpMs[this.row] = q; this.bpTop[this.row] = label; }
  }
  /** The costliest beforeRender participant of this frame (`label` from `labelOf`). */
  beforeRenderTop(label: number, ms: number): void {
    if (!this.inFrame) return;
    this.bpTop[this.row] = label;
    this.bpMs[this.row] = q02(ms);
  }
  /** At callback exit. `flags` are this callback's (drawn, capSkip, idle, covered, pacedSkip). */
  frameEnd(flags: number, info?: RendererInfoLike | null): void {
    if (!this.inFrame) return;
    const i = this.row;
    const end = this.now();
    this.cpu[i] = q02(end - this.d[0]);
    this.d[8] = end;
    this.d[9] += end - this.d[0];
    let f = flags | this.sFlags;
    if (this.keyPending) { f |= HR_FLAG.hitchKey; this.keyPending = false; }
    this.flags[i] = f;
    this.arrMs[i] = q02(this.d[1]);
    this.arrMask[i] = this.pendMask >>> 0;
    this.upKB[i] = sat16(this.d[2]);
    this.d[1] = 0; this.pendMask = 0; this.d[2] = 0;
    let dp = 0, dg = 0;
    if (info) {
      const prog = info.programs ? info.programs.length : 0;
      const mem = info.memory;
      const geo = mem ? (mem.geometries ?? 0) + (mem.textures ?? 0) : 0;
      if (this.lastProg >= 0 && prog > this.lastProg) dp = prog - this.lastProg;
      if (this.lastGeo >= 0) dg = geo > this.lastGeo ? geo - this.lastGeo : this.lastGeo - geo;
      this.lastProg = prog; this.lastGeo = geo;
    }
    this.dProg[i] = sat8(dp);
    this.dGeo[i] = sat8(dg);
    this.notch[i] = this.sNotch;
    this.pr[i] = this.sPr;
    this.ex[i] = this.d[3]; this.ey[i] = this.d[4]; this.brg[i] = this.sBrg; this.v[i] = this.sV;
    this.inFrame = false;
    this.frames++;
  }

  // ---- state ----
  setNotch(n: number): void { this.sNotch = sat8(n); }
  setPixelRatio(r: number): void { this.sPr = sat8(r * 64); }
  /** Riding / aerial / covered: persistent flags OR-ed into every row. */
  setState(riding: boolean, aerial: boolean, covered: boolean): void {
    this.sFlags = (riding ? HR_FLAG.riding : 0) | (aerial ? HR_FLAG.aerial : 0) | (covered ? HR_FLAG.covered : 0);
  }
  /** Camera eye in metres (any fixed local frame), bearing in degrees, rider speed in m/s. */
  setMotion(xM: number, yM: number, bearingDeg: number, speedMs: number): void {
    const m = this.motion;
    m[0] = xM; m[1] = yM; m[2] = bearingDeg; m[3] = speedMs;
    this.commitMotion();
  }
  /** Take `motion` into the rows from now on. */
  commitMotion(): void {
    const m = this.motion;
    if (!this.origin) this.origin = [m[0], m[1]];
    this.d[3] = m[0] - this.origin[0];
    this.d[4] = m[1] - this.origin[1];
    let b = m[2] % 360; if (b > 180) b -= 360; else if (b < -180) b += 360;
    this.sBrg = (b * 100) | 0;
    this.sV = sat16(m[3] * 100);
  }

  // ---- marks ----
  /** Start timing a mark (nestable to 16). */
  begin(): void { if (this.sp < 16) this.stk[this.sp] = this.now(); this.sp++; }
  /** End the innermost `begin()` as one `kind` mark with `bytes` of declared upload. */
  end(kind: string, bytes = 0, id?: string | null): void {
    if (this.sp <= 0) return;
    this.sp--;
    if (this.sp >= 16) return;
    this.d[5] = this.stk[this.sp];
    this.d[6] = this.now() - this.d[5];
    this.commit(KIND_INDEX[kind] ?? KIND_INDEX.other, bytes, id);
  }
  /** Main-thread work of `kind` that started at `t0` and took `ms` (plus `bytes` of declared upload). */
  mark(kind: string, t0: number, ms: number, bytes = 0, id?: string | null): void {
    this.d[5] = t0; this.d[6] = ms;
    this.commit(KIND_INDEX[kind] ?? KIND_INDEX.other, bytes, id);
  }
  /** The mark in d[5] (t0) and d[6] (ms). */
  private commit(k: number, bytes: number, id: string | null | undefined): void {
    const bit = 1 << k;
    const ms = this.d[6];
    if (!(NOT_ARRIVAL_MASK & bit)) { this.d[1] += ms; if (this.d[5] + ms > this.d[8]) this.d[8] = this.d[5] + ms; }
    this.pendMask |= bit;
    if (bytes > 0) this.d[2] += bytes / 1024;
    if (ms < EVENT_MIN_MS && bytes < EVENT_MIN_BYTES && !(ALWAYS_STORE_MASK & bit)) return;
    const e = this.events & (EVENT_SLOTS - 1);
    this.et[e] = this.d[5];
    this.ems[e] = ms;
    this.ekind[e] = k;
    this.ewhere[e] = this.inFrame ? HR_WHERE.inFrame : HR_WHERE.offFrame;
    this.ewaited[e] = 0;
    this.ebytes[e] = bytes > 4294967295 ? 4294967295 : bytes > 0 ? bytes : 0;
    this.eid[e] = id ? this.labelOf(id) : 0;
    this.events++;
  }
  /**
   * `t0`, or the end of the last frame callback or mark when that came later: a slice whose start is only known as "the
   * last resume of any slice" (ownGround/frameBudget.ts) cannot have begun before main-thread work that ran after it.
   */
  clipStart(t0: number): number { return t0 > this.d[8] ? t0 : this.d[8]; }
  /** The label table index of `s`, interned (a Map hit: allocation-free when present). Never recycled while a row refers to it. */
  labelOf(s: string): number {
    const have = this.labelIndex.get(s);
    if (have !== undefined) return have;
    const L = this.labels;
    let i = this.labelFree.pop();
    if (i === undefined) {
      if (L.length >= LABEL_SLOTS) { this.collectLabels(); i = this.labelFree.pop(); }
      if (i === undefined) {
        if (L.length >= LABEL_SLOTS) { this.labelOverflows++; return LABEL_OTHER; }
        i = L.length;
      }
    }
    L[i] = s;
    this.labelIndex.set(s, i);
    return i;
  }
  /** Free every slot no live ring row (event ids, LoAF script ids, beforeRender tops) refers to. Runs only when the table is full. */
  collectLabels(): void {
    const L = this.labels, used = new Uint8Array(L.length);
    used[0] = 1; used[LABEL_OTHER] = 1;
    const ne = Math.min(this.events, EVENT_SLOTS), nl = Math.min(this.loafs, LOAF_SLOTS) * 3, nf = Math.min(this.frames + (this.inFrame ? 1 : 0), FRAME_SLOTS);
    for (let k = 0; k < ne; k++) used[this.eid[k]] = 1;
    for (let k = 0; k < nl; k++) used[this.lsid[k]] = 1;
    for (let k = 0; k < nf; k++) used[this.bpTop[k]] = 1;
    this.labelFree.length = 0;
    for (let i = L.length - 1; i >= 2; i--) if (!used[i]) {
      const s = L[i];
      if (s !== null) this.labelIndex.delete(s);
      L[i] = null;
      this.labelFree.push(i);
    }
  }

  // ---- off-frame evidence ----
  /** A LoAF entry (the observer callback: not the frame path). */
  loaf(start: number, duration: number, blocking: number, renderStart: number, styleStart: number, scripts: readonly { ms: number; label: string; inv: number }[]): void {
    const i = this.loafs & (LOAF_SLOTS - 1);
    this.lt[i] = start; this.ldur[i] = duration; this.lblock[i] = blocking;
    this.lrender[i] = renderStart ? renderStart - start : 0; this.lstyle[i] = styleStart ? styleStart - start : 0;
    for (let s = 0; s < 3; s++) {
      const x = scripts[s];
      this.lsms[i * 3 + s] = x ? x.ms : 0;
      this.lsid[i * 3 + s] = x ? this.labelOf(x.label) : 0;
      this.lsinv[i * 3 + s] = x ? x.inv : 0;
    }
    this.loafs++;
  }
  heap(t: number, mb: number): void {
    const i = this.heaps & (HEAP_SLOTS - 1);
    this.ht[i] = t; this.hmb[i] = mb;
    if (this.lastHeap >= 0 && mb !== this.lastHeap) this.heapDistinct++;
    this.lastHeap = mb;
    this.heaps++;
  }
  /** Heap values that change between 4 Hz samples look precise (Chrome otherwise buckets and caches them). */
  heapPrecise(): boolean { return this.heapDistinct >= 3; }
  /** Frame callback ms summed since the recorder began (the steal probe subtracts our own frames from its round trips). */
  ownFrameMs(): number { return this.d[9]; }
  /** A Compute Pressure 'cpu' reading; stored only when the state changes. */
  pressure(t: number, state: string): void {
    const k = PRESSURE_STATES.indexOf(state as PressureState);
    const v = k < 0 ? 0 : k;
    if (v === this.lastPressure) return;
    this.lastPressure = v;
    const i = this.pressures & (PRESSURE_SLOTS - 1);
    this.pt[i] = t; this.pstate[i] = v;
    this.pressures++;
  }
  /** One steal probe: scheduling delay (ms) the page did not spend in its own frames. */
  steal(ms: number): void {
    if (this.stealN < STEAL_SCRATCH) this.stealBuf[this.stealN++] = ms > 0 ? ms : 0;
  }
  /** Close the second at `t`: its median and max steal become one row (none when no probe landed). */
  stealSecond(t: number): void {
    const n = this.stealN;
    if (!n) return;
    const b = this.stealBuf;
    // Insertion sort of ≤ 16 values, in place.
    for (let a = 1; a < n; a++) { const x = b[a]; let c = a - 1; while (c >= 0 && b[c] > x) { b[c + 1] = b[c]; c--; } b[c + 1] = x; }
    const i = this.steals & (STEAL_SLOTS - 1);
    this.st[i] = t; this.smed[i] = q02(b[n >> 1]); this.smax[i] = q02(b[n - 1]); this.sn[i] = n;
    this.steals++;
    this.stealN = 0;
  }
  /** The hitch key: the next row carries the flag, and the press is an event. */
  hitchKey(t: number): void {
    this.keyTimes.push(t);
    if (this.keyTimes.length > 64) this.keyTimes.shift();
    this.keyPending = true;
    this.mark('hitch-key', t, 0);
  }

  // ---- snapshot and dump ----
  frameColumns(): Column[] {
    return [
      { name: 't', a: this.t, w: 1 }, { name: 'lag', a: this.lag, w: 1 }, { name: 'cpu', a: this.cpu, w: 1 }, { name: 'flags', a: this.flags, w: 1 },
      { name: 'ph', a: this.ph, w: 8 }, { name: 'bpTop', a: this.bpTop, w: 1 }, { name: 'bpMs', a: this.bpMs, w: 1 },
      { name: 'arrMs', a: this.arrMs, w: 1 }, { name: 'arrMask', a: this.arrMask, w: 1 }, { name: 'upKB', a: this.upKB, w: 1 },
      { name: 'dProg', a: this.dProg, w: 1 }, { name: 'dGeo', a: this.dGeo, w: 1 }, { name: 'notch', a: this.notch, w: 1 }, { name: 'pr', a: this.pr, w: 1 },
      { name: 'ex', a: this.ex, w: 1 }, { name: 'ey', a: this.ey, w: 1 }, { name: 'brg', a: this.brg, w: 1 }, { name: 'v', a: this.v, w: 1 },
    ];
  }
  eventColumns(): Column[] {
    return [
      { name: 't', a: this.et, w: 1 }, { name: 'ms', a: this.ems, w: 1 }, { name: 'kind', a: this.ekind, w: 1 }, { name: 'where', a: this.ewhere, w: 1 },
      { name: 'waited', a: this.ewaited, w: 1 }, { name: 'bytes', a: this.ebytes, w: 1 }, { name: 'id', a: this.eid, w: 1 },
    ];
  }
  loafColumns(): Column[] {
    return [
      { name: 't', a: this.lt, w: 1 }, { name: 'dur', a: this.ldur, w: 1 }, { name: 'block', a: this.lblock, w: 1 }, { name: 'render', a: this.lrender, w: 1 },
      { name: 'style', a: this.lstyle, w: 1 }, { name: 'sms', a: this.lsms, w: 3 }, { name: 'sid', a: this.lsid, w: 3 }, { name: 'sinv', a: this.lsinv, w: 3 },
    ];
  }
  heapColumns(): Column[] { return [{ name: 't', a: this.ht, w: 1 }, { name: 'mb', a: this.hmb, w: 1 }]; }
  pressureColumns(): Column[] { return [{ name: 't', a: this.pt, w: 1 }, { name: 'state', a: this.pstate, w: 1 }]; }
  stealColumns(): Column[] {
    return [{ name: 't', a: this.st, w: 1 }, { name: 'med', a: this.smed, w: 1 }, { name: 'max', a: this.smax, w: 1 }, { name: 'n', a: this.sn, w: 1 }];
  }

  /** Copy the rows of one ring whose stamp is at least `from`, oldest first; `carry` adds the last row before `from` (a state's value at the start). */
  private static take(cols: Column[], tcol: Float64Array, written: number, size: number, from: number, carry = false): Column[] {
    let n = 0;
    const have = Math.min(written, size);
    while (n < have && tcol[(written - 1 - n) & (size - 1)] >= from) n++;
    if (carry && n < have) n++;
    const first = written - n;
    return cols.map(c => {
      const Ctor = c.a.constructor as new (n: number) => Column['a'];
      const out = new Ctor(n * c.w);
      for (let r = 0; r < n; r++) {
        const src = ((first + r) & (size - 1)) * c.w;
        for (let k = 0; k < c.w; k++) out[r * c.w + k] = c.a[src + k];
      }
      return { name: c.name, a: out, w: c.w };
    });
  }

  /** The last `seconds` of every ring, copied (allocates: key time, not the frame path). */
  snapshot(seconds: number, header: Record<string, unknown> = {}): HitchSnapshot {
    const end = this.now(), from = end - seconds * 1000;
    return {
      header: {
        v: DUMP_VERSION, from, end, period: this.period, origin: this.origin, keyTimes: this.keyTimes.filter(k => k >= from),
        heapPrecise: this.heapPrecise(), kinds: [...HITCH_KINDS], phaseSlots: [...PHASE_SLOTS], invokers: [...INVOKERS],
        flags: { ...HR_FLAG }, units: { lag: 0.02, cpu: 0.02, ph: 0.02, bpMs: 0.02, arrMs: 0.02, upKB: 1, pr: 1 / 64, brg: 0.01, v: 0.01, med: 0.02, max: 0.02 },
        pressureStates: [...PRESSURE_STATES], pressureStatus: this.pressureStatus,
        hardwareConcurrency: (globalThis as { navigator?: { hardwareConcurrency?: number } }).navigator?.hardwareConcurrency ?? null,
        ...header,
      },
      frames: HitchRecorder.take(this.frameColumns(), this.t, this.frames, FRAME_SLOTS, from),
      events: HitchRecorder.take(this.eventColumns(), this.et, this.events, EVENT_SLOTS, from),
      loaf: HitchRecorder.take(this.loafColumns(), this.lt, this.loafs, LOAF_SLOTS, from),
      heap: HitchRecorder.take(this.heapColumns(), this.ht, this.heaps, HEAP_SLOTS, from),
      pressure: HitchRecorder.take(this.pressureColumns(), this.pt, this.pressures, PRESSURE_SLOTS, from, true),
      steal: HitchRecorder.take(this.stealColumns(), this.st, this.steals, STEAL_SLOTS, from),
      labels: [...this.labels],
    };
  }
  /** Re-read the LoAF ring into a snapshot (the key waits 500 ms for entries to arrive). */
  refreshLoaf(s: HitchSnapshot): void {
    s.loaf = HitchRecorder.take(this.loafColumns(), this.lt, this.loafs, LOAF_SLOTS, Number(s.header.from));
    s.labels = [...this.labels];
  }
  /** `"hr1:" + base64(deflate-raw(binary))` of the last `seconds`. */
  async dumpLast(seconds: number, header: Record<string, unknown> = {}): Promise<string> {
    return encodeSnapshot(this.snapshot(seconds, header));
  }
  /** The last `seconds` as classifier evidence, without encoding (the harness's in-page read). */
  evidence(seconds: number): DecodedDump {
    const s = this.snapshot(seconds);
    return snapshotDecoded(s);
  }
}

export interface HitchSnapshot {
  header: Record<string, unknown>;
  frames: Column[]; events: Column[]; loaf: Column[]; heap: Column[];
  /** Dump v3; absent in a snapshot built by an older encoder (tests write v2 dumps this way). */
  pressure?: Column[]; steal?: Column[];
  labels: (string | null)[];
}
/** Column groups in byte order: the v2 four, then v3's two (a v2 reader stops after `heap`). */
const GROUPS = ['frames', 'events', 'loaf', 'heap', 'pressure', 'steal'] as const;

// ---- binary ----
const TYPES: Record<string, new (b: ArrayBuffer, o?: number, n?: number) => Column['a']> = {
  Float64Array, Float32Array, Uint32Array, Uint16Array, Int16Array, Uint8Array,
};

/** The snapshot as one binary: u32 header length, header JSON, then every column's bytes in header order. */
export function snapshotBytes(s: HitchSnapshot): Uint8Array {
  const groups: Record<string, Column[]> = {};
  for (const g of GROUPS) if (s[g]) groups[g] = s[g]!;
  const cols: Record<string, [string, string, number][]> = {};
  const counts: Record<string, number> = {};
  for (const [g, cs] of Object.entries(groups)) {
    cols[g] = cs.map(c => [c.name, typeName(c.a), c.w]);
    counts[g] = cs.length ? cs[0].a.length / cs[0].w : 0;
  }
  const header = new TextEncoder().encode(JSON.stringify({ ...s.header, labels: s.labels, cols, counts }));
  let size = 4 + header.length;
  for (const cs of Object.values(groups)) for (const c of cs) size += c.a.byteLength;
  const out = new Uint8Array(size);
  new DataView(out.buffer).setUint32(0, header.length, true);
  out.set(header, 4);
  let at = 4 + header.length;
  for (const cs of Object.values(groups)) for (const c of cs) { out.set(new Uint8Array(c.a.buffer, c.a.byteOffset, c.a.byteLength), at); at += c.a.byteLength; }
  return out;
}

export interface DecodedDump {
  header: Record<string, any>;
  frames: Record<string, Column['a']>;
  events: Record<string, Column['a']>;
  loaf: Record<string, Column['a']>;
  heap: Record<string, Column['a']>;
  /** Empty (counts 0) for dumps before v3. */
  pressure: Record<string, Column['a']>;
  steal: Record<string, Column['a']>;
  labels: (string | null)[];
  counts: Record<string, number>;
}

/** A snapshot read as a decoded dump, without encoding it. */
export function snapshotDecoded(s: HitchSnapshot): DecodedDump {
  const map = (cs: Column[]) => Object.fromEntries(cs.map(c => [c.name, c.a]));
  const count = (cs: Column[]) => (cs.length ? cs[0].a.length / cs[0].w : 0);
  const p = s.pressure ?? [], st = s.steal ?? [];
  return {
    header: s.header, frames: map(s.frames), events: map(s.events), loaf: map(s.loaf), heap: map(s.heap), pressure: map(p), steal: map(st), labels: s.labels,
    counts: { frames: count(s.frames), events: count(s.events), loaf: count(s.loaf), heap: count(s.heap), pressure: count(p), steal: count(st) },
  };
}

export function bytesSnapshot(bin: Uint8Array): DecodedDump {
  const dv = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
  const hl = dv.getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(bin.subarray(4, 4 + hl)));
  let at = 4 + hl;
  const out: Record<string, Record<string, Column['a']>> = { frames: {}, events: {}, loaf: {}, heap: {}, pressure: {}, steal: {} };
  for (const g of GROUPS) {
    const n = header.counts?.[g] ?? 0;
    for (const [name, type, w] of (header.cols?.[g] ?? []) as [string, string, number][]) {
      const Ctor = TYPES[type];
      const per = (Ctor as unknown as { BYTES_PER_ELEMENT: number }).BYTES_PER_ELEMENT;
      const len = n * w * per;
      const buf = bin.slice(at, at + len).buffer; // aligned copy
      out[g][name] = new Ctor(buf, 0, n * w);
      at += len;
    }
  }
  const { labels, cols: _c, counts, ...rest } = header;
  return {
    header: rest, frames: out.frames, events: out.events, loaf: out.loaf, heap: out.heap, pressure: out.pressure, steal: out.steal,
    labels: labels ?? [], counts: { pressure: 0, steal: 0, ...counts },
  };
}

async function pipe(bytes: Uint8Array, stream: { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> }): Promise<Uint8Array> {
  const w = stream.writable.getWriter();
  void w.write(bytes as unknown as Uint8Array<ArrayBuffer>); void w.close();
  const chunks: Uint8Array[] = [];
  const r = stream.readable.getReader();
  for (;;) { const { value, done } = await r.read(); if (done) break; chunks.push(value); }
  let n = 0; for (const c of chunks) n += c.length;
  const out = new Uint8Array(n); let at = 0; for (const c of chunks) { out.set(c, at); at += c.length; }
  return out;
}

function toBase64(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000) as unknown as number[]);
  return btoa(s);
}
function fromBase64(s: string): Uint8Array {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeSnapshot(s: HitchSnapshot): Promise<string> {
  const z = await pipe(snapshotBytes(s), new CompressionStream('deflate-raw') as unknown as { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> });
  return 'hr1:' + toBase64(z);
}

export async function decodeDump(dump: string): Promise<DecodedDump> {
  if (!dump.startsWith('hr1:')) throw new Error('not a hitch dump (expected "hr1:")');
  const raw = await pipe(fromBase64(dump.slice(4)), new DecompressionStream('deflate-raw') as unknown as { readable: ReadableStream<Uint8Array>; writable: WritableStream<Uint8Array> });
  return bytesSnapshot(raw);
}

// ---- the page's recorder ----
type HitchGlobal = { __canalHitchRecorder?: HitchRecorder | null; location?: { search?: string } };

/** The page's recorder, or null under `?hitchRecorder=0`. Created on first use by whichever bundle asks first. */
export function hitchRecorder(): HitchRecorder | null {
  const g = globalThis as HitchGlobal;
  const have = g.__canalHitchRecorder;
  if (have !== undefined) return have;
  const off = /[?&]hitchRecorder=0\b/.test(g.location?.search ?? '');
  const rec = off ? null : new HitchRecorder();
  g.__canalHitchRecorder = rec;
  return rec;
}

/** One-line arrival mark: `const t0 = performance.now(); work(); hitchMark('kind', t0, performance.now() - t0, bytes, id)`. */
export function hitchMark(kind: HitchKind, t0: number, ms: number, bytes?: number, id?: string | null): void {
  const rec = hitchRecorder();
  if (rec) rec.mark(kind, t0, ms, bytes ?? 0, id);
}

/** Frame-path form (no double arguments): `hitchBegin(); work(); hitchEnd('kind', bytes, id)`. */
export function hitchBegin(): void { const rec = hitchRecorder(); if (rec) rec.begin(); }
export function hitchEnd(kind: HitchKind, bytes?: number, id?: string | null): void { const rec = hitchRecorder(); if (rec) rec.end(kind, bytes ?? 0, id); }

/** Time `fn` as one `kind` mark (allocation-free when `fn` is a stable function). */
export function hitchTimed<T>(kind: HitchKind, fn: () => T, bytes?: number, id?: string | null): T {
  const rec = hitchRecorder();
  if (!rec) return fn();
  rec.begin();
  try { return fn(); } finally { rec.end(kind, bytes ?? 0, id); }
}

/** For tests: drop the page's recorder so the next `hitchRecorder()` re-reads the flag. */
export function resetHitchRecorderForTests(rec?: HitchRecorder | null): void {
  (globalThis as HitchGlobal).__canalHitchRecorder = rec;
}
