// The declared ends of the measured decks (step 7 of the plan against gaps, docs/handoffs/step7-decks-20261225.md).
//
// AHN has no ground under a bridge, and the hole it leaves runs on past the measured deck, 1 to 5 m at most ends. The deck stopped
// where it was measured, so the street behind it fell into that hole and climbed out again. Here every end that goes to ground gets
// its line: the first place past the deck where the ground is sound again, stands at the road's level and stays there. The deck keeps
// its level up to that line, over the whole width, and both sides take the one height written with it (`pin`).
//
// An end is left alone where another measured deck carries on, and where the ground never comes back to the road's level within
// REACH_M: a real drop, or a deck that is missing. Those are counted, and nothing is guessed for them.
//
//   node --import tsx scripts/own-ground/stage-deck-ends.ts [--report=<file>] [--to=<file>]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { STACK_DECKS, type DeckEnd, type DeckSide } from '../../src/canalRecall/ownGround/stackDecks.ts';
import { LANDING_TAIL_M, type Vec2 } from '../../src/canalRecall/ownGround/surface.ts';

export const STEP_M = 0.5, REACH_M = 12, /** Sound: it stays so for this long. */ SOUND_M = 8, /** Steeper than this per metre is the side of a hole. */ SOUND_SLOPE = 0.12;
/** The road may come down (or up) to the ground this fast on its way to the line, and never needs less room than MEET_M of height. */
export const MEET_GRADE = 0.05, MEET_M = 0.05;
/** Another piece whose line passes this near past the end, at the end's level, carries on there. */
const JOIN_M = 4, JOIN_Z_M = 1;

/**
 * How far past a deck's end its line lies, metres, or null. `ground[i]`: the ground i * STEP_M past the end, `z` the deck's level there.
 */
export function landingAt(z: number, ground: readonly number[]): number | null {
  const last = Math.round(REACH_M / STEP_M), run = Math.round(SOUND_M / STEP_M);
  for (let i = 0; i <= last; i++) {
    if (Math.abs(ground[i] - z) > Math.max(MEET_M, MEET_GRADE * i * STEP_M)) continue;
    let sound = true;
    for (let j = i; j < i + run && sound; j++) sound = j + 1 < ground.length && Math.abs(ground[j + 1] - ground[j]) <= SOUND_SLOPE * STEP_M;
    if (sound) return i * STEP_M;
  }
  return null;
}

/** The road may lie this much higher or lower at its side than in its middle, metres; and the whole width stays so for ACROSS_M. */
export const CAMBER_M = 0.4, ACROSS_M = 4, /** Off by this much over TILT_LANES lanes just past the line, the road there lies on a bank of its own: a level line across it would end in a wall. */ TILT_M = 1, TILT_LANES = 3, /** Unless there is a hole to carry it over: the ground on the centreline this far below the deck's end. */ HOLE_M = 0.5;
/**
 * The hole often ends at a slant: the line moves on from `m` until the ground is sound over the whole width. `columns[c][i]`: the ground
 * i * STEP_M past the end in one lane, `middle` the same on the centreline. Null: it never is within REACH_M.
 */
export function soundAcross(m: number, middle: readonly number[], columns: readonly (readonly number[])[]): number | null {
  const run = Math.round(ACROSS_M / STEP_M);
  for (let i = Math.round(m / STEP_M); i <= Math.round(REACH_M / STEP_M); i++) {
    let sound = true;
    for (let j = i; j <= i + run && sound; j++) sound = columns.every(c => Math.abs(c[j] - middle[j]) <= CAMBER_M);
    if (sound) return i * STEP_M;
  }
  return null;
}

/** The deck's levels on the way to its line: straight from its own to the ground's. */
export function levelsTo(z: number, pin: number, m: number): { d: number; z: number }[] {
  const n = Math.max(1, Math.ceil(m / 2));
  return Array.from({ length: n }, (_, k) => ({ d: m * (k + 1) / n, z: z + (pin - z) * (k + 1) / n }));
}

/** Decks side by side: their lines run alike (cosine), at most SIDE_APART_M apart and this near in height; a lean steeper than SIDE_LEAN is no road. */
export const SIDE_STEP_M = 4, SIDE_APART_M = 14, SIDE_LEVEL_M = 0.6, SIDE_COS = 0.97, SIDE_LEAN = 0.06, SIDE_MIN_M = 12;
type Line = { id: string; pts: readonly Vec2[]; z: readonly number[] };
/**
 * The line where two decks touch: halfway between their own lines, as their drawn edges are (groundStore.ts `nearer`), at the mean of
 * their levels. `paved`: surveyed deck paving there. A stretch where the paving does not run through from one to the other is a gap.
 */
export function sideLines(a: Line, b: Line, paved: (x: number, y: number) => boolean): { pts: Vec2[]; z: number[] }[] {
  const out: { pts: Vec2[]; z: number[] }[] = []; let run: { pts: Vec2[]; z: number[] } = { pts: [], z: [] };
  const flush = () => { if (run.pts.length > 1 && (run.pts.length - 1) * SIDE_STEP_M >= SIDE_MIN_M) out.push(run); run = { pts: [], z: [] }; };
  for (let i = 1; i < a.pts.length; i++) {
    const [ax, ay] = a.pts[i - 1], dx = a.pts[i][0] - ax, dy = a.pts[i][1] - ay, l = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.ceil(l / SIDE_STEP_M));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const t = k / n, x = ax + dx * t, y = ay + dy * t, z = a.z[i - 1] + (a.z[i] - a.z[i - 1]) * t;
      let d = Infinity, qx = 0, qy = 0, qz = 0, cos = 0;
      for (let j = 1; j < b.pts.length; j++) {
        const [bx, by] = b.pts[j - 1], ex = b.pts[j][0] - bx, ey = b.pts[j][1] - by, e2 = ex * ex + ey * ey || 1, u = ((x - bx) * ex + (y - by) * ey) / e2;
        if (u < 0 || u > 1) continue;
        const g = Math.hypot(bx + ex * u - x, by + ey * u - y);
        if (g < d) { d = g; qx = bx + ex * u; qy = by + ey * u; qz = b.z[j - 1] + (b.z[j] - b.z[j - 1]) * u; cos = Math.abs(ex * dx + ey * dy) / (Math.sqrt(e2) * l); }
      }
      const step = Math.abs(qz - z), m = Math.ceil(d / 0.5);
      let ok = d >= 1.5 && d <= SIDE_APART_M && cos >= SIDE_COS && step <= SIDE_LEVEL_M && step / d <= SIDE_LEAN;
      for (let q = 0; ok && q <= m; q++) ok = paved(x + (qx - x) * q / m, y + (qy - y) * q / m);
      if (ok) { run.pts.push([(x + qx) / 2, (y + qy) / 2]); run.z.push((z + qz) / 2); } else flush();
    }
  }
  flush();
  return out;
}

/** Striped: this much lower, or higher, than the ground at both sides, STRIPE_M metres off or less; sampled this far before and past the line. */
export const STRIPE_STEP_M = 0.3, STRIPE_M = 4, STRIPE_ALONG_M = 7;
/**
 * The share of the ground round a line that lies in stripes: the height data has two levels there in turn. As much of it high as low: a hole's side
 * falls one way, and a narrow embankment (109377788-0) is high ground alone.
 */
export function stripedShare(relief: (x: number, y: number) => number, a: Vec2, b: Vec2): number {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, h = Math.SQRT1_2;
  const ways: Vec2[] = [[ux, uy], [-uy, ux], [(ux - uy) * h, (uy + ux) * h], [(ux + uy) * h, (uy - ux) * h]]; let all = 0, high = 0, low = 0;
  for (let t = 0; t <= l; t++) for (let o = -STRIPE_ALONG_M; o <= STRIPE_ALONG_M; o++) {
    const x = a[0] + ux * t - uy * o, y = a[1] + uy * t + ux * o, z = relief(x, y); if (Number.isNaN(z)) continue;
    const sides = ways.flatMap(([dx, dy]) => Array.from({ length: STRIPE_M }, (_, r) => [relief(x + dx * (r + 1), y + dy * (r + 1)) - z, relief(x - dx * (r + 1), y - dy * (r + 1)) - z]));
    all++; if (sides.some(([p, q]) => Math.max(p, q) < -STRIPE_STEP_M)) high++; if (sides.some(([p, q]) => Math.min(p, q) > STRIPE_STEP_M)) low++;
  }
  return all ? 2 * Math.min(high, low) / all : 0;
}

/** The height data's own steps: this much, metres, between points UNEVEN_M apart, with level ground on both sides of it. */
export const UNEVEN_MIN_M = 0.08, UNEVEN_MAX_M = 0.35, UNEVEN_LEVEL_M = 0.04, UNEVEN_M = 0.75;
/** The share of the ground round a line (STRIPE_ALONG_M before and past it) that has such a step, each half metre. A slope and the side of a hole are none. */
export function unevenShare(relief: (x: number, y: number) => number, a: Vec2, b: Vec2): number {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, r = UNEVEN_M; let all = 0, steps = 0;
  const step = (x: number, y: number, dx: number, dy: number) => { const z = relief(x, y), d = Math.abs(relief(x + dx, y + dy) - z); return d > UNEVEN_MIN_M && d < UNEVEN_MAX_M && Math.abs(relief(x - dx, y - dy) - z) < UNEVEN_LEVEL_M && Math.abs(relief(x + 2 * dx, y + 2 * dy) - relief(x + dx, y + dy)) < UNEVEN_LEVEL_M; };
  for (let t = 0; t <= l; t += 0.5) for (let o = -STRIPE_ALONG_M; o <= STRIPE_ALONG_M; o += 0.5) {
    const x = a[0] + ux * t - uy * o, y = a[1] + uy * t + ux * o;
    all++; if (step(x, y, r, 0) || step(x, y, 0, r)) steps++;
  }
  return all ? steps / all : 0;
}

async function main(): Promise<void> {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), ROOT = 'public/data/extracts/amsterdam';
  const store = new GroundStore(async p => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { roads: true, deckEndLines: false });
  await store.init();
  const inner = store as unknown as { ensureRelief(b: number[]): Promise<void>; roadCell(k: string): Promise<never>; deckGround(x: number, y: number): number }, datum = store.surface.datumNAP;
  const decks = STACK_DECKS.decks.map(d => ({ id: d.id, name: d.name ?? '', pts: d.p.map(q => toLocal(q[0], q[1]) as Vec2), z: d.p.map(q => q[2] - datum) }));
  const ends: DeckEnd[] = [], left: { id: string; end: 0 | 1; name: string; at: [number, number]; why: string; ground: number[] }[] = [], slanted: object[] = [];
  const work = decks.flatMap(d => ([0, 1] as const).map(end => { const q = end ? d.pts[d.pts.length - 1] : d.pts[0]; return { d, end, q, cell: store.cellAt(q[0], q[1]) }; })).sort((a, b) => (a.cell < b.cell ? -1 : a.cell > b.cell ? 1 : 0));
  let cell = '', index: RoadIndex | null = null;
  for (const { d, end, q, cell: k } of work) {
    const n = d.pts.length, z = end ? d.z[n - 1] : d.z[0];
    let j = end ? n - 2 : 1;
    while (j > 0 && j < n - 1 && Math.hypot(d.pts[j][0] - q[0], d.pts[j][1] - q[1]) < 4) j += end ? -1 : 1;
    const l = Math.hypot(q[0] - d.pts[j][0], q[1] - d.pts[j][1]) || 1, ux = (q[0] - d.pts[j][0]) / l, uy = (q[1] - d.pts[j][1]) / l;
    const past = (m: number): Vec2 => [q[0] + ux * m, q[1] + uy * m];
    const carried = (m: number) => { const [x, y] = past(m); return decks.some(o => o !== d && o.pts.some((b, i) => { if (!i) return false; const a = o.pts[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < JOIN_M && Math.abs(o.z[i - 1] + (o.z[i] - o.z[i - 1]) * t - z) < JOIN_Z_M; })); };
    if (carried(2) && carried(5)) continue;
    await inner.ensureRelief([q[0] - 50, q[1] - 50, q[0] + 50, q[1] + 50]);
    const ground = Array.from({ length: Math.round((REACH_M + SOUND_M) / STEP_M) + 2 }, (_, i) => { const [x, y] = past(i * STEP_M); return store.surface.relief(x, y); });
    const at = fromLocal(q[0], q[1]), where: [number, number] = [+at[1].toFixed(6), +at[0].toFixed(6)], m = landingAt(z, ground);
    const leave = (why: string) => left.push({ id: d.id, end, name: d.name, at: where, why, ground: ground.map(g => +(g - z).toFixed(2)) });
    if (m === null) { leave('the ground does not come back to its level'); continue; }
    if (k !== cell) { index = new RoadIndex([null, ...await Promise.all(GroundStore.neighbours(k).map(c => inner.roadCell(c)))] as never); cell = k; }
    // The road itself must go on there: a line across a lawn declares nothing.
    const street = (x: number, y: number) => index!.classAt(x, y) !== null || index!.onDeck(x, y);
    // As wide as the surveyed deck a little way in.
    const reach = (sg: 1 | -1) => { let w = 1.5; for (const inn of [2, 4, 6, 8]) { let last = 0; const [x, y] = past(-inn); for (let t = 0; t <= 30 && t - last <= 1.5; t += 0.5) if (index!.onDeck(x - uy * sg * t, y + ux * sg * t)) last = t; w = Math.max(w, last); } return w; };
    const wl = reach(1), wr = reach(-1), lanes: number[][] = [];
    for (let o = -wr + 0.5; o <= wl - 0.5; o++) {
      const lane = ground.map((_, i) => { const [x, y] = past(i * STEP_M); return [x - uy * o, y + ux * o] as Vec2; });
      // Only where the survey has a street past the end: beside it the bank may fall away.
      if (lane.slice(4, 25).filter(q => street(q[0], q[1])).length >= 16) lanes.push(lane.map(q => store.surface.relief(q[0], q[1])));
    }
    const wide = soundAcross(m, ground, lanes); if (wide === null) slanted.push({ id: d.id, end, name: d.name, at: where });
    const line = Math.max(wide ?? m, STEP_M), [lx, ly] = past(line);
    if (!street(lx, ly)) { leave('no surveyed street where the ground is sound'); continue; }
    const after = Math.round((line + LANDING_TAIL_M) / STEP_M);
    if (wide === null && z - Math.min(...ground.slice(0, Math.round(line / STEP_M) + 1)) < HOLE_M && lanes.filter(c => Math.abs(c[after] - ground[after]) > TILT_M).length >= TILT_LANES) { leave('no hole there, and the street lies on a slope across the line'); continue; }
    const pin = store.surface.relief(lx, ly), ll = (x: number, y: number): [number, number] => { const p = fromLocal(x, y); return [+p[0].toFixed(7), +p[1].toFixed(7)]; };
    const striped = +stripedShare(store.surface.relief, [lx - uy * wl, ly + ux * wl], [lx + uy * wr, ly - ux * wr]).toFixed(2);
    const uneven = +unevenShare(store.surface.relief, [lx - uy * wl, ly + ux * wl], [lx + uy * wr, ly - ux * wr]).toFixed(3);
    ends.push({ id: d.id, end, p: levelsTo(z, pin, line).map(s => { const [x, y] = past(s.d); return [...ll(x, y), +(s.z + datum).toFixed(3)] as [number, number, number]; }), line: [ll(lx - uy * wl, ly + ux * wl), ll(lx + uy * wr, ly - ux * wr)], pin: +(pin + datum).toFixed(3), basis: line <= 5 && wide !== null ? 'measured' : 'derived', joins: 'ground', ...(striped ? { striped } : {}), ...(uneven ? { uneven } : {}) });
  }
  ends.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : a.end - b.end));
  const sides: DeckSide[] = [], R = 60;
  const boxes = decks.map(d => [Math.min(...d.pts.map(p => p[0])), Math.min(...d.pts.map(p => p[1])), Math.max(...d.pts.map(p => p[0])), Math.max(...d.pts.map(p => p[1]))]);
  const indexes = new Map<string, RoadIndex>(), indexAt = async (k: string) => { let v = indexes.get(k); if (!v) { if (indexes.size > 3) indexes.delete(indexes.keys().next().value!); indexes.set(k, v = new RoadIndex([null, ...await Promise.all(GroundStore.neighbours(k).map(c => inner.roadCell(c)))] as never)); } return v; };
  const order = decks.map((_, i) => i).sort((i, j) => { const a = store.cellAt(...decks[i].pts[0]), b = store.cellAt(...decks[j].pts[0]); return a < b ? -1 : a > b ? 1 : i - j; });
  for (const i of order) for (let j = 0; j < decks.length; j++) {
    const a = decks[i], b = decks[j], p = boxes[i], q = boxes[j];
    if (!(a.id < b.id) || p[0] > q[2] + SIDE_APART_M || p[2] < q[0] - SIDE_APART_M || p[1] > q[3] + SIDE_APART_M || p[3] < q[1] - SIDE_APART_M) continue;
    // Another deck between the two: they do not touch.
    const ix = await indexAt(store.cellAt(...a.pts[0])), dist = (d: Line, x: number, y: number) => { let v = Infinity; for (let k = 1; k < d.pts.length; k++) { const [ax, ay] = d.pts[k - 1], dx = d.pts[k][0] - ax, dy = d.pts[k][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); v = Math.min(v, Math.hypot(ax + dx * t - x, ay + dy * t - y)); } return v; };
    const others = decks.filter((o, k) => k !== i && k !== j && boxes[k][0] < p[2] + R && boxes[k][2] > p[0] - R && boxes[k][1] < p[3] + R && boxes[k][3] > p[1] - R);
    const paved = (x: number, y: number) => ix.onDeck(x, y) && !others.some(o => { const v = dist(o, x, y); return v < dist(a, x, y) && v < dist(b, x, y); });
    for (const s of sideLines(a, b, paved)) sides.push({ decks: [a.id, b.id], line: s.pts.map((p, k) => { const g = fromLocal(p[0], p[1]); return [+g[0].toFixed(7), +g[1].toFixed(7), +(s.z[k] + datum).toFixed(3)] as [number, number, number]; }) });
  }
  sides.sort((a, b) => { const x = a.decks.join(' '), y = b.decks.join(' '); return x < y ? -1 : x > y ? 1 : a.line[0][0] - b.line[0][0]; });
  writeFileSync(arg('to') ?? 'src/canalRecall/ownGround/deckEnds.json', `{"note":"stage-deck-ends.ts; m NAP","ends":[\n${ends.map(e => JSON.stringify(e)).join(',\n')}\n],"sides":[\n${sides.map(s => JSON.stringify(s)).join(',\n')}\n]}\n`);
  if (arg('report')) writeFileSync(arg('report')!, JSON.stringify({ ends, left, slanted, sides }, null, 1));
  console.log(`${sides.length} side lines between ${new Set(sides.map(s => s.decks.join(' '))).size} pairs of decks, ${sides.reduce((m, s) => m + (s.line.length - 1) * SIDE_STEP_M, 0)} m`);
  const by = new Map<string, number>(); for (const e of left) by.set(e.why, (by.get(e.why) ?? 0) + 1);
  console.log(`${work.length} ends, ${work.length - ends.length - left.length} carried on by another deck, ${ends.length} declared (${ends.filter(e => e.basis === 'measured').length} within 5 m, ${slanted.length} not sound over the whole width); left: ${[...by].map(([w, c]) => `${c} ${w}`).join('; ')}`);
}
if (process.argv[1]?.endsWith('stage-deck-ends.ts')) void main();
