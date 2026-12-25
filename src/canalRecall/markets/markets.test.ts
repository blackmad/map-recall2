// Market-stall kit, placer and the measured market lines (lane markets-20261114).
//   node --import tsx --test src/canalRecall/markets/markets.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { GOODS_KINDS, MARKET_PART_IDS, MARKET_TRI_CAPS, SKIRT_FOOT, SKIRT_X, STALL, STALL_TRI_CAP, STAND_PARTS, VAN, goodsPart, isSlot, roofZ } from './stallKit.ts';
import { LOOKS, MARKET_MODELS, NEAR_LOOKS, NEAR_TRI_CAP } from './marketModels.ts';
import { HALLEN_ENTRANCE, OPENING, hallenGateModel, hallenInstances } from './hallenEntrance.ts';
import { SIGN_CELLS, SIGN_OF_GOODS, paintSigns, signsFor, signOffset, hallenSignModel, signTopModel, type Painter } from './stallSigns.ts';
import {
  FRONT_SETBACK_M, MIN_DEPTH_M, PASSAGE_EVERY, PASSAGE_M, ROOF_CLEAR_M, STALL_GAP_M,
  MARKET_PALETTES, localLine, marketOpenAt, parseMarketDay, placeAll, placeMarket, stallFootprint, stallSlots, type LngLat, type MarketLine, type MarketLinesFile,
} from './placer.ts';
import { PITCH_PLANS, tradeOf } from './pitchPlan.ts';
import { marketSchedule, marketsFlag, MARKETS_DEFAULT } from '../engine/marketLayer.ts';
import { FACADE_CLEAR_M, STALL_BACK_M, footprintToFacades, stallReach } from './facades.ts';
import { distToLine } from './clearance.ts';

const KX = (lat: number) => 111320 * Math.cos(lat * Math.PI / 180), KY = 110540;
const metres = (a: LngLat, b: LngLat) => Math.hypot((a[0] - b[0]) * KX(a[1]), (a[1] - b[1]) * KY);

test('every kit part stays under its triangle cap; a whole stall under STALL_TRI_CAP', () => {
  for (const id of MARKET_PART_IDS) {
    const m = MARKET_MODELS[id]();
    assert.equal(m.id, id);
    assert.ok((m.triangles > 0 || id === 'stall-dress' || id === 'chalk-board') && m.triangles <= MARKET_TRI_CAPS[id], `${id}: ${m.triangles} > ${MARKET_TRI_CAPS[id]}`);
    assert.equal(m.positions.length, m.triangles * 9);
    assert.equal(m.colours.length, m.positions.length);
    assert.ok([...m.positions].every(Number.isFinite), id);
  }
  // Clothes rails stand by themselves, without a frame or a canvas.
  const worstGoods = Math.max(...GOODS_KINDS.filter(k => k !== 'rails' && k !== 'coffee').map(k => MARKET_MODELS[goodsPart(k)]().triangles));
  const stall = Math.max(MARKET_MODELS['stall-frame']().triangles, MARKET_MODELS['stall-table']().triangles)
    + Math.max(MARKET_MODELS['roof-striped']().triangles, MARKET_MODELS['roof-parasol']().triangles) + worstGoods;
  assert.ok(stall <= STALL_TRI_CAP, `stall ${stall} > ${STALL_TRI_CAP}`);
});

test('stall parts keep inside the frame footprint: nothing past the roof overhang toward the aisle, canvas only past the ends', () => {
  const meshes = [...MARKET_PART_IDS.filter(i => i !== 'van' && i !== 'wagon' && !i.startsWith('shed') && !i.startsWith('hallen')).map(id => [id, MARKET_MODELS[id]()] as const), ...Object.entries(NEAR_LOOKS).flatMap(([id, looks]) => looks.map(f => [id, f()] as const))];
  for (const [id, mesh] of meshes) {
    const p = mesh.positions;
    // Canvas roofs span the whole frame pitch so neighbours butt into one tunnel; parasols overhang the table ends.
    const half = id === 'roof-plain' || id === 'roof-striped' || id === 'roof-open' || id === 'roof-open-striped' || id === 'roof-flat' || id === 'roof-tent' ? STALL.roofLength / 2 : id === 'roof-parasol' ? STALL.parasolW / 2 : id === 'poffertjes' ? STALL.length / 2 + 0.1 : STALL.roofLength / 2;
    // The feather flag's pole stands just clear of the canvas edge (lane tenkatemarkt-20261211): 0.15 m past it at most.
    const front = STALL.overhang + (id === 'flag-feather' ? 0.15 : id === 'sign-top' ? 0.03 : 0);
    for (let i = 0; i < p.length; i += 3) {
      assert.ok(Math.abs(p[i]) <= half + 1e-6, `${id} x ${p[i]}`);
      assert.ok(p[i + 1] <= front + 1e-6 && p[i + 1] >= -STALL.depth - 0.1 - 1e-6, `${id} y ${p[i + 1]}`);
    }
  }
  // Headroom under the roof's lowest edge (the valance) and under the parasol's for shoppers.
  assert.ok(roofZ(STALL.overhang) - STALL.valance >= 1.95);
  assert.ok(STALL.parasolEdgeZ - STALL.parasolValance >= 1.95);
  // The canvas is exactly one frame pitch long: adjacent roofs butt, they neither gap nor z-fight.
  assert.ok(Math.abs(STALL.roofLength - (STALL.length + STALL_GAP_M)) < 1e-9);
});

test('named regression: "gaps in the skirt look bad" (David, 2026-12-25): every counter is closed to under the paving, front and ends, up to its neighbour', () => {
  /** Whether an upright face of the mesh covers the point (along, z) of the plane `axis` = `at`, seen from outside. */
  const covered = (mesh: { positions: Float32Array }, axis: 0 | 1, at: number, along: number, z: number): boolean => {
    const p = mesh.positions, o = 1 - axis;
    for (let i = 0; i < p.length; i += 9) {
      if (![0, 3, 6].every(k => Math.abs(p[i + k + axis] - at) < 0.07)) continue;
      const q = [0, 3, 6].map(k => [p[i + k + o] - along, p[i + k + 2] - z]), c = q.map((a, k) => a[0] * q[(k + 1) % 3][1] - a[1] * q[(k + 1) % 3][0]);
      if (c.every(v => v >= -1e-6) || c.every(v => v <= 1e-6)) return true;
    }
    return false;
  };
  assert.ok(SKIRT_FOOT <= -0.25 && 2 * SKIRT_X > STALL.roofLength - 0.03);
  const own = Object.entries(NEAR_LOOKS).flatMap(([id, looks]) => looks.map((f, k) => [`${id} ${k}`, f()] as const)).filter(([, m]) => covered(m, 1, 0.055, 0.03, 0.5) && covered(m, 1, 0.055, -1.2, 0.5) && covered(m, 1, 0.055, 1.33, 0.5));
  assert.ok(own.length >= 14, `${own.length} looks with a cloth of their own`);
  const bodies = [...(['stall-frame', 'stall-table', 'trailer', 'goods-rack', 'goods-bolts'] as const).map(id => [id, MARKET_MODELS[id]()] as const), ...own];
  for (const [id, m] of bodies) for (const z of [-0.28, -0.1, 0.02, 0.3, 0.8]) {
    for (const x of [-2.12, -1.95, -1.01, 0.07, 1.03, 1.95, 2.12]) assert.ok(covered(m, 1, 0.05, x, z), `${id}: open at x ${x}, z ${z}`);
    for (const e of [-1, 1]) for (const y of [-0.9, -0.47, 0.01]) assert.ok(covered(m, 0, e * SKIRT_X, y, z), `${id}: open end ${e} at y ${y}, z ${z}`);
  }
  // A trailer's own body hides the cloth its goods bring.
  const reach = (m: { positions: Float32Array }, k: number) => Math.max(...m.positions.filter((_, i) => i % 3 === k && m.positions[i - k + 2] < 0.8));
  const trailer = MARKET_MODELS.trailer();
  for (const id of ['goods-fish', 'goods-snacks', 'goods-hotfood', 'goods-waffles', 'goods-nuts', 'goods-olives', 'goods-sausage'] as const) for (const f of NEAR_LOOKS[id]!) for (const k of [0, 1]) assert.ok(reach(f(), k) < reach(trailer, k), `${id} axis ${k}`);
});

test('the canvas and the van paint take the instance colour (SLOT); striped roofs alternate with white', () => {
  const slotShare = (id: typeof MARKET_PART_IDS[number]) => { const c = MARKET_MODELS[id]().colours; let n = 0; for (let i = 0; i < c.length; i += 3) if (isSlot(c[i], c[i + 1], c[i + 2])) n++; return n / (c.length / 3); };
  assert.equal(slotShare('roof-plain'), 1);
  const striped = slotShare('roof-striped');
  assert.ok(striped > 0.45 && striped < 0.7, `striped slot share ${striped}`);
  assert.ok(slotShare('van') > 0.3);
  // The cloth on the counter's front.
  assert.ok(slotShare('stall-frame') > 0 && slotShare('stall-frame') < 0.2);
  assert.ok(slotShare('stall-table') > 0 && slotShare('stall-table') < 0.2);
  const parasol = slotShare('roof-parasol');
  assert.ok(parasol > 0.7 && parasol < 1, `parasol slot share ${parasol}`);
});

test('stallSlots: frames STALL_GAP_M apart, a passage after every PASSAGE_EVERY, all inside the run', () => {
  const slots = stallSlots(10, 100);
  assert.ok(slots.length >= 15);
  for (const s of slots) assert.ok(s - STALL.length / 2 >= 10 - 1e-9 && s + STALL.length / 2 <= 100 + 1e-9);
  for (let k = 1; k < slots.length; k++) {
    const d = slots[k] - slots[k - 1], passage = k % PASSAGE_EVERY === 0;
    assert.ok(Math.abs(d - (STALL.length + STALL_GAP_M + (passage ? PASSAGE_M : 0))) < 1e-9, `gap ${k}: ${d}`);
  }
  assert.deepEqual(stallSlots(0, 3.9), []);
  assert.equal(stallSlots(0, 4).length, 1);
});

/** A straight east-west street at the Cuyp's latitude, kerbs 3 m either side of the centre, strips 4 m deep. */
function syntheticMarket(): MarketLine {
  const lat = 52.3555, lng0 = 4.89, len = 120, dLng = len / KX(lat), dLat = 3 / KY;
  return {
    id: 'test', name: 'Test', palette: 'cuyp', hours: {},
    sides: [
      { side: 'north', kerb: [[lng0, lat + dLat], [lng0 + dLng, lat + dLat]], aisle: -1, depthM: 4, runs: [[0, 50], [60, 120]], vans: ['start'] },
      { side: 'south', kerb: [[lng0, lat - dLat], [lng0 + dLng, lat - dLat]], aisle: 1, depthM: 4, runs: [[0, 120]] },
    ],
  };
}

test('placer: stalls stand behind the kerb with the roof edge ROOF_CLEAR_M short of it, facing the aisle', () => {
  const m = syntheticMarket(), { instances, stalls } = placeMarket(m), lat = 52.3555;
  assert.ok(stalls.length > 20);
  for (const i of instances.filter(x => x.part === 'stall-frame')) {
    const north = i.lat > lat, ys = stallFootprint(i).map(p => (p[1] - lat) * KY);
    // Aisle-side edge (the roof overhang) and back edge, metres from the centre line.
    const near = north ? Math.min(...ys) : -Math.max(...ys), far = north ? Math.max(...ys) : -Math.min(...ys);
    assert.ok(Math.abs(near - (3 + ROOF_CLEAR_M)) < 0.02, `roof edge ${near}`);
    assert.ok(Math.abs(far - (3 + FRONT_SETBACK_M + STALL.depth)) < 0.02, `back ${far}`);
    // Front (+y) points at the aisle: south for the north row, north for the south row.
    const front = [Math.round(-Math.sin(i.yaw)) + 0, Math.round(Math.cos(i.yaw)) + 0];
    assert.deepEqual(front, north ? [0, -1] : [0, 1]);
  }
  // The north row breaks at the 50-60 m gap; a van opens the north row.
  const northS = stalls.filter(s => s.side === 'north' && s.goods !== 'van').map(s => s.s);
  assert.ok(!northS.some(s => s + STALL.length / 2 > 50 && s - STALL.length / 2 < 60));
  assert.equal(stalls.filter(s => s.goods === 'van').length, 1);
  // Deterministic.
  assert.deepEqual(placeMarket(m), placeMarket(m));
});

test('placer skips a strip too shallow for the frame', () => {
  const m = syntheticMarket();
  m.sides[1].depthM = MIN_DEPTH_M - 0.1;
  assert.equal(placeMarket(m).stalls.filter(s => s.side === 'south').length, 0);
});

test('marketOpenAt reads the register hours in Amsterdam time (the game itself has no weekday or clock)', () => {
  const m = { hours: { Mo: [10, 17], Sa: [10, 17] } as MarketLine['hours'] };
  assert.equal(marketOpenAt(m, new Date('2026-11-16T11:00:00Z')), true); // Monday 12:00 CET
  assert.equal(marketOpenAt(m, new Date('2026-11-16T17:30:00Z')), false); // Monday 18:30
  assert.equal(marketOpenAt(m, new Date('2026-11-15T11:00:00Z')), false); // Sunday
});

test('flag: on by default since 12-12, ?markets=1 on, ?markets=0 always off', () => {
  assert.equal(MARKETS_DEFAULT, true);
  assert.equal(marketsFlag(''), true);
  assert.equal(marketsFlag('?markets=1'), true);
  assert.equal(marketsFlag('?markets=0'), false);
  assert.equal(marketsFlag('?markets=0&marketDay=Sa'), false);
});

// Named regressions on the measured lines (scripts/data/markets/market-lines.json, built by scripts/markets/build-lines.ts).
const DATA = 'scripts/data/markets/market-lines.json';
const file = JSON.parse(fs.readFileSync(DATA, 'utf8')) as MarketLinesFile;
const placed = placeAll(file);
const frames = (market: string) => placed.instances.filter(i => STAND_PARTS.has(i.part) && i.stall.startsWith(`${market}/`));

test('schedule: every market stands on every ride; ?marketDay=now brings the Amsterdam clock back, a weekday its hours', () => {
  // David, 2026-12-22: "keep the stalls up on every ride, whatever the time? yes".
  const sunday = () => new Date('2026-11-15T23:00:00Z');
  assert.equal(marketSchedule('', sunday), null);
  assert.equal(marketSchedule('?markets=1', sunday), null);
  assert.equal(marketSchedule('?marketDay=', sunday), null);
  const up = new Set(placeAll(file, marketSchedule('', sunday)).stalls.map(s => s.market));
  assert.deepEqual([...up], file.markets.map(m => m.id));
  assert.deepEqual(marketSchedule('?marketDay=now', sunday), parseMarketDay('now', sunday));
  assert.equal(placeAll(file, marketSchedule('?marketDay=now', sunday)).instances.length, 0);
  assert.deepEqual(marketSchedule('?markets=1&marketDay=Sa', sunday), { day: 'Sa' });
  assert.deepEqual(marketSchedule('?marketDay=Mo@8.5', sunday), { day: 'Mo', hour: 8.5 });
});

test('close-up goods: every kind has one a look, each under NEAR_TRI_CAP and richer than its plain block', () => {
  for (const k of GOODS_KINDS) for (const look of NEAR_LOOKS[goodsPart(k)]!) {
    const near = look(), far = MARKET_MODELS[goodsPart(k)]();
    assert.equal(near.id, far.id);
    assert.ok(near.triangles > 3 * far.triangles && near.triangles <= NEAR_TRI_CAP, `${k}: ${near.triangles}`);
    assert.ok([...near.positions].every(Number.isFinite), k);
  }
});

test('named regression: every plain goods model shows its goods to the aisle and from above (produce faced down until 2026-12-23)', () => {
  for (const k of GOODS_KINDS) {
    const p = MARKET_MODELS[goodsPart(k)]().positions;
    let front = 0, up = 0, down = 0;
    for (let i = 0; i < p.length; i += 9) {
      const u = [p[i + 3] - p[i], p[i + 4] - p[i + 1], p[i + 5] - p[i + 2]], v = [p[i + 6] - p[i], p[i + 7] - p[i + 1], p[i + 8] - p[i + 2]];
      const ny = (u[2] * v[0] - u[0] * v[2]) / 2, nz = (u[0] * v[1] - u[1] * v[0]) / 2;
      if (p[i + 2] < STALL.counterH - 0.01) continue;
      front += Math.max(0, ny); up += Math.max(0, nz); down += Math.max(0, -nz);
    }
    assert.ok(front > 0.15 && up > 0.15 && up > down, `${k}: front ${front.toFixed(2)} up ${up.toFixed(2)} down ${down.toFixed(2)}`);
  }
});

test('boards: each kind of goods names itself; cells stay on the texture, words inside their board', () => {
  for (const k of GOODS_KINDS) assert.ok(SIGN_OF_GOODS[k].length > 0 && SIGN_OF_GOODS[k].every(c => SIGN_CELLS[c]), k);
  for (const k of GOODS_KINDS) for (let look = 0; look < LOOKS[k]; look++) assert.ok(signsFor(k, look).every(c => SIGN_CELLS[c]), `${k} ${look}`);
  // No cell reaches down into the De Hallen board.
  const uv = signTopModel().uvs, HALLEN_TOP_V = Math.max(...hallenSignModel().uvs.filter((_, i) => i % 2));
  SIGN_CELLS.forEach((_, c) => { const [u, v] = signOffset(c); for (let i = 0; i < uv.length; i += 2) assert.ok(uv[i] + u >= 0 && uv[i] + u <= 1 && uv[i + 1] - v >= HALLEN_TOP_V && uv[i + 1] - v <= 1, `cell ${c}`); });
  const words: string[] = [], noop = () => {};
  paintSigns({ fillRect: noop, strokeRect: noop, beginPath: noop, moveTo: noop, lineTo: noop, closePath: noop, fill: noop, stroke: noop, fillText: (t: string) => { words.push(t); } } as unknown as Painter);
  for (const t of ['KAAS', 'Poffertjes', 'DE HALLEN', 'ENTREE']) assert.ok(words.includes(t), t);
  for (const i of placed.instances) if (i.part === 'sign-top' || i.part === 'sign-skirt') assert.ok(SIGN_CELLS[i.sign!], i.stall);
});

const nrOf = (id: string) => Number(/nr(\d+)$/.exec(id)?.[1] ?? NaN);
const bothNamed = (a: { id: string; market: string }, b: { id: string }) => { const plan = PITCH_PLANS[a.market]; return !!plan && !!tradeOf(plan, nrOf(a.id)) && !!tradeOf(plan, nrOf(b.id)); };
/** Neighbours along one row, in the order they stand. */
const neighbours = placed.stalls.flatMap((s, i, all) => i && all[i - 1].market === s.market && all[i - 1].side === s.side && all[i - 1].s < s.s ? [[all[i - 1], s] as const] : []);

test('named regression: "albert cuyp needs greater diversity of stalls" (David, 2026-12-23): no stall repeats its neighbour, in any market', () => {
  // Before: six trades on the Cuyp, 95 stalls beside one of their own trade, up to six in a row.
  const single = new Set(file.markets.filter(m => new Set(placed.stalls.filter(s => s.market === m.id).map(s => s.goods)).size === 1).map(m => m.id));
  assert.deepEqual([...single], ['spui']);
  for (const [a, b] of neighbours) {
    // Two pitches the city keeps for one trade may adjoin (pitchPlan.test.ts).
    if (bothNamed(a, b)) continue;
    if (!single.has(a.market)) assert.notEqual(a.goods, b.goods, `${a.id} and ${b.id}: ${a.goods}`);
    else assert.notEqual(a.look, b.look, `${a.id} and ${b.id}`);
  }
  const cuyp = placed.stalls.filter(s => s.market === 'albert-cuyp'), trades = new Map([...new Set(cuyp.map(s => s.goods))].map(g => [g, cuyp.filter(s => s.goods === g)]));
  assert.ok(trades.size >= 24, `${trades.size} trades`);
  // Fruit and vegetables lead, but no trade takes more than a sixth of the street.
  for (const [k, list] of trades) assert.ok(list.length <= cuyp.length / 6, `${k} ${list.length}`);
  for (const k of ['produce', 'fabric', 'rack', 'general'] as const) assert.equal(new Set(trades.get(k)!.map(s => s.look)).size, k === 'general' ? 4 : 3, k);
});

test('each market has a mix of its own', () => {
  const mix = new Map(Object.entries(MARKET_PALETTES).map(([id, p]) => [id, JSON.stringify(p.goods)]));
  assert.equal(new Set(mix.values()).size, mix.size);
});

test('named place: a poffertjes stand still stands within 5 m of its 2021-04-23 spot, now the city\'s pitch 93', () => {
  const stands = placed.instances.filter(i => i.part === 'poffertjes' && i.stall.startsWith('albert-cuyp/'));
  assert.deepEqual(stands.map(i => nrOf(i.stall)).sort((a, b) => a - b), [64, 93, 272]);
  const old = stands.find(i => nrOf(i.stall) === 93)!;
  assert.ok(old.stall.startsWith('albert-cuyp/left/') && metres([old.lng, old.lat], [4.89378, 52.355655]) < 5, old.stall);
});

test('named place: De Hallen\'s entrance faces the Ten Katestraat, its opening is free and no stall stands in front of it', () => {
  const p = hallenGateModel().positions;
  // Nothing hangs or stands in the opening below head height (the runner lies on the paving).
  for (let i = 0; i < p.length; i += 3) if (Math.abs(p[i]) < OPENING.half - 0.1 && p[i + 2] > 0.05) assert.ok(p[i + 2] >= 2.5, `${p[i]} ${p[i + 1]} ${p[i + 2]}`);
  assert.equal(hallenInstances().length, 2);
  const at = HALLEN_ENTRANCE.at, a = HALLEN_ENTRANCE.facingDeg * Math.PI / 180;
  // The way from the opening to the street's middle, 1.2 m each side of its centre line.
  for (const i of frames('ten-kate')) for (const q of stallFootprint(i)) {
    const e = (q[0] - at[0]) * KX(at[1]), n = (q[1] - at[1]) * KY, out = e * Math.sin(a) + n * Math.cos(a), side = Math.abs(e * Math.cos(a) - n * Math.sin(a));
    assert.ok(!(out > 0 && out < 8.5 && side < 1.2), `${i.stall} ${out.toFixed(1)} m out, ${side.toFixed(1)} m aside`);
  }
});

test('canopies: the Cuyp is a canvas tunnel (no parasols), Ten Kate mostly green parasols over tables', () => {
  const of = (market: string) => placed.stalls.filter(s => s.market === market && s.goods !== 'van');
  assert.equal(of('albert-cuyp').filter(s => s.roof === 'parasol').length, 0);
  const kate = of('ten-kate'), parasols = kate.filter(s => s.roof === 'parasol');
  assert.ok(parasols.length / kate.length >= 0.55, `ten kate parasol share ${parasols.length}/${kate.length}`);
  assert.ok(parasols.filter(s => s.colour !== '#ebe8df').length / parasols.length >= 0.6, 'ten kate parasols mostly green');
  // Every parasol stands on a table, every canvas on a frame; trailers and coffee carts have neither.
  for (const s of kate.filter(x => x.roof)) {
    const parts = placed.instances.filter(i => i.stall === s.id).map(i => i.part);
    assert.ok(parts.includes(s.roof === 'parasol' || s.roof === 'tent' ? 'stall-table' : 'stall-frame'), s.id);
  }
});

test('measured lines: stall counts in the register\'s range (Cuyp 264 pitches, 5 of them benches; Ten Kate 86)', () => {
  assert.deepEqual(file.markets.slice(0, 6).map(m => m.id), ['albert-cuyp', 'ten-kate', 'dapper', 'westerstraat', 'noordermarkt', 'lindengracht']);
  const cuyp = frames('albert-cuyp').length, kate = frames('ten-kate').length;
  // The poffertjes stands bring no frame.
  assert.equal(cuyp, 264 - 5 - 3);
  assert.equal(kate, 86);
  // A traced row (tracedRows.test.ts) may keep a piece too short for a stall, or none where a routed way runs through it.
  for (const m of file.markets.filter(x => !x.sides.some(s => s.side.startsWith('row ')))) for (const s of m.sides) {
    assert.ok(s.depthM >= MIN_DEPTH_M, `${m.id} ${s.side} depth ${s.depthM}`);
    const total = localLine(s.kerb).cum.at(-1)!;
    for (const [a, b] of s.runs) assert.ok(a >= 0 && b <= total + 1e-6 && b - a >= STALL.length, `${m.id} ${s.side} run ${a}-${b}`);
  }
});

/** Crossings the rows must break at (OSM junction nodes on the market centrelines). */
const CROSSINGS: { market: string; name: string; at: LngLat; clearM: number }[] = [
  { market: 'albert-cuyp', name: 'Eerste van der Helststraat (node on way 7371794)', at: [4.893143, 52.355484], clearM: 6 },
  { market: 'albert-cuyp', name: 'Ferdinand Bolstraat (west end)', at: [4.890347, 52.354966], clearM: 10 },
  { market: 'albert-cuyp', name: 'Van Woustraat (east end)', at: [4.899544, 52.357162], clearM: 10 },
  // The city's pitch 39 stands on the corner itself, 3 m off (2026-12-25).
  { market: 'ten-kate', name: 'Kinkerstraat crossing (way 1239242863, its north end)', at: [4.867508, 52.366011], clearM: 3 },
  { market: 'ten-kate', name: 'Bellamystraat crossing', at: [4.866662, 52.367251], clearM: 4 },
];
for (const c of CROSSINGS) test(`named regression: no stall stands in the ${c.name} crossing`, () => {
  for (const i of frames(c.market)) {
    const d = Math.min(...stallFootprint(i).map(p => metres(p, c.at)), metres([i.lng, i.lat], c.at));
    assert.ok(d >= c.clearM, `${i.stall} ${d.toFixed(1)} m from ${c.name}`);
  }
});

test('named regression: the rider\'s corridor down the Albert Cuypstraat stays clear of every stall and van', () => {
  // Way 7371794 nodes, Ferdinand Bolstraat to Van Woustraat: the routed line. It is not the carriageway's middle: at the
  // west end BGT's rijbaan is 4 m wide and runs 0.5 m south to 3.5 m north of it, so the south row's roof edges come
  // within ~1.1 m of the line (s 72 m along the south kerb). 1.0 m is the floor: a rider on the line never meets canvas.
  const centre: LngLat[] = [[4.890347, 52.354966], [4.8909, 52.355068], [4.893071, 52.355471], [4.893226, 52.355502], [4.894329, 52.35572], [4.895293, 52.355939], [4.895995, 52.356116], [4.897376, 52.356515], [4.898809, 52.35694], [4.899428, 52.35713], [4.899544, 52.357162]];
  const l = localLine(centre), kx = KX(l.lat0);
  const dist = (p: LngLat) => {
    const x = (p[0] - l.lng0) * kx, y = (p[1] - l.lat0) * KY; let best = Infinity;
    for (let k = 1; k < l.pts.length; k++) {
      const a = l.pts[k - 1], b = l.pts[k], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
    }
    return best;
  };
  for (const i of frames('albert-cuyp')) for (const p of stallFootprint(i)) assert.ok(dist(p) >= 1.0, `${i.stall} ${dist(p).toFixed(2)} m`);
  for (const i of placed.instances.filter(x => x.part === 'van')) assert.ok(dist([i.lng, i.lat]) >= 1.0 + VAN.width / 2);
  // The two kerb lines leave the carriageway open: at least 3.5 m between facing rows wherever both stand.
  const m = file.markets.find(x => x.id === 'albert-cuyp')!;
  const [left, right] = m.sides;
  for (let k = 0; k < left.kerb.length; k += 10) {
    const d = Math.min(...right.kerb.map(p => metres(p, left.kerb[k])));
    assert.ok(d >= 3.5, `kerbs ${d.toFixed(2)} m apart at ${left.kerb[k]}`);
  }
});

test('named regression: Ten Kate keeps a clear centre aisle of at least 4 m between the counters', () => {
  const m = file.markets.find(x => x.id === 'ten-kate')!;
  const [left, right] = m.sides;
  // Facing kerbs (the canvas lines): the gap between the two kerb lines' midpoints. The counters stand FRONT_SETBACK_M
  // behind each kerb (lane tenkatemarkt-20261211: the kerb is the canvas line, as on the Cuyp; the canvas overhangs).
  const mid = (s: typeof left) => s.kerb[s.kerb.length >> 1];
  assert.ok(metres(mid(left), mid(right)) + 2 * FRONT_SETBACK_M >= 4.0);
  // The rider's line down the street (way 7373352) stays ROUTE_CLEAR_M from every canopy.
  const centre: LngLat[] = [[4.8666615, 52.3672511], [4.8675082, 52.366011]];
  for (const i of frames('ten-kate')) for (const p of stallFootprint(i)) assert.ok(distToLine(p, centre) >= 1.0, `${i.stall} ${distToLine(p, centre).toFixed(2)} m`);
});

/**
 * Ten Katestraat house fronts (BGT pand, PDOK, CC0; 2026-12-11 retrieval): the street-facing vertices, Bellamystraat to
 * Kinkerstraat. Note b70dc869 (2026-12-11, "we should probably custom model tenkatemarkt"): at ?markets=1&marketDay=Sa@11
 * the north-east row's green parasols nearly touched these fronts (~1.3 m; the row stood 0.8 m too far out).
 */
const TEN_KATE_FRONTS: Record<'north-east' | 'south-west', LngLat[]> = {
  'north-east': [[4.8667988, 52.3672262], [4.866791, 52.3672156], [4.8668263, 52.3671646], [4.8668768, 52.3670928], [4.8669054, 52.3670513], [4.8669324, 52.3670099], [4.8669606, 52.366969], [4.8669902, 52.3669282], [4.8670183, 52.3668873], [4.8670451, 52.3668459], [4.8670741, 52.3668037], [4.8671029, 52.3667644], [4.8671264, 52.3667278], [4.8671506, 52.3666926], [4.8671754, 52.3666566], [4.8672013, 52.3666212], [4.8672244, 52.3665854], [4.8672483, 52.3665506], [4.8672728, 52.3665149], [4.8673638, 52.3663831], [4.8673873, 52.366349], [4.8674477, 52.3662617], [4.8675679, 52.3661097]],
  'south-west': [[4.8665846, 52.3671737], [4.8666506, 52.3670777], [4.86665, 52.367076], [4.8666958, 52.3670094], [4.8667212, 52.3669739], [4.8667454, 52.3669385], [4.86677, 52.3669026], [4.8667944, 52.3668672], [4.8668189, 52.3668315], [4.8668434, 52.366796], [4.8668677, 52.3667605], [4.8668921, 52.3667239], [4.8669242, 52.3666775], [4.8669562, 52.3666307], [4.8669879, 52.3665844], [4.8670242, 52.3665313], [4.8671234, 52.3663848], [4.8671858, 52.3662957], [4.8672364, 52.3662231], [4.8672607, 52.3661896], [4.8672822, 52.3661572], [4.8673098, 52.3661167], [4.8673649, 52.3660368]],
};
for (const [side, fronts] of Object.entries(TEN_KATE_FRONTS)) test(`named regression: Ten Kate's ${side} row keeps the walkway to the house fronts (note b70dc869)`, () => {
  for (const i of frames('ten-kate')) {
    const reach = stallReach(i), samples: LngLat[] = [];
    for (let k = 0; k < 4; k++) for (let t = 0; t < 1; t += 0.05) samples.push([reach[k][0] + (reach[(k + 1) % 4][0] - reach[k][0]) * t, reach[k][1] + (reach[(k + 1) % 4][1] - reach[k][1]) * t]);
    const d = Math.min(...samples.map(p => distToLine(p, fronts)));
    // The fixture keeps one street-side vertex a metre, so its chords cut the jogs between neighbouring fronts by up to
    // ~0.2 m (scripts/markets/facade-clearance.ts measures the outlines themselves: 2.46 m at the narrowest).
    // Pitch 16 (2026-12-25) stands before such a jog: 0.32 m by the chord, clear of the outlines themselves.
    assert.ok(d >= FACADE_CLEAR_M - 0.32, `${i.stall} ${d.toFixed(2)} m from the ${side} fronts`);
  }
});

test('facades: footprint-to-outline distance, overlap is 0, stall reach covers the parasol and the frame', () => {
  const sq = (x: number, y: number, h: number): LngLat[] => [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]].map(([a, b]) => [4.9 + a / KX(52.37), 52.37 + b / KY] as LngLat);
  assert.ok(Math.abs(footprintToFacades(sq(0, 0, 1), [sq(5, 0, 1)]) - 3) < 0.01);
  assert.equal(footprintToFacades(sq(0, 0, 1), [sq(1.5, 0, 1)]), 0);
  assert.equal(footprintToFacades(sq(0, 0, 0.2), [sq(0, 0, 3)]), 0);
  assert.ok(STALL_BACK_M >= STALL.depth && STALL_BACK_M >= STALL.parasolD - STALL.overhang);
  const r = stallReach({ lng: 4.9, lat: 52.37, yaw: 0 }), ys = r.map(p => (p[1] - 52.37) * KY);
  assert.ok(Math.abs(Math.max(...ys) - STALL.overhang) < 1e-6 && Math.abs(Math.min(...ys) + STALL_BACK_M) < 1e-6);
});
