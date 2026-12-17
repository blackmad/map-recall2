// David 2026-12-17: "we should have multiple fronts on a building". With `shopHost` (default on, groundFloor/synth.ts) a
// pand holding several businesses draws one front per business, each over its own unit (template-units.ts). The reported
// shops are named regressions here: each must draw its own front over its own unit, at least UNIT.minM wide, with no two
// fronts of its pand sharing a stretch; with `shopHost` off the non-chain ones are gone again (the flag is the cause).
//
//   npm run test:unit-fronts-pins
import '../world/useBrowserMath.js';
import { gameChain, loadTile, ROOT, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk, ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.js';
import { frontProbe, type FrontProbeRec } from '../../src/canalRecall/threeBuildingMesh.js';
import { COVER_TOL_M, frontOverlaps } from '../../src/canalRecall/frontFit.js';
import { UNIT } from '../../src/canalRecall/groundFloor/units.js';

const PINS: Array<{ note: string; pand: string; tile: string; template: string; word: string; chain?: boolean; /** One front per business: this unit is another pand's row, so it draws no front here. */ absent?: true }> = [
  { note: '1fcd668d HEMA on the AH pand, Haarlemmerplein', pand: '0363100012237434', tile: '8414/5383', template: 'hema', word: '', chain: true },
  { note: 'e5e8bbab Maracuya, Jan Pieter Heijestraat', pand: '0363100012092757', tile: '8413/5384', template: 'coffeeBar', word: 'MARACUYA' },
  { note: 'e5e8bbab Dolores del Dia beside Maracuya', pand: '0363100012092757', tile: '8413/5384', template: 'secondHand', word: 'DOLORES DEL' },
  { note: '31beeab4 Odin, Bilderdijkstraat (the pand\'s own row)', pand: '0363100012143235', tile: '8413/5384', template: 'supermarket', word: '@odin', chain: true },
  { note: '31beeab4 Pakkend beside Odin', pand: '0363100012143235', tile: '8413/5384', template: 'tailor', word: 'PAKKEND' },
  { note: '31beeab4 Mesut is the next pand\'s row, not a second front on Odin\'s', pand: '0363100012143235', tile: '8413/5384', template: 'doner', word: 'MESUT', absent: true },
  { note: 'e5e8bbab Kashmir Lounge is 154391\'s row, not a second front on 092757', pand: '0363100012092757', tile: '8413/5384', template: 'cocktailBar', word: 'KASHMIR LOUNGE', absent: true },
  { note: '75b74aca Reshare, Kinkerstraat', pand: '0363100012164390', tile: '8413/5384', template: 'boutique', word: 'RESHARE STORE' },
  { note: '8d5fcc65 Johnny at the Spot, Jan Pieter Heijestraat', pand: '0363100012154391', tile: '8413/5384', template: 'boutique', word: 'JOHNNY AT SPOT' },
];

const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const g = globalThis as { __canalRecallShopHost?: boolean };
type Rec = FrontProbeRec;

async function fronts(on: boolean): Promise<Map<string, Rec[]>> {
  g.__canalRecallShopHost = on;
  const out = new Map<string, Rec[]>(), want = new Set(PINS.map(p => `NL.IMBAG.Pand.${p.pand}`));
  const units = new Map<string, unknown[]>();
  for (const tile of [...new Set(PINS.map(p => p.tile))]) {
    const features = (await loadTile(tile, gameChain())).map(r => r.styled) as Feature[];
    const mine = features.filter(f => want.has(String(f.properties.id)));
    for (const f of mine) units.set(String(f.properties.id), (f.properties.shopUnits as unknown[]) ?? []);
    const seen = new Set<string>();
    frontProbe.sink = r => { const k = `${r.id}|${r.template}|${r.s0.toFixed(2)}|${r.e.x0.toFixed(1)}`; if (want.has(r.id) && !seen.has(k)) { seen.add(k); (out.get(r.id) ?? out.set(r.id, []).get(r.id)!).push(r); } };
    buildFeatureChunk(mine, 'photo', 'walls', shellStreets(ROOT, features), shellProfiles(ROOT), features);
    frontProbe.sink = undefined;
  }
  (out as Map<string, Rec[]> & { units?: typeof units }).units = units;
  return out;
}

/** The pin's front: its template, its stretch's middle within 3 m of its unit's piece of wall. */
function frontOf(recs: Rec[], unit: [number, number, number, number] | undefined, template: string): Rec | undefined {
  if (!unit) return undefined;
  const [x0, y0, x1, y1] = [(unit[0] - ORIGIN.lng) * KX, (unit[1] - ORIGIN.lat) * KY, (unit[2] - ORIGIN.lng) * KX, (unit[3] - ORIGIN.lat) * KY];
  const dx = x1 - x0, dy = y1 - y0, len2 = dx * dx + dy * dy || 1;
  return recs.find(r => {
    if (r.template !== template) return false;
    const m = (r.s0 + r.s1) / 2, px = r.e.x0 + r.e.ux * m, py = r.e.y0 + r.e.uy * m;
    const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / len2));
    return Math.hypot(px - x0 - dx * t, py - y0 - dy * t) < 3;
  });
}

const on = await fronts(true), off = await fronts(false);
delete g.__canalRecallShopHost;
let bad = 0;
for (const p of PINS) {
  const id = `NL.IMBAG.Pand.${p.pand}`, recs = on.get(id) ?? [];
  const units = ((on as unknown as { units: Map<string, unknown[]> }).units.get(id) ?? []) as Array<[string, number, number, number, number, string]>;
  const u = units.find(x => x[0] === p.template && x[5] === p.word);
  const f = frontOf(recs, u?.slice(1, 5) as [number, number, number, number] | undefined, p.template);
  const overl = frontOverlaps(recs.map((r, i) => ({ key: `${i}`, f: r }))).filter(o => o.overlapM > COVER_TOL_M);
  const offUnits = ((off as unknown as { units: Map<string, unknown[]> }).units.get(id) ?? []) as Array<[string, number, number, number, number, string]>;
  const offF = frontOf(off.get(id) ?? [], offUnits.find(x => x[0] === p.template && x[5] === p.word)?.slice(1, 5) as [number, number, number, number] | undefined, p.template);
  const why = p.absent ? [!u && 'no unit in the template extract', f && 'drawn twice: a front here and its own pand\'s row', ...overl.map(o => `two fronts of the pand share ${o.overlapM.toFixed(2)} m`)].filter(Boolean) : [
    !u && 'no unit in the template extract',
    u && !f && 'no front over its unit',
    f && f.s1 - f.s0 < UNIT.minM - 1e-6 && `front ${(f.s1 - f.s0).toFixed(2)} m < ${UNIT.minM} m`,
    ...overl.map(o => `two fronts of the pand share ${o.overlapM.toFixed(2)} m`),
    !p.chain && offF && 'drawn with shopHost off too (the pin no longer proves the flag)',
  ].filter(Boolean);
  console.log(`${why.length ? 'FAIL' : 'ok  '} ${p.note} (${p.pand}, ${recs.length} fronts on the pand${f ? `, its own ${(f.s1 - f.s0).toFixed(1)} m` : ''})${why.length ? `: ${why.join('; ')}` : ''}`);
  if (why.length) bad++;
}
if (bad) process.exitCode = 1;
