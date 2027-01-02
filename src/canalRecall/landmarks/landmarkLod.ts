// Level of detail for the curated landmark GLBs. Each model with a `lod1`
// sibling (`<id>.lod1.glb`, ~15% of the triangles, see
// scripts/landmarks/build-landmark-lods.ts) is drawn from it while it is small
// on screen and swapped for the full model when it gets large.
//
// `lod2` (lane R4-B #244, landmarks from the air): `<id>.lod2.glb`, every
// primitive merged into ONE with the material colour baked into COLOR_0, ~2 %
// of the triangles under a 0.5 m error bound. One draw per model instead of ~8,
// and one geometry the landmark batch (landmarks/landmarkBatch.ts) can hold, so
// every lod2 model on screen draws in one call. Chosen when the model is tiny on
// screen, or from the air (rendererShared/aerialView.ts) beyond LOD2_AERIAL_M of
// the view centre. `?landmarkLod2=0` restores the lod1/full choice.

export type LandmarkLevel = 'lod2' | 'lod1' | 'full';

/** Bump to force every lod1 to rebuild after the build parameters change. */
export const LOD1_BUILD_VERSION = 2;
export const LOD1_TRIANGLE_RATIO = 0.15;
/** Relative to the mesh extent (meshoptimizer's error scale). */
export const LOD1_MAX_ERROR = 0.01;
/** Textures are shrunk to this (never enlarged); lod1 is only seen small. */
export const LOD1_MAX_TEXTURE_SIZE = 256;
/**
 * Per-model lod1 error caps (meshoptimizer's scale, relative to the mesh extent) where the default is too coarse. On
 * Centraal's 430 m site 0.01 lets vertices move 4.3 m: the 1.4 m brick bands between the east wing's window rows collapsed
 * onto the window edges and the 119 m wall went see-through (integrator review 2026-10-16). 0.001 (0.43 m) keeps every band
 * and pier: 42,807 -> 14,278 triangles, 185 kB. (A locked border also kept it solid but stopped at 31k triangles.)
 */
export const LOD1_MAX_ERROR_BY_ID: Readonly<Record<string, number>> = {'centraal-station': 0.001,
  // De Gooyer (2026-12-23): sail lattice, rails and gallery struts are 7-16 cm thick.
  'de-gooyer': 0.001};

/** meshoptimizer settings for one model's lod1. */
export function lod1SimplifyOptions(id: string): {ratio: number; error: number} {
  return {ratio: LOD1_TRIANGLE_RATIO, error: LOD1_MAX_ERROR_BY_ID[id] ?? LOD1_MAX_ERROR};
}

/** Models at or under this many triangles are not worth a second level. */
export const LOD1_MIN_SOURCE_TRIANGLES = 3000;

/** Footprint radius in pixels above which the full model replaces lod1.
 *  Was 45 px: in the chase view a 15 m-radius landmark is ~30 px, so every
 *  modelled house along the route showed its lod1 (user 2026-10-13 "LOD
 *  cutoff is too low, at this zoom they should be full rez"). 30 px keeps
 *  the chase view full and leaves lod1 to the aerial views (a 40 m landmark
 *  is 14 px at zoom 15). */
export const LOD_UPGRADE_RADIUS_PX = 30;
/** ...and below which a full model may drop back to lod1 (hysteresis gap). */
export const LOD_DOWNGRADE_RADIUS_PX = 20;

export interface LandmarkLodRecord {
  /** Fingerprint of the source GLB this lod1 was built from. */
  sourceHash: string;
  buildVersion: number;
  bytes: number;
  triangles: number;
  /** lod2 only: the triangle cap it was baked under, when not LOD2_MAX_TRIANGLES (housing blocks, lod2CapFor). */
  cap?: number;
  /**
   * Ordinary installs' lod1 only (lane R4-H #252): texels per metre of the lod1's resized atlas over the sparsest
   * 5 % of the textured area. Its presence puts the model on the ordinary level rule (ordinaryLod1DowngradePx).
   */
  texelsPerMetre?: number;
  /** An ordinary install's record (lane R4-H): versioned by ORDINARY_LOD1/LOD2_BUILD_VERSION, `sourceHash` is the catalogue sha256. */
  ordinary?: true;
  /**
   * Fingerprint of the lod1 source this level was simplified from (scripts/landmarks/lod1-sources/<id>.glb), when there is one.
   * `sourceHash` stays the full GLB's; a changed (or added, or removed) lod1 source makes the level stale too. The build and
   * check scripts pass the current source's hash (null without one) to lod1IsCurrent / lod2IsCurrent; the runtime passes nothing
   * and judges by the GLB alone, since it cannot see the sources.
   */
  lod1SourceHash?: string;
  /**
   * A far-form lod1 (FAR_LOD1_*): glass kept whole, the rest simplified under a metric bound, so windows and gables
   * survive. Versioned by FAR_LOD1_BUILD_VERSION; such a model also takes the default far switch (farLodDefaultM).
   */
  far?: true;
}

/**
 * Ordinary-building installs (lane R4-H #252, catalogue `models/ordinary-buildings/<pand>.glb`): their cost is the
 * embedded facade atlas (2048 x 256-1792 PNG), not triangles. A model whose largest embedded image is wider than
 * ORDINARY_LOD1_MIN_ATLAS_PX gets a lod1 with every image shrunk to ORDINARY_LOD1_MAX_TEXTURE_SIZE and every triangle
 * kept. 1024, not the brief's 512 (lane R4-H measured both): the atlases are coarser than assumed (2-6 texels per metre
 * over the sparsest 5 % at 512, not ~25), so a 512 lod1 is only as sharp as the screen from ~1 km and the pans' peak
 * (the camera crossing the canal ring, the installs 300-700 m off) kept 11 of 16 at full (-20 MB); at 1024 the lod1 is
 * the full atlas's own mip 1, used where the GPU already samples mip 1 or coarser. Triangles kept: the 15 % simplifier
 * dropped the roof railings and mullion bars visibly in the distance strip, and the triangles cost ~nothing here.
 */
export const ORDINARY_LOD1_MAX_TEXTURE_SIZE = 1024;
export const ORDINARY_LOD1_MIN_ATLAS_PX = 512;
/** Bump to rebuild every ordinary lod1 / lod2. */
export const ORDINARY_LOD1_BUILD_VERSION = 2;
export const ORDINARY_LOD2_BUILD_VERSION = 1;
/** An ordinary lod2 has no texture: each face takes its atlas region's mean colour, clustered to this many materials. */
export const ORDINARY_LOD2_MAX_COLOURS = 6;
/**
 * The ordinary level rule (lane R4-H): only from the air, sized through the camera at the model itself (the street
 * chunks' rule, CHUNK_LOD2_DOWNGRADE_PX, not the view centre's scale), and lod1 only while the lod1 atlas still gives
 * at least this many texels per device pixel at the model's nearest point: one lod1 texel per device pixel is where
 * the full atlas (twice the density, no anisotropic filtering on GLB images) is already sampled at its mip 1 or
 * coarser, i.e. the lod1's level 0, so the swap changes no pixel there.
 */
export const ORDINARY_LOD1_TEXELS_PER_DEVICE_PX = 1;

/**
 * The projected radius at the model's nearest point, from the one at its centre (`projectedRadiusPx`, CSS px) and the
 * camera's focal length in CSS px: distance d = r f / px, nearest point d - r, so px f / (f - px). Infinity when the
 * sphere reaches the camera.
 */
export function nearestRadiusPx(centrePx: number, focalPx: number): number {
  return centrePx < focalPx ? centrePx * focalPx / (focalPx - centrePx) : Infinity;
}

/**
 * Projected footprint radius (CSS px) under which an ordinary install may draw its lod1: the radius at which its
 * device pixels per metre equal the lod1 atlas's texels per metre / ORDINARY_LOD1_TEXELS_PER_DEVICE_PX.
 * px * dpr / r <= d / k  ->  px <= r * d / (k * dpr).
 */
export function ordinaryLod1DowngradePx(radiusMetres: number, texelsPerMetre: number, devicePixelRatio = 1): number {
  if (!(radiusMetres > 0) || !(texelsPerMetre > 0)) return 0;
  return radiusMetres * texelsPerMetre / (ORDINARY_LOD1_TEXELS_PER_DEVICE_PX * Math.max(1, devicePixelRatio));
}

/**
 * One row of modelLods.json: the lod1 record's fields when the model has a lod1 (models under
 * LOD1_MIN_SOURCE_TRIANGLES have none), and `lod2` when it has a lod2.
 */
export type LandmarkLodEntry = Partial<LandmarkLodRecord> & { lod2?: LandmarkLodRecord };

/** Bump to force every lod2 to rebuild after the lod2 build parameters change. */
export const LOD2_BUILD_VERSION = 6;
/** Target share of the source triangles; the error bound below stops the simplifier first on detailed models. */
export const LOD2_TRIANGLE_RATIO = 0.02;
/**
 * Largest vertex move the lod2 simplifier may make, metres (converted to meshoptimizer's extent-relative scale).
 * Swept 0.5 / 1 / 2 m at 2 % (lane R4-B): 14.5 / 7.9 / 5.9 MB for the 459 models. lod2 is drawn beyond 500 m from the
 * view centre from the air, or under 12 px: 1 m is ~2 px there.
 */
export const LOD2_MAX_ERROR_M = 1.25;
/**
 * Triangle cap: a model the error bound leaves above this is simplified again to it, with the bound relaxed to
 * LOD2_CAP_ERROR_M (the large curved and terraced blocks: American Hotel 11.8k, Valley 13.1k at 1 m). Keeps the set
 * under the 6 MB budget. Models with an error override are exempt. 2,000 until the silhouette guard (below) re-baked
 * the towers it found at 0.75 m (+0.33 MB); 1,500 pays for that (5.96 MB).
 */
export const LOD2_MAX_TRIANGLES = 1500;
/**
 * Lower lod2 triangle caps by model (lane blocks-gratama-olympia-20261206): whole-block models of a few hundred metres of
 * plain front hit the 1,500 cap at ~28 KB each and lifted the set's average over its 14 KB budget; from the air the block's
 * outline, courts and roof forms read at 700. Absent: LOD2_MAX_TRIANGLES.
 */
export const LOD2_MAX_TRIANGLES_BY_ID: Readonly<Record<string, number>> = {
  'anjeliersstraat-155': 550,
  'cec-amsterdam-poeldijkstraat': 500, 'looiersgracht-70': 400,
  'louise-wentstraat-230': 800, 'van-beuningenstraat-48': 500,
  'nieuwmarkt-14': 400, 'herengracht-245a': 350, 'keizersgracht-248': 350,
  'spuistraat-242-250': 500, 'herengracht-149': 350, 'kloveniersburgwal-17': 350, 'kloveniersburgwal-21': 350,
  // Het Zandkasteel, 2026-12-26: two city blocks of towers up to 60 m, seen from far: more than a hall, but still by outline and roofs.
  'zandkasteel-oost': 900, 'zandkasteel-west': 900,
  // Three low buildings in Noord, read by their roof line.
  'koninkrijkszaal-breedveld': 300, 'al-houda-moskee': 400, 'emir-sultan-moskee': 500,
  'calvariekerk': 700, 'augustanakerk': 800, 'kerkgebouw-de-nieuwe-stad': 600, 'koninkrijkszaal-ganzenhoef': 500,
  // Kits to models, 2026-12-26: two broad halls, an oval without small parts and a low church, read by their outline.
  'pathe-noord': 500, 'bijlmerparktheater': 500, 'sacramentskerk': 500, 'de-rietwijker': 400,
  // Kits to models, 2026-12-25: broad low blocks beside a slim tower; 800 to 1,000 triangles keep tower, roofs and ribs and leave the set room.
  'bunk-stephanuskerk': 850, 'christus-koningkerk': 1000, 'haarlemmerweg-63-89': 700, 'haarlemmerweg-91-109': 700,
  'majellakerk': 1000, 'koninkrijkszaal-simon-stevinstraat': 800, 'islamitisch-centrum-quba': 500, 'koninkrijkszaal-voorburgstraat': 400, 'augustinuskerk-amstelveenseweg': 800, 'weteringkerk': 800, 'maranathakerk': 800, 'evangelisch-centrum-oost': 800, 'sint-josephkerk': 800, 'de-bron': 800, 'taibah-mosque': 800, 'heilige-familiekerk': 800, 'mor-sharbil-church': 800, 'nieuwe-augustinus': 800, 'el-hijra-mosque': 800,
  // The Nieuwe Spiegelstraat is 10 m wide between closed rows: nobody sees these from far off but over the roofs, so half the usual cap
  'nieuwe-spiegelstraat-20-22': 300, 'nieuwe-spiegelstraat-23-35': 300, 'nieuwe-spiegelstraat-26-32': 300, 'nieuwe-spiegelstraat-34-44': 300, 'nieuwe-spiegelstraat-37-45': 300, 'nieuwe-spiegelstraat-46-52': 300, 'nieuwe-spiegelstraat-47-55': 300, 'nieuwe-spiegelstraat-54-58': 300, 'nieuwe-spiegelstraat-57-67': 300, 'nieuwe-spiegelstraat-70-74': 300,
  'cafe-hoppe': 350,
  // Rebuilt rows and blocks in closed streets (2026-12-27): only roofs show from afar.
  'ot301': 300, 'noorlander-bellamystraat': 420, 'zaandammerplein-blok-c-dijk': 420, 'gratama-mozartkade': 420, 'kinkerstraat-89': 450, 'kinkerstraat-32': 450, 'westerdoksdijk-215': 450, 'treehouse-ndsm': 450, 'telegraaf-gebouw': 420, 'noorlander-hasebroekstraat': 420,
  'groote-museum': 420, 'rode-kruisstraat-2': 380, 'marinekazerne-kattenburgerstraat': 380, 'bos-en-lommerplein-73-175': 420, 'spuistraat-165119': 360, 'kattenburgerstraat-206-266': 500, 'tilanusstraat-23': 340,
  // Much-seen blocks in closed streets (2026-12-26): masses and roofs read at 500, which leaves the set room.
  'raamgracht-4-6': 500, 'sarphatistraat-370': 500, 'sarphatistraat-410': 500, 'stadhouderskade-7': 700, 'kattenburgerstraat-kubus': 300,
  'dorpskerk-durgerdam': 350, 'witte-kerk-holysloot': 300, 'wi-eegi-kerki': 300, 'sint-pancratiuskerk-sloten': 500, 'kerk-jacques-perkstraat': 500, 'herdenkingskerk': 500,
  'de-bron-geuzenveld': 450, 'kraaiennest-120': 600, 'weerenkapel': 300, 'emilie-knappertstraat-49': 350, 'lucaskerk-osdorp': 400, 'el-ouma-mosque': 500,
  'joods-cultureel-centrum': 350, 'moadon-synagogue': 220, 'haci-bayram-mosque': 350,
  // The west side of the Houthavens (2026-12-25): boxes of glass and concrete, read by their outline from afar.
  'danzigerbocht-39': 420, 'danzigerbocht-41': 420, 'danzigerbocht-45': 560, 'rigakade-20': 420, 'koivistokade-60': 420, 'archangelkade-20': 700,
  // Houthavens (2026-12-23): whole blocks with every wall drawn; from the air the masses and roofs read at 420
  'afzelia-houthavens': 420, 'stettineiland-noordwest-oost': 700, 'stettineiland-noordwest-west': 700, 'stettineiland-zuidoost-oost': 700, 'stettineiland-zuidoost-west': 700, 'blok0-ij4you': 420, 'de-rede': 420, 'haparanda': 420, 'haparandadam-2': 420, 'haparandaweg-247357': 420,
  'haparandaweg-746-786': 420, 'haparandaweg-788-868': 420, 'haparandaweg-870-900': 420, 'haparandaweg-902-950': 420, 'haparandaweg-930-942': 420, 'haparandaweg-952-1002': 420,
  'haparandaweg-dok': 420, 'houthavenkade-26': 420, 'houthavenkade-45-51': 420, 'houthavenweg-gables': 420, 'karlskrona-hof': 420, 'libau-loodsen': 420,
  'libau-noord-oost': 420, 'libau-noord-west': 420, 'libau-park': 420, 'libau-zuid': 420, 'memel-153': 420, 'memel-west': 420,
  'narva-247036': 420, 'narva-247037': 420, 'narva-247038': 420, 'narva-250155': 1000, 'narva-250156': 1000, 'narva-252366': 420,
  'revaleiland-121': 420, 'revaleiland-186': 420, 'revaleiland-187': 420, 'revaleiland-school': 420, 'stettineiland-north': 420, 'stettineiland-south': 420,
  'wiborgeiland-76': 420, 'wiborgeiland-solar': 420,
  // a round drum (2026-12-23)
  'badhuistheater': 180,
  // Monk's shared factory with its photographed fronts (2026-12-25)
  'monk-amsterdam': 550,
  // Beurs van Berlage and the Stadsschouwburg with cut-in windows (2026-12-22): ~30 KB each at the default cap
  'de-beurs-van-berlage': 900, 'stadsschouwburg': 900,
  // Frascati (2026-12-23): plain volumes behind two fronts
  'frascati': 500,
  // Two rows of house fronts that took ~33 KB each at the default cap (2026-12-23)
  'bloemgracht-121-129': 600, 'nieuwezijds-voorburgwal-159-177': 700,
  // The Kalverstraat's three shop blocks with their real shopfronts (2026-12-22): ~4 KB each over the average
  'kalvertoren': 560, 'arti-et-amicitiae': 230, 'rokin-plaza': 430,
  'sportstraat-gratama-west': 700, 'sportstraat-gratama-noord': 550, 'sportstraat-gratama-oost': 600,
  // Waterlooplein 131 (2026-12-22): 40 KB at the default cap, over the lod2 average budget
  'waterlooplein-131': 700, 'hugo-de-groot-68': 450, 'zeeburgerpad-94': 300, 'spaarndammerdijk-3': 500, 'overtoom-2': 500, 'tweede-nassaustraat-23': 500, 'overtoom-120': 500, 'bilderdijkstraat-37': 600, 'willem-de-zwijgerlaan-17': 500, 'bos-en-lommerplein-1': 500, 'gerrit-van-der-veenstraat-57': 500, 'wolvenstraat-32': 600, 'weteringschans-113': 600, 'haarlemmerdijk-1': 500, 'bilderdijkstraat-91': 500, 'funenpark-427': 350, 'molukkenstraat-190': 400, 'draaierweg-9': 400, 'nobelweg-27': 400, 'soerabajastraat-4': 400, 'van-bleiswijkstraat-10': 500,
  // Fronts of cut-in windows between neighbours (2026-12-23): 16-20 KB each at the default cap.
  'felix-meritis': 850, 'tuschinski': 700, 'he-hua-temple': 700, 'rembrandt-house': 340, 'singelkerk': 340, 'haarlemmerpoort': 300, 'de-kroon-rembrandtplein': 850, 'muntplein-1': 270, 'huis-de-pinto': 260, 'willet-holthuysen': 300, 'scheltema': 220, 'de-gooyer': 600, 'van-gogh-museum': 400, 'sint-olofskapel': 380,
  'nieuwe-doelenstraat-12': 500, 'ndsm-warehouse-complex': 1200, 'rijksakademie': 900, 'amstel-hotel': 1000, 'conservatorium': 1000, 'hotel-jakarta': 700, 'fatih-moskee': 800, 'social-history': 700, 'hoofdbureau-elandsgracht': 900,
  // Plain blocks at the 1,500 cap (2026-12-23): 32 KB each for fronts that read the same from the air at 780; they pay for the set's average.
  'rapenburgerstraat-220': 780, 'rapenburgerstraat-4': 780, 'stadhouderskade-105-114': 380,
  'bos-en-lommerweg-357': 450, 'bos-en-lommerweg-369': 450, 'bos-en-lommerplein-2': 500, 'bos-en-lommerplein-146': 500, 'bos-en-lommerplein-250': 500, 'meeuwenlaan-128': 500, 'wibautstraat-80': 500, 'elandsgracht-13': 500, 'ferdinand-bolstraat-93': 500,
  'mercatorplein-10': 500,
  'theseusstraat-gratama-noord': 700, 'theseusstraat-gratama-zuid': 700,
  // Admiraal de Ruijterweg, the same kind of row
  'adr-111-125': 320, 'adr-118-132': 320, 'adr-127-137': 320, 'adr-134-146': 320, 'adr-139-149': 320, 'adr-151-161': 320,
  'adr-167-177': 320, 'adr-168-178': 320, 'adr-179-189': 320, 'adr-29-43': 320, 'adr-45-55': 320, 'adr-57-63': 320,
  'adr-62-72': 320, 'adr-65-71': 320, 'adr-73-77': 320, 'adr-74-82': 320, 'adr-98-116': 320, 'adr-99-109': 320,
  'mid-14-30': 320, 'mid-32-42': 320, 'mid-44-54': 320, 'mid-3-17': 320, 'mid-19-31': 320, 'mid-33-51': 320,
  'mid-53-57': 320,
  'plm-1-9': 320, 'plm-11-17': 320, 'plm-21-25': 320, 'plm-4-12': 320, 'plm-20-22': 320, 'plm-26-34': 320,
  'plm-36-40': 320, 'plm-35-37': 320,
  'sar-4-14': 320, 'sar-7-11': 320, 'sar-546-594': 320,
  'sar-43-45': 320, 'sar-54': 320, 'sar-57-63': 320, 'sar-70-76': 320, 'sar-75-79': 320, 'sar-78-84': 320,
  'sar-81-87': 320, 'sar-86-90': 320, 'sar-89-95': 320, 'sar-92-100': 320, 'sar-97-101': 320, 'sar-105-111': 320,
  'sar-113-119': 320, 'sar-121-125': 320,
  'sar-16-22': 320, 'sar-24-32': 320, 'sar-34-36': 320,
  'wpw-103-117': 320, 'wpw-11': 320, 'wpw-116-130': 320, 'wpw-119-133': 320, 'wpw-12-28': 320, 'wpw-13-27': 320,
  'wpw-132-148': 320, 'wpw-135-149': 320, 'wpw-150-158': 320, 'wpw-151-163': 320, 'wpw-160-168': 320, 'wpw-165': 320,
  'wpw-170-184': 320, 'wpw-171-177': 320, 'wpw-179-193': 320, 'wpw-186-200': 320, 'wpw-195-209': 320, 'wpw-202-220': 320,
  'wpw-211-223': 320, 'wpw-29-41': 320, 'wpw-3-9': 320, 'wpw-30-44': 320, 'wpw-43-57': 320, 'wpw-46-58': 320,
  'wpw-59-71': 320, 'wpw-60-74': 320, 'wpw-73-75': 320, 'wpw-77': 320, 'wpw-78-80': 320, 'wpw-81-85': 320,
  'wpw-82-96': 320, 'wpw-87-101': 320, 'wpw-98-114': 320,
  'cei-1-9': 320, 'cei-103-109': 320, 'cei-11-21': 320, 'cei-141-155': 320, 'cei-157-171': 320, 'cei-173-191': 320,
  'cei-186-198': 320, 'cei-193-205': 320, 'cei-200-210': 320, 'cei-207-215': 320, 'cei-212-226': 320, 'cei-219-233': 320,
  'cei-228-238': 320, 'cei-23-35': 320, 'cei-235-249': 320, 'cei-240-254': 320, 'cei-256-262': 320, 'cei-257-263': 320,
  'cei-264-276': 320, 'cei-280': 320, 'cei-286-294': 320, 'cei-296-306': 320, 'cei-308-322': 320, 'cei-324-328': 320,
  'cei-330-334': 320, 'cei-342-354': 320, 'cei-356-374': 320, 'cei-37-53': 320, 'cei-376-392': 320, 'cei-394-400': 320,
  'cei-402-414': 320, 'cei-416-430': 320, 'cei-432-446': 320, 'cei-55-69': 320, 'cei-71-91': 320,
  'vba-2-12': 320, 'vba-20': 320, 'vba-52-54': 320, 'vba-90': 320, 'vba-102-110': 320, 'vba-112-118': 320,
  'vba-120-134': 320, 'vba-136-146': 320, 'vba-148-162': 320, 'vba-164-172': 320, 'vba-1': 320, 'vba-3-13': 320,
  'vba-15': 320, 'vba-19': 320, 'vba-35-47': 320, 'vba-49-59': 320, 'vba-61-67': 320, 'vba-69-79': 320,
  'vba-81-95': 320, 'vba-97-103': 320,
  'ech-1': 320, 'ech-3-13': 320,
  'ech-68-80': 320, 'ech-82-96': 320, 'ech-108-118': 320, 'ech-15-29': 320, 'ech-31-43': 320,
  'ech-45-57': 320, 'ech-59-69': 320, 'ech-103': 320, 'ech-109-115': 320,
  'jav-1': 320, 'jav-11-35': 320, 'jav-111': 320, 'jav-116-128': 320, 'jav-119-137': 320, 'jav-134-156': 320,
  'jav-139-151': 320, 'jav-155-173': 320, 'jav-158-172': 320, 'jav-174-196': 320, 'jav-28-46': 320, 'jav-3-9': 320,
  'jav-37-55': 320, 'jav-4-24': 320, 'jav-48-66': 320, 'jav-57-75': 320, 'jav-68-86': 320, 'jav-77-89': 320,
  'jav-88': 320, 'jav-91': 320, 'jav-93': 320, 'jav-94-96': 320, 'jav-95': 320, 'jav-98-114': 320,
  'ove-5-35': 320, 'ove-47-55': 320, 'ove-89-91': 320, 'ove-109-121': 320, 'ove-123-133': 320, 'ove-135-149': 320,
  'ove-207-217': 320, 'ove-219-227': 320, 'ove-237-261': 320, 'ove-305-325': 320, 'ove-337-355': 320, 'ove-367-387': 320,
  'ove-391-395': 320, 'ove-401-411': 320, 'ove-415-427': 320, 'ove-429-439': 320, 'ove-441-447': 320, 'ove-451-467': 320,
  'ove-471-489': 320, 'ove-491-499': 320, 'ove-501-519': 320,
  'ove-10-36': 320, 'ove-50-80': 320, 'ove-112-146': 320, 'ove-148-176': 320, 'ove-182-198': 320,
  'ove-306-318': 320, 'ove-320-332': 320, 'ove-334-344': 320, 'ove-346-356': 320, 'ove-200-210': 320, 'ove-212-222': 320,
  'ove-224-248': 320, 'ove-250-262': 320, 'ove-264-276': 320, 'ove-278-298': 320,
  'ove-390-398': 320, 'ove-400-412': 320, 'ove-414-426': 320, 'ove-428-442': 320, 'ove-444-458': 320, 'ove-460-474': 320,
  // Overtoom 476-486 (2026-12-26): at 320 the silhouette guard baked it again without a cap, 47 KB; 700 keeps the outline for 19 KB.
  'ove-476-486': 700,
  'ove-488-494': 320, 'ove-496-498': 320, 'ove-500-522': 320, 'ove-524-546': 320, 'ove-548-556': 320,
  'ove-558-576': 320,
  'bol-2-8': 320, 'bol-16-18': 320, 'bol-28-38': 320, 'bol-46-48': 320, 'bol-58-60': 320, 'bol-7-9': 320,
  'bol-13-19': 320, 'bol-23-29': 320, 'bol-33-43': 320, 'bol-47-49': 320, 'bol-98-102': 320, 'bol-106-108': 320,
  'bol-114-116': 320, 'bol-132-134': 320, 'bol-140-142': 320, 'bol-166-168': 320, 'bol-190-194': 320,
  'bee-81-91': 320, 'bee-93-103': 320, 'bee-105-119': 320, 'bee-168-152': 320, 'bee-148-132': 320, 'bee-128-112': 320,
  'bee-110-106': 320, 'bee-96-86': 320, 'bee-80-62': 320, 'bee-3-9': 320, 'bee-11-13': 320, 'bee-23-27': 320,
  'bee-40': 320,
  'spa-760-632': 320, 'spa-846-792': 320, 'spa-612': 320, 'spa-460': 320, 'spa-50-34': 320, 'spa-30-18': 320,
  'spa-14-12': 320, 'spa-69-83': 320, 'spa-85-111': 320, 'spa-29-33': 320, 'spa-11-13': 320, 'spa-23-25': 320,
  'spa-57-63': 320, 'spa-139-149': 320,
  'mar-107-119': 320, 'mar-150': 320, 'mar-182-188': 320, 'mar-218-222': 320, 'mar-236-242': 320, 'mar-283-303': 320,
  'mar-307-317': 320, 'mar-346-356': 320, 'mar-372-382': 320, 'mar-383': 320, 'mar-384-386': 320, 'mar-401-403': 320,
  'mar-78-82': 320, 'wet-10-14': 320, 'wet-112-128': 320, 'wet-151-157': 320, 'wet-163-171': 320, 'wet-179-181': 320,
  'wet-34-40': 320, 'wet-71-77': 320, 'wet-84-102': 320, 'wet-91-99': 320,
  'sar-25-41': 320, 'sar-38-40': 320, 'sar-56-68': 320, 'sar-167-181': 320, 'sar-183-197': 320, 'sar-199-213': 320,
  'wet-113-129': 320, 'wet-131-147': 320, 'mar-14-26': 320, 'mar-28-38': 320, 'mar-46-56': 320, 'mar-319-335': 320,
  'mar-341-345': 320,
  'zee-27-41': 320, 'zee-43-49': 320, 'dac-53-65': 320, 'dac-67-81': 320,
  'dac-83-87': 320, 'dac-91-95': 320,
  'adr-85-91': 320, 'adr-154-160': 320, 'adr-221-227': 320, 'adr-251-261': 320, 'adr-263-271': 320, 'adr-275-281': 320,
  'adr-262-268': 320, 'adr-385-389': 320,
  // De Clercqstraat rows (2026-12-22): fifteen plain fronts of one street; three to ten pands each, 19 to 33 KB at the default caps
  'clercq-24-40': 320, 'clercq-95-109': 320, 'clercq-79-93': 320, 'clercq-111-129': 320, 'clercq-52-66': 320, 'clercq-68-82': 320, 'clercq-84-94': 320,
  'clercq-96-108': 320, 'clercq-110-122': 320, 'clercq-126-136': 320, 'clercq-42-50': 320, 'clercq-59-77': 320, 'clercq-29-41': 320,
  'clercq-43-51': 320, 'clercq-17-27': 320, 'clercq-1-15': 320,
  // Zeeburgerdijk and Flevoparkweg (2026-12-22): long rows and blocks of one height, 23-32 KB each at 1,500 triangles
  'spaarndammerbuurt-1988-west-1': 700, 'spaarndammerbuurt-1988-west-2': 550, 'spaarndammerbuurt-1991-west': 500, 'spaarndammerbuurt-1988-zuid-1': 550, 'spaarndammerbuurt-1988-zuid-2': 600, 'spaarndammerbuurt-1984-noord-1': 450, 'spaarndammerbuurt-1984-noord-2': 500, 'spaarndammerbuurt-1988-noord-1': 600, 'spaarndammerbuurt-1988-noord-2': 450, 'spaarndammerbuurt-1984-oost': 700, 'spaarndammerbuurt-1980': 700, 'spaarndammerbuurt-1975': 300,
  'antonies-blauw': 700, 'antonies-noord': 500, 'antonies-wit': 600, 'antonies-balkons': 500, 'antonies-roze': 800,
  'antonies-1954': 400, 'plein-muiderstraat': 700, 'plein-pannen': 600, 'plein-weesper': 500, 'plein-raster': 600, 'plein-uva': 600, 'plein-euro': 600,
  'plein-willemspoort': 700, 'plein-herengracht': 400, 'plein-hendrikkade': 350, 'hotel-nieuwezijds': 700,
  'modern-waterlooplein': 700, 'modern-hoogte-kadijk': 600, 'modern-weesperstraat-105': 600, 'modern-kadijksplein': 700, 'modern-westerpark': 800, 'modern-kadijk-1990': 400,
  'modern-dapper-1997': 600, 'fronts-martelaarsgracht': 600, 'fronts-vijzelstraat': 600, 'fronts-wijttenbachstraat': 800,
  'modern-panamalaan': 800, 'modern-roomtuintjes': 800, 'modern-wibautstraat-noord': 700, 'modern-wibautstraat-198': 600, 'modern-geuzenkade': 600, 'modern-nassauplein': 700,
  'modern-singel-munt': 700, 'modern-amstel-344': 500, 'modern-sarphatistraat-1': 500, 'modern-rode-kruisstraat': 700, 'modern-bosrankstraat': 700, 'modern-papaverweg': 600, 'modern-wittenburg-slager': 350,
  'modern-irenestraat': 700, 'modern-mosplein': 600, 'modern-vermeerstraat': 500, 'modern-ndsm-smederij': 700, 'modern-westerdok': 700, 'modern-ruijterkade-6': 600,
  'modern-witten-1973': 600, 'modern-wibautstraat-87': 500, 'modern-middenlaan-4': 450, 'modern-vijzelgracht-51': 450, 'modern-wibautstraat-31': 700,
  'modern-hogendorp': 600, 'modern-wibautstraat-12': 600, 'modern-jodenbreestraat': 700, 'modern-amsteldijk-35': 700, 'modern-kattenburgerplein': 500, 'modern-dapperstraat-271': 700, 'modern-reesstraat': 700,
  'modern-huygensstraat': 700, 'modern-bolstraat-146': 600, 'modern-bolstraat-131': 500, 'modern-bloemstraat-3': 500, 'modern-herengracht-537': 600,
  'modern-bernhardplein': 700,
  'sarphati-villa-straat': 300, 'sarphati-villa-singel-1': 300, 'sarphati-villa-singel-2': 300, 'sarphati-villa-singel-3': 300, 'sarphati-villa-singel-4': 300, 'sarphati-villa-singel-5': 300, 'sarphati-nescio': 600, 'sarphati-toren': 600, 'sarphati-hoek': 300, 'sarphati-hyatt': 600, 'sarphati-grachtenpand': 220, 'sarphati-dubbelgevel': 260, 'sarphati-golfdak': 200, 'sarphati-huis-1954': 200, 'sarphati-roeterhoek': 400, 'sarphati-spinozahuis': 220, 'sarphati-kadehuis': 260,
  'weteringschans-boogbalkons-noord': 500, 'weteringschans-boogbalkons-zuid': 600, 'weteringschans-museumplaza': 450, 'weteringschans-villa': 350, 'weteringschans-huis-2004': 250, 'weteringschans-huis-2003': 250,
  'beethovenstraat-west-trappen': 450, 'beethovenstraat-west-groen': 500, 'beethovenstraat-west-geperforeerd': 500, 'beethovenstraat-west-rond': 500, 'beethovenstraat-west-wit': 450, 'beethovenstraat-west-stadionkade': 600, 'beethovenstraat-hotel': 450,
  'beethovenstraat-1956-noord': 600, 'beethovenstraat-1956-balkons': 400, 'beethovenstraat-1956-trappen': 400, 'beethovenstraat-1956-raster': 450, 'beethovenstraat-1956-glas': 450, 'beethovenstraat-1961-toren': 700, 'beethovenstraat-1961-boog': 300,
  'bolstraat-1986-west': 600, 'bolstraat-1986-noord': 450, 'bolstraat-1986-oost': 450, 'bolstraat-1986-zuid': 450, 'bolstraat-1986-halve-manen': 600, 'bolstraat-1986-erkers': 400, 'bolstraat-1986-hoek': 600, 'bolstraat-1986-boogtrappen': 400, 'bolstraat-1986-toren': 600,
  'marnixstraat-1980': 450, 'marnixstraat-1994-noord': 600, 'marnixstraat-1994-zuid': 450, 'marnixstraat-1996-noord': 500, 'marnixstraat-1996-zuid': 500, 'marnixstraat-1998-noord': 550, 'marnixstraat-1998-zuid': 450, 'marnixstraat-1998-hoek': 500, 'zeeburgerdijk-rijen-west': 500, 'zeeburgerdijk-rijen-oost': 500, 'zeeburgerdijk-glasblok-oost': 600, 'zeeburgerdijk-glasblok-west': 600,
  'zeeburgerdijk-werkplaatsen': 500, 'zeeburgerdijk-toren': 600, 'zeeburgerdijk-hoekblok': 500, 'flevoparkweg-hout': 500, 'sporthal-zeeburg': 500,
  'zeeburgerdijk-1914-west': 600, 'zeeburgerdijk-1914-midden': 600, 'zeeburgerdijk-1914-oost': 600, 'zeeburgerdijk-1926': 600, 'zeeburgerdijk-1977-west': 500,
  'zeeburgerdijk-1977-oost': 500, 'zeeburgerdijk-2000': 500, 'oostenburgergracht-1984': 600, 'oostenburgergracht-werkspoor': 600, 'sluisstraat-noord': 500, 'sluisstraat-zuid': 500, 'nieuwendammerdijk-1939': 500, 'nieuwendammerdijk-topgevels': 500, 'nieuwendammerdijk-houtrij': 500, 'nieuwendammerdijk-west': 700, 'nieuwendammerdijk-midden': 500, 'nieuwendammerdijk-zuid': 600, 'nieuwendammerdijk-oost-1': 500, 'nieuwendammerdijk-dijkeind-1': 450, 'nieuwendammerdijk-dijkeind-2': 550, 'nieuwendammerdijk-dijkeind-3': 450, 'nieuwendammerdijk-erkers-1': 450, 'nieuwendammerdijk-erkers-2': 400, 'nieuwendammerdijk-erkers-3': 400, 'nieuwendammerdijk-begin-noord-1': 500, 'nieuwendammerdijk-begin-noord-2': 400, 'nieuwendammerdijk-begin-noord-3': 550, 'nieuwendammerdijk-begin-oost': 600, 'nieuwendammerdijk-begin-zuid-1': 500, 'nieuwendammerdijk-begin-zuid-2': 450, 'nieuwendammerdijk-begin-zuid-3': 450, 'nieuwendammerdijk-begin-zuid-4': 400, 'schellingwouderdijk-1': 500, 'schellingwouderdijk-2': 500, 'schellingwouderdijk-3': 500, 'schellingwouderdijk-4': 500, 'schellingwouderdijk-5': 500, 'schellingwouderdijk-6': 500, 'schellingwouderdijk-7': 500, 'schellingwouderdijk-8': 500, 'schellingwouderdijk-9': 500, 'schellingwouderdijk-10': 500, 'schellingwouderdijk-11': 500, 'schellingwouderdijk-12': 500, 'schellingwouderdijk-13': 500, 'schellingwouderdijk-14': 500, 'schellingwouderdijk-15': 500, 'schellingwouderdijk-16': 500, 'schellingwouderdijk-17': 500, 'nieuwendammerdijk-dorp-1': 500, 'nieuwendammerdijk-dorp-2': 550, 'nieuwendammerdijk-dorp-3': 500, 'nieuwendammerdijk-dorp-4': 450, 'nieuwendammerdijk-oost-2': 500, 'nieuwendammerdijk-oost-3': 500,
  // merge group B (2026-12-22): the 28 old rows took the set over its average; two big blocks of one height, 32 and 20 KB
  'de-opgang': 600, 'zeeburgerdijk-woningen': 600,
  // Peters' Amstelveenseweg complex (2026-12-07): two of its three pieces have under 6 pands, ~28 KB each at 1,500
  'peters-amstelveenseweg': 600, 'peters-eosstraat': 600,
  // Stuyt's Jozef Israëlskade blocks (2026-12-07): 140 m fronts of one height, 26 KB each at 1,500 triangles
  'stuyt-israelskade': 700, 'stuyt-hilligaert-noord': 700, 'stuyt-israelskade-noord': 700, 'stuyt-hilligaert-zuid': 450,
  // Kloveniersburgwal canal ensembles (2026-12-09): five pands each, ~22 KB at the default cap
  'kloveniersburgwal-39-45': 500, 'kloveniersburgwal-47-55': 500,
  // Brouwersgracht 158-160 with the corner warehouse (2026-12-09): two fronts, ~18 KB at the default cap
  'brouwersgracht-158-160': 500,
  // Brouwersgracht 122-134 (2026-12-09): seven canal houses on one front
  'brouwersgracht-122-134': 400,
  // Westermarkt 1-17 with Keizersgracht 200 (2026-12-11): eight houses on the Westermarkt and the canal corner; at 400 the cap stopped binding (~390 tris) and the silhouette guard re-baked it to 32 KB
  'westermarkt-1-17': 360,
  // Herengracht 464-474 (2026-12-11): five Golden Bend double houses and the Nieuwe Spiegelstraat corner
  'herengracht-464-474': 400,
  // Herengracht 458-460 (2026-12-11): two Golden Bend double houses, 460's middle risalit and 458's fronton
  'herengracht-458-460': 400,
  // Keizersgracht 529, 535 and 537 (2026-12-11): a cornice house and a pair of neck gables
  'keizersgracht-529-537': 400,
  // Haarlemmerstraat 165 (2026-12-22): fourteen fronts on two streets, 30 KB at the default cap
  'haarlemmerstraat-165': 450,
  // Prinsengracht 318-332 and Looiersgracht 2-10 (2026-12-11): eight houses on two fronts at the Looiersgracht corner
  'prinsengracht-318-332': 400,
  // Prinsengracht 791-807 and Nieuwe Spiegelstraat 60-68 (2026-12-11): twelve houses on two fronts at the corner
  'prinsengracht-791-807': 400,
  // Weak landmarks round 3 (2026-12-22): 26-111 KB at the default cap, 700 keeps gables, domes and the two courts
  'industrieele-groote-club': 700, 'hart-museum': 700, 'scheepvaarthuis': 800, 'portuguese-synagogue': 600, 'tweede-hugo-de-grootstraat-43': 600, 'hotel-de-l-europe': 700,
  // A long housing row the guard re-baked uncapped (74 KB); the block cap of 600 tears its long roofs, 1,500 keeps them
  'gulden-nigellestraat': 1500,
  'bercylaan-801-855': 600,
  // Weak landmarks round 4 (2026-12-22)
  'hortus-greenhouses': 600, 'begijnhof': 600, 'weteringschans-corner-office': 600, 'kloveniersburgwal-29-39': 650, 'volewijkshof': 650, 'national-holocaust-museum': 500, 'moco-museum': 500,
  'beta-boulders': 400, 'harmoniehof-staal': 450, 'olvg-oost': 700, 'academie-van-bouwkunst': 500,
  // Weak landmarks round 5 (2026-12-22): the lod2 average has no room left, so a rebuilt model may not weigh more than the one it replaces
  'westerkerk': 1100, 'allard-pierson': 700, 'melkweg': 600, 'handelsbank-singel-250': 600, 'oude-lutherse-kerk': 450, 'de-jaren': 450, 'schreierstoren': 400,
  // Weak landmarks round 6 (2026-12-23): same rule as round 5
  'artis-library': 600, 'huize-lydia': 500, 'micropia-ledenlokalen': 500, 'de-krakeling': 600, 'vondelstraat-39': 400, 'weesperstraat-284': 450, 'hva-rhijnspoorplein-2': 450,
  // Weak landmarks round 7 (2026-12-23): same rule as round 5
  'harmoniehof-coenen': 500, 'valkenburgerstraat-69': 750, 'nieuwe-achtergracht-129': 600, 'pulitzer-amsterdam': 700, 'roodenburgh-surinamestraat': 700,
  'haarlemmerweg-333': 450,
  // round 8 (2026-12-23): the Jewish Museum's four synagogues and wings, the casino's round front
  'jewish-museum': 420, 'holland-casino-amsterdam': 450, 'fire-station-hendrik': 380, 'amsterdam-in-motion': 400, 'zuiveringshal-west': 430,
  // round 9 (2026-12-23)
  'de-balie': 600, ketelhuis: 450, 'madame-tussauds': 750, 'fire-station-willem': 600, muiderkerk: 1200, 'roeterseiland-rec-a': 700,
  'nfta-markenplein': 550, 'sint-nicolaaslyceum': 600, 'westerdok-4': 700,
  // round 11 (2026-12-23)
  'begijnhofkapel': 380, 'rode-hoed': 500, 'royal-theater-carre': 700, 'zevenlandenhuizen': 420, 'bitterzoet': 300, 'diamant-museum': 380,
  'nieuwe-herengracht-93-143': 450,
  // round 10 (2026-12-23)
  'atrium-zuidas': 800, 'oude-turfmarkt-139': 800, 'binnengasthuis-kloveniersburgwal': 750, 'krakeling-passeerdersstraat': 700,
  'herengracht-155-165': 400,
  // Herengracht 169-177, Singel 162-182, Herengracht 141 and 147 (2026-12-12): ensemble 25's second pass, canal rows
  'herengracht-169-177': 400,
  'singel-162-182': 400,
  'herengracht-141-147': 400,
  // Wittenburgergracht 5-71 (2026-12-12): Brouwerij De Parel, the Kattenburgergracht Hulpwacht and school
  'wittenburgergracht-5-71': 400,
  // Zeeburgerdijk 59-109 (2026-12-12): Leliman's 1916 Eigen Haard row, 26 panden over 215 m
  'zeeburgerdijk-59-109': 300,
  // Nieuwe Spiegelstraat 2-18 (2026-12-11): the coach house, Ed. Cuypers' stone office and the Gosschalk bank
  'nieuwe-spiegelstraat-2-18': 400,
  // Singel 184-208 (2026-12-09): seven canal houses and the Driekoningenstraat corner; the fleet lod2 average sits at its budget
  'singel-184-208': 450,
  // Oudezijds Achterburgwal 133-149 (2026-12-09): nine canal houses and the corner's street side; the fleet lod2 average sits at
  // its 14 KB budget
  'oudezijds-achterburgwal-133-149': 400,
  // monument ensembles (lane mon-herengracht-178-20261209): two corner runs of canal and street fronts, ~32 KB each at
  // 1,500 triangles, which lifted the set's average over its 14 KB budget; from the air their outline and roofs read at 600
  'herengracht-174-184': 500,
  // Prins Hendrikkade quay ensembles (2026-12-09): 16.7-16.9 KB at the automatic 600 for six and seven pands
  'prins-hendrikkade-171-175': 480, 'prins-hendrikkade-162-170': 480,
  // Keizersgracht 208-216 (2026-12-09): five canal houses; the guard re-baked 1.25 m at 0.75 m (983 triangles, 25.6 KB) and
  // 1.0 m kept 947 / 25 KB, either lifting the set's average over its 14 KB budget; 420 is 14.7 KB
  'keizersgracht-208-216': 420,
  // Oudezijds Achterburgwal 74-82 (2026-12-09): six canal houses and a through-lot; the 600 block cap is 18.6 KB and 420 is 14.6 KB,
  // either lifting the set's average over its 14 KB budget; 400 keeps it under
  'oudezijds-achterburgwal-74-82': 400,
  // Oudezijds Achterburgwal 151-155 and Oude Hoogstraat 2-12 (2026-12-09): the fleet lod2 average sits at its 14 KB budget
  'oudezijds-achterburgwal-151-155': 400,
  // Singel 16-36 (2026-12-09): eleven canal houses and two Brouwersgracht buildings; 320 is 14.1 KB, lifting the set's average
  // over its 14 KB budget; 290 (13.7 KB) keeps it under
  'singel-20-34': 290,
  // monument ensembles merged together (2026-12-09) put the fleet lod2 average over 14 KB; the two heaviest new ones
  'brouwersgracht-48-56': 450,
  // Van Gendt's 159 with 160-161 (lane mon-ph-voc-20261209): 22.5 KB at the automatic 875 put the set's average over 14 KB
  'prins-hendrikkade-159-161': 420,
  // Driekoningenstraat 1-17 with Singel 210-214 (lane mon-driekoningen2-20261209): eleven canal houses. At 400 the 3 m bake
  // stayed under the cap, the guard read the point gables as lost and re-baked at 0.75 m (~1,800 triangles, 38 KB, the set
  // average over its 14 KB budget); at 300 the bake fills the cap: 295 triangles, 13.9 KB
  'driekoningenstraat-1-17': 300,
  // Prins Hendrikkade 142-152 (lane mon-binnenkant-20261211): eleven quay houses on one front. At 400 the 3 m bake stayed
  // under the cap and the guard re-baked at 0.75 m (3,143 triangles, 61 KB); at 300 the bake fills it: 373 triangles, 12.8 KB
  'prins-hendrikkade-142-152': 300,
  // Hotel Krasnapolsky with its Dam and Warmoesstraat fronts cut in (2026-12-22): 33 KB uncapped put the set's average over 14.1 KB
  'krasnapolsky': 850,
  'de-hallen': 700, 'het-veem': 700, 'compagnietheater': 500, 'escape-rembrandtplein': 300, 'kleine-komedie': 360, 'huis-marseille': 300, 'heineken-experience-amsterdam': 650, 'foam': 320,
  // models that got their lod2 back when sign letters stopped counting as a recipe look (2026-12-22)
  'da-costakade-146': 450, 'sarphati-plaza': 450, 'andreas-ensemble': 450,
  // Brede School De Kinkerbuurt (lane models-kinker-wg-20261211): flat-roofed 1982 school, the fleet's 14 KB average
  'brede-school-kinkerbuurt': 350,
  // LAB111 rebuilt on its 3DBAG shell (same lane): 8k triangles, cap with the fleet
  'lab111': 350,
  // Wilhelmina Gasthuis hoofdgebouw wings (same lane): 20k triangles of speklagen and sashes, cap with the fleet
  'wg-helmersplantsoen-1-11': 350,
  // lane custom-models-20261211 (David's 12-11 notes): Snackbar Constantijn (7k triangles), the 1982 Overtoom housing (10k),
  // Hotel Mosaic with Mentrum (42k: two fronts of windows and the atrium mural) and Reade (29k), capped with the fleet
  'snackbar-constantijn': 300,
  'overtoom-1982-hollandsche-manege': 350,
  'jan-swammerdam-complex': 400,
  'reade-overtoom-283': 400,
  'wg-bastiaansestraat-2-10': 350,
  'wg-pesthuislaan-2-88': 350,
  // Kinkerstraat custom blocks (lane kinkerstraat-custom-20261213): wide multi-pand street rows and 1980s arcades capped with the fleet
  'kinkerstraat-265': 400, 'kinkerstraat-227': 400, 'kinkerstraat-109': 330, 'kinkerstraat-173': 400,
  'kinkerstraat-49-63': 260, 'kinkerstraat-65-87': 260, 'kinkerstraat-31-49': 260, 'kinkerstraat-315-359': 360,
  'kinkerstraat-142-178': 300, 'kinkerstraat-334-374': 400, 'kinkerstraat-288-332': 400, 'kinkerstraat-244-286': 400,
  'kinkerstraat-363-371': 400, 'kinkerstraat-120-138': 400, 'kinkerstraat-186-202': 400, 'kinkerstraat-386-392': 400,
  'kinkerstraat-1-29': 400, 'kinkerstraat-2-30': 260, 'kinkerstraat-56-84': 260, 'kinkerstraat-86-110': 400,
  'kinkerstraat-112-116': 240, 'kinkerstraat-206-242': 400, 'kinkerstraat-376-380': 400,
  // Low-poly upgrade (2026-12-17): the Antigravity models rebuilt to 7-36k triangles hit the 1,500 cap at 17-30 KB and
  // lifted the set's average over its 14 KB budget; from the air their slabs, podia and courts read at 450-500.
  // (Antoni van Leeuwenhoek's 1,823 is the cap bound's floor for ~30 separate roof levels: no cap gets it lower.)
  'oba-waterlandplein': 500, 'oba-postjesweg': 450, 'oba-bijlmerplein': 450, 'oba-ganzenhoef': 450,
  'stadsloket-nieuw-west': 450, 'hva-wibauthuis': 500, 'oba-buitenveldert': 450, 'oba-reigersbos': 450,
  'danzigerkade-165': 500, 'moermanskkade-241b': 450, 'huis-met-de-kabouters': 500, 'spinoza20first': 450,
  // Weak-model pass, round 2 (2026-12-22): blocks of 34-40k triangles that hit the 1,500 cap at 30-36 KB
  'de-bazel': 700, 'sint-jacob-plantage': 800, 'de-makroon': 600, 'jodenbreestraat-11': 1000, 'mozes-en-aaronkerk': 850, 'pentagon': 700, 'raadhuisstraat-38-50': 480,
  // Canal rows of block D (2026-12-22): six to twelve houses each, 16-27 KB at the automatic cap; the roofs and gables' outlines read at 320
  'herengracht-441-453': 320, 'singel-480-500': 320, 'prinsengracht-186-192': 320, 'prinsengracht-230-246': 320,
  'keizersgracht-574-590': 320, 'keizersgracht-160-172': 320, 'singel-387-401': 320, 'keizersgracht-431-453': 320,
  'keizersgracht-486-506': 320, 'prinsengracht-336-350': 320, 'prinsengracht-375-411': 320, 'prinsengracht-646-652-vijzelgracht-1-7': 320,
  'keizersgracht-464-484': 320, 'keizersgracht-514-524': 320, 'prinsengracht-533-551': 320, 'keizersgracht-557-565': 320,
  // Rows of old canal and shop houses (2026-12-22): five to ten narrow fronts each, 17-27 KB at the default cap
  'binnenkant-18-26': 420, 'binnenkant-34-42': 420, 'damstraat-1-7': 420, 'damstraat-2-16': 420,
  'damstraat-22-34': 420, 'damstraat-36-44': 420, 'haarlemmerdijk-22-30': 420, 'haarlemmerstraat-20-32': 420,
  // Haarlemmerdijk 13 to 188 and the last gaps on the five shop streets, 2026-12-23: rows of one to eight houses
  'haarlemmerdijk-35-39': 420, 'haarlemmerdijk-52-58': 420, 'haarlemmerdijk-40-48': 420, 'haarlemmerdijk-55-61': 420, 'haarlemmerdijk-63-65': 420, 'haarlemmerdijk-64-78': 420,
  'haarlemmerdijk-13-19': 420, 'haarlemmerdijk-90-102': 420, 'haarlemmerdijk-32-36': 420, 'haarlemmerdijk-80-86': 420, 'haarlemmerdijk-115-121': 420, 'haarlemmerdijk-104-118': 420,
  'haarlemmerdijk-125-131': 420, 'haarlemmerdijk-124-128': 420, 'haarlemmerdijk-120-122': 420, 'haarlemmerdijk-132-134': 420, 'haarlemmerdijk-135': 420, 'haarlemmerdijk-136-142': 420,
  'haarlemmerdijk-144-150': 420, 'haarlemmerdijk-152-162': 420, 'haarlemmerdijk-172-180': 420, 'haarlemmerdijk-186-188': 420, 'haarlemmerplein-2': 420, 'haarlemmerdijk-164-168': 420,
  'haarlemmerdijk-147-155': 420, 'haarlemmerdijk-163-175': 420, 'haarlemmerdijk-139': 420, 'haarlemmerdijk-145': 420, 'nieuwe-hoogstraat-4-8': 420, 'nieuwe-hoogstraat-22-26': 420,
  'haarlemmerstraat-57-59': 420, 'haarlemmerstraat-69-71': 420, 'haarlemmerstraat-131-139': 420, 'haarlemmerdijk-18': 420, 'haarlemmerdijk-43': 420, 'haarlemmerdijk-49-53': 420,
  'haarlemmerdijk-93': 420,
  'the-movies': 420,
  'dam-15': 420,
  'oudezijds-voorburgwal-181': 420,
  'haarlemmerstraat-4-18': 420, 'haarlemmerstraat-46-56': 420, 'haarlemmerstraat-81-91': 420, 'haarlemmerstraat-84-96': 420,
  'haarlemmerstraat-95-119': 420, 'nieuwe-hoogstraat-1-13': 420, 'nieuwe-hoogstraat-15-23': 420, 'oude-doelenstraat-2-20': 420,
  'oude-doelenstraat-3-11': 420, 'prins-hendrikkade-130-137': 420,
  'prinsengracht-289-293': 320, 'prinsengracht-241': 320, 'herengracht-205': 320, 'singel-238-240': 320,
  'herengracht-293-297': 320, 'herengracht-448-456': 320, 'herengracht-551-561': 320, 'herengracht-607-615': 320, 'keizersgracht-385-397': 320, 'prinsengracht-194-204': 320, 'herengracht-373-377': 320, 'singel-420-424': 320, 'herengracht-487-491': 320, 'keizersgracht-202-206': 320, 'herengracht-416-420': 320, 'prinsengracht-218-224': 320, 'prinsengracht-278-280': 320, 'prinsengracht-285-287': 320, 'keizersgracht-640-646': 320, 'keizersgracht-390-396': 320, 'keizersgracht-598-602': 320, 'keizersgracht-521-527': 320, 'herengracht-506-510': 320, 'herengracht-563-567': 320, 'keizersgracht-403-409': 320, 'singel-448-450': 320, 'singel-512-514': 320, 'prinsengracht-558-562': 320, 'prinsengracht-809-813': 320, 'prinsengracht-572-574': 320, 'prinsengracht-457-461': 320, 'prinsengracht-164-168': 320, 'keizersgracht-337-343': 320, 'prinsengracht-955-957': 320, 'keizersgracht-307-313': 320, 'herengracht-478': 320, 'prinsengracht-299-309': 320, 'keizersgracht-508-512': 320, 'herengracht-623-627': 320, 'prinsengracht-697-699': 320, 'keizersgracht-328-332': 320, 'herengracht-434-446': 320, 'singel-367-373': 320, 'keizersgracht-370-376': 320, 'keizersgracht-280-294': 320, 'singel-381-385': 320, 'prinsengracht-247': 320, 'prinsengracht-176-182': 320, 'singel-426-428': 320, 'keizersgracht-467-471': 320, 'singel-413-419': 320, 'prinsengracht-260-270': 320, 'prinsengracht-284-288': 320, 'prinsengracht-290-294': 320, 'singel-374-388': 320, 'singel-364-372': 320, 'singel-129-131': 320, 'singel-133-149': 320, 'prinsengracht-652-670': 320, 'prinsengracht-672-686': 320, 'keizersgracht-790-802': 320, 'keizersgracht-778-788': 320, 'keizersgracht-768-776': 320, 'prinsengracht-1049-1053': 320, 'keizersgracht-699-705': 320, 'keizersgracht-421-429': 320, 'prinsengracht-677-693': 320, 'keizersgracht-247-263': 320, 'keizersgracht-133-149': 320, 'herengracht-304-318': 320, 'prinsengracht-382-398': 320, 'prinsengracht-360-372': 320, 'beursstraat-3-5': 320, 'keizersgracht-662-668': 320, 'herengracht-539-541': 320, 'herengracht-527': 320, 'herengracht-480': 320, 'singel-421': 320, 'prinsengracht-249-253': 320, 'keizersgracht-536-540': 320, 'keizersgracht-542-548': 320, 'keizersgracht-550-558': 320, 'keizersgracht-596': 320, 'prinsengracht-255-261': 320, 'herengracht-325-329': 320, 'herengracht-331-335': 320, 'herengracht-353-355': 320, 'herengracht-339-351': 320, 'herengracht-211': 320, 'keizersgracht-345-349': 320, 'keizersgracht-463-465': 320, 'prinsengracht-355-357': 320, 'herengracht-219-221': 320, 'prinsengracht-578-580': 320, 'prinsengracht-120-124': 320, 'herengracht-357-361': 320, 'keizersgracht-351-355': 320, 'herengracht-574-584': 320, 'keizersgracht-406-416': 320, 'singel-390-408': 320,
  // eight much-seen buildings, 2026-12-26
  'herengracht-498-500': 500, 'honthorststraat-19': 500, 'joh-m-coenenstraat-32-64': 500, 'leidseplein-19-21': 500,
  'muntplein-2-4': 700, 'pierre-lallementstraat-622': 500, 'rijksmuseum-philipsvleugel': 700, 'weteringschans-79': 500,
};
export const LOD2_CAP_ERROR_M = 3;
/**
 * Per-model lod2 error caps, metres, where the default eats a silhouette the user steers by: thin spires and
 * lanterns, and Centraal's storey bands (see LOD1_MAX_ERROR_BY_ID).
 */
export const LOD2_MAX_ERROR_M_BY_ID: Readonly<Record<string, number>> = {
  'centraal-station': 0.5, westerkerk: 1.0,
  // Rijksmuseum (rebuilt 2026-12-23 with cut windows): 0.5 m kept 132 KB; the towers and window rows still read at 0.8 m.
  rijksmuseum: 0.8,
  // De Gooyer (2026-12-23): at the default the mill loses its sails.
  'de-gooyer': 0.2,
  // The open lantern is thin columns: at 0.75 m (the guard's bound) the shaft squares off and the lantern goes.
  'munttoren-amsterdam': 0.25,
  // The Waag's four corner spires, and the pylon on the Dam, go at the default bound (2026-12-22).
  waag: 0.7, 'national-monument-on-the-dam': 1,
  // Stopera (rebuilt 2026-12-23 with cut windows): at 0.3 m it kept 9.7k triangles; the marble slabs and window rows still read at 0.75 m.
  stadhuis: 0.75,
  // Keizersgracht 557-567 (2026-12-09): at 1.25 m the guard read the three neck gables as lost and re-baked at 0.75 m
  // (866 triangles, 21 KB, the set average over its 14 KB budget); 1.0 m keeps the gables for 826 triangles / 19.6 KB.
  'keizersgracht-557-565': 1.0,
  // The Vondelpark pavilion (2026-12-23): capped, its roof floats off the walls; 0.9 m keeps towers, mansard and arches.
  'idfa-pavilion': 0.9,
  // Laurenskerk in Weesp (2026-12-25, from its plain source): at the default bound the lantern folds and the high windows go.
  'laurenskerk-weesp': 0.7,
};
/**
 * Silhouette guard (build-landmark-lods.ts lostSurfaceShare): when more than LOD2_GUARD_SHARE of the sampled source
 * points end up further than LOD2_GUARD_M from the lod2 (a folded tower stage, not ornament), the model is baked again
 * at LOD2_TOWER_ERROR_M with no triangle cap.
 */
export const LOD2_GUARD_M = 2.5;
export const LOD2_GUARD_SHARE = 0.04;
export const LOD2_TOWER_ERROR_M = 0.75;
/** Blended (glass) primitives at or above this opacity are baked opaque into lod2; fainter ones are left out. */
export const LOD2_MIN_ALPHA = 0.5;

/** meshoptimizer settings for one model's lod2, its extent (largest bounding-box side, metres) given. */
/**
 * Flat blocks the lod2 silhouette guard misreads as towers: parapets and roof decks read as "lost surface" at the
 * capped bound, and the guard re-bakes them uncapped (molenwerf-2-10: 8,922 triangles, 111 KB, after its roof decks of
 * 2026-12-06; capped it is ~1,500). They keep the capped bake. staal-pythagoras-zuid (2026-12-08): 2,989 triangles,
 * 54 KB uncapped, a low tiled housing row the guard read as a tower. herengracht-155-165 (2026-12-11): 1,828 triangles,
 * 40 KB uncapped (4.4 % "lost", the bell and neck tops of a canal row), over the fleet's 14 KB average.
 * singel-184-208 (2026-12-12): 1,701 triangles, 38 KB uncapped (6.7 % "lost", the stoop flights and rails of a
 * canal row; capped 16 KB). prinsengracht-791-807 (8.0 % "lost", its stoop) and driekoningenstraat-1-17 (its bars and
 * porches), 2026-12-22: 35 and 39 KB uncapped, 15 and 14 KB capped.
 * spuistraat-165119 (2026-12-27): 55 KB uncapped (4.2 % "lost", its roof rails); capped 13 KB.
 * binnengasthuis-kloveniersburgwal (2026-12-25): 2,923 triangles, 55 KB uncapped (8.5-10 % "lost", its door leaves and
 * rails); capped 19 KB.
 */
export const LOD2_GUARD_SKIP_IDS: ReadonlySet<string> = new Set(['spuistraat-165119', 'ot301', 'treehouse-ndsm', 'kinkerstraat-89', 'kinkerstraat-32', 'westerdoksdijk-215', 'molenwerf-2-10', 'binnengasthuis-kloveniersburgwal', 'staal-pythagoras-zuid', 'herengracht-155-165', 'singel-184-208',
  // gulden-nigellestraat (2026-12-22): a housing block of one height, 74 KB uncapped; its savings pay for the Harmoniehof's bay windows
  'gulden-nigellestraat',
  // diamantbuurt-granaatstraat (2026-12-22): a three-storey row, 75 KB uncapped once its last walls got their windows (4.1 % "lost")
  'diamantbuurt-granaatstraat',
  'prinsengracht-791-807', 'driekoningenstraat-1-17',
  // low-poly upgrade 2026-12-17: podium-plus-slab blocks with no slender stage; the guard's uncapped re-bake doubled them
  'oba-bijlmerplein', 'oba-reigersbos', 'spinoza20first', 'oba-buitenveldert',
  // Houthavens: blocks of one height with many balconies; the guard's re-bake tripled them
  'narva-250155', 'narva-250156', 'karlskrona-hof',
  // the Heineken brewery (2026-12-22): 40 KB uncapped; what the guard misses are the thin letters and posts, the five roofs stay
  'heineken-experience-amsterdam',
  // Huis Marseille (2026-12-22): 19 KB uncapped; what the guard misses are the stoop rails, the banner and the steps of two neck gables
  'huis-marseille',
  // the theatre with the Rabozaal's front stage (2026-12-22): broad blocks, 4,836 triangles and 88 KB uncapped, ~20 KB capped
  'stadsschouwburg',
  // weak landmarks round 4 (2026-12-22): cable masts over a folded roof, stoops and neck gables, the villa's chimneys and the Scheepvaarthuis turrets read as lost surface
  'hortus-greenhouses', 'kloveniersburgwal-29-39', 'moco-museum', 'scheepvaarthuis',
  // round 5 (2026-12-22): balcony stacks and roof storeys of a closed block, no slender stage
  'rapenburgerstraat-220',
  // round 6 (2026-12-23): chimney stacks, finials and the thin spire of the Lydia, a canal row's gables
  'de-krakeling', 'huize-lydia', 'vondelstraat-39', 'prinsengracht-318-332',
  // the Vondelpark pavilion's balusters and dormers, and a canal row's gables (2026-12-23)
  'idfa-pavilion', 'bloemgracht-121-129',
  // round 7 (2026-12-23): the gables of 25 canal houses
  'pulitzer-amsterdam',
  // Round 8 (2026-12-23): the thin finials and glass links it misses cost 70 to 100 KB each at its 0.75 m bound.
  'jewish-museum', 'amsterdam-in-motion', 'zuiveringshal-west', 'sportstraat-gratama-noord',
  // round 9 (2026-12-23): the tower keeps its stages at the 1,200 cap; the guard only misses the open lantern's posts
  'muiderkerk',
  // round 10 (2026-12-23): the guard only misses the thin ladder on the roof, and kept 7,900 triangles for it
  'jan-swammerdam-complex',
  // a long housing row it re-baked uncapped at 74 KB, and a black tower whose dark window grid it kept for 65 KB (2026-12-22)
  'gulden-nigellestraat', 'bercylaan-801-855']);

/**
 * Housing blocks (a landmark over LOD2_BLOCK_MIN_PANDS BAG pands: Harmoniehof, De Bazel, Diamantbuurt…) are long
 * boxes under tiled roofs: their lod2 keeps the block at 800 triangles, where the 1,500 cap left ~27 KB each and the
 * whole-block lanes of 2026-12-06 pushed the set average over its 14 KB budget. 600 since 2026-12-07: at 800 the
 * 77 block models averaged 17.2 KB and took the set to 13.88 KB with each new block raising it; at 600 a block sits
 * near the average, so more of them no longer push it toward the budget.
 */
export const LOD2_BLOCK_MAX_TRIANGLES = 600;
export const LOD2_BLOCK_MIN_PANDS = 6;
const BAG_PAND = /^(NL\.IMBAG\.Pand\.)?\d{16}$/;
/** The lod2 triangle cap for a model with these suppressOsmIds. */
export function lod2CapFor(suppressOsmIds: readonly string[] | undefined): number {
  const pands = (suppressOsmIds ?? []).filter(s => BAG_PAND.test(s)).length;
  return pands >= LOD2_BLOCK_MIN_PANDS ? LOD2_BLOCK_MAX_TRIANGLES : LOD2_MAX_TRIANGLES;
}

export function lod2SimplifyOptions(id: string, extentM: number, ratio = LOD2_TRIANGLE_RATIO, errorM = LOD2_MAX_ERROR_M_BY_ID[id] ?? LOD2_MAX_ERROR_M): {ratio: number; error: number} {
  return {ratio, error: extentM > 0 ? Math.min(1, errorM / extentM) : 0.01};
}

/** `./models/x.glb` -> `./models/x.lod2.glb`. */
export function lod2Url(modelUrl: string): string {
  return modelUrl.replace(/\.glb(\?|$)/, '.lod2.glb$1');
}

/** Whether a stored lod2 is still the output of this source and the current lod2 parameters. */
export function lod2IsCurrent(record: LandmarkLodRecord | undefined, sourceHash: string | undefined, lod1SourceHash?: string | null): boolean {
  return !!record && !!sourceHash && record.sourceHash === sourceHash && record.buildVersion === (record.ordinary ? ORDINARY_LOD2_BUILD_VERSION : LOD2_BUILD_VERSION)
    && (lod1SourceHash === undefined || (record.lod1SourceHash ?? null) === lod1SourceHash);
}

/**
 * Below this footprint radius (px) a model drops to lod2; it leaves lod2 above LOD2_UPGRADE_RADIUS_PX (hysteresis, as
 * the lod1/full pair). `?landmarkLod2Px=` sweeps it.
 */
export const LOD2_DOWNGRADE_RADIUS_PX = 12;
export const LOD2_HYSTERESIS = 1.5;
/** From the air, models further than this from the view centre draw at lod2 (`?landmarkLod2M=` sweeps it). */
export const LOD2_AERIAL_M = 500;
/** ...and come back once nearer than this share of it. */
export const LOD2_AERIAL_RETURN = 0.8;

export interface LevelInputs {
  /** Footprint radius on screen at the view centre's scale. */
  radiusPixels: number;
  hasLod1: boolean;
  hasLod2: boolean;
  /** Metres from the view centre while the view is aerial (isAerialView), else null. */
  aerialDistanceM: number | null;
  /** A model the card lights stays off lod2 (it leaves the batch for its own level). */
  highlighted?: boolean;
  lod2DowngradePx?: number;
  lod2AerialM?: number;
  /** The lod1 / full boundary for this model (ordinary installs, ordinaryLod1DowngradePx); upgrade at LOD2_HYSTERESIS x it. */
  lod1DowngradePx?: number;
}

function wantsLod2(current: LandmarkLevel | null, i: LevelInputs): boolean {
  if (!i.hasLod2 || i.highlighted) return false;
  const down = i.lod2DowngradePx ?? LOD2_DOWNGRADE_RADIUS_PX, far = i.lod2AerialM ?? LOD2_AERIAL_M;
  const at = current === 'lod2';
  if (i.aerialDistanceM != null && i.aerialDistanceM > (at ? far * LOD2_AERIAL_RETURN : far)) return true;
  return at ? i.radiusPixels <= down * LOD2_HYSTERESIS : i.radiusPixels < down;
}

/**
 * The level with lod2 in play. Without a lod2 (or with lod2 not wanted) it is exactly `chooseLevel` (from lod2, the
 * no-history `initialLevel`), so street views are untouched: the aerial rule needs `aerialDistanceM`, which the
 * runtime passes only while isAerialView holds.
 */
export function chooseLandmarkLevel(current: LandmarkLevel, i: LevelInputs): LandmarkLevel {
  if (wantsLod2(current, i)) return 'lod2';
  if (!i.hasLod1) return 'full';
  const [down, up] = lod1Thresholds(i);
  return current === 'lod2' ? initialLevel(i.radiusPixels, up) : chooseLevel(current, i.radiusPixels, down, up);
}

function lod1Thresholds(i: LevelInputs): [number, number] {
  return i.lod1DowngradePx === undefined ? [LOD_DOWNGRADE_RADIUS_PX, LOD_UPGRADE_RADIUS_PX] : [i.lod1DowngradePx, i.lod1DowngradePx * LOD2_HYSTERESIS];
}

/** The level to load first with lod2 in play (no history). */
export function initialLandmarkLevel(i: LevelInputs): LandmarkLevel {
  if (wantsLod2(null, i)) return 'lod2';
  return i.hasLod1 ? initialLevel(i.radiusPixels, lod1Thresholds(i)[1]) : 'full';
}

/** `./models/x.glb` -> `./models/x.lod1.glb`. */
export function lod1Url(modelUrl: string): string {
  return modelUrl.replace(/\.glb(\?|$)/, '.lod1.glb$1');
}

/** Whether the stored lod1 is still the output of this source and these parameters. */
export function lod1IsCurrent(record: LandmarkLodRecord | undefined, sourceHash: string | undefined, lod1SourceHash?: string | null): boolean {
  return !!record && !!sourceHash && record.sourceHash === sourceHash
    && record.buildVersion === (record.ordinary ? ORDINARY_LOD1_BUILD_VERSION : record.far ? FAR_LOD1_BUILD_VERSION : LOD1_BUILD_VERSION)
    && (lod1SourceHash === undefined || (record.lod1SourceHash ?? null) === lod1SourceHash);
}

/** Ground metres per CSS pixel at a MapLibre zoom (512 px tiles) and latitude. */
export function metresPerPixel(zoom: number, latitudeDegrees: number): number {
  return (40075016.686 * Math.cos(latitudeDegrees * Math.PI / 180)) / (512 * 2 ** zoom);
}

export function footprintRadiusPixels(radiusMetres: number, zoom: number, latitudeDegrees: number): number {
  return radiusMetres / metresPerPixel(zoom, latitudeDegrees);
}

/**
 * The level a model should be drawn at. Between the two thresholds the current
 * level is kept, so a camera hovering near the boundary does not flicker.
 */
export function chooseLevel(current: LandmarkLevel, radiusPixels: number, downPx = LOD_DOWNGRADE_RADIUS_PX, upPx = LOD_UPGRADE_RADIUS_PX): LandmarkLevel {
  if (current === 'lod1') return radiusPixels > upPx ? 'full' : 'lod1';
  return radiusPixels < downPx ? 'lod1' : 'full';
}

/** The level to start loading at, with no history. */
export function initialLevel(radiusPixels: number, upPx = LOD_UPGRADE_RADIUS_PX): LandmarkLevel {
  return radiusPixels > upPx ? 'full' : 'lod1';
}

/**
 * Street chunks' lod2 (lane R4-C #245): `<chunk>.lod2.glb` beside the chunk GLB, its record in the chunk's chunks.json
 * row (`lod2`). Bump to rebuild every chunk lod2. Same simplifier, cap and error bound as the landmarks (a block face is
 * one long low mass: the bound, not the cap, decides), one primitive per source material with the pand ranges kept.
 */
export const CHUNK_LOD2_BUILD_VERSION = 4;
/**
 * Chunk lod2 simplifier settings. A block face is long and low with shallow window reveals: the landmark bound (1.25 m at
 * 2 %) flattens every window into the wall and the white frames go, so the face reads darker than its full model.
 * Swept on all 142 chunks (lane R4-C): ratio 0.1 / 0.15 m 3.52 MB, 0.25 / 0.3 m 4.73 MB, 1 / 0.1 m (the cap decides)
 * 5.34 MB.
 */
export const CHUNK_LOD2_TRIANGLE_RATIO = 1;
export const CHUNK_LOD2_MAX_ERROR_M = 0.1;

/** Whether a chunk's stored lod2 is the output of this chunk GLB (its manifest sha256) and the current parameters. */
export function chunkLod2IsCurrent(record: LandmarkLodRecord | undefined | null, sha256: string | undefined): boolean {
  return !!record && !!sha256 && record.sourceHash === sha256.slice(0, 16) && record.buildVersion === CHUNK_LOD2_BUILD_VERSION;
}

/**
 * A street chunk takes its lod2 only from the air and only when its footprint radius, projected through the camera
 * (perspective, at the chunk itself), is under this many pixels (`?chunkLod2Px=` sweeps it); it leaves lod2 above
 * LOD2_HYSTERESIS times it. Not R4-B's rule for landmarks (beyond 500 m of the view centre, or the view centre's
 * scale): in a pitched aerial view the rows in the foreground below the centre were 500 m off it yet large on screen,
 * and a block face's stand-in lost its windows and frames there (lane R4-C strips).
 */
export const CHUNK_LOD2_DOWNGRADE_PX = 12;

/**
 * Screen radius in CSS pixels of a sphere of `radius` (world units) at `centre`, through the column-major
 * `clipFromWorld` (projection x view) of a `widthPx` x `heightPx` viewport: the largest screen offset of the three axis
 * offsets. Null when the centre is behind the camera.
 */
export function projectedRadiusPx(clipFromWorld: ArrayLike<number>, centre: readonly [number, number, number], radius: number, widthPx: number, heightPx: number): number | null {
  const m = clipFromWorld;
  const ndc = (x: number, y: number, z: number): [number, number] | null => {
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (!(w > 1e-9)) return null;
    return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w];
  };
  const [cx, cy, cz] = centre, c = ndc(cx, cy, cz);
  if (!c) return null;
  let best = 0;
  for (const [dx, dy, dz] of [[radius, 0, 0], [0, radius, 0], [0, 0, radius]]) {
    const p = ndc(cx + dx, cy + dy, cz + dz);
    if (!p) continue;
    best = Math.max(best, Math.hypot((p[0] - c[0]) * widthPx / 2, (p[1] - c[1]) * heightPx / 2));
  }
  return best;
}

// ------------------------------------------------------------------ far lod1 at street level (lane landmark-residency, 2026-11-27)
// Off by default (David 2026-11-27: "Show me frames first"). At street level the level rule reads the footprint radius at
// the view centre's zoom, so a bespoke landmark 500 m down the street is drawn full like one at 30 m (250-260 k triangles
// a frame on the belt at 300-600 m, docs/perf/desktop-power-20261127.md). `?landmarkFarLod=<m>` puts a model whose eye
// distance is over <m> on its lod1, judged per model; it comes back to full once nearer than FAR_LOD_RETURN x <m>.

/** Share of the far-lod distance below which a model on lod1 returns to the ordinary rule (hysteresis). */
export const FAR_LOD_RETURN = 0.9;

/** `?landmarkFarLod=<m>` (metres, floor 50) or null (off, the default; `=0` is off too). */
export function landmarkFarLodM(search: string): number | null {
  const m = /[?&]landmarkFarLod=(\d+)/.exec(search);
  if (!m) return null;
  const v = Number(m[1]);
  return v > 0 ? Math.max(50, v) : null;
}

/**
 * The level with the far-lod rule applied to what the ordinary rule `wanted`: lod1 for a model with a lod1 whose eye
 * distance is beyond `farM` (beyond FAR_LOD_RETURN x `farM` while it is on lod1 already). Off (`farM` null), without a
 * lod1, from the air (`aerial`), or when the rule wants lod2, it is `wanted` unchanged.
 */
export function farLodLevel(current: LandmarkLevel, wanted: LandmarkLevel, distanceM: number | null, farM: number | null, hasLod1: boolean, aerial: boolean): LandmarkLevel {
  if (farM == null || !hasLod1 || aerial || wanted === 'lod2' || distanceM == null || !Number.isFinite(distanceM)) return wanted;
  return distanceM > (current === 'lod1' ? farM * FAR_LOD_RETURN : farM) ? 'lod1' : wanted;
}

// ------------------------------------------------------------------ far-form lod1, switched by distance (2026-12-12)
// The plain lod1 (15 % under 1 % of each primitive's extent) is the aerial stand-in: on a 100 m model the bound is 1 m,
// the window reveals fold, the glass quads are simplified with the wall and a far facade at street level reads blotched
// (David 2026-11-27 saw it at 300 m on the Bijenkorf, Hotel de l'Europe, the Stopera; frames of 2026-12-12 showed it at
// 600 m). Heavy models (the full GLB at or over FAR_LOD1_MIN_SOURCE_TRIANGLES, no hand-made lod1 source: the bespoke
// landmarks and the large monument ensembles) get a far-form lod1 instead: glass primitives whole (the window grid), the
// rest under FAR_LOD1_MAX_ERROR_M metres, so walls, cornices, gables, spires and window openings stay; window bars, stone
// surrounds and sub-15 cm relief fold. ~43 % of the full triangles. Such a model takes that lod1 at street level beyond
// FAR_LOD_DEFAULT_M of the eye (farLodDefaultM), and from the air too (by eye distance; lod2 still wins), with no URL flag.
// `?landmarkFarLod=<m>` still applies <m> to every model with a lod1, `?landmarkFarLod=0` turns both off,
// `?landmarkFarFormM=<m>` sweeps the distance.
// Measured 2026-12-12 (frame-counts poses, in-game frames beside `?landmarkFarLod=0`, artifacts in the lane report):
//   20 k / 400 m (this): no window, gable or tone change at westerkerk or nassaukade.
//   20 k / 300 m: the Pulitzer's canal gables lost their pale stone window surrounds.
//   3 k / 400 m: lighter canal-house models lost white window bars, and unlocked wall borders streaked across a white
//   front. Keeping frame/white/stone (2 cm bound, borders locked) costs 70-80 % of the full model and stops paying.
//   250 m saves nothing over 300 m at westerkerk, nassaukade or belt-24s (the far models there are all switched).

/** Full-GLB triangles at or over which a model's lod1 is built in the far form and switched by distance. */
export const FAR_LOD1_MIN_SOURCE_TRIANGLES = 20000;
/** Largest vertex move the far-form simplifier may make, metres (per primitive, converted to meshoptimizer's scale). */
export const FAR_LOD1_MAX_ERROR_M = 0.15;
/** Bump to rebuild every far-form lod1. */
export const FAR_LOD1_BUILD_VERSION = 3;
/** Street-level eye distance beyond which a far-form model draws its lod1 by default. */
export const FAR_LOD_DEFAULT_M = 400;

/** Whether `id`'s lod1 is built in the far form: over the threshold, and without a hand-made lod1 source (lod1-sources.ts). */
export function wantsFarLod1(sourceTriangles: number, hasLod1Source: boolean): boolean {
  return !hasLod1Source && sourceTriangles >= FAR_LOD1_MIN_SOURCE_TRIANGLES;
}

/** Primitives the far form keeps whole: glass (the window grid). */
export function farLod1KeepsWhole(materialName: string | null | undefined): boolean {
  return /glass/i.test(materialName ?? '');
}

/** meshoptimizer's error for a primitive of `primitiveExtentM` metres under the far form's metric bound. */
export function farLod1Error(primitiveExtentM: number, errorM = FAR_LOD1_MAX_ERROR_M): number {
  return primitiveExtentM > 0 ? Math.min(1, errorM / primitiveExtentM) : 0.01;
}

/**
 * On a touch device, the eye distance beyond which a model whose facade is one large image (an ordinary install's lod1
 * record has `texelsPerMetre`) comes with that image at half size. Every triangle stays, and at 300 m a phone's pixel
 * already covers a texel of the half-size image or more. Seven such offices 400-750 m off held about 100 MB
 * (2026-12-26; the iPhone closes the page at 2 GB). Other models keep their level: their lod1 loses windows this near.
 */
export const FAR_IMAGE_TOUCH_M = 300;

/**
 * The default far switch for a model whose lod1 record is `record`: FAR_LOD_DEFAULT_M for a far-form lod1,
 * FAR_IMAGE_TOUCH_M for a large facade image on a touch device, else null.
 * `?landmarkFarLod=0` turns it off; `?landmarkFarLod=<m>` replaces it (landmarkFarLodM, every model); `?landmarkFarFormM=<m>`
 * moves it for the far-form models only.
 */
export function farLodDefaultM(record: LandmarkLodRecord | undefined, search: string, coarsePointer = false): number | null {
  if (/[?&]landmarkFarLod=/.test(search)) return null;
  if (coarsePointer && record?.texelsPerMetre) return FAR_IMAGE_TOUCH_M;
  if (!record?.far) return null;
  // `?landmarkFarFormM=<m>` sweeps the distance (floor 50; 0 is off).
  const m = /[?&]landmarkFarFormM=(\d+)/.exec(search);
  if (m) return Number(m[1]) > 0 ? Math.max(50, Number(m[1])) : null;
  return FAR_LOD_DEFAULT_M;
}
