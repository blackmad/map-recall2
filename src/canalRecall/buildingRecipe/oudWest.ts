/**
 * Post-library geometry of the 1890s-1900s Oud-West row set (Nassaukade 145-152, the block opposite berth 506), all
 * opt-in by intent field and reported by the fit (fit.ts); a house without them is untouched (`applyOudWest` returns
 * null):
 *
 *  - `addTimberBalconies` (`balconies.style: timber-bracketed`): a timber platform on carved brackets with a guard on its
 *    front and both returns, white turned balusters under a handrail or a wrought-iron grille.
 *  - `paintErkers` (`bayWindows.finish: painted`): a timber erker's panels and closures in the trim colour (the library
 *    builds them in the wall brick); its cap follows in `addErkerCaps` (amsterdamSchool.ts).
 *  - `markPaintedBrick` (`palette.wallMaterial: painted-brick`): the wall materials carry `tintSource: measured`, so the
 *    look keeps the measured paint colour on the brick texture instead of lifting it into the city brick range; a dark
 *    tympanum (`windowHead.tympanum: dark`) on such a wall is the same paint in shadow and is marked with it.
 *    `palette.wallTint: measured` does the same for unpainted brick whose measured colour the brick range would clamp
 *    (a sunlit light brick, a grey-brown brick).
 *  - `paintStoreys` (`paintedStoreys`): the painted-storey facings (fit.ts) take the paint colour as a measured tint.
 *  - `markPaintedStone` (`palette.stoneMaterial: painted`): the stone dressings (painted bands, springers, keystones, arch
 *    rings, eared heads, console sills) carry `tintSource: measured`, so the look draws the measured white paint instead
 *    of mixing it into the city's pale sandstone.
 *
 * The painted bands, eared heads and console sills are library dressings laid out in fit.ts. Facade-frame passes work in
 * the library's elevation frame (x along the front, y up, z outward from the wall plane).
 */
import * as T from 'three';
import type {CanalHouseRecipe} from '../canalhouseRecipes.ts';
import type {FitReport} from './fit.ts';
import {groundPaint, type CanalHouseIntent} from './intent.ts';
import {prism} from './amsterdamSchool.ts';
import {BALUSTER, guardRun, type BoxFn, type LevelRun} from './ironRailing.ts';

type Balcony = NonNullable<FitReport['fronts'][number]['timberBalconies']>[number];
const material = (colour: string) => new T.MeshStandardMaterial({color: colour, roughness: 1});
const meshOf = (values: number[], mat: T.Material, name: string, component: string, surface: string, pandId: string) => {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(values, 3)); g.computeVertexNormals();
  const m = new T.Mesh(g, mat); m.name = name; m.userData = {component, surface, pandId};
  return m;
};

/** Baluster and guard proportions of a timber balcony (metres): the shared iron railing's (ironRailing.ts). */
export {BALUSTER};
/** Carved bracket profile in (outward z, y below the platform underside), metres: a deep top arm curving down to the wall. */
export const BRACKET_PROFILE: [number, number][] = [[0, 0], [0.6, 0], [0.5, -0.16], [0.18, -0.42], [0, -0.58]];
/** Stone console profile (`stone-console`), the same frame: a stocky block with a curved underside, 0.14 m thick. */
/** Wrought iron of a stone-console balcony: dark, not the door colour (ruysch-307-393's red doors drew red rails). */
export const STONE_CONSOLE_IRON = '#26282a';
export const CONSOLE_PROFILE: [number, number][] = [[0, 0], [0.5, 0], [0.48, -0.14], [0.3, -0.28], [0.1, -0.38], [0, -0.4]];
/** Iron bracket profile (`iron-bracketed`), the same frame: a triangle from the plate's front edge down to the wall, 4 cm thick. */
export const IRON_BRACKET_PROFILE: [number, number][] = [[0, 0], [0.62, 0], [0.56, -0.06], [0, -0.5]];

/** Box from (x0, y0, z0) to (x1, y1, z1); `skip` leaves out hidden faces ('top', 'bottom', 'back'). */
function box(values: number[], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip: string[] = []) {
  const quad = (a: number[], b: number[], c: number[], d: number[]) => values.push(...a, ...b, ...c, ...a, ...c, ...d);
  quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // front (+z)
  if (!skip.includes('back')) quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
  quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // -x
  quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // +x
  if (!skip.includes('top')) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
  if (!skip.includes('bottom')) quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
}

/**
 * One timber balcony in facade coordinates: `platform` (slab + brackets, trim colour) and `guard` (balusters and rails, or
 * an iron grille). Exported for tests.
 */
export function timberBalconyGeometry(b: Balcony): {platform: number[]; guard: number[]; balusters: number} {
  const platform: number[] = [], guard: number[] = [], B = BALUSTER, x0 = b.leftM, x1 = b.leftM + b.widthM, y = b.floorM, z1 = b.projectM;
  box(platform, x0, x1, y - b.slabM, y, -0.005, z1);
  // Carved brackets: one per ~1.1 m (at least two), inset from the ends, 16 cm thick (Nassaukade 145,
  // panorama 2025-06-18; note bf9e3654: 8 cm read as sticks on the white brick). Stone consoles: two, 14 cm thick,
  // 0.2 m in from the slab ends.
  const stone = b.kind === 'stone-console', ironB = b.kind === 'iron-bracketed', n = stone ? 2 : Math.max(2, Math.round(b.widthM / 1.1) + 1), under = y - b.slabM, inset = stone ? 0.2 : ironB ? 0.12 : 0.14, half = stone ? 0.07 : ironB ? 0.02 : 0.08;
  const profile = stone ? CONSOLE_PROFILE : ironB ? IRON_BRACKET_PROFILE : BRACKET_PROFILE, scale = stone ? 0.6 : ironB ? 0.7 : 0.75;
  for (let k = 0; k < n; k++) {
    const cx = x0 + inset + (b.widthM - 2 * inset) * k / (n - 1), plan = profile.map(([z, dy]) => [z * z1 / scale, under + dy] as [number, number]);
    // A bracket is a prism across x of its (z, y) profile.
    const pts = plan, xa = cx - half, xb = cx + half;
    const cz = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      if (i === pts.length - 1) continue; // the wall side (z = 0) is hidden
      if (p[1] === q[1] && p[1] === under) continue; // the top lies under the platform
      const nz = q[1] - p[1], ny = -(q[0] - p[0]), out = nz * ((p[0] + q[0]) / 2 - cz) + ny * ((p[1] + q[1]) / 2 - cy) >= 0;
      const quad = out ? [[xa, p[1], p[0]], [xa, q[1], q[0]], [xb, q[1], q[0]], [xb, p[1], p[0]]] : [[xb, p[1], p[0]], [xb, q[1], q[0]], [xa, q[1], q[0]], [xa, p[1], p[0]]];
      platform.push(...quad[0], ...quad[1], ...quad[2], ...quad[0], ...quad[2], ...quad[3]);
    }
    for (const [x, sgn] of [[xa, -1], [xb, 1]] as const) for (let i = 1; i + 1 < pts.length; i++) {
      const a = [x, pts[0][1], pts[0][0]], c = [x, pts[i][1], pts[i][0]], d = [x, pts[i + 1][1], pts[i + 1][0]];
      platform.push(...(sgn > 0 ? [...a, ...c, ...d] : [...a, ...d, ...c]));
    }
  }
  // Guard on the front (just inside the platform edge) and both returns back to the wall.
  const zf = z1 - B.insetM, top = y + b.guardM, runs: LevelRun[] = [
    {along: 'x', a: x0 + B.insetM, c: x1 - B.insetM, at: zf},
    {along: 'z', a: 0.02, c: zf, at: x0 + B.insetM},
    {along: 'z', a: 0.02, c: zf, at: x1 - B.insetM},
  ];
  let balusters = 0;
  // The kit's shared iron railing (ironRailing.ts guardRun): the same members the stoop guards use.
  const into: BoxFn = (xa, xb, ya, yb, za, zb, skip = []) => box(guard, xa, xb, ya, yb, za, zb, skip);
  for (const r of runs) balusters += guardRun(into, r, y, top, b.rail === 'iron' ? 'iron' : 'turned', b.guardM);
  return {platform, guard, balusters};
}

/** Timber balconies of every front that has them (fit report `timberBalconies`). */
export function addTimberBalconies(group: T.Group, intent: CanalHouseIntent, recipe: CanalHouseRecipe, fit: FitReport): number {
  let added = 0;
  for (const f of fit.fronts) {
    const facade = group.getObjectByName(`elevation/${f.id}`);
    if (!f.timberBalconies?.length || !facade) continue;
    const palette = recipe.elevations.find(e => e.id === f.id)?.palette?.value ?? recipe.palette.value;
    const trim = material(palette.trim), iron = material(palette.door), stone = material(palette.stone ?? palette.trim), ironDark = material(STONE_CONSOLE_IRON);
    for (const b of f.timberBalconies) {
      const g = timberBalconyGeometry(b), slab = b.kind === 'stone-console' ? stone : b.kind === 'iron-bracketed' ? ironDark : trim;
      // Surface `paint` (slot paint: painted timber and iron, the frame texture cell, its own colour), not trim/door: those
      // export as opening slots, and the glb audit judged the brackets and the 0.6 m guard returns as windows outside their
      // wall (nassau-145-152, 18 parts; lane H7 r3, #354), as it did timber dormers (#81, dormerBody).
      facade.add(meshOf(g.platform, slab, `timber-balcony/${b.id}/platform`, 'balcony', 'paint', intent.pandId));
      facade.add(meshOf(g.guard, b.rail === 'iron' ? (b.kind === 'stone-console' || b.kind === 'iron-bracketed' ? ironDark : iron) : slab, `timber-balcony/${b.id}/guard`, 'balcony', 'paint', intent.pandId));
      added++;
    }
  }
  return added;
}

/** A painted (timber) erker: the library's wall-brick panels and closures of its glazed modules take the trim colour. */
export function paintErkers(group: T.Group, recipe: CanalHouseRecipe, fit: FitReport): number {
  let painted = 0;
  for (const f of fit.fronts) {
    const facade = group.getObjectByName(`elevation/${f.id}`);
    if (f.erker?.finish !== 'painted' || !facade) continue;
    const trim = material((recipe.elevations.find(e => e.id === f.id)?.palette?.value ?? recipe.palette.value).trim);
    facade.traverse(o => {
      if (o instanceof T.Mesh && /(?:^|[-/])erker-s\d+\/(?:.*\/)?wall\//.test(o.name)) { o.material = trim; o.userData.surface = 'trim'; painted++; }
    });
  }
  return painted;
}

/** Every mesh `pick` selects exports its material colour as a measured tint (materials are cloned, never edited in place). */
function markMeasured(group: T.Group, pick: (o: T.Mesh) => boolean, whitePoint?: string): number {
  let marked = 0;
  const clones = new Map<T.Material, T.Material>();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || !pick(o) || Array.isArray(o.material) || o.material.userData.tintSource) return;
    let m = clones.get(o.material);
    if (!m) { const c = o.material.clone(); c.userData = {...o.material.userData, tintSource: 'measured', ...(whitePoint ? {tintWhitePoint: whitePoint} : {})}; clones.set(o.material, c); m = c; }
    o.material = m; marked++;
  });
  return marked;
}

/** Painted brick: every wall-surface material of the house exports its colour as a measured tint. */
export function markPaintedBrick(group: T.Group, whitePoint?: string): number {
  return markMeasured(group, o => o.userData.surface === 'wall', whitePoint);
}

/** Dark tympana (`windowHead.tympanum: dark`) on a painted-brick house: the same paint in shadow, a measured tint too. */
export function markDarkTympana(group: T.Group, whitePoint?: string): number {
  return markMeasured(group, o => o.userData.surface === 'accent' && /(?:^|\/)ornament\/[^/]*tympanum-/.test(o.name), whitePoint);
}

/**
 * Measured roof colour (`palette.roofTint`): every pitched roof mesh of the house's roof material (the kit's steep and low
 * classes, fit.ts `ROOF_COLOURS`; the flat class stays) takes `hex` and exports it as a measured tint, so the look draws it
 * as given instead of lifting an unmeasured pantile into the city's bright tile range. Returns the meshes recoloured.
 */
export function markRoofTint(group: T.Group, hex: string, classes: {steep: string; low: string}): number {
  const want = new T.Color(hex), pitched = new Set([classes.steep, classes.low].map(c => new T.Color(c).getHexString()));
  let marked = 0;
  const clones = new Map<T.Material, T.Material>();
  group.traverse(o => {
    if (!(o instanceof T.Mesh) || o.userData.surface !== 'roof' || Array.isArray(o.material) || !(o.material instanceof T.MeshStandardMaterial)) return;
    if (!pitched.has(o.material.color.getHexString())) return;
    let m = clones.get(o.material);
    if (!m) { const c = o.material.clone(); c.color.copy(want); c.userData = {...o.material.userData, tintSource: 'measured'}; clones.set(o.material, c); m = c; }
    o.material = m; marked++;
  });
  return marked;
}

/** Painted stone: every stone-surface material (the white stucco dressings) exports its colour as a measured tint. */
export function markPaintedStone(group: T.Group): number {
  return markMeasured(group, o => o.userData.surface === 'stone');
}

/**
 * A rendered crown face (`renderedGable`) stands this much further out than the library's crown (2 cm proud of the front).
 * The brick front behind it runs up into a full-width gable (lennepkade-1-17 161673, Jacob van Lennepkade 13: 7.1 m2 of
 * render 20 mm in front of the wall's brick, install audit zfight-tight, 2-3 cm); a brick crown on brick never showed it
 * because both faces are one colour. 3.5 cm clears the 3 cm band. The band stripes laid across that gable (the face's
 * speklagen, 6 cm proud of the brick) move out with it, so the crown never stands 2.5 cm under them (lennepkade 161673:
 * brick -17 mm, crown +3, stripes +40..46 mm; no crown depth between brick and stripes clears both).
 */
export const RENDERED_GABLE_PROUD_M = 0.015;

/** A mesh's box in its parent's frame (geometry box moved by its position; the facade parts carry no rotation). */
function meshBox(m: T.Mesh): T.Box3 {
  if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
  return m.geometry.boundingBox!.clone().translate(m.position);
}

/**
 * Painted storeys (`paintedStoreys`): on each front that lists them, the painted-storey facings (fit.ts, band ids
 * `painted-storey-s<n>`) take the front's paint colour as a measured tint (one material clone per front).
 */
export function paintStoreys(group: T.Group, intent: CanalHouseIntent): number {
  let painted = 0;
  for (const f of intent.fronts) {
    const facade = group.getObjectByName(`elevation/${f.id}`);
    const ps = groundPaint(f);
    if (!(ps || f.renderedGable) || !facade) continue;
    let paint: T.Material | null = null, render: T.Material | null = null, board: T.Material | null = null;
    const panels = new Map<number, T.Material>(), crowns: T.Mesh[] = [];
    facade.traverse(o => {
      if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
      // `renderedGable`: the crown face (not its edges, cap or wings) in the render colour.
      if (f.renderedGable && /(?:^|\/)crown\/(?!edge$|cap-|wing-)[^/]+$/.test(o.name)) {
        if (!render) { const c = (o.material as T.MeshStandardMaterial).clone(); c.color.set(f.renderedGable.colour); c.userData = {...o.material.userData, tintSource: 'measured'}; render = c; }
        o.material = render; o.position.z += RENDERED_GABLE_PROUD_M; crowns.push(o); painted++;
        return;
      }
      // Its bargeboards (bargeboards.ts) in the front's trim colour.
      if (f.renderedGable && /(?:^|\/)ornament\/bargeboard-\d+\/field$/.test(o.name)) {
        if (!board) { const c = (o.material as T.MeshStandardMaterial).clone(); c.color.set(f.palette?.frame ?? intent.palette.frame); c.userData = {...o.material.userData, tintSource: 'measured'}; board = c; }
        o.material = board; painted++;
        return;
      }
      // `paintedStoreys.panels`: each panel facing in its own measured colour.
      const panel = f.paintedStoreys?.panels ? /(?:^|\/)facadeDetail\/bands\/painted-panel-(\d+)\//.exec(o.name) : null;
      if (panel) {
        const k = Number(panel[1]), c = (o.material as T.MeshStandardMaterial).clone();
        c.color.set(f.paintedStoreys!.panels![k].colour); c.userData = {...o.material.userData, tintSource: 'measured'};
        o.material = panels.get(k) ?? (panels.set(k, c), c); painted++;
        return;
      }
      if (!ps || !/(?:^|\/)facadeDetail\/bands\/painted-storey-s\d+\//.test(o.name)) return;
      if (!paint) { const c = (o.material as T.MeshStandardMaterial).clone(); c.color.set(ps.colour); c.userData = {...o.material.userData, tintSource: 'measured'}; paint = c; }
      o.material = paint; painted++;
    });
    if (crowns.length) {
      // Band stripes lying wholly on the rendered crown (x and y inside its extent) stand out with it.
      const on = crowns.map(c => meshBox(c));
      facade.traverse(o => {
        if (!(o instanceof T.Mesh) || !/(?:^|\/)facadeDetail\/bands\/stripe-[^/]+\/piece-\d+$/.test(o.name)) return;
        const b = meshBox(o);
        if (on.some(c => b.min.x >= c.min.x - 0.01 && b.max.x <= c.max.x + 0.01 && b.min.y >= c.min.y - 0.01 && b.max.y <= c.max.y + 0.01)) o.position.z += RENDERED_GABLE_PROUD_M;
      });
    }
  }
  return painted;
}

/** Every Oud-West pass, or null when the house uses none of the set (nothing is touched). */
export function applyOudWest(group: T.Group, intent: CanalHouseIntent, recipe: CanalHouseRecipe, fit: FitReport) {
  const painted = intent.palette.wallMaterial === 'painted-brick' || intent.palette.wallTint === 'measured', paintedStone = intent.palette.stoneMaterial === 'painted';
  const storeys = intent.fronts.some(f => groundPaint(f) || f.renderedGable);
  if (!painted && !paintedStone && !storeys && !fit.fronts.some(f => f.timberBalconies?.length || f.erker?.finish)) return null;
  const dark = painted && intent.fronts.some(f => f.windowHead?.tympanum === 'dark');
  // Painted storeys first: their own measured paint, which the whole-wall mark below then leaves alone.
  const paintedStoreys = storeys ? paintStoreys(group, intent) : 0;
  return {timberBalconies: addTimberBalconies(group, intent, recipe, fit), erkers: paintErkers(group, recipe, fit), paintedWalls: painted ? markPaintedBrick(group, intent.palette.whitePoint) : 0,
    ...(dark ? {darkTympana: markDarkTympana(group, intent.palette.whitePoint)} : {}), ...(paintedStone ? {paintedStone: markPaintedStone(group)} : {}), ...(storeys ? {paintedStoreys} : {})};
}

