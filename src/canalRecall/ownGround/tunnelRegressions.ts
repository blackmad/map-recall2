// Named tunnel sites (tunnels.ts): the user's IJ-tunnel report of 2026-10-30 and the tunnel lane's survey of the same
// day. Checked offline by scripts/own-ground/check-tunnels.ts; shot in the game by scripts/tunnel-places-shots.mjs.
//
// Each site probes one point ([lng, lat]) and says what the ground must do there.

export type LngLat = [number, number];

export interface TunnelSite {
  id: string;
  label: string;
  at: LngLat;
  expect: {
    /** The cut that must hold the probe point. */
    kind?: 'ramp' | 'slot';
    /** No cut may hold the probe point (a path beside an embankment, a street at grade). */
    noCut?: boolean;
    /** That cut is a motor road's (portal mouths, closed to bikes). */
    motor?: boolean;
    /** Its wall at the probe stands at least this high above the floor, metres. */
    minWallM?: number;
    /** Its floor lies at least this far under the measured relief there (a slot through an embankment), metres. */
    floorBelowReliefM?: number;
    /** A portal stands within 20 m of this point. */
    portalNear?: LngLat;
    /** No portal stands within 5 m of these points (a headwall over the open ramp, feedback eaf0aa). */
    noPortalAt?: LngLat[];
    /** The ground over the tunnel stays the measured relief here (quay, water side, park, plaza). */
    groundIntact?: LngLat[];
    /** The riding height along this polyline (the routed way through, run on 10 m past each end) climbs at most this over its higher end, metres. */
    rideMaxClimbM?: number;
    ride?: LngLat[];
    /** The ground here (a median between carriageways merged into one trench) lies on the cut floor within 0.3 m. */
    groundAtFloor?: LngLat[];
    /** A cut's median grass (cutMedianQuads) covers these points: the verge between merged carriageways is grass. */
    grassAt?: LngLat[];
    /** Over a covered span past a tunnel mouth the ground lies within 0.5 m of the street: the highest wall top at the mouths within 25 m, not in the DTM's trench under the dropped deck (#269). */
    groundOverCover?: LngLat[];
    /** Along `line` (the way's direction) a cut holds every 2 m sample with a wall on `side`, and the ground sheets out to `reachM` on that side have no triangle steeper than 45° (span > 1 m, off the wall faces; scripts/own-ground/rampBand.ts) (#270). */
    wallBand?: { line: LngLat[]; side: 'L' | 'R'; reachM: number };
    /**
     * A covered passage (tunnels.ts Cut.cover, crossings.ts `game.covered`): at each point over it no open strip holds
     * the ground (the land is drawn there), the ground stands within 0.5 m of the street on the embankment (the highest
     * relief along `along`'s line between the portals), a rider heading across (`across`, the street's direction) stays
     * on it, and a rider heading along (`along`) rides the floor at least 2 m under it; a portal lintel within 10 m of
     * each of `portals`.
     */
    covered?: {
      at: LngLat[]; along: LngLat; across: LngLat; portals: LngLat[];
      /** The street over the passage, NAP (AHN dsm_05m on the roof, the record's deckTop); absent: the highest relief along the line. */
      streetNAP?: number;
      /**
       * The passage's own surfaces (the survey's h 0 polygons under the roof, the cycle bands) never more than 1 m over its
       * floor between the portals: the street over the roof runs on unbroken (scripts/own-ground/coverLid.ts).
       */
      lidClear?: boolean;
    };
  };
}

/**
 * The covered passages of data/crossings/covered.json (lane covered-passages 2026-12-18), one pin each: record id, three
 * points over the passage (a quarter, half and three quarters between the portals), the passage's direction
 * ([east, north]), the two portals and the street over it (NAP, AHN dsm_05m on the roof). Each expects a slot holding
 * the middle point, the ride between the portals climbing at most 0.5 m, and the `covered` checks (the land over it intact, a rider
 * heading across on the street, one heading along on the floor, a lintel at each portal). Before the passage records
 * every one of these had no cut: the rider climbed 0.1-3.7 m over the street's smear in the DTM.
 */
const COVERED_PASSAGES: readonly [string, LngLat[], LngLat, [LngLat, LngLat], number?][] = [
  ['ringdijk-cycle-underpass-under-rail', [[4.91571, 52.349392], [4.915576, 52.349335], [4.915443, 52.349279]], [-0.823, -0.568], [[4.9158426, 52.3494484], [4.9153102, 52.3492222]]],
  ['kamperfoelieweg-cycle-underpass', [[4.910848, 52.400553], [4.910704, 52.400548], [4.910561, 52.400544]], [-0.999, -0.048], [[4.9109909, 52.4005567], [4.9104174, 52.4005399]], 3.78],
  ['nieuwe-purmerweg-north-cycle-underpass', [[4.930014, 52.396056], [4.929957, 52.395998], [4.929899, 52.39594]], [-0.518, -0.855], [[4.9300708, 52.3961145], [4.9298422, 52.3958823]], -0.21],
  ['waddenweg-west-cycle-underpass', [[4.929939, 52.396328], [4.929866, 52.396358], [4.929794, 52.396389]], [-0.825, 0.566], [[4.930012, 52.396297], [4.9297207, 52.3964199]], -0.27],
  ['nieuwe-purmerweg-south-cycle-underpass', [[4.933729, 52.39453], [4.933763, 52.394565], [4.933798, 52.3946]], [0.519, 0.855], [[4.9336943, 52.3944955], [4.9338319, 52.3946347]], -0.22],
  ['het-breed-cycle-underpass', [[4.933366, 52.394954], [4.933307, 52.394976], [4.933247, 52.394998]], [-0.854, 0.52], [[4.9334261, 52.3949313], [4.9331869, 52.3950209]], -0.79],
  ['waddenweg-east-cycle-underpass', [[4.931776, 52.397836], [4.931733, 52.397857], [4.931689, 52.397878]], [-0.792, 0.611], [[4.93182, 52.3978156], [4.9316452, 52.3978985]], -0.26],
  ['meteorenweg-under-cornelis-douwesweg', [[4.889967, 52.408124], [4.89002, 52.408164], [4.890072, 52.408205]], [0.619, 0.785], [[4.889915, 52.4080828], [4.8901246, 52.4082462]], 1.97],
  ['de-groene-zoom-under-europaboulevard', [[4.89175, 52.337792], [4.89188, 52.337786], [4.89201, 52.337781]], [0.998, -0.069], [[4.8916196, 52.3377972], [4.8921398, 52.337775]], 3.33],
  ['parnassusweg-cycle-underpass', [[4.868329, 52.340866], [4.868413, 52.340869], [4.868498, 52.340872]], [0.998, 0.059], [[4.8682447, 52.3408628], [4.8685823, 52.3408751]], 3.54],
  ['merkelbachsingel-under-ijdoornlaan', [[4.930122, 52.403594], [4.930148, 52.403641], [4.930175, 52.403688]], [0.326, 0.945], [[4.9300958, 52.4035466], [4.9302012, 52.4037347]], 0.08],
  ['kruislaan-under-gooiseweg', [[4.932557, 52.343053], [4.932625, 52.343091], [4.932694, 52.343129]], [0.745, 0.668], [[4.9324884, 52.3430155], [4.9327621, 52.3431664]], -1.56],
  ['slufter-under-ijdoornlaan', [[4.943782, 52.39965], [4.943814, 52.399681], [4.943847, 52.399711]], [0.55, 0.835], [[4.9437496, 52.3996201], [4.943879, 52.399741]], -0.29],
  ['christoffel-plantijnpad-under-cornelis-lelylaan', [[4.818943, 52.357839], [4.818948, 52.357729], [4.818954, 52.35762]], [0.03, -1.0], [[4.8189378, 52.3579488], [4.8189589, 52.35751]], 2.73],
  ['tunnel-molenaarsweg', [[4.88532, 52.421218], [4.885306, 52.42126], [4.885291, 52.421302]], [-0.209, 0.978], [[4.8853349, 52.4211757], [4.8852766, 52.4213438]], 3.34],
  ['cornelis-lelylaan-west-foot-underpass', [[4.81834, 52.3576], [4.818336, 52.357711], [4.818333, 52.357822]], [-0.021, 1.0], [[4.8183441, 52.3574891], [4.8183288, 52.3579323]], 2.64],
  ['weerslootpad-under-a10-oost', [[4.969109, 52.387092], [4.969261, 52.387127], [4.969412, 52.387163]], [0.935, 0.355], [[4.9689577, 52.3870563], [4.969564, 52.387198]], 2.42],
  ['waterhoenpad-under-gooiseweg', [[4.953886, 52.327263], [4.953977, 52.327293], [4.954067, 52.327323]], [0.88, 0.476], [[4.9537958, 52.3272329], [4.9541579, 52.3273533]], 2.96],
  ['dennenrodepad-under-daalwijkdreef', [[4.951939, 52.322141], [4.95198, 52.322104], [4.952021, 52.322066]], [0.56, -0.828], [[4.9518976, 52.3221785], [4.9520623, 52.3220287]], 1.62],
  ['abcouderpad-under-burgemeester-stramanweg', [[4.949207, 52.316772], [4.949235, 52.316743], [4.949262, 52.316714]], [0.499, -0.867], [[4.9491797, 52.3168018], [4.9492897, 52.3166842]], 1.9],
  ['bijlmerdreef-foot-underpass', [[4.95999, 52.317927], [4.959958, 52.317963], [4.959926, 52.317998]], [-0.482, 0.876], [[4.9600222, 52.3178914], [4.9598945, 52.318034]], 0.81],
  ['hoekenrodepad-under-hoogoorddreef', [[4.950037, 52.31162], [4.949999, 52.311659], [4.949961, 52.311697]], [-0.515, 0.857], [[4.950075, 52.311581], [4.9499236, 52.3117361]], 0.8],
  ['gulden-kruispad-under-foppingadreef', [[4.950737, 52.311528], [4.950801, 52.311549], [4.950866, 52.311571]], [0.879, 0.476], [[4.950672, 52.311506], [4.9509304, 52.3115921]], 0.79],
];

function coveredPassageSites(): TunnelSite[] {
  return COVERED_PASSAGES.map(([id, at, along, portals, streetNAP]) => ({
    id: `covered-${id}`,
    label: `Covered passage ${id} (data/crossings/covered.json)`,
    at: at[1],
    expect: { kind: 'slot', rideMaxClimbM: 0.5, ride: portals, covered: { at, along, across: [-along[1], along[0]] as LngLat, portals, streetNAP, lidClear: true } },
  }));
}

export const TUNNEL_SITES: readonly TunnelSite[] = [
  {
    id: 'ij-tunnel-south-ramp',
    label: 'IJ-tunnel south ramp from Prins Hendrikkade / Foeliestraat up to the portal under NEMO (user report 2026-10-30: read as a street to ride)',
    at: [4.91165, 52.37250],
    expect: { kind: 'ramp', motor: true, minWallM: 1, portalNear: [4.91235, 52.37360], groundIntact: [[4.91240, 52.37400], [4.91225, 52.37440]] },
  },
  {
    id: 'ij-tunnel-median-wedge',
    label: 'IJ-tunnel south ramp: the median wedge between the inner carriageways lies in the trench (round 2, 2026-10-30: drew a ridge at the wall top)',
    at: [4.91166, 52.37264],
    expect: { groundAtFloor: [[4.91166, 52.37264], [4.91162, 52.37265]] },
  },
  {
    id: 'ij-tunnel-median-wedge-north',
    label: 'IJ-tunnel south ramp: the 12-14 m flat verge where the inner carriageways part toward the portal drew as pale land on the floor (round 4: merges up to 20 m when flat, draws as grass)',
    at: [4.91219, 52.3733],
    expect: { grassAt: [[4.91219, 52.3733], [4.91216, 52.37320]] },
  },
  {
    id: 'ij-tunnel-junction-cover',
    label: 'IJ-tunnel under the Prins Hendrikkade junction (Rapenburg user shot 2026-11-08, #269): 10 m past the west ramp\'s mouths, by its red fietspad, the street over the 47 m covered span; the DTM drops the deck and the ground sagged 2-3 m into pale sheets past the 6 m lid',
    at: [4.91085, 52.37155],
    expect: { groundOverCover: [[4.91085, 52.37155], [4.91097, 52.37150]] },
  },
  {
    id: 'ij-tunnel-west-ramp-bank',
    label: 'IJ-tunnel west ramp (way 7371028, s28-s88, #270): the east bank\'s DTM rise spans 9.0 m where WALL_SPAN_M\'s limit, shrinking with the depth, drops under it, so 24 stations had no wall, the ramp split in two and the street draped into the trench at both run ends (43 steep sheet tris / 9.6 m²)',
    at: [4.911652, 52.372202],
    expect: { kind: 'ramp', motor: true, minWallM: 2, wallBand: { line: [[4.91148, 52.372015], [4.911523, 52.372061], [4.911566, 52.372107], [4.911609, 52.372154], [4.911652, 52.372202], [4.911693, 52.372252], [4.911735, 52.372302], [4.911774, 52.372354], [4.911812, 52.372406], [4.911849, 52.372458], [4.911859, 52.372475]], side: 'R', reachM: 12 } },
  },
  {
    id: 'piet-heintunnel-east-south',
    label: 'Piet Heintunnel east ramp, south carriageway (way 895958377): a 0.5 m island 4-8 m out hid the 8 m wall at 14-18 m (round 3)',
    at: [4.95889, 52.37275],
    expect: { kind: 'ramp', motor: true, minWallM: 2, portalNear: [4.95799, 52.37295] },
  },
  {
    id: 'michiel-de-ruijtertunnel-west-cover',
    label: 'Michiel de Ruijtertunnel west: the ramp is cut up to the IJsei bus-station deck (round 3). No mouth, by evidence (round 4): the road runs on near grade (+0.3 m over 40 m in the DTM) under the elevated bus deck (OSM busway bridges 67498391/143163511/312969436, layer 1, no placed deck) and the station hall; the panorama shows no headwall, the station structure is the cover',
    at: [4.89820, 52.38057],
    expect: { kind: 'ramp', motor: true },
  },
  {
    id: 'westerpark-path-rail-embankment',
    label: 'Westerpark: path at the foot of the rail embankment west of the cycle underpass (one-sided "wall": no cut)',
    at: [4.86400, 52.38940],
    expect: { noCut: true },
  },
  {
    id: 'westerpark-path-dike',
    label: 'Westerpark: park path beside the bank, 200-500 m from the underpass (way 61848368: no cut)',
    at: [4.86182, 52.38594],
    expect: { noCut: true },
  },
  {
    id: 'westerpark-path-east',
    label: 'Westerpark: path along the embankment east of the underpass (way 290027474: no cut)',
    at: [4.86622, 52.38885],
    expect: { noCut: true },
  },
  {
    id: 'piet-heintunnel-west',
    label: 'Piet Heintunnel west ramp at the Piet Heinkade',
    at: [4.93565, 52.37266],
    expect: { kind: 'ramp', motor: true, minWallM: 1, portalNear: [4.93641, 52.37260] },
  },
  {
    id: 'spaarndammertunnel-west',
    label: 'Spaarndammertunnel west ramp',
    at: [4.87445, 52.39304],
    expect: { kind: 'ramp', motor: true, minWallM: 1, portalNear: [4.87517, 52.39302] },
  },
  {
    // Feedback eaf0aa (2026-11-19): "tunnel entrance looks bad". OSM splits the westbound ramp (852161466 | 751641351)
    // 15 m short of the mouth; the covered-span search drew a second headwall and lid across the open trench there.
    id: 'spaarndammertunnel-mouth-eaf0aa',
    label: 'Spaarndammertunnel west mouth: one headwall at the portal, none over the open ramp at the way split',
    at: [4.87505, 52.39312],
    expect: { kind: 'ramp', motor: true, minWallM: 1, portalNear: [4.87516, 52.39307], noPortalAt: [[4.874938, 52.393116]] },
  },
  {
    id: 'michiel-de-ruijtertunnel-west',
    label: 'Michiel de Ruijtertunnel, west ramp on the IJ side of Centraal',
    at: [4.89811, 52.38060],
    expect: { kind: 'ramp', motor: true, minWallM: 1 },
  },
  {
    id: 'molukkenstraat-cycle-underpass',
    label: 'Molukkenstraat cycle underpass under the rail embankment (way 553770152)',
    at: [4.94032, 52.35678],
    expect: { kind: 'slot', floorBelowReliefM: 3, rideMaxClimbM: 0.5, ride: [[4.940098, 52.356571], [4.940553, 52.356983]] },
  },
  {
    id: 'wibautstraat-cycle-underpass',
    label: 'Wibautstraat cycle tunnel under the railway (way 174300938)',
    at: [4.91446, 52.35107],
    expect: { kind: 'slot', floorBelowReliefM: 2, rideMaxClimbM: 0.5, ride: [[4.914016, 52.351336], [4.914912, 52.350814]] },
  },
  {
    // Lane covered-passages 2026-12-18: the 85 m slot cut the A10 and ring-railway embankment open over the whole
    // underpass; the record overschiestraat-underpass (game.covered) keeps it over the 71 m roof.
    id: 'overschiestraat-underpass',
    label: 'Overschiestraat under the A10 Ringweg-West and ring-railway embankment (tertiary, way 7381205): a covered passage',
    at: [4.84100, 52.34335],
    expect: {
      kind: 'slot', floorBelowReliefM: 2, rideMaxClimbM: 0.5, ride: [[4.840462, 52.343347], [4.84153, 52.343354]],
      covered: { at: [[4.84075, 52.34335], [4.84100, 52.34335], [4.84125, 52.34335]], along: [1, 0], across: [0, 1], portals: [[4.84046, 52.34334], [4.84153, 52.34334]], lidClear: true },
    },
  },
  {
    // Lane ground-tunnel-joins 2026-12-17: the slot cut the Jan van Galenstraat embankment open over the whole 55 m
    // passage (street 0.54 NAP, embankment ~4.9); the crossing record jan-van-galenstraat-cycle-underpass covers it.
    id: 'cycleway-168978409',
    label: 'Cycle tunnel under the Jan van Galenstraat embankment east of the A10 West junction (way 168978409): a covered passage, not an open slot',
    at: [4.84316, 52.37219],
    expect: {
      kind: 'slot', floorBelowReliefM: 2, rideMaxClimbM: 0.5, ride: [[4.843142, 52.371923], [4.843171, 52.372459]],
      covered: { at: [[4.84315, 52.37205], [4.84316, 52.37219], [4.84317, 52.37235]], along: [0.03, 1], across: [1, -0.03], portals: [[4.8431435, 52.371941], [4.843171, 52.372462]], lidClear: true },
    },
  },
  {
    id: 'cuyperspassage',
    label: 'Cuyperspassage cycle tunnel under Centraal (way 313016874)',
    at: [4.89850, 52.37960],
    expect: { kind: 'slot', floorBelowReliefM: 2, rideMaxClimbM: 0.5, ride: [[4.898142, 52.379251], [4.899005, 52.380124]] },
  },
  {
    // Its foot side lies in the same bore, 0.13 m over the cycle path (David 2026-12-22: "broken pavement and a lot of walls").
    id: 'cuyperspassage-foot',
    label: 'Cuyperspassage, the raised foot side (way 382853417)',
    at: [4.89862, 52.37967],
    expect: { kind: 'slot', floorBelowReliefM: 2, rideMaxClimbM: 0.5, ride: [[4.898189, 52.379233], [4.899047, 52.380109]] },
  },
  {
    id: 'mauritskade-underpass',
    label: 'Mauritskade underpass (primary, way 26716654)',
    at: [4.90772, 52.35990],
    expect: { kind: 'ramp', motor: true, minWallM: 1, portalNear: [4.90823, 52.36015] },
  },
  ...coveredPassageSites(),
];
