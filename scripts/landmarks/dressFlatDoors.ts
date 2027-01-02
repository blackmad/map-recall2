import * as T from 'three';
import {flatDarkPatches, type FlatDark, type PatchScene} from './flatDarkPatches';
import {panelRects} from './street-door-kit';

/**
 * Leaves for doorways a builder left as a flat dark patch (flatDarkPatches.ts): raised panels, a handle and the joint between
 * two leaves, or steel rails and long handles where the photo shows a glazed door; glass behind bars (`bars`) or pale bars alone (`grille`) for a basement window. Runs at export on the
 * models listed below, each of whose doorways was looked at beside a street photo first. `as` changes one patch, by its
 * position in the model (within half a metre), and `high` stops the leaves below an arch; `window` is a shop or cellar window, `slats` a roller or garage door. `leave` is for a patch that really is dark and flat (an open
 * passage, cladding); `open` for one still to be looked at, which stays in the count of flat-doors-report.ts.
 */
type Look = 'panels' | 'field' | 'glass' | 'window' | 'slats' | 'bars' | 'grille' | 'leave' | 'open';
export type Dress = {doors: Look; basements: Look; as?: Array<{at: [number, number]; look: Look; leaves?: number; high?: number}>; framed?: boolean; slim?: boolean; /** a curved front: see flatDarkPatches */ exact?: boolean; /** the part the builder's bare door leaves are in (`plainLeaves`): each is found on its own, whatever dark back or bars are round it */ leaf?: string; /** the part whose colour the panels follow, where a brick is called `bronze` or `green` */ tone?: string};
export const DRESSED_DOORS: Readonly<Record<string, Dress>> = {
  // ---- doors cut into plain walls (`<id>-wall-windows.json`), each beside its street photo (31 December 2026); the models' other doorways are still to be looked at ----
  // a flat steel door
  'afas-live': {doors: 'open', basements: 'open', as: [{at: [34.97, 61.22], look: 'leave'}]},
  'american-hotel': {framed: true, exact: true, slim: true, doors: 'window', basements: 'bars', as: [{at: [12.55, -17.94], look: 'window'}]},
  // open stairs up to the front doors are dark; the double door on the Maasstraat has two leaves
  'baanders-roosevelt-maasstraat': {doors: 'window', basements: 'open', as: [{at: [-104.43, 73.64], look: 'leave'}, {at: [-95.15, 89.50], look: 'leave'}, {at: [-96.33, 47.03], look: 'leave'}, {at: [-80.19, 37.61], look: 'leave'}, {at: [-79.68, 37.31], look: 'leave'}, {at: [-63.52, 27.89], look: 'leave'}, {at: [-83.26, 90.07], look: 'panels', leaves: 2}]},
  // open stairs up to the front doors
  'baanders-roosevelt-midden': {doors: 'open', basements: 'open', as: [{at: [19.23, -20.39], look: 'leave'}, {at: [70.33, -50.2], look: 'leave'}, {at: [35.95, -30.14], look: 'leave'}, {at: [52.9, -40.03], look: 'leave'}]},
  // open stairs up to the front doors
  'baanders-roosevelt-oost': {doors: 'window', basements: 'open', as: [{at: [148.40, -90.47], look: 'panels'}, {at: [87.28, -60.08], look: 'leave'}, {at: [86.78, -59.79], look: 'leave'}, {at: [121.16, -79.85], look: 'leave'}, {at: [103.72, -69.68], look: 'leave'}, {at: [120.67, -79.56], look: 'leave'}, {at: [104.22, -69.97], look: 'leave'}, {at: [137.34, -89.29], look: 'leave'}]},
  // open stairs up to the front doors
  'baanders-roosevelt-west': {doors: 'open', basements: 'open', as: [{at: [-30.41, 8.57], look: 'leave'}, {at: [-14.24, -0.86], look: 'leave'}, {at: [2.37, -10.55], look: 'leave'}, {at: [-30.9, 8.86], look: 'leave'}, {at: [-47.1, 18.32], look: 'leave'}]},
  'bloemgracht-20-36': {tone: 'dark', doors: 'panels', basements: 'open', as: [{at: [-10.01, 13.6], look: 'panels'}, {at: [30.8, -1.14], look: 'panels'}]},
  'boomkerk': {doors: 'open', basements: 'open', as: [{at: [-10.75, 24.87], look: 'grille', high: 2.9}, {at: [-14.03, 22.55], look: 'grille', high: 2.9}, {at: [11.42, 9.45], look: 'panels', leaves: 2}]},
  // the open way into the car park
  'byzantium': {doors: 'open', basements: 'open', as: [{at: [-12.42, -12.25], look: 'leave'}]},
  // glass behind the arcade
  'carlton-hotel': {doors: 'open', basements: 'open', as: [{at: [7.88, -21.54], look: 'window'}, {at: [9.1, -29.67], look: 'window'}]},
  'ceramiquelaan-437': {doors: 'open', basements: 'open', as: [{at: [36.09, 28.23], look: 'glass', leaves: 2}, {at: [-5.8, 40.82], look: 'glass', leaves: 2}]},
  // louvred steel doors
  'fire-station-zebra': {doors: 'open', basements: 'open', as: [{at: [12.41, -14.48], look: 'slats'}]},
  'generator-mauritskade': {doors: 'open', basements: 'open', as: [{at: [1.21, -4.80], look: 'panels'}, {at: [-12.39, 21.82], look: 'glass', leaves: 2}]},
  'kinkerstraat-120-138': {doors: 'open', basements: 'open', as: [{at: [-31.23, 1.69], look: 'panels'}, {at: [14.12, 6.75], look: 'panels'}, {at: [12.63, 7.39], look: 'panels'}]},
  'kuipers-talmastraat': {doors: 'panels', basements: 'open', as: [{at: [-81.01, 22.4], look: 'panels'}, {at: [-82.93, 13.73], look: 'panels'}]},
  // a bare black door behind a book case
  'kuipers-vaartstraat': {doors: 'leave', basements: 'open', as: [{at: [76.34, -54.12], look: 'leave'}]},
  'lippits-hilligaert': {doors: 'panels', basements: 'open', as: [{at: [67.23, -42.93], look: 'panels'}, {at: [70.7, -23.46], look: 'panels', leaves: 2}, {at: [70.52, -21.37], look: 'panels', leaves: 2}]},
  'lippits-vangogh-noord': {doors: 'open', basements: 'open', as: [{at: [65.32, -4.87], look: 'field'}, {at: [65.32, -4.87], look: 'field'}, {at: [27.73, -3.89], look: 'panels'}]},
  'lippits-vangogh-zuid': {doors: 'panels', basements: 'field', as: [{at: [-32.88, -6.56], look: 'panels'}, {at: [-32.78, -7.76], look: 'panels'}]},
  // white bars
  'lloyd-hotel': {doors: 'open', basements: 'grille', as: [{at: [-11.02, -10.1], look: 'grille'}, {at: [-9.86, -9.77], look: 'grille'}]},

  // the open way into the car park
  'motorkade-1': {doors: 'open', basements: 'open', as: [{at: [-16.95, -9.06], look: 'leave'}]},
  'nassaukerk': {doors: 'open', basements: 'open', as: [{at: [-6.45, -19.6], look: 'panels'}]},
  'noorderkerk': {doors: 'panels', basements: 'open', as: [{at: [11.5, -23.06], look: 'panels', leaves: 2}, {at: [8.42, 17.23], look: 'panels'}]},
  'oba-geuzenveld': {doors: 'open', basements: 'open', as: [{at: [0.52, -10.83], look: 'panels'}, {at: [-4.47, -10.73], look: 'panels'}]},
  'orgelpark': {doors: 'open', basements: 'open', as: [{at: [-9.22, 9.49], look: 'panels'}]},
  'oudezijds-achterburgwal-151-155': {doors: 'open', basements: 'open', as: [{at: [-3.03, 7.89], look: 'panels'}, {at: [-8.76, 5.48], look: 'window'}]},
  // the roller door
  'politiebureau-postjesweg': {doors: 'open', basements: 'open', as: [{at: [-13.19, -5.01], look: 'slats'}]},
  // the garage door
  'q-factory': {doors: 'panels', basements: 'open', as: [{at: [28.48, -17.98], look: 'slats'}]},
  'reinwardt-academie': {doors: 'open', basements: 'open', as: [{at: [15.68, -7.43], look: 'panels', leaves: 2}]},
  // a flat steel door
  'sloterparkbad': {doors: 'open', basements: 'open', as: [{at: [-38.22, -0.5], look: 'leave'}]},
  'spuistraat-172': {doors: 'open', basements: 'open', as: [{at: [-21.07, 9.63], look: 'leave'}, {at: [-7.77, 30.12], look: 'panels', leaves: 2}]},
  // flush black doors with a letter plate
  'staal-pythagoras-zuid': {doors: 'open', basements: 'open', as: [{at: [80.84, 102.94], look: 'leave'}, {at: [66.29, 118.17], look: 'leave'}]},
  'stuyt-hilligaert-noord': {doors: 'panels', basements: 'open', as: [{at: [15.03, -3.61], look: 'panels'}]},
  'stuyt-israelskade': {doors: 'panels', basements: 'open', as: [{at: [63.39, 9.99], look: 'panels', leaves: 2, high: 1.9}, {at: [16.6, 6.42], look: 'panels', leaves: 2}, {at: [53.52, 10.62], look: 'panels'}, {at: [14.54, 6.23], look: 'panels', leaves: 2}]},
  'tweede-atjehstraat-2': {doors: 'panels', basements: 'open', as: [{at: [11.4, 13.3], look: 'window'}, {at: [-32.38, -19.18], look: 'panels', leaves: 2}, {at: [-8.30, -28.74], look: 'slats'}, {at: [-11.93, -27.31], look: 'glass', leaves: 2}]},
  'west-india-house': {doors: 'open', basements: 'open', as: [{at: [-7.90, -20.98], look: 'glass', high: 2.4}, {at: [-0.74, 1.6], look: 'panels', leaves: 2}]},
  'west-indisch-pakhuis': {doors: 'panels', basements: 'grille', as: [{at: [-21.44, -2.77], look: 'glass'}, {at: [-17.42, -5.44], look: 'field'}, {at: [-14.00, -7.73], look: 'field'}, {at: [-10.03, -10.37], look: 'field'}, {at: [2.47, -12.96], look: 'window'}, {at: [8.92, 7.8], look: 'panels', leaves: 2}]},
  'westerdok-748': {doors: 'open', basements: 'open', as: [{at: [22.4, 64.85], look: 'window'}, {at: [24.92, 65.33], look: 'window'}]},
  'willem-de-zwijgerkerk': {doors: 'open', basements: 'open', as: [{at: [6.53, -10.29], look: 'panels', high: 1.9}, {at: [-13.32, -7.54], look: 'panels'}, {at: [-16.14, -6.09], look: 'panels', leaves: 2}, {at: [-1, 23.71], look: 'panels', leaves: 2}]},
  'zaandammerplein-blok-a-oost': {doors: 'open', basements: 'open', as: [{at: [32.62, 0.71], look: 'panels'}]},
  'zaandammerplein-blok-a-west': {doors: 'open', basements: 'open', as: [{at: [-34.99, 0.03], look: 'panels'}]},
  // flat steel escape doors; two loading gates
  'ziggo-dome': {doors: 'open', basements: 'open', as: [{at: [34.51, 33.08], look: 'leave'}, {at: [23.21, 39.3], look: 'leave'}, {at: [11.92, 45.53], look: 'leave'}, {at: [0.56, 51.78], look: 'leave'}, {at: [-22.03, 64.23], look: 'leave'}, {at: [-44.63, 76.68], look: 'leave'}, {at: [-52.13, 76.83], look: 'slats'}, {at: [-55.05, 71.52], look: 'slats'}, {at: [-10.73, 58], look: 'leave'}, {at: [-33.32, 70.45], look: 'leave'}]},
  // ---- models of 26 December 2026, each beside its street photo ----
  // the dark letter box beside the church door
  'dorpskerk-durgerdam': {doors: 'leave', basements: 'leave'},
  // the tower door has its panels already (October 2025); the three doors on the closed yard are not seen from a street, so they follow it
  'el-ouma-mosque': {doors: 'panels', basements: 'leave', as: [{at: [-19.54, -17.72], look: 'leave'}]},
  // two dark leaves with a handle, under a flat arch (July 2025)
  'sint-pancratiuskerk-sloten': {doors: 'panels', basements: 'leave', as: [{at: [-13.26, 12.1], look: 'panels', leaves: 2, high: 2.5}]},
  // a flush black door; its letter plate is drawn
  'herengracht-149': {doors: 'leave', basements: 'leave'},
  // dark plinth boards under the shop windows
  'herengracht-245a': {doors: 'leave', basements: 'leave'},
  // the front door up the stoep has its panels already; the two leaves of the shop below it
  'keizersgracht-248': {doors: 'leave', basements: 'panels'},
  'kloveniersburgwal-17': {doors: 'panels', basements: 'panels'},
  // the smooth board at the foot of the glazed warehouse doors; the small door beside them has panels
  'kloveniersburgwal-21': {doors: 'panels', basements: 'panels', as: [{at: [-11.61, -6.24], look: 'leave'}]},
  // the dark strip of tiles under a window
  'koninkrijkszaal-ganzenhoef': {doors: 'leave', basements: 'leave'},
  // the plain black leaves of the front door, the side door; black boards under the arched windows (March 2023)
  'looiersgracht-70': {doors: 'panels', basements: 'leave', as: [{at: [7.31, 10], look: 'panels', leaves: 2}]},
  // steel and glass doors in the terrace fronts, the others are closed; the door in the glass corner is one dark pane between the bars drawn round it
  'louise-wentstraat-230': {doors: 'panels', basements: 'leave', as: [{at: [11.96, -68.74], look: 'leave'}, {at: [-36.38, 10.05], look: 'glass'}, {at: [3.43, 16.04], look: 'glass'}, {at: [29.34, -9.67], look: 'glass'}]},
  // the board at the foot of the glazed green doors, two doors on the street and one behind (photos of 2025)
  'bitterzoet': {doors: 'leave', basements: 'leave'},
  // black doors and cellar doors that have their two panels a leaf; the double door up the steps of the white house is still bare
  'nieuwe-herengracht-93-143': {doors: 'panels', basements: 'leave', as: [{at: [7.19, 11.41], look: 'panels'}]},
  // black doors between white posts and the workshop's gates have their panels; two on the side fronts are bare
  'marinekazerne-kattenburgerstraat': {doors: 'panels', basements: 'leave'},
  // the glazed shop door under the arched light on the corner
  'nieuwe-spiegelstraat-46-52': {doors: 'glass', basements: 'leave'},
  // the panelled door on the side street; barred cellar lights
  'nieuwmarkt-14': {doors: 'panels', basements: 'bars'},
  'spuistraat-242-250': {doors: 'glass', basements: 'leave'},
  // black doors with cross rails and a letter plate, all 19 of them (panoramas of 2022 and July 2025)
  'stuyt-hilligaert-zuid': {doors: 'panels', basements: 'bars'},
  // the front doors up their stoeps on the Kloveniersburgwal and the panelled service doors on the Nieuwe Doelenstraat side
  'binnengasthuis-kloveniersburgwal': {doors: 'panels', basements: 'bars'},
  'wittenburgergracht-5-71': {doors: 'panels', basements: 'bars'},
  // the green synagogue doors have their panels already; what is found there are two of those panels
  'jewish-museum': {doors: 'panels', basements: 'leave'},
  'muiderkerk': {doors: 'panels', basements: 'leave'},
  // the open bicycle passage under the building on the Markenplein side is dark; the staff entrance has two grey leaves
  'nfta-markenplein': {doors: 'leave', basements: 'leave', as: [{at: [13.12, 33.61], look: 'panels'}]},
  'sint-nicolaaslyceum': {doors: 'leave', basements: 'leave'},
  // barred cellar windows on the Kleine-Gartmanplantsoen side; the rest are the sides of the terrace stairs
  'de-balie': {doors: 'leave', basements: 'leave', as: [{at: [24.11, 5.76], look: 'leave'}, {at: [14.04, -15.98], look: 'leave'}, [13.04, -17.98], [24.58, 6.76], [13.62, -17.02], [23.64, 4.72], [24.11, 5.76], [14.05, -15.98]].map(at => ({at: at as [number, number], look: 'grille' as const}))},
  // ---- busiest streets first, batch 1 (25 December 2026) ----
  // the two front doors on the Kloveniersburgwal; barred cellar lights
  'trippenhuis': {doors: 'panels', basements: 'bars'},
  // panels of a door that has them already
  'muntplein-1': {doors: 'leave', basements: 'leave'},
  // the steel garage doors; the two entrances are glass
  'spaarbank-singel-548': {framed: true, doors: 'glass', basements: 'leave', as: [{at: [21.95, -14.28], look: 'window'}, {at: [-7.29, -14.76], look: 'window'}, {at: [-24.41, 26.64], look: 'panels'}]},
  // two green plank doors
  'munttoren-amsterdam': {doors: 'panels', basements: 'leave'},
  // the cellar shop windows in pairs under an arch, and the glazed way in
  // steel double doors, barred cellar lights; the shop door has steps there
  'telefooncentrale-spuistraat': {framed: true, doors: 'panels', basements: 'bars', as: [{at: [-15.55, -7], look: 'leave'}, {at: [-14.63, -13.78], look: 'leave'}]},
  'lloyd-prins-hendrikkade-33': {doors: 'panels', basements: 'leave'},
  // the green store doors on the Nieuwezijds Voorburgwal
  'nieuw-engeland': {doors: 'panels', basements: 'leave'},
  // the small shops against the church, and its own doors
  'westerkerk': {slim: true, doors: 'panels', basements: 'leave'},
  // barred cellar lights; the other two are the shadow under the stoep
  'huis-met-de-kolommen': {doors: 'leave', basements: 'bars', as: [{at: [3.41, -17.73], look: 'leave'}, {at: [4.29, -17.54], look: 'leave'}]},
  // the gate on the Zeedijk and the side door
  'sint-olofskapel': {doors: 'panels', basements: 'leave'},
  // the small cellar hatch
  'schreierstoren': {doors: 'panels', basements: 'panels'},
  'prins-hendrikkade-138-141': {doors: 'panels', basements: 'leave'},
  // dark poster cases on the brick, not doors
  'stadsschouwburg': {doors: 'leave', basements: 'leave'},
  // glass between the piers along the Amstel
  'stadhuis': {doors: 'window', basements: 'leave'},
  'oosterkerk': {doors: 'panels', basements: 'leave'},
  'oostenburgergracht-15': {framed: true, doors: 'panels', basements: 'bars'},
  // cellar lights on the Dam; no street photo shows the doors of the alley
  'krasnapolsky': {framed: true, doors: 'open', basements: 'bars'},
  // the gates, the tall window low in the choir wall, the shop door
  'nieuwe-kerk': {framed: true, doors: 'panels', basements: 'leave', as: [{at: [-38.40, 27.07], look: 'panels'}, {at: [4.76, -30.43], look: 'window'}, {at: [-38.4, 27.07], look: 'glass'}]},
  // barred cellar windows all round
  'droogbak': {framed: true, slim: true, doors: 'leave', basements: 'bars', as: [{at: [-22.24, -16.23], look: 'leave'}, {at: [-22.59, -16.51], look: 'open'}]},
  'politiebureau-raampoort': {doors: 'panels', basements: 'leave'},
  'plein-willemspoort': {doors: 'glass', basements: 'leave', as: [{at: [39.27, 22.75], look: 'panels'}]},
  // a roller shutter with a painting on it
  'escape-rembrandtplein': {doors: 'slats', basements: 'leave'},
  'roode-bioscoop': {doors: 'panels', basements: 'leave'},
  'morgan-mees': {doors: 'panels', basements: 'leave'},
  // the glass doors under the arches, small cellar windows
  'scheepvaartmuseum': {framed: true, doors: 'glass', basements: 'window', as: [{at: [15.23, 28.27], look: 'open'}]},
  'spiegelhof': {doors: 'panels', basements: 'leave'},
  'universiteitstheater': {doors: 'panels', basements: 'bars'},
  // low cellar lights in white frames
  'kleine-komedie': {doors: 'panels', basements: 'window'},
  'perdu': {doors: 'panels', basements: 'leave'},
  'kloveniersburgwal-91-97': {doors: 'panels', basements: 'leave'},
  // the front door on its stoep, the cellar doors under it
  'kloveniersburgwal-99-103': {doors: 'panels', basements: 'panels'},
  // the double corner door
  'metz-keizersgracht-455': {doors: 'panels', basements: 'leave'},
  'torture-museum': {doors: 'panels', basements: 'leave'},
  // the two low patches are cash machines
  'haarlemmerplein-2': {framed: true, doors: 'panels', basements: 'leave'},
  'krijtberg': {doors: 'panels', basements: 'leave'},
  // two garage doors with slats
  'prinseneiland-workshops': {doors: 'panels', basements: 'leave', as: [{at: [10.56, 6.92], look: 'slats'}, {at: [7.76, -5.4], look: 'slats'}]},
  // the open arcade is dark; shop windows on the square, doors on the Reguliersdwarsstraat side, barred lights
  'utrechtsestraat-9-17': {framed: true, doors: 'leave', basements: 'bars', as: [{at: [-25.75, -32.23], look: 'window'}, {at: [-27.02, -38.07], look: 'window'}, {at: [-23.18, -20.39], look: 'window'}, {at: [-24.46, -26.28], look: 'window'}, {at: [-8.57, -52.48], look: 'window'}, {at: [-2.46, -52.13], look: 'window'}, {at: [3.02, -51.81], look: 'window'}, {at: [7.84, -51.53], look: 'window'}, {at: [-13.95, -52.8], look: 'window'}, {at: [1.64, 35.57], look: 'panels'}, {at: [7.57, 33.78], look: 'panels'}, {at: [4.61, 34.67], look: 'panels'}, {at: [-24.72, -16.68], look: 'panels'}]},
  // an open passage through the house
  'haarlemmerdijk-32-36': {doors: 'leave', basements: 'leave'},
  // the feet of two loading doors
  'squash-city': {doors: 'open', basements: 'leave'},
  'haarlemmerdijk-52-58': {doors: 'panels', basements: 'leave'},
  // the dark step under the shop doors
  'broekmans-koningsplein': {doors: 'leave', basements: 'leave'},
  // ends of the step
  'felix-meritis': {doors: 'leave', basements: 'leave'},
  // models at the size limit: their face directions are stored in 8 bits (NORMAL8_IDS), which makes room
  'magna-plaza': {framed: true, slim: true, doors: 'grille', basements: 'grille', as: [{at: [28.92, -10.68], look: 'glass', high: 2.6}, {at: [25.03, 1.97], look: 'glass', high: 2.6}]}, // barred cellar windows; the doors stop where their arch begins
  'raadhuisstraat-galerij': {doors: 'panels', basements: 'leave', as: [{at: [-54.45, -42.65], look: 'glass'}, {at: [-57.42, -30.06], look: 'glass'}, {at: [43.26, 17.74], look: 'glass'}]},
  'hugo-de-vries-laboratorium': {framed: true, doors: 'glass', basements: 'window'},
  'de-beurs-van-berlage': {framed: true, slim: true, doors: 'panels', basements: 'bars', as: [{at: [28.79, -55.31], look: 'leave'}]}, // barred cellar lights; the big arch is an open porch
  // busiest streets first, batch 2 (25 December 2026)
  'tweede-hugo-de-grootstraat-43': {doors: 'leave', basements: 'leave'}, // the mouth of a garage
  'singelkerk': {doors: 'panels', basements: 'bars', as: [{at: [-12.37, 17.78], look: 'leave'}, {at: [-13.08, 16.96], look: 'leave'}, {at: [-12.37, 17.78], look: 'open'}, {at: [-13.08, 16.96], look: 'open'}]},
  'dijkman-muziek': {doors: 'glass', basements: 'leave'},
  'zeeburgerpad-rij': {doors: 'panels', basements: 'leave'},
  'herengracht-475': {doors: 'panels', basements: 'leave'},
  'het-nieuwe-huis': {doors: 'panels', basements: 'leave'},
  'pulitzer-amsterdam': {doors: 'leave', basements: 'leave'}, // panels of doors that are drawn
  'moulin-rouge-amsterdam': {framed: true, doors: 'window', basements: 'leave', as: [{at: [-3.81, -5.7], look: 'panels'}]},
  'port-van-cleve': {doors: 'panels', basements: 'leave'},
  'museum-of-bags-and-purses': {doors: 'panels', basements: 'leave'},
  'rioolgemaal-zeeburgerdijk': {doors: 'panels', basements: 'leave'},
  'plein-raster': {doors: 'panels', basements: 'leave'},
  'maagdenhuis': {doors: 'window', basements: 'leave'}, // tall bays with a window over a barred cellar light
  'theo-thijssen-museum': {doors: 'leave', basements: 'leave'},
  'weesperplein-4': {framed: true, doors: 'panels', basements: 'leave', as: [{at: [24.23, -26.04], look: 'window'}, {at: [24.23, -26.04], look: 'glass'}, {at: [-21.97, 3.61], look: 'slats'}]},
  'herengracht-476': {doors: 'panels', basements: 'leave'},
  'waag': {framed: true, doors: 'window', basements: 'leave'}, // the glazed doors between red shutters
  'tropenmuseum': {doors: 'panels', basements: 'leave'},
  'hotel-v-frederiksplein': {doors: 'leave', basements: 'leave'}, // the foot of a steel gate
  'artis-library': {doors: 'leave', basements: 'leave'},
  'joods-verzetsmonument': {doors: 'leave', basements: 'leave'}, // the monument is black stone
  'astoria': {doors: 'panels', basements: 'leave'},
  'petrus-en-paulus-kerk': {framed: true, doors: 'panels', basements: 'bars'},
  'mauritskade-61': {doors: 'window', basements: 'leave'},
  'naco-house': {doors: 'panels', basements: 'leave'},
  'welgelegen': {doors: 'leave', basements: 'leave'},
  'de-coenen-coenenstraat': {doors: 'panels', basements: 'leave'},
  'weltevreden': {doors: 'leave', basements: 'leave'},
  'harmoniehof-coenen': {doors: 'panels', basements: 'leave'},
  'aurora-overtoom': {doors: 'glass', basements: 'leave'},
  'eldering-dacostastraat-6-8': {doors: 'panels', basements: 'leave'},
  'bungehuis': {framed: true, doors: 'leave', basements: 'bars', as: [{at: [-22.16, 3.30], look: 'leave'}]}, // barred cellar lights all round
  'amstel-179': {doors: 'panels', basements: 'leave'},
  'damrak-37': {doors: 'leave', basements: 'leave'},
  'apollo-hotel': {doors: 'panels', basements: 'leave'},
  'andaz-prinsengracht': {doors: 'leave', basements: 'leave', as: [{at: [-22.66, -1.1], look: 'glass'}]}, // the open drive under the hotel, and its glass door
  'school-raamplein-1': {doors: 'panels', basements: 'leave'},
  'soundgarden': {doors: 'panels', basements: 'leave'},
  'diamant-museum': {doors: 'panels', basements: 'leave'},
  'de-nederlandsche-bank': {doors: 'leave', basements: 'leave'}, // the open ground floor between the columns
  'prinsengracht-808': {doors: 'panels', basements: 'leave'},
  'sarphatistraat-47': {doors: 'panels', basements: 'leave'},
  'houten-huys': {doors: 'panels', basements: 'leave'},
  'yab-yum-singel': {doors: 'panels', basements: 'leave'},
  'citroen-zuid': {doors: 'leave', basements: 'leave', as: [{at: [-10.74, 50.62], look: 'slats'}, {at: [-23.71, -10.7], look: 'open'}]}, // gaps between showroom panes
  'school-marnixstraat-2': {doors: 'panels', basements: 'leave'},
  'gratama-apollolaan': {doors: 'panels', basements: 'leave'},
  'huis-met-de-kabouters': {framed: true, doors: 'panels', basements: 'leave'},
  'politie-oost-watergraafsmeer': {doors: 'window', basements: 'leave', as: [{at: [17.82, 4.83], look: 'slats'}, {at: [16.71, -8.77], look: 'panels'}]}, // tall windows from the ground, the garage door
  'gratama-mozartkade': {doors: 'panels', basements: 'leave'},
  'effectenbeurs': {doors: 'panels', basements: 'leave'},
  'concertgebouw': {doors: 'glass', basements: 'leave'},
  'albert-heijn-museumplein': {doors: 'leave', basements: 'leave', as: [{at: [43.84, -30.55], look: 'glass'}, {at: [46.14, -25.3], look: 'glass'}]}, // the open mouth of the car park, and the glass lift houses
  'hotel-notting-hill': {doors: 'leave', basements: 'leave'},
  'strawinskypad-100': {doors: 'window', basements: 'open'},
  'heinekenplein-block': {doors: 'leave', basements: 'leave', as: [{at: [14.95, 4.29], look: 'panels'}, {at: [2.2, -12.57], look: 'open'}]}, // the open way through to the square
  'spinoza-lyceum': {doors: 'open', basements: 'leave'},
  'beest-boulders': {doors: 'slats', basements: 'leave', as: [{at: [45.84, 72.85], look: 'leave'}]}, // garage doors; the third is black cladding
  'zeeburgerpad-oost': {doors: 'glass', basements: 'leave'},
  'canals-museum': {doors: 'panels', basements: 'leave'},
  'huize-frankendael': {doors: 'panels', basements: 'leave'},
  'conservatorium-van-amsterdam': {doors: 'window', basements: 'leave'},
  'hemp-gallery': {doors: 'leave', basements: 'leave'},
  'oba-oosterdok': {doors: 'window', basements: 'leave'},
  'gebouw-parnas': {doors: 'panels', basements: 'leave'},
  'nemo': {doors: 'glass', basements: 'leave'},
  'adam-tower': {doors: 'slats', basements: 'leave'},
  'rembrandt-tower': {doors: 'glass', basements: 'leave'},
  'agnietenkapel': {doors: 'panels', basements: 'leave'},
  'da-costakade-146': {doors: 'panels', basements: 'leave', as: [{at: [11.72, -12.34], look: 'leave'}, {at: [11.72, -12.34], look: 'open'}]},
  'kinkerstraat-89': {doors: 'glass', basements: 'leave', as: [{at: [41.46, 14.78], look: 'window'}, {at: [39.39, 9.79], look: 'slats'}, {at: [-32.73, 7.3], look: 'slats'}]},
  'moermanskkade-241': {framed: true, doors: 'slats', basements: 'open', as: [{at: [22.98, -0.03], look: 'window'}]}, // loading doors
  'the-other-side': {doors: 'slats', basements: 'leave'},
  'amsterdams-lyceum': {doors: 'panels', basements: 'leave'},
  'huis-met-de-hoofden': {doors: 'panels', basements: 'leave'},
  'de-dolphijn': {doors: 'panels', basements: 'leave'},
  'ons-lieve-heer-op-solder': {doors: 'glass', basements: 'leave', as: [{at: [-4.73, 11.81], look: 'panels'}]},
  'keizersgrachtkerk': {doors: 'panels', basements: 'leave'},
  'kriterion': {doors: 'panels', basements: 'leave'},
  'betonnen-silo-silodam': {doors: 'glass', basements: 'leave'},
  'jan-van-galenstraat-168': {doors: 'panels', basements: 'leave'},
  'sarphati-toren': {doors: 'slats', basements: 'leave'},
  'hamer-en-bouwershofje': {doors: 'leave', basements: 'leave'},
  'eldering-dacostaplein-noordoost': {doors: 'panels', basements: 'leave'},
  // batch 3 (25 December 2026)
  'de-bloem': {doors: 'panels', basements: 'leave'},
  'kinkerstraat-32': {doors: 'window', basements: 'leave', as: [{at: [-29.32, 6.29], look: 'slats'}]},
  'nieuwe-achtergracht-129': {doors: 'open', basements: 'open'},
  'rode-hoed': {framed: true, doors: 'panels', basements: 'leave'}, // the arched doors
  'artis-entrance': {doors: 'window', basements: 'leave', as: [{at: [-5.79, 1.61], look: 'leave'}, {at: [-6.44, 1.6], look: 'leave'}, {at: [6.11, 1.93], look: 'leave'}, {at: [-6.13, 1.93], look: 'leave'}, {at: [-6.11, 1.28], look: 'leave'}, {at: [6.13, 1.28], look: 'leave'}, {at: [6.44, 1.61], look: 'leave'}, {at: [5.79, 1.6], look: 'leave'}]}, // the ticket windows; the gate posts are dark iron
  'red-light-secrets': {doors: 'panels', basements: 'window'},
  'vdmey-hoofdweg-zuid': {doors: 'panels', basements: 'leave'}, // pairs of house doors
  'oude-kerk': {framed: true, slim: true, doors: 'panels', basements: 'leave', as: [{at: [-40.01, 4.24], look: 'open'}]},
  'begijnhofkapel': {framed: true, doors: 'window', basements: 'leave'},
  'banana-bar': {doors: 'panels', basements: 'leave'},
  'wine-guildhall': {doors: 'panels', basements: 'leave'},
  'vu-hoofdgebouw': {doors: 'open', basements: 'open'},
  'erotic-museum': {doors: 'panels', basements: 'leave'},
  'belle': {doors: 'leave', basements: 'leave'}, // the bronze plinth
  'obrechtkerk': {doors: 'panels', basements: 'leave'},
  'vondelpark-open-air-theater': {doors: 'slats', basements: 'leave'}, // the closed stage
  'oudemanhuispoort': {doors: 'panels', basements: 'leave'},
  'raadhuis-nieuwer-amstel': {doors: 'panels', basements: 'leave'},
  'mercatorplein-noordtoren': {doors: 'panels', basements: 'leave'},
  'roodenburgh-vespuccistraat-zuid': {doors: 'panels', basements: 'leave'},
  'crea': {doors: 'panels', basements: 'leave'},
  'bogortuin-101': {doors: 'open', basements: 'leave'},
  'nieuwen-amstel-churchill-oost': {doors: 'panels', basements: 'leave'},
  'oranje-nassau-kazerne': {slim: true, doors: 'panels', basements: 'bars', as: [{at: [64.23, -84.20], look: 'leave'}]}, // barred cellar lights and the doors of the homes
  'mercatorplein-zuidtoren': {doors: 'glass', basements: 'leave', as: [{at: [-6.94, 7.35], look: 'leave'}, {at: [0.14, -3.53], look: 'open'}, {at: [2.49, 4.75], look: 'open'}]},
  'overtoom-197': {framed: true, doors: 'leave', basements: 'leave', as: [{at: [-11.93, -39.67], look: 'window'}]}, // the open mouth of the garage
  'nieuwen-amstel-churchill-west': {doors: 'panels', basements: 'leave', as: [{at: [-16.56, -8.4], look: 'leave'}]}, // house doors, and an open way through
  'vdmey-hoofdweg-noord': {doors: 'panels', basements: 'leave'}, // pairs of house doors
  'telegraaf-gebouw': {doors: 'panels', basements: 'leave', as: [{at: [-8.83, -12.54], look: 'open'}]},
  'politie-lijnbaansgracht': {doors: 'window', basements: 'leave', as: [{at: [-20.45, -10.71], look: 'open'}]},
  'staalk-orteliusstraat-west-noord': {doors: 'panels', basements: 'leave'}, // house doors in fours
  'meerpadkerk': {doors: 'leave', basements: 'leave'},
  'jeruzalemkerk': {doors: 'panels', basements: 'leave'},
  'garage-noord': {doors: 'panels', basements: 'leave'},
  'stadsbank-van-lening': {framed: true, doors: 'panels', basements: 'panels', as: [{at: [23.82, -2.9], look: 'open'}]},
  'museum-van-loon': {framed: true, doors: 'panels', basements: 'leave'},
  'vijzelbank': {doors: 'leave', basements: 'leave'}, // the open arcade behind the columns
  'gulden-mesdag-noord': {doors: 'panels', basements: 'leave'},
  'gashouder': {framed: true, doors: 'panels', basements: 'leave'},
  'cavia': {doors: 'panels', basements: 'leave'},
  'odessa': {doors: 'leave', basements: 'leave'}, // the dark hull
  'hotel-boat-and-co': {doors: 'glass', basements: 'leave'},
  'foam': {doors: 'panels', basements: 'panels'},
  'aron-schuster-synagoge': {doors: 'panels', basements: 'leave'},
  'kiosk-park-bea': {doors: 'panels', basements: 'leave'},
  'skatecafe': {doors: 'panels', basements: 'leave'},
  'nieuwe-waalse-kerk': {doors: 'leave', basements: 'leave'},
  'huis-bartolotti': {doors: 'panels', basements: 'leave'},
  'gerard-dou-synagogue': {doors: 'panels', basements: 'leave'},
  'de-duif': {doors: 'panels', basements: 'leave'},
  'klapmutsenveem-30': {doors: 'leave', basements: 'leave'}, // the open mouth of the garage
  'multatuli': {doors: 'open', basements: 'open'},
  'mezrab-veemkade': {doors: 'leave', basements: 'leave'}, // the shadow under the loading platform
  'vrijburg': {framed: true, doors: 'panels', basements: 'leave'},
  'voc-kade-600': {doors: 'slats', basements: 'leave'}, // black louvred doors
  'afrikahuis': {doors: 'leave', basements: 'leave'}, // the open ground floor
  'olympus-hygieaplein': {doors: 'panels', basements: 'leave'},
  'electric-ladyland': {doors: 'leave', basements: 'leave'}, // the black foot of the shop fronts
  'weesperzijde-23': {doors: 'panels', basements: 'leave'},
  'leonardo-rembrandtpark': {doors: 'window', basements: 'leave'},
  'graansilo-korthals-altes': {doors: 'panels', basements: 'leave'},
  'sportcity-haarlemmer-houttuinen': {doors: 'panels', basements: 'leave'},
  'uilenburger-synagoge': {doors: 'panels', basements: 'leave'},
  'staalk-orteliusstraat-oost-zuid': {doors: 'panels', basements: 'leave'}, // house doors in fours
  'oba-buitenveldert': {doors: 'panels', basements: 'leave'},
  'politie-nieuwezijds-voorburgwal': {doors: 'panels', basements: 'leave'},
  'kpn-teleport': {doors: 'panels', basements: 'leave'},
  'lofi': {doors: 'panels', basements: 'leave'},
  'staalk-orteliusstraat-west-zuid': {doors: 'panels', basements: 'leave'}, // house doors in fours
  'winkelcentrum-plein-40-45': {framed: true, doors: 'panels', basements: 'leave', as: [{at: [-24.44, -45.94], look: 'slats'}]},
  'gulden-aurikel-noord': {doors: 'panels', basements: 'leave'},
  'oba-postjesweg': {doors: 'window', basements: 'leave', as: [{at: [-6.38, -18.5], look: 'bars'}, {at: [6.28, -18.52], look: 'bars'}]}, // shop windows, and two barred garage gates
  'andreas-ensemble': {doors: 'slats', basements: 'leave'},
  'gulden-aurikel-zuid': {doors: 'panels', basements: 'leave'},
  'gulden-nigelle-aurikel': {doors: 'panels', basements: 'leave'},
  'spinoza20first': {doors: 'window', basements: 'leave', as: [{at: [9.25, -3.25], look: 'bars'}]},
  'danzigerkade-165': {doors: 'glass', basements: 'leave'},
  'gulden-nigellestraat': {doors: 'panels', basements: 'leave'},
  'oba-reigersbos': {doors: 'slats', basements: 'leave', as: [{at: [-7.47, -15.49], look: 'panels'}, {at: [8.12, 53.05], look: 'panels'}, {at: [0.58, 55.05], look: 'panels'}, {at: [16.5, -7.17], look: 'panels'}]},
  'zonnehuis': {doors: 'panels', basements: 'leave'},
  'houtveemloods': {doors: 'panels', basements: 'window'},
  // ---- rows whose thinner sash bars (26 December 2026) left their doors bare ----
  'kalkmarkt-1-6': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'leave'},
  // doors up the stoeps and the panelled doors and shutters of the souterrain
  'keizersgracht-574-590': {doors: 'panels', basements: 'panels'},
  // the tall middle door of no. 4 is glass with a curtain behind it
  'oude-waal-2-12': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'leave', as: [{at: [-12.13, -19.89], look: 'panels'}, {at: [-5.08, -13.43], look: 'panels'}, {at: [-20.39, -27.10], look: 'panels'}, {at: [-23.39, -29.59], look: 'glass'}]},
  'vijzelgracht-37-49': {tone: 'dark', doors: 'panels', basements: 'leave'},
  // the end of MOMO's black awning, seen sideways above the first shop window (panoramas of 14 July 2025); the other patch is still to be looked at
  'park-centraal-stadhouderskade': {doors: 'open', basements: 'open', as: [{at: [-10.77, -28.38], look: 'leave'}]},
  // ---- the canal houses of December 2026: front doors up their stoeps and cellar doors under them, black with panels on the photos.
  // `leave`: a panel of a door that has them already, a black plinth, a vent, a wall sign ----
  'beursstraat-3-5': {slim: true, tone: 'dark', doors: 'window', basements: 'leave'},
  'herengracht-205': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-219-221': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-293-297': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-304-318': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-325-329': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-331-335': {slim: true, tone: 'dark', doors: 'panels', basements: 'window'},
  'herengracht-339-351': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'herengracht-353-355': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-357-361': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-373-377': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-416-420': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'herengracht-434-446': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-448-456': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-480': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-487-491': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-506-510': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-539-541': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-551-561': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'herengracht-563-567': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'herengracht-574-584': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'herengracht-581-585': {slim: true, tone: 'dark', doors: 'leave', basements: 'panels'},
  'herengracht-607-615': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'herengracht-623-627': {slim: true, tone: 'dark', doors: 'panels', basements: 'grille', as: [{at: [2.9, 13.53], look: 'leave'}]},
  'keizersgracht-133-149': {slim: true, tone: 'dark', doors: 'panels', basements: 'grille', as: [{at: [-12.03, -3.72], look: 'leave'}]},
  'keizersgracht-202-206': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-280-294': {slim: true, tone: 'dark', doors: 'panels', basements: 'grille', as: [{at: [9.43, 31.27], look: 'leave'}, {at: [8.97, 38.3], look: 'leave'}]},
  'keizersgracht-328-332': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'keizersgracht-337-343': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-345-349': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-351-355': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-370-376': {slim: true, tone: 'dark', doors: 'leave', basements: 'grille', as: [{at: [10.56, -2.27], look: 'leave'}, {at: [9.89, 7.67], look: 'leave'}]},
  'keizersgracht-385-397': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-390-396': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-406-416': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [11.66, -12.29], look: 'leave'}]},
  'keizersgracht-421-429': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'keizersgracht-463-465': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-467-471': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'keizersgracht-508-512': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-521-527': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-536-540': {slim: true, tone: 'dark', doors: 'leave', basements: 'panels', as: [{at: [-1.47, -14.6], look: 'window'}]},
  'keizersgracht-542-548': {slim: true, tone: 'dark', doors: 'panels', basements: 'window'},
  'keizersgracht-550-558': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-596': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-598-602': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-640-646': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-662-668': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-699-705': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-768-776': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-778-788': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'keizersgracht-790-802': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-1049-1053': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-120-124': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-164-168': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-176-182': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'prinsengracht-241': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-247': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-249-253': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'prinsengracht-255-261': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-260-270': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'prinsengracht-278-280': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-285-287': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-289-293': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-299-309': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-355-357': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-360-372': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-457-461': {slim: true, tone: 'dark', doors: 'panels', basements: 'bars'},
  'prinsengracht-558-562': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-578-580': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-652-670': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [-38.15, -15.13], look: 'leave'}, {at: [-18.1, -10.38], look: 'leave'}]},
  'prinsengracht-672-686': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [-2.33, -9.06], look: 'leave'}, {at: [-1.68, -8.92], look: 'leave'}, {at: [-34.51, -16.65], look: 'leave'}, {at: [0.51, -8.41], look: 'leave'}, {at: [1.1, -8.27], look: 'leave'}, {at: [-14.55, -11.97], look: 'leave'}, {at: [-13.86, -11.8], look: 'leave'}, {at: [-35.06, -16.74], look: 'leave'}]},
  'prinsengracht-677-693': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [-31.04, -22.34], look: 'leave'}]},
  'prinsengracht-697-699': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-809-813': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'prinsengracht-955-957': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'singel-129-131': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'singel-133-149': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [6.29, -22.33], look: 'leave'}]},
  'singel-238-240': {slim: true, tone: 'dark', doors: 'panels', basements: 'window'},
  'singel-364-372': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'singel-367-373': {slim: true, tone: 'dark', doors: 'leave', basements: 'grille'},
  'singel-374-388': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [13.67, -17.95], look: 'leave'}, {at: [13.58, -17.32], look: 'leave'}, {at: [14.01, -20.14], look: 'leave'}, {at: [13.86, -19.16], look: 'leave'}, {at: [14.43, -24.21], look: 'leave'}]},
  'singel-390-408': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'singel-413-419': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [-1.03, 6.78], look: 'leave'}, {at: [2.17, 10.52], look: 'bars'}]},
  // 293's garden door with its glass, 291's two leaves under the street and 295's door on the quay: one dark panelled leaf each (street 2019-2020, water 2023)
  'marnixstraat-291-295': {slim: true, tone: 'dark', doors: 'panels', basements: 'panels'},
  'singel-420-424': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'singel-421': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'singel-426-428': {slim: true, tone: 'dark', doors: 'leave', basements: 'leave'},
  'singel-448-450': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  'singel-512-514': {slim: true, tone: 'dark', doors: 'panels', basements: 'leave'},
  // ---- batch 4 (1 January 2027): canal rows, 1920s blocks and churches, each patch beside its street photo ----
  'amstel-127-135': {doors: 'panels', basements: 'leave', as: [{at: [-4.56, 28.03], look: 'glass'}]},
  'amstelstation': {framed: true, doors: 'glass', basements: 'leave', as: [{at: [82.18, -30.19], look: 'window'}, {at: [81.66, -34], look: 'open'}]},
  'amsterdam-museum': {doors: 'panels', basements: 'leave'},
  'andrieskerk': {doors: 'leave', basements: 'bars'},
  'antoni-van-leeuwenhoek': {slim: true, doors: 'slats', basements: 'leave'},
  'archangelkade-23-31': {doors: 'panels', basements: 'leave', as: [{at: [39.61, 19.68], look: 'slats'}, {at: [22.49, -14.12], look: 'slats'}, {at: [-1.65, 54.05], look: 'slats'}, {at: [37.77, 25.28], look: 'slats'}, {at: [55.33, 84.51], look: 'slats'}, {at: [65.73, 114.31], look: 'slats'}]},
  'archangelkade-43-49': {doors: 'panels', basements: 'leave', as: [{at: [-39.33, -6.35], look: 'slats'}]},
  'archangelkade-9-21': {doors: 'panels', basements: 'leave', as: [{at: [49.08, 28.59], look: 'slats'}, {at: [33.21, -13.37], look: 'slats'}, {at: [55.33, 52.92], look: 'slats'}]},
  'artis-aquarium': {doors: 'panels', basements: 'leave'},
  'barbizon-palace': {doors: 'panels', basements: 'leave'},
  'bergstraat-5-11': {doors: 'panels', basements: 'leave'},
  'bethelkerk': {doors: 'panels', basements: 'leave'},
  'binnenkant-18-26': {doors: 'panels', basements: 'leave'},
  'binnenkant-43-50': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'panels'},
  'bloemgracht-63-87': {doors: 'panels', basements: 'leave', as: [{at: [-16.5, -14.45], look: 'glass'}]},
  'brouwersgracht-104-120': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'leave'},
  'brouwersgracht-122-134': {doors: 'panels', basements: 'bars', as: [{at: [-11.89, 8.7], look: 'panels'}]},
  'brouwersgracht-158-160': {doors: 'panels', basements: 'leave', as: [{at: [2.65, 16.66], look: 'glass'}]},
  'brouwersgracht-48-56': {doors: 'panels', basements: 'leave', as: [{at: [-6.26, 2.94], look: 'window'}]},
  'brouwersgracht-82-86': {framed: true, leaf: 'green', tone: 'dark', doors: 'panels', basements: 'window', as: [{at: [0.39, 5.62], look: 'open'}]},
  'brouwersgracht-88-98': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'leave'},
  'bunk-stephanuskerk': {doors: 'panels', basements: 'leave', as: [{at: [25.81, 19.21], look: 'panels', high: 2.57}]},
  'centrale-markthal': {doors: 'slats', basements: 'leave'},
  'club-panama': {doors: 'glass', basements: 'leave'},
  'cromhouthuizen': {doors: 'panels', basements: 'leave'},
  'damstraat-18-20': {doors: 'glass', basements: 'leave'},
  'danzigerbocht-15-17': {doors: 'panels', basements: 'leave', as: [{at: [-33.07, 25.64], look: 'open'}]},
  'danzigerbocht-21-27': {doors: 'panels', basements: 'leave', as: [{at: [-51.23, -39.55], look: 'leave'}]},
  'danzigerkade-1': {doors: 'glass', basements: 'leave', as: [{at: [16.48, -3.66], look: 'window'}, {at: [-10.07, -6.2], look: 'slats'}]},
  'danzigerkade-17': {doors: 'leave', basements: 'leave'},
  'danzigerkade-8': {doors: 'glass', basements: 'leave'},
  'danzigerkade-9': {doors: 'leave', basements: 'leave'},
  'de-roos': {doors: 'panels', basements: 'leave'},
  'de-walvis': {doors: 'leave', basements: 'leave'},
  'driekoningenstraat-1-17': {doors: 'panels', basements: 'panels', as: [{at: [7.01, 13.27], look: 'open'}, {at: [7.74, -1.43], look: 'bars'}, {at: [-7.22, -4.34], look: 'bars'}, {at: [9.27, 3.54], look: 'panels', high: 3.06}]},
  'eden-hotel': {framed: true, doors: 'panels', basements: 'leave', as: [{at: [16.77, -32.46], look: 'panels', high: 2.08}]},
  'eldering-dacostaplein-noordwest': {doors: 'panels', basements: 'leave'},
  'epen-amstelveenseweg': {doors: 'panels', basements: 'leave'},
  'epen-bertelmanplein': {doors: 'panels', basements: 'leave'},
  'epen-bertelmanstraat': {doors: 'panels', basements: 'leave'},
  'epen-des-presstraat': {doors: 'panels', basements: 'leave'},
  'epen-gerard-terborgstraat': {doors: 'panels', basements: 'leave'},
  'epen-hobbemakade': {doors: 'panels', basements: 'leave'},
  'epen-krusemanstraat': {doors: 'panels', basements: 'leave'},
  'epen-lastmankade': {doors: 'panels', basements: 'leave'},
  'epen-willaertstraat': {doors: 'panels', basements: 'leave'},
  'evangelisch-centrum-oost': {doors: 'panels', basements: 'leave'},
  'geldersekade-2-16': {doors: 'panels', basements: 'leave'},
  'geldersekade-75-83': {doors: 'panels', basements: 'leave'},
  'groenburgwal-45-73': {doors: 'panels', basements: 'panels'},
  'gulden-helst-noord': {doors: 'panels', basements: 'leave'},
  'haarlemmerweg-91-109': {doors: 'panels', basements: 'leave', as: [{at: [17.8, -5.85], look: 'glass'}, {at: [-34.22, -4.68], look: 'glass'}, {at: [-16.67, -5.08], look: 'glass'}, {at: [0.3, -5.46], look: 'glass'}, {at: [26.92, 12.74], look: 'glass'}, {at: [26.7, 0.74], look: 'glass'}, {at: [26.92, 10.46], look: 'glass'}]},
  'hans-en-grietje-spiegelgracht': {doors: 'glass', basements: 'open', as: [{at: [-0.99, 0.31], look: 'window'}]},
  'heilige-familiekerk': {doors: 'panels', basements: 'leave'},
  'herengracht-141-147': {doors: 'panels', basements: 'panels'},
  'herengracht-169-177': {doors: 'panels', basements: 'panels'},
  'herengracht-174-184': {doors: 'panels', basements: 'bars', as: [{at: [14.71, -24.77], look: 'window'}]},
  'herengracht-179': {doors: 'panels', basements: 'panels'},
  'herengracht-441-453': {doors: 'panels', basements: 'leave'},
  'herengracht-458-460': {doors: 'panels', basements: 'bars', as: [{at: [-4.12, -17.31], look: 'window'}]},
  'herengracht-464-474': {doors: 'panels', basements: 'bars', as: [{at: [43.25, 3.07], look: 'window'}, {at: [54.39, 5.61], look: 'window'}, {at: [51.61, 4.98], look: 'window'}, {at: [45.94, 3.68], look: 'window'}, {at: [77.57, 10.94], look: 'panels'}]},
  'herengracht-491-505': {doors: 'panels', basements: 'bars', as: [{at: [-23.36, 11.33], look: 'bars'}]},
  'hilton-amsterdam': {doors: 'glass', basements: 'leave'},
  'hoofdbureau-elandsgracht': {doors: 'glass', basements: 'leave'},
  'hoofdweg-kramer': {doors: 'panels', basements: 'leave'},
  'hotel-arena': {framed: true, doors: 'panels', basements: 'leave'},
  'houseboat-museum': {doors: 'leave', basements: 'leave'},
  'houseboat-najade': {doors: 'leave', basements: 'leave'},
  'jungle-swindenstraat': {doors: 'panels', basements: 'leave', as: [{at: [-10.76, 16.59], look: 'open'}]},
  'kalkmarkt-7-13': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'panels'},
  'keizersgracht-160-172': {doors: 'panels', basements: 'leave'},
  'keizersgracht-181-183': {doors: 'panels', basements: 'leave'},
  'keizersgracht-208-216': {doors: 'panels', basements: 'panels'},
  'keizersgracht-431-453': {doors: 'panels', basements: 'leave', as: [{at: [-24.63, -6.76], look: 'window'}, {at: [-56.11, -36.67], look: 'window'}]},
  'keizersgracht-464-484': {doors: 'panels', basements: 'panels', as: [{at: [-9.21, -26.72], look: 'window'}, {at: [-40.09, -49.93], look: 'window'}, {at: [-11.45, -28.83], look: 'window'}, {at: [-12.98, -30.29], look: 'slats'}]},
  'keizersgracht-486-506': {doors: 'panels', basements: 'panels', as: [{at: [5.92, -2.16], look: 'window'}, {at: [-5.61, -13.23], look: 'window'}]},
  'keizersgracht-514-524': {doors: 'panels', basements: 'panels'},
  'keizersgracht-529-537': {doors: 'panels', basements: 'panels', as: [{at: [-3.22, 3.41], look: 'window'}, {at: [-4.96, 1.75], look: 'window'}]},
  'keizersgracht-557-565': {doors: 'panels', basements: 'panels'},
  'kinkerstraat-382': {doors: 'leave', basements: 'leave'},
  'kloveniersburgwal-47-55': {doors: 'panels', basements: 'panels'},
  'kloveniersburgwal-77-85': {doors: 'panels', basements: 'leave'},
  'kloveniersburgwal-87-89': {doors: 'leave', basements: 'leave'},
  'kohnstammhuis': {doors: 'glass', basements: 'bars'},
  'korte-prinsengracht-97-101': {doors: 'panels', basements: 'panels'},
  'kramer-livornostraat-west': {doors: 'leave', basements: 'leave'},
  'kuipers-lutmastraat': {doors: 'panels', basements: 'leave'},
  'kuipers-vlietstraat': {doors: 'leave', basements: 'leave'},
  'kuipers-zaanhof-zaanstraat-noord': {doors: 'leave', basements: 'leave'},
  'kuipers-zaanhof-zaanstraat-zuid': {doors: 'leave', basements: 'leave'},
  'kweekschool-machinisten': {framed: true, doors: 'panels', basements: 'bars'},
  'lab111': {doors: 'panels', basements: 'bars'},
  'laurenskerk-weesp': {doors: 'panels', basements: 'leave', as: [{at: [-31.54, 8.27], look: 'panels', high: 2.36}]},
  'lippits-israelskade': {doors: 'panels', basements: 'leave'},
  'lippits-ruysdaelkade': {doors: 'panels', basements: 'leave'},
  'looy-van-reigersbergenstraat': {doors: 'leave', basements: 'leave'},
  'majellakerk': {doors: 'panels', basements: 'leave'},
  'meervaart': {doors: 'slats', basements: 'leave'},
  'metis-montessori-mauritskade': {framed: true, doors: 'panels', basements: 'bars'},
  'minervahavenweg-17-19': {doors: 'panels', basements: 'leave', as: [{at: [4.64, -1.78], look: 'window'}, {at: [4.64, -1.78], look: 'open'}]},
  'monk-amsterdam': {doors: 'panels', basements: 'leave'},
  'montessori-lyceum-hobbemakade': {doors: 'panels', basements: 'panels'},
  'nieuwe-herengracht-181-235': {doors: 'panels', basements: 'leave'},
  'nieuwe-spiegelstraat-2-18': {doors: 'panels', basements: 'panels'},
  'nieuwe-spiegelstraat-34-44': {leaf: 'green', tone: 'dark', doors: 'glass', basements: 'leave'},
  'nieuwe-spiegelstraat-37-45': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'leave', as: [{at: [-9.62, -4.92], look: 'glass'}, {at: [-12.83, 0.72], look: 'glass'}]},
  'nieuwe-spiegelstraat-47-55': {doors: 'glass', basements: 'leave', as: [{at: [-16.04, 24.41], look: 'window'}]},
  'nieuwen-amstel-waalstraat': {doors: 'panels', basements: 'leave'},
  'noorderparkbad': {framed: true, doors: 'panels', basements: 'leave'},
  'oranjekerk-pijp': {doors: 'panels', basements: 'leave'},
  'oude-lutherse-kerk': {doors: 'leave', basements: 'leave'},
  'oude-waal-17-21': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'panels'},
  'oude-waal-24-33': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'panels', as: [{at: [3.56, -4.68], look: 'slats'}]},
  'oude-waal-34-43': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'panels'},
  'oudezijds-achterburgwal-133-149': {doors: 'panels', basements: 'window', as: [{at: [-31.5, 41.68], look: 'panels', high: 2.2}, {at: [-35.46, 47.85], look: 'panels', high: 2.2}]},
  'oudezijds-voorburgwal-92-160': {doors: 'panels', basements: 'leave'},
  'overtoom-1982-hollandsche-manege': {doors: 'panels', basements: 'leave', as: [{at: [19.84, -12.82], look: 'leave'}]},
  'palace-on-the-dam': {doors: 'grille', basements: 'leave', as: [{at: [33.58, -10.39], look: 'grille', high: 3.2}, {at: [33.49, -6.79], look: 'grille', high: 3.18}, {at: [33.41, -3.13], look: 'grille', high: 3.2}, {at: [33.32, 0.47], look: 'grille', high: 3.22}, {at: [33.23, 4.07], look: 'grille', high: 3.18}, {at: [33.15, 7.67], look: 'grille', high: 3.13}, {at: [33.07, 11.33], look: 'grille', high: 3.23}]},
  'podium-mozaiek': {doors: 'glass', basements: 'leave', as: [{at: [-5.45, 17.64], look: 'window'}, {at: [-15.17, 16.61], look: 'window'}]},
  'posthoornkerk': {framed: true, slim: true, doors: 'panels', basements: 'leave', as: [{at: [-23.77, 13.49], look: 'panels', high: 3.1}]},
  'prins-hendrikkade-130-137': {doors: 'panels', basements: 'panels'},
  'prins-hendrikkade-142-152': {doors: 'panels', basements: 'leave', as: [{at: [3.75, -12.57], look: 'window'}]},
  'prins-hendrikkade-159-161': {doors: 'panels', basements: 'leave'},
  'prins-hendrikkade-162-170': {doors: 'panels', basements: 'leave'},
  'prins-hendrikkade-171-175': {doors: 'panels', basements: 'panels'},
  'prins-hendrikkade-176': {doors: 'window', basements: 'leave'},
  'prinsengracht-186-192': {doors: 'panels', basements: 'leave', as: [{at: [-1.92, -8.39], look: 'window'}, {at: [-0.38, -8.98], look: 'window'}, {at: [3.23, -10.38], look: 'window'}, {at: [8.05, -0.7], look: 'window'}]},
  'prinsengracht-230-246': {doors: 'panels', basements: 'leave', as: [{at: [6.9, -32.13], look: 'window'}]},
  'prinsengracht-318-332': {doors: 'panels', basements: 'open'},
  'prinsengracht-336-350': {doors: 'panels', basements: 'window'},
  'prinsengracht-375-411': {doors: 'panels', basements: 'leave', as: [{at: [-15.94, -0.59], look: 'window'}, {at: [-15.94, -0.59], look: 'glass'}]},
  'prinsengracht-505-509': {doors: 'panels', basements: 'panels'},
  'prinsengracht-525-531': {doors: 'panels', basements: 'leave'},
  'prinsengracht-533-551': {doors: 'panels', basements: 'window'},
  'prinsengracht-555': {doors: 'panels', basements: 'leave'},
  'prinsengracht-571-573': {doors: 'panels', basements: 'leave'},
  'prinsengracht-646-652-vijzelgracht-1-7': {doors: 'panels', basements: 'panels'},
  'purmerweg-116': {doors: 'leave', basements: 'leave'},
  'rapenburg-1-19': {leaf: 'green', tone: 'dark', doors: 'panels', basements: 'leave', as: [{at: [-0.31, 14.74], look: 'glass'}]},
  'rapenburg-41-51': {doors: 'panels', basements: 'leave'},
  'rapenburgerstraat-4': {doors: 'open', basements: 'open', as: [{at: [-8.41, -29.02], look: 'window'}, {at: [19.89, 11.34], look: 'window'}, {at: [-36.78, -11.76], look: 'window'}]},
  'revaleiland-121': {doors: 'window', basements: 'leave'},
  'revaleiland-school': {doors: 'slats', basements: 'leave'},
  'rigakade-12': {doors: 'panels', basements: 'leave'},
  'rigakade-29-37': {doors: 'leave', basements: 'leave', as: [{at: [42.5, 16.18], look: 'window'}, {at: [24.03, 52.56], look: 'panels'}, {at: [76.49, 52.03], look: 'panels'}, {at: [63.71, 63.56], look: 'open'}, {at: [58.13, 33.67], look: 'panels'}]},
  'rinus-michelslaan-1': {doors: 'panels', basements: 'leave'},
  'roeterseiland-rec-a': {doors: 'window', basements: 'leave'},
  'royal-theater-carre': {doors: 'leave', basements: 'leave'},
  'sameplace': {doors: 'leave', basements: 'leave'},
  'schellingwouderkerk': {doors: 'panels', basements: 'leave'},
  'singel-162-182': {doors: 'panels', basements: 'leave'},
  'singel-184-208': {doors: 'panels', basements: 'leave', as: [{at: [2.06, 4.39], look: 'panels'}, {at: [-4.30, -3.58], look: 'panels', high: 2.7}, {at: [2.68, -0.00], look: 'window'}, {at: [2.06, 4.39], look: 'glass'}, {at: [-4.3, -3.58], look: 'glass'}, {at: [2.68, -0.0], look: 'glass'}]},
  'singel-20-34': {doors: 'panels', basements: 'panels', as: [{at: [19.07, -5.78], look: 'leave'}, {at: [-12.83, 41.2], look: 'bars'}, {at: [-13.91, 42.81], look: 'bars'}, {at: [4.94, -17.55], look: 'window'}, {at: [-1.19, -19.81], look: 'open'}, {at: [11.31, -15.21], look: 'window'}]},
  'singel-381-385': {doors: 'panels', basements: 'leave'},
  'singel-387-401': {framed: true, doors: 'panels', basements: 'window', as: [{at: [7.45, -20.2], look: 'glass'}, {at: [-26.31, -23.71], look: 'window'}, {at: [-27.63, -26.72], look: 'window'}, {at: [-18.42, -12.49], look: 'panels'}]},
  'singel-480-500': {doors: 'panels', basements: 'panels', as: [{at: [0.95, -15.05], look: 'glass'}, {at: [-30.12, -27.31], look: 'window'}, {at: [-25.52, -24.54], look: 'window'}, {at: [-11.78, -18.47], look: 'window'}]},
  'sloterkerk': {doors: 'leave', basements: 'leave'},
  'staalk-orteliusstraat-oost-noord': {doors: 'panels', basements: 'leave'},
  'stuyt-israelskade-noord': {doors: 'window', basements: 'leave'},
  'thomaskerk': {doors: 'panels', basements: 'leave'},
  'transvaal-kraaipan-noord': {doors: 'panels', basements: 'leave'},
  'van-hallstraat-oost': {doors: 'panels', basements: 'leave'},
  'van-hallstraat-west': {doors: 'leave', basements: 'leave'},
  'vijzelgracht-2': {doors: 'panels', basements: 'leave', as: [{at: [-28.59, -25.42], look: 'panels', high: 2.16}, {at: [-8.78, -21.01], look: 'panels', high: 2.16}, {at: [-6.44, -20.49], look: 'panels', high: 2.16}]},
  'vijzelgracht-21-25': {doors: 'leave', basements: 'glass'},
  'vijzelgracht-4-10': {doors: 'leave', basements: 'glass'},
  'vorkink-burenstraat': {doors: 'panels', basements: 'leave'},
  'vorkink-doormanstraat': {doors: 'panels', basements: 'leave'},
  'vredeskerk': {doors: 'panels', basements: 'leave', as: [{at: [-21.69, 5.25], look: 'panels', high: 2.78}, {at: [-22.16, -4.34], look: 'panels', high: 2.78}]},
  'waldorf-astoria-herengracht': {framed: true, doors: 'panels', basements: 'leave', as: [{at: [-36.46, 3.92], look: 'open'}]},
  'walenkamp-bontekoestraat': {doors: 'panels', basements: 'leave'},
  'walenkamp-nova-zemblastraat': {doors: 'panels', basements: 'leave'},
  'walenkamp-tasmanstraat': {doors: 'panels', basements: 'leave', as: [{at: [-39.93, -42.72], look: 'panels', high: 2.52}, {at: [-12.31, -36.63], look: 'panels', high: 2.45}, {at: [2.34, -33.4], look: 'panels', high: 2.41}, {at: [19.1, -29.73], look: 'panels', high: 2.48}, {at: [33.7, -26.54], look: 'panels', high: 2.5}, {at: [46.24, -23.81], look: 'panels', high: 2.45}, {at: [61.31, -20.52], look: 'panels', high: 2.45}, {at: [-24.84, -39.39], look: 'panels', high: 2.52}, {at: [-10.13, -36.15], look: 'panels', high: 2.41}, {at: [31.59, -27.0], look: 'panels', high: 2.48}, {at: [48.36, -23.35], look: 'panels', high: 2.52}, {at: [63.46, -20.05], look: 'panels', high: 2.48}, {at: [-41.99, -43.17], look: 'panels', high: 2.41}, {at: [-26.93, -39.85], look: 'panels', high: 2.41}]},
  'westerdoksdijk-215': {doors: 'glass', basements: 'leave', as: [{at: [-30.01, -25.04], look: 'window'}, {at: [-29.28, -35.23], look: 'window'}, {at: [-8.69, 60.45], look: 'window'}, {at: [-2.29, 60.96], look: 'window'}, {at: [-2.36, -50.25], look: 'grille'}]},
  'willem-witsenstraat-14': {doors: 'leave', basements: 'leave'},
  'woongebouw-wladiwostok': {framed: true, doors: 'window', basements: 'leave'},
  // ---- batch 5 (1 January 2027): schools first, then the buildings with the most patches ----
  'barlaeus-gymnasium': {doors: 'panels', basements: 'leave', as: [{at: [-6.15, 5.23], look: 'panels', leaves: 2, high: 3.3}]},
  'conservatorium': {doors: 'window', basements: 'leave'},
  'danzigerbocht-39': {doors: 'grille', basements: 'open', as: [{at: [12.40, 11.81], look: 'open'}]},
  'danzigerbocht-41': {doors: 'open', basements: 'open', as: [{at: [17.98, -19.31], look: 'window'}, {at: [29.26, -5.27], look: 'leave'}]},
  'danzigerbocht-45': {doors: 'open', basements: 'open', as: [{at: [18.98, -30.32], look: 'leave'}, {at: [29.92, -16.68], look: 'leave'}]},
  'dominicus-savius-school': {doors: 'slats', basements: 'open'},
  'dutch-resistance-museum': {doors: 'open', basements: 'leave'},
  'eldering-dacostaplein-zuidoost': {doors: 'panels', basements: 'field'},
  'eldering-dacostaplein-zuidwest': {doors: 'panels', basements: 'field'},
  'epen-bernard-kochstraat': {doors: 'panels', basements: 'field'},
  'epen-bertelmanplein-west': {doors: 'panels', basements: 'field'},
  'haparandaweg-952-1002': {doors: 'panels', basements: 'open', as: [{at: [-17.52, -15.32], look: 'window'}, {at: [10.49, -12.69], look: 'slats'}]},
  'raadhuisstraat-38-50': {doors: 'open', basements: 'open', as: [{at: [-0.40, 8.17], look: 'leave'}, {at: [-9.60, 2.29], look: 'leave'}, {at: [7.86, 15.69], look: 'leave'}, {at: [12.69, 20.22], look: 'leave'}]},
  // ---- the models with one to three patches ----
  'amsterdam-dungeon': {doors: 'open', basements: 'open', as: [{at: [3.62, 14.62], look: 'slats'}]},
  'cinecenter': {framed: true, doors: 'open', basements: 'open', as: [{at: [-12.62, -3.01], look: 'window'}, {at: [-12.62, -9.01], look: 'leave'}]},
  'danzigerbocht-35': {doors: 'open', basements: 'open', as: [{at: [-11.42, -12.58], look: 'window'}]},
  'danzigerkade-13': {doors: 'open', basements: 'open', as: [{at: [9.56, -6.71], look: 'window'}]},
  'danzigerkade-221': {doors: 'open', basements: 'open', as: [{at: [21.99, 10.42], look: 'leave'}]},
  'danzigerkade-3': {doors: 'open', basements: 'open', as: [{at: [5.98, -3.60], look: 'window'}]},
  'de-wester': {doors: 'open', basements: 'open', as: [{at: [-23.92, -3.36], look: 'field'}]},
  'haparanda': {doors: 'open', basements: 'open', as: [{at: [5.67, -21.60], look: 'grille'}]},
  'haparandaweg-247357': {doors: 'open', basements: 'open', as: [{at: [27.09, 8.53], look: 'grille'}]},
  'haparandaweg-746-786': {doors: 'open', basements: 'open', as: [{at: [-15.76, -6.93], look: 'grille'}, {at: [10.10, 24.18], look: 'slats'}]},
  'haparandaweg-788-868': {doors: 'open', basements: 'open', as: [{at: [-5.89, -13.73], look: 'grille'}]},
  'haparandaweg-870-900': {doors: 'open', basements: 'open', as: [{at: [16.45, 2.70], look: 'grille'}]},
  'haparandaweg-930-942': {doors: 'open', basements: 'open', as: [{at: [6.75, 22.45], look: 'panels'}]},
  'harmoniehof-west': {doors: 'open', basements: 'open', as: [{at: [60.13, -15.39], look: 'field'}, {at: [60.13, -15.39], look: 'field'}]},
  'hotel-jakarta': {doors: 'open', basements: 'open', as: [{at: [47.31, 21.87], look: 'window'}, {at: [61.46, 26.19], look: 'window'}, {at: [63.97, 26.91], look: 'slats'}]},
  'huis-aan-drie-grachten': {doors: 'open', basements: 'open', as: [{at: [-0.34, 7.27], look: 'panels', high: 1.9}, {at: [0.29, -5.14], look: 'field'}, {at: [0.29, -5.14], look: 'field'}]},
  'koivistokade-54': {doors: 'open', basements: 'open', as: [{at: [-0.68, -5.28], look: 'leave'}]},
  'kramer-livornostraat-oost': {doors: 'open', basements: 'open', as: [{at: [10.25, 18.77], look: 'panels'}, {at: [10.23, 17.72], look: 'field'}, {at: [10.23, 17.72], look: 'field'}]},
  'libau-park': {doors: 'open', basements: 'open', as: [{at: [48.84, -32.79], look: 'leave'}]},
  'memel-west': {doors: 'open', basements: 'open', as: [{at: [-17.09, 21.98], look: 'leave'}]},
  'nieuwe-herengracht-18': {doors: 'open', basements: 'open', as: [{at: [-5.14, -11.91], look: 'panels', leaves: 2}]},
  'nieuwen-amstel-maasstraat': {doors: 'open', basements: 'open', as: [{at: [-132.61, -21.84], look: 'panels'}, {at: [-151.55, -23.53], look: 'panels'}]},
  'nikolaas-myrakerk': {doors: 'open', basements: 'open', as: [{at: [10.48, -18.30], look: 'grille'}]},
  'olympisch-stadion': {doors: 'open', basements: 'open', as: [{at: [80.59, -21.55], look: 'leave'}]},
  'pakhuis-afrika': {framed: true, doors: 'open', basements: 'open', as: [{at: [15.94, -18.23], look: 'window'}]},
  'panamalaan-10': {doors: 'open', basements: 'open', as: [{at: [-0.56, -43.38], look: 'panels', leaves: 3}, {at: [2.10, -34.74], look: 'leave'}, {at: [1.19, -42.22], look: 'leave'}]},
  'pathe-de-munt': {framed: true, doors: 'open', basements: 'open', as: [{at: [-8.32, 8.41], look: 'window'}, {at: [-8.45, 5.51], look: 'leave'}]},
  'peters-eosstraat': {doors: 'open', basements: 'open', as: [{at: [4.56, -46.03], look: 'leave'}, {at: [-8.84, -32.77], look: 'leave'}]},
  'peters-hesperiden': {doors: 'open', basements: 'open', as: [{at: [-17.90, 1.83], look: 'panels'}]},
  'sint-josephkerk': {doors: 'open', basements: 'open', as: [{at: [-22.97, 3.69], look: 'panels', leaves: 3}]},
  'zunderdorp-church': {doors: 'open', basements: 'open', as: [{at: [6.58, 13.22], look: 'window'}]},
};

/** How far a panel or pane stands before the patch: nearer than 3.5 cm, two faces flicker from a distance (PR 743). */
const PROUD = 0.036;
export type DressPiece = {g: T.BufferGeometry; kind: 'panel' | 'glass' | 'bar' | 'metal' | 'rail'};

/** A thin box without its back, `d` proud of the patch from depth `o`: 10 triangles. */
function plate(p: FlatDark, s: number, y: number, w: number, h: number, d: number, o = 0.002): T.BufferGeometry {
  const [nx, nz] = p.n, g = new T.BoxGeometry(w, h, d).toNonIndexed();
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), P: number[] = [], N: number[] = [];
  for (let k = 0; k < pos.count; k++) {
    const i = k - k % 3 + [0, 2, 1][k % 3]; // the patch's axes are left-handed: turn each triangle round, or it is lit from inside
    if (nor.getZ(i) < -0.5) continue;
    const t = s + pos.getX(i), out = o + d / 2 + pos.getZ(i);
    P.push(p.x - nz * t + nx * out, y + h / 2 + pos.getY(i), p.z + nx * t + nz * out);
    N.push(-nz * nor.getX(i) + nx * nor.getZ(i), nor.getY(i), nx * nor.getX(i) + nz * nor.getZ(i));
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  return out;
}

/** For a model at its triangle limit: a piece's front, top and underside only; of a handle, bar or rail the front. */
function slimmed(g: T.BufferGeometry, narrow: boolean): T.BufferGeometry {
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal'), front = nor.count - 6, P: number[] = [], N: number[] = [];
  for (let i = 0; i < pos.count; i++) if (i >= front || !narrow && Math.abs(nor.getY(i)) > 0.5) { P.push(pos.getX(i), pos.getY(i), pos.getZ(i)); N.push(nor.getX(i), nor.getY(i), nor.getZ(i)); }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  return out;
}

/**
 * The pieces that turn one flat patch into a door or a window. `framed` leaves the patch itself as the glass and puts a frame round
 * each pane: for a patch that lies in the face of its wall, where a pane on top of it would be a sticker (check:window-stickers). `slim` draws two panels a leaf in place of three.
 */
export function dressPatch(p: FlatDark, look: Look, count?: number, framed = false, slim = false): DressPiece[] {
  const out: DressPiece[] = [];
  const pane = (s: number, y: number, w: number, h: number) => {
    if (!framed) { out.push({g: plate(p, s, y, w, h, PROUD), kind: 'glass'}); return; }
    const e = 0.07;
    for (const yy of [y, y + h - e]) out.push({g: plate(p, s, yy, w, e, PROUD), kind: 'rail'});
    for (const ss of [s - (w - e) / 2, s + (w - e) / 2]) out.push({g: plate(p, ss, y + e, e, h - 2 * e, PROUD), kind: 'rail'});
    if (look === 'bars') return;
    const rows = Math.max(2, Math.round(h / 0.4)), cols = Math.max(1, Math.round(w / 0.7));
    for (let k = 1; k < rows; k++) out.push({g: plate(p, s, y + h * k / rows - 0.035, w - 2 * e, 0.07, PROUD), kind: 'rail'});
    for (let k = 1; k < cols; k++) out.push({g: plate(p, s - w / 2 + w * k / cols, y + e, 0.07, h - 2 * e, PROUD), kind: 'rail'});
  };
  if (look === 'leave' || look === 'open') return out;
  if (look === 'window') {
    // the dark patch becomes the frame: panes on it, one for every 1.3 m, over each other when tall
    const cols = Math.max(1, Math.round(p.w / 1.3)), rows = p.h > 2.6 ? 2 : 1, cw = (p.w - 0.06) / cols, tops = rows === 2 ? [[0, 0.72], [0.72, 1]] : [[0, 1]];
    for (let k = 0; k < cols; k++) for (const [a, b] of tops) pane(-p.w / 2 + 0.03 + cw * (k + 0.5), p.y + 0.06 + (p.h - 0.12) * a, cw - 0.07, (p.h - 0.12) * (b - a) - (b < 1 ? 0.07 : 0));
    return out;
  }
  if (look === 'field') { out.push({g: plate(p, 0, p.y + 0.07, p.w - 0.14, p.h - 0.14, PROUD), kind: 'panel'}); return out; } // one raised panel: a patch that is only part of a leaf
  if (look === 'slats') {
    const n = Math.max(5, Math.round(p.h / 0.3)), sh = (p.h - 0.08) / n;
    for (let k = 0; k < n; k++) out.push({g: plate(p, 0, p.y + 0.04 + sh * k, p.w - 0.1, sh - 0.05, PROUD), kind: 'panel'});
    return out;
  }
  if (look === 'bars' || look === 'grille') {
    if (look === 'bars') pane(0, p.y + 0.05, p.w - 0.1, p.h - 0.1);
    const wide = slim && look === 'grille', n = Math.max(3, Math.round(p.w / (wide ? 0.22 : 0.13)));
    for (let k = 1; k < n; k++) out.push({g: plate(p, -p.w / 2 + p.w * k / n, p.y + (framed ? 0.12 : 0.03), wide ? 0.06 : framed ? 0.045 : 0.028, p.h - (framed ? 0.24 : 0.06), 0.03, look === 'bars' ? 0.05 : 0.02), kind: look === 'grille' ? 'metal' : framed ? 'rail' : 'bar'});
    return out;
  }
  const leaves = count ?? (p.w <= 1.45 ? 1 : p.w <= 2.6 ? 2 : Math.round(p.w / 1.05)), foot = p.y + 0.02;
  // over 2.9 m the head of the patch is a light over the door
  const door = p.h > 2.9 ? 2.25 : p.h - 0.04, light = p.h - door - 0.18;
  if (look === 'glass') {
    // steel stiles and rails: the dark patch behind them is the glass, unlit inside as the photos show it
    const lw = p.w / leaves, over = light > 0.25 ? [foot + door + 0.02] : [], rail = (s: number, y: number, w: number, h: number) => out.push({g: plate(p, s, y, w, h, PROUD), kind: 'rail'});
    for (let k = 0; k <= leaves; k++) rail(-p.w / 2 + lw * k + (k === 0 ? 0.05 : k === leaves ? -0.05 : 0), p.y + 0.01, k === 0 || k === leaves ? 0.1 : 0.16, p.h - 0.02);
    for (const y of [p.y + 0.02, p.y + 1.0, ...over, p.y + p.h - 0.12]) rail(0, y, p.w - 0.02, 0.1);
    for (let k = 1; k < leaves; k++) for (const sd of [-0.05, 0.05]) out.push({g: plate(p, -p.w / 2 + lw * k + sd, foot + 0.85, 0.035, 0.45, 0.09), kind: 'metal'});
    return out;
  }
  const shares = slim ? [0.55, 0.45] : [0.32, 0.4, 0.28];
  for (const [s, y, w, h] of panelRects(0, foot, p.w, door, leaves, shares, 0.05)) out.push({g: plate(p, s, y, w, h, PROUD), kind: 'panel'});
  if (light > 0.25) pane(0, foot + door + 0.05, p.w - 0.16, light);
  const at = leaves === 1 ? [p.w / 2 - 0.1] : leaves % 2 ? [0.1 - p.w / leaves / 2] : [-0.07, 0.07];
  for (const s of at) out.push({g: plate(p, s, foot + Math.min(0.98, door * 0.45), 0.04, 0.18, 0.06), kind: 'metal'});
  return out;
}

const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
/** The panel colour: the leaf's own, lighter by a fixed step, so the panels read on a near-black door. */
export const panelHex = (hex: string) => '#' + rgb(hex).map(v => Math.round(Math.min(1, v + 0.085) * 255).toString(16).padStart(2, '0')).join('');

/** Drops the pieces that would cover what the builder already drew on a patch: the pane of a door, its letter plate, a frame; glass counts up to 16 cm back, behind a hole in the leaf. */
export function clearOfDetail(p: FlatDark, pieces: readonly DressPiece[], scene: PatchScene): DressPiece[] {
  const [nx, nz] = p.n, rect = (pos: ArrayLike<number>, at: readonly number[]) => {
    const r = {s0: Infinity, s1: -Infinity, y0: Infinity, y1: -Infinity, near: Infinity, far: -Infinity};
    for (const i of at) {
      const x = pos[3 * i] - p.x, z = pos[3 * i + 2] - p.z, t = -nz * x + nx * z, o = nx * x + nz * z, y = pos[3 * i + 1];
      r.s0 = Math.min(r.s0, t); r.s1 = Math.max(r.s1, t); r.y0 = Math.min(r.y0, y); r.y1 = Math.max(r.y1, y); r.near = Math.min(r.near, o); r.far = Math.max(r.far, o);
    }
    return r;
  };
  const drawn: Array<ReturnType<typeof rect>> = [];
  for (const {positions, indices, material} of scene.primitives) for (let i = 0, glass = /glass/i.test(scene.materials[material]?.name ?? ''); i < indices.length; i += 3) {
    const r = rect(positions, [indices[i], indices[i + 1], indices[i + 2]]);
    if (r.near > (glass ? -0.16 : 0.003) && r.far < 0.12 && r.far - r.near < 0.01 && r.s1 - r.s0 > 0.05 && r.y1 - r.y0 > 0.05 && r.s0 > -p.w / 2 - 0.05 && r.s1 < p.w / 2 + 0.05 && r.y0 > p.y - 0.05 && r.y1 < p.y + p.h + 0.05) drawn.push(r);
  }
  return pieces.filter(({g}) => {
    const pos = g.getAttribute('position'), a = rect(pos.array, Array.from({length: pos.count}, (_, i) => i)), size = (a.s1 - a.s0) * (a.y1 - a.y0);
    return !drawn.some(d => Math.max(0, Math.min(a.s1, d.s1) - Math.max(a.s0, d.s0)) * Math.max(0, Math.min(a.y1, d.y1) - Math.max(a.y0, d.y0)) > 0.15 * size);
  });
}

/** The part a patch is a face of: the one with most of its area in the patch's own plane. */
function partUnder(p: FlatDark, scene: PatchScene): number | null {
  const [nx, nz] = p.n, area = new Map<number, number>();
  for (const {positions, indices, material} of scene.primitives) for (let i = 0; i < indices.length; i += 3) {
    const at = [0, 1, 2].map(k => 3 * indices[i + k]), q = at.map(a => [-nz * (positions[a] - p.x) + nx * (positions[a + 2] - p.z), positions[a + 1], nx * (positions[a] - p.x) + nz * (positions[a + 2] - p.z)]);
    if (q.some(v => Math.abs(v[2]) > 0.02)) continue;
    const s = q.map(v => v[0]), y = q.map(v => v[1]);
    const w = Math.min(Math.max(...s), p.w / 2) - Math.max(Math.min(...s), -p.w / 2), h = Math.min(Math.max(...y), p.y + p.h) - Math.max(Math.min(...y), p.y);
    if (w > 0.05 && h > 0.05) area.set(material, (area.get(material) ?? 0) + w * h);
  }
  return [...area].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

export type DressPart = {g: T.BufferGeometry; hex: string; name: string; slot?: string; unlit?: boolean};
/** The pieces to add to an export, with the leaf colour they stand on. */
export function dressFlatDoors(id: string, parts: readonly DressPart[], dress = DRESSED_DOORS[id]): Array<DressPiece & {leaf: string}> {
  if (!dress) return [];
  const scene: PatchScene = {
    materials: parts.map(p => ({name: p.name, baseColor: [...rgb(p.hex).map(lin), 1], unlit: p.unlit, extras: {materialSlot: p.slot}})),
    primitives: parts.map((p, material) => { const positions = p.g.getAttribute('position').array, n = positions.length / 3; return {positions, indices: p.g.index?.array ?? Uint32Array.from({length: n}, (_, i) => i), material}; }),
  };
  const darkest = parts.find(p => p.name === dress.tone)?.hex ?? parts.filter(p => p.slot === 'door' || /^(dark|bronze|green)$/.test(p.name))[0]?.hex ?? '#2c2e31';
  let patches = flatDarkPatches(scene, true, dress.exact);
  if (dress.leaf) {
    const bare = flatDarkPatches({...scene, primitives: scene.primitives.filter((_, i) => parts[i].name !== 'dark')}, true).filter(p => p.kind === 'door');
    patches = [...bare, ...patches.filter(p => !bare.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.4))];
  }
  return patches.flatMap(p => {
    if (process.env.DRESS_AT) console.log(id, p.kind, p.x, p.z, p.y, p.w, p.h, p.bearing);
    const own = dress.as?.find(a => Math.hypot(a.at[0] - p.x, a.at[1] - p.z) < 0.6);
    return clearOfDetail(p, dressPatch(own?.high ? {...p, h: own.high} : p, own?.look ?? (p.kind === 'door' ? dress.doors : dress.basements), own?.leaves, dress.framed, dress.slim), scene).map(piece => ({...piece, g: dress.slim ? slimmed(piece.g, piece.kind !== 'panel' && piece.kind !== 'glass') : piece.g, leaf: dress.tone ? darkest : parts[partUnder(p, scene) ?? -1]?.hex ?? darkest}));
  });
}

/** Patches of a finished model still to be dealt with: all it has, less the ones a photo showed to be dark (`leave`). */
export function openPatches(id: string, found: readonly FlatDark[], dress = DRESSED_DOORS[id]): FlatDark[] {
  if (!dress) return [...found];
  return found.filter(p => (dress.as?.find(a => Math.hypot(a.at[0] - p.x, a.at[1] - p.z) < 0.6)?.look ?? (p.kind === 'door' ? dress.doors : dress.basements)) !== 'leave');
}
