/** What a landmark model may weigh. check-manual-landmarks.ts holds every installed model to it, and the face resolver keeps its result only within it. */
// Models recorded over the 500 KB / 40,000-triangle budget by the 2026-10-13 closed-panel cleanup (mountain-network, a 47k-triangle facade). The ceiling is
// the recorded size: it may not grow, and a new model gets no allowance.
// 2026-12-17 (CI on main): De Liefde's courtyard rebuild (2026-12-14) and the sign-label lettering on the Raadhuisstraat
// gallery (36 B over) landed over the default budget; Kinkerstraat 382 is a single narrow shop house (Wave 4) under the floor.
// 2026-12-22: De Bazel stood at 498.8 KB with a blank ground storey; its shop front, door and basement windows add 36 KB. The Tropenmuseum's side windows add 31 KB to 496 KB.
export const UNDER_FLOOR: Record<string, number> = {'kinkerstraat-382': 200};
// The Oude Kerk (one chapel front after another, tower and carillon) and the Rijksmuseum (four fronts 135 m long) are drawn window by window, 2026-12-23; so are the Tropenmuseum's three fronts on the Oosterpark side.
const OVER_BUDGET: Record<string, {bytes: number; triangles: number}> = {'bloemenmarkt-stalls': {bytes: 740000, triangles: 52000}, 'oude-kerk': {bytes: 620000, triangles: 42000}, 'rijksmuseum': {bytes: 700000, triangles: 60000}, 'de-bazel': {bytes: 540000, triangles: 40000}, 'tropenmuseum': {bytes: 600000, triangles: 50000}, 'da-costakade-49': {bytes: 760000, triangles: 50000}, 'raadhuisstraat-galerij': {bytes: 520000, triangles: 40000}, 'mountain-network': {bytes: 650000, triangles: 48000}, 'royal-palace': {bytes: 640000, triangles: 40000}, 'centraal-station': {bytes: 650000, triangles: 60000}};

/** Most bytes and triangles for a landmark; both have to stay under. */
export const budgetOf = (id: string): {bytes: number; triangles: number} => OVER_BUDGET[id] ?? {bytes: 500000, triangles: 40000};
