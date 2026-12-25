// Where the hand-built models stand (David, 2026-12-19, e383d4e5 Hoofdweg: "building sinking into ground"). A model is one rigid
// box set on the lowest ground within 3 m of its centre, often a courtyard; along a street that climbs 1.3 m its doors drown.
// Per model inside the A10 ring this samples the ground 0.75 m outside its walls every 2 m. Where over BURIED_SHARE of them
// stand over 0.3 m above its floor, it fits a lift, and for a row of houses a slope along the street, and keeps it only where
// that clears the walls without leaving others hanging. A model whose spec names the pavement it was measured from (`zeroAt`)
// stands exactly there. Every other model stays where it is.
// Where that fails, or leaves the front wrong, the floor follows the street alone and the walls run down to the yard (streetBase.ts).
//   npm run stage:model-bases            writes src/canalRecall/ownGround/modelBases.json, prints the distribution before and after
//   npm run check:model-bases            exits 1 when the file is stale, a named model stands in the ground, or more fronts
//                                        stand wrong than in stage-model-bases.known.json (`-- --update` there after a gain)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fromLocal, GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { modelFootprint, outsidePoints, type Placed } from './modelOutline.ts';
import { modelEdge, monumentLift, ownFoot } from '../../src/canalRecall/landmarks/modelEdge.ts';
import { SIDEWALK_TOP } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { a10Ring, inRingLL } from './levels/ringCells.ts';
import { fitToStreet, STREET, streetCost, type WallSample } from '../../src/canalRecall/ownGround/streetBase.ts';
import { FOOT } from '../../src/canalRecall/landmarks/modelFoot.ts';
import { ratchet } from '../lib/ratchet.ts';

type V = [number, number];
interface Spec { id: string; chunkPands?: boolean; suppressOsmIds?: string[]; surveyed?: Partial<Placed>; modelUrl: string; assetKind?: string; footprint: { centre: V; lengthMetres: number; widthMetres?: number }; buildingFootprint?: { type: string; coordinates: never } | null }
const FILE = 'src/canalRecall/ownGround/modelBases.json';
const OUT_M = 0.75, STEP_M = 2, DEEP_M = 0.3, BURIED_SHARE = 0.3, GAIN = 0.15, HANG_SHARE = 0.1, LIFT_MAX_M = 3;
/** Only a row of houses follows its street: at least this many buildings over this length, at most this steep. */
const ROW_PANDS = 3, ROW_M = 40, SLOPE_MAX = 0.025;
/** Rows set by the ground along their front, not by the walls all round: the street climbs, but under BURIED_SHARE of the walls drown. */
const SET: Record<string, { lift: number; gx: number; gy: number }> = {
  // De Clercqstraat climbs 0.7 m from Bilderdijkstraat to the Da Costakade bridge: level, the row hung 0.3 m over the pavement at one end
  'adr-111-125': { lift: 0.23, gx: -0.0007, gy: 0.0003 },
  'adr-118-132': { lift: 0.04, gx: 0.0006, gy: 0.0003 },
  'adr-127-137': { lift: 0.28, gx: 0.0033, gy: -0.0001 },
  'adr-134-146': { lift: 0.36, gx: -0.0006, gy: -0.0023 },
  'adr-139-149': { lift: 0.35, gx: 0.0006, gy: 0 },
  'adr-151-161': { lift: 0.44, gx: 0.0052, gy: 0.0006 },
  'adr-167-177': { lift: 0.08, gx: -0.0005, gy: 0.0003 },
  'adr-168-178': { lift: 0.23, gx: -0.0044, gy: 0.0013 },
  'adr-179-189': { lift: 0.22, gx: -0.0007, gy: 0.0004 },
  'adr-29-43': { lift: 0.71, gx: 0.0038, gy: 0.0132 },
  'adr-45-55': { lift: 1.36, gx: 0.0015, gy: 0.0008 },
  'adr-57-63': { lift: 0.86, gx: -0.0129, gy: -0.0244 },
  'adr-62-72': { lift: 1.44, gx: 0.0014, gy: -0.001 },
  'adr-65-71': { lift: 0.08, gx: 0.0005, gy: -0.0082 },
  'adr-73-77': { lift: 0.13, gx: -0.008, gy: -0.0115 },
  'adr-74-82': { lift: 1.3, gx: -0.0012, gy: -0.0001 },
  'adr-98-116': { lift: 0.35, gx: -0.0035, gy: -0.0011 },
  'adr-99-109': { lift: 0.55, gx: -0.0006, gy: 0.0001 },
  'ove-306-318': { lift: 0.03, gx: 0.0033, gy: -0.0022 },
  'ove-320-332': { lift: 0.18, gx: -0.0014, gy: -0.0005 },
  'ove-334-344': { lift: 0.16, gx: 0.0006, gy: 0.0002 },
  'ove-346-356': { lift: 0.01, gx: -0.0012, gy: -0.0004 },
  'ove-200-210': { lift: 0.58, gx: -0.0004, gy: -0.0001 },
  'ove-212-222': { lift: 0.68, gx: -0.0011, gy: -0.0004 },
  'ove-224-248': { lift: 0.18, gx: 0.0022, gy: 0.0009 },
  'ove-250-262': { lift: 0.35, gx: -0.0002, gy: 0 },
  'ove-264-276': { lift: 0.24, gx: 0.0012, gy: 0.0005 },
  'ove-278-298': { lift: 0.6, gx: -0.0023, gy: -0.0019 },
  'ove-390-398': { lift: 0, gx: -0.0011, gy: -0.0008 },
  'ove-400-412': { lift: -0.04, gx: 0.0005, gy: 0.0002 },
  'ove-414-426': { lift: 0, gx: -0.0007, gy: 0.0003 },
  'ove-428-442': { lift: 0.08, gx: -0.0002, gy: 0.0002 },
  'ove-444-458': { lift: 0.17, gx: -0.0007, gy: 0.0017 },
  'ove-460-474': { lift: 0.01, gx: 0.001, gy: 0.0025 },
  'ove-476-486': { lift: 0, gx: -0.0012, gy: -0.0005 },
  'ove-488-494': { lift: 0.01, gx: -0.0007, gy: -0.0008 },
  'ove-496-498': { lift: 0.02, gx: -0.0052, gy: -0.0005 },
  'ove-500-522': { lift: -0.03, gx: -0.0004, gy: -0.0002 },
  'ove-524-546': { lift: 0.06, gx: 0.0006, gy: 0.0003 },
  'ove-548-556': { lift: 0, gx: -0.0009, gy: 0.0017 },
  'ove-558-576': { lift: 0.01, gx: -0.0029, gy: -0.0014 },
  'bol-2-8': { lift: 0.23, gx: 0, gy: 0.0005 },
  'bol-16-18': { lift: 0.14, gx: 0.0001, gy: 0.0006 },
  'bol-28-38': { lift: 0.46, gx: 0.0007, gy: -0.001 },
  'bol-46-48': { lift: -0.05, gx: 0.0002, gy: 0.0018 },
  'bol-58-60': { lift: 0.04, gx: -0.0003, gy: 0.0004 },
  'bol-7-9': { lift: 0.02, gx: 0.0003, gy: 0.0024 },
  'bol-13-19': { lift: 0.02, gx: -0.0091, gy: 0.0032 },
  'bol-23-29': { lift: 0.16, gx: 0, gy: 0.0002 },
  'bol-33-43': { lift: 0.02, gx: -0.0017, gy: 0.0026 },
  'bol-47-49': { lift: 0.01, gx: 0, gy: -0.0002 },
  'bol-98-102': { lift: 0.16, gx: -0.0003, gy: 0.0016 },
  'bol-106-108': { lift: 0.04, gx: -0.0006, gy: 0.0029 },
  'bol-114-116': { lift: 0.05, gx: -0.0005, gy: 0.002 },
  'bol-132-134': { lift: 0.12, gx: 0.0013, gy: -0.0056 },
  'bol-140-142': { lift: 0.35, gx: -0.0023, gy: 0.0028 },
  'bol-166-168': { lift: -0.17, gx: 0, gy: 0.0011 },
  'bol-190-194': { lift: 0.4, gx: 0.0019, gy: 0.0013 },
  'bee-81-91': { lift: 0.02, gx: 0.0016, gy: -0.0007 },
  'bee-93-103': { lift: -0.04, gx: -0.0004, gy: -0.0022 },
  'bee-105-119': { lift: 0.16, gx: -0.0065, gy: -0.0152 },
  'bee-168-152': { lift: 0.76, gx: 0.0024, gy: -0.0154 },
  'bee-148-132': { lift: -0.08, gx: -0.0008, gy: -0.009 },
  'bee-128-112': { lift: 0, gx: -0.0001, gy: -0.0013 },
  'bee-110-106': { lift: 0.06, gx: -0.001, gy: 0.0009 },
  'bee-96-86': { lift: 0.08, gx: -0.0045, gy: -0.0005 },
  'bee-80-62': { lift: -0.02, gx: 0.0019, gy: -0.0006 },
  'bee-3-9': { lift: 0.86, gx: 0.0046, gy: 0.0119 },
  'bee-11-13': { lift: 0.06, gx: 0.0001, gy: 0.0002 },
  'bee-23-27': { lift: 0.06, gx: 0.0017, gy: -0.0008 },
  'bee-40': { lift: 0.04, gx: -0.0067, gy: -0.0047 },
  'spa-760-632': { lift: 0.26, gx: -0.0023, gy: 0.0047 },
  'spa-846-792': { lift: 0.24, gx: -0.001, gy: 0.0057 },
  'spa-612': { lift: 0.09, gx: 0.0015, gy: -0.0031 },
  'spa-460': { lift: 0.24, gx: 0.0004, gy: -0.0008 },
  'spa-50-34': { lift: 0.13, gx: -0.0005, gy: 0.001 },
  'spa-30-18': { lift: 0.3, gx: -0.0004, gy: 0.002 },
  'spa-14-12': { lift: 0.19, gx: -0.0009, gy: 0.0005 },
  'spa-69-83': { lift: 0.12, gx: -0.0002, gy: 0.0003 },
  'spa-85-111': { lift: 0.07, gx: -0.0018, gy: 0.0038 },
  'spa-29-33': { lift: 0.7, gx: -0.0009, gy: 0.0018 },
  'spa-11-13': { lift: 1.29, gx: 0.0008, gy: -0.0015 },
  'spa-23-25': { lift: 0.84, gx: 0.0006, gy: -0.0013 },
  'spa-57-63': { lift: 0.45, gx: 0.001, gy: -0.002 },
  'spa-139-149': { lift: 1.5, gx: -0.002, gy: 0.0116 },
  'mar-107-119': { lift: 0.87, gx: 0, gy: 0 },
  'mar-150': { lift: 0.12, gx: 0.0018, gy: 0.0096 },
  'mar-182-188': { lift: 0.23, gx: 0.0001, gy: -0.0003 },
  'mar-218-222': { lift: 0.26, gx: 0.0003, gy: -0.0008 },
  'mar-236-242': { lift: 0.27, gx: 0.0048, gy: -0.0112 },
  'mar-283-303': { lift: 0.6, gx: -0.0012, gy: -0.0028 },
  'mar-307-317': { lift: 0.19, gx: -0.0976, gy: 0.034 },
  'mar-346-356': { lift: 0.7, gx: -0.0013, gy: -0.0006 },
  'mar-372-382': { lift: 1.07, gx: 0.0032, gy: -0.0143 },
  'mar-383': { lift: 0.86, gx: 0.0023, gy: -0.0114 },
  'mar-384-386': { lift: 0.93, gx: -0.0089, gy: 0.0179 },
  'mar-401-403': { lift: 0.87, gx: -0.0007, gy: 0.0014 },
  'mar-78-82': { lift: 0.12, gx: 0.0037, gy: 0.0094 },
  'wet-10-14': { lift: 0.39, gx: 0.0069, gy: 0.0093 },
  'wet-112-128': { lift: 0.58, gx: 0.0001, gy: 0 },
  'wet-151-157': { lift: 0.56, gx: 0.0004, gy: 0.0018 },
  'wet-163-171': { lift: 0.01, gx: 0.0008, gy: -0.0001 },
  'wet-179-181': { lift: 0.53, gx: 0.0015, gy: -0.0002 },
  'wet-34-40': { lift: -0.15, gx: -0.0055, gy: 0.0022 },
  'wet-71-77': { lift: 0.84, gx: -0.0004, gy: 0.0003 },
  'wet-84-102': { lift: 0.12, gx: 0.001, gy: -0.0001 },
  'wet-91-99': { lift: 0.45, gx: 0.0002, gy: -0.0002 },
  'sar-25-41': { lift: 0.88, gx: -0.0153, gy: -0.0052 },
  'sar-38-40': { lift: 0.82, gx: 0, gy: -0.0002 },
  'sar-56-68': { lift: 0.9, gx: 0.0006, gy: 0.0002 },
  'sar-167-181': { lift: 0.63, gx: 0.0013, gy: 0.0004 },
  'sar-183-197': { lift: 0.55, gx: -0.0006, gy: -0.0002 },
  'sar-199-213': { lift: 0.62, gx: -0.0012, gy: -0.0004 },
  'wet-113-129': { lift: 1.03, gx: -0.0081, gy: 0.0063 },
  'wet-131-147': { lift: 0.41, gx: -0.0001, gy: 0.0002 },
  'mar-14-26': { lift: 0.67, gx: -0.0002, gy: -0.0005 },
  'mar-28-38': { lift: 0.51, gx: -0.0003, gy: -0.0008 },
  'mar-46-56': { lift: 0.75, gx: 0.0001, gy: 0.0002 },
  'mar-319-335': { lift: 1.22, gx: -0.0002, gy: -0.0011 },
  'mar-341-345': { lift: -0.03, gx: 0.0003, gy: 0.0016 },
  'zee-27-41': { lift: 0.04, gx: -0.0186, gy: -0.0018 },
  'zee-43-49': { lift: -0.01, gx: -0.02, gy: -0.0022 },
  'dac-53-65': { lift: 1.33, gx: 0.0118, gy: 0.0175 },
  'dac-67-81': { lift: 0.2, gx: 0.0118, gy: -0.0018 },
  'dac-83-87': { lift: 0.61, gx: 0.0129, gy: 0.0032 },
  'dac-91-95': { lift: 0.54, gx: 0.005, gy: -0.0175 },
  'adr-85-91': { lift: 0.05, gx: -0.0058, gy: -0.007 },
  'adr-154-160': { lift: 0.44, gx: 0.0008, gy: -0.0012 },
  'adr-221-227': { lift: 0.05, gx: 0.012, gy: 0.0033 },
  'adr-251-261': { lift: 0.08, gx: -0.0084, gy: -0.0027 },
  'adr-263-271': { lift: 0.31, gx: 0.0006, gy: -0.0005 },
  'adr-275-281': { lift: 0.03, gx: -0.0012, gy: 0.0005 },
  'adr-262-268': { lift: 0.07, gx: -0.0001, gy: -0.0023 },
  'adr-385-389': { lift: 0.38, gx: 0.0058, gy: 0.0029 },
  'clercq-24-40': { lift: 0.16, gx: 0.0139, gy: 0.005 },
  'clercq-59-77': { lift: -0.37, gx: -0.0223, gy: 0.0126 },
  'clercq-29-41': { lift: 0.21, gx: 0.0157, gy: 0.0047 },
  'clercq-43-51': { lift: 0.37, gx: 0.0083, gy: -0.0016 },
  'clercq-17-27': { lift: 0.08, gx: -0.0173, gy: -0.0047 },
  'clercq-1-15': { lift: 0.06, gx: -0.0043, gy: 0.0038 },
  'clercq-110-122': { lift: 0.82, gx: -0.0107, gy: -0.0035 },
  'clercq-126-136': { lift: 1.17, gx: -0.0235, gy: -0.018 },
  'clercq-42-50': { lift: 0.02, gx: 0.0048, gy: -0.0059 },
  'clercq-84-94': { lift: 0.43, gx: 0.0234, gy: -0.0203 },
  'clercq-96-108': { lift: 0.05, gx: 0.0045, gy: -0.023 },
  'clercq-52-66': { lift: 0.29, gx: -0.0059, gy: -0.002 },
  'clercq-68-82': { lift: 0.09, gx: -0.007, gy: -0.0333 },
  'clercq-111-129': { lift: 0.18, gx: -0.0138, gy: 0.0208 },
  'clercq-79-93': { lift: 0.29, gx: 0.0081, gy: 0.0247 },
  'clercq-95-109': { lift: 0.04, gx: -0.0062, gy: 0.0146 },
  // Between the measured rows of the Zeeburgerdijk and the Sarphatistraat: they stood 0.8 to 1.4 m deep in the pavement (2026-12-25)
  'zeeburgerdijk-zuid-west': { lift: 0.54, gx: 0.0203, gy: 0 }, 'zeeburgerdijk-zuid-oost': { lift: 1.09, gx: -0.0019, gy: 0 },
  'sarphati-dubbelgevel': { lift: 0.92, gx: 0, gy: 0 }, 'sarphati-grachtenpand': { lift: 0.83, gx: 0, gy: 0 },
  // wide flat monuments on a foot of their own (onFoot in scripts/landmarks/memorial-frame.ts): the foot goes into the ground, the floor lies just over it
  'rembrandtmonument': { lift: -0.12, gx: 0, gy: 0 }, 'slavernijmonument': { lift: -0.15, gx: 0, gy: 0 }, 'spanjemonument': { lift: -0.18, gx: 0, gy: 0 }, 'walraven-van-hall': { lift: -0.2, gx: 0, gy: 0 },
  'rijksmuseum': { lift: -1.3, gx: 0, gy: 0 }, 'de-schreeuw-oosterpark': { lift: 0.12, gx: 0, gy: 0 },
};
/** A hand-built model on a slope says where its y = 0 is (`zeroAt` in its spec: a point on the pavement it was measured from). */
const zeroAt = (id: string): V | undefined => { const p = `scripts/landmarks/${id}-spec.json`; return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as { zeroAt?: V }).zeroAt : undefined; };
/** Left where they are, though the numbers ask for a move: looked at beside the street photo (2026-12-22). */
const KEEP: Record<string, string> = {
  'hotel-de-l-europe': 'a blind reviewer preferred it unmoved: 1.3 m up, its glass verandas over the Amstel stand on a blank white base',
  'modern-wibautstraat-31': 'built to the street photo: 1.1 m down, half of its shop windows was in the pavement (2026-12-25)',
  'bolstraat-1986-hoek': 'its sills stand right as built; 0.5 m down, the glass started in the pavement (2026-12-25)',
  'bolstraat-1986-oost': 'as its corner house, bolstraat-1986-hoek (2026-12-25)',
  'modern-hobbemakade-122': 'a boat club low on the water; 0.8 m up, it stood on a blank grey base over the street (2026-12-25)',
  'singel-381-385': 'beside the street photo its red door and arches stand right; 0.9 m down, the door was half in the pavement (2026-12-23)',
};
const NAMED = [
  { id: 'vdmey-hoofdweg-noord', note: 'e383d4e5 Hoofdweg 449-493: doors and windows half under the pavement' },
  { id: 'roodenburgh-surinamestraat', note: 'anchor 58 m from centroid; 100 % of walls under ground without wall-rise check' },
  { id: 'nieuwe-herengracht-181-235', note: 'east-west 7-pand row (45 m wide); 79 % under ground when lengthMetres alone gated slope' },
  { id: 'epen-hobbemakade', note: 'anchor 65 m from centroid; 70 % of walls under ground before lift' },
  { id: 'lammers-amsteldijk-noord', note: 'anchor 54 m from centroid; 60 % of walls under ground before sloped lift' },
  { id: 'wilhelmina-ruiterstandbeeld', note: 'on the Rokin, beside the steps to the water: 0.6 m of its pedestal in the pavement (2026-12-22)' },
  { id: 'de-duif', note: '65 % of walls under ground; discrete quantile search missed the 0.18 m lift' },
];

const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const ring = a10Ring(), specs = (JSON.parse(readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as Spec[]).filter(s => !s.chunkPands);
/** Bridges stand on their banks over the water, not on the ground beside them. */
const NOT_GROUNDED = new Set(['blauwbrug', 'magere-brug', 'dorus-theus-brug']);
const TILES = 'public/data/extracts/amsterdam/building-tiles/14', N = 2 ** 14, tiles = new Map<string, Map<string, V[][]>>();
/** One building tile's outlines by id. */
function tileOf(x: number, y: number): Map<string, V[][]> {
  const key = `${x}/${y}`;
  if (!tiles.has(key)) {
    const file = `${TILES}/${key}.geojson.gz`, by = new Map<string, V[][]>();
    if (existsSync(file)) for (const f of JSON.parse(gunzipSync(readFileSync(file)).toString()).features) by.set(String(f.properties.id ?? f.id), (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).map((p: V[][]) => p[0]));
    tiles.set(key, by);
  }
  return tiles.get(key)!;
}
/** Whether a building stands here: the outlines of the building tiles in 20 m squares, a tile read when first asked for. */
const built = new Map<string, V[][]>(), read14 = new Set<string>();
function builtAt(px: number, py: number): boolean {
  const [lng, lat] = fromLocal(px, py), x = Math.floor((lng + 180) / 360 * N), y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N);
  if (!read14.has(`${x}/${y}`)) {
    read14.add(`${x}/${y}`);
    for (const rs of tileOf(x, y).values()) for (const r of rs) {
      const l = r.map(q => toLocal(q[0], q[1]) as V), xs = l.map(q => q[0]), ys = l.map(q => q[1]);
      for (let i = Math.floor(Math.min(...xs) / 20); i <= Math.max(...xs) / 20; i++) for (let j = Math.floor(Math.min(...ys) / 20); j <= Math.max(...ys) / 20; j++) { const k = `${i},${j}`; built.set(k, [...built.get(k) ?? [], l]); }
    }
  }
  return (built.get(`${Math.floor(px / 20)},${Math.floor(py / 20)}`) ?? []).some(r => inRing(px, py, r));
}
/** The street's own surfaces (roads-v1: 500 m cells, 5 cm steps, each point from the last). A paved strip along a front is often not in it (6 m of the
 *  Oudezijds Achterburgwal at the Moulin Rouge), hence the reach; it ends at the next building, and beyond
 *  4 m the street must lie level with the wall's foot: a yard or a landing stage with a street beyond stays one. */
const STREET_REACH_M = [0, 2, 4, 6, 8, 10], roadCells = new Map<string, V[][]>();
function roadRings(key: string): V[][] {
  let got = roadCells.get(key);
  if (!got) {
    const file = `public/data/extracts/amsterdam/roads-v1/cells/${key}.json.gz`;
    got = existsSync(file) ? (JSON.parse(gunzipSync(readFileSync(file)).toString()).surfaces as { r: number[][] }[]).map(q => { const o: V[] = [], r = q.r[0]; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([x / 20, y / 20]); } return o; }) : [];
    roadCells.set(key, got);
  }
  return got;
}
const inRing = (px: number, py: number, r: V[]): boolean => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > py) !== (r[j][1] > py) && px < (r[j][0] - r[i][0]) * (py - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) o = !o; return o; };
const onStreet = (px: number, py: number): boolean => roadRings(`${Math.floor(px / 500)}_${Math.floor(py / 500)}`).some(r => inRing(px, py, r));
interface Group { anchor: V; pands: number; len: number; b0: number; pts: [number, number, number][]; /** By sample: the public road or pavement lies within STREET_REACH_M (roads-v1), not a yard. */ street: boolean[]; stated?: number }
/** Whether the street lies before a wall: `at` is just outside it, `n` points straight away from it. */
const facesStreet = (at: V, n: V): boolean => STREET_REACH_M.some((m, k) => {
  const x = at[0] + n[0] * m, y = at[1] + n[1] * m;
  return onStreet(x, y) && (m <= 4 || Math.abs(store.surface.ground(x, y) - store.surface.ground(...at)) < DEEP_M) && STREET_REACH_M.slice(0, k).every(d => !builtAt(at[0] + n[0] * d, at[1] + n[1] * d));
});
const groups = new Map<string, Group>(); let bare = 0, traced = 0;
/** Statues and other small monuments: a model without a building outline, at most this long, has a foot instead of walls. */
const MONUMENT_MAX_M = 6, monuments = new Map<string, number>();
/**
 * A wide monument stands on the ground round its edge, not on the ground under its middle: the height survey holds the round steps of
 * the National Monument on the Dam as a mound, and it stood on top of that, 0.94 m over the square (David, 2026-12-25: "floating").
 */
const wide = new Map<string, number>();
async function wideMonument(s: Spec, anchor: V): Promise<void> {
  const soup = await loadMaterialSoup(`public/canal-drive/${s.modelUrl.replace('./', '')}`), edge = modelEdge(soup.positions, soup.indices, s.surveyed);
  const [x, y] = toLocal(...anchor), east = edge.points.map(p => x + p[0]), north = edge.points.map(p => y + p[1]);
  await store.ensureRelief([Math.min(x, ...east) - 20, Math.min(y, ...north) - 20, Math.max(x, ...east) + 20, Math.max(y, ...north) + 20]);
  let b0 = Infinity; for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) b0 = Math.min(b0, store.surface.ground(x + dx, y + dy));
  wide.set(s.id, monumentLift(edge.points.map(([e, n, low]) => b0 + low - store.surface.ground(x + e, y + n)), ownFoot(edge.lowest), SIDEWALK_TOP));
}
for (const s of specs) {
  const anchor = s.surveyed?.anchor ?? s.footprint.centre, g = s.buildingFootprint;
  if (!inRingLL(anchor, ring)) continue;
  const polys: V[][] = g?.type === 'MultiPolygon' ? (g.coordinates as V[][][]).map(p => p[0]) : g?.type === 'Polygon' ? [(g.coordinates as V[][])[0]] : [];
  if (NOT_GROUNDED.has(s.id)) { bare++; continue; }
  if (!polys.length && s.assetKind === 'memorial') {
    const half = Math.max(s.footprint.lengthMetres, s.footprint.widthMetres ?? 0) / 2;
    if (half * 2 > MONUMENT_MAX_M) { await wideMonument(s, anchor); continue; }
    // The lowest ground within 3 m can be the water steps beside it: it stands on the lowest ground under its own foot.
    const [x, y] = toLocal(...anchor), r = Math.min(half / 2, 1); await store.ensureRelief([x - 20, y - 20, x + 20, y + 20]);
    const low = (h: number) => { let z = Infinity; for (const dx of [-h, 0, h]) for (const dy of [-h, 0, h]) z = Math.min(z, store.surface.ground(x + dx, y + dy)); return z; };
    monuments.set(s.id, low(r) - low(3));
    continue;
  }
  // No footprint in the catalogue: the outline comes off the model itself.
  const fp = polys.length ? null : await modelFootprint(`public/canal-drive/${s.modelUrl.replace('./', '')}`, { ...s.surveyed, anchor });
  if (!polys.length && !fp) { bare++; continue; }
  const [x, y] = toLocal(...anchor), rings = polys.map(r => r.map(q => toLocal(q[0], q[1]) as V)), outside = fp ? outsidePoints(fp, toLocal, STEP_M) : [];
  const all = [[x, y] as V, ...rings.flat(), ...outside];
  await store.ensureRelief([Math.min(...all.map(p => p[0])) - 20, Math.min(...all.map(p => p[1])) - 20, Math.max(...all.map(p => p[0])) + 20, Math.max(...all.map(p => p[1])) + 20]);
  let b0 = Infinity; for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) b0 = Math.min(b0, store.surface.ground(x + dx, y + dy));
  const inside = (px: number, py: number) => rings.some(r => { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) o = !o; } return o; });
  const pts = outside.map(([px, py]) => [px - x, py - y, store.surface.ground(px, py)] as [number, number, number]);
  const street = outside.map(([px, py, nx, ny]) => facesStreet([px, py], [nx, ny]));
  for (const r of rings) {
    const side = r.reduce((a, p, i) => a + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) > 0 ? 1 : -1;
    for (let i = 0; i < r.length; i++) {
      const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 0.01) continue;
      for (let k = 0, n = Math.max(1, Math.round(l / STEP_M)); k < n; k++) {
        const t = (k + 0.5) / n, px = p[0] + (q[0] - p[0]) * t + (q[1] - p[1]) / l * side * OUT_M, py = p[1] + (q[1] - p[1]) * t - (q[0] - p[0]) / l * side * OUT_M;
        if (inside(px, py)) continue;
        pts.push([px - x, py - y, store.surface.ground(px, py)]);
        street.push(facesStreet([px, py], [(q[1] - p[1]) / l * side, -(q[0] - p[0]) / l * side]));
      }
    }
  }
  if (pts.length < 8) { bare++; continue; }
  if (fp) traced++;
  // By id: the two halves of the Hoofdweg block share one anchor. Use the longer footprint axis so east-west rows qualify.
  // One traced on its own outline is a landmark, not a row: it is lifted level, its cornice never follows the street.
  const zero = zeroAt(s.id), stated = zero && +(store.surface.ground(...toLocal(...zero)) - b0).toFixed(2);
  groups.set(s.id, { stated, anchor, pands: fp ? 1 : s.suppressOsmIds?.length ?? 1, len: Math.max(s.footprint.lengthMetres, s.footprint.widthMetres ?? 0), b0, pts, street });
}
/** Share of the walls the ground stands over DEEP_M above the floor (buried), and as far under it (hanging). */
const shares = (over: number[]): [number, number] => [over.filter(v => v > DEEP_M).length / over.length, over.filter(v => v < -DEEP_M).length / over.length];
interface Fit { lift: number; gx: number; gy: number; after: [number, number]; minRise: number; maxRise: number }
/** Exact lowest 0.01 m lift that minimizes buried walls for a given slope without exceeding `hang`. */
function fitSlope(g: Group, hang: number, gx: number, gy: number): Fit {
  const n = g.pts.length, gxR = +gx.toFixed(4), gyR = +gy.toFixed(4);
  const r = g.pts.map(p => p[2] - gxR * p[0] - gyR * p[1]).sort((a, b) => a - b);
  const maxH = Math.floor(hang * n), zMax = maxH >= n ? r[n - 1] : r[maxH] + DEEP_M - 1e-4;
  const liftMax = Math.floor((zMax - g.b0) * 100) / 100;
  const minB = shares(r.map(v => v - (g.b0 + liftMax)))[0];
  const tol = minB <= BURIED_SHARE ? Math.min(BURIED_SHARE, minB + 0.01) : minB + 0.01;
  const maxB = Math.floor(tol * n), zMin = maxB >= n ? r[0] : r[n - 1 - maxB] - DEEP_M + 1e-4;
  const liftMin = Math.ceil((Math.max(r[0], zMin) - g.b0) * 100) / 100;
  const lift = +Math.min(liftMax, liftMin).toFixed(2);
  const rises = g.pts.map(p => lift + gxR * p[0] + gyR * p[1]);
  return { lift, gx: gxR, gy: gyR, after: shares(r.map(v => v - (g.b0 + lift))), minRise: Math.min(...rises), maxRise: Math.max(...rises) };
}
/** The lift that clears the most walls without leaving more than `hang` of them hanging; rows also try a street slope. */
function fit(g: Group, hang: number): Fit {
  let best = fitSlope(g, hang, 0, 0);
  if (g.pands >= ROW_PANDS && g.len >= ROW_M) {
    const n = g.pts.length, c = [0, 1, 2].map(k => g.pts.reduce((a, p) => a + p[k], 0) / n);
    let xx = 20 * n, yy = 20 * n, xy = 0, xz = 0, yz = 0;
    for (const p of g.pts) { const dx = p[0] - c[0], dy = p[1] - c[1], dz = p[2] - c[2]; xx += dx * dx; yy += dy * dy; xy += dx * dy; xz += dx * dz; yz += dy * dz; }
    const det = xx * yy - xy * xy; let gx = (xz * yy - yz * xy) / det, gy = (yz * xx - xz * xy) / det;
    const s = Math.hypot(gx, gy); if (s > SLOPE_MAX) { gx *= SLOPE_MAX / s; gy *= SLOPE_MAX / s; }
    const sloped = fitSlope(g, hang, gx, gy);
    if (sloped.after[0] < best.after[0] - 0.02) best = sloped;
  }
  return best;
}
const out: Record<string, { lift: number; gx: number; gy: number; foot?: number }> = {}, before: number[] = [], after: number[] = [], sunk: Record<string, number> = {}; let moved = 0, toStreet = 0;
for (const [key, g] of [...groups].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
  const now = g.pts.map(p => p[2] - g.b0), [b, h] = shares(now); before.push(...now);
  const over = (): number[] => { const e = out[key]; return e ? g.pts.map((p, i) => now[i] - e.lift - e.gx * p[0] - e.gy * p[1]) : now; };
  const front = (): number => streetCost(over().filter((_, i) => g.street[i]));
  if (g.stated !== undefined) out[key] = { lift: g.stated, gx: 0, gy: 0 };
  else if (SET[key]) out[key] = SET[key];
  else if (!KEEP[key] && b > BURIED_SHARE) {
    const hang = Math.max(HANG_SHARE, h), f = fit(g, hang);
    // Check rise across the walls, not only at the anchor: a multi-pand row's anchor can sit 50+ m from its centroid.
    if (f.maxRise > 0 && f.maxRise <= LIFT_MAX_M && f.minRise >= -LIFT_MAX_M && f.after[0] <= BURIED_SHARE && f.after[0] <= b - GAIN && f.after[1] <= hang) { moved++; out[key] = { lift: f.lift, gx: f.gx, gy: f.gy }; }
  }
  // The ground all round gave no floor, or one that leaves the front wrong: the street's own height.
  if (g.stated === undefined && !SET[key] && !KEEP[key] && front() > STREET.faultCost) {
    const all = g.pts.map((p, i): WallSample => [p[0], p[1], now[i]]), f = fitToStreet(all.filter((_, i) => g.street[i]), all, g.pands >= ROW_PANDS && g.len >= ROW_M);
    if (f && f.cost < front() - STREET.gain) { toStreet++; out[key] = { lift: f.lift, gx: f.gx, gy: f.gy, ...(f.foot > FOOT.deepM - 0.1 ? { foot: +(f.foot + 0.15).toFixed(1) } : {}) }; }
  }
  if (front() > STREET.faultCost) sunk[key] = +front().toFixed(2);
  after.push(...over());
}
let raised = 0;
for (const [id, lift] of monuments) if (lift > DEEP_M && lift <= LIFT_MAX_M) { raised++; out[id] = { lift: +lift.toFixed(2), gx: 0, gy: 0 }; console.log(`monument ${id}: raised ${lift.toFixed(2)} m`); }
for (const [id, lift] of wide) if (lift) { out[id] = { lift, gx: 0, gy: 0 }; console.log(`wide monument ${id}: set down ${(-lift).toFixed(2)} m`); }
const dist = (v: number[]) => [2, 1, 0.5, 0.3, 0.1, -0.1, -0.3, -0.5, -1].map(t => `${t > 0 ? '>' : '<'}${t} m ${(100 * v.filter(w => t > 0 ? w > t : w < t).length / v.length).toFixed(1)} %`).join(', ');
console.log(`${groups.size} models in the ring measured, ${traced} of them on their own outline (${bare} left out: bridges, and monuments under 2.5 m), ${before.length} wall samples`);
console.log(`ground over the floor, before: ${dist(before)}\n                        after: ${dist(after)}`);
console.log(`${moved} models set by the ground all round, ${toStreet} by their street; ${Object.keys(sunk).length} still stand wrong at their street (0 right, 1 every wall over ${DEEP_M} m under it)`);
for (const [id, c] of Object.entries(sunk).sort((a, b) => b[1] - a[1])) console.log(`  ${id}: ${c}`);
console.log(`${wide.size} wide monuments measured along their edge; ${monuments.size} small monuments: ${raised} stood over ${DEEP_M} m in the ground under their own foot`);
Object.assign(out, SET); // the monuments in it have no walls and were never measured above
/** The models that still stand wrong at their street: the list may only get shorter (`--update` after a gain). */
const KNOWN = 'scripts/own-ground/stage-model-bases.known.json', known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as { why: string; models: Record<string, number> } : null;
const sorted = Object.fromEntries(Object.entries(out).sort((a, b) => a[0] < b[0] ? -1 : 1));
const text = `${JSON.stringify(sorted, null, 0).replace(/\},/g, '},\n')}\n`;
if (process.argv.includes('--check')) {
  if (readFileSync(FILE, 'utf8') !== text) { console.log(`${FILE} is stale: npm run stage:model-bases`); process.exitCode = 1; }
  for (const n of NAMED) if (!out[n.id]) { console.log(`NAMED model stands in the ground: ${n.id} ${n.note}`); process.exitCode = 1; }
  for (const f of ratchet(known?.models ?? null, sunk, 0.05).fails) { console.log(`${f.key}: ${f.kind}, ${f.why}`); process.exitCode = 1; }
} else writeFileSync(FILE, text);
if (process.argv.includes('--update')) writeFileSync(KNOWN, `${JSON.stringify({ why: 'Hand-built models whose street front stands over or under the pavement, with their cost (streetBase.ts streetCost). May only shrink.', models: ratchet(known?.models ?? null, sunk, 0.05).next }, null, 1)}\n`);
