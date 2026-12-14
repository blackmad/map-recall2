// Dry overpasses / road viaducts over parks or sunken paths (pure, DOM-free).
//
// `elevation-v1/bridges.json` and `wayDecks.ts` only build bridge decks over mapped water. A road viaduct spanning a
// park — such as the Vondelbrug (Brug 200, carrying Eerste Constantijn Huygensstraat / Van Baerlestraat over the
// Vondelpark) — has no water beneath it, so its carriageways draped directly onto the AHN DTM relief, plunging ~3 m
// into the park floor and colliding at grade with the Vondelpark path beneath it.
//
// Each record defines a measured-deck profile whose `under` range marks the clear underpass span: ground-level park
// surfaces, paths and `h = 0` BGT polygons drape on the relief underneath (`surface.streetHeight`), while the bridge's
// `h >= 1` BGT deck polygons, bridge OSM ways, bridge-kit structure (flat girder opening, brick abutments, soffit,
// retaining walls and brick-rail parapets) and riders heading along the bridge stay on the elevated deck.

import type { DeckProfile } from '../elevation/bridgeDeck.js';
import type { BridgeFacts } from './bridgeKit.js';
import type { Vec2 } from './surface.js';

export interface DryOverpassSpec {
  id: string;
  name: string;
  /** Evidence: municipal bridge number, BGT deck/ground extents, AHN relief measurements. */
  evidence: string;
  /** Reference origin on the centreline (scene metres, local frame). */
  origin: Vec2;
  /** Unit vector along the centreline (scene metres). */
  axis: Vec2;
  /** Start and end station along `axis` from `origin` (metres). */
  range: readonly [number, number];
  /** Deck span along `axis` from `origin` (metres; approaches outside this ease onto the relief). */
  deckSpan: readonly [number, number];
  /** Open underpass spans along `axis` from `origin` (metres): ground/park passes underneath here. */
  underSpans: readonly (readonly [number, number])[];
  /** Measured floor z (scene m) under the underpass (caps the AHN DTM's interpolation saddle). */
  underFloorZ: number;
  /** Target scene z (metres) knots `[sAxis, z]` linearly interpolated along the centreline. */
  zKnots: readonly (readonly [number, number])[];
  /** Half-width (metres) knots `[sAxis, halfWidth]` linearly interpolated along the centreline. */
  widthKnots: readonly (readonly [number, number])[];
  /** Bridge kit facts for `measuredDeckBody` (flat opening, brick abutments, parapets). */
  facts: BridgeFacts;
  /** Overlapping measured/way deck ids replaced by this overpass (e.g. a partial OSM deck without `under`). */
  replacesIds?: readonly string[];
}

const STEP_M = 0.5;

function interpKnots(knots: readonly (readonly [number, number])[], s: number): number {
  if (s <= knots[0][0]) return knots[0][1];
  for (let i = 1; i < knots.length; i++) {
    if (s <= knots[i][0]) {
      const [s0, v0] = knots[i - 1], [s1, v1] = knots[i];
      return v0 + (v1 - v0) * ((s - s0) / ((s1 - s0) || 1));
    }
  }
  return knots[knots.length - 1][1];
}

// Vondelbrug busway centreline (OSM 742226136): (-1567.4, -1060.1) -> (-1577.1, -1036.9), length 25.15 m.
const VONDEL_LEN = Math.hypot(-9.7, 23.2);

export const DRY_OVERPASSES: readonly DryOverpassSpec[] = [
  {
    id: 'BRU0200',
    name: 'Vondelbrug',
    evidence:
      'Gemeente Amsterdam Brug 200 (Piet Kramer, 1947), carrying Eerste Constantijn Huygensstraat / Van Baerlestraat ' +
      '(OSM 58301764, 58301783, 742226136; bridge=viaduct, layer=1) over Vondelpark (OSM 10637532, relief -3.3 m). ' +
      'BGT deck polygons (h >= 1) span s = 0..25 m, width [-11, +11] m (22 m); north abutment at s = 30..35 m ' +
      'measures +0.20 m scene z; north approach over Vondelbunker (s = 36..88 m, width [-9.5, +10] m) climbs smoothly ' +
      'from Eerste Constantijn Huygensstraat (-0.95 m at s = 90 m) to +0.20 m while AHN DTM filters out the hollow ' +
      'bunker (-2.82 m). South approach climbs smoothly from Van Baerlestraat (-0.50 m at s = -24 m, -0.21 m at -15 m).',
    origin: [-1567.4, -1060.1],
    axis: [-9.7 / VONDEL_LEN, 23.2 / VONDEL_LEN],
    range: [-24, 92],
    deckSpan: [-18, 88],
    underSpans: [[0.5, 25.0]],
    underFloorZ: -3.3,
    zKnots: [
      [-24, -0.50],
      [-15, -0.20],
      [-1, 0.12],
      [14, 0.20],
      [35, 0.20],
      [92, -0.95],
    ],
    widthKnots: [
      [-24, 10.5],
      [-4, 10.5],
      [-2, 11.2],
      [27, 11.2],
      [29, 10.0],
      [92, 10.0],
    ],
    facts: {
      arches: 1,
      shapes: ['flat'],
      family: 'brick-red',
      parapet: 'brick-rail',
      named: true,
    },
  },
  {
    id: 'BRU0095',
    name: 'Haarlemmer Houttuinen viaduct',
    evidence:
      'Gemeente Amsterdam Brug 95 (Haarlemmer Houttuinen viaduct over Korte Prinsengracht / Jacob Oliepad, ' +
      'OSM 7376117/7376114/445997919/526583459/616189699, layer 1-2). BGT h>=1 deck polygons span s=100..195 m ' +
      '(half-width 10.5 m around shifted centreline (-813.59, 1450.93) dir (0.817401, -0.57607)); NW ramp s=50..100 m ' +
      'climbs from +1.50 m to +3.60 m, viaduct span s=100..195 m rises to +4.15 m over water/quays (relief -0.43..+0.60 m), ' +
      'SE ramp descends from +4.15 m (s=210 m) to +3.48 m (s=230 m). Replacing the 92x78 m flat fallback avoids ' +
      'draping its outer corners to -0.15 m and adds clean retaining walls along the ramp flanks.',
    origin: [-813.59, 1450.93],
    axis: [0.817401, -0.57607],
    range: [50, 230],
    deckSpan: [65, 215],
    underSpans: [[100, 195]],
    underFloorZ: 0.25,
    zKnots: [
      [50, 1.50],
      [98, 3.60],
      [195, 4.15],
      [210, 4.15],
      [230, 3.48],
    ],
    widthKnots: [
      [50, 8.0],
      [95, 8.5],
      [105, 10.5],
      [195, 11.0],
      [205, 9.0],
      [230, 8.5],
    ],
    facts: {
      arches: 1,
      shapes: ['flat'],
      family: 'concrete',
      parapet: 'iron-rail',
      named: true,
    },
    replacesIds: ['OSM7376117', 'OSM7376114', 'OSM445997919', 'OSM526583459', 'OSM616189699'],
  },
];

const BY_ID = new Map(DRY_OVERPASSES.map(o => [o.id, o]));
const REPLACED_IDS = new Set(DRY_OVERPASSES.flatMap(o => o.replacesIds ?? []));

export const isDryOverpass = (id: string): boolean => BY_ID.has(id);
export const isDryOverpassReplaced = (id: string): boolean => REPLACED_IDS.has(id);
export const dryOverpassFacts = (id: string): BridgeFacts | null => BY_ID.get(id)?.facts ?? null;

/** Build a `DeckProfile` for a dry overpass, re-based to the live relief at its two ends so approaches join smoothly. */
export function dryOverpassProfile(spec: DryOverpassSpec, ground: (x: number, y: number) => number): DeckProfile {
  const [r0, r1] = spec.range;
  const n = Math.max(2, Math.round((r1 - r0) / STEP_M) + 1);
  const x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), halfWidth = new Float64Array(n);
  const [ox, oy] = spec.origin, [ux, uy] = spec.axis;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const sa = r0 + (r1 - r0) * i / (n - 1);
    const px = ox + ux * sa, py = oy + uy * sa, hw = interpKnots(spec.widthKnots, sa);
    x[i] = px; y[i] = py; s[i] = sa - r0; halfWidth[i] = hw;
    bx0 = Math.min(bx0, px - hw); by0 = Math.min(by0, py - hw);
    bx1 = Math.max(bx1, px + hw); by1 = Math.max(by1, py + hw);
  }
  const z0 = ground(x[0], y[0]), z1 = ground(x[n - 1], y[n - 1]);
  const totalS = s[n - 1] || 1;
  for (let i = 0; i < n; i++) {
    const sa = r0 + s[i], chord = z0 + (z1 - z0) * (s[i] / totalS);
    h[i] = Math.max(0, interpKnots(spec.zKnots, sa) - chord);
  }
  return {
    id: spec.id,
    name: spec.name,
    family: 'masonry-arch',
    x,
    y,
    s,
    h,
    halfWidth,
    deck: [spec.deckSpan[0] - r0, spec.deckSpan[1] - r0],
    water: null,
    under: spec.underSpans.map(([a, b]): [number, number] => [a - r0, b - r0]),
    underFloorZ: spec.underFloorZ,
    bbox: [bx0, by0, bx1, by1],
  };
}
