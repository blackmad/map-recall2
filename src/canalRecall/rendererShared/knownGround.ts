// Things that stand on the relief wait for it (random rides 2026-12-22, Ookmeerweg and Buikslotermeerplein: a café's
// chairs, screens and parasols hung a storey up). Until a place's relief has loaded its height is not known; taking 0
// (the canal streets' level) for it left everything in the polders, 2 to 4 m lower, floating. A layer leaves such
// things out and draws them on its next rebuild, which the arriving ground asks for (refreshGroundBases).
export type GroundBase = ((lngLat: [number, number]) => number | null | undefined) | null;

/** The things whose ground height is known; all of them where no ground is hooked up (a flat world). */
export function onKnownGround<T extends { lng: number; lat: number }>(things: readonly T[], base: GroundBase): T[] {
  return base ? things.filter(t => Number.isFinite(base([t.lng, t.lat]) ?? NaN)) : [...things];
}

/**
 * The ground's height under each of a layer's things, asked once: a layer that rebuilds every 15 m asked three times a
 * thing a rebuild, a third of all its work in a ride (2026-12-27). Only a known height is kept. The layer calls `reset`
 * when the ground says that it changed (refreshGroundBases), as a thing that stands still would keep its height until then.
 */
export class GroundHeights {
  private held = new WeakMap<object, number>();
  reset(): void { this.held = new WeakMap(); }
  at(thing: { lng: number; lat: number }, base: GroundBase): number | undefined {
    const known = this.held.get(thing);
    if (known !== undefined) return known;
    const h = base?.([thing.lng, thing.lat]) ?? NaN;
    if (!Number.isFinite(h)) return undefined;
    this.held.set(thing, h);
    return h;
  }
}

/**
 * Asks again for the things a layer left out. The arriving ground does not always ask for a rebuild: on a phone the last
 * relief lands after the last `refreshGroundBases`, and the Van Houweningenstraat stayed without one car (2026-12-22).
 * `check` after every rebuild with the things that should have been drawn; `again` runs once some left-out one has a height.
 */
export class GroundWait {
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(private readonly again: () => void, private readonly everyMs = 600) {}
  check<T extends { lng: number; lat: number }>(things: readonly T[], base: () => GroundBase): void {
    this.cancel();
    const missing = base() ? things.filter(t => !onKnownGround([t], base()).length) : [];
    if (!missing.length) return;
    // A few spread over the lot tell as much as all of them; the ground outside its own ring never comes, and costs this look only.
    const step = Math.ceil(missing.length / 12), few = missing.filter((_, i) => i % step === 0);
    const look = () => { this.timer = null; if (onKnownGround(few, base()).length) this.again(); else this.timer = setTimeout(look, this.everyMs); };
    this.timer = setTimeout(look, this.everyMs);
  }
  cancel(): void { if (this.timer) clearTimeout(this.timer); this.timer = null; }
}

/** Places looked up a check, however many things wait. */
const WAIT_SAMPLES = 64;
/**
 * The things a build left out for want of ground. A place's first height can arrive with no new ground revision to
 * announce it, so a layer that builds once per place (the markets) asks `arrived` now and then and builds again:
 * a ride that started at the Albert Cuypmarkt had no stalls all the way down it (2026-12-22, phone).
 */
export class LeftOutWait {
  private waiting: { lng: number; lat: number }[] = [];
  note(all: readonly { lng: number; lat: number }[], known: readonly unknown[], base: GroundBase): void {
    if (base && known.length < all.length) for (const t of all) if (!Number.isFinite(base([t.lng, t.lat]) ?? NaN)) this.waiting.push(t);
  }
  clear(): void { this.waiting = []; }
  arrived(base: GroundBase): boolean {
    const n = this.waiting.length;
    if (!n || !base) return false;
    const step = Math.max(1, Math.floor(n / WAIT_SAMPLES));
    for (let i = 0; i < n; i += step) if (Number.isFinite(base([this.waiting[i].lng, this.waiting[i].lat]) ?? NaN)) return true;
    return false;
  }
}
