// Live retail in custom buildings (plan 2026-12-17, `?retailBays=1`): a static model (block-face chunk or hand-built
// block) owns the permanent architecture and declares where a tenant goes; the live retail layer owns everything a
// tenant changes. The declaration is one RetailBay per bay, written at build time by whatever built the model.
//
// Pure data and checks: Node (build script, tests) and the browser read the same records.

export type LngLat = [number, number];
import type { CuratedApertureTenant } from '../retailFit/curatedTenants.js';

/**
 * `open`: the model leaves a lined void between its piers and lintel; the live layer draws the whole front into it
 * (pui, fascia, logo, awning, room, pavement props, one unit per business).
 * `aperture`: the model keeps its own pui and glass; the live layer draws only inside builder-tagged shop glass
 * (ApertureBatch), never a fascia box, awning or props.
 */
export type RetailBayMode = 'open' | 'aperture';

export interface RetailBay {
  /** BAG pand id without the `NL.IMBAG.Pand.` prefix. */
  pandId: string;
  /** The model that owns the bay (signature-landmarks / chunk id). */
  model: string;
  mode: RetailBayMode;
  /** The bay's two ends on the facade plane, viewer's left to right (facing the wall from the street). */
  a: LngLat;
  b: LngLat;
  /** Metres above the model's ground: the void's sill and lintel soffit. */
  y0: number;
  y1: number;
  /** The pavement at the bay, metres above the model's ground, where its row stands lower than that (ownGround/rowLevels.ts):
   *  the live front starts there, so its door keeps its height under the row's level canopy. Set by scripts/retail-bays/build.ts. */
  floorM?: number;
  /** Depth of the lined void behind the facade plane (m). */
  depthM: number;
  /** Lane bay-tenants (scripts/retail-bays/build.ts backedBays): another model's wall stands this close behind the bay
   *  (m), inside the void (Kinkerstraat 49, Bakkerij Mensink: the Bilderdijkstraat face model walls the corner pand's
   *  Kinkerstraat side 0.05-0.16 m behind the hand-built Kinkerstraat model's bays). No 3D room fits; the glass shows the
   *  shop's pane instead of that wall's brick. */
  clearM?: number;
  /** Measured pui paint (#rrggbb): the vacant front and independents use it; chains keep their brand colours. */
  paint?: string;
  /** A two-storey retail slot (1 when absent). */
  storeys?: 1 | 2;
  /** Underside of a rigid canopy over the bay (m above ground), so the live front's fascia clears it. */
  canopySoffitM?: number;
  /** Sign bays: where the model wants the tenant's signs. The live front then letters no fascia of its own. */
  signs?: SignSlots;
  /** The bay stands this far behind the pand's outline (an arcade). Units, which lie on the outline, reach it from there,
   *  and a bay only one unit reaches is that unit's shop. */
  setbackM?: number;
  /** The pavement before this bay, metres over the model's zero: the streets round one building can lie at different heights
   *  (the Jodenbreestraat side of Waterlooplein 131 is 1.5 m above the square). Absent: 0. */
  pavementM?: number;
  /** The drawn ground before this bay over its model's floor, measured when the bays are published (pavement.ts): where the
   *  shop's pots, racks and boards stand. It moves nothing of the front itself, as `pavementM` does. */
  pavedM?: number;
  /** How the photo divides this bay's glass, where the live front's own bars would stand elsewhere (or cut through a name
   *  the building letters on that glass). */
  glass?: BayGlass;
  /** `false`: the photos show glass here and no way in, so the live front draws none. Absent: the front decides. */
  door?: false;
  /** The side street of a corner shop whose model opened the front only (sideBays.ts): it stands out of a whole wall and
   *  belongs to the business at the nearest front bay's end. */
  side?: true;
}

/**
 * A sign bay (David 2026-12-21: "in addition to store bays, can we make sign bays so signs slot in naturally"): the place a
 * building gives its tenant's sign, declared by the model like the store bay itself and filled by the live shop
 * (signBay.ts), so the name, logo and colours follow the tenant.
 */
export interface SignSlot {
  /** Heights over the model's ground (m). */
  y0: number; y1: number;
  /** The board's back, metres out from the bay's plane (negative: behind it). */
  outM: number;
  /** A freestanding board's legs run down to this height (a canopy's roof). Absent: fixed to what is behind it. */
  footM?: number;
  /** `letters`: loose letters on the building's own beam, no board. Absent: a board. */
  mount?: 'board' | 'letters';
  /** This front has its own sign even where the shop's name already hangs on another bay (HEMA: one on each street). */
  each?: true;
  /** `letters`: the colour of what they stand on (their atlas quads carry a ground). Absent: the wall's. */
  behindHex?: string;
  /** `letters`: the clear stretches of the beam between the piers that run through it, metres from the bay's `a`. The name
   *  stands in the widest one, the nearest to the shop's middle among equals. Absent: the middle of the shop. */
  clearM?: Array<[number, number]>;
}
export interface SignSlots { main?: SignSlot; /** The small one under a canopy or beside an entrance. */ under?: SignSlot }
/** `paneM`: the widest pane between two upright bars. `headM`: the bar under the top lights, `riserM`: the foot of the glass,
 *  both in metres over the pavement at the bay. Each absent: the live front's own rule. */
export interface BayGlass { paneM?: number; headM?: number; riserM?: number;
  /** The frame colour on the photo, over the chain's own. */ frame?: string;
  /** The glass over the crossbar, where it is dark behind a light name. */ lights?: string }
/** The slots with their heights carried through `y` (a frame change or a rounding) and their places along the bay through `along`; outward distances rounded alike. */
export function mapSignSlots(s: SignSlots, y: (v: number) => number, along: (v: number) => number = v => v): SignSlots {
  const slot = (q: SignSlot): SignSlot => ({ ...q, y0: y(q.y0), y1: y(q.y1), ...(q.footM !== undefined ? { footM: y(q.footM) } : {}), ...(q.clearM ? { clearM: q.clearM.map(([a, b]): [number, number] => [along(a), along(b)]) } : {}) });
  return { ...(s.main ? { main: slot(s.main) } : {}), ...(s.under ? { under: slot(s.under) } : {}) };
}

/** What a builder writes beside its model (`scripts/landmarks/<id>-retail-bays.json`, or a chunk install shard). */
export interface RetailBaySidecar {
  schema: 'retail-bays-sidecar-v1';
  model: string;
  bays: Array<Omit<RetailBay, 'model' | 'mode'> & { mode?: RetailBayMode }>;
}

/** `public/data/extracts/amsterdam/retail-bays.json`. */
export interface RetailBaysExtract {
  version: 1;
  generated: string;
  /** model -> its mode (every model in `bays` appears here; the allow list decides it). */
  models: Record<string, RetailBayMode>;
  /** pand -> its bays, left to right. */
  bays: Record<string, RetailBay[]>;
  /**
   * model -> the anchor its ground base is taken at (a hand-built landmark stands on the lowest relief within
   * LANDMARK_BASE_HALF_M of its placement anchor, signature-landmarks-source.js _applyGroundBase), so its bays' live fronts
   * stand on the same base, not on their pand's footprint relief. Absent for block-face chunk models (each pand on its own
   * relief, as the fronts are).
   */
  anchors?: Record<string, LngLat>;
}

/** A hand-built landmark's ground base: the lowest relief in a square of this half-width round its anchor (m). */
export const LANDMARK_BASE_HALF_M = 3;

/** `scripts/retail-bays/allow.json`: the reviewed list. A model takes part only when named here. */
export interface RetailBaysAllowList {
  about?: string;
  models: Record<string, {
    mode: RetailBayMode;
    /** What the ground storey is: only shop-bearing kinds qualify (protected kinds are refused even if listed). */
    kind: AllowedKind;
    why: string;
    /** David's (or an independent reader's) approval of the frame pair, ISO date; absent = pilot only. */
    approved?: string;
    /** Aperture mode: the model carries the shops' own photographed name boards, so no live name is drawn on the glass. */
    hostSigns?: boolean;
    /** Pands the building tiles draw under an OpenStreetMap outline instead (pand id -> `w…`): the outline carries the shop's name and is
     *  the only house in the world cells, so its bays go under that id (Javastraat 100, check:empty-bays). */
    drawnAs?: Record<string, string>;
    /** David cleared this one model although its name matches a protected word (an architecture style, a street): his words and the date. */
    nameCleared?: string;
    /** Aperture mode: every eligible ground glass of the model is a candidate opening, not only builder-tagged shop glass
     *  (hidden shops plan, David 2026-12-25: "Sounds good"). A pane shows a room only where it matches a live tenant of its pand. */
    allGlass?: boolean;
    /** Aperture mode: opening ids (`<pane>:<u>`, as retail-apertures.json writes them) that a street photo shows are not
     *  shop glass, such as Mister B's blue garage doors; each with the reason. */
    skipApertures?: Record<string, string>;
    /** Aperture mode: tenants named by hand on stretches of the model's shop glass (retailFit/curatedTenants.ts), for a
     *  building whose pand carries no live shop. */
    tenants?: CuratedApertureTenant[];
  }>;
}

export const ALLOWED_KINDS = ['shop-row', 'department-store', 'arcade', 'supermarket', 'flagship', 'mixed-block'] as const;
export type AllowedKind = typeof ALLOWED_KINDS[number];

/** The bay's default void depth when a builder states none (m). */
export const RETAIL_BAY_DEFAULT_DEPTH_M = 4;
