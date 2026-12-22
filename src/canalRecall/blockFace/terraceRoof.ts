/**
 * Flat terraces in place of a pand's 3DBAG roof (Jan Evertsenstraat 52-56, 2026-12-22).
 *
 * A corner pand can hold a row house, a one-storey corner shop before it and a wing behind that. LoD2.2 finds the three
 * heights but joins them with sloping slivers (a hipped cap on the shop, a slope across the row's foot), and the recipe
 * roof (recipeRoof.ts) runs each front's height back over the whole plot, which would cut the wing down to the shop.
 * Here the footprint is cut by two lines, both read off the pand's own fronts: the end of the row (a point on the face
 * front) and the wing's wall. Everything beside the row's end is the row, before the wing's wall the corner, behind it
 * the wing, each flat at its given height. The house then keeps the result with `roof.source: "3dbag"`.
 */
import {roofHeightAt, type BuildingFacts} from '../buildingRecipe/facts.ts';
import {clipBand, footprintTriangles} from './recipeRoof.ts';

export interface TerraceHeights {rowM: number; cornerM: number; wingM: number}

/** The step between the row's roof and the corner's stands this far inside the row's end (m). */
const STEP_M = 0.04;

const area = (r: number[][]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length], o = r[0]; return s + (p[0] - o[0]) * (q[1] - o[1]) - (q[0] - o[0]) * (p[1] - o[1]); }, 0) / 2);

/** `rowEndM`: metres along the face front (fronts[0]) where the row ends; the wing is the front with `wingOf`. */
export function terraceRoof(facts: BuildingFacts, rowEndM: number, heights: TerraceHeights): BuildingFacts['roofsRD'] {
  const row = facts.fronts[0], wing = facts.fronts.find(f => f.wingOf);
  if (!wing) throw Error(`${facts.pandId}: terraceRoof needs a wing front (add-front.ts --near --as)`);
  const [a, b] = row.endpointsRD, len = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const polys = facts.surveyFootprintPolygonsRD, corners = polys.flatMap(p => p.flat());
  // The row ends beside a footprint corner when one stands there, STEP_M inside it: a corner both roofs share would be
  // drawn at the lower one's eaves and tilt the row's edge down to it.
  const along = (p: number[]) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1];
  const end = along(corners.reduce((m, c) => Math.abs(along(c) - rowEndM) + Math.abs((c[0] - a[0]) * u[1] - (c[1] - a[1]) * u[0]) < Math.abs(along(m) - rowEndM) + Math.abs((m[0] - a[0]) * u[1] - (m[1] - a[1]) * u[0]) ? c : m)) - STEP_M;
  const n = wing.outwardNormalRD, w = wing.endpointsRD[0], out = (p: number[]) => (p[0] - w[0]) * n[0] + (p[1] - w[1]) * n[1];
  const zones: {h: number; cut: (t: number[][]) => number[][]}[] = [
    {h: heights.rowM, cut: t => clipBand(t, along, -Infinity, end)},
    {h: heights.cornerM, cut: t => clipBand(clipBand(t, along, end, Infinity), out, 0, Infinity)},
    {h: heights.wingM, cut: t => clipBand(clipBand(t, along, end, Infinity), out, -Infinity, 0)},
  ];
  const roofs: BuildingFacts['roofsRD'] = [];
  for (const {h, cut} of zones) {
    // The clipped triangles are convex, so each is its own flat surface: the cut stays an exact partition of the footprint.
    for (const r of polys.flatMap(p => footprintTriangles(p)).map(cut)) if (r.length >= 3 && area(r) >= 1e-5) {
      const v = r.map(p => [p[0], p[1], facts.heights.groundNAP + h]);
      roofs.push({surfaceId: `terrace-${roofs.length}`, vertices: v, ringsRD: [v], slopeDeg: 0, areaM2: area(v)});
    }
  }
  return roofs;
}

/** The facts with the terraces as their roof, and every front's roof profile read off them. */
export function withTerraceRoof(facts: BuildingFacts, rowEndM: number, heights: TerraceHeights): BuildingFacts {
  const roofsRD = terraceRoof(facts, rowEndM, heights);
  const fronts = facts.fronts.map(f => {
    const [a, b] = f.endpointsRD, n = f.outwardNormalRD, topProfile: typeof f.topProfile = [];
    for (let k = 0; k <= 40; k++) {
      const t = 0.01 + 0.98 * k / 40, h = roofHeightAt(roofsRD, [a[0] + (b[0] - a[0]) * t - n[0] * 0.08, a[1] + (b[1] - a[1]) * t - n[1] * 0.08], facts.heights.groundNAP);
      // A sample beside the step would give the row's front the corner's height as its lowest eaves.
      if (f === facts.fronts[0] && Math.abs(f.widthM * t - rowEndM) < 0.25) continue;
      if (h !== null) topProfile.push({alongM: f.widthM * t, heightM: h});
    }
    const hs = topProfile.map(p => p.heightM).sort((x, y) => x - y);
    return {...f, topProfile, eavesM: hs[Math.floor(hs.length * 0.1)] ?? f.eavesM, topM: hs.at(-1) ?? f.topM};
  });
  // `recipe`: authored flats, so the survey's roof cleanup (which pulls a front's edge down to the lowest shell) leaves them alone.
  return {...facts, roofsRD, fronts, roofSource: {kind: 'recipe', surveyRoofMaxM: facts.heights.roofMaxM, capM: heights.rowM}};
}
