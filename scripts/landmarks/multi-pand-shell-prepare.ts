/**
 * BAG + 3DBAG shell source for a bespoke landmark over several whole panden: a housing block or court of terraced houses
 * (lane blocks-zuid-hoven-20261206; generalises burgerziekenhuis-prepare.ts from two panden to any number).
 *
 *   node --import tsx scripts/landmarks/multi-pand-shell-prepare.ts <id> <pand>[,<pand>...] [out.json]
 *
 * Runs bag-shell-prepare.ts per pand (BAG PDOK WFS CC0, 3DBAG LoD2.2 CC BY 4.0; cached in .cache/pand-reference) and merges
 * them into scripts/landmarks/<id>-footprints.json in the frame of the first pand: x east, z south, y above each pand's own
 * 3DBAG ground. `nativeRings` / `facadeRings` hold one ring per pand, `extraBagIds` the panden after the first (so
 * catalogue-entry-from-shell.ts suppresses them all), `facadeRing` the first pand's.
 * Party walls: a wall whose every vertex lies on another pand's BAG outline (< 0.3 m) is inside the block and dropped,
 * unless it stands higher than the other side's walls on that line (the step where a taller house meets a lower one):
 * those keep their shell wall, as the exterior face above the lower roof.
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

type Surf = {type: string; rings: number[][][]};
type Src = {bagId: string; anchorRD: number[]; anchor: number[]; groundNAP: number; attributes: Record<string, number | null>; sources: Record<string, string>; nativeRing: number[][]; facadeRing: number[][]; surfaces: Surf[]};

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** Distance from (x, z) to a closed ring's outline. */
export function toRing(ring: number[][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz));
  }
  return best;
}

/**
 * The surfaces of every pand with party walls dropped. `rings[k]` is pand k's BAG ring, `surfaces[k]` its shell, both in one
 * frame. A wall of pand k on pand j's outline is dropped when j has a wall on the same line (every vertex within 0.3 m of
 * pand k's outline, overlapping in plan) whose top reaches within 0.2 m of this wall's top.
 */
export function dropPartyWalls(rings: number[][][], surfaces: Surf[][]): {surfaces: Surf[]; pandOf: number[]; dropped: number} {
  const onRing = (s: Surf, ring: number[][]) => s.type === 'WallSurface' && s.rings[0].every(p => toRing(ring, p[0], p[2]) < 0.3);
  const out: Surf[] = [], pandOf: number[] = [];
  let dropped = 0;
  surfaces.forEach((list, k) => list.forEach(s => {
    if (s.type === 'WallSurface') {
      const top = Math.max(...s.rings[0].map(p => p[1]));
      const xs = s.rings[0].map(p => p[0]), zs = s.rings[0].map(p => p[2]);
      const inside = rings.some((ring, j) => j !== k && onRing(s, ring) && surfaces[j].some(o => {
        if (!onRing(o, rings[k])) return false;
        const ox = o.rings[0].map(p => p[0]), oz = o.rings[0].map(p => p[2]);
        const overlap = Math.min(Math.max(...xs), Math.max(...ox)) - Math.max(Math.min(...xs), Math.min(...ox)) > -0.05
          && Math.min(Math.max(...zs), Math.max(...oz)) - Math.max(Math.min(...zs), Math.min(...oz)) > -0.05;
        return overlap && Math.max(...o.rings[0].map(p => p[1])) >= top - 0.2;
      }));
      if (inside) { dropped++; return; }
    }
    out.push(s); pandOf.push(k);
  }));
  return {surfaces: out, pandOf, dropped};
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ID = process.argv[2], PANDS = (process.argv[3] ?? '').split(',').filter(Boolean), OUT = process.argv[4] ?? `scripts/landmarks/${ID}-footprints.json`;
  if (!ID || !PANDS.length) { console.error('usage: multi-pand-shell-prepare.ts <id> <pand,...> [out.json]'); process.exit(2); }
  fs.mkdirSync('.cache', {recursive: true});
  const parts: Src[] = PANDS.map(p => {
    const tmp = `.cache/${ID}-${p}.json`;
    execFileSync('node', ['--import', 'tsx', 'scripts/landmarks/bag-shell-prepare.ts', ID, p, tmp], {stdio: 'ignore'});
    return JSON.parse(fs.readFileSync(tmp, 'utf8')) as Src;
  });
  const [A] = parts;
  const moved = parts.map(s => {
    const dx = s.anchorRD[0] - A.anchorRD[0], dz = -(s.anchorRD[1] - A.anchorRD[1]);
    const mv = (p: number[]) => [r3(p[0] + dx), r3(p[1] + dz)];
    return {...s, nativeRing: s.nativeRing.map(mv), facadeRing: s.facadeRing.map(mv),
      surfaces: s.surfaces.map(f => ({type: f.type, rings: f.rings.map(r => r.map(p => [r3(p[0] + dx), p[1], r3(p[2] + dz)]))}))};
  });
  const {surfaces, pandOf, dropped} = dropPartyWalls(moved.map(s => s.nativeRing), moved.map(s => s.surfaces));
  const out = {
    id: ID, bagId: PANDS[0], extraBagIds: PANDS.slice(1),
    anchorRD: A.anchorRD, anchor: A.anchor, groundNAP: A.groundNAP, groundsNAP: parts.map(s => s.groundNAP),
    coordinateConvention: `native east/south metres from the anchor of pand ${PANDS[0]}; y above the 3DBAG ground of the pand each surface belongs to`,
    sources: Object.fromEntries(parts.flatMap(s => Object.entries(s.sources).map(([k, v]) => [`${k}-${s.bagId}`, v]))),
    attributes: Object.fromEntries(parts.map(s => [s.bagId, s.attributes])),
    nativeRing: moved[0].nativeRing, nativeRings: moved.map(s => s.nativeRing),
    facadeRing: moved[0].facadeRing, facadeRings: moved.map(s => s.facadeRing),
    surfaces, surfacePand: pandOf,
  };
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log(OUT, 'panden', PANDS.length, 'surfaces', surfaces.length, 'party walls dropped', dropped, 'grounds', Math.min(...out.groundsNAP), '..', Math.max(...out.groundsNAP));
}
