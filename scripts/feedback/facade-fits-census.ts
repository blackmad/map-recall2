// Census for lane facade-fits-20261212 (feedback triage 2026-12-12b clusters E and F), through the runtime's default path
// (scripts/world/pipeline.ts loadTile + buildFeatureChunk 'extras', as the near tier builds them).
//
//  E (notes 62d018c1 Overtoom grillroom, a775e12d Damstraat Madame Blue): shopfront walls that drew a vertical ornament of
//    the upper facade (shopVerticals.ts SHOP_VERTICALS: pilasters, fins, quoins) that comes down past the shop board's cap.
//  F (notes a32f9c65 Amstelstraat, edbf13d9 Rokin): walls whose ground shutters (wallDressFit.ts groundShutters) differ
//    with the door clearance on and off, and the shutter pairs that drops.
//  efe909ed (Haarlemmerdijk SCHATKAMER): walls with corner pilasters on a facet that ends mid-run (a pilaster at the joint).
//
//   npx tsx scripts/feedback/facade-fits-census.ts [--tiles=8414/5384,...] [--json=out.json] [--hashes=h.json] [--pands=0363...]
//   SHOP_PILASTER=0 SHUTTER_DOOR_CLEAR=0 npx tsx scripts/feedback/facade-fits-census.ts --hashes=off.json   (fixes off)
// `--hashes`: a hash of each building's extras chunk (built alone, its tile as context), so an off and an on run diff into
// the buildings whose extras change at all (budget knock-ons included): `--diff=off.json,on.json` prints that count.
// `--pands`: print each street wall of those pands (shopfront, components drawn, the board cap, doors) as it is dressed.
import '../world/useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { EXTRACT, ROOT, gameChain, loadTile, type Feature } from '../world/pipeline.js';
import { shellProfiles, shellStreets } from '../world/shellBake.js';
import { buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.js';
import { ExtraSink, extraUsage, type ExtraContext } from '../../src/canalRecall/facadeExtras.js';
import { doorSpans } from '../../src/canalRecall/facadeOrnaments.js';
import { shopBoardCapTop } from '../../src/canalRecall/shopCornice.js';
import { SHOP_VERTICALS } from '../../src/canalRecall/shopVerticals.js';
import { groundShutters } from '../../src/canalRecall/wallDressFit.js';
import { modelCoveredIds } from '../look/modelCovered.js';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const short = (id: unknown) => String(id).replace(/^.*\./, '');

const diff = arg('diff');
if (diff) {
  const [a, b] = diff.split(',').map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, number>);
  const changed = Object.keys(b).filter(k => k in a && a[k] !== b[k]);
  console.log(JSON.stringify({ buildings: Object.keys(b).length, changed: changed.length, sample: changed.slice(0, 20) }));
  process.exit(0);
}

const dir = path.join(EXTRACT, 'building-tiles/14');
const allTiles = () => fs.readdirSync(dir).flatMap(x => fs.readdirSync(path.join(dir, x)).map(y => `${x}/${y.replace(/\.geojson\.gz$/, '')}`));
const pands = arg('pands')?.split(',').map(short);
let tiles = arg('tiles')?.split(',') ?? allTiles();
if (pands && !arg('tiles')) {
  const want = new Set(pands);
  tiles = tiles.filter(t => (JSON.parse(gunzipSync(fs.readFileSync(path.join(dir, `${t}.geojson.gz`))).toString()) as { features: Feature[] }).features.some(g => want.has(short(g.properties.id))));
}

type Tally = { walls: number; ids: Set<string> };
const tally = (): Tally => ({ walls: 0, ids: new Set<string>() });
const T = { shopWalls: tally(), verticalOnShop: tally(), verticalThroughBoard: tally(), shutters: tally(), shutterChanged: tally(), pilasters: tally(), pilasterMidRun: tally() };
const byId: Record<string, number> = {};
let pairsBefore = 0, pairsAfter = 0;
const hit = (t: Tally, c: ExtraContext) => { t.walls++; t.ids.add(short(c.id)); };
const g = globalThis as { __canalRecallShutterDoorClear?: boolean };

/** The shutter leaves groundShutters draws on this wall with the door clearance `on` (a scratch sink). */
function shutterPlan(c: ExtraContext, on: boolean): string {
  const prev = g.__canalRecallShutterDoorClear;
  g.__canalRecallShutterDoorClear = on;
  try {
    const s = new ExtraSink(Number.MAX_SAFE_INTEGER);
    groundShutters(c, s, '#000000');
    return s.tris.map(t => t.p.map(p => p.map(v => v.toFixed(3)).join(',')).join(';')).join('|');
  } finally { if (prev === undefined) delete g.__canalRecallShutterDoorClear; else g.__canalRecallShutterDoorClear = prev; }
}

// Pands a model draws (scripts/look/modelCovered.ts): the game never shows their generic extras; not counted.
const covered = modelCoveredIds();
extraUsage.record = (c, used) => {
  if (covered.has(short(c.id))) return;
  const cap = shopBoardCapTop(c.base, c.layout.groundM);
  if (c.shopfront && c.groundLevel) {
    hit(T.shopWalls, c);
    const v = used.filter(u => SHOP_VERTICALS.has(u));
    if (v.length) hit(T.verticalOnShop, c);
    // With the flags off: corner-pilasters start 15 cm and brick-fins 30 cm under the first floor line, the quoins at
    // 0.25 m; vertical-fins start on the line itself (over the cap, 3 cm under it).
    const through = v.filter(u => u !== 'vertical-fins');
    if (through.length) { hit(T.verticalThroughBoard, c); for (const u of through) byId[u] = (byId[u] ?? 0) + 1; }
  }
  // efe909ed (shopVerticals.ts pilasterRunXs): corner pilasters on a facet that ends mid-run stood one at the joint.
  if (used.includes('corner-pilasters')) { hit(T.pilasters, c); if (c.runStart === false || c.runEnd === false) hit(T.pilasterMidRun, c); }
  if (used.includes('shutters-3d')) {
    hit(T.shutters, c);
    const off = shutterPlan(c, false), on = shutterPlan(c, true);
    // A pair is two boxes without bottom or back (8 triangles each).
    const n = (s: string) => (s ? s.split('|').length : 0);
    pairsBefore += n(off) / 16; pairsAfter += n(on) / 16;
    if (off !== on) hit(T.shutterChanged, c);
  }
  if (pands?.includes(short(c.id)) && (c.streetSide ?? c.layout.doorBays.length > 0)) {
    console.log(JSON.stringify({ id: short(c.id), wall: c.wallKey, len: +c.f.len.toFixed(2), style: c.style, period: c.period, shopfront: !!c.shopfront, ground: c.groundLevel,
      base: +c.base.toFixed(2), groundM: +c.layout.groundM.toFixed(2), cap: +(cap - c.base).toFixed(2), doors: doorSpans(c).map(d => [+(d.x - d.hw).toFixed(2), +(d.x + d.hw).toFixed(2)]), used, ...(process.env.DUMP ? { layout: c.layout, openings: c.openings, top: c.top, wallHex: c.wallHex, recipe: !!c.recipe, runStart: c.runStart, runEnd: c.runEnd } : {}) }));
  }
};

const chain = gameChain();
let n = 0, buildings = 0;
const hashOut = arg('hashes');
const hashes: Record<string, number> = {};
for (const tile of tiles) {
  const rows = await loadTile(tile, chain);
  const features = rows.map(r => r.styled) as Feature[];
  if (!features.length) continue;
  buildings += features.length;
  const streets = shellStreets(ROOT, features), profiles = shellProfiles(ROOT);
  if (hashOut || pands) {
    for (const f of features) {
      const id = short(f.properties.id);
      if (pands && !pands.includes(id)) continue;
      const ch = buildFeatureChunk([f], 'photo', 'extras', streets, profiles, features);
      let h = 2166136261;
      for (let i = 0; i < ch.positions.length; i++) { h ^= Math.round(ch.positions[i] * 1000); h = Math.imul(h, 16777619); }
      for (let i = 0; i < (ch.colors?.length ?? 0); i++) { h ^= ch.colors![i]; h = Math.imul(h, 16777619); }
      hashes[id] = h >>> 0;
    }
  } else buildFeatureChunk(features, 'photo', 'extras', streets, profiles, features);
  if (++n % 20 === 0) console.error(`${n}/${tiles.length} tiles`);
}
const out = { flags: { SHOP_PILASTER: process.env.SHOP_PILASTER ?? '', PILASTER_RUN_ENDS: process.env.PILASTER_RUN_ENDS ?? '', SHUTTER_DOOR_CLEAR: process.env.SHUTTER_DOOR_CLEAR ?? '' }, tiles: n, buildings,
  ...Object.fromEntries(Object.entries(T).map(([k, t]) => [k, { walls: t.walls, buildings: t.ids.size }])),
  verticalThroughBoardById: byId, shutterPairs: { clearanceOff: Math.round(pairsBefore), clearanceOn: Math.round(pairsAfter) } };
console.log(JSON.stringify(out, null, 1));
const json = arg('json');
if (json) fs.writeFileSync(json, JSON.stringify(out, null, 1));
if (hashOut) fs.writeFileSync(hashOut, JSON.stringify(hashes));
