// A model that draws its own awning over a store bay hides the live shop's board behind the cloth (33 names, 25 Dec 2026).
// The name then goes where Amsterdam's shops put it: on the awning's front edge. Pure; scripts/retail-bays/build.ts asks it
// for every bay that declares no sign place of its own.
import type { FoundAwning } from '../awningCensus.js';
import type { SignSlot } from './types.js';

type P2 = readonly [number, number];
/** A bay in its model's own metres (x, z): `a` to `b` from the viewer's left, its lintel at `y1`. */
export interface LocalBay { a: P2; b: P2; y1: number }

/** Where the live front would hang its board under the lintel, metres down from it. */
const BOARD = { topM: 0.15, footM: 0.65 } as const;
/** The strip a name takes from the cloth's lowest edge up: a single word is not legible in less. */
const STRIP_M = 0.36;

export function nameOnAwning(bay: LocalBay, awnings: readonly FoundAwning[], hexOf: (material: string) => string | undefined): SignSlot | undefined {
  const len = Math.hypot(bay.b[0] - bay.a[0], bay.b[1] - bay.a[1]); if (len < 0.5) return undefined;
  const u: P2 = [(bay.b[0] - bay.a[0]) / len, (bay.b[1] - bay.a[1]) / len], n: P2 = [-u[1], u[0]];
  for (const w of awnings) {
    const facing = Math.abs(w.out[0] * n[0] + w.out[1] * n[1]); if (facing < 0.95) continue;
    // The way out is the cloth's: a bay's own ends can be written either way round.
    const d: P2 = [w.at[0] - bay.a[0], w.at[1] - bay.a[1]], off = d[0] * w.out[0] + d[1] * w.out[1], s = d[0] * u[0] + d[1] * u[1];
    if (off < 0 || off - w.depthM / 2 > 1) continue;
    const from = Math.max(0, s - w.widthM / 2), to = Math.min(len, s + w.widthM / 2); if (to - from < 0.4 * len) continue;
    const covered = Math.min(w.topM, bay.y1 - BOARD.topM) - Math.max(w.footM, bay.y1 - BOARD.footM);
    if (covered < 0.25 * (BOARD.footM - BOARD.topM)) continue;
    if (w.footM < 1.9) return undefined;
    // The bay may stand a little askew to its awning (Willem de Zwijgerlaan 17): clear of the edge at both its ends, and of the bar along it.
    const side = n[0] * w.out[0] + n[1] * w.out[1] < 0 ? -1 : 1, edge = Math.max(...[-1, 1].map(k => {
      const reach = Math.min(w.widthM, len) / 2 * k, x = d[0] + w.out[0] * w.depthM / 2 - w.out[1] * reach, z = d[1] + w.out[1] * w.depthM / 2 + w.out[0] * reach;
      return (x * n[0] + z * n[1]) * side;
    }));
    const hex = hexOf(w.material), r = (v: number) => Math.round(v * 100) / 100;
    return { y0: w.footM, y1: r(w.footM + STRIP_M), outM: r(edge + 0.08), ...(hex ? { mount: 'letters' as const, behindHex: hex } : {}), ...(hex && (from > 0.05 || to < len - 0.05) ? { clearM: [[r(from), r(to)] as [number, number]] } : {}) };
  }
  return undefined;
}
