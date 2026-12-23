/**
 * Job B fault 5 (round-things), branch mistral/investigations, 2026-12-23.
 *
 *   node --import tsx scripts/investigations/round-things.ts [--json=docs/investigations/round-things.json]
 *
 * Lists the round objects drawn with fewer than 16 sides, with how often each appears. Segment counts were
 * read from the model code (file:line per row); frequencies from the staged extracts
 * (public/data/extracts/amsterdam/street-furniture/index.json counts, wind-turbines-v1.json,
 * parked-cars-v1/index.json) and the published shop-templates extract (bike-shop fronts).
 *
 * The "12 sides" bike wheels of the fault report are the shop bikes: scripts/shop-props/bake-shop-bikes.ts:32-36
 * bakes perp/shop wheels at 12 sides (window bikes at 10), output src/canalRecall/shopProps/bikeMeshes.generated.ts.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

const sf = read('public/data/extracts/amsterdam/street-furniture/index.json').counts;
const Ext = 'public/data/extracts/amsterdam';
const turbines = existsSync(`${Ext}/wind-turbines-v1.json`) ? (read(`${Ext}/wind-turbines-v1.json`).features ?? read(`${Ext}/wind-turbines-v1.json`)).length : null;
const parkedCars = existsSync(`${Ext}/parked-cars-v1/index.json`) ? (read(`${Ext}/parked-cars-v1/index.json`).total ?? null) : null;

// bike-shop fronts from the published extract (template 'bike')
const ext = read(`${Ext}/shop-templates.json`);
let bikeFronts = 0;
const scan = (rec: any) => { if (ext.templates[rec[0]] === 'bike') bikeFronts++; };
for (const rec of Object.values(ext.buildings ?? {})) scan(rec);
for (const spans of Object.values(ext.units ?? {})) for (const s of spans as any[]) scan(s);

const rows = [
  { object: 'shop-bike wheel (perp/shop)', sides: 12, where: 'scripts/shop-props/bake-shop-bikes.ts:32-36', freq: `~${bikeFronts} bike-shop fronts x 1-8 bikes (shopProps/layout.ts:48-55, retailBikes.ts:89-99)` },
  { object: 'shop-bike wheel (window)', sides: 10, where: 'scripts/shop-props/bake-shop-bikes.ts:32-36', freq: '1-2 per front (layout.ts:48-55)' },
  { object: 'HUD bike tyre arc / tube', sides: '10 arc, 5 tube', where: 'src/canalRecall/engine/bikeHud.ts:344-345', freq: '1 (player bike)' },
  { object: 'houseboat deck-bike wheel', sides: 6, where: 'src/canalRecall/houseboatParts.ts:306-310', freq: '~30% of eligible houseboats, 1-2 each (houseboats.ts:474-476)' },
  { object: 'lamp post shaft/base/bowl', sides: 6, where: 'src/canalRecall/streetFurniture/models.ts:369-370,377', freq: sf.lamp?.pole ?? null },
  { object: 'canal lantern base/shaft', sides: 6, where: 'src/canalRecall/streetFurniture/models.ts:353-354', freq: sf.lamp?.lantern ?? null },
  { object: 'canal lantern glass/roof/finial', sides: 4, where: 'src/canalRecall/streetFurniture/models.ts:355,359-362', freq: sf.lamp?.lantern ?? null },
  { object: 'reclamezuil body', sides: 10, where: 'src/canalRecall/streetFurniture/models.ts:450-455', freq: sf['ad-column']?.reclamezuil ?? null },
  { object: 'reclamezuil finial', sides: 4, where: 'src/canalRecall/streetFurniture/models.ts:456', freq: sf['ad-column']?.reclamezuil ?? null },
  { object: 'container lift post / discs', sides: '6 / 8', where: 'src/canalRecall/streetFurniture/models.ts:290-291,345-346', freq: Object.values(sf.container ?? {}).reduce((a: number, b: any) => a + b, 0) },
  { object: 'container rest drum', sides: 6, where: 'src/canalRecall/streetFurniture/models.ts:234', freq: '30% of rest clusters (CONTAINER_DRUM_SHARE=0.3)' },
  { object: 'container glas throw-in hole', sides: 10, where: 'src/canalRecall/streetFurniture/models.ts (hole ring)', freq: sf.container?.glas ?? null },
  { object: 'bike-rack hoop (nietje)', sides: 4, where: 'src/canalRecall/streetFurniture/models.ts hoopModel (b.tube)', freq: `${(sf['bike-rack']?.fietsenrek ?? 0) * 5} hoops (5 per rack)` },
  { object: 'krul urinal posts/finial', sides: 8, where: 'src/canalRecall/streetFurniture/models.ts:531,535,545', freq: sf.urinal?.krul ?? null },
  { object: 'abri posts', sides: 4, where: 'src/canalRecall/streetFurniture/models.ts abriModel', freq: sf.abri?.abri ?? null },
  { object: 'Amsterdammertje bollard', sides: 4, where: 'src/canalRecall/ownGround/streets.ts:889-906', freq: 'every 1.6 m along canal-side kerbs (streets.ts:514) — not counted' },
  { object: 'parked-car wheel (far LOD)', sides: '8 (near 16)', where: 'src/canalRecall/parkedCars/carModels.ts:155', freq: `${parkedCars} cars, OFF by default (?parkedCars=1)` },
  { object: 'wind turbine tower', sides: 14, where: 'src/canalRecall/turbines/windTurbines.ts:60', freq: turbines },
  { object: 'turbine nacelle/spinner/blades', sides: '10 / 9 / 6', where: 'src/canalRecall/turbines/windTurbines.ts:64,69,75', freq: turbines },
  { object: 'tree trunk/limb (far LOD)', sides: '4 / 3', where: 'src/canalRecall/trees/treeModels.ts:262', freq: '~80k objects (rendererShared/treeInstances.ts:6) — not counted exactly' },
  { object: 'kiosk trailer wheel', sides: 12, where: 'src/canalRecall/kiosks/kioskKit.ts:447', freq: 'per placed kiosk — not counted' },
  { object: 'market cheese wheel / van wheel', sides: '6 / 4', where: 'src/canalRecall/markets/stallKit.ts:316-325,355', freq: 'market days only — not counted' },
  { object: 'landmark round window', sides: '8 (16 if octagon)', where: 'src/canalRecall/landmarks/roundLight.ts:49', freq: 'per recipe usage — not counted' },
  { object: 'boat HUD helm spokes/hub', sides: '4 / 8', where: 'src/canalRecall/engine/boatHud.ts:173,175-176', freq: '1 when on a boat' },
];

const out = { rule: 'scripts/investigations/round-things.ts', date: '2026-12-23', bikeFronts, streetFurnitureCounts: sf, turbines, parkedCars, rows };
console.log(JSON.stringify({ ...out, rows: undefined }, null, 1));
for (const r of rows) console.log(`  ${String(r.sides).padEnd(12)} ${r.object.padEnd(34)} ${String(r.freq).padEnd(28)} ${r.where}`);
if (flag('json')) writeFileSync(flag('json')!, JSON.stringify(out, null, 1));
