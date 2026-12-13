// The pinned poses of the frame-count gate (perf end-game lane 1, 2026-11-28; plan §3), from scripts/world/abSpots.ts
// plus the belt ride's 24 / 36 / 48 s poses (scripts/perf/layer-tris.mjs: Waag -> Westerkerk on rails at 9 m/s, so
// 216 / 324 / 432 m of rails). Every pose is a held camera, so a pose is the same frame on every load:
//   chase   camera centre + zoom + bearing at the chase pitch (vm.pitchForViewMode('chase'));
//   pitched camera centre + zoom + bearing + pitch;
//   eye     an eye (lng, lat, metres over the ground) looking `bearing` at `pitch` (s3-slab-user's fitted pose).
// `rider` is where the ride spawns (`#race=`): the detail rings follow the rider, so it is part of the pose. The aerial
// poses keep the rider at the Free Ride start, as in the user's shots (abSpots.ts AERIAL_USER_SPOTS). `face` is the
// race's finish (the `#race=` hash's third point): the game spawns no rider when the finish is the start or a few
// metres from it (measured 2026-11-28: belt and aerial-marineterrein never spawned), so those poses name a real
// destination instead (the belt route's Westerkerk; the Waag for the Free Ride start).
import { AB_SPOTS, AERIAL_USER_SPOTS, SWAP_SPOTS } from '../world/abSpots';
import { FPS_EYE_HEIGHT_M, FPS_LOOK_DOWN_DEG } from '../../src/canalRecall/engine/fpsCamera';

export type LngLat = readonly [number, number];
export type FramePose =
  | { name: string; kind: 'chase'; rider: LngLat; face: LngLat; center: LngLat; zoom: number; bearing: number }
  | { name: string; kind: 'pitched'; rider: LngLat; face: LngLat; center: LngLat; zoom: number; bearing: number; pitch: number }
  | { name: string; kind: 'eye'; rider: LngLat; face: LngLat; eye: readonly [number, number, number]; bearing: number; pitch: number };

/** Degrees clockwise from north, from `at` to `face` (world-v1-ab.spec.ts bearingOf). */
export const bearingOf = (at: LngLat, face: LngLat) => Math.atan2((face[0] - at[0]) * Math.cos(at[1] * Math.PI / 180), face[1] - at[1]) * 180 / Math.PI;

const swap = (n: string) => SWAP_SPOTS.find(s => s.name === n)!;
const ab = (n: string) => AB_SPOTS.find(s => s.name === n)!;
const aerial = (n: string) => AERIAL_USER_SPOTS.find(s => s.name === n)! as { name: string; centre: readonly [number, number]; zoom: number; pitch: number; bearing: number };
/** Free Ride start (the rider in every aerial-*-user shot): the Marineterrein, Nieuwe Vaart. */
const FREE_RIDE_START: LngLat = [4.9105, 52.3722];
/** world-v1-ab.spec.ts FIXED_ZOOM: the AB spots' held zoom. */
const AB_ZOOM = 17.5;
/** Race finishes for poses whose camera sits on the rider: the belt route's destination, and the Waag. */
const WESTERKERK: LngLat = [4.8843, 52.3746], WAAG: LngLat = [4.9000, 52.3719];

/**
 * The belt ride's chase camera at 216 / 324 / 432 m of rails from the Waag towards the Westerkerk, read from the game
 * (rider parked on the rail point, chase camera settled 6 s; artifacts/perf-gates/belt-calib.mjs, 2026-11-28, main
 * eb7e2b0570, 1440 x 900): the camera centre, zoom and bearing the ride's pose had, held from then on.
 */
const BELT: Record<string, { rider: LngLat; center: LngLat; zoom: number; bearing: number; pitch: number }> = {
  'belt-24s': { rider: [4.897715, 52.372141], center: [4.897535, 52.371981], zoom: 17.98, bearing: -145.6, pitch: 60 },
  'belt-36s': { rider: [4.896758, 52.371542], center: [4.896479, 52.371636], zoom: 17.98, bearing: -61.1, pitch: 60 },
  'belt-48s': { rider: [4.895374, 52.372018], center: [4.895095, 52.372112], zoom: 17.98, bearing: -61.1, pitch: 60 },
};

function swapPose(n: 'westerkerk' | 'nassaukade' | 's1-hoftuin' | 's3-slab-user'): FramePose {
  const s: any = swap(n);
  if (s.eye) return { name: n, kind: 'eye', rider: s.rider, face: s.face, eye: s.eye, bearing: s.bearing, pitch: s.pitch };
  if (s.pitch == null) return { name: n, kind: 'chase', rider: s.rider, face: s.face, center: s.camera, zoom: s.zoom, bearing: s.bearing };
  return { name: n, kind: 'pitched', rider: s.rider, face: s.face, center: s.camera, zoom: s.zoom, bearing: s.bearing, pitch: s.pitch };
}
function abPose(n: 'bloemgracht-80' | 'ijburg-edge'): FramePose {
  const s = ab(n);
  return { name: n, kind: 'chase', rider: s.at, face: s.face, center: s.at, zoom: AB_ZOOM, bearing: bearingOf(s.at, s.face) };
}
function aerialPose(n: string): FramePose {
  const s = aerial(n);
  const far = Math.hypot((s.centre[0] - FREE_RIDE_START[0]) * 68_000, (s.centre[1] - FREE_RIDE_START[1]) * 111_000) > 300;
  return { name: n, kind: 'pitched', rider: FREE_RIDE_START, face: far ? s.centre : WAAG, center: s.centre, zoom: s.zoom, bearing: s.bearing, pitch: s.pitch };
}
function beltPose(n: string): FramePose {
  const b = BELT[n];
  return { name: n, kind: 'pitched', rider: b.rider, face: WESTERKERK, center: b.center, zoom: b.zoom, bearing: b.bearing, pitch: b.pitch };
}

export const FRAME_POSES: readonly FramePose[] = [
  swapPose('westerkerk'), swapPose('nassaukade'), abPose('bloemgracht-80'), swapPose('s1-hoftuin'), swapPose('s3-slab-user'), abPose('ijburg-edge'),
  beltPose('belt-24s'), beltPose('belt-36s'), beltPose('belt-48s'),
  aerialPose('aerial-marineterrein-user'), aerialPose('aerial-singelgracht-user'), aerialPose('aerial-science-park-user'), aerialPose('aerial-nieuwmarkt-user'),
];

/**
 * Street-depth poses (lane depth-poses, 2026-12-11; docs/handoffs/depth-and-row-colour-plan-20261211.md Step 0): David's
 * first-person frames on Brederodestraat (Oud-West) looking west-south-west, at nos. 25 and 67. The rider stands at
 * `at`, heading `headingDeg`, with the game's own first-person lens (engine/fpsCamera.ts: eye 1.8 m, 65 deg vertical,
 * 5 deg look-down, so pitch 85). They are NOT in FRAME_POSES: that list is the frame-count gate's, and
 * tests/perf/frame-budget.json must hold exactly one entry per pose in it (frameBudgetGate.test.ts), which needs a
 * measured baseline from a quiet machine. Specs that want them import DEPTH_POSES (tests/e2e/street-depth.spec.ts).
 * Reference image: the city panorama nearest the pose (scripts/look/street-depth-pano.ts), open data only.
 */
export const DEPTH_POSE_DEFS = [
  { name: 'brederode-25-wsw', at: [4.86645, 52.36180] as LngLat, headingDeg: 254 },
  { name: 'brederode-67-wsw', at: [4.86456, 52.36133] as LngLat, headingDeg: 249 },
  { name: 'nassaukade-506-row', at: [4.874102, 52.37185] as LngLat, headingDeg: 352 },
  { name: 'canal-front-row', at: [4.881973, 52.374896] as LngLat, headingDeg: 250 },
  { name: 'postwar-row', at: [4.833002, 52.379227] as LngLat, headingDeg: 284 },
  { name: 'kinkerstraat-1903', at: [4.861591, 52.364566] as LngLat, headingDeg: 249 },
  { name: 'rozengracht-mixed', at: [4.881588, 52.373604] as LngLat, headingDeg: 68 },
  // Lane C (c19 windows): David's note's map centre looking across the square (the glass lane's `lennep-flat-windows`
  // is the shared one), and Eerste Helmersstraat 23-57 (1889) as a second 1870-1914 street.
  { name: 'c19-lennep-note', at: [4.868284, 52.364957] as LngLat, headingDeg: 225 },
  { name: 'c19-helmers-23-sw', at: [4.876281, 52.36379] as LngLat, headingDeg: 225 },
  // Contact-shade lane: projecting balcony slabs and door canopies seen along the wall (shade under parts).
  { name: 'balcony-slabs-nnw', at: [4.85080, 52.37715] as LngLat, headingDeg: 342 },
  // Lane F (wall mesh defects): David's three notes of 2026-12-11, the rider's pose as the note recorded it (context.player
  // through the note's map centre, scripts/feedback/note-pose-shots.mjs).
  { name: 'note-787e77e4-slant', at: [4.874116, 52.363237] as LngLat, headingDeg: 327 },
  { name: 'note-374b9ece-gap', at: [4.873585, 52.363137] as LngLat, headingDeg: 177 },
  { name: 'note-4bc14dee-line', at: [4.872039, 52.361961] as LngLat, headingDeg: 13 },
  // Lane F after-frames (round 2, uv follows the drape): the deepest drape in the census (0363100012233307, 3.1 m) and a
  // typical 1 m dike house (0363100012148501), each 12-14 m out facing its most-draped wall; Eerste Helmersstraat 174
  // (Mr Gyoza, 0363100012160800) 24 m across the street, and 26 m along it, so its top storey and crown are in frame.
  { name: 'drape-worst-233307', at: [4.860527, 52.410933] as LngLat, headingDeg: 30 },
  { name: 'drape-dike-148501', at: [4.826289, 52.373607] as LngLat, headingDeg: 90 },
  { name: 'eaves-helmers-174', at: [4.864861, 52.361048] as LngLat, headingDeg: 68 },
  { name: 'eaves-helmers-174-along', at: [4.864952, 52.361324] as LngLat, headingDeg: 143 },
  // Wall-surface lane (blank walls): rider notes 2a163e97 (Kwakersstraat, OSM w449011930, 2018, drawn as pale render; the
  // panorama shows red-brown brick over grey stone piers) and 4c7e50dc (Overtoom 283, Reade, the large-recipe GLB with
  // scattered windows). The riders stand at the city panorama's camera, facing the front.
  { name: 'wall-kwakers-2a163e97', at: [4.869074, 52.368441] as LngLat, headingDeg: 167 },
  { name: 'wall-reade-4c7e50dc', at: [4.866739, 52.360504] as LngLat, headingDeg: 160 },
  // Lane E: the largest painted-majority post-war pool (Van Tijenbuurt FB05, 1957 brick row, pand 0363100012082691), and a
  // measured render front that keeps its finish (pand 0363100012148253, 1951).
  { name: 'wall-vantijen-pool-082691', at: [4.79609, 52.37924] as LngLat, headingDeg: 187 },
  { name: 'wall-own-render-148253', at: [4.840729, 52.38331] as LngLat, headingDeg: 176 },
  // Lane E: a front that stays smooth with the finish rule (own measured, pand 0363100012131851, 1993), 9 m away: the mottle.
  { name: 'wall-mottle-131851', at: [4.906588, 52.402341] as LngLat, headingDeg: 312 },
  // Lane E: painted canal-belt fronts on the c19/canal smooth cell (stucco mottle; the finish rule does not touch them).
  { name: 'wall-stucco-156636', at: [4.889424, 52.355709] as LngLat, headingDeg: 193 },
  { name: 'wall-stucco-179904', at: [4.891995, 52.360806] as LngLat, headingDeg: 257 },
  // Run-colour pilot (2026-12-12): first-person poses at leaf-off sphere panoramas, rows read from the city panoramas.
  { name: 'bellamy-run-colour-wsw', at: [4.865576, 52.366974] as LngLat, headingDeg: 247 },
  { name: 'jph-run-colour-nnw', at: [4.864647, 52.361573] as LngLat, headingDeg: 339 },
  { name: 'reyer-anslo-run-colour-nnw', at: [4.860524, 52.358081] as LngLat, headingDeg: 338 }, // Reyer Anslostraat: 1qvs93s, 12p6zbh, 1pwgrih
  { name: 'nicolaas-maes-run-colour-wsw', at: [4.877694, 52.354031] as LngLat, headingDeg: 250 }, // Nicolaas Maesstraat: wbf07, huhf5j, 995kex
  { name: 'kanaal-run-colour-ene', at: [4.858198, 52.360911] as LngLat, headingDeg: 68 }, // Kanaalstraat: 1uae2x7, 1uuc6qe, 13c97tj
  { name: 'hacquart-run-colour-ene', at: [4.873135, 52.352648] as LngLat, headingDeg: 72 }, // Hacquartstraat: 5aoqo3, 10u8yf2, 3da7pu
  { name: 'van-eeghen-run-colour-ene', at: [4.876065, 52.358142] as LngLat, headingDeg: 67 }, // Van Eeghenstraat: 69roa0, 1an9ytd, 1n7bt1s
  { name: 'jvlennep-run-colour-ene', at: [4.874735, 52.366683] as LngLat, headingDeg: 66 }, // Jacob van Lennepstraat: 59i6mv, aucmc2, 1dz5fde
  // Wall-finish flag (?wallSurface=1), Slotermeer tile 8411/5383: riders at city panorama cameras facing the clusters where
  // the finish flips, two to brick (near-white smooth walls, 1954) and two to smooth (runs measured as painted, 1953-54).
  { name: 'wall-tobrick-067272', at: [4.820318, 52.376982] as LngLat, headingDeg: 189 },
  { name: 'wall-tobrick-064476', at: [4.822001, 52.376353] as LngLat, headingDeg: 192 },
  { name: 'wall-tosmooth-063906', at: [4.816142, 52.382737] as LngLat, headingDeg: 264 },
  { name: 'wall-tosmooth-069165', at: [4.832301, 52.381117] as LngLat, headingDeg: 284 },
  // Lane E round 10: fronts the flag visibly changes on the generic route (not under a model): two to brick, one to smooth.
  { name: 'wall-r10-tobrick-2094946', at: [4.817754, 52.349035] as LngLat, headingDeg: 8 },
  { name: 'wall-r10-tobrick-2123867', at: [4.851563, 52.379463] as LngLat, headingDeg: 284 },
  { name: 'wall-r10-tosmooth-2130323', at: [4.86181, 52.327182] as LngLat, headingDeg: 269 },
  // Lane A2 (`?runDesign`): riders at the nearest city panorama camera looking ~30 m along the run, roofline in frame.
  // Brederodestraat 32-60 (run 22tm8n), the Javastraat pin (1942hpt), and three runs with mixed storey counts (tile 8413/5385).
  { name: 'run-design-brederode-32-60', at: [4.865936, 52.361668] as LngLat, headingDeg: 283 },
  { name: 'run-design-javastraat-1942hpt', at: [4.933333, 52.363663] as LngLat, headingDeg: 227 },
  { name: 'run-design-mixed-1vl66oa', at: [4.876087, 52.356183] as LngLat, headingDeg: 212 },
  { name: 'run-design-mixed-2zqsw7', at: [4.876174, 52.356804] as LngLat, headingDeg: 221 },
  { name: 'run-design-mixed-4prmi', at: [4.876433, 52.357593] as LngLat, headingDeg: 97 },
  // Blank-walls lane (2026-12-12): rider notes at the riders' own poses. 3589e9d3, ground-floor grilles on Bilderdijkstraat
  // (0363100012167421, c19:8 cells); eb79eb08, the blank side return over the cafe at bilder-133467 (block-face chunk,
  // painted by `?chunkReturns`); 426e6067, a bare 11.9 m2 box (0363100100092454, under the 14 m2 facade floor).
  { name: 'grille-bilder-3589e9d3', at: [4.872499, 52.36203] as LngLat, headingDeg: 349 },
  { name: 'return-bilder-133467-eb79eb08', at: [4.871962, 52.367424] as LngLat, headingDeg: 90 },
  { name: 'bare-box-092454-426e6067', at: [4.860682, 52.357866] as LngLat, headingDeg: 31 },
  // Returns re-export (lane face-returns-export, 2026-12-12): the two installed faces with the most painted return, each
  // rider 12 m along and 10-12 m out from the return's BAG edge, facing its middle. Hudsonhof: evertsen-91-135's
  // 26 m return on pand 0363100012085815; Willemsparkweg: baerle-32-50's 28 m return on 0363100012237282.
  { name: 'return-evertsen-085815-hudsonhof', at: [4.852096, 52.370084] as LngLat, headingDeg: 125 },
  { name: 'return-baerle-237282-willemspark', at: [4.878316, 52.358064] as LngLat, headingDeg: 292 },
  // `?curvedFronts` (lane blank-walls, 2026-12-12): street-facing curves whose narrow facets get their windows back: a
  // rounded shop corner (Alexander Boersstraat, 0363100012237084), bays on Oranje Nassaulaan (0363100012105700) and a long
  // bent front on Amstelveenseweg (0363100012103370), each 15-18 m back on the road, looking at the curve.
 { name: 'curved-front-237084', at: [4.877443, 52.358511] as LngLat, headingDeg: 292 },
 { name: 'curved-front-105700', at: [4.856253, 52.354535] as LngLat, headingDeg: 209 },
 { name: 'curved-front-103370', at: [4.856873, 52.351079] as LngLat, headingDeg: 255 },
  // `?flatRoofs` (lane blank-walls, 2026-12-12): mapped flat roofs the dice used to pitch. David's note 14061b55 (Overtoom
  // 0363100012062028, an 18.2 m flat block drawn as an 11.7 m wall under a school roof), at the note's rider and heading;
  // three of the twelve read flat pands (panoramas: really flat) from 43-46 m along their street, where the roofline shows.
 { name: 'flat-roof-overtoom-14061b55', at: [4.85689, 52.358193] as LngLat, headingDeg: 216 },
 { name: 'flat-roof-109385', at: [4.858351, 52.366006] as LngLat, headingDeg: 337 },
 { name: 'flat-roof-116316', at: [4.860539, 52.368723] as LngLat, headingDeg: 190 },
 { name: 'flat-roof-114520', at: [4.860938, 52.366432] as LngLat, headingDeg: 341 },
  // `?annexes` (lane blank-walls, 2026-12-12; with bare-box-092454-426e6067): linked annexes facing a street, a low
  // garden annex against its house on Lijnbaansgracht (0363100012168437) and one on Valeriusplein (0363100012228520,
  // a HouseSpec host).
 { name: 'annex-168437', at: [4.87712, 52.374209] as LngLat, headingDeg: 284 },
 { name: 'annex-228520', at: [4.864566, 52.35229] as LngLat, headingDeg: 114 },
  // `?narrowFacetWindows` (lane blank-walls, 2026-12-12 pass 4): narrow facets windowlessFacet blanked upstairs that draw
  // one squeezed window with the flag, each seen from the street 18 m off: Geuzenkade bays (0363100012146821 and its
  // row, school cells), Derde Helmersstraat (0363100012156087, c19:7), Emmalaan (0363100012107090, c19:5).
 { name: 'narrow-facet-146821', at: [4.866271, 52.372271] as LngLat, headingDeg: 344 },
 { name: 'narrow-facet-156087', at: [4.875822, 52.364873] as LngLat, headingDeg: 44 },
 { name: 'narrow-facet-107090', at: [4.862022, 52.35533] as LngLat, headingDeg: 111 },
  // Rider note 31ab9a46 (2026-12-11, "grates offset from windows", by the Swapfiets shop): the rider's own pose, from the
  // note's player position and angle. Fixed in code by the run grid for extras; this pose is for the frame that closes it.
 { name: 'grates-swapfiets-31ab9a46', at: [4.870439, 52.370257] as LngLat, headingDeg: 89 },
  // Block-face returns with the front's own window (lane blank-walls pass 4, job C; re-pinned by lane return-ground round
  // 2): the pass-4 rider stood about 5 m inside pand 0363100012070651. Now on Hudsonhof, at panorama
  // TMX7316010203-002638_pano_0007_000010's spot, 8 m out from the middle of evertsen-91-135's 26 m Hudsonhof return
  // (0363100012085815), facing it square-on (east-north-east); the frame-counts run at this pose shows the return-grid
  // material instances' draws and the program count. The 070651 Vespuccistraat return is return-ground-evertsen-070651.
 { name: 'return-grid-evertsen-91-135', at: [4.852169, 52.369991] as LngLat, headingDeg: 81 },
  // Return ground storeys (lane return-ground, 2026-12-12): residential returns that take their front's ground floor,
  // each rider about 9 m out and 2.4 m along from the return's middle, facing it: marnix-c 0363100012169033 (Nieuwe
  // Tuinstraat, window + door), lennepkade-1-17 0363100012236701 (De Genestetstraat, the cream rendered ground storey),
  // zaanhof-1-20 0363100012094000 (Zaanhof, window + door).
  // The 12.9 m Vespuccistraat return of 0363100012070651 (the pass-4 return-grid-evertsen-91-135 pose stood inside that
  // pand): from Vespuccistraat, 9 m out, facing it (west).
 { name: 'return-ground-evertsen-070651', at: [4.853818, 52.370404] as LngLat, headingDeg: 278 },
 { name: 'return-ground-marnix-169033', at: [4.877551, 52.376421] as LngLat, headingDeg: 36 },
 { name: 'return-ground-lennepkade-236701', at: [4.876121, 52.366067] as LngLat, headingDeg: 82 },
 { name: 'return-ground-zaanhof-094000', at: [4.872147, 52.392067] as LngLat, headingDeg: 173 },
  // Return upper storeys (lane return-ground round 53): two returns the panoramas show blank, from the panorama spots:
  // hooft-67-99 0363100012254583 (Honthorststraat, white render with two oculi; recording_2025-07-30_09-59-09_01366) and
  // marnix-124-138 0363100012174914 (Nieuwe Egelantiersstraat, a brick gable with anchors; b_20241217_0841_Track13_Sphere_00007).
 { name: 'return-upper-hooft-254583', at: [4.881196, 52.360218] as LngLat, headingDeg: 265 },
 { name: 'return-upper-marnix-174914', at: [4.876877, 52.375424] as LngLat, headingDeg: 39 },
  // Return wall colour (lane return-ground round 54): two returns whose measured colour already matched the row's, from
  // their panorama spots, held unchanged: zaanhof-125-134 0363100012109397 (Zaanhof, 2025_10_02_08_47_34_00488) and
  // evertsen-43-57 0363100012126620 (Marco Polostraat, b_20241206_0806_Track35_Sphere_00315).
 { name: 'return-wall-zaanhof-109397', at: [4.872140, 52.392088] as LngLat, headingDeg: 349 },
 { name: 'return-wall-evertsen-126620', at: [4.855407, 52.370746] as LngLat, headingDeg: 91 },
  // Lane party-seams (2026-12-12): David's notes at the riders' own poses (context.player through the note's map centre,
  // heading player.angle + 90). 65294b6d, the "striped gap" between Damstraat's croissant shop (0363100012167922) and its
  // north-west neighbour (167910); 12d40e24, the see-through slit between AH (0363100012164997) and Mendoza (169178): both a
  // 6.8 cm BAG edge at the seam that hid itself as a party wall (partySeams.ts). b9fa4591, the windowless red block
  // seen up Rokin (Industrieele Groote Club, 0363100012165129, a landmark); 7c214fe8, the tan wall on the Dam (Nieuwe Kerk).
 { name: 'seam-damstraat-65294b6d', at: [4.894761, 52.372222] as LngLat, headingDeg: 215 },
 { name: 'seam-ah-mendoza-12d40e24', at: [4.883912, 52.373966] as LngLat, headingDeg: 189 },
 { name: 'dam-blank-red-b9fa4591', at: [4.892908, 52.372013] as LngLat, headingDeg: 29 },
 { name: 'dam-nieuwe-kerk-wall-7c214fe8', at: [4.892131, 52.373418] as LngLat, headingDeg: 328 },
  // Lane windows-accents (2026-12-12): David's notes of the morning at the riders' own poses (context.player through the
  // note's map centre). 1038017a: H'ART (Amstelhof, 0363100012165553, bespoke GLB) on the right, glazing bars off their
  // panes; 742e70e9: Rokin west side across the road, a generic front with skewed bars and black wall anchors;
  // d0092e2e: the Rokin corner block (0363100012175309, described) with cream bands and a sandstone corner block.
 { name: 'note-1038017a-hart-bars', at: [4.902092, 52.365619] as LngLat, headingDeg: 343 },
 { name: 'note-742e70e9-rokin-bars', at: [4.892645, 52.370173] as LngLat, headingDeg: 280 },
 { name: 'note-d0092e2e-rokin-accents', at: [4.89252, 52.370257] as LngLat, headingDeg: 329 },
  // Rows rule (no dice on described houses): canal-belt rows of HouseSpec houses that lost dice hoist beams, white lintels
  // and stoops, the rider at the city panorama's camera looking along the row (house:frames --prep-only picked the capture).
  { name: 'dice-keizersgracht-172282', at: [4.884798, 52.367306] as LngLat, headingDeg: 5 },
  { name: 'dice-singel-177238', at: [4.888101, 52.371657] as LngLat, headingDeg: 345 },
  { name: 'dice-keizersgracht-175658', at: [4.891565, 52.363781] as LngLat, headingDeg: 235 },
  // Lane face-fronts-audit (2026-12-12): fronts whose install audit failed in the generator, each rider square-on in front
  // of the change. Jan Evertsenstraat 97 (evertsen-91-135 0363100012094286, 9 m out): the measured glass-block bands over
  // the canopies, joints now 4.5 cm over the blocks; Van Baerlestraat 22-30 (baerle-22-30 0363100012122051, 16 m out): two
  // dormers moved off the point crown to the roof either side of it; Jan Evertsenstraat 61-63 (evertsen-59-89, 10 m out
  // at the party wall of 0363100012107408 and 107315): the shop piers end under the canopy, the lisenes stand on the band.
  { name: 'fronts-evertsen-97-glassblocks', at: [4.853234, 52.370492] as LngLat, headingDeg: 165 },
  { name: 'fronts-baerle-122051-dormers', at: [4.877985, 52.358957] as LngLat, headingDeg: 247 },
  { name: 'fronts-evertsen-61-shoppiers', at: [4.855056, 52.370813] as LngLat, headingDeg: 165 },
] as const;

/** Where the rider "heads for" (the race finish), 150 m along the heading: the ride needs a destination. */
const aheadOf = (at: LngLat, headingDeg: number, m = 150): LngLat => {
  const b = headingDeg * Math.PI / 180;
  return [at[0] + Math.sin(b) * m / (111_320 * Math.cos(at[1] * Math.PI / 180)), at[1] + Math.cos(b) * m / 111_320];
};

export const DEPTH_POSES: readonly Extract<FramePose, { kind: 'eye' }>[] = DEPTH_POSE_DEFS.map(d => ({
  name: d.name, kind: 'eye' as const, rider: d.at, face: aheadOf(d.at, d.headingDeg),
  eye: [d.at[0], d.at[1], FPS_EYE_HEIGHT_M] as const, bearing: d.headingDeg, pitch: 90 - FPS_LOOK_DOWN_DEG,
}));
