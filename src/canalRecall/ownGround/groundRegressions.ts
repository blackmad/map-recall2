// Named ground-defect locations (lane G0 of the Ground v2 plan, 2026-11-10): the places the user's shots of build 93440cb
// showed torn, shard-ridden or wrongly walled ground. Positions are WGS84 on OSM ways the lane read from the published
// own-ground-osm-v1 cells (the way named is the one the position lies on). The audit (scripts/own-ground/audit-ground.ts)
// must rank every one of them in the top 50 of the city; G1 and G2 pin each in check-ground-cells.ts / check:tunnels.

export interface GroundSpot {
  id: string;
  /** What the user saw (plan table). */
  what: string;
  lng: number; lat: number;
  /** The own-ground cell (elevation-v1 key) of the position. */
  cell: string;
  /** The OSM way the position lies on, and the user's shot of it. */
  way: string;
}

export const GROUND_SPOTS: readonly GroundSpot[] = [
  { id: 'piet-kranenbergpad', what: 'ground torn into shards under the ring and Schiphol rail decks; the red cycle path smeared into wedges', lng: 4.85089, lat: 52.34442, cell: '-4_-3', way: 'Piet Kranenbergpad (cycleway)' },
  { id: 'amstelveenseweg-viaduct', what: 'shards remain under the viaduct', lng: 4.85748, lat: 52.3421, cell: '-3_-4', way: 'Amstelveenseweg (secondary, bridge)' },
  { id: 'schinkel-jachthavenweg', what: 'shards on the Schinkel bank; a sand field with a cycle path dead-ending in it', lng: 4.85369, lat: 52.33664, cell: '-4_-4', way: 'Jachthavenweg (residential)' },
  { id: 'overschiestraat', what: 'a black tunnel-portal box standing on grass; three overlapping slots (road, cycleway, footway)', lng: 4.841, lat: 52.34335, cell: '-4_-3', way: 'Overschiestraat (tertiary, tunnel)' },
  { id: 'sportparklaan', what: 'curved wall stubs and crumpled cutting slopes', lng: 4.83954, lat: 52.34395, cell: '-5_-3', way: 'Sportparklaan (unclassified)' },
  { id: 'anthony-fokkerweg', what: 'portal box and crumpled slopes beside the motorway cut', lng: 4.84208, lat: 52.3451, cell: '-4_-3', way: 'Anthony Fokkerweg (tertiary)' },
  { id: 'vlaardingenlaan-naaldwijkstraat', what: 'flat ground: scraps of asphalt, pavement and grass poking through each other', lng: 4.84598, lat: 52.34685, cell: '-4_-3', way: 'Vlaardingenlaan (tertiary) / Naaldwijkstraat (residential)' },
  { id: 'lelylaan-delflandlaan', what: 'the near ground is the far-distance texture and blurs when zoomed in (coverage, not shards)', lng: 4.84085, lat: 52.35716, cell: '-5_-2', way: 'Delflandlaan (pedestrian) by Cornelis Lelylaan (secondary)' },
  { id: 'radarweg-south-abutment', what: 'the road bridge over the Sloterdijk rail yard: the south abutment end of the Radarweg bridge way (a1 rails lane feedback #16; the deck saddle)', lng: 4.83455, lat: 52.38484, cell: '-5_1', way: 'Radarweg (tertiary, bridge, way 37833012, south end)' },
];

/** Radius around a spot over which the A/B sums its defects, metres. */
export const GROUND_SPOT_RADIUS_M = 150;

/**
 * Feedback ground places (lane 0-A ground-census, 2026-12-17): every open, in-progress or deferred ground, pavement or
 * viaduct note of the feedback queue (pulled 2026-12-17, 679 notes) as a named place, the note ids kept (8-character
 * prefixes). Positions are the note's view centre (`context.mapCenter`, about 20 m ahead of the rider), except
 * c57c04bc (an aerial view whose centre lies over the IJ: the rider's position). One place may cover several notes.
 *
 * Each place is an open defect: check-ground-spots.ts measures its shard area within `r` and fails only when it
 * grows past `shardM2` (its 2026-12-17 reading, + 5 %); a fix lowers `shardM2` to its new reading in the same commit.
 * The viaduct places are also rows of scripts/own-ground/viaduct-census.ts (docs/reports/ground-viaduct-baseline-20261217.md).
 */
export interface FeedbackGroundSpot {
  id: string;
  what: string;
  lng: number; lat: number;
  /** Window radius, metres. */
  r: number;
  /** What the notes are about: a viaduct or deck over land, a bridge over water (kit, railings, piers), pavement or road
   *  surface, rails, the ground itself, or the renderer (shadows). */
  kind: 'viaduct' | 'bridge' | 'pavement' | 'road' | 'rails' | 'ground' | 'render';
  /** Feedback note ids (prefixes). */
  notes: readonly string[];
  /** Which notes say what, where one place gathers different complaints. */
  parts?: readonly { notes: readonly string[]; what: string }[];
  /** Shard area within `r`, m2, measured 2026-12-17 on main 97a7731475 (the open defect's reading; the pin is this + 5 %).
   *  0 with `owner`: the shard reading does not express the defect and is not pinned. */
  shardM2: number;
  /** The defect is not a shard (a floating structure, a railing, rails, a plinth, a shadow): the check that should own
   *  its pin. check-ground-spots reports the place open and pins nothing for it; no measure is invented here. */
  owner?: string;
}

export const FEEDBACK_GROUND_SPOTS: readonly FeedbackGroundSpot[] = [
  // Haarlemmer Houttuinen: the Amsterdam–Haarlem rail viaduct over the street and the Eenhoornsluis (Brouwersgracht mouth).
  { id: 'haarlemmer-houttuinen-rail-viaduct', what: 'rail viaduct over Haarlemmer Houttuinen and the Eenhoornsluis: pavement crumpled up into the deck end, gaps and a floating grey strip in the deck overhead, a wall and see-through blue water under the viaduct where the street runs', lng: 4.8895, lat: 52.38255, r: 90, kind: 'viaduct', notes: ['ceee65cd', '895cd86f', '8dcca1ef', 'eae7797a', 'd78b9d53', 'b5131096', '9a94f2dd', '76b10d46', '1ac67000', '2726e964'],
    parts: [
      { notes: ['1ac67000', '8dcca1ef', '9a94f2dd', '76b10d46'], what: 'the Eenhoornsluis deck under the viaduct: renders as water ("why blue?"), a wall across the approach ("this is clearly wrong", "shouldn\'t be a wall here"), see-through ("why can I see through?")' },
      { notes: ['2726e964', '895cd86f'], what: 'the viaduct deck overhead: gaps between its strips ("gaps", "gaps in the viaduct above")' },
      { notes: ['b5131096'], what: 'a floating grey strip over the street' },
      { notes: ['ceee65cd', 'eae7797a', 'd78b9d53'], what: 'the pavement crumpled up into the deck end ("ground looks bad", "still broken terrain", "why still look bad")' },
    ], shardM2: 4930 },
  { id: 'tussen-de-bogen-viaduct', what: 'Tussen de Bogen under the same rail viaduct: water drawn under the arches and the deck overhead in strips with gaps', lng: 4.88572, lat: 52.38487, r: 80, kind: 'viaduct', notes: ['96773f34'], shardM2: 1092 },
  { id: 'buiten-oranjestraat-junction', what: 'Buiten Oranjestraat at the Haarlemmer Houttuinen: road and pavement overlapping and flashing at the junction', lng: 4.88738, lat: 52.38243, r: 50, kind: 'road', notes: ['9749f3b9', '7f9ec75c', 'd3d4d950'], shardM2: 345 },
  // A10 West / Jan van Galenstraat (Bos en Lommer, outside the ride-priority gebieden).
  { id: 'a10-west-jan-van-galenstraat', what: 'Jan van Galenstraat at the A10 West: the carriageway torn into steps and slabs where it passes the ring; "should there be a bridge?"', lng: 4.84251, lat: 52.37237, r: 120, kind: 'viaduct', notes: ['4b0c676d', 'beb400ef'], shardM2: 6635 },
  // David's ride 2026-12-17 on 4167d0c with ?dryWayDecks=registered (desktop, looking east along the cycle path under the
  // ring rail decks): the defect shows only with the registered decks, so check:viaducts owns its pin (the record's
  // edge faults, scripts/own-ground/check-viaducts.edges.json), not the shard reading here.
  { id: 'jan-van-galenstraat-ring-rail-edges', what: 'David ride 2026-12-17 Jan van Galenstraat edges: under the ring rail decks the paved abutment slope tears into interleaved paving and grass triangles, grass pokes through the paving between the piers, the cycle path\'s edge is notched, pale scratches on the grass embankment, the far deck sits on a sliver of wall', lng: 4.83341, lat: 52.37313, r: 80, kind: 'viaduct', notes: [], shardM2: 0, owner: 'check:viaducts edge faults (registered decks): the jan-van-galenstraat-ring-rail ceiling in scripts/own-ground/check-viaducts.edges.json' },
  { id: 'jan-tooropstraat-a10', what: 'Jan Tooropstraat beside the A10 West: the road over the ditch and the carriageway below the ring look broken', lng: 4.83765, lat: 52.37078, r: 100, kind: 'road', notes: ['3eaa1d60', 'da42e691'], shardM2: 2214 },
  { id: 'van-galenbuurt-footbridge', what: 'a footbridge over the park ditch off the Jan van Galenstraat: a slab of pavement standing proud of the path ("broken geometry")', lng: 4.85227, lat: 52.37365, r: 50, kind: 'pavement', notes: ['c972cefb'], shardM2: 1285 },
  // Broken pavement in the canal belt (2026-12-14 ride; "must fix city-wide"), mostly at bridge approaches.
  { id: 'herengracht-bridge-pavement', what: 'Herengracht by the Thorbecke statue: the pavement ramp onto the bridge breaks into a step', lng: 4.89575, lat: 52.36471, r: 40, kind: 'pavement', notes: ['107a2785'], shardM2: 401 },
  { id: 'prinsengracht-bridge-pavement', what: 'Prinsengracht at a bridge: broken pavement at the approach', lng: 4.888, lat: 52.36272, r: 40, kind: 'pavement', notes: ['01e0bffd'], shardM2: 543 },
  { id: 'koningsplein-pavement', what: 'Koningsplein / Herengracht: broken pavement where the bridge ramp meets the square', lng: 4.88828, lat: 52.36675, r: 40, kind: 'pavement', notes: ['7e17335c'], shardM2: 706 },
  { id: 'keizersgracht-bridge-pavement', what: 'Keizersgracht at a bridge: broken pavement at the approach', lng: 4.89623, lat: 52.36348, r: 40, kind: 'pavement', notes: ['8aaf01b7'], shardM2: 577 },
  { id: 'oost-indisch-huis-bridge', what: 'Kloveniersburgwal bridge to the Oost-Indisch Huis: the pavement steps on the bridge', lng: 4.89865, lat: 52.37103, r: 40, kind: 'pavement', notes: ['abbe7440'], shardM2: 421 },
  { id: 'oudezijds-voorburgwal-pavement', what: 'Oudezijds Voorburgwal: a slight break in the pavement', lng: 4.89781, lat: 52.37311, r: 40, kind: 'pavement', notes: ['dc7836ba'], shardM2: 277 },
  { id: 'warmoesstraat-road', what: 'Warmoesstraat: road texture problem', lng: 4.8965, lat: 52.37421, r: 40, kind: 'road', notes: ['66ca4509'], shardM2: 199 },
  { id: 'rozengracht-road', what: 'Rozengracht: the carriageway still broken into patches beside the cycle path', lng: 4.87445, lat: 52.37189, r: 50, kind: 'road', notes: ['0052abb2'], shardM2: 1182 },
  { id: 'museumstraat-ground', what: 'Museumstraat behind the Rijksmuseum: broken ground', lng: 4.87925, lat: 52.3586, r: 40, kind: 'ground', notes: ['9b6ab131'], shardM2: 298 },
  { id: 'rijksmuseum-passage', what: 'the cycle passage through the Rijksmuseum: texture tearing', lng: 4.88566, lat: 52.36029, r: 40, kind: 'ground', notes: ['4f960194'], shardM2: 512 },
  // Older notes still in progress.
  { id: 'houthavens-wiborgeiland', what: 'Houthavens (Wiborgeiland) from the air: ground torn along the quays; asked for an automated detector and fixer', lng: 4.88047, lat: 52.3953, r: 150, kind: 'ground', notes: ['c57c04bc'], shardM2: 2697 },
  { id: 'sloterdijk-radarweg-rails', what: 'Radarweg by Sloterdijk: heights and rails broken over the rail yard', lng: 4.8362, lat: 52.38864, r: 100, kind: 'rails', notes: ['bd03c59a'], shardM2: 5592 },
  { id: 'spaarndammerbuurt-rail-bridge', what: 'the rail bridge by the Spaarndammerbuurt: surface issues on the deck', lng: 4.85012, lat: 52.38874, r: 80, kind: 'viaduct', notes: ['3ddc4cbf'], shardM2: 1769 },
  { id: 'westerpark-rail-uncovering', what: 'rails west of the Westerpark: the track bed uncovers and covers as the rider passes', lng: 4.84144, lat: 52.3862, r: 80, kind: 'rails', notes: ['0664edc9'], shardM2: 1812 },
  // Other open ground notes of the queue.
  { id: 'spaarndammerstraat-mound', what: 'Spaarndammerstraat by the rail embankment: a grey and green mound of torn ground', lng: 4.88115, lat: 52.38683, r: 60, kind: 'ground', notes: ['1bf42726'], shardM2: 1817 },
  { id: 'ten-katestraat-sunken-slab', what: 'Ten Katestraat: a dark sunken slab in the pavement, black lines cutting through the market street', lng: 4.86653, lat: 52.36733, r: 50, kind: 'road', notes: ['a631e11d', '5ac45027'], shardM2: 195 },
  { id: 'bilderdijkstraat-black-slabs', what: 'Bilderdijkstraat: black slabs on the pavement', lng: 4.87212, lat: 52.36776, r: 40, kind: 'pavement', notes: ['33667bc3'], shardM2: 393 },
  { id: 'nicolaas-beetsstraat-lines', what: 'Nicolaas Beetsstraat: dark lines across the street surface', lng: 4.86544, lat: 52.36569, r: 40, kind: 'road', notes: ['17b8da22'], shardM2: 380 },
  { id: 'rembrandtplein-green-patches', what: 'Rembrandtplein: wiggly green patches across the square', lng: 4.89628, lat: 52.36622, r: 60, kind: 'ground', notes: ['53b04137'], shardM2: 1550 },
  { id: 'de-ruijterkade-west', what: 'De Ruijterkade west of Centraal: the whole area by the IJ tunnel ramps and the rail viaduct needs clean-up', lng: 4.89724, lat: 52.38092, r: 100, kind: 'ground', notes: ['f6a26c49'], shardM2: 4934 },
  { id: 'ijdok-texture-fighting', what: 'IJdok: texture fighting on the street between the blocks', lng: 4.89518, lat: 52.38399, r: 50, kind: 'ground', notes: ['fc427560'], shardM2: 289 },
  // Screenshot triage lane, 2026-12-17 (coordinates from the triage): bridges over water, rails, a plinth, a shadow.
  // Their defects are not shards: each names the check that should own its pin (`owner`), and nothing is pinned here.
  { id: 'jacob-van-lennepkade-bridge', what: 'bridge at the Jacob van Lennepkade: the grey deck floats above and overhangs the red arch, and stubs into the quay walls', lng: 4.86679, lat: 52.36388, r: 40, kind: 'bridge', notes: ['fd835ca9'], shardM2: 0, owner: 'bridge kit: deck top against the arch and the quay (bridge-census.ts floating ends, bridge-feedback-pins.ts survey caps)' },
  { id: 'trapjesbrug-lijnbaansgracht', what: 'Lijnbaansgracht at the Trapjesbrug: a water gap between the quay wall and the bridge ramp; a grey diagonal seam across the brick deck', lng: 4.87766, lat: 52.37525, r: 40, kind: 'bridge', notes: ['3522b91a', '70271a7e'], parts: [{ notes: ['3522b91a'], what: 'water gap between the quay wall and the bridge ramp' }, { notes: ['70271a7e'], what: 'grey diagonal seam across the brick deck' }], shardM2: 0, owner: 'bridge opening and quay faces (bridge-feedback-pins.ts wetFaces / the bilderdijkgracht quay pin) and the deck top material (coveredTop)' },
  { id: 'bullebakssluis-bloemgracht', what: 'Bullebakssluis over the Bloemgracht: a dark slot between the parapet and the quay', lng: 4.87686, lat: 52.37386, r: 40, kind: 'bridge', notes: ['d569ddf6'], shardM2: 0, owner: 'bridge kit parapet against the quay face (bridge-feedback-pins.ts)' },
  { id: 'rosa-overbeekbrug', what: 'Rosa Overbeekbrug: the railing runs diagonally out over the water, with a gap at the stone end', lng: 4.87951, lat: 52.3744, r: 40, kind: 'bridge', notes: ['f13db3ca'], shardM2: 0, owner: 'railing runs (audit-bridge-railings.ts, npm run check:bridge-railings)' },
  { id: 'wiborgeiland-truss-bridge', what: 'Wiborgeiland / Barentszstraat: the steel truss deck floats high over the far bank', lng: 4.87854, lat: 52.39442, r: 60, kind: 'bridge', notes: ['e9b18f19'], shardM2: 0, owner: 'deck ends meeting the bank (bridge-census.ts floating ends, probe-deck-ends.ts)' },
  { id: 'blauwbrug-amstel-lattice', what: 'Amstel near the Blauwbrug: a white beam lattice floats over the cycle path', lng: 4.90192, lat: 52.36584, r: 40, kind: 'bridge', notes: ['38c3e49c'], shardM2: 0, owner: 'bridge structure placement (bridge kit; the movable-frame and bespoke-bridge pins)' },
  { id: 'hogesluis-amstel-pier', what: 'Amstel near the Hogesluis: a grey outline and a lone plank in the river, a pier footprint without its deck', lng: 4.90466, lat: 52.36068, r: 50, kind: 'bridge', notes: ['55185e2d'], shardM2: 0, owner: 'piers over the water (piers.ts, piers.test.ts)' },
  { id: 'van-diemenstraat-plinth', what: 'Van Diemenstraat: the pavement stands above the plinth, the basement windows half buried', lng: 4.88743, lat: 52.39036, r: 30, kind: 'ground', notes: ['707193ab'], shardM2: 0, owner: 'ground over a building base (reliefRegressions.ts PENDING_BASE_SPOTS, check-ground-cells.ts)' },
  { id: 'frederik-hendrikplantsoen-rails', what: 'Frederik Hendrikplantsoen: tram rails stop dead in the asphalt', lng: 4.8758, lat: 52.37891, r: 40, kind: 'rails', notes: ['e60afc55'], shardM2: 0, owner: 'tram rail ends and joins (npm run check:rail-joins, railRegressions.ts)' },
  { id: 'kinkerstraat-bridge-rails', what: 'Kinkerstraat bridge: dozens of tram rails criss-cross the deck', lng: 4.87078, lat: 52.36684, r: 40, kind: 'rails', notes: ['df3df7f5'], shardM2: 0, owner: 'tram rails on the street and deck (npm run check:rail-street, railCentre.ts)' },
  { id: 'brederodestraat-klinker', what: 'Brederodestraat: multicoloured herringbone klinker (a style question, low priority)', lng: 4.86706, lat: 52.36196, r: 40, kind: 'road', notes: ['3802ecd9'], shardM2: 0, owner: 'road surface material and pattern (roadSurfaces.ts; a look question, not a defect measure)' },
  { id: 'nieuwe-hoogstraat-shadow', what: 'Nieuwe Hoogstraat: shadow acne on the kerb crawls as the rider moves', lng: 4.9006, lat: 52.37051, r: 30, kind: 'render', notes: ['4d29f506'], shardM2: 0, owner: 'renderer shadow bias (a browser frame check; not the ground mesh)' },
];
