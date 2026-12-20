// See-through bays, part 2 (David 2026-12-20 "fix those please"; note 8caeed2e, Kinki/Sleutelkoning, Haarlemmerdijk,
// pand 0363100012167796). A store's ground-storey cells are laid out from the buildings that share its chunk: the row it
// stands in sets the window cell. Its walls chunk (`near:`, hundreds of buildings) and its rooms / cell-rooms chunks (a
// handful of stores) therefore cut the glass in one place and built the room in another (cell 9.7-11.7 m cut, no room).
// A room list now carries, beside its stores, the buildings within LAYOUT_RINGS rings of touching neighbours of each
// (from the same `near:` list), marked ROOM_LAYOUT_ONLY: they shape the row and draw nothing (threeBuildingMesh
// ChunkOptions.layoutOnly). `?roomLayout=0` (ROOM_LAYOUT=0) off.
import { ROOM_LAYOUT_ONLY, type Feature } from './threeBuildingFeatures.js';

export function roomLayoutOn(): boolean {
  const g = globalThis as { __canalRecallRoomLayout?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRoomLayout === 'boolean') return g.__canalRecallRoomLayout;
  return !/[?&]roomLayout=0\b/.test(g.location?.search ?? '') && g.process?.env?.ROOM_LAYOUT !== '0';
}

/** Rings of touching neighbours a room list takes (the Kinki row needed 2; one more for margin). */
export const LAYOUT_RINGS = 3;
/** Two footprints touch when a vertex of one lies within this of a vertex of the other (degrees, about 0.7 m x 1.1 m). */
const SNAP = 1e-5;

function ringsOf(f: Feature): number[][] {
  const out: number[][] = [];
  const walk = (c: unknown): void => { if (!Array.isArray(c) || !c.length) return; if (typeof (c[0] as unknown[])?.[0] === 'number') { for (const p of c as number[][]) if (typeof p[0] === 'number' && typeof p[1] === 'number') out.push(p); return; } for (const r of c) walk(r); };
  walk((f.geometry as { coordinates?: unknown })?.coordinates);
  return out;
}
const cellKey = (x: number, y: number) => `${x},${y}`;

/** A vertex index of one `near:` list: which features have a vertex in each SNAP cell. */
export class TouchIndex {
  private readonly cells = new Map<string, Feature[]>();
  private readonly keys = new Map<Feature, Array<[number, number]>>();
  constructor(list: readonly Feature[]) {
    for (const f of list) {
      const ks: Array<[number, number]> = [];
      for (const [lng, lat] of ringsOf(f)) {
        const x = Math.round(lng / SNAP), y = Math.round(lat / SNAP);
        ks.push([x, y]);
        const k = cellKey(x, y), l = this.cells.get(k);
        if (!l) this.cells.set(k, [f]); else if (l[l.length - 1] !== f) l.push(f);
      }
      this.keys.set(f, ks);
    }
  }
  /** The features touching `f` (a vertex within one SNAP cell of one of its own). */
  touching(f: Feature): Set<Feature> {
    const out = new Set<Feature>();
    for (const [x, y] of this.keys.get(f) ?? []) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const g of this.cells.get(cellKey(x + i, y + j)) ?? []) if (g !== f) out.add(g);
    return out;
  }
  /** `members`' neighbours out to `rings` rings of touching, members themselves left out. */
  around(members: readonly Feature[], rings = LAYOUT_RINGS): Feature[] {
    const seen = new Set<Feature>(members);
    let front = [...members];
    for (let r = 0; r < rings && front.length; r++) {
      const next: Feature[] = [];
      for (const f of front) for (const g of this.touching(f)) if (!seen.has(g)) { seen.add(g); next.push(g); }
      front = next;
    }
    return [...seen].filter(f => !members.includes(f));
  }
}

const marked = new WeakMap<Feature, Feature>();
/** `f` marked layout-only; one copy per feature, so a room list keeps its identity between regroups. */
export function layoutOnly(f: Feature): Feature {
  let m = marked.get(f);
  if (!m) { m = { ...f, properties: { ...f.properties, [ROOM_LAYOUT_ONLY]: true } }; marked.set(f, m); }
  return m;
}
