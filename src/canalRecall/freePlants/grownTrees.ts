/**
 * The crowns of the leafy trees, grown in the browser by EZ-Tree (MIT, Daniel Greenheck; src/vendor/ez-tree): a tree is a
 * preset and a seed, so only its leaf picture is downloaded. `treeModels.ts` still decides everything else: every grown
 * tree is 1 high and as wide as our own model of that kind, so an instance keeps its measured size.
 * Pure: three.js is used for its arithmetic only.
 */
import { loadPreset, Tree } from '../../vendor/ez-tree/index.js';
import type { PlantMesh } from './pack.ts';

/** The leaf pictures in `trees.webp`, cells of a sheet of so many columns and rows. The last corner is white, for bark. */
export const LEAF_SHEET = [4, 2] as const;
export const LEAF_CELL = { ash: 0, oak: 1, plane: 2, elm: 3, maple: 4, willow: 5, alder: 6, lime: 7 } as const;
export type Leaf = keyof typeof LEAF_CELL;
/** The genus whose leaf comes closest: its own, or one of the same build. */
const LEAF_OF: Record<Leaf, string> = {
  // Many small leaflets.
  ash: 'fraxinus robinia gleditsia sorbus juglans pterocarya sophora styphnolobium ailanthus koelreuteria aesculus gymnocladus carya',
  oak: 'quercus crataegus', plane: 'platanus liriodendron ficus', maple: 'acer liquidambar',
  // An oval with a point and teeth: most trees.
  elm: 'ulmus zelkova carpinus ostrya betula prunus malus pyrus fagus castanea celtis amelanchier magnolia parrotia mespilus',
  willow: 'salix elaeagnus hippophae', alder: 'alnus corylus ginkgo cercidiphyllum hamamelis', lime: 'tilia populus catalpa morus paulownia davidia cercis',
};
const BY_GENUS = new Map(Object.entries(LEAF_OF).flatMap(([leaf, genera]) => genera.split(' ').map(g => [g, leaf as Leaf] as const)));
/** The leaf of `species` (tree-typology.js normalizedTreeName); null: not known, the tree keeps its shape's own. */
export function leafOf(species: string): Leaf | null {
  // The one maple with an ash's leaves.
  return species.startsWith('acer negundo') ? 'ash' : BY_GENUS.get(species.split(' ')[0]) ?? null;
}
/**
 * A tree's leaf travels in the red of its instance colour, which stays under 1: 2 for the first cell, 4 for the second, 0 for its
 * shape's own. So one draw holds every species of a shape. barkColours in inventory-trees-source.js takes it out with `LEAF_GLSL`.
 */
export const withLeaf = (red: number, species: string): number => { const leaf = leafOf(species); return leaf ? red + 2 * (LEAF_CELL[leaf] + 1) : red; };
/** After `color_vertex`: the instance's own colour, and with `sheet` the place of this corner in its leaf's cell. */
export const LEAF_GLSL = (sheet: boolean): string => `
#ifdef USE_INSTANCING_COLOR
 float leafCell = floor(instanceColor.r * 0.5);
 vColor.rgb = color.rgb * vec3(instanceColor.r - 2.0 * leafCell, instanceColor.gb);
${sheet ? ` if (leafCell > 0.5 && bark < 0.5) vMapUv = (vec2(mod(leafCell - 1.0, ${LEAF_SHEET[0]}.0), floor((leafCell - 1.0) / ${LEAF_SHEET[0]}.0)) + fract(uv * vec2(${LEAF_SHEET.join('.0, ')}.0))) / vec2(${LEAF_SHEET.join('.0, ')}.0);
` : ''}#endif`;
const BARK_UV = 0.999;
type Kind = { preset: string; /** Where the species is not known. */ leaf: Leaf; /** One a shape. */ seeds: number[]; /** Half the crown's width of our own near and far model, which nine leaves in ten stay inside. */ wide: [number, number]; /** Linear RGB, as our own model has it. */ bark: [number, number, number] };
const BROWN: Kind['bark'] = [0.133, 0.095, 0.053];
/** What stands in for each of our kinds. The palm, fir, weeping, pruned, globe and trained trees keep our own. */
export const KINDS: Record<string, Kind> = {
  elm: { preset: 'Ash Medium', leaf: 'elm', seeds: [36330, 11], wide: [0.27, 0.301], bark: BROWN },
  plane: { preset: 'Oak Large', leaf: 'plane', seeds: [23399, 12], wide: [0.322, 0.348], bark: [0.275, 0.262, 0.175] },
  round: { preset: 'Oak Medium', leaf: 'ash', seeds: [35729, 13], wide: [0.265, 0.299], bark: BROWN },
  dome: { preset: 'Ash Medium', leaf: 'lime', seeds: [21], wide: [0.251, 0.274], bark: [0.153, 0.122, 0.08] },
  airy: { preset: 'Ash Small', leaf: 'ash', seeds: [31], wide: [0.274, 0.3], bark: [0.162, 0.122, 0.072] },
  spread: { preset: 'Oak Large', leaf: 'oak', seeds: [41], wide: [0.351, 0.385], bark: [0.114, 0.091, 0.058] },
  cone: { preset: 'Aspen Medium', leaf: 'ash', seeds: [51], wide: [0.208, 0.23], bark: BROWN },
  column: { preset: 'Aspen Medium', leaf: 'ash', seeds: [61], wide: [0.137, 0.166], bark: BROWN },
  upright: { preset: 'Aspen Medium', leaf: 'ash', seeds: [71], wide: [0.196, 0.223], bark: [0.147, 0.12, 0.08] },
  birch: { preset: 'Aspen Medium', leaf: 'elm', seeds: [81], wide: [0.19, 0.209], bark: [0.687, 0.694, 0.558] },
};
/**
 * How a skeleton is meshed. What a crown costs is the pixels its cards fill, seen or empty, so `cards` holds it to that many
 * layers of cards over its outline: the leaf picture is a dense sprig (build-leaves.ts), and few of them close a crown.
 */
const DETAIL = {
  near: { sectionStride: 6, segmentFactor: 0.4, leafScale: 1.5, cards: 4.6 },
  far: { sectionStride: 12, segmentFactor: 0.25, leafScale: 2.3, cards: 3, billboard: 'single' },
} as const;
/** The thickest branches that are drawn: the leaves hide the rest. */
const BRANCHES = { near: 110, far: 27 } as const;
type Lod = keyof typeof DETAIL;

/** Every shape that is grown: `elm-0`, `elm-1`, ... */
export const GROWN: readonly string[] = Object.entries(KINDS).flatMap(([kind, k]) => k.seeds.map((_, i) => `${kind}-${i}`));
const grown = new Map<string, Record<Lod, PlantMesh>>();

/** A shape's two models, grown the first time (some 10-20 ms) and kept. */
export function grow(shape: string): Record<Lod, PlantMesh> {
  const known = grown.get(shape); if (known) return known;
  const [kind, at] = shape.split('-'), k = KINDS[kind], tree = new Tree();
  tree.options.copy(loadPreset(k.preset)); tree.options.seed = k.seeds[Number(at)]; tree.options.branch.radius[0] *= 0.6;
  // No levels: the skeleton alone, meshed below as we want it.
  tree.generateLODs([]);
  tree.skeleton.branches.sort((a, b) => b.baseRadius - a.baseRadius);
  const lod = (l: Lod) => { tree.skeleton.branches.splice(BRANCHES[l]); return meshOf(tree, kind, l); }, both = { near: lod('near'), far: lod('far') };
  grown.set(shape, both); return both;
}

/** Canonical grown shape and LOD for one of our tree keys (`tree-elm-2`, `near`), or null when not EZ-Tree grown. */
export function grownShapeId(key: string, lod: string): { shape: string; lod: Lod } | null {
  const [, kind, variant] = key.split('-'), k = KINDS[kind];
  return k && (lod === 'near' || lod === 'far') ? { shape: `${kind}-${Number(variant) % k.seeds.length}`, lod } : null;
}

/** Drop a grown LOD's CPU arrays once wrapped in a BufferGeometry whose attributes free on upload. */
export function dropGrownShape(shape: string, lod: Lod): void {
  const entry = grown.get(shape) as Partial<Record<Lod, PlantMesh>> | undefined;
  if (!entry) return;
  delete entry[lod];
  if (!entry.near && !entry.far) grown.delete(shape);
}

/** The grown model of one of our tree models (`tree-elm-2`), or null: that one stays our own. */
export function grownTree(key: string, lod: string): PlantMesh | null {
  const id = grownShapeId(key, lod);
  if (!id) return null;
  const entry = grown.get(id.shape) as Partial<Record<Lod, PlantMesh>> | undefined;
  if (entry && !entry[id.lod]) grown.delete(id.shape);
  return grow(id.shape)[id.lod];
}

/** The value nine in ten stay under. */
const ninth = (n: number, at: (i: number) => number): number => Float32Array.from({ length: n }, (_, i) => at(i)).sort()[Math.floor(n * 0.9)];

/** Every how manieth leaf is kept, so the cards fill `cards` times the crown's outline seen from the side. */
function strideOf(tree: Tree, lod: Lod): number {
  const { branches, leaves } = tree.createGeometry({ ...DETAIL[lod], leafStride: 1 }), at = leaves.attributes.position, index = leaves.index!, G = 48;
  let area = 0, wide = 0, top = 0; for (let i = 0; i < at.count; i++) { wide = Math.max(wide, Math.abs(at.getX(i))); top = Math.max(top, at.getY(i)); }
  const seen = new Uint8Array(G * G);
  for (let j = 0; j < index.count; j += 3) {
    const [a, b, c] = [0, 1, 2].map(k => index.getX(j + k));
    area += Math.abs((at.getX(b) - at.getX(a)) * (at.getY(c) - at.getY(a)) - (at.getX(c) - at.getX(a)) * (at.getY(b) - at.getY(a))) / 2;
    const x = (at.getX(a) + at.getX(b) + at.getX(c)) / 3, y = (at.getY(a) + at.getY(b) + at.getY(c)) / 3;
    seen[Math.min(G - 1, Math.floor((x / wide + 1) / 2 * G)) + G * Math.max(0, Math.min(G - 1, Math.floor(y / top * G)))] = 1;
  }
  branches.dispose(); leaves.dispose();
  const outline = seen.reduce((n, v) => n + v, 0) / (G * G) * 2 * wide * top;
  return Math.max(1, Math.round(area / (DETAIL[lod].cards * outline)));
}

/**
 * How high the full crown reaches, as a part of its top twig's height. A grown tree ends in a few thin twigs: set 1 high by
 * those, its leaves ended a tenth below the height the tree was measured at (real crowns are 0.44 as wide in their top tenth
 * as at their widest, grown ones 0.2; docs/reports/trees-silhouette-20261110).
 */
const FULL = 0.3, FULL_AT = 0.97;
export function fullHeight(at: { count: number; getX(i: number): number; getY(i: number): number }, index: { count: number; getX(i: number): number }, top: number): number {
  const H = 50, W = 48, seen = new Uint8Array(H * W); let wide = 0;
  for (let i = 0; i < at.count; i++) wide = Math.max(wide, Math.abs(at.getX(i)));
  for (let j = 0; j < index.count; j += 3) {
    const [a, b, c] = [0, 1, 2].map(k => index.getX(j + k));
    for (const [u, v] of [[1, 0], [0, 1], [0, 0], [0.5, 0.5], [0.5, 0], [0, 0.5], [0.33, 0.33]]) {
      const w = 1 - u - v, x = u * at.getX(a) + v * at.getX(b) + w * at.getX(c), y = u * at.getY(a) + v * at.getY(b) + w * at.getY(c);
      seen[Math.min(W - 1, Math.floor((x / wide + 1) / 2 * W)) + W * Math.max(0, Math.min(H - 1, Math.floor(y / top * H)))] = 1;
    }
  }
  const rows = Array.from({ length: H }, (_, r) => seen.subarray(r * W, (r + 1) * W).reduce((n, v) => n + v, 0)), need = FULL * Math.max(...rows);
  for (let r = H - 1; r > 0; r--) if (rows[r] >= need) return (r + 1) / H;
  return 1;
}
/** Where all but the lowest fiftieth of the leaf triangles begin. */
function footOf(at: { getY(i: number): number }, index: { count: number; getX(i: number): number }): number {
  const low = Float32Array.from({ length: index.count / 3 }, (_, j) => Math.min(at.getY(index.getX(3 * j)), at.getY(index.getX(3 * j + 1)), at.getY(index.getX(3 * j + 2)))).sort();
  return low[Math.floor(low.length / 50)];
}
/** Stretches the crown, which begins at `low`, so that `full` comes at FULL_AT; the twigs above it get what is left. The trunk stays. */
export const raised = (z: number, low: number, full: number): number => full >= FULL_AT || z <= low ? z
  : z <= full ? low + (z - low) * (FULL_AT - low) / (full - low) : FULL_AT + (z - full) * (1 - FULL_AT) / (1 - full);

function meshOf(tree: Tree, kind: string, lod: Lod): PlantMesh {
  const k = KINDS[kind], { branches, leaves } = tree.createGeometry({ ...DETAIL[lod], leafStride: strideOf(tree, lod) }), leaf = LEAF_CELL[k.leaf], wood = k.bark;
  const at = leaves.attributes.position;
  let top = 0, low = Infinity; for (let i = 0; i < at.count; i++) { top = Math.max(top, at.getY(i)); low = Math.min(low, at.getY(i)); }
  const full = fullHeight(at, leaves.index!, top);
  low /= top;
  // From the crown's foot as crownClearance.ts takes it, so the leaves over a rider's head stay where they were.
  const foot = footOf(at, leaves.index!) / top;
  // As wide as our own; the trunk is squeezed or widened with the crown.
  const side = k.wide[lod === 'near' ? 0 : 1] / ninth(at.count, i => Math.hypot(at.getX(i), at.getZ(i)));
  const corners = branches.index!.count + leaves.index!.count;
  const out: PlantMesh = { positions: new Float32Array(3 * corners), normals: new Float32Array(3 * corners), colours: new Float32Array(3 * corners), bark: new Float32Array(corners), uvs: new Float32Array(2 * corners), triangles: corners / 3 };
  const { positions: P, normals: N, colours: C, uvs: U } = out;
  let c = 0;
  for (const g of [branches, leaves]) {
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, index = g.index!;
    for (let j = 0; j < index.count; j++, c++) {
      // y is up there, z is up here.
      const i = index.getX(j), x = p.getX(i) * side, y = -p.getZ(i) * side, z = raised(p.getY(i) / top, foot, full), l = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) || 1;
      P[3 * c] = x; P[3 * c + 1] = y; P[3 * c + 2] = Math.max(0, z);
      N[3 * c] = n.getX(i) / l; N[3 * c + 1] = -n.getZ(i) / l; N[3 * c + 2] = n.getY(i) / l;
      if (g === branches) {
        const s = 1 - 0.35 * Math.min(1, Math.max(0, (z - 0.3) / 0.4));
        C[3 * c] = wood[0] * s; C[3 * c + 1] = wood[1] * s; C[3 * c + 2] = wood[2] * s; out.bark[c] = 1; U[2 * c] = U[2 * c + 1] = BARK_UV;
        continue;
      }
      // Shade as our own crowns have it: light and warm on top and outside, dark and cool below and within.
      const up = (z - low) / (1 - low), outer = Math.min(1, Math.hypot(x, y) / (0.25 * (1 + up)) + up * 0.6), s = (0.74 + 0.5 * up) * (0.72 + 0.4 * outer);
      // Four corners a card, each card a little lighter or darker than the next, so leaves show against leaves.
      const own = (0.8 + 0.3 * ((Math.floor(i / 4) * 0.618034) % 1)) * (0.68 + 0.6 * uv.getY(i)), t = s * own;
      C[3 * c] = t * (0.9 + 0.16 * up); C[3 * c + 1] = t * 1.04; C[3 * c + 2] = t * (1.04 - 0.2 * up);
      // Lit as one round crown, not as so many flat cards.
      const h = (z - low) / (1 - low) - 0.42, m = Math.hypot(x, y, h * 0.6) || 1;
      let e = 0; for (const [q, v] of [x / m, y / m, h * 0.6 / m + 0.25].entries()) { N[3 * c + q] = 0.3 * N[3 * c + q] + 0.8 * v; e += N[3 * c + q] ** 2; }
      for (let q = 0; q < 3; q++) N[3 * c + q] /= Math.sqrt(e) || 1;
      U[2 * c] = (leaf % LEAF_SHEET[0] + 0.01 + 0.98 * uv.getX(i)) / LEAF_SHEET[0]; U[2 * c + 1] = (Math.floor(leaf / LEAF_SHEET[0]) + 1 - (0.01 + 0.98 * uv.getY(i))) / LEAF_SHEET[1];
    }
  }
  branches.dispose(); leaves.dispose();
  return out;
}
