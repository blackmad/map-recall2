// What the detail governor's levers cannot buy back in one drawn frame's interval (cp1 §4 excuse rule,
// docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md; cp3 §4 measured it on David's ride). Read synchronously
// from the hitch flight recorder (hitchRecorder.ts) at the frame's `render` event, allocation-free:
//   - arrival ms: arrival-kind marks overlapping the interval (event ring, marks of 0.5 ms or more);
//   - unnamed entry lag: the callback's entry lag less the off-frame arrivals that ran in the interval (they delay entry
//     too, and are already counted);
//   - phase excess: non-submit phase time above PHASE_EXCESS_FACTOR x that phase's running median, less the in-frame
//     arrivals (they run inside a phase, and are already counted).
// Submit (GL back-pressure: how a loaded GPU shows on the main thread) and idle waits are never excused; a steadily
// slow phase is its own median, so a slow device still steps down. Declared upload bytes in the interval feed the
// governor's upload quiet period.
//
// Only public recorder fields are read, so a recorder created by another bundle's (older) copy of hitchRecorder.ts works
// the same; kind indices are append-only across copies.

import { EVENT_SLOTS, FRAME_SLOTS, HITCH_KINDS, HR_WHERE, PH, isArrivalKind, kindIndex } from './hitchRecorder.js';

/** Phase time above this many times its running median is excess. */
export const PHASE_EXCESS_FACTOR = 1.5;
/** Running-median ring per phase slot; the median counts once the ring is full (no partial views on the frame path). */
export const PHASE_RING = 32;
/** Full label-place passes at or above this ms are excused (CPU text layout cannot be bought back by GPU notches). */
export const LABEL_PLACE_EXCUSE_MS = 4;
/** Phase slots that may be excused: every slot but submit and post (post is not closed at the render event). */
const EXCUSABLE_SLOTS = [PH.sim, PH.game, PH.sync, PH.beforeRender, PH.shadow, PH.labels] as const;
const ARRIVAL_BY_INDEX: boolean[] = HITCH_KINDS.map(k => isArrivalKind(k));
const LABEL_PLACE_INDEX = kindIndex('label-place');

/** The recorder fields read here (a HitchRecorder, or a test double). */
export interface ExcuseSource {
  readonly frames: number;
  readonly t: ArrayLike<number>;
  readonly lag: ArrayLike<number>;
  readonly ph: ArrayLike<number>;
  readonly events: number;
  readonly et: ArrayLike<number>;
  readonly ems: ArrayLike<number>;
  readonly ekind: ArrayLike<number>;
  readonly ewhere: ArrayLike<number>;
  readonly ebytes: ArrayLike<number>;
}

export class GovernorExcuse {
  /** The last measure's parts, ms (for probes and tests). */
  arrivalMs = 0;
  lagMs = 0;
  phaseMs = 0;
  /** The last measure's declared upload bytes. */
  uploadBytes = 0;
  private cursor = 0;
  private readonly ring = new Float64Array(EXCUSABLE_SLOTS.length * PHASE_RING);
  private readonly scratch = new Float64Array(PHASE_RING);
  private samples = 0;

  constructor(private readonly source: () => ExcuseSource | null) {}

  /** The excused ms of the interval (`intervalMs` ending at `now`), clamped to the interval. */
  measure(intervalMs: number, now: number): number {
    this.arrivalMs = 0; this.lagMs = 0; this.phaseMs = 0; this.uploadBytes = 0;
    const rec = this.source();
    if (!rec || !(intervalMs > 0)) return 0;
    const start = now - intervalMs;
    // Arrival marks committed since the last measure, charged by their overlap with the interval (a cursor left behind
    // by frames not measured, a menu say, falls out by time).
    let inArr = 0, offArr = 0, bytes = 0;
    let e = this.cursor;
    if (rec.events - e > EVENT_SLOTS) e = rec.events - EVENT_SLOTS;
    for (; e < rec.events; e++) {
      const i = e & (EVENT_SLOTS - 1);
      const t0 = rec.et[i], ms = rec.ems[i], t1 = t0 + ms;
      if (!(t1 > start) || t0 > now) continue;
      bytes += rec.ebytes[i];
      const kindIdx = rec.ekind[i];
      if (!ARRIVAL_BY_INDEX[kindIdx] && !(kindIdx === LABEL_PLACE_INDEX && ms >= LABEL_PLACE_EXCUSE_MS)) continue;
      const over = Math.min(t1, now) - Math.max(t0, start);
      if (!(over > 0)) continue;
      if (rec.ewhere[i] === HR_WHERE.offFrame || rec.ewhere[i] === HR_WHERE.idle) offArr += over; else inArr += over;
    }
    this.cursor = rec.events;
    // The callback in progress: its row is written from frameBegin until frameEnd. A render outside a callback
    // (FrameHost.redraw) finds a row from an earlier lap of the ring, too old to be this interval's.
    const r = rec.frames & (FRAME_SLOTS - 1), stamp = rec.t[r];
    let lag = 0, excess = 0;
    if (stamp <= now && now - stamp <= intervalMs + 50) {
      lag = Math.max(0, rec.lag[r] / 50 - offArr);
      excess = this.phaseExcess(rec, r);
      excess = Math.max(0, excess - inArr);
    }
    this.arrivalMs = inArr + offArr; this.lagMs = lag; this.phaseMs = excess; this.uploadBytes = bytes;
    return Math.min(intervalMs, inArr + offArr + lag + excess);
  }

  /** Non-submit phase time above PHASE_EXCESS_FACTOR x each slot's running median; then this frame joins the medians. */
  private phaseExcess(rec: ExcuseSource, r: number): number {
    const full = this.samples >= PHASE_RING, at = this.samples % PHASE_RING, sc = this.scratch;
    let excess = 0;
    for (let s = 0; s < EXCUSABLE_SLOTS.length; s++) {
      const v = rec.ph[r * 8 + EXCUSABLE_SLOTS[s]] / 50, base = s * PHASE_RING;
      if (full) {
        for (let k = 0; k < PHASE_RING; k++) sc[k] = this.ring[base + k];
        sc.sort();
        const med = (sc[PHASE_RING / 2 - 1] + sc[PHASE_RING / 2]) / 2;
        const over = v - PHASE_EXCESS_FACTOR * med;
        if (over > 0) excess += over;
      }
      this.ring[base + at] = v;
    }
    this.samples++;
    return excess;
  }
}
