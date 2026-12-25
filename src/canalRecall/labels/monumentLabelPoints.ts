/**
 * Where a monument's name is drawn when its map point lies beside it (2026-12-25: "National Monument" was printed on the paving
 * of the Dam, 19 m before the pillar and just over the handlebars). A building's name moves to its frontage by itself
 * (engine/labelOcclusion.ts); a monument has none. Of the 18 modelled monuments with a name on the map these stood more than
 * 5 m off; the Homomonument's point lies among its three triangles and stays. By landmark id, [lng, lat] of the model.
 */
export const MONUMENT_LABEL_POINTS: Readonly<Record<string, readonly [number, number]>> = {
  extract_landmarks_720777797: [4.893689, 52.37282], // National Monument on the Dam
  extract_landmarks_1333703767: [4.917901, 52.358654], // Nationaal monument Slavernijverleden
  extract_landmarks_1989090735: [4.874493, 52.359317], // Mama Baranka
};

/** The point a landmark's name is drawn at; `center` is [lat, lng], as in landmarks.json. */
export function landmarkLabelPoint(id: string, center: readonly [number, number]): [number, number] {
  const own = MONUMENT_LABEL_POINTS[id];
  return own ? [own[0], own[1]] : [center[1], center[0]];
}
