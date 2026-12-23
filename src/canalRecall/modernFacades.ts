/**
 * The modern side of the generic generator (GitHub #117).
 *
 * Before this module every pand built from 1945 on drew the same two presets (`BAY_STYLES.modern` 4 and 5:
 * smooth beige render with balanced or wide punched holes), whatever its era or use. The 12-spot sheet
 * (`docs/images/look/modern-generic-12spot-20261029.jpg`) shows what the city actually built:
 *   - 1945-64 reconstruction housing: brown, buff and red brick with larger windows; offices in pale concrete
 *     with ribbon windows;
 *   - 1965-79: pale concrete or render offices with continuous window bands and spandrels; housing slabs with
 *     open galleries and balcony stacks;
 *   - 1980-99 urban-renewal infill: brick, overwhelmingly (red-brown, purple-brown, yellow), large square windows
 *     with dark frames;
 *   - 2000 on: dark brown, anthracite and red brick, white or grey render with balconies, glass bands and curtain
 *     fronts on offices.
 *
 * The rule picks one of the presets that already sit in the texture array (no new layers, no new triangles), and a
 * wall colour family, by era x use x size. Deterministic per id. Pre-1945 buildings never reach it (`null`), so they
 * stay byte-identical; `check-modern-facades` / `modernFacades.test.ts` pin both.
 */
import { isPaintedHex, pickWeighted, unitDraw, type EraProfile } from './buurtProfiles/profiles.js';
import { rgbToLab } from './look/brickTone.js';
import type { OwnWall } from './buurtProfiles/modernPandWalls.js';
import type { OfficeFront } from './industrial/officeFronts.js';
import { postwarFinishOn, postwarRunBrick, smoothPool } from './look/postwarFinish.js';

/** CIE L* of a hex: a very light measured swatch (cream render, white panels) is paint whatever its tint. */
const labOf = (hex: string) => rgbToLab([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
const lightnessOf = (hex: string) => labOf(hex)[0];

/** Indices into `BAY_STYLES.modern` (bayLook.ts). Pinned by modernFacades.test.ts. */
export const MODERN_STYLE = {
  brick: 0, brickDark: 1, smooth: 2, smoothDark: 3, balanced: 4, wideDark: 5, ribbon: 6, curtain: 7, gallery: 8,
} as const;
export type ModernStyle = keyof typeof MODERN_STYLE;

export type ModernEra = 'reconstruction' | 'late-modern' | 'renewal' | 'contemporary';
export type ModernUse = 'housing' | 'office' | 'shop' | 'industrial';
export type WallFamily = 'brick-buff' | 'brick-red' | 'brick-dark' | 'concrete' | 'render' | 'measured-brick' | 'measured-paint' | 'own-brick' | 'own-paint';

export const modernEraFor = (year: number): ModernEra | null =>
  year < 1945 ? null : year < 1965 ? 'reconstruction' : year < 1980 ? 'late-modern' : year < 2000 ? 'renewal' : 'contemporary';

/** OSM building types (building-facts tiles) that say the pand is not housing. */
const OFFICE_TYPES = new Set(['office', 'commercial', 'government', 'civic', 'public', 'hotel', 'university', 'college', 'hospital', 'school']);
const SHOP_TYPES = new Set(['retail']);
const INDUSTRIAL_TYPES = new Set(['industrial', 'warehouse']);

export type ModernFacts = { id: string; year: number | null; heightM: number; footprintM2?: number; buildingType?: string | null };

/**
 * Use from the OSM type when tagged; otherwise a size proxy: a deep, tall post-war footprint (>= 1,500 m2 and
 * >= 15 m, built before 1980) is an office block far more often than housing on the sheet's streets.
 */
export function modernUseFor(f: ModernFacts): ModernUse {
  const t = f.buildingType ?? '';
  if (OFFICE_TYPES.has(t)) return 'office';
  if (SHOP_TYPES.has(t)) return 'shop';
  if (INDUSTRIAL_TYPES.has(t)) return 'industrial';
  if ((f.footprintM2 ?? 0) >= 1500 && f.heightM >= 15 && (f.year ?? 0) < 1980) return 'office';
  return 'housing';
}

/**
 * Wall colours per family, photo look. Brick is kept to the city palette's brightness band (L* <= 72, as the
 * buurt profiles calibrate), concrete and render to the existing modern swatches.
 */
export const MODERN_WALLS: Record<Exclude<WallFamily, 'measured-brick' | 'measured-paint' | 'own-brick' | 'own-paint'>, readonly string[]> = {
  // Buff and yellow brick, desaturated: the first pass (#b08a62, #c09a6c) read ochre-yellow beside the photos' brown.
  'brick-buff': ['#a08a70', '#968068', '#ab9478', '#8e7a66'],
  'brick-red': ['#9a5240', '#8c4a38', '#a85a44', '#7e4636'],
  'brick-dark': ['#6e4a3c', '#5e4a42', '#4e4642', '#7a5646'],
  concrete: ['#cfcabf', '#bdb8ad', '#d8d4ca', '#aca79d'],
  render: ['#e6e2d8', '#dcdcd6', '#ece6d8', '#c8ccce'],
};

type Weighted<T> = readonly (readonly [T, number])[];
const pick = <T>(id: string, salt: string, options: Weighted<T>): T => {
  const total = options.reduce((s, [, w]) => s + w, 0);
  let r = unitDraw(id, salt) * total;
  for (const [v, w] of options) { if ((r -= w) < 0) return v; }
  return options[options.length - 1][0];
};

/** Preset weights per era x use. A preset's wall material decides which colour families fit it. */
const STYLES: Record<ModernEra, Record<'housing' | 'office', Weighted<ModernStyle>>> = {
  reconstruction: {
    housing: [['brick', 4], ['brickDark', 3], ['smooth', 1], ['gallery', 1]],
    office: [['ribbon', 5], ['smooth', 2], ['brick', 2]],
  },
  'late-modern': {
    housing: [['gallery', 3], ['brickDark', 3], ['brick', 2], ['smooth', 1], ['ribbon', 1]],
    office: [['ribbon', 6], ['smoothDark', 2], ['curtain', 1], ['brickDark', 1]],
  },
  renewal: {
    housing: [['brickDark', 5], ['brick', 4], ['smoothDark', 1]],
    office: [['brickDark', 3], ['ribbon', 3], ['curtain', 2], ['smoothDark', 2]],
  },
  contemporary: {
    housing: [['brickDark', 4], ['brick', 2], ['smoothDark', 2], ['gallery', 2]],
    office: [['curtain', 4], ['ribbon', 3], ['brickDark', 3]],
  },
};
const BRICK: ReadonlySet<ModernStyle> = new Set(['brick', 'brickDark']);
const WALLS: Record<ModernEra, { brick: Weighted<WallFamily>; smooth: Weighted<WallFamily> }> = {
  reconstruction: { brick: [['brick-buff', 4], ['brick-red', 3], ['brick-dark', 2]], smooth: [['concrete', 2], ['render', 1]] },
  'late-modern': { brick: [['brick-dark', 4], ['brick-buff', 3], ['brick-red', 2]], smooth: [['concrete', 3], ['render', 1]] },
  renewal: { brick: [['brick-red', 5], ['brick-dark', 3], ['brick-buff', 2]], smooth: [['render', 2], ['concrete', 1]] },
  contemporary: { brick: [['brick-dark', 5], ['brick-red', 2], ['brick-buff', 2]], smooth: [['render', 3], ['concrete', 1]] },
};

/** Spandrel panels under ribbon and curtain bands: pale concrete or enamel, never the period's red or teal accents. */
export const SPANDREL_ACCENTS: readonly string[] = ['#e4e1da', '#d2d0ca', '#c4c6c4'];

export type ModernVocabulary = { era: ModernEra; use: ModernUse; style: ModernStyle; styleIndex: number; family: WallFamily; wall: string; accent?: string;
  /** Lane E (`?wallSurface=1`): today's preset index when the finish rule moved the style to its twin; absent otherwise. */
  finishFrom?: number };

/**
 * The modern vocabulary for a dated post-1945 building, or null (no year, or before 1945: callers keep their old
 * picks). Curtain fronts only on blocks of at least 15 m; galleries only on housing of at least four storeys.
 *
 * `measured`: the buurt profile's modern era (derive.ts, panorama walls of BAG year >= 1945 pands). Where it has
 * walls, the wall is drawn from that measured distribution and decides the material: a painted or rendered swatch
 * (`isPaintedHex`) takes a smooth preset, any other a brick one (integrator review 2026-10-30: a fixed city-wide family
 * drew Haarlemmer Houttuinen's white render and Van Reigersbergenstraat's buff as dark brick). Ribbon and curtain
 * offices keep their concrete and pale spandrels. Without walls the city distribution stands.
 */
export function modernVocabulary(f: ModernFacts, measured?: EraProfile | null, own?: OwnWall | null, run?: string | null, finishRule = postwarFinishOn(), pool?: string | null, front?: OfficeFront | null): ModernVocabulary | null {
  // An office somebody looked at (industrial/officeFronts.ts) draws what the photo shows, ahead of every draw.
  const era = front && f.year !== null ? modernEraFor(f.year) : null;
  if (front && era) return { era, use: 'office', style: front.style, styleIndex: MODERN_STYLE[front.style], family: front.brick ? 'own-brick' : 'own-paint', wall: front.wall, ...(front.accent ? { accent: front.accent } : {}) };
  const today = vocabularyToday(f, measured, own);
  return finishRule && today && !own ? postwarFinish(f, today, measured, postwarRunBrick(run), smoothPool(pool), run ?? null) : today;
}
/**
 * Lane E (`?wallSurface=1`, look/postwarFinish.ts): never a dice roll between finishes. An unmeasured post-war front's
 * finish (smooth render/concrete, or brick) is, in order: its run's measurement when that is brick (one measured member
 * decides the run, look/postwar-run-finish.json; a run measured painted counts as none, postwarFinish.ts postwarRunBrick); else smooth where photographs found the buurt pool mostly smooth
 * (look/postwar-smooth-pools.json); else brick. A draw already on that finish is unchanged; one off it takes its twin preset (smooth <-> brick, smoothDark <->
 * brickDark: the same openings) and a wall of that finish (the run's, else the pool's walls of that finish, else the era's
 * families). Banded offices (ribbon, curtain) and galleries keep their draw.
 */
/** Lab chroma under which a wall reads as a neutral grey, not a brick colour (coordinator ruling 2026-12-12). */
export const BRICK_MIN_CHROMA = 6;
export const chromaOf = (hex: string) => { const [, a, b] = labOf(hex); return Math.hypot(a, b); };
/** A brick colour: brick chroma, and not a paint (isPaintedHex, or as light as the pools' paint, L* >= 78). */
export const postwarBrickColour = (hex: string) => chromaOf(hex) >= BRICK_MIN_CHROMA && !isPaintedHex(hex) && lightnessOf(hex) < 78;
/**
 * A brick colour for a front the finish rule moves to brick when the colour it would take is a neutral grey: the era's
 * post-war brick families (WALLS[era].brick, their judged weights) and their swatches of brick chroma, seeded on the
 * run when the front has one, else the pand, so a row stays one colour.
 */
export function postwarBrickSwatch(seed: string, era: ModernEra): { family: WallFamily; wall: string } {
  const family = pick(seed, 'modern-wall', WALLS[era].brick) as keyof typeof MODERN_WALLS;
  const swatches = MODERN_WALLS[family].filter(h => chromaOf(h) >= BRICK_MIN_CHROMA);
  return { family, wall: swatches[Math.floor(unitDraw(seed, 'modern-swatch') * swatches.length)] };
}
const TWIN: Partial<Record<ModernStyle, ModernStyle>> = { smooth: 'brick', smoothDark: 'brickDark', brick: 'smooth', brickDark: 'smoothDark' };
const paintedWall = (hex: string) => isPaintedHex(hex) || lightnessOf(hex) >= 78;
function postwarFinish(f: ModernFacts, today: ModernVocabulary, measured: EraProfile | null | undefined, runWall: OwnWall | null, poolSmooth: boolean, runSeed: string | null): ModernVocabulary {
  if (!TWIN[today.style]) return today;
  const walls = measured?.walls?.length ? measured.walls : null;
  const painted = runWall ? runWall.painted : poolSmooth;
  const todayPainted = !BRICK.has(today.style), style = todayPainted === painted ? today.style : TWIN[today.style]!;
  const moved = style !== today.style ? { finishFrom: today.styleIndex } : {};
  // A draw already on the decided finish keeps its colour too (the run's colour is the run-colour lane's, not this rule's).
  if (todayPainted === painted) return today;
  if (runWall) return { ...today, style, styleIndex: MODERN_STYLE[style], family: painted ? 'measured-paint' : 'measured-brick', wall: runWall.hex, ...moved };
  // Moved to brick, a neutral grey from the pool or a swatch is not a brick colour: a post-war brick swatch instead
  // (postwarBrickSwatch, seeded on the run, else the pand). A run's own brick median above stays as measured.
  const greyToBrick = (wall: string) => !painted && chromaOf(wall) < BRICK_MIN_CHROMA;
  const swatch = () => ({ ...today, style, styleIndex: MODERN_STYLE[style], ...postwarBrickSwatch(runSeed ?? f.id, today.era), ...moved });
  const same = walls?.filter(([h]) => paintedWall(h) === painted);
  if (same?.length) {
    const wall = pickWeighted(same, unitDraw(f.id, 'modern-measured-wall'));
    return greyToBrick(wall) ? swatch() : { ...today, style, styleIndex: MODERN_STYLE[style], family: painted ? 'measured-paint' : 'measured-brick', wall, ...moved };
  }
  const family = pick(f.id, 'modern-wall', WALLS[today.era][painted ? 'smooth' : 'brick']) as keyof typeof MODERN_WALLS, swatches = MODERN_WALLS[family];
  const wall = swatches[Math.floor(unitDraw(f.id, 'modern-swatch') * swatches.length)];
  return greyToBrick(wall) ? swatch() : { ...today, style, styleIndex: MODERN_STYLE[style], family, wall, ...moved };
}
function vocabularyToday(f: ModernFacts, measured?: EraProfile | null, own?: OwnWall | null): ModernVocabulary | null {
  if (f.year === null || !Number.isFinite(f.year)) return null;
  const era = modernEraFor(f.year);
  if (!era) return null;
  const use = modernUseFor(f);
  const options = STYLES[era][use === 'housing' ? 'housing' : 'office']
    .filter(([s]) => (s !== 'curtain' || f.heightM >= 15) && (s !== 'gallery' || f.heightM >= 11));
  let style = pick(f.id, 'modern-style', options);
  const banded = style === 'ribbon' || style === 'curtain';
  const accent = banded ? { accent: SPANDREL_ACCENTS[Math.floor(unitDraw(f.id, 'modern-spandrel') * SPANDREL_ACCENTS.length)] } : {};
  if (!banded && (own || measured?.walls?.length)) {
    // The building's own measured wall (modernPandWalls.ts) first, else a draw from the buurt's measured mix.
    const wall = own ? own.hex : pickWeighted(measured!.walls!, unitDraw(f.id, 'modern-measured-wall'));
    const painted = own ? own.painted : isPaintedHex(wall) || lightnessOf(wall) >= 78;
    const fits = (s: ModernStyle) => BRICK.has(s) !== painted;
    if (!fits(style)) {
      // The same era x use weights, restricted to the presets of the measured material.
      const same = options.filter(([s]) => fits(s) && s !== 'ribbon' && s !== 'curtain');
      style = same.length ? pick(f.id, 'modern-style-measured', same) : painted ? 'smoothDark' : 'brickDark';
    }
    return { era, use, style, styleIndex: MODERN_STYLE[style], family: own ? (painted ? 'own-paint' : 'own-brick') : painted ? 'measured-paint' : 'measured-brick', wall };
  }
  const walls = WALLS[era][BRICK.has(style) ? 'brick' : 'smooth'];
  const family = pick(f.id, 'modern-wall', walls) as keyof typeof MODERN_WALLS;
  const swatches = MODERN_WALLS[family];
  const wall = swatches[Math.floor(unitDraw(f.id, 'modern-swatch') * swatches.length)];
  return { era, use, style, styleIndex: MODERN_STYLE[style], family, wall, ...accent };
}
