// Things that stand on the relief wait for it (random rides 2026-12-22, Ookmeerweg and Buikslotermeerplein: a café's
// chairs, screens and parasols hung a storey up). Until a place's relief has loaded its height is not known; taking 0
// (the canal streets' level) for it left everything in the polders, 2 to 4 m lower, floating. A layer leaves such
// things out and draws them on its next rebuild, which the arriving ground asks for (refreshGroundBases).
export type GroundBase = ((lngLat: [number, number]) => number | null | undefined) | null;

/** The things whose ground height is known; all of them where no ground is hooked up (a flat world). */
export function onKnownGround<T extends { lng: number; lat: number }>(things: readonly T[], base: GroundBase): T[] {
  return base ? things.filter(t => Number.isFinite(base([t.lng, t.lat]) ?? NaN)) : [...things];
}

/** Places looked up a check, however many things wait. */
const WAIT_SAMPLES = 64;
/**
 * The things a build left out for want of ground. A place's first height can arrive with no new ground revision to
 * announce it, so a layer that builds once per place (the markets) asks `arrived` now and then and builds again:
 * a ride that started at the Albert Cuypmarkt had no stalls all the way down it (2026-12-22, phone).
 */
export class GroundWait {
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
