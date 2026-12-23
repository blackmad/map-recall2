/**
 * The film clock. A machine without a graphics card needs seconds to draw one good frame, so a screen recording of the
 * game there is a slideshow. Here the game's time only moves when the film asks for the next frame: every frame of the
 * video is a finished picture, 1/fps of game time after the one before, however long it took to draw.
 *
 * `installFilmClock` runs in the page before the game does. Until `__film.hold()` the clock is the real one, so loading
 * behaves as always. After it, `requestAnimationFrame`, `performance.now`, `Date` and CSS animations move by `step(ms)`.
 * Timers stay real: the loaders and workers use them, and they must run while the picture waits.
 */
export interface FilmWindow {
  hold(): void;
  step(ms: number): void;
  pump(): void;
  now(): number;
}

export function installFilmClock(): void {
  const w = window as any;
  const realRaf = w.requestAnimationFrame.bind(w), realCancel = w.cancelAnimationFrame.bind(w), realNow = performance.now.bind(performance), RealDate = Date;
  let held = false, now = 0, dateOffset = 0, nextId = 1;
  let queue = new Map<number, (t: number) => void>();
  const passed = new Map<number, number>();
  w.requestAnimationFrame = (run: (t: number) => void) => {
    const id = nextId++;
    if (held) queue.set(id, run);
    // Asked for before the hold but due after it: it joins the held queue instead of running on the real clock.
    else passed.set(id, realRaf((t: number) => { passed.delete(id); if (held) queue.set(id, run); else run(t); }));
    return id;
  };
  w.cancelAnimationFrame = (id: number) => { queue.delete(id); const real = passed.get(id); if (real !== undefined) { realCancel(real); passed.delete(id); } };
  performance.now = () => (held ? now : realNow());
  w.Date = class extends RealDate {
    constructor(...args: unknown[]) { if (args.length) super(...(args as [number])); else super(held ? now + dateOffset : RealDate.now()); }
    static now(): number { return held ? now + dateOffset : RealDate.now(); }
  };
  const fire = (): void => { const due = queue; queue = new Map(); for (const run of due.values()) { try { run(now); } catch (e) { console.error(e); } } };
  w.__film = {
    hold() { now = realNow(); dateOffset = RealDate.now() - now; held = true; },
    now: () => now,
    /** The next frame of the film. */
    step(ms: number) {
      now += ms;
      for (const a of document.getAnimations()) {
        // A stepped animation ends by itself when its time passes its end, so what follows it (a card closing) still happens.
        try { if (a.playState === 'running') a.pause(); if (a.playState === 'paused') { const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity), t = Number(a.currentTime ?? 0) + ms; if (t >= end) a.finish(); else a.currentTime = t; } } catch { /* a detached element */ }
      }
      fire();
    },
    /** Draw again without moving time, so that what has finished loading gets installed. */
    pump: fire,
  };
}
