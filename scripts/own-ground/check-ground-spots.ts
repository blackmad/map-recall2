// Ground pins for the named places (lane G1 of the Ground v2 plan, issue #376): every G0 named place
// (groundRegressions.ts GROUND_SPOTS) keeps its shard area under the ceiling G1 measured (+5 %), the Kranenbergpad
// window keeps its ground (float and > 5 cm poke) bounded, Overschiestraat's three tunnel ways stay one slot (--levels: clear to ride under the deck), and no
// closed tunnel mouth stands without a tunnel way ahead in G0's cells (portal sanity). Node only, the worker's build path
// (GroundStore.cellInput + buildCell, production defaults), about two minutes.
//
//   node --import tsx scripts/own-ground/check-ground-spots.ts           exit 1 on a failed pin
//   node --import tsx scripts/own-ground/check-ground-spots.ts --help
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { acrossRider } from './ride-clear.ts';
import { auditCell } from '../../src/canalRecall/ownGround/groundAudit.ts';
import { FEEDBACK_GROUND_SPOTS, GROUND_SPOTS, GROUND_SPOT_RADIUS_M } from '../../src/canalRecall/ownGround/groundRegressions.ts';
import { R2_GROUND_PROBES, R2_GROUND_SPOTS, R2_ROAD_PROBES, R2_ZFIGHT_M2 } from '../../src/canalRecall/ownGround/r2GroundRegressions.ts';
import { OPEN_GROUND_LAYER } from '../../src/canalRecall/ownGround/groundSurface.ts';
import { layersAt, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { bridgeFeedbackRegressions } from './bridge-feedback-pins.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';
import { pointInRing } from '../../src/canalRecall/ownGround/decks.ts';
import { seamTears } from '../../src/canalRecall/ownGround/seamTears.ts';
import { SEAM_TEAR_SPOTS } from '../../src/canalRecall/ownGround/seamTearRegressions.ts';

const HELP = `check-ground-spots — G1 pins on the G0 named ground places (issue #376)

  node --import tsx scripts/own-ground/check-ground-spots.ts

Pins (ceilings are G1's measured values + 5 %, m2 within ${GROUND_SPOT_RADIUS_M} m of each place, 0.5 m raster):
  shard area per named place; Kranenbergpad float and > 5 cm poke; Overschiestraat one slot over its three tunnel ways;
  no closed mouth without a tunnel-tagged way within 25 m in cells 2_3 and -4_-4; the named building fronts (lane F4,
  frontRegressions.ts) not buried by the street under the base rule; the bridge feedback pins of
  bridge-feedback-pins.ts (Muntplein railings, survey caps, Lelylaan); the feedback ground places (groundRegressions.ts
  FEEDBACK_GROUND_SPOTS, open defects of the 2026-12-17 queue): each place's shard area no more than its reading + 5 %
  (an open place is reported "open", never failed for being broken; it fails only when it gets worse). Exit 1 on a failure.

  --levels          the cells as ?levels=1 builds them (the same pins)
  --feedback-only   only the feedback ground places (their readings, for FEEDBACK_GROUND_SPOTS.shardM2)`;
if (process.argv.includes('--help')) { console.log(HELP); process.exit(0); }

const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

/** G1's shard area per place (all fixes on, 2026-11-12, b4f5ffdcd); the pin is this + 5 %. G0's before in the comment. */
export const SPOT_SHARD_M2: Record<string, number> = {
  'piet-kranenbergpad': 7913, // G0 9,950
  'anthony-fokkerweg': 7017, // 10,391
  'vlaardingenlaan-naaldwijkstraat': 6142, // 7,082
  'amstelveenseweg-viaduct': 3794, // 4,139
  'schinkel-jachthavenweg': 8027, // 10,009
  overschiestraat: 2557, // 3,986
  sportparklaan: 4858, // 7,151
  'lelylaan-delflandlaan': 4394, // 5,657
  'radarweg-south-abutment': 8494, // 9,303
};
/** Kranenbergpad's ground under the ring and rail decks (G0: float 2,041, poke > 5 cm 93 at the best tile). */
/** 400 until 2026-12-22, when the audit still counted a bridge ramp and its slope as floating ground (GroundSurface.meant); 313 m2 measured then. */
const KRANENBERG = { floatM2: 340, pokeSevereM2: 900 };
const SLACK = 1.05;
/** The Bilderdijkgracht end quay at De Clercqstraat (feedback 7be6c55a): the spot, the quay line's ends (m from the
 *  spot, east and north), a point under the bridge west of its pillar, and the wall the quay keeps outside the opening. */
const QUAY_CORNER = { lng: 4.8683, lat: 52.3706, end: [[-17.1, -5.0], [4.8, 3.1]], underBridge: [-5.5, -3.5], minWallM: 11, maxWallM: 14 } as const;

let failed = 0;
const check = (ok: boolean, what: string) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failed++; };

/**
 * Feedback ground places (lane 0-A ground-census 2026-12-17): open defects from the feedback queue. Each is reported
 * with its reading and fails only when its shard area grows past the recorded reading + 5 % (a ratchet: a fix lowers
 * `shardM2` in groundRegressions.ts in the same commit). The defect itself stays visible as an `open` line.
 */
async function feedbackPlaces(store: GroundStore): Promise<void> {
  const byCell = new Map<string, typeof FEEDBACK_GROUND_SPOTS[number][]>();
  for (const s of FEEDBACK_GROUND_SPOTS) { const [x, y] = toLocal(s.lng, s.lat), k = store.cellAt(x, y); (byCell.get(k) ?? byCell.set(k, []).get(k)!).push(s); }
  for (const [key, spots] of [...byCell].sort((a, b) => a[0].localeCompare(b[0]))) {
    const input = await store.cellInput(key, 0), cell = buildCell(input);
    // The next square's parks reach over the border and are drawn whole: the Spaarndammerbuurt's is 8,200 m2 of one (2026-12-22).
    const next = input.osmAround.flatMap(o => o.areas).map(a => a.rings.map(r => r.map(p => toLocal(p[0], p[1]))));
    const audit = auditCell({ cell, neighbour: (x, y) => next.some(([outer, ...holes]) => pointInRing(outer, x, y) && !holes.some(h => pointInRing(h, x, y))), dtm: store.surface.relief, windows: spots.map(s => { const [x, y] = toLocal(s.lng, s.lat); return { id: s.id, x, y, r: s.r }; }), noTJunctions: true });
    for (const s of spots) {
      const d = audit.windows[s.id].d, cap = s.shardM2 * SLACK;
      const line = `${s.id} [${s.notes.join(' ')}]: shard ${d.shardM2.toFixed(0)} m2 within ${s.r} m (poke ${d.pokeM2.toFixed(0)}, > 5 cm ${d.pokeSevereM2.toFixed(0)}, z-fight ${d.zfightM2.toFixed(0)}, crack ${d.crackM2.toFixed(0)}, float ${d.floatM2.toFixed(0)}, thin ${d.thinM2.toFixed(0)})`;
      if (s.owner) { console.log(`open ${line} (the shard reading is not this defect's measure; owner: ${s.owner})`); continue; }
      if (s.shardM2 <= 0) { console.log(`open ${line} (no reading recorded)`); continue; }
      if (d.shardM2 > cap) check(false, `${line} <= ${cap.toFixed(0)} (the open defect grew)`);
      else console.log(`open ${line}, reading ${s.shardM2}${d.shardM2 < s.shardM2 * 0.8 ? ' (20 % better: lower shardM2)' : ''}`);
    }
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
}

/** The Overschiestraat with `--levels`: its road, cycleway and footway run level under the A10's deck, 10 m past both mouths, with nothing drawn across the rider. */
async function overschiestraatUnderDeck(store: GroundStore): Promise<void> {
  const rec = CROSSINGS.find(r => r.id === 'overschiestraat-underpass')!, over = rec.heights.deckTop! - rec.heights.streetUnder!;
  const cells = [buildCell(await store.cellInput('-5_-3', 0)), buildCell(await store.cellInput('-4_-3', 0))];
  const osm = JSON.parse(new TextDecoder().decode(await read('own-ground-osm-v1/cells/-5_-3.json.gz'))) as { ways: { id: number; g: [number, number][] }[] };
  for (const [id, what] of [[7381205, 'road'], [93467504, 'cycleway'], [224504154, 'footway']] as const) {
    const g = osm.ways.find(w => w.id === id)!.g, [ax, ay] = toLocal(...g[0]), [bx, by] = toLocal(...g[g.length - 1]), l = Math.hypot(bx - ax, by - ay);
    const line: [number, number, number][] = [];
    for (let s = -10; s <= l + 10; s += 2) { const x = ax + (bx - ax) * s / l, y = ay + (by - ay) * s / l; line.push([x, y, store.surface.ground(x, y)]); }
    const under = line.filter(p => store.surface.deckWeight(p[0], p[1]) === 1), head = Math.min(...under.map(p => store.surface.height(p[0], p[1]) - p[2])), z = under.map(p => p[2]);
    check(under.length * 2 >= 60 && head > over - 0.25, `overschiestraat ${what}: ${under.length * 2} m under the A10's deck (>= 60), its top ${head.toFixed(2)} m over the street (> ${(over - 0.25).toFixed(2)})`);
    check(Math.max(...z) - Math.min(...z) < 0.3, `overschiestraat ${what}: the street is level under it, ${(Math.max(...z) - Math.min(...z)).toFixed(2)} m between its lowest and highest (< 0.3)`);
    const across = acrossRider(cells, line);
    check(across.size === 0, `overschiestraat ${what}: ${across.size ? [...across].map(([k, h]) => `${k} from ${h.toFixed(1)} m`).join(', ') : 'nothing'} across the rider`);
  }
}

async function main(): Promise<void> {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...(process.argv.includes('--levels') ? { levels: true } : {}) });
  await store.init();
  if (process.argv.includes('--feedback-only')) { await feedbackPlaces(store); console.log(failed ? `${failed} ground spot pin(s) failed` : 'ground spot pins passed'); if (failed) process.exitCode = 1; return; }
  const byCell = new Map<string, typeof GROUND_SPOTS[number][]>();
  // --only=<spot id>: just that named place.
  const only = process.argv.find(a => a.startsWith('--only='))?.slice(7);
  if (only && !GROUND_SPOTS.some(s => s.id === only)) throw new Error(`no ground spot ${only}`);
  for (const s of GROUND_SPOTS) { if (only && s.id !== only) continue; const [x, y] = toLocal(s.lng, s.lat), k = store.cellAt(x, y); (byCell.get(k) ?? byCell.set(k, []).get(k)!).push(s); }
  for (const [key, spots] of byCell) {
    const input = await store.cellInput(key, 0), cell = buildCell(input);
    const audit = auditCell({ cell, dtm: store.surface.meant, windows: spots.map(s => { const [x, y] = toLocal(s.lng, s.lat); return { id: s.id, x, y, r: GROUND_SPOT_RADIUS_M }; }), noTJunctions: true });
    for (const s of spots) {
      const d = audit.windows[s.id].d, cap = SPOT_SHARD_M2[s.id] * SLACK;
      check(d.shardM2 <= cap, `${s.id}: shard ${d.shardM2.toFixed(0)} m2 <= ${cap.toFixed(0)} (float ${d.floatM2.toFixed(0)}, poke ${d.pokeM2.toFixed(0)}, z-fight ${d.zfightM2.toFixed(0)}, thin ${d.thinM2.toFixed(0)})`);
      if (s.id === 'piet-kranenbergpad') {
        check(d.floatM2 <= KRANENBERG.floatM2, `piet-kranenbergpad: ground float ${d.floatM2.toFixed(0)} m2 <= ${KRANENBERG.floatM2}`);
        check(d.pokeSevereM2 <= KRANENBERG.pokeSevereM2, `piet-kranenbergpad: poke > 5 cm ${d.pokeSevereM2.toFixed(0)} m2 <= ${KRANENBERG.pokeSevereM2}`);
      }
    }
    // Overschiestraat: one slot over the road, cycleway and footway tunnels. The level model draws the A10 as a deck over
    // the street instead (record overschiestraat-underpass), so there is no bank to cut: there the way through itself is judged.
    if (spots.some(s => s.id === 'overschiestraat') && process.argv.includes('--levels')) await overschiestraatUnderDeck(store);
    else if (spots.some(s => s.id === 'overschiestraat')) {
      const [x, y] = toLocal(4.841, 52.34335);
      const slots = (input.cuts ?? []).filter(c => c.kind === 'slot' && Math.min(...c.x.map((cx, i) => Math.hypot(cx - x, c.y[i] - y))) < 15);
      check(slots.length === 1, `overschiestraat: ${slots.length} slot(s) at the underpass (one: portal sanity merges the parallel tunnel ways)`);
      if (slots[0]) check(slots[0].left[0] >= 6, `overschiestraat: the slot reaches ${slots[0].left[0].toFixed(1)} m each side (>= 6: the cycleway and footway inside)`);
    }
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  if (only) { console.log(failed ? `${failed} ground spot pin(s) failed` : 'ground spot pins passed'); if (failed) process.exitCode = 1; return; }
  // Portal sanity: no dark mouth without a tunnel way ahead (G0: cells 2_3 and -4_-4, the Jachthavenweg ramp).
  for (const key of ['2_3', '-4_-4']) {
    const input = await store.cellInput(key, 0), pts: [number, number][] = [];
    for (const o of [input.osm, ...input.osmAround]) for (const w of o?.ways ?? []) if (w.tags.tunnel && w.tags.tunnel !== 'no') for (const g of w.g) pts.push(toLocal(g[0], g[1]));
    let bad = 0;
    for (const c of input.cuts ?? []) for (const p of c.portals) if (!p.open && !pts.some(q => Math.hypot(q[0] - c.x[p.at], q[1] - c.y[p.at]) <= 25)) bad++;
    check(bad === 0, `${key}: ${bad} closed mouth(s) with no tunnel way within 25 m`);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  // Lane R2-D (feedback 762c6e04, b1e259b9, ab50459f, a5806a8e 2026-11-13): open ground no longer lies under the parks (the
  // Rembrandtpark shimmer was coplanar garden and shrub fills under the parks' lawn and shrub), and the Houthavens
  // building-site sand draws as bare earth, not as the park sand's yellow.
  const r2Cells = new Map<string, typeof R2_GROUND_SPOTS[number][]>();
  for (const s of R2_GROUND_SPOTS) { const [x, y] = toLocal(s.lng, s.lat), k = store.cellAt(x, y); (r2Cells.get(k) ?? r2Cells.set(k, []).get(k)!).push(s); }
  for (const [key, spots] of r2Cells) {
    const input = await store.cellInput(key, 0), cell = buildCell(input);
    const audit = auditCell({ cell, dtm: store.surface.relief, windows: spots.map(s => { const [x, y] = toLocal(s.lng, s.lat); return { id: s.name, x, y, r: s.r }; }), noTJunctions: true });
    for (const s of spots) {
      const w = audit.windows[s.name], cap = R2_ZFIGHT_M2[s.name], garden = w.byLayer?.garden?.zfight ?? 0;
      check(w.d.zfightM2 <= cap.total, `${s.name} (${s.feedback}): z-fight ${w.d.zfightM2.toFixed(0)} m2 <= ${cap.total}`);
      check(garden <= cap.garden, `${s.name} (${s.feedback}): garden z-fight ${garden.toFixed(0)} m2 <= ${cap.garden} (open-ground meadow under a parks lawn)`);
    }
    for (const p of R2_GROUND_PROBES) {
      const [x, y] = toLocal(p.lng, p.lat);
      if (store.cellAt(x, y) !== key) continue;
      const top = layersAt(cell, x, y).top;
      check(OPEN_GROUND_LAYER[p.cover] === p.layer && top === p.layer, `${p.spot} (${p.what}): drawn as ${top}, expected ${p.layer}`);
    }
    for (const p of R2_ROAD_PROBES) {
      const [x, y] = toLocal(p.lng, p.lat);
      if (store.cellAt(x, y) !== key) continue;
      const top = layersAt(cell, x, y).top;
      check(top === p.layer, `${p.spot} (${p.what}): drawn as ${top}, expected ${p.layer} (a big asphalt square is not pale paving)`);
    }
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  // Lane F4: the named building fronts the street must not bury (frontRegressions.ts, the Kinkerbrug approach).
  const fronts = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/own-ground/audit-building-fronts.ts', '--named', '--check', '--out', 'artifacts/ground-audit/fronts-named.json'], { encoding: 'utf8' });
  for (const line of (fronts.stdout ?? '').split('\n').filter(l => /^\s+(ok|FAIL) /.test(l))) console.log(line.trim().replace(/^(ok|FAIL)\s+/, (_, w) => `${w === 'ok' ? 'ok  ' : 'FAIL'} front `));
  check(fronts.status === 0, `named building fronts not buried by the street (audit-building-fronts --named)${fronts.status ? `: ${(fronts.stderr ?? '').slice(-400)}` : ''}`);
  // Lane quay-corner (feedback 7be6c55a, 2026-11-14): the Bilderdijkgracht's end quay at the De Clercqstraat bridge is
  // one 23 m shore segment; the bridge way's opening (wayDecks.ts WAY_OPENING_REACH_M) dropped it whole because its
  // midpoint fell inside, so no wall or coping stood there and the land's cut showed the sky through. Split at the
  // opening's edges (water.ts splitAtRings), the quay keeps ~12 m of wall either side of the ~10 m opening.
  {
    const [sx, sy] = toLocal(QUAY_CORNER.lng, QUAY_CORNER.lat), key = store.cellAt(sx, sy), geo = await store.waterCell(key);
    const a: [number, number] = [sx + QUAY_CORNER.end[0][0], sy + QUAY_CORNER.end[0][1]], b: [number, number] = [sx + QUAY_CORNER.end[1][0], sy + QUAY_CORNER.end[1][1]];
    const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    const off = (x: number, y: number) => { const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)); return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y); };
    let wall = 0;
    for (const line of geo?.shores ?? []) for (let i = 1; i < line.length; i++) if (off((line[i][0] + line[i - 1][0]) / 2, (line[i][1] + line[i - 1][1]) / 2) < 0.3) wall += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const wet = (geo?.polygons ?? []).some(p => pointInRing(p[0], sx + QUAY_CORNER.underBridge[0], sy + QUAY_CORNER.underBridge[1]));
    check(wall >= QUAY_CORNER.minWallM && wall <= QUAY_CORNER.maxWallM, `bilderdijkgracht-declercq-quay: ${wall.toFixed(1)} m of end-quay wall in [${QUAY_CORNER.minWallM}, ${QUAY_CORNER.maxWallM}] (G0 0: dropped whole under the bridge opening)`);
    check(wet, 'bilderdijkgracht-declercq-quay: water still opened under the De Clercqstraat bridge');
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
  // Bridge feedback pins (2026-11-13: Muntplein rails, Rijckerbrug/Machineslootbrug slabs, Lelylaan), here so they gate check:canal.
  await bridgeFeedbackRegressions(read, check);
  await feedbackPlaces(store);
  await seamTearPlaces(store);
  await streetsUnderBridges(store);
  await wholeFloor(store);
  await laneColours(store);
  console.log(failed ? `${failed} ground spot pin(s) failed` : 'ground spot pins passed');
  if (failed) process.exitCode = 1;
}

/** Seam tears (seamTears.ts, lane ground-tears-20261218): the slit area within each named place's radius under its ceiling. */
async function seamTearPlaces(store: GroundStore): Promise<void> {
  for (const s of SEAM_TEAR_SPOTS) {
    const [x, y] = toLocal(s.lng, s.lat), key = store.cellAt(x, y);
    const t = seamTears(buildCell(await store.cellInput(key, 0)).layers);
    const m2 = t.list.reduce((a, e) => a + (Math.hypot(e.x - x, e.y - y) <= s.r ? e.m2 : 0), 0);
    check(m2 <= s.maxM2, `${s.id} (${s.notes.join(', ')}): seam tears ${m2.toFixed(3)} m2 within ${s.r} m <= ${s.maxM2}`);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
}
/**
 * Paving that lies under a high bridge is drawn there (groundCell carryLand, 2026-12-22): the bridge's rise was measured
 * from the riding surface, which is the bridge itself, so it counted as lying on the ground and the street under it was cut.
 */
const UNDER_BRIDGE: readonly { id: string; lng: number; lat: number; layer: GroundLayer; what: string }[] = [
  { id: 'westerdokskade-berm', lng: 4.890238, lat: 52.382071, layer: 'paving', what: 'the strip between the red path and the clinkers, ragged where the cut ended' },
];
async function streetsUnderBridges(store: GroundStore): Promise<void> {
  for (const s of UNDER_BRIDGE) {
    const [x, y] = toLocal(s.lng, s.lat), key = store.cellAt(x, y), { hits } = layersAt(buildCell(await store.cellInput(key, 0)), x, y);
    const deck = hits.find(h => h.layer === 'deckBody')?.z ?? -Infinity, street = hits.find(h => h.layer === s.layer && h.z < deck - 2);
    check(!!street, `${s.id}: ${s.layer} under the bridge (${s.what}); found ${hits.map(h => `${h.layer}@${h.z.toFixed(2)}`).join(' ')}`);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
}
/** Strips between two greens that the coarse land grid stepped over: the sky showed there (edgeSquares.ts, 2026-12-22). */
const FLOOR_SPOTS: readonly { id: string; lng: number; lat: number }[] = [
  { id: 'bosch-van-drakesteinpad-strip', lng: 4.778539, lat: 52.372163 }, // 158 m2 open
  { id: 'nigtevechtsepad-strip', lng: 5.022866, lat: 52.283985 }, // 104 m2
  { id: 'meadow-strip-cell-7-3', lng: 4.809922, lat: 52.400182 }, // 108 m2
];
async function wholeFloor(store: GroundStore): Promise<void> {
  for (const s of FLOOR_SPOTS) {
    const [x, y] = toLocal(s.lng, s.lat), key = store.cellAt(x, y), { hits } = layersAt(buildCell(await store.cellInput(key, 0)), x, y);
    check(hits.some(h => !h.cut), `${s.id}: a floor between the greens; found ${hits.map(h => h.layer).join(' ') || 'nothing'}`);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
}
/** Bike strips by street photo: plain ones carry no red layer, really red ones keep it (darkLanes.ts). */
const LANE_SPOTS: readonly { id: string; lng: number; lat: number; red: boolean }[] = [
  { id: 'haarlemmerstraat-ekoplaza', lng: 4.889975, lat: 52.381124, red: false }, // David 2026-12-22: "broken bike lane"
  { id: 'tweede-nassaustraat', lng: 4.877483, lat: 52.38297, red: false },
  { id: 'kinkerstraat', lng: 4.861649, lat: 52.364592, red: true },
  { id: 'olympiaweg', lng: 4.860824, lat: 52.347073, red: true }, // OSM still says black
];
async function laneColours(store: GroundStore): Promise<void> {
  for (const s of LANE_SPOTS) {
    const [x, y] = toLocal(s.lng, s.lat), key = store.cellAt(x, y), { hits } = layersAt(buildCell(await store.cellInput(key, 0)), x, y);
    check(hits.length > 0 && hits.some(h => h.layer === 'cycle') === s.red, `${s.id}: a ${s.red ? 'red' : 'plain'} bike strip; found ${hits.map(h => h.layer).join(' ') || 'nothing'}`);
    store.forgetCells(new Set(GroundStore.neighbours(key)));
  }
}
await main();
