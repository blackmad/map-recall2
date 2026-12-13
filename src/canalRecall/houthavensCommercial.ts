/**
 * Commercial Houthavens / Minervahaven generic extrusion generator.
 *
 * The residential Houthavens islands (wijk EC, `contemporary-walls.json` "Houthaven" at [4.8775, 52.3935])
 * sit 400–1000 m south-east of the commercial waterfront office & creative-industry district in wijk BB
 * (Coenhaven/Minervahaven: Danzigerkade, Danzigerbocht, Moermanskkade, Minervahavenweg, Haparandadam,
 * Rigakade, Archangelkade). Because `contemporaryAreaAt` checks a 2.5 km radius and `modernUseFor` defaulted
 * post-1980 untagged buildings (and even `industrial === 'office'` buildings) to `'housing'`, every generic
 * commercial office extrusion in wijk BB was being drawn as orange/ochre residential brick apartments with
 * pale-framed apartment windows, residential front doors, and guessed corner shops.
 *
 * This generator replaces the residential housing grammar on non-residential, non-shed post-war buildings in
 * wijk BB with four contemporary Amsterdam waterfront-office archetypes built from existing procedural bay
 * layers (zero extra atlas layers, full 3D interior parallax and click-picking preserved):
 *   - `curtain-tower`: full-height glass curtain wall in anodised aluminium, charcoal-steel or dark bronze
 *   - `white-slab-ribbon`: pale architectural concrete / white floor-slab ribbons over a glazed lobby
 *   - `steel-grid-loft`: dark charcoal-green / anthracite steel-and-glass creative office loft
 *   - `brick-creative-loft`: muted dark-masonry creative studio block over a double-height glazed ground floor
 *
 * `?houthavensCommercial=0` disables it for A/B comparison; default on.
 */
import { BAY_STYLES, bayLayer } from './bayLook.js';
import { bayVariantOpenings } from './facadeOpenings.js';
import { CURTAIN_STYLE } from './glassParts.js';
import { MODERN_STYLE } from './modernFacades.js';
import type { Look } from './bayTextures.js';
import type { BuildingLook } from './look/palette.js';
import type { MeshBuilding } from './threeBuildingMesh.js';

export const HOUTHAVENS_COMMERCIAL_DEFAULT = true;

export function houthavensCommercialEnabled(): boolean {
  const g = globalThis as { __canalRecallHouthavensCommercial?: boolean; location?: { search?: string } };
  if (typeof g.__canalRecallHouthavensCommercial === 'boolean') return g.__canalRecallHouthavensCommercial;
  try {
    const v = new URLSearchParams(g.location?.search ?? '').get('houthavensCommercial');
    return v === null ? HOUTHAVENS_COMMERCIAL_DEFAULT : v !== '0';
  } catch {
    return HOUTHAVENS_COMMERCIAL_DEFAULT;
  }
}

export type CommercialArchetype = 'curtain-tower' | 'white-slab-ribbon' | 'steel-grid-loft' | 'brick-creative-loft';

export interface CommercialOfficeSpec {
  archetype: CommercialArchetype;
  upperStyle: number;
  groundStyle: number;
  wallHex: string;
  accentHex: string;
  parapetM: number;
  layoutScale: { bay: number; storey: number; ground: number; doorEvery: number };
}

const HOME_BUILDING_TYPES = new Set([
  'house', 'residential', 'apartments', 'detached', 'semidetached_house', 'terrace', 'houseboat',
]);

const INDUSTRIAL_NON_OFFICE = new Set(['tank', 'silo', 'shed', 'works']);

/** Commercial Houthavens / Minervahaven wijk prefix (`BB`, `BB04`, `BB05`, ...). */
export function isCommercialHouthavensBuurt(buurtCode: string | null | undefined): boolean {
  return typeof buurtCode === 'string' && buurtCode.startsWith('BB');
}

export interface CommercialEligibility {
  buurtCode: string | null | undefined;
  year: number | null;
  heightM: number;
  buildingType?: string | null;
  industrial?: string | null;
}

/**
 * Whether a generic extrusion in wijk BB should use the Houthavens commercial office generator.
 * Excludes industrial tanks/silos/sheds/works (kept by `industrialKit`), explicitly residential
 * OSM buildings, and pre-war (pre-1950) buildings; catches post-1985 commercial blocks,
 * `industrial === 'office'` buildings, and tall (>= 14 m) modern commercial blocks.
 */
export function shouldUseHouthavensCommercial(e: CommercialEligibility): boolean {
  if (!isCommercialHouthavensBuurt(e.buurtCode)) return false;
  if (e.industrial && INDUSTRIAL_NON_OFFICE.has(e.industrial)) return false;
  if (e.buildingType && HOME_BUILDING_TYPES.has(e.buildingType)) return false;
  if (e.heightM < 5.5) return false;
  if (e.year !== null && e.year < 1950) return false;
  if (e.industrial === 'office') return true;
  if (e.year !== null && e.year >= 1985) return true;
  return e.heightM >= 14;
}

function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function pickFrom<T>(id: string, salt: string, items: readonly T[]): T {
  return items[Math.floor(hash01(`${id}:${salt}`) * items.length)];
}

const PALETTES: Record<CommercialArchetype, readonly { wall: string; accent: string }[]> = {
  'curtain-tower': [
    { wall: '#bfc6ca', accent: '#687782' }, // anodised silver-aluminium & cool slate spandrel
    { wall: '#353c40', accent: '#4d5b65' }, // charcoal-steel frame & reflective slate glass
    { wall: '#47403b', accent: '#5a524c' }, // dark bronze-anodised frame & warm charcoal spandrel
  ],
  'white-slab-ribbon': [
    { wall: '#eceee9', accent: '#cfd4d6' }, // crisp white cantilevered floor slabs (Danzigerkade 165 family)
    { wall: '#e2e4e0', accent: '#b8c0c4' }, // pale architectural concrete & silver-grey spandrel
    { wall: '#d6d9d6', accent: '#475159' }, // light stone-concrete & dark slate spandrel band
  ],
  'steel-grid-loft': [
    { wall: '#2a3534', accent: '#3e4a49' }, // dark charcoal-green exposed steel (Danzigerkade 15 family)
    { wall: '#32373b', accent: '#495056' }, // anthracite steel & dark metal spandrel
    { wall: '#3d3936', accent: '#554e49' }, // dark bronze-charcoal loft frame
  ],
  'brick-creative-loft': [
    { wall: '#4e443e', accent: '#3c3835' }, // dark muted brown-charcoal brick creative studio
    { wall: '#5c4c43', accent: '#423c38' }, // weathered dark warm-grey masonry
    { wall: '#413e3c', accent: '#333638' }, // anthracite masonry loft
  ],
};

/** Deterministic waterfront-commercial office specification for a pand in commercial Houthavens. */
export function houthavensCommercialSpec(id: string, heightM: number): CommercialOfficeSpec {
  const r = hash01(`${id}:houthavens-commercial-archetype`);
  let archetype: CommercialArchetype;
  if (heightM >= 22) {
    // Tall waterfront towers: curtain walls, white-slab ribbon towers, or dark steel grids
    archetype = r < 0.42 ? 'curtain-tower' : r < 0.78 ? 'white-slab-ribbon' : 'steel-grid-loft';
  } else if (heightM >= 12) {
    // Mid-rise waterfront office campuses & creative hubs
    archetype = r < 0.28 ? 'curtain-tower' : r < 0.56 ? 'white-slab-ribbon' : r < 0.86 ? 'steel-grid-loft' : 'brick-creative-loft';
  } else {
    // Lower creative studios & commercial pavilions
    archetype = r < 0.45 ? 'steel-grid-loft' : r < 0.72 ? 'white-slab-ribbon' : 'brick-creative-loft';
  }

  const swatch = pickFrom(id, 'houthavens-commercial-palette', PALETTES[archetype]);
  const curtain = CURTAIN_STYLE >= 0 ? CURTAIN_STYLE : MODERN_STYLE.curtain;

  if (archetype === 'curtain-tower') {
    return {
      archetype,
      upperStyle: curtain,
      groundStyle: curtain,
      wallHex: swatch.wall,
      accentHex: swatch.accent,
      parapetM: 0.55,
      layoutScale: { bay: 1.15, storey: 1.18, ground: 1.38, doorEvery: 1000 },
    };
  }
  if (archetype === 'white-slab-ribbon') {
    return {
      archetype,
      upperStyle: MODERN_STYLE.ribbon,
      groundStyle: curtain,
      wallHex: swatch.wall,
      accentHex: swatch.accent,
      parapetM: 0.65,
      layoutScale: { bay: 1.2, storey: 1.16, ground: 1.42, doorEvery: 1000 },
    };
  }
  if (archetype === 'steel-grid-loft') {
    return {
      archetype,
      upperStyle: MODERN_STYLE.smoothDark,
      groundStyle: curtain,
      wallHex: swatch.wall,
      accentHex: swatch.accent,
      parapetM: 0.5,
      layoutScale: { bay: 1.18, storey: 1.15, ground: 1.35, doorEvery: 1000 },
    };
  }
  return {
    archetype,
    upperStyle: MODERN_STYLE.brickDark,
    groundStyle: curtain,
    wallHex: swatch.wall,
    accentHex: swatch.accent,
    parapetM: 0.45,
    layoutScale: { bay: 1.15, storey: 1.12, ground: 1.32, doorEvery: 1000 },
  };
}

/**
 * Apply the Houthavens commercial office generator to a generic MeshBuilding.
 * Preserves click-picking, flat-roof plant/lip, and 3D interior parallax while replacing
 * residential housing bays, shopfront guesses, and residential facade extras.
 */
export function applyHouthavensCommercial(
  building: MeshBuilding,
  id: string,
  heightM: number,
  look: BuildingLook,
  sourcedWall?: string,
): CommercialOfficeSpec {
  const spec = houthavensCommercialSpec(id, heightM);
  const bayLook: Look = look;
  const upperLayer = bayLayer('modern', spec.upperStyle, 'upper');
  const groundLayer = bayLayer('modern', spec.groundStyle, 'upper');

  building.bare = false;
  building.plainWalls = false;
  building.style = 'modern';
  building.period = undefined;
  building.layers = { upper: upperLayer, ground: groundLayer, door: groundLayer };
  building.plainLayer = bayLayer('modern', spec.upperStyle, 'plain');
  building.openings = bayVariantOpenings(
    { archetype: 'modern', kind: 'upper', ...BAY_STYLES.modern[spec.upperStyle] },
    bayLook,
  );
  // Keep a measured/mapped wall colour on loft/slab styles, but never let a residential orange/peach prior override curtain towers.
  building.wallHex = spec.archetype === 'curtain-tower' ? spec.wallHex : (sourcedWall ?? spec.wallHex);
  building.accentHex = spec.accentHex;
  building.groundHex = undefined;
  building.shop = false;
  building.shopfront = false;
  building.signature = undefined;
  building.chain = undefined;
  delete building.shopRun;
  building.parapetM = spec.parapetM;
  building.storeyScale = undefined;
  building.setbackCrown = false;
  building.layoutScale = spec.layoutScale;
  building.extras = false;
  building.registerForce = undefined;
  building.stoop = undefined;
  return spec;
}
