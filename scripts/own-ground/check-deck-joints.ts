// Long measured decks (stackDecks.json) are kept in pieces. Does the level stay on the deck across every joint between two
// of them? Until 2026-12-25 neither piece had the line itself, and a corner of the deck top on it was drawn at the ground:
// a wall 10 m high under the motorway at each of the 172 joints. None may drop.
// Nor may a rider under the deck see the sky between them: each slab's underside stopped half a metre short (2026-12-26).
//
//   npm run check:deck-joints [-- --cells=<key>,…]
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import type { DeckProfile } from '../../src/canalRecall/elevation/bridgeDeck.ts';
import { measuredDeckBody } from '../../src/canalRecall/ownGround/decks.ts';
import { STACK_DECKS, type StackDeckFile } from '../../src/canalRecall/ownGround/stackDecks.ts';

type Vec2 = [number, number];
/** Two pieces that meet: their ids, the point, and the way along the road there (unit). */
export interface Joint { a: string; b: string; at: Vec2; along: Vec2 }

export function jointsOf(file: StackDeckFile, project: (p: Vec2) => Vec2): Joint[] {
  const by = new Map(file.decks.map(d => [d.id, d])), out: Joint[] = [];
  for (const d of file.decks) {
    const m = /^(.*)-(\d+)$/.exec(d.id), next = m && by.get(`${m[1]}-${Number(m[2]) + 1}`);
    if (!next) continue;
    const n = d.p.length, at = project([d.p[n - 1][0], d.p[n - 1][1]]), from = project([d.p[n - 2][0], d.p[n - 2][1]]), to = project([next.p[0][0], next.p[0][1]]), l = Math.hypot(at[0] - from[0], at[1] - from[1]);
    if (l > 0 && Math.hypot(to[0] - at[0], to[1] - at[1]) < 0.5) out.push({ a: d.id, b: next.id, at, along: [(at[0] - from[0]) / l, (at[1] - from[1]) / l] });
  }
  return out;
}

/** Read this far to either side of the centreline and of the joint, metres; on the line itself and every STEP_M beside it. */
const SIDE_M = 15, ACROSS_M = 0.5, NEAR_M = 1.5, STEP_M = 0.1, FAR_M = 3;
/** The deck stands clear of the ground, and a drop off it, metres. */
const CLEAR_M = 1.5, DROP_M = 0.5;

/** How far the deck reaches to the left and right of the centreline where two pieces meet: as far as both do. Their measured widths step by
 *  half a metre along the road, so a line just outside it can lie on the deck 3 m on: that is the deck's edge, not a joint. */
export function reachAt(j: Joint, decks: readonly { profile: DeckProfile }[]): { left: number; right: number } {
  const reach = { left: SIDE_M, right: SIDE_M };
  for (const [id, last] of [[j.a, true], [j.b, false]] as const) {
    const p = decks.find(d => d.profile.id === `OSM${id}`)?.profile; if (!p) continue;
    const i = last ? p.x.length - 1 : 0;
    for (const side of ['left', 'right'] as const) reach[side] = Math.min(reach[side], Math.max(p.halfWidth[i], (p.rideEdges ?? p.edges)?.[side][i] ?? 0));
  }
  return reach;
}

/** How wide, metres across the road, the level drops off the deck at a joint, and how deep. Lines on which the deck does not run on past both sides say nothing. */
export function dropAt(j: Joint, height: (x: number, y: number) => number, ground: (x: number, y: number) => number, reach = { left: SIDE_M, right: SIDE_M }): { wide: number; deep: number } {
  const at = (t: number, o: number): [number, number] => [j.at[0] + j.along[0] * t - j.along[1] * o, j.at[1] + j.along[1] * t + j.along[0] * o];
  let wide = 0, deep = 0;
  for (let o = -SIDE_M; o <= SIDE_M; o += ACROSS_M) {
    if (-o > reach.right || o > reach.left) continue;
    const deck = Math.min(...[-FAR_M, FAR_M].map(t => height(...at(t, o)))), floor = Math.max(...[-FAR_M, 0, FAR_M].map(t => ground(...at(t, o))));
    if (deck - floor < CLEAR_M) continue;
    const steps = Math.round(NEAR_M / STEP_M); let low = Infinity;
    for (let i = -steps; i <= steps; i++) low = Math.min(low, height(...at(i * STEP_M, o)));
    if (deck - low > DROP_M) { wide += ACROSS_M; deep = Math.max(deep, deck - low); }
  }
  return { wide, deep };
}

/** Over how much of the road's width, metres, a rider under the joint sees through the slab: no face of either body stands over the point. */
export function skyAt(j: Joint, bodies: readonly { positions: ArrayLike<number>; indices: ArrayLike<number> }[], reach: { left: number; right: number }): number {
  let open = 0;
  for (let o = Math.ceil(-reach.right + 0.25); o <= reach.left - 0.25; o += ACROSS_M) {
    const holed = [-0.4, -0.2, -0.05, 0.05, 0.2, 0.4].some(t => {
      const x = j.at[0] + j.along[0] * t - j.along[1] * o, y = j.at[1] + j.along[1] * t + j.along[0] * o;
      return !bodies.some(({ positions: P, indices: I }) => {
        for (let k = 0; k < I.length; k += 3) {
          const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ax = P[a] - x, ay = P[a + 1] - y, bx = P[b] - x, by = P[b + 1] - y, cx = P[c] - x, cy = P[c + 1] - y;
          // Seen from below: the face turns clockwise from above.
          if ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay) > -1e-6) continue;
          if (ax * by - bx * ay <= 1e-9 && bx * cy - cx * by <= 1e-9 && cx * ay - ax * cy <= 1e-9) return true;
        }
        return false;
      });
    });
    if (holed) open += ACROSS_M;
  }
  return open;
}

async function main(): Promise<void> {
  const ROOT = 'public/data/extracts/amsterdam', only = process.argv.find(a => a.startsWith('--cells='))?.slice(8).split(',');
  const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init();
  const cells = new Map<string, Joint[]>(); let seen = 0, bad = 0, sky = 0;
  for (const j of jointsOf(STACK_DECKS, p => toLocal(p[0], p[1]) as Vec2)) { const k = store.cellAt(...j.at); if (!only || only.includes(k)) cells.set(k, [...(cells.get(k) ?? []), j]); }
  for (const [key, joints] of [...cells].sort(([a], [b]) => (a < b ? -1 : 1))) {
    await store.cellInput(key, 0);
    for (const j of joints) {
      const reach = reachAt(j, store.surface.decks), bodies = store.surface.decks.filter(d => [`OSM${j.a}`, `OSM${j.b}`].includes(d.profile.id)).map(d => measuredDeckBody(d, store.surface.relief, () => false, -0.4, store.surface.height));
      const { wide, deep } = dropAt(j, store.surface.height, store.surface.relief, reach), [lng, lat] = fromLocal(...j.at); seen++;
      if (wide > 0) { bad++; console.log(`FAIL ${j.a} / ${j.b} (${key}): the level drops ${deep.toFixed(1)} m over ${wide} m of width at ${lat.toFixed(6)},${lng.toFixed(6)}`); }
      const open = skyAt(j, bodies, reach);
      if (open > 0) { sky++; console.log(`FAIL ${j.a} / ${j.b} (${key}): sky through the slab over ${open} m of width at ${lat.toFixed(6)},${lng.toFixed(6)}`); }
    }
    const r = store.cellRect(key); store.forgetCells(new Set(GroundStore.neighbours(key))); store.evictRelief((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, 2500);
  }
  console.log(`${seen} joints between deck pieces, ${bad} where the level drops off the deck, ${sky} where the sky shows through the slab`);
  if (bad || sky || !seen) process.exitCode = 1;
}
if (process.argv[1]?.endsWith('check-deck-joints.ts')) await main();
