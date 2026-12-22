// Which live shop bays the compiled world leaves empty (check-empty-bays.ts). Pure.
import type { RetailBay } from '../../src/canalRecall/retailBays/types.ts';

export interface EmptyBay { pand: string; model: string; bays: number; why: 'in no cell' | 'not compiled' }

/** `compiled`: the bays on each building's compiled record; a building in no cell is absent. Only open bays are holes. */
export function emptyBays(table: Readonly<Record<string, readonly RetailBay[]>>, compiled: ReadonlyMap<string, readonly RetailBay[]>): EmptyBay[] {
  const out: EmptyBay[] = [];
  for (const [pand, bays] of Object.entries(table)) {
    const open = bays.filter(b => b.mode === 'open'), have = compiled.get(pand);
    if (!open.length) continue;
    const lost = open.filter(b => !have?.some(c => c.mode === 'open' && near(c.a, b.a) && near(c.b, b.b)));
    if (lost.length) out.push({ pand, model: lost[0].model, bays: lost.length, why: have ? 'not compiled' : 'in no cell' });
  }
  return out;
}
/** Within about 0.3 m: the same hole. */
const near = (p: readonly number[], q: readonly number[]) => Math.hypot((p[0] - q[0]) * 67968, (p[1] - q[1]) * 111320) < 0.3;
