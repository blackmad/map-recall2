/**
 * The publish wave, staged (lane publish-wave 2026-12-01, `?loadSlice=publish`). The building-tile streamer hands the
 * resident list on once a frame at most, and the game's listeners used to take it in one animation-frame callback: the
 * pyramidal roofs and the overview footprints (`tiles-publish deliver`, 3-9 ms) and the facade regroup (`features-set`,
 * 10-26 ms). In David's load stretch that pair was in 31 of 84 long frames (docs/handoffs/real-pose-ranking-20261130.md).
 *
 * Staged, each listener is a stage and a frame runs one stage: the next, round from where the last frame stopped, whose
 * last value is not the latest. A slice stage (the facade layer's cache warm) returns false while it has work left and
 * is called again next frame, at most `maxSliceFrames` frames in a row; after that the next stage runs anyway (it
 * computes whatever was not warmed, as it always did). A value pushed mid-way does not send the stages back to the
 * start: the stages after the current one take it, then the round comes back to the ones before, so every listener ends
 * on the latest list and none starves while lists keep coming.
 *
 * Nothing is drawn differently, only later: a stage runs a frame or a few after the one before. While something waits
 * on the view (`hurried()`, the loading hold) every stage runs at once, as before; `flush()` does that on demand.
 */
export interface PublishStage<T> {
  readonly name: string;
  /** Take `value`. A slice stage returns false while it has work left (called again next frame); anything else is done. */
  run(value: T, budgetMs: number): boolean | void;
  /** A slice stage: may take several frames (bounded by maxSliceFrames). */
  readonly slice?: boolean;
}

export interface PublishStageDeps {
  /** Call `cb` on the next animation frame. */
  frame(cb: () => void): void;
  /** Whether something waits on the view now: every stage then runs at once. */
  hurried(): boolean;
}

/** ms a slice stage may take in one frame. */
export const PUBLISH_SLICE_MS = 3;
/** Frames a slice stage may take for one value before the stages after it run anyway. */
export const PUBLISH_MAX_SLICE_FRAMES = 8;
/**
 * With `?loadSlice=regroup` the warm stage also groups tiles ahead, and a regroup call that finds tiles cold computes
 * them in its own frame (7-15 ms at David's pose, round 3 of lane regroup-slice): the warm may take this many frames.
 */
export const PUBLISH_MAX_SLICE_FRAMES_REGROUP = 24;

const NONE: unique symbol = Symbol('none');

export class StagedPublish<T> {
  private latest: T | typeof NONE = NONE;
  /** Per stage: the value it last finished (or gave up slicing) with. */
  private readonly done: (T | typeof NONE)[];
  private sliceFrames = 0;
  /** The stage the next frame looks at first: a newer value does not send the stages back to the start (no starving). */
  private cursor = 0;
  private scheduled = false;
  private disposed = false;
  /** Diagnostics: values pushed, frames run, stage runs by name. */
  readonly stats = { pushes: 0, frames: 0, runs: {} as Record<string, number> };

  constructor(private readonly stages: readonly PublishStage<T>[], private readonly deps: PublishStageDeps,
    private readonly sliceMs = PUBLISH_SLICE_MS, private readonly maxSliceFrames = PUBLISH_MAX_SLICE_FRAMES) {
    this.done = stages.map(() => NONE);
  }

  /** A new value for every stage (the latest wins). */
  push(value: T): void {
    if (this.disposed) return;
    this.stats.pushes++;
    this.latest = value;
    if (this.deps.hurried()) { this.flush(); return; }
    this.schedule();
  }

  /** Some stage has not yet taken the latest value. */
  get pending(): boolean {
    if (this.latest === NONE) return false;
    for (const d of this.done) if (d !== this.latest) return true;
    return false;
  }

  /** Run every stage still behind the latest value now, slices to the end. */
  flush(): void {
    const value = this.latest;
    if (value === NONE || this.disposed) return;
    for (let i = 0; i < this.stages.length; i++) {
      if (this.done[i] === value) continue;
      const stage = this.stages[i];
      try { while (stage.run(value, Infinity) === false) { /* a slice with an infinite budget finishes */ } }
      catch (error) { console.warn(`[publish] ${stage.name} failed`, error); }
      this.count(stage.name);
      this.done[i] = value;
    }
    this.sliceFrames = 0;
    this.cursor = 0;
  }

  /** Stop: no stage runs again. */
  dispose(): void { this.disposed = true; this.latest = NONE; }

  private schedule(): void {
    if (this.scheduled || this.disposed) return;
    this.scheduled = true;
    this.deps.frame(() => { this.scheduled = false; this.step(); });
  }

  /** One frame: the next stage, from where the last frame stopped, that is behind the latest value (all while hurried). */
  private step(): void {
    const value = this.latest;
    if (value === NONE || this.disposed) return;
    if (this.deps.hurried()) { this.flush(); return; }
    this.stats.frames++;
    const n = this.stages.length;
    for (let k = 0; k < n; k++) {
      const i = (this.cursor + k) % n;
      if (this.done[i] === value) continue;
      const stage = this.stages[i];
      let finished = true;
      try {
        if (stage.slice) finished = stage.run(value, this.sliceMs) !== false || ++this.sliceFrames >= this.maxSliceFrames;
        else stage.run(value, this.sliceMs);
      } catch (error) { console.warn(`[publish] ${stage.name} failed`, error); finished = true; }
      this.count(stage.name);
      if (finished) { this.done[i] = value; this.sliceFrames = 0; this.cursor = (i + 1) % n; } else this.cursor = i;
      break;
    }
    if (this.pending) this.schedule();
  }

  private count(name: string): void { this.stats.runs[name] = (this.stats.runs[name] ?? 0) + 1; }
}
