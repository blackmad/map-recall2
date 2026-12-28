/** Source-reviewed ordinary shells use the same lazy loading/fallback as landmarks.
 * Their visual models do not create route destinations or trivia identities. */
import catalogue from '../../../public/canal-drive/ordinary-buildings-data/catalogue.json' with { type: 'json' };
import type { SignatureModelSpec } from './signaturePlacement';
import { ordinaryEntryCategory } from '../buildingCategory';
import { isHeldOrdinary } from './ordinaryHolds';

export type Entry = {
  id: string; buildingId: string; name: string; anchor: [number, number];
  /** Taxonomy (buildingCategory.ts): one-off large building, or street-survey recipe house. Required. */
  category?: string;
  footprint: { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown };
  height: number; modelUrl: string; hash: string; sourceUrls?: string[];
  bounds: { min: number[]; max: number[] }; aliases?: string[];
  /** Recipe-pipeline houses: `modelUrl` is a shared GLB in its frontage frame, placed per house (see buildingRecipe/instances.ts). */
  instance?: { anchor: [number, number]; northOffsetDegrees: number; mirror: boolean };
};
const models = (catalogue as unknown as { models: Entry[] }).models;
export const ORDINARY_BUILDING_VERSIONS: Readonly<Record<string, string>> = Object.fromEntries(models.map(m => [m.id, m.hash]));
/** Catalogue entry → runtime spec. Legacy entries sit on their own origin; instance entries carry a frame placement and the shared-mesh flags. */
export const ordinarySpecFor = (m: Entry): SignatureModelSpec => ({
  id: m.id, assetKind: 'ordinary-building', buildingCategory: ordinaryEntryCategory(m), name: m.name, landmarkId: '',
  modelUrl: m.modelUrl, suppressOsmIds: [m.buildingId, ...(m.aliases ?? [])],
  spatialSuppression: false, buildingFootprint: m.footprint, heightMetres: m.height,
  heightToleranceMetres: .5, groundAltitudeMetres: 0, facingOffsetDegrees: 0,
  // Radius is used for visibility/loading only; suppression always uses exact IDs.
  footprint: { centre: m.anchor, headingDegrees: 90, lengthMetres: m.bounds.max[0] - m.bounds.min[0], widthMetres: m.bounds.max[2] - m.bounds.min[2] },
  ...(m.instance ? { sharedModel: true, ...(m.instance.mirror ? { mirror: true } : {}) } : {}),
  surveyed: { anchor: m.instance?.anchor ?? m.anchor, northOffsetDegrees: m.instance?.northOffsetDegrees ?? 0, source: 'Installed native footprint; source-specific facade and roof recipe. Heights/details retain documented approximations.' },
  attribution: { title: m.name, author: 'Ride Amsterdam', sourceUrl: m.sourceUrls?.[0] ?? 'https://data.amsterdam.nl/', licence: 'CC BY 4.0', licenceUrl: 'https://creativecommons.org/licenses/by/4.0/', modifications: 'Original procedural facade patterns and shallow geometry on native surveyed footprints. No reference-photo pixels or imported model geometry. See ordinary building recipe for source/height uncertainties.' },
});
/** Catalogue installs whose pand a bespoke landmark model already draws: the landmark wins and the install is not drawn
 * (both drew on the same ground). Keyed by ordinary id, valued by the landmark id; modelOverlap.test.ts pins each pair. */
export const SHADOWED_BY_LANDMARK: Readonly<Record<string, string>> = {
  // Five most-seen blocks (2026-12-27): the hand models draw every front from street photos.
  'ordinary-0363100012080943': 'bos-en-lommerplein-73-175',
  'ordinary-0363100012164930': 'kattenburgerstraat-206-266',
  'ordinary-0363100012165119': 'spuistraat-165119',
  'ordinary-0363100012240319': 'tilanusstraat-23',
  'ordinary-0363100012251336': 'rode-kruisstraat-2',
  // Wibautstraat 62-84 (Albert Heijn, Etos): the hand model (2026-12-26) draws every front from street photos.
  'ordinary-0363100012129127': 'wibautstraat-80',
  // The two blocks of the shopping centre round the Bos en Lommerplein: the hand models (2026-12-25) draw every front from street photos.
  'ordinary-0363100012118358': 'bos-en-lommerplein-250',
  'ordinary-0363100012097332': 'bos-en-lommerplein-2',
  // The student hotel, Archangelkade 20: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012252532': 'archangelkade-20',
  // Koivistokade 60-82, offices with black decks: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012252692': 'koivistokade-60',
  // Rigakade 20, open floors with concrete edges: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012249741': 'rigakade-20',
  // Danzigerbocht 45, workshops with glass towers: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012249737': 'danzigerbocht-45',
  // Danzigerbocht 41, workshops with glass floors: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012249736': 'danzigerbocht-41',
  // Salt, Danzigerbocht 39: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012250251': 'danzigerbocht-39',
  // Houthavenkade 26 block, Houthavens: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012247232': 'houthavenkade-26',
  // Wiborgeiland, the solar house at the head of the island: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012247676': 'wiborgeiland-solar',
  // De Nieuwe Houthaven, Revaleiland: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012250187': 'revaleiland-187',
  // Revaleiland, the red block with the twin shafts: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012250186': 'revaleiland-186',
  // Narva-eiland, north-eastern rows: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012252366': 'narva-252366',
  // Narva-eiland 250155: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012250155': 'narva-250155',
  // Narva-eiland 247037: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012247037': 'narva-247037',
  // Libau-eiland, park side: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012251849': 'libau-park',
  // Houthavenweg, the gabled block round the raised court: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012247551': 'houthavenweg-gables',
  // Afzelia, five gables between two brick blocks: the hand model (Houthavens, 2026-12-23) draws every front from street photos.
  'ordinary-0363100012253602': 'afzelia-houthavens',
  // Van Bleiswijkstraat 10 (large recipe): the hand landmark draws its shops, printed glass screens and concrete drums.
  'ordinary-0363100012110408': 'van-bleiswijkstraat-10',
  // Het Funen, Cruquiuskade 45-309 (large recipe, ribbon windows): the hand landmark draws its shutters, shopfronts and toothed glass screen.
  'ordinary-0363100012184743': 'funenpark-427',
  // Haarlemmerdijk 1 (simple block of October): the hand landmark draws its three street sides with the shops of Albert Heijn and Kaasland.
  'ordinary-0363100012165204': 'haarlemmerdijk-1',
  // Apollohal, Apollolaan 2 (large recipe): the bespoke landmark draws Albert Boeken's 1934 barrel-vaulted steel-and-glass hall,
  // cantilevered SE entrance canopy, APOLLOHAL lettering, arched porches and brick director's house with porthole window.
  'ordinary-0363100012134507': 'apollohal',
  // Hyatt Regency, Sarphatistraat / Spinozastraat 51 (large recipe): one yellow box with plain windows and a blank west end; the hand model
  // (2026-12-23) draws the splayed brick bays and the three old fronts beside them.
  'ordinary-0363100012243487': 'sarphati-hyatt',
  // Hotel Arena, 's-Gravesandestraat 51 (large recipe): the hand landmark (lane landmarks-east-20261206) draws the former
  // Sint Elisabeth Gesticht on the same 3DBAG shell with its gables, ridge turret and set-in cross windows.
  'ordinary-0363100012236788': 'hotel-arena',
  'ordinary-0363100012165427': 'paleis-van-justitie',
  // Klapmutsenveem 30-62 (large recipe, mostly blank sides): the hand landmark (lane hand-blocks-c-20261122) draws the
  // arcade warehouses and pilaster blocks of the 192 m quay front over all three 3DBAG parts.
  'ordinary-0363100012239388': 'klapmutsenveem-30',
  // Westerdoksdijk 215-421 / Westerdok 536 (2026-10-14 large recipe, one front class per wall): the hand landmark
  // (lane hand-blocks-a-20261121, block-sized triage rank 8) draws the five fronts of the multi-architect Westerdok block.
  'ordinary-0363100012186086': 'westerdoksdijk-215',
  // Revaleiland 121-286 (large recipe 2026-11-20, one brick-bay grid per wall): the hand model (hand-blocks-b, 2026-11-21)
  // draws the quay wall's three fronts (banded block, proud bays with recessed balconies over a colonnade, east block)
  // and the NE gallery block with its concrete fins.
  'ordinary-0363100012253889': 'revaleiland-121',
  // Wiborgeiland 76-171 (large recipe 2026-11-20, brick-bay grids per panel): the hand model (hand-blocks-b, 2026-11-21)
  // draws the row of fronts with their own outlines: spout gables, the neck gable, white bay columns, arched warehouses.
  'ordinary-0363100012249707': 'wiborgeiland-76',
  // Park Centraal, Stadhouderskade 25 (large recipe re-staged 2026-11-20): the bespoke landmark (landmarks-next,
  // 2026-11-15) draws the same pand with the MOMO corner tower's green dome, which the recipe cannot express. The
  // recipe's 5/5 blind was against the generic box, not the landmark, so the landmark wins.
  'ordinary-0363100012233471': 'park-centraal-stadhouderskade',
  // Vijfde Technische School, Meeuwenlaan 132 (large recipe, held 2026-11-14 for a grid that drew more storeys than the
  // wings have): the bespoke landmark (2026-11-20) draws the stair tower, the entrance risaliet and the 2001 wing's stripes.
  'ordinary-0363100012101771': 'technische-school-meeuwenlaan',
  // Politiebureau IJ-tunnel 2 (2026-10-13 large recipe) is the same 1972 pand as Brandweerkazerne Nico (2026-10-09),
  // which models every side; the install left three sides blank. Found 2026-10-16 by the overlap check.
  'ordinary-0363100012165618': 'fire-station-nico',
  // Marnixstraat car park (2026-10-13 large recipe): its ribbon windows were 18 cm holes in the 3DBAG shell and the ramp
  // drums plain cylinders; the bespoke Europarking model (2026-10-17) draws the banded drums, deck block and Waterkant.
  'ordinary-0363100012185422': 'europarking-marnixstraat',
  // Ziggo Dome (2026-10-06 ordinary tall-box recipe): one ribbed box without the window rows, docks, roof plant or bridges;
  // the bespoke model (#191, 2026-11-02) draws them.
  'ordinary-0363100012238052': 'ziggo-dome',
  // Rietveld building (2026-10-17 large recipe): one 39 m curtain ribbon against the photo's 2.1 m square modules; the bespoke model (#205) draws them.
  'ordinary-0363100012077325': 'gerrit-rietveld-academie',
  // Heinekenplein block (large recipe failed the likeness judge on its east wall and drew the office tower blank; bespoke #207).
  'ordinary-0363100012130580': 'heinekenplein-block',
  // Politiebureau Nieuwezijds Voorburgwal 35 (2026-10-25 large recipe): its own audit failed the front (wall not drawn, no slit
  // columns) and it has no POLITIE prow or lobby; the bespoke model (#206, 2026-11-02) draws them.
  'ordinary-0363100012171032': 'politie-nieuwezijds-voorburgwal',
  // Politiebureau Lijnbaansgracht 219 (2026-10-25 large recipe): its front was not confirmed by the photo and it has no
  // first-storey band, notch, vehicle openings or shaft; the bespoke model (#206, 2026-11-02) draws them.
  'ordinary-0363100012169471': 'politie-lijnbaansgracht',
  // Politiebureau Oost, Linnaeusstraat 111 (large recipe failed the likeness judge: 11 columns vs the photo's 18 and wrong glazing bands; bespoke #207).
  'ordinary-0363100012131469': 'politie-oost-watergraafsmeer',
  // Benthem Crouwel tower + Fedlev wing (2026-10-14 large recipe): it drew Fedlev as a plain grey box; the bespoke model (#205) draws the screens, shutters, stair and bridge.
  'ordinary-0363100012091838': 'rietveld-academie-2006',
  // Oudemanhuispoort north and west wings (kloveniersburgwal-72 recipe drew the apotheek portal and the north side of Rusland on it; bespoke #208).
  'ordinary-0363100012171179': 'binnengasthuis-kloveniersburgwal',
  // Kinkerstraat 32-54 (large recipe failed the likeness judge on three walls: square windows for tall, a curtain face drawn as brick; bespoke #211).
  'ordinary-0363100012137280': 'kinkerstraat-32',
  // Kinkerstraat 89-105 (large recipe failed likeness: no loggia slots, balconies or arcade; bespoke #236).
  'ordinary-0363100012092013': 'kinkerstraat-89',
  // Politiebureau Postjesweg (large recipe: a plain red box without the oriels, the POLITIE sign or the garage doors; bespoke #236).
  'ordinary-0363100012092810': 'politiebureau-postjesweg',
  // Westerdok 748 courtyard block (large recipe): one shell per 3DBAG height without the towers' cladding, the west passage,
  // the framed bays or the courtyard portals; the bespoke model (#210) draws them.
  'ordinary-0363100012186003': 'westerdok-748',
  // Oude Turfmarkt 127-149 (pand 0363100012168172): the recipe failed likeness on the DNB front and drew the canal houses as one
  // brick grid; the bespoke model (#235) draws the bank front, the University front, St. Bernardus and the five houses.
  'ordinary-0363100012168172': 'oude-turfmarkt-139',
  // Het Noortse Bosch, Vijzelgracht 46-58 (pand 0363100012184747): the recipe drew one storey grid over the stepped block; the
  // bespoke model (#235) follows every 3DBAG step with the measured window grid, the glazed ground storey and the copper caps.
  'ordinary-0363100012184747': 'weteringschans-corner-office',
  // Tetterode complex, Da Costakade 146 (large recipe: one 82 x 94 m block; the bespoke model (#209) draws the 1902 factory front,
  // the dairy, the 1909 lettered range and the Merkelbach & Karsten ribbons).
  'ordinary-0363100012236799': 'da-costakade-146',
  // Rijksakademie, Sarphatistraat 470 (large recipe: an even round-arch grid on two ranges, no pavilion pediment, plaque or
  // gateway; the bespoke model (venues-ring lane, 2026-11-14) draws the Sarphatistraat ranges, the pavilion and the NE gable).
  'ordinary-0363100012165748': 'rijksakademie',
  // Utrechtsestraat 9-17 / Rembrandtplein (2026-10-14 large recipe utrechtsestraat-15-169214): brick bay grids without the
  // loggia gallery, the clock tower, the arms or the attic pavilions; the bespoke model (landmarks r9, 2026-11-20) draws them.
  'ordinary-0363100012169214': 'utrechtsestraat-9-17',
  // Spiegelhof, Nieuwe Spiegelstraat 3 / Keizersgracht 555 (large recipe: plain sash grid, no granite base, pediments, portico
  // or loggia pavilion; the bespoke model (landmark lane, 2026-11-20) draws the office fronts, the arcade wing and the portico).
  'ordinary-0363100012167897': 'spiegelhof',
  // Nieuwe Achtergracht 129 / Nieuwe Prinsengracht 130, Roeterseiland (2026-10-14 large recipe nieuwe-achtergracht-253754:
  // a red-brown bay grid without the chimney tower, the glazed stair, the entrance tower, the dormers or the eaves board;
  // the bespoke model (landmarks r9, 2026-11-20) draws them).
  'ordinary-0363100012253754': 'nieuwe-achtergracht-129',
  // Kloveniersburgwal 51 (ordinary install): the canal ensemble kloveniersburgwal-47-55 (monument ensembles pilot,
  // 2026-12-09) draws it in its row from the leaf-off panorama, with one roof per house.
  'ordinary-0363100012171452': 'kloveniersburgwal-47-55',
  // Oudezijds Achterburgwal 74-82 (house recipes for #76, #82 and the #74 corner): the canal ensemble (lane
  // mon-oldlane-ensembles-20261209) draws the six canal fronts, the Voorburgwal 101 bell gable and the Stoofsteeg return.
  'ordinary-0363100012178396': 'oudezijds-achterburgwal-74-82',
  'ordinary-0363100012178302': 'oudezijds-achterburgwal-74-82',
  'ordinary-0363100012179005': 'oudezijds-achterburgwal-74-82',
  // Singel 16-36 / Brouwersgracht 1-5 (house recipe on the Singel 16 corner pand, which also holds Singel 22-26 and the
  // Brouwersgracht warehouses): the canal ensemble (lane mon-oldlane-ensembles-20261209) draws its fronts house by house.
  'ordinary-0363100012171101': 'singel-20-34',
};
/** Every catalogue model (both categories) that no landmark shadows and no hold (ordinaryHolds.ts, held.json) keeps out: what the game draws. */
export const ORDINARY_BUILDINGS: readonly SignatureModelSpec[] = models.filter(m => !SHADOWED_BY_LANDMARK[m.id] && !isHeldOrdinary(m.id)).map(ordinarySpecFor);
/** One-off large non-landmark buildings (the ordinary-buildings gallery). */
export const ORDINARY_CATEGORY_BUILDINGS: readonly SignatureModelSpec[] = ORDINARY_BUILDINGS.filter(m => m.buildingCategory === 'ordinary');
/** Per-house recipe models (street surveys); a block-face chunk may supersede them in game. */
export const STREET_SURVEY_HOUSES: readonly SignatureModelSpec[] = ORDINARY_BUILDINGS.filter(m => m.buildingCategory === 'street-survey');
