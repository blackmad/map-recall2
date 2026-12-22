// Live retail in custom buildings (plan 2026-12-17, `?retailBays=1`): a static model (block-face chunk or hand-built
// block) owns the permanent architecture and declares where a tenant goes; the live retail layer owns everything a
// tenant changes. The declaration is one RetailBay per bay, written at build time by whatever built the model.
//
// Pure data and checks: Node (build script, tests) and the browser read the same records.

export type LngLat = [number, number];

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
  }>;
}

export const ALLOWED_KINDS = ['shop-row', 'department-store', 'arcade', 'supermarket', 'flagship', 'mixed-block'] as const;
export type AllowedKind = typeof ALLOWED_KINDS[number];

/** The bay's default void depth when a builder states none (m). */
export const RETAIL_BAY_DEFAULT_DEPTH_M = 4;
