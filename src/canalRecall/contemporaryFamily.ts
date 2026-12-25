/**
 * The contemporary family (lane newbuild-kit-20261110; user feedback 1c694c0d "houthavens houses look AWFUL").
 *
 * Every dated post-1945 generic pand in the illustrated looks (storybook) drew a hash pick of the modern
 * archetype palette: white, pale grey, cream, blue-grey or peach render under a balanced or wide grid of windows
 * (census: 80 % of the 2000+ generic pands at L* >= 80 in storybook, 0.2 % dark). The photo look had the #117
 * vocabulary, but it never measured the new-build districts. The panoramas of 94 pands built 2005 on in Houthaven,
 * IJburg, Zeeburgereiland, Overhoeks and the Sluisbuurt (scripts/newbuild/sample-panos.ts, contact sheet in the lane
 * report) show:
 *   - brick nearly everywhere: orange-red and dark purple-brown in the Houthavens, grey, anthracite and brown in
 *     IJburg and on Zeeburgereiland, a fifth white or pale render;
 *   - window shape by area, counted on the sheet: wide windows in pale frames in the Houthavens (33 of 37 fronts,
 *     2 tall), tall windows to the floor in dark frames in IJburg (18 of 28), a mix on Zeeburgereiland (8 tall of 26);
 *   - set-back top storeys on 2 of the 16 described 2005+ models in the explorer index, more on taller blocks.
 *
 * On by default since 2026-11-10 (round-2 strips 8 PASS / 1 WARN; restrained shop kinds share cells so the bay
 * cells stay at 181 of the 191 a byte allows); `?newbuildFamily=0` (or `globalThis.__canalRecallNewbuildFamily = false`)
 * turns it off. On, it applies to housing built from
 * CONTEMPORARY_FROM_YEAR, in every textured look: the nearest area's measured walls, the area's window shape (the
 * existing wide brick presets or the new tall French-balcony preset, `BAY_STYLES.modern[9]`), and a set-back top
 * storey on a block of five storeys and more that its evidence tags (`setback`). Off, nothing changes: the tall preset is not even
 * in the texture array (bayLook.ts), so the layer table and the baked shells stay byte-identical.
 */
import WALLS from './contemporary-walls.json' with { type: 'json' };
import { unitDraw } from './buurtProfiles/profiles.js';
import { rgbToLab } from './look/brickTone.js';
import { modernPandWall } from './buurtProfiles/modernPandWalls.js';
import { postwarFinishOn, postwarRunBrick } from './look/postwarFinish.js';
import { BRICK_MIN_CHROMA, chromaOf, postwarBrickSwatch } from './modernFacades.js';

export function newbuildFamilyEnabled(): boolean {
  const g = globalThis as { __canalRecallNewbuildFamily?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallNewbuildFamily === 'boolean') return g.__canalRecallNewbuildFamily;
  try { return new URLSearchParams(g.location?.search ?? '').get('newbuildFamily') !== '0'; } catch { return true; }
}

export const CONTEMPORARY_FROM_YEAR = 2005;
/** Index of the tall French-balcony preset in BAY_STYLES.modern, present only with the flag on. */
export const TALL_PRESET_INDEX = 9;
/** Index of the balcony-band preset in BAY_STYLES.modern, present only with the flag on. */
export const BAND_PRESET_INDEX = 10;
/** Areas with fewer measured fronts than this borrow the pooled walls of all areas. */
const MIN_AREA_SAMPLES = 8;
/** Beyond this distance (km) from every area centre the pooled walls stand. */
const AREA_REACH_KM = 2.5;

/** Window shape per area, counted on the contact sheet: tall share, and the pale-frame share of the wide fronts. */
export const AREA_WINDOWS: Readonly<Record<string, { tall: number; paleFrames: number }>> = {
  Houthaven: { tall: 0.06, paleFrames: 0.9 },
  IJburg: { tall: 0.64, paleFrames: 0.45 },
  Zeeburgereiland: { tall: 0.31, paleFrames: 0.3 },
};
const POOLED_WINDOWS = { tall: 0.4, paleFrames: 0.5 };

type AreaWalls = { centre: [number, number]; walls: string[] };
const SET = WALLS as unknown as { areas: Record<string, AreaWalls>; pands?: Record<string, string>; bands?: string[]; tall?: string[]; setback?: string[] };
const AREAS = SET.areas;
/** This lane's own panorama samples per pand (`pands`), and the pands whose fronts show balcony bands (`bands`, scripts/newbuild/front-tags.json). */
const SAMPLED: Readonly<Record<string, string>> = SET.pands ?? {};
const BANDS: ReadonlySet<string> = new Set(SET.bands ?? []);
/** Pands the panorama shows with tall French windows (`tall`, scripts/newbuild/front-tags.json). */
const TALL: ReadonlySet<string> = new Set(SET.tall ?? []);
/** Pands a photo or a modeller's description shows with a set-back top storey (`setback`, scripts/newbuild/front-tags.json). */
const SETBACK: ReadonlySet<string> = new Set(SET.setback ?? []);
const shortId = (id: string) => id.startsWith('NL.IMBAG.Pand.') ? id.slice(14) : id;

/**
 * A pand's own measured wall, `b|p` + hex, or null: the T0 per-pand modern walls (buurtProfiles/modern-pand-walls.json,
 * calibrated by derive.ts) first, then this lane's own 2005+ panorama samples.
 */
export function ownContemporaryWall(id: string): string | null {
  const t0 = modernPandWall(id);
  if (t0) return `${t0.painted ? 'p' : 'b'}${t0.hex.slice(1)}`;
  return SAMPLED[shortId(id)] ?? null;
}
/**
 * A brick read as green or blue-green (Lab a* under -0.5) is brown brick in open shade, or glass: of 48 fronts that drew
 * such a wall by lot, none is green on its street photo (2026-12-22, Meer en Vaart). It may stand on the building it was
 * read from, never on another.
 */
export const greenBrick = (code: string): boolean => code[0] === 'b' && rgbToLab([1, 3, 5].map(i => parseInt(code.slice(i, i + 2), 16)))[1] < -0.5;
/** The walls an unmeasured building of an area may draw. */
const LOTS: Readonly<Record<string, string[]>> = Object.fromEntries(Object.entries(AREAS).map(([name, a]) => [name, a.walls.filter(w => !greenBrick(w))]));
const POOLED = Object.values(LOTS).flat();

/** The nearest measured area of a point, or null beyond AREA_REACH_KM. */
export function contemporaryAreaAt(lng: number, lat: number): string | null {
  let best: string | null = null, bestKm = AREA_REACH_KM;
  for (const [name, a] of Object.entries(AREAS)) {
    const km = Math.hypot((lng - a.centre[0]) * 67.9, (lat - a.centre[1]) * 111.2);
    if (km < bestKm) { bestKm = km; best = name; }
  }
  return best;
}

export type ContemporaryStyle = 'brick' | 'brickDark' | 'smooth' | 'smoothDark' | 'tall' | 'band';
/** `wallSource`: 'own' (the pand's own measured front), 'area' (a draw from its area's fronts) or 'pooled'. */
export type ContemporaryLook = { area: string | null; style: ContemporaryStyle; styleIndex: number; wall: string; painted: boolean; setback: boolean; wallSource: 'own' | 'area' | 'pooled';
  /** Lane E (`?wallSurface=1`): today's preset index when the finish rule moved the style to its twin; absent otherwise. */
  finishFrom?: number };

/** Bay style index per contemporary style (BAY_STYLES.modern: 0 brick pale frames, 1 brick dark frames, 3 smooth dark). */
const STYLE_INDEX: Record<ContemporaryStyle, number> = { brick: 0, brickDark: 1, smooth: 2, smoothDark: 3, tall: TALL_PRESET_INDEX, band: BAND_PRESET_INDEX };
/**
 * Height from which a block may step its top storey back. Only a pand tagged `setback` does (feedback 09e7bce0,
 * 2026-11-14, "this generic roof window style is weird"): until then a 35 % hash draw of every 2005+ housing block of
 * 14 m and more drew a glazed crown on a hash draw, 852 pands city-wide. A PDOK orthophoto sample of them (lane
 * roof-glazing-20261114, 12 roofs across the 3DBAG roof-spread bins) showed solar fields and plant run to the
 * parapet, no inset storey; set-back storeys are a per-building fact, not an area share.
 */
export const SETBACK_MIN_HEIGHT_M = 14;
/** Whether a pand carries the evidence tag for a set-back top storey. */
export const setbackTagged = (id: string): boolean => SETBACK.has(shortId(id));

/**
 * The contemporary look of a dated housing pand, or null (flag off, before CONTEMPORARY_FROM_YEAR, not housing).
 * Deterministic per id.
 */
export function contemporaryLookFor(f: { id: string; year: number | null; heightM: number; use: string; at?: readonly [number, number]; run?: string | null }, finishRule = postwarFinishOn()): ContemporaryLook | null {
  if (!newbuildFamilyEnabled() || f.year === null || f.year < CONTEMPORARY_FROM_YEAR || f.use !== 'housing') return null;
  const area = f.at ? contemporaryAreaAt(f.at[0], f.at[1]) : null;
  const areaWalls = area && LOTS[area].length >= MIN_AREA_SAMPLES ? LOTS[area] : null;
  const pool = areaWalls ?? POOLED;
  // The pand's own measured front outranks every area draw (round 2: the draw put orange brick on a dark front).
  const own = ownContemporaryWall(f.id);
  const drawn = own ?? pool[Math.floor(unitDraw(f.id, 'contemporary-wall') * pool.length)];
  const windows = (area && AREA_WINDOWS[area]) || POOLED_WINDOWS;
  const drawnStyle: ContemporaryStyle = BANDS.has(shortId(f.id)) ? 'band' : TALL.has(shortId(f.id)) ? 'tall' : drawn[0] === 'p' ? 'smoothDark'
    : unitDraw(f.id, 'contemporary-tall') < windows.tall ? 'tall'
      : unitDraw(f.id, 'contemporary-frames') < windows.paleFrames ? 'brick' : 'brickDark';
  let code = drawn, style: ContemporaryStyle = drawnStyle;
  // Lane E (`?wallSurface=1`, modernFacades.ts postwarFinish): never a dice roll between finishes. Unmeasured: the run's
  // measured wall when brick, else the pool's majority finish (every area's measured fronts are mostly brick: Kwakersstraat
  // w449011930, note 2a163e97, drew pale render from the pooled walls), the wall redrawn among the pool's fronts of it.
  // A front that changes finish keeps its openings: its preset's twin (brick 0 <-> smooth 2, brickDark 1 <-> smoothDark
  // 3); tall and band fronts keep today's draw.
  if (finishRule && !own && drawnStyle !== 'tall' && drawnStyle !== 'band') {
    // A run measured painted counts as none (postwarFinish.ts postwarRunBrick): a run moves a front toward brick only.
    const runWall = postwarRunBrick(f.run);
    if (runWall) { if (code[0] === 'p') code = `b${runWall.hex.slice(1)}`; }
    else {
      const painted = pool.filter(c => c[0] === 'p').length / pool.length > 0.5, same = pool.filter(c => (c[0] === 'p') === painted);
      if ((code[0] === 'p') !== painted && same.length) {
        code = same[Math.floor(unitDraw(f.id, 'contemporary-wall') * same.length)];
      }
    }
    if ((code[0] === 'p') !== (drawn[0] === 'p')) style = ({ brick: 'smooth', brickDark: 'smoothDark', smooth: 'brick', smoothDark: 'brickDark' } as const)[drawnStyle];
  }
  // Away from the measured new districts their bricks say little: a third are IJburg's greys, and the photographed fronts
  // are red-brown, dark brown or buff. The run's own measured brick, else a brick of the period.
  // The run speaks only under the finish rule (`?wallSurface=1`), as above: without it no post-1945 pand reads its run.
  if (!own && !areaWalls && code[0] === 'b') {
    const run = finishRule ? f.run : null, runWall = postwarRunBrick(run), runCode = runWall ? `b${runWall.hex.slice(1)}` : null;
    code = runCode && !greenBrick(runCode) ? runCode : `b${postwarBrickSwatch(run ?? f.id, 'contemporary').wall.slice(1)}`;
  }
  // Nor when the draw itself was brick, whatever the windows (2026-12-23, Saltetstraat): the pools' neutral greys are
  // mostly brown brick in open shade, and 13,579 homes drew one. Homes that are grey have a reading (look/postwarWalls.ts).
  if (finishRule && !own && code[0] === 'b' && chromaOf(`#${code.slice(1)}`) < BRICK_MIN_CHROMA) code = `b${postwarBrickSwatch(f.run ?? f.id, 'contemporary').wall.slice(1)}`;
  const painted = code[0] === 'p', wall = `#${code.slice(1)}`;
  const setback = f.heightM >= SETBACK_MIN_HEIGHT_M && SETBACK.has(shortId(f.id));
  return { area, style, styleIndex: STYLE_INDEX[style], wall, painted, setback, wallSource: own ? 'own' : areaWalls ? 'area' : 'pooled', ...(style !== drawnStyle ? { finishFrom: STYLE_INDEX[drawnStyle] } : {}) };
}

/** Set-back top storey: how far the top storey stands in from the walls, its height and its cladding. */
export const SETBACK_INSET_M = 1.8;
export const SETBACK_STOREY_M = 3.1;
/** Dark anthracite panel cladding of the set-back storeys on the sheet (Houthavenkade 26, Revaleiland 437). */
export const SETBACK_CLADDING_HEX = '#4b4d50';

type Pt = [number, number];
const KX = 111_320 * Math.cos(52.37 * Math.PI / 180), KY = 110_540;
const ringArea = (r: readonly Pt[]) => r.reduce((s, a, i) => { const b = r[(i + 1) % r.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const inside = (x: number, y: number, r: readonly Pt[]) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

/**
 * A lng/lat outer ring moved `insetM` inwards (mitred edge offsets), or null when the inset would not be a clean
 * smaller copy: a vertex outside the original, a flipped winding, an area under a third of the original, or a mitre
 * longer than three insets (a sharp corner). Holes are not inset; a courtyard block keeps its outer ring only.
 */
export function insetRing(ring: readonly number[][], insetM: number): number[][] | null {
  const lng0 = ring[0][0], lat0 = ring[0][1];
  let pts: Pt[] = ring.map(([lng, lat]) => [(lng - lng0) * KX, (lat - lat0) * KY]);
  if (pts.length > 1 && pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1]) pts = pts.slice(0, -1);
  // Drop near-duplicate vertices and straight-through ones.
  pts = pts.filter((p, i) => { const q = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05; });
  if (pts.length < 3) return null;
  const area = ringArea(pts), sign = area > 0 ? 1 : -1, n = pts.length;
  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n];
    const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]];
    const l1 = Math.hypot(e1[0], e1[1]), l2 = Math.hypot(e2[0], e2[1]);
    // Inward normals (left of the edge for a counter-clockwise ring).
    const n1 = [-e1[1] / l1 * sign, e1[0] / l1 * sign], n2 = [-e2[1] / l2 * sign, e2[0] / l2 * sign];
    const bis = [n1[0] + n2[0], n1[1] + n2[1]], bl = Math.hypot(bis[0], bis[1]);
    if (bl < 1e-6) return null;
    const cos = (bis[0] * n1[0] + bis[1] * n1[1]) / bl;
    const len = insetM / Math.max(cos, 1e-6);
    if (len > insetM * 3) return null;
    out.push([b[0] + bis[0] / bl * len, b[1] + bis[1] / bl * len]);
  }
  const insetArea = ringArea(out);
  if (Math.sign(insetArea) !== sign || Math.abs(insetArea) < Math.abs(area) / 3) return null;
  if (!out.every(p => inside(p[0], p[1], pts))) return null;
  const back = out.map(([x, y]) => [lng0 + x / KX, lat0 + y / KY]);
  back.push([...back[0]]);
  return back;
}
