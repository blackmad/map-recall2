/**
 * Blank walls a rider can see, on every model the game places (David 2026-12-22: "should we have a more general
 * double-check pass for overly windowless walls in GLBs?").
 *
 *   node --import tsx scripts/landmarks/blank-walls.ts                    # the gate: every model, exit 1 on a new blank wall
 *   node --import tsx scripts/landmarks/blank-walls.ts --id=nieuwe-kerk   # one or more models (comma list), with their patches
 *   node --import tsx scripts/landmarks/blank-walls.ts --out=<file.json>  # the ranked list, worst first
 *
 * The patches come from src/canalRecall/landmarks/blankElevation.ts. A patch counts when at least SEEN_MIN metres of
 * street or path within REACH_M look at it over the neighbouring roofs, and when no neighbour stands against it (a party
 * wall above a lower house). A wall of FAR_MIN_M2 or more also counts when it is only seen from farther off, across water
 * or a park (Narva-eiland's quay front, 107 x 15 m, was missed). Rank = area x metres of street that see it.
 *
 * The gate: a counted wall is fine when blank-walls-confirmed.json holds it (someone saw it blank on the cited panorama).
 * The rest is a debt per model in blank-walls-allowlist.json that may only fall: more unconfirmed wall than the entry fails,
 * and a model with no entry (a new one) may have none. Fix a wall by giving it the openings its photo shows
 * (`<id>-wall-windows.json`, wall-windows.ts), confirm it with the photo (blank-wall-photos.ts puts the two side by side),
 * then `--write` lowers the entries. `--write` never raises one.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {allSpecs, buildingsIn, readJson, ROOT, touching} from '../lib/placedFootprints';
import {Derived, codeKey, fileKey} from '../gate/derived';
import {loadMaterialSoup} from './material-soup';
import {placementFor, type SignatureModelSpec} from '../../src/canalRecall/landmarks/signaturePlacement';
import {blankPatches, CLASS_CODE, surfaceClass, type BlankPatch, type ElevationSoup} from '../../src/canalRecall/landmarks/blankElevation';

export const REACH_M = 60, SEEN_MIN = 8, EYE_M = 1.7, STEP_ALONG_M = 4;
/** A big wall over open water, a park or a square is seen from farther off: at least FAR_SEEN_MIN metres of street within FAR_REACH_M. */
export const FAR_REACH_M = 200, FAR_MIN_M2 = 150, FAR_SEEN_MIN = 40;
type LngLat = readonly [number, number];
const KY = 110_574, kx = (lat: number) => 111_320 * Math.cos(lat * Math.PI / 180);

/** A model's triangles in east/up/south metres round its anchor, as the game places it. */
export async function placedSoup(spec: SignatureModelSpec, file: string): Promise<{soup: ElevationSoup; anchor: LngLat; place: {deg: number; scale: number; origin: number[]; mirror: boolean} | null}> {
  const m = await loadMaterialSoup(file), P = m.positions, cls = m.materials.map(x => CLASS_CODE[surfaceClass(x)]);
  const triClass = Uint8Array.from(m.triMaterial, i => cls[i] ?? CLASS_CODE.wall), out = new Float32Array(P.length), mir = spec.mirror ? -1 : 1;
  let anchor: LngLat, deg: number, k = 1, c = [0, 0, 0], basis = spec.surveyed?.horizontalBasis;
  if (spec.surveyed) { anchor = spec.surveyed.anchor as LngLat; deg = spec.surveyed.northOffsetDegrees ?? 0; }
  else {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < P.length; i++) { const a = i % 3; min[a] = Math.min(min[a], P[i]); max[a] = Math.max(max[a], P[i]); }
    const p = placementFor(spec, {min: min as never, max: max as never});
    anchor = p.anchor as LngLat; deg = p.modelRotationDegrees - 90; k = p.scale; c = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2]; basis = undefined;
  }
  const r = deg * Math.PI / 180, xv = basis ? basis.x : [Math.cos(r), Math.sin(r)], zv = basis ? [-basis.y[0], -basis.y[1]] : [-Math.sin(r), Math.cos(r)];
  for (let i = 0; i < P.length; i += 3) {
    const x = (P[i] - c[0]) * k * mir, y = (P[i + 1] - c[1]) * k, z = (P[i + 2] - c[2]) * k;
    out[i] = xv[0] * x + zv[0] * z; out[i + 1] = y; out[i + 2] = xv[1] * x + zv[1] * z;
  }
  return {soup: {positions: out, indices: m.indices, triClass}, anchor, place: basis ? null : {deg, scale: k, origin: c, mirror: !!spec.mirror}};
}

// Points every STEP_ALONG_M along everything a rider can ride or look from, on a 50 m grid (local metres round the Dam).
const O: LngLat = [4.8926, 52.3731], KX = kx(O[1]);
const xy = (p: LngLat): [number, number] => [(p[0] - O[0]) * KX, (O[1] - p[1]) * KY];
const NOT_RIDDEN = /^(motorway|trunk|busway)/;
let streetGrid: Map<string, {x: number; y: number; name: string}[]> | undefined;
function streets() {
  if (streetGrid) return streetGrid;
  streetGrid = new Map();
  for (const s of readJson(`${ROOT}/public/data/extracts/amsterdam/streets-routing.json`) as {name: string; highway: string; path: [number, number][]}[]) {
    if (NOT_RIDDEN.test(s.highway)) continue;
    let left = 0;
    for (let i = 0; i + 1 < s.path.length; i++) {
      const [ax, ay] = xy([s.path[i][1], s.path[i][0]]), [bx, by] = xy([s.path[i + 1][1], s.path[i + 1][0]]), l = Math.hypot(bx - ax, by - ay);
      let d = left;
      for (; d < l; d += STEP_ALONG_M) { const x = ax + (bx - ax) * d / l, y = ay + (by - ay) * d / l, k = `${Math.floor(x / 50)},${Math.floor(y / 50)}`; (streetGrid.get(k) ?? streetGrid.set(k, []).get(k)!).push({x, y, name: s.name}); }
      left = d - l;
    }
  }
  return streetGrid;
}

interface Block {id: string; own: boolean; h: number; rings: [number, number][][]; box: [number, number, number, number]}
const inRing = (x: number, y: number, r: [number, number][]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const inside = (x: number, y: number, b: Block) => x >= b.box[0] && x <= b.box[2] && y >= b.box[1] && y <= b.box[3] && b.rings.some(r => inRing(x, y, r));

export interface SeenPatch extends BlankPatch {id: string; at: LngLat; seenM: number; street: string; party: boolean; rank: number;
  /** seen only from farther than REACH_M */ far?: true}

/** Which patches of a placed model are seen, from how much street, and whether a neighbour stands against them. */
/** `selfHides`: the patch lies on the registered outline, so its own house hides it too (missing-fronts.ts). */
export function seen(spec: SignatureModelSpec, anchor: LngLat, patches: BlankPatch[], selfHides = false): SeenPatch[] {
  const near = look(spec, anchor, patches, REACH_M, selfHides), wide = near.map((p, i) => ({p, i})).filter(({p}) => !p.party && p.seenM < SEEN_MIN && p.areaM2 >= FAR_MIN_M2);
  look(spec, anchor, wide.map(({i}) => patches[i]), FAR_REACH_M, selfHides).forEach((q, k) => { if (q.seenM >= FAR_SEEN_MIN) near[wide[k].i] = {...q, far: true}; });
  return near;
}

function look(spec: SignatureModelSpec, anchor: LngLat, patches: BlankPatch[], reach: number, selfHides: boolean): SeenPatch[] {
  const own = new Set(spec.suppressOsmIds ?? []), m = kx(anchor[1]), [ax, ay] = xy(anchor);
  if (!patches.length) return [];
  // The neighbours of the whole model once, in metres; each patch then keeps those within reach.
  const span = (reach + Math.max(...patches.map(p => Math.hypot(p.centre[0], p.centre[2]) + p.widthM))) / 60_000;
  const window = {w: anchor[0] - span, e: anchor[0] + span, s: anchor[1] - span, n: anchor[1] + span};
  const around: Block[] = touching(buildingsIn(window), window).map(b => {
    const rings = b.rings.map(q => q.map(v => xy(v as unknown as LngLat))), box: Block['box'] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const q of rings) for (const [x, y] of q) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y); }
    return {id: b.id, own: own.has(b.id), h: b.height ?? 8, rings, box};
  });
  return patches.map(p => {
    const cx = ax + p.centre[0], cy = ay + p.centre[2], r = p.bearingDeg * Math.PI / 180, nx = Math.sin(r), ny = -Math.cos(r), tx = -ny, ty = nx;
    const at: LngLat = [anchor[0] + p.centre[0] / m, anchor[1] - p.centre[2] / KY];
    const blocks = around.filter(b => Math.hypot(Math.max(b.box[0] - cx, 0, cx - b.box[2]), Math.max(b.box[1] - cy, 0, cy - b.box[3])) < reach);
    const along = [-0.35, 0, 0.35].map(k => [cx + tx * p.widthM * k, cy + ty * p.widthM * k] as const);
    const party = along.filter(([x, y]) => blocks.some(b => !b.own && inside(x + nx * 0.8, y + ny * 0.8, b))).length >= 2;
    // A block's own houses hide its back walls. The house the wall stands on does not: its outline reaches past a set-back wall, and its one
    // height is that of its tallest part, so it would hide every wall above its own annex.
    const blockers = blocks.filter(b => !b.own || selfHides || !along.some(([x, y]) => inside(x + nx * 0.4, y + ny * 0.4, b) || inside(x - nx * 0.8, y - ny * 0.8, b)));
    let seenN = 0; const names = new Map<string, number>(), R = Math.ceil((reach + 10) / 50), gx = Math.floor(cx / 50), gy = Math.floor(cy / 50);
    for (let i = gx - R; i <= gx + R; i++) for (let j = gy - R; j <= gy + R; j++) for (const q of streets().get(`${i},${j}`) ?? []) {
      const dx = q.x - cx, dy = q.y - cy, d = Math.hypot(dx, dy), front = dx * nx + dy * ny;
      if (d > reach || front < 1 || front / d < 0.34) continue; // flatter than 20 degrees along the wall: not read as a wall
      // Seen when the sight line to at least two of three points clears every roof between.
      let clear = 0;
      for (const [x, y] of along) {
        const l = Math.hypot(q.x - x, q.y - y), n = Math.ceil(l / 1.5); let ok = true;
        for (let s = 1; s < n && ok; s++) { const f = s / n, z = EYE_M + (p.centre[1] - EYE_M) * f, sx = q.x + (x + nx * 0.4 - q.x) * f, sy = q.y + (y + ny * 0.4 - q.y) * f; ok = !blockers.some(b => b.h > z && inside(sx, sy, b)); }
        if (ok) clear++;
      }
      if (clear >= 2) { seenN++; names.set(q.name, (names.get(q.name) ?? 0) + 1); }
    }
    const seenM = seenN * STEP_ALONG_M;
    return {...p, id: spec.id, at: [+at[0].toFixed(6), +at[1].toFixed(6)] as LngLat, seenM, street: [...names].filter(n => n[0]).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '', party, rank: Math.round(p.areaM2 * seenM / 10)};
  });
}

export interface ConfirmedBlank {id: string; at: LngLat; bearing: number; width: number; bottom: number; height: number; what: string; photo: string; date: string}
/** Is this patch part of a wall someone saw blank on a photo? Its middle lies on the confirmed wall, facing the same way. */
export function isConfirmed(p: Pick<SeenPatch, 'id' | 'at' | 'bearingDeg' | 'centre'>, list: ConfirmedBlank[]): boolean {
  return list.some(c => {
    if (c.id !== p.id || Math.abs(((p.bearingDeg - c.bearing + 540) % 360) - 180) > 20) return false;
    const e = (p.at[0] - c.at[0]) * kx(c.at[1]), n = (p.at[1] - c.at[1]) * KY, b = c.bearing * Math.PI / 180;
    return Math.abs(e * Math.cos(b) - n * Math.sin(b)) <= c.width / 2 + 2 && Math.abs(e * Math.sin(b) + n * Math.cos(b)) <= 4 && p.centre[1] >= c.bottom - 1 && p.centre[1] <= c.bottom + c.height + 1;
  });
}

/** The code whose text decides a model's plain patches (scripts/gate/derived.ts); who sees them is worked out every run. */
const BLANK_CODE = {files: ['scripts/landmarks/blank-walls.ts'], closures: ['src/canalRecall/landmarks/blankElevation.ts', 'src/canalRecall/landmarks/signaturePlacement.ts', 'scripts/landmarks/material-soup.ts']};

/** Unconfirmed square metres over a model's entry; a few metres of play for a street or a neighbour that moved in the data. */
export const SLACK_M2 = 40;
export const overDebt = (m2: number, allowed: number | undefined): boolean => allowed === undefined ? m2 > 0 : m2 > allowed + Math.max(SLACK_M2, allowed * 0.1);

const CONFIRMED = path.join(ROOT, 'scripts/landmarks/blank-walls-confirmed.json'), DEBT = path.join(ROOT, 'scripts/landmarks/blank-walls-allowlist.json');
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);

async function main() {
  const ids = arg('id')?.split(','), [k, n] = (arg('shard') ?? '0/1').split('/').map(Number);
  const specs = allSpecs().filter(s => !ids || ids.includes(s.id)).filter((_, i) => i % n === k), rows: SeenPatch[] = [];
  const verdicts = new Derived<{anchor: LngLat; patches: BlankPatch[]}>('blank-walls', codeKey(BLANK_CODE).key);
  let models = 0;
  for (const s of specs) {
    const file = path.join(ROOT, 'public/canal-drive', s.modelUrl.replace(/^\.\//, '').replace(/\?.*$/, ''));
    if (!fs.existsSync(file)) continue;
    models++;
    const t = Date.now(), {anchor, patches: plain} = await verdicts.through([s, fileKey(path.relative(ROOT, file))], async () => { const {soup, anchor} = await placedSoup(s, file); return {anchor, patches: blankPatches(soup)}; }, s.id), patches = seen(s, anchor, plain);
    rows.push(...patches);
    if (Date.now() - t > 5000) console.error(`${s.id}: ${Date.now() - t} ms`);
  }
  rows.sort((a, b) => b.rank - a.rank);
  if (arg('out')) fs.writeFileSync(arg('out')!, JSON.stringify({models, rows}, null, 0));
  const live = rows.filter(r => !r.party && !r.far && r.seenM >= SEEN_MIN), confirmed = (JSON.parse(fs.readFileSync(CONFIRMED, 'utf8')) as {walls: ConfirmedBlank[]}).walls, open = live.filter(r => !isConfirmed(r, confirmed));
  console.log(`${models} models, ${rows.length} plain patches, ${live.length} seen from a street and not against a neighbour, on ${new Set(live.map(r => r.id)).size} models; ${live.length - open.length} confirmed blank on a photo, ${open.length} not (${verdicts.summary()})`);
  const afar = rows.filter(r => r.far && !isConfirmed(r, confirmed));
  console.log(`${afar.length} more big walls are seen only from over ${REACH_M} m, on ${new Set(afar.map(r => r.id)).size} models`);
  if (ids) for (const r of rows) console.log(`${r.id.padEnd(34)} ${r.widthM}x${r.heightM} m from ${r.bottomM} m, faces ${r.bearingDeg}, seen ${r.seenM} m ${r.street}${r.far ? ' FROM AFAR' : ''}${r.party ? ' PARTY' : ''}${isConfirmed(r, confirmed) ? ' CONFIRMED' : ''} @ ${r.at[1]},${r.at[0]}`);
  const debt = JSON.parse(fs.readFileSync(DEBT, 'utf8')) as {note: string; models: Record<string, number>; far: Record<string, number>}, now = new Map<string, number>();
  for (const s of specs) now.set(s.id, 0);
  for (const r of open) now.set(r.id, (now.get(r.id) ?? 0) + r.areaM2);
  const over = [...now].filter(([id, m2]) => overDebt(m2, debt.models[id])), lower = [...now].filter(([id, m2]) => debt.models[id] !== undefined && m2 < debt.models[id]);
  for (const [id, m2] of over) {
    console.error(`BLANK WALL ${id}: ${m2} m2 of plain wall seen from the street without a photo saying so, ${debt.models[id] === undefined ? 'a model without an entry may have none' : `allowed ${debt.models[id]}`}`);
    for (const r of open.filter(q => q.id === id).slice(0, 4)) console.error(`     ${r.widthM} x ${r.heightM} m from ${r.bottomM} m, faces ${r.bearingDeg}, seen from ${r.street || 'a path'} @ ${r.at[1]},${r.at[0]}`);
  }
  // walls seen only from afar have a debt of their own: it may only fall too
  const nowFar = new Map<string, number>(specs.map(s => [s.id, 0]));
  for (const r of afar) nowFar.set(r.id, (nowFar.get(r.id) ?? 0) + r.areaM2);
  const overFar = [...nowFar].filter(([id, m2]) => overDebt(m2, debt.far[id])), lowerFar = [...nowFar].filter(([id, m2]) => debt.far[id] !== undefined && m2 < debt.far[id]);
  for (const [id, m2] of overFar) console.error(`BLANK WALL ${id}: ${m2} m2 of plain wall seen only from afar, ${debt.far[id] === undefined ? 'a model without an entry may have none' : `allowed ${debt.far[id]}`}; largest faces ${afar.find(r => r.id === id)!.bearingDeg} @ ${afar.find(r => r.id === id)!.at[1]},${afar.find(r => r.id === id)!.at[0]}`);
  if (process.argv.includes('--write')) for (const [id, m2] of lowerFar) if (m2) debt.far[id] = m2; else delete debt.far[id];
  if (process.argv.includes('--write') && (lower.length || lowerFar.length)) {
    for (const [id, m2] of lower) if (m2) debt.models[id] = m2; else delete debt.models[id];
    fs.writeFileSync(DEBT, JSON.stringify(debt, null, 1) + '\n');
    console.log(`lowered ${lower.length + lowerFar.length} entries`);
  } else if (lower.length + lowerFar.length) console.log(`${lower.length + lowerFar.length} models are under their entry (--write lowers them)`);
  if (over.length + overFar.length) { console.error('Give the wall the openings its photo shows (<id>-wall-windows.json), or confirm it in blank-walls-confirmed.json with the photo: blank-wall-photos.ts puts them side by side.'); process.exitCode = 1; }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
