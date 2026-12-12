/**
 * Lane R1-B (#224) spots: the user's shots (map-recall2-screenshots engine/2026-11-06-user-shots/, build 69d4c65,
 * `?ride=free&engine=own`, Mac DPR 2) and the rail-look spots (scripts/own-ground/rail-shots.mjs). `center` is the
 * view centre [lng, lat], `pitch` null = the chase pitch; `band` the facade (or rail) band the sharpness probe reads,
 * fractions of the frame. Used by tests/e2e/crisp-textures.spec.ts.
 * The archive's s2/s3 file names were swapped until map-recall2-screenshots c856dd1 (2026-11-06) and now match the plan's numbering.
 */
export type CrispSpot = { name: string; center: [number, number]; zoom: number; bearing: number; pitch: number | null; band: { x0: number; y0: number; x1: number; y1: number }; /** Centre of the strip's 1:1 crop (fractions); default the band's centre. */ crop?: { x: number; y: number }; shot?: string;
  /** CSS viewport [w, h] for this spot (the user's window); default the project's. */ viewport?: [number, number];
  /** The part of the frame the user's shot shows (fractions), for strips beside it. */ shotRect?: { x0: number; y0: number; x1: number; y1: number } };

export const CRISP_SPOTS: readonly CrispSpot[] = [
  // S2: Da Costakade / Jacob van Lennepkade looking N along the Da Costagracht, from ~150 m up.
  { name: 'da-costakade', center: [4.8727, 52.3702], zoom: 17.1, bearing: -12, pitch: 70, band: { x0: 0, y0: 0.35, x1: 1, y1: 1 }, crop: { x: 0.45, y: 0.8 }, shot: 's2-da-costakade-fuzzy-windows.png' },
  // S2 at the user's pose (lane R3-B #231): solved from eight POI labels in s2-da-costakade-fuzzy-windows.png (rms 3.8
  // device px; camera 4.874700, 52.364514, 62 m up, bearing -18.35, pitch 75.2, window 1310 x 757 CSS at DPR 2; the shot
  // is the top-left 1228 x 505 CSS of that window). Facade band: the quay houses 20-300 m out, below the skyline.
  { name: 'da-costakade-user', center: [4.873608, 52.366539], zoom: 17.76, bearing: -18.35, pitch: 75.2, viewport: [1310, 757], shotRect: { x0: 0, y0: 0, x1: 1228 / 1310, y1: 505 / 757 }, band: { x0: 0, y0: 0.3, x1: 1, y1: 1 }, crop: { x: 0.75, y: 0.55 }, shot: 's2-da-costakade-fuzzy-windows.png' },
  // S2 at the chase distance: the same quay from the rider's view (windows magnified).
  { name: 'da-costakade-chase', center: [4.8738, 52.3672], zoom: 17.8, bearing: -15, pitch: null, band: { x0: 0, y0: 0.2, x1: 1, y1: 0.8 }, crop: { x: 0.3, y: 0.75 } },
  // S4: the Zuidas rail corridor between Zuid and RAI, Beatrixpark beyond, from the air looking N.
  { name: 'zuidas-rails', center: [4.8835, 52.3402], zoom: 16.7, bearing: 5, pitch: 66, band: { x0: 0, y0: 0.55, x1: 0.7, y1: 0.9 }, crop: { x: 0.35, y: 0.66 }, shot: 's4-zuidas-rails.png' },
  // S2 close: the quay from the chase camera at its nearest zoom (cells magnified: where 512 px cells can show).
  { name: 'da-costakade-near', center: [4.8738, 52.3672], zoom: 18.8, bearing: -15, pitch: null, band: { x0: 0, y0: 0.1, x1: 1, y1: 0.9 }, crop: { x: 0.3, y: 0.5 } },
  // S4 higher: under z15 the own ground is not drawn and the overview's rail lines are what shows (the user's frame).
  { name: 'zuidas-rails-high', center: [4.8835, 52.3402], zoom: 14.8, bearing: 5, pitch: 66, band: { x0: 0, y0: 0.55, x1: 0.7, y1: 0.9 }, crop: { x: 0.35, y: 0.66 }, shot: 's4-zuidas-rails.png' },
  // S4 at the user's pose (lane R3-C #232): the user's frame s4-zuidas-rails.png, the camera panned (RE-CENTER showing)
  // from a rider at the Amstel / Weesperbuurt (~2.8 km away) to the corridor south of the Beatrixpark, looking N.
  // Pitch, zoom and bearing matched by eye; the centre moved east (review 2026-11-06) until the Zuidas slab trio south
  // of the tracks (OSM w753541325-27, 86-87 m, 4.8847-4.8851 E 52.3378 N) stands at the right edge at the user's size.
  // Ten-load tables: the first guess [4.8800, 52.3396] z17, then this pose (same cell -2_-4).
  { name: 's4-zuidas-user', center: [4.8836, 52.3399], zoom: 17.45, bearing: -12, pitch: 70, band: { x0: 0, y0: 0.5, x1: 0.7, y1: 0.95 }, crop: { x: 0.35, y: 0.7 }, shot: 's4-zuidas-rails.png' },
  // GPU-cost spots (lane R2-A #228, analytic windows): the world-v1 A/B's Westerkerk (scripts/world/abSpots.ts) and the
  // look spots' Dam, chase pose, whole frame.
  { name: 'westerkerk', center: [4.8826, 52.3741], zoom: 17.8, bearing: 74, pitch: null, band: { x0: 0, y0: 0, x1: 1, y1: 1 } },
  { name: 'dam', center: [4.8926, 52.3731], zoom: 17.8, bearing: 250, pitch: null, band: { x0: 0, y0: 0, x1: 1, y1: 1 } },
  // The rail-look spots (issue #145), chase pose.
  { name: 'dijksgracht', center: [4.9180, 52.3757], zoom: 17.5, bearing: 300, pitch: null, band: { x0: 0, y0: 0.3, x1: 1, y1: 1 } },
  { name: 'piet-heinkade-east', center: [4.919002, 52.376640], zoom: 17.5, bearing: 100, pitch: null, band: { x0: 0, y0: 0.3, x1: 1, y1: 1 } },
  { name: 'zeeburg-curve', center: [4.931068, 52.374300], zoom: 17.5, bearing: 90, pitch: null, band: { x0: 0, y0: 0.3, x1: 1, y1: 1 } },
  { name: 'oostertoegang', center: [4.903754, 52.376897], zoom: 17.5, bearing: 240, pitch: null, band: { x0: 0, y0: 0.3, x1: 1, y1: 1 } },
];

/**
 * The street-depth poses (lane depth-poses, 2026-12-11) as chase-style camera fields, for the crisp specs' CRISP_EXTRA:
 * the first-person camera's centre, zoom, bearing and pitch for a rider at 52.36180, 4.86645 heading 254 deg
 * (brederode-25-wsw) and 52.36133, 4.86456 heading 249 deg (brederode-67-wsw), 1440 x 900 CSS, engine/fpsCamera.ts
 * fpsPose (eye 1.8 m, 65 deg lens, 5 deg look-down). Literals, not computed, so the .mts strip scripts that import this
 * file under plain node keep working; scripts/perf/framePoses.ts DEPTH_POSE_DEFS is the source and
 * scripts/look/streetDepthMetrics.test.ts checks the two agree. Kept out of CRISP_SPOTS so the default crisp run and its
 * gates are unchanged; tests/e2e/street-depth.spec.ts drives the real first-person camera.
 */
export const DEPTH_CRISP_SPOTS: readonly CrispSpot[] = [
  { name: 'brederode-25-wsw', center: [4.866159075525629, 52.3617490568729], zoom: 20.639058533958703, bearing: 254, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'brederode-67-wsw', center: [4.86427745622761, 52.3612637666553], zoom: 20.639073880058497, bearing: 249, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'nassaukade-506-row', center: [4.874059869877137, 52.37203302073729], zoom: 20.638730326327874, bearing: 352, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'canal-front-row', center: [4.881688519049708, 52.37483278804682], zoom: 20.63863082814422, bearing: 250, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'postwar-row', center: [4.83270822550704, 52.37927171185641], zoom: 20.638489336347966, bearing: 284, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'kinkerstraat-1903', center: [4.861308435532989, 52.3644997666553], zoom: 20.638968215254646, bearing: 249, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'rozengracht-mixed', center: [4.881868685856285, 52.37367323456091], zoom: 20.638673032912013, bearing: 68, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'c19-lennep-note', center: [4.868069979854142, 52.36482631295826], zoom: 20.638955447132712, bearing: 225, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'c19-helmers-23-sw', center: [4.876066985507277, 52.36365931295826], zoom: 20.63899355503459, bearing: 225, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'balcony-slabs-nnw', center: [4.850706443944287, 52.37732577368221], zoom: 20.638557193751826, bearing: 342, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'note-787e77e4-slant', center: [4.873951160415682, 52.36339200258014], zoom: 20.639011612460155, bearing: 327, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'note-374b9ece-gap', center: [4.873600839881447, 52.36295243390169], zoom: 20.63901487777892, bearing: 177, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'note-4bc14dee-line', center: [4.872107081362221, 52.36214108247795], zoom: 20.639053277043384, bearing: 13, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'drape-worst-233307', center: [4.860678492798102, 52.41109305828413], zoom: 20.63745284172454, bearing: 30, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'drape-dike-148501', center: [4.826591729468345, 52.373607], zoom: 20.638672934915608, bearing: 90, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'eaves-helmers-174', center: [4.865141606088773, 52.36111723456091], zoom: 20.639083087593423, bearing: 68, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'eaves-helmers-174-along', center: [4.865134136491947, 52.361176396674715], zoom: 20.639074075964473, bearing: 143, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-kwakers-2a163e97', center: [4.869142091348822, 52.36826091752205], zoom: 20.638841669005483, bearing: 167, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-reade-4c7e50dc', center: [4.86684250887007, 52.36033032658599], zoom: 20.639100849381858, bearing: 160, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-vantijen-pool-082691', center: [4.796053101852212, 52.37905655822883], zoom: 20.63848891161059, bearing: 187, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-own-render-148253', center: [4.840750121980909, 52.38312563082388], zoom: 20.638355926340324, bearing: 176, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-mottle-131851', center: [4.906362881673004, 52.4024646683084], zoom: 20.637733838317175, bearing: 312, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-stucco-156636', center: [4.889355928269399, 52.35552891752205], zoom: 20.639257392710164, bearing: 193, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-stucco-179904', center: [4.891700114930436, 52.36076442468406], zoom: 20.63909098902031, bearing: 257, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'bellamy-run-colour-wsw', center: [4.865297377897888, 52.36690178531241], zoom: 20.63888957904805, bearing: 247, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'jph-run-colour-nnw', center: [4.864538541010978, 52.361745543762005], zoom: 20.639065945830893, bearing: 339, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'reyer-anslo-run-colour-nnw', center: [4.860410635393095, 52.35825236155151], zoom: 20.639179956935553, bearing: 338, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'nicolaas-maes-run-colour-wsw', center: [4.877409653369527, 52.353967788046816], zoom: 20.639312168314746, bearing: 250, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'kanaal-run-colour-ene', center: [4.858478605218744, 52.36098023456091], zoom: 20.63908756072373, bearing: 68, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'hacquart-run-colour-ene', center: [4.873422776287633, 52.35270511233143], zoom: 20.639357311626416, bearing: 72, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'van-eeghen-run-colour-ene', center: [4.876343566412728, 52.35821421468759], zoom: 20.639177965455943, bearing: 67, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'jvlennep-run-colour-ene', center: [4.875011513782808, 52.366758172816986], zoom: 20.638899082374618, bearing: 66, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-tobrick-067272', center: [4.82027063905832, 52.376799456046484], zoom: 20.63856268223615, bearing: 189, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-tobrick-064476', center: [4.821938055090712, 52.37617221936018], zoom: 20.63858323108722, bearing: 192, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-tosmooth-063906', center: [4.815840866660869, 52.38271768111351], zoom: 20.638374650018353, bearing: 264, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-tosmooth-069165', center: [4.8320072129322, 52.381161711856414], zoom: 20.638427583976142, bearing: 284, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-r10-tobrick-2094946', center: [4.817796108375373, 52.34921802073729], zoom: 20.63947523504093, bearing: 8, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-r10-tobrick-2123867', center: [4.851269223936924, 52.37950771185641], zoom: 20.63848162569998, bearing: 284, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'wall-r10-tosmooth-2130323', center: [4.8615076343723285, 52.32717877445695], zoom: 20.64018815966095, bearing: 269, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'run-design-brederode-32-60', center: [4.865641109177563, 52.36170957531594], zoom: 20.639062843953447, bearing: 283, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'run-design-javastraat-1942hpt', center: [4.933111647517321, 52.36353695348126], zoom: 20.638997702070174, bearing: 227, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'run-design-mixed-1vl66oa', center: [4.87592664107927, 52.356026264270845], zoom: 20.639241919143526, bearing: 212, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'run-design-mixed-2zqsw7', center: [4.875975467122875, 52.356664515038126], zoom: 20.63922164641198, bearing: 221, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'run-design-mixed-4prmi', center: [4.8767333640719235, 52.35757047618268], zoom: 20.63919588861461, bearing: 97, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'grille-bilder-3589e9d3', center: [4.872441251630455, 52.362211423734166], zoom: 20.639051024070323, bearing: 349, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'return-bilder-133467-eb79eb08', center: [4.87226468709532, 52.367424], zoom: 20.638874882985707, bearing: 90, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'bare-box-092454-426e6067', center: [4.86083786165823, 52.35802442113495], zoom: 20.639186976050045, bearing: 31, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'curved-front-237084', center: [4.877162410021493, 52.35858023456091], zoom: 20.639165918543178, bearing: 292, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'curved-front-105700', center: [4.856106297183643, 52.35437335332199], zoom: 20.639295716395868, bearing: 209, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'curved-front-103370', center: [4.856580734843725, 52.35103116522278], zoom: 20.63940852354487, bearing: 255, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'flat-roof-overtoom-14061b55', center: [4.856712122156618, 52.358043477975144], zoom: 20.639176300445033, bearing: 216, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'flat-roof-109385', center: [4.858232734525853, 52.366176127142616], zoom: 20.63892119110209, bearing: 337, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'flat-roof-116316', center: [4.860486437391859, 52.368540988434916], zoom: 20.63883245901335, bearing: 190, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'flat-roof-114520', center: [4.86083945693385, 52.366606750163406], zoom: 20.63890727932182, bearing: 341, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'annex-168437', center: [4.8768262588868, 52.37425371185641], zoom: 20.638653270088543, bearing: 284, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'annex-228520', center: [4.864842423731416, 52.35221482718302], zoom: 20.63936899694664, bearing: 114, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'narrow-facet-146821', center: [4.866187558973859, 52.37244865979725], zoom: 20.63871657493232, bearing: 344, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'narrow-facet-156087', center: [4.876032251983224, 52.365005947940844], zoom: 20.638958190171547, bearing: 44, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'narrow-facet-107090', center: [4.862304505412052, 52.3552637666553], zoom: 20.639269764844105, bearing: 111, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'grates-swapfiets-31ab9a46', center: [4.8707416604047165, 52.370260225543056], zoom: 20.638782357626933, bearing: 89, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-evertsen-085815-hudsonhof', center: [4.852343961683999, 52.36997799195472], zoom: 20.63878800805245, bearing: 125, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-baerle-237282-willemspark', center: [4.8780354128597505, 52.35813323456091], zoom: 20.639180511937287, bearing: 292, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'seam-ah-mendoza-12d40e24', center: [4.883864642292621, 52.37378345604649], zoom: 20.638661207935616, bearing: 189, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'dam-blank-red-b9fa4591', center: [4.89305476086185, 52.37217464667801], zoom: 20.638725002178138, bearing: 29, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'dam-nieuwe-kerk-wall-7c214fe8', center: [4.891970578509369, 52.37357473572916], zoom: 20.638679108668526, bearing: 328, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'note-1038017a-hart-bars', center: [4.902003506473714, 52.36579574365865], zoom: 20.638933829083243, bearing: 343, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'note-742e70e9-rokin-bars', center: [4.892346892850566, 52.37020509354973], zoom: 20.63878510119055, bearing: 280, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'note-d0092e2e-rokin-accents', center: [4.89236409462266, 52.37041542113495], zoom: 20.638782357626933, bearing: 329, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'dice-keizersgracht-172282', center: [4.884824380848145, 52.36749011609329], zoom: 20.638878736642923, bearing: 5, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'dice-singel-177238', center: [4.888022651307273, 52.371835521818966], zoom: 20.638736630341963, bearing: 345, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'dice-keizersgracht-175658', center: [4.891317073692158, 52.363674991954724], zoom: 20.63899384891963, bearing: 235, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'seam-damstraat-65294b6d', center: [4.8945873669553, 52.37207060482143], zoom: 20.638718175461786, bearing: 215, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-ground-zaanhof-094000', center: [4.872183908870287, 52.39188355822883], zoom: 20.638069729370372, bearing: 173, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-ground-lennepkade-236701', center: [4.8764207321581345, 52.366092721887185], zoom: 20.638919199052776, bearing: 82, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-ground-marnix-169033', center: [4.877728951255223, 52.376570522024856], zoom: 20.638581009612302, bearing: 36, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-ground-evertsen-070651', center: [4.85351823841295, 52.370429721887184], zoom: 20.638777556370584, bearing: 278, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-grid-evertsen-91-135', center: [4.8524679778885, 52.37001991212191], zoom: 20.638791045549855, bearing: 81, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'fronts-evertsen-97-glassblocks', center: [4.853312346626268, 52.37031347818103], zoom: 20.63877468213691, bearing: 165, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'fronts-baerle-122051-dormers', center: [4.877706428449572, 52.358884785312405], zoom: 20.639151357561843, bearing: 247, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
  { name: 'fronts-evertsen-61-shoppiers', center: [4.855134347195639, 52.37063447818103], zoom: 20.63876419763895, bearing: 165, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-upper-hooft-254583', center: [4.880894513897, 52.360201891929066], zoom: 20.639110187241062, bearing: 265, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-upper-marnix-174914', center: [4.87706752166565, 52.375567631640095], zoom: 20.638613579808787, bearing: 39, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-wall-zaanhof-109397', center: [4.872082212310217, 52.39226942373417], zoom: 20.63806904293795, bearing: 349, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
 { name: 'return-wall-evertsen-126620', center: [4.855709663755393, 52.37074277445694], zoom: 20.638766386002136, bearing: 91, pitch: 85, band: { x0: 0, y0: 0.3, x1: 1, y1: 0.75 }, viewport: [1440, 900] },
];
