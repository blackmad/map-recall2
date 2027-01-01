// Lane G1 of the Ground v2 plan (issue #376): the targeted ground fixes, one URL flag each.
//
// Every fix is a GroundStore option of the same name, default on (the store reads `!== false`), and byte-identical
// where its defect is absent. The page reads `?<name>=0` (or `window.__canalRecallGroundFixes = { <name>: false }`)
// and hands the set to the worker in its init message, so the page's planning store and the worker's building store
// agree. The A/B per fix is `npm run ground:audit -- --spots --opts '{"<name>":false}'` against the default
// (docs/reports/ground-g1-20261112.md).

/** The fixes, in the lane's order (the brief's A to F). */
export const GROUND_FIXES = [
  /** A: open ground cut free of the roads-v1 ground polygons offline (open-ground-v2, scripts/own-ground/clip-open-ground.ts). */
  'openGroundClip',
  /** B: the roads-v1 drape's min-area gate scales with the triangle's own extent, so long strips on coarse relief split. */
  'roadStrips',
  /** C: portal sanity (tunnels.ts PORTAL_SANITY). */
  'portalSanity',
  /** D: the float bound in drapeBisect (parks.ts), matching its sag test. */
  'floatBound',
  /** E: caps under decks (deckCaps.ts): the relief under a dry deck flattened to its ends' street level. */
  'deckCaps',
  /** F: underpass roads (BGT h < 0 kept under a tunnel cut). */
  'underpassRoads',
  /** Lane fb-bridges 2026-11-13: deck bodies and tops stop where the survey's deck polygons end over open water (bridgeGaps.ts surveyDeckCaps). */
  'surveyCaps',
  /** Lane fb-bridges 2026-11-13: no railing beside a surveyed surface over mapped water, the Muntplein (groundCell plein). */
  'pleinRails',
  /** Lane fb-bridges 2026-11-13: a way deck over an end hole runs on to the top of the bank's climb (wayDecks.ts HOLE_CLIMB_GRADE), the Lelylaan. */
  'holeClimb',
  /** Lane F1b 2026-11-14: a median gap inside a deck's half-width does not end the survey edge walk (bridgeGaps.ts surveyDeckEdges `median`), Ringweg-Noord. */
  'medianEdges',
  /** Lane F1b 2026-11-14: survey caps smoothed along the deck, no railing step at a pier bay or a short capped run (bridgeGaps.ts surveyDeckCaps `smooth`). */
  'capSmooth',
  /** Lane F1b 2026-11-14: streets under a way deck's hole ranges drape on the relief, not the deck's lift (surface.ts streetHeight), the Lelylaan cycle path. */
  'holeStreets',
  /** Lane f1b-jagged 2026-11-14: holeStreets leaves the deck's own road alone where the survey draws it at ground level over the hole (bridgeGaps.ts holeCarry), Ringweg-Noord. */
  'holeCarried',
  /** Lane quay-corner 2026-11-14: a shore segment crossing a bridge opening is cut at its edges, only the part inside dropped (water.ts splitAtRings), the Bilderdijkgracht at De Clercqstraat. */
  'openingShores',
  /** Lane crossing-grade 2026-11-14 (user: "these roads should probably figure out 'I don't dip down'"): way decks that dip run on to the top of each bank's climb away from the water, so a crossing holds the grade between the bank tops (wayDecks.ts BANK_CLIMB_MAX_M), bundles too, the embankment's side falling to the relief (surface.ts BANK_SIDE_GRADE); deck-level road polygons take the nearest deck's level (roadSurfaces.ts deckLevelHeight). The Lelylaan slip 7382983. */
  'bankClimb',
  /** Lane dips-deck-ends 2026-11-14: a way deck whose relief sags under the line between the way's own end nodes runs on to them as hole ranges, and a flat register footprint over such a sag takes a lifting deck (wayDecks.ts WAY_END_DIP_M). Haarlemmer Houttuinen 7376117 under BRU0095, the Amsterdamse Baan links. */
  'wayEnds',
  /** Lane fb-bridges-20261119: the survey's deck polygons seed wetGround's narrow-polygon rounds (wetGround.ts WetGroundInput.decks): the Torensluis water slit (c16d3403), the Doelensluis notch (4c1344ce). */
  'wetNearDecks',
  /** Lane fb-bridges-20261119: ground polygons split across a measured deck's lateral blend (roadSurfaces.ts DeckSideFine): De Clercqstraat's deck joints (3b8ca68b). */
  'deckSideFine',
  /** Lane fb-bridges-20261119: tram rails centred in their carriageway within RAIL_CENTRE_TOL_M (railCentre.ts): Vijzelstraat (62d5a35f). */
  'railCentre',
  /** Lane fb-bridges-20261119: a covered deck's top drawn in the survey's material at its edges (groundCell coveredTopLayer): the Oost-Indische Huisbrug (935a6807). */
  'coveredTopTone',
  /** Lane fb-ground2-20261120: the land's water cut lifted inside wet-ground rings (wetGroundEdges.ts liftLandInRings): the Doelensluis water hole (4c1344ce). */
  'wetHoles',
  /** Lane fb-ground2-20261120: quay faces along wet-ground ring edges over open water, the OSM shore under a ring buried (wetGroundEdges.ts wetGroundShores): the Doelensluis terrace face (4c1344ce). */
  'wetFaces',
  /** Lane fb-ground2-20261120: survey deck edges that narrow abruptly taper at DECK_EDGE_TAPER (bridgeGaps.ts taperDeckEdges): De Clercqstraat's ledge across the road (3b8ca68b). */
  'edgeTaper',
  /** Lane fb-night-20261130: a survey kerb run classed as a bridge kerb takes the deck's level only where a deck polygon lies under or beside it, the street's elsewhere (roadSurfaces.ts kerbLevels): Korte Prinsengracht's quay kerb and its posts 4 m up beside the Haarlemmer Houttuinen (434f9ae2). */
  'kerbLevels',
  /** Lane fb-night-20261130: a measured deck's reach onto the banks tests the deck's own width for land, not the approach's (decks.ts deckReach `deckWidth`): the Javakade footbridge BRU1992 over the Lamonggracht ended short of the east quay (7c2b76a1). */
  'reachDeckWidth',
  /** Lane ground-tears-20261218: a ground piece standing over its neighbour across a seam with no face between hangs a skirt down to it (seamTears.ts skirtSeams): the Vossiusstraat's tears along the Vondelpark (0497d907). */
  'seamSkirts',
  /** Lane green-beds-20261219: a green bed enclosed by paving lies level with it, not at the road's height in a pit (greenBeds.ts): the Haarlemmer Houttuinen. */
  'greenBeds',
  /** Small broken road pieces, 2026-12-23: a street triangle or kerb that misses the ground by DRAPE_MISS_M is halved near the rider (roadSurfaces.ts): the Erasmusgracht's red lane. */
  'drapeMiss',
  /** Small broken road pieces, 2026-12-22: land kept, as grass, in a narrow strip between two greens (greenStrips.ts), where the sky showed: 52.400182, 4.809922. */
  'greenStrips',
] as const;
export type GroundFix = (typeof GROUND_FIXES)[number];
export type GroundFixFlags = Partial<Record<GroundFix, boolean>>;

/** The fixes switched off by the page (`?name=0|false|off`, or the window override): only the off ones are listed. */
export function groundFixFlags(search = (globalThis as { location?: { search?: string } }).location?.search ?? ''): GroundFixFlags {
  const g = globalThis as { __canalRecallGroundFixes?: GroundFixFlags };
  const out: GroundFixFlags = {};
  for (const f of GROUND_FIXES) {
    const forced = g.__canalRecallGroundFixes?.[f];
    if (typeof forced === 'boolean') { if (!forced) out[f] = false; continue; }
    if (new RegExp(`[?&]${f}=(0|false|off)\\b`).test(search)) out[f] = false;
  }
  return out;
}

/** The store options for a flag set (only the off fixes: the store's defaults are on). */
export function groundFixOptions(flags: GroundFixFlags | undefined): GroundFixFlags {
  const out: GroundFixFlags = {};
  for (const f of GROUND_FIXES) if (flags?.[f] === false) out[f] = false;
  return out;
}

/**
 * Lane street-fixes-20261211: street trials, one URL flag each. The ones in TRIAL_DEFAULTS_ON are on unless the page
 * says `?<name>=0|false|off`; the rest are off unless it says `?<name>=1|true|on` (or `window.__canalRecallGroundTrials
 * = { <name>: boolean }`). The default lives in the cell (`trialOn`), so every builder (page, worker, offline bakes and
 * audits) draws the same; the page hands the worker only what it changed (`groundTrials`), the store passes it to every
 * cell input (`trials`).
 */
export const GROUND_TRIALS = [
  /** Park benches mapped on a wall, fence or hedge stand clear of it, backs to it; a line drawn twice is drawn once (benchClearance.ts, feedback 9a4d3e2c). */
  'benchClear',
  /** Classic steel/concrete decks draw brick arch faces inside the canal belt only, girders outside (bridgeBelt.ts, feedback fd835ca9 Hennetjesbrug). */
  'beltArches',
  /** The kerb shadow on the kerb's own face, not a 0.45–0.8 m ramp on the road (roadSurfaces.ts KERB_GUTTER, feedback 92c11038 / 82a2c4e9). */
  'kerbGutter',
  /** The kerb shadow's outer tone per piece of the kerb run, not one per run: no red tail along a klinker kerb (roadSurfaces.ts kerbEndPieces, feedback 1c053e46 / 3802ecd9). */
  'kerbEnds',
  /** A deck's stations continuous across its centreline's bends (surface.ts locate `bisect`): no cliff in the riding surface beside a bent deck (feedback 0052abb2, the Ryckerbrug BRU0167). Read by the store (its surface), not the cell. */
  'deckBisect',
  /** Lane feedback-late-20261211: the adaptive drape's T-junctions sealed across a cell's ground polygons (drapeSeal.ts, feedback 17b8da22 Nicolaas Beetsstraat, "what are these lines"). */
  'drapeSeal',
  /** Lane feedback-late-20261211: road-level polygons in a pedestrian zone, or touching no road-level polygon, drawn flush with it (zonePlateaus.ts, feedback a631e11d / 5ac45027 Ten Katestraat). */
  'zonePlateaus',
  /** Lane street-leftovers-20261211: tram rails a 6 cm strip in a tone halfway from the groove to the asphalt, not the 10 cm near-black groove (railLight.ts, feedback df3df7f5 Kinkerstraat). */
  'railLight',
  /** Lane street-leftovers-20261211: a classic deck drawn as a girder outside the belt spans up to 24 m of water in one, no bay piers (bridgeBelt.ts CLASSIC_ONE_SPAN_M, feedback fd835ca9 Hennetjesbrug). */
  'classicSpan',
  /** Lane street-leftovers-20261211: an untagged carriageway band off the survey takes the survey's material around its own way, not the class's klinker prior (surveySurface.ts, feedback 3802ecd9 Brederodestraat). */
  'surveySurface',
  /** Lane street-leftovers-20261211 round 2: the red cycle lane as one strip per cycleway chain, its centre and width the fietspad's, carried across junction mouths and ending at crossings, in cycleThrough's place (laneStrips.ts, feedback 696a0b23 / cb5129dd / 31e521ff / 1c053e46). */
  'laneStrips',
  /** Lane street-leftovers-20261211 round 2: tram-stop platforms (pavement islands against a tram track) drawn 0.26 m over the road with kerb faces and a white track-side line (stopIslands.ts, feedback cb5129dd / 31e521ff Kinkerstraat). */
  'stopIslands',
  /** Lane street-leftovers-20261211 round 2: a short dip in the relief under a street (a culvert AHN filtered like a deck) filled with the line between its rims (streetDips.ts, feedback 6aefafbb Cornelis Lelylaan by BRU0386). Read by the store (its surface), not the cell. */
  'streetDips',
  /** Lane ground-patchiness-20261220 (TODO P0 #6): settle lower ground layers under higher cover (levels/settle.ts settleLayers), smooth drape normals from the relief gradient (gradientNormals), and tone open-ground meadows away from courtyard grey-green (groundLook.ts MEADOW_TONE) independently of ?levels=1. Default off (`?groundSettle=1`). */
  'groundSettle',
  /** The gaps-and-flicker plan's last pass (groundResolver.ts): one owner per spot, shared points, a face at every step. It replaces the seam skirts and the drape seal, which patched pairs of layers. */
  'groundWhole',
  /** The same cell, left for its builder to repair: build-finished-ground.ts first asks whether the live files hold it already. */
  'groundWholeLater',
] as const;
export type GroundTrial = (typeof GROUND_TRIALS)[number];
export type GroundTrialFlags = Partial<Record<GroundTrial, boolean>>;

/** The trials on by default (integrator 2026-12-11, after the note-pose pairs; kerbGutter after the phone pair at 92c11038; drapeSeal and zonePlateaus, lane feedback-late round 2, zonePlateaus after rides at Ten Katestraat, the Leidsestraat tram and a Nieuw-West forecourt; railLight, classicSpan and deckBisect after the 12-12 A/B round; laneStrips and stopIslands after lane street-leftovers round 3's first-person A/B, integrator round 47; streetDips after round 5 lifted the footways beside the Lelylaan culvert, its fills read from street-dips-v1, `?streetDips=0` turns it off). */
export const TRIAL_DEFAULTS_ON: ReadonlySet<GroundTrial> = new Set<GroundTrial>(['benchClear', 'beltArches', 'kerbEnds', 'kerbGutter', 'drapeSeal', 'zonePlateaus', 'railLight', 'classicSpan', 'deckBisect', 'laneStrips', 'stopIslands', 'streetDips']);

/** Whether a trial is on for a cell: the page's word if it gave one, else the default. */
export function trialOn(flags: GroundTrialFlags | undefined, t: GroundTrial): boolean {
  return flags?.[t] ?? TRIAL_DEFAULTS_ON.has(t);
}

/** Whether a cell is left unrepaired for its builder ('groundWholeLater'). Only near squares, and not a phone's: the pass makes its files half as large again and gives them half as many triangles again. */
export const repairLater = (flags: GroundTrialFlags | undefined, lod: 0 | 1, detail: 'full' | 'touch'): boolean => lod === 0 && detail === 'full' && trialOn(flags, 'groundWholeLater');

/** The trials the page set away from their defaults; only those are listed. */
export function groundTrialFlags(search = (globalThis as { location?: { search?: string } }).location?.search ?? ''): GroundTrialFlags {
  const g = globalThis as { __canalRecallGroundTrials?: Partial<Record<GroundTrial, boolean>> };
  const out: GroundTrialFlags = {};
  for (const f of GROUND_TRIALS) {
    const forced = g.__canalRecallGroundTrials?.[f];
    const want = typeof forced === 'boolean' ? forced
      : new RegExp(`[?&]${f}=(1|true|on)\\b`).test(search) ? true
        : new RegExp(`[?&]${f}=(0|false|off)\\b`).test(search) ? false : undefined;
    if (want !== undefined && want !== TRIAL_DEFAULTS_ON.has(f)) out[f] = want;
  }
  return out;
}

/** The trial set as store / cell options: absent when nothing moved from its default (the inputs stay as they were). */
export function groundTrialOptions(flags: GroundTrialFlags | undefined): { trials?: GroundTrialFlags } {
  const moved: GroundTrialFlags = {};
  for (const f of GROUND_TRIALS) { const v = flags?.[f]; if (typeof v === 'boolean' && v !== TRIAL_DEFAULTS_ON.has(f)) moved[f] = v; }
  return Object.keys(moved).length ? { trials: moved } : {};
}
