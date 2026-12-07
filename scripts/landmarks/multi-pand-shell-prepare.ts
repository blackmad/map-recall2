/**
 * BAG + 3DBAG shell source for a bespoke landmark over several whole panden: a housing block or court of terraced houses
 * (lane blocks-zuid-hoven-20261206; generalises burgerziekenhuis-prepare.ts from two panden to any number).
 *
 *   node --import tsx scripts/landmarks/multi-pand-shell-prepare.ts <id> <pand>[,<pand>...] [out.json]
 *
 * Runs bag-shell-prepare.ts per pand (BAG PDOK WFS CC0, 3DBAG LoD2.2 CC BY 4.0; cached in .cache/pand-reference) and merges
 * them into scripts/landmarks/<id>-footprints.json in the frame of the first pand: x east, z south, y above each pand's own
 * 3DBAG ground. `nativeRings` / `facadeRings` hold one ring per pand, `extraBagIds` the panden after the first (so
 * catalogue-entry-from-shell.ts suppresses them all), `facadeRing` the first pand's.
 * Party walls: a wall whose every vertex lies on another pand's BAG outline (< 0.15 m) is inside the block and dropped,
 * unless it stands higher than the other side's walls on that line (the step where a taller house meets a lower one):
 * those keep their shell wall, as the exterior face above the lower roof.
 */
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

export type Surf = {type: string; rings: number[][][]};
type Src = {bagId: string; anchorRD: number[]; anchor: number[]; groundNAP: number; attributes: Record<string, number | null>; sources: Record<string, string>; nativeRing: number[][]; facadeRing: number[][]; surfaces: Surf[]};

const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** Distance from (x, z) to a closed ring's outline. */
export function toRing(ring: number[][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], c = ring[(i + 1) % ring.length], dx = c[0] - a[0], dz = c[1] - a[1], L2 = dx * dx + dz * dz || 1e-9;
    const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2));
    best = Math.min(best, Math.hypot(x - a[0] - u * dx, z - a[1] - u * dz));
  }
  return best;
}

function inRing(ring: number[][], x: number, z: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/**
 * The stretches (metres along the wall from `fa` to `fb`) the neighbours' walls `others` leave unbacked, ignoring 0.1 m at either
 * end and gaps under 0.05 m between them. Where two pands' back walls step 0.4 m at their seam, the side wall of the deeper one
 * is backed by its neighbour except for the jog between the two backs (stuyt-israelskade, 2026-12-07: a 0.4 x 15.3 m slot).
 */
export function unbacked(fa: number[], fb: number[], others: Surf[]): [number, number][] {
  const fl = Math.hypot(fb[0] - fa[0], fb[2] - fa[2]);
  if (fl < 0.3) return [];
  const ux = (fb[0] - fa[0]) / fl, uz = (fb[2] - fa[2]) / fl;
  const spans = others.map(o => {
    const t = o.rings[0].map(p => (p[0] - fa[0]) * ux + (p[2] - fa[2]) * uz);
    return [Math.min(...t), Math.max(...t)];
  }).sort((x, y) => x[0] - y[0]);
  const gaps: [number, number][] = [];
  let reach = 0;
  for (const [a, b] of spans) { if (a > reach + 0.05) gaps.push([reach, a]); reach = Math.max(reach, b); }
  if (reach < fl) gaps.push([reach, fl]);
  return gaps.filter(([a, b]) => b - a > 0.1 && b > 0.1 && a < fl - 0.1).map(([a, b]) => [Math.max(0, a), Math.min(fl, b)]);
}

/** A four-corner vertical wall cut to the stretch [t0, t1] along fa->fb, its corners slid along the wall (winding kept). */
export function clipWall(s: Surf, fa: number[], fb: number[], t0: number, t1: number): Surf {
  const fl = Math.hypot(fb[0] - fa[0], fb[2] - fa[2]), ux = (fb[0] - fa[0]) / fl, uz = (fb[2] - fa[2]) / fl;
  return {...s, rings: [s.rings[0].map(p => {
    const t = Math.min(t1, Math.max(t0, (p[0] - fa[0]) * ux + (p[2] - fa[2]) * uz));
    return [fa[0] + ux * t, p[1], fa[2] + uz * t];
  })]};
}

/**
 * The surfaces of every pand with party walls dropped. `rings[k]` is pand k's BAG ring, `surfaces[k]` its shell, both in one
 * frame. A wall of pand k on pand j's outline, with pand j behind it, is dropped when j has a wall on the same line (every vertex within 0.3 m of
 * pand k's outline, overlapping in plan) whose top reaches within 0.2 m of this wall's top, and only the stretch those walls leave unbacked is kept.
 */
export function dropPartyWalls(rings: number[][][], surfaces: Surf[][]): {surfaces: Surf[]; pandOf: number[]; dropped: number} {
  // 0.15 m: BAG neighbours share their edges to the centimetre; at 0.3 m a wall across a 0.22 m wedge between two outlines
  // counted as shared and the wedge opened as a 0.7 x 15.8 m slot (harmoniehof-west, 2026-12-06)
  const onRing = (s: Surf, ring: number[][]) => s.type === 'WallSurface' && s.rings[0].every(p => toRing(ring, p[0], p[2]) < 0.15);
  const out: Surf[] = [], pandOf: number[] = [];
  let dropped = 0;
  surfaces.forEach((list, k) => list.forEach(s => {
    if (s.type === 'WallSurface') {
      const top = Math.max(...s.rings[0].map(p => p[1]));
      const xs = s.rings[0].map(p => p[0]), zs = s.rings[0].map(p => p[2]);
      // the wall must also have pand j behind it: a short step wall at a seam (one front 0.6 m ahead of the next) lies on
      // the neighbour's outline too, but faces the street (harmoniehof-west, 2026-12-06: a 0.6 x 15.8 m slot open to the sky)
      const r0 = s.rings[0];
      let fa = r0[0], fb = r0[0], fl = 0;
      for (const u of r0) for (const v of r0) { const l = Math.hypot(u[0] - v[0], u[2] - v[2]); if (l > fl) { fl = l; fa = u; fb = v; } }
      const mx = (fa[0] + fb[0]) / 2, mz = (fa[2] + fb[2]) / 2, nx = fl ? -(fb[2] - fa[2]) / fl : 0, nz = fl ? (fb[0] - fa[0]) / fl : 0;
      const behind = (ring: number[][]) => !fl || inRing(ring, mx + nx * 0.3, mz + nz * 0.3) || inRing(ring, mx - nx * 0.3, mz - nz * 0.3);
      // and pand j's matching wall must stand on this wall's own line, not on another edge of k's outline whose box overlaps
      // (harmoniehof-staal, 2026-12-06: a 9.8 m party wall dropped against a set-back upper wall, open from 0 to 12.8 m)
      const onLine = (o: Surf) => !fl || o.rings[0].every(p => Math.abs((p[0] - fa[0]) * nx + (p[2] - fa[2]) * nz) < 0.15);
      const matching = rings.flatMap((ring, j) => (j !== k && onRing(s, ring) && behind(ring) ? surfaces[j].filter(o => {
        if (!onRing(o, rings[k]) || !onLine(o)) return false;
        const ox = o.rings[0].map(p => p[0]), oz = o.rings[0].map(p => p[2]);
        const overlap = Math.min(Math.max(...xs), Math.max(...ox)) - Math.max(Math.min(...xs), Math.min(...ox)) > -0.05
          && Math.min(Math.max(...zs), Math.max(...oz)) - Math.max(Math.min(...zs), Math.min(...oz)) > -0.05;
        return overlap && Math.max(...o.rings[0].map(p => p[1])) >= top - 0.2;
      }) : []));
      if (matching.length) {
        // covered to within 0.3 m in all, the wall goes (diamantbuurt-smaragdstraat); a longer uncovered stretch is kept
        // (a 1.3 m end opened a 16.8 m slot to the sky; Stuyt's stepped back-wall jog a 0.4 m slit)
        const open = unbacked(fa, fb, matching), gaps = open.reduce((n, [a, b]) => n + b - a, 0) <= 0.3 ? [] : open;
        dropped++;
        // a four-corner wall keeps only its unbacked stretches; any other outline is kept whole when part of it shows
        if (gaps.length && r0.length === 4) for (const [t0, t1] of gaps) { out.push(clipWall(s, fa, fb, t0, t1)); pandOf.push(k); }
        else if (gaps.length) { dropped--; out.push(s); pandOf.push(k); }
        return;
      }
    }
    out.push(s); pandOf.push(k);
  }));
  return {surfaces: out, pandOf, dropped};
}

/**
 * Put every pand's surfaces on the first pand's ground: the merged source keeps y above each pand's own 3DBAG ground, which
 * differs by up to 17 cm along a Harmoniehof block, so the eaves, roofs and seam walls of neighbours missed by that much and
 * the mesh opened along every pand seam (2026-12-06: 1,934 open loops on harmoniehof-zuid). Vertices above `foot` m are
 * raised by the pand's ground minus the reference ground; the foot stays at 0 so the block still stands on the pavement.
 * With one ground (or equal grounds) the surfaces come back unchanged. Pure.
 */
export function levelToCommonGround(surfaces: Surf[], pandOf: number[], groundsNAP: number[], foot = 0.5): Surf[] {
  const ref = groundsNAP[0] ?? 0;
  return surfaces.map((s, i) => {
    const dy = r3((groundsNAP[pandOf[i]] ?? ref) - ref);
    if (!dy) return s;
    return {...s, rings: s.rings.map(r => r.map(p => (p[1] > foot ? [p[0], r3(p[1] + dy), p[2]] : p)))};
  });
}

/**
 * Close the seams between panden: 3DBAG models every pand on its own, so where two meet their wall ends, eaves and hip
 * corners sit a few centimetres apart and the merged mesh shows a sliver crack (harmoniehof-zuid's 12.5 m vertical loops at
 * the ridge-height party walls, 2026-12-06). Vertices of different panden within `tol` m of each other (in 3D) are moved to
 * their common mean; vertices of one pand alone are never moved. Pure.
 */
export function snapAcrossPands(surfaces: Surf[], pandOf: number[], tol = 0.08): Surf[] {
  const pts: {p: number[]; k: number}[] = [];
  const keyOf = (p: number[]) => p.map(v => v.toFixed(4)).join(',');
  const index = new Map<string, number>();
  surfaces.forEach((s, i) => s.rings.forEach(r => r.forEach(p => { const key = `${pandOf[i]}|${keyOf(p)}`; if (!index.has(key)) { index.set(key, pts.length); pts.push({p, k: pandOf[i]}); } })));
  const parent = pts.map((_, i) => i);
  const find = (i: number): number => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
  const grid = new Map<string, number[]>(), cell = (v: number) => Math.floor(v / tol);
  pts.forEach(({p}, i) => { const g = `${cell(p[0])},${cell(p[1])},${cell(p[2])}`; (grid.get(g) ?? grid.set(g, []).get(g)!).push(i); });
  pts.forEach(({p, k}, i) => {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      for (const j of grid.get(`${cell(p[0]) + dx},${cell(p[1]) + dy},${cell(p[2]) + dz}`) ?? []) {
        if (j <= i || pts[j].k === k) continue;
        const q = pts[j].p;
        if (Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) <= tol) parent[find(i)] = find(j);
      }
    }
  });
  const groups = new Map<number, number[]>();
  pts.forEach((_, i) => { const r = find(i); (groups.get(r) ?? groups.set(r, []).get(r)!).push(i); });
  const moved = new Map<number, number[]>();
  for (const g of groups.values()) {
    if (g.length < 2) continue;
    const m = [0, 1, 2].map(c => r3(g.reduce((a, i) => a + pts[i].p[c], 0) / g.length));
    for (const i of g) moved.set(i, m);
  }
  if (!moved.size) return surfaces;
  return surfaces.map((s, i) => ({...s, rings: s.rings.map(r => r.map(p => moved.get(index.get(`${pandOf[i]}|${keyOf(p)}`)!) ?? p))}));
}

/**
 * Stepped walls into rectangles (lane blocks-gratama-olympia-20261206): 3DBAG draws a one-storey shop annex flush with the
 * house above it as one stepped wall polygon (foot, 3.3 m over the annex, 13 m over the house). The hand-block kit rebuilds
 * only the rectangle under a wall's lowest top and leaves the rest as blank shell, so the house's windows were dropped above
 * the annex. A vertical, orthogonal wall polygon standing on one foot line is cut into one rectangle per run of equal top
 * (a rectangle carrying an extra vertex on a side, where the annex's roof meets it, comes back as a plain rectangle: the
 * hand-block kit's run tops read the lowest vertex above the foot); any other wall (sloped tops, gables, non-planar, holes) comes back unchanged, as does every rectangle. Pure.
 */
export function splitSteppedWalls(surfaces: Surf[]): Surf[] {
  return surfaces.flatMap(sf => {
    if (sf.type !== 'WallSurface' || sf.rings.length !== 1 || sf.rings[0].length <= 4) return [sf];
    const r = sf.rings[0];
    let a = r[0], b = r[0], L = 0;
    for (const u of r) for (const v of r) { const l = Math.hypot(u[0] - v[0], u[2] - v[2]); if (l > L) { L = l; a = u; b = v; } }
    if (L < 0.5) return [sf];
    const ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L;
    if (r.some(p => Math.abs((p[0] - a[0]) * uz - (p[2] - a[2]) * ux) > 0.05)) return [sf];
    const P = r.map(p => [(p[0] - a[0]) * ux + (p[2] - a[2]) * uz, p[1]]);
    const E = P.map((p, i) => [p, P[(i + 1) % P.length]]);
    // horizontal edges within 12 cm over their length (3DBAG tops lean a few cm across a 9 m house), vertical within 3 cm
    const flat = ([p, q]: number[][]) => Math.abs(p[1] - q[1]) < 0.12 && Math.abs(p[0] - q[0]) >= 0.03;
    if (!E.every(e => Math.abs(e[0][0] - e[1][0]) < 0.03 || flat(e))) return [sf];
    const y0 = Math.min(...P.map(p => p[1]));
    const ts = [...P.map(p => p[0])].sort((x, y) => x - y).filter((t, i, arr) => i === 0 || t - arr[i - 1] > 0.03);
    const strips: [number, number, number][] = [];
    for (let i = 0; i + 1 < ts.length; i++) {
      const tm = (ts[i] + ts[i + 1]) / 2;
      const ys = E.filter(e => flat(e) && Math.min(e[0][0], e[1][0]) < tm && Math.max(e[0][0], e[1][0]) > tm).map(([p, q]) => (p[1] + q[1]) / 2).sort((x, y) => x - y);
      if (ys.length !== 2 || Math.abs(ys[0] - y0) > 0.12) return [sf];
      const last = strips[strips.length - 1];
      if (last && Math.abs(last[2] - ys[1]) < 0.12) last[1] = ts[i + 1];
      else strips.push([ts[i], ts[i + 1], ys[1]]);
    }
    if (!strips.length) return [sf];
    // the original's facing (Newell normal, horizontal part), so each rectangle keeps the wall's winding
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; nx += (p[1] - q[1]) * (p[2] + q[2]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const at = (t: number, y: number) => [r3(a[0] + ux * t), y, r3(a[2] + uz * t)];
    return strips.map(([t0, t1, top]): Surf => {
      const q = [at(t0, y0), at(t1, y0), at(t1, r3(top)), at(t0, r3(top))];
      let mx = 0, mz = 0;
      for (let i = 0; i < 4; i++) { const p = q[i], c = q[(i + 1) % 4]; mx += (p[1] - c[1]) * (p[2] + c[2]); mz += (p[0] - c[0]) * (p[1] + c[1]); }
      return {type: sf.type, rings: [mx * nx + mz * nz < 0 ? q.reverse() : q]};
    });
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ID = process.argv[2], PANDS = (process.argv[3] ?? '').split(',').filter(Boolean), OUT = process.argv[4] ?? `scripts/landmarks/${ID}-footprints.json`;
  if (!ID || !PANDS.length) { console.error('usage: multi-pand-shell-prepare.ts <id> <pand,...> [out.json]'); process.exit(2); }
  fs.mkdirSync('.cache', {recursive: true});
  const parts: Src[] = PANDS.map(p => {
    const tmp = `.cache/${ID}-${p}.json`;
    execFileSync('node', ['--import', 'tsx', 'scripts/landmarks/bag-shell-prepare.ts', ID, p, tmp], {stdio: 'ignore'});
    return JSON.parse(fs.readFileSync(tmp, 'utf8')) as Src;
  });
  const [A] = parts;
  const moved = parts.map(s => {
    const dx = s.anchorRD[0] - A.anchorRD[0], dz = -(s.anchorRD[1] - A.anchorRD[1]);
    const mv = (p: number[]) => [r3(p[0] + dx), r3(p[1] + dz)];
    return {...s, nativeRing: s.nativeRing.map(mv), facadeRing: s.facadeRing.map(mv),
      surfaces: s.surfaces.map(f => ({type: f.type, rings: f.rings.map(r => r.map(p => [r3(p[0] + dx), p[1], r3(p[2] + dz)]))}))};
  });
  const {surfaces, pandOf, dropped} = dropPartyWalls(moved.map(s => s.nativeRing), moved.map(s => s.surfaces));
  const out = {
    id: ID, bagId: PANDS[0], extraBagIds: PANDS.slice(1),
    anchorRD: A.anchorRD, anchor: A.anchor, groundNAP: A.groundNAP, groundsNAP: parts.map(s => s.groundNAP),
    coordinateConvention: `native east/south metres from the anchor of pand ${PANDS[0]}; y above the 3DBAG ground of the pand each surface belongs to`,
    sources: Object.fromEntries(parts.flatMap(s => Object.entries(s.sources).map(([k, v]) => [`${k}-${s.bagId}`, v]))),
    attributes: Object.fromEntries(parts.map(s => [s.bagId, s.attributes])),
    nativeRing: moved[0].nativeRing, nativeRings: moved.map(s => s.nativeRing),
    facadeRing: moved[0].facadeRing, facadeRings: moved.map(s => s.facadeRing),
    surfaces, surfacePand: pandOf,
  };
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
  console.log(OUT, 'panden', PANDS.length, 'surfaces', surfaces.length, 'party walls dropped', dropped, 'grounds', Math.min(...out.groundsNAP), '..', Math.max(...out.groundsNAP));
}
