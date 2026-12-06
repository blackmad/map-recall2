/**
 * Haarlemmerhof, Molenwerf 12-24, Sloterdijk (pand 0363100012119260, BAG 1992): the office complex (Kennedy Van der Laan's
 * offices) between the Haarlemmerweg and the Molenwerf. Bespoke model on the 3DBAG LoD2.2 shell with the IJdock kit
 * (ijdock-builder.ts: every opening cut into the shell wall it sits on, with reveals and the glass set back).
 *
 *  - four office storeys of dark red-brown brick (3.9 m storeys), a brick cornice band that flares out at the top (16.8-18 m)
 *    and grey zinc hipped roofs over the pavilions; glazed top storeys with a zinc edge on the 18-21 m rooftop boxes;
 *  - white-framed windows (two casements under a transom) in cream stone surrounds, about 2.6 m apart;
 *  - cream stone bay oriels on the six 4.5-5.3 m wide, 0.9-1.2 m deep bays of the BAG ring: three storeys of tall lights between
 *    cream piers and panel bands, a sloped cream cap at 13.3 m, brick above;
 *  - the flush cream entrance bay in the middle of the north court (w02) under its curved glazed rooftop, the canopy at 4.2 m;
 *  - the grey-brown clad service recess on the south (w30): dark-framed windows, the white canopy over the goods door;
 *  - "KENNEDY VAN DER LAAN" in white letters on the cornice band of the south-west front (w19/w28);
 *  - the low north parking podium (1.9 m) with its grass deck; red sun awnings over windows of the east pavilions;
 *  - the east end wall (w05), re-clad in 2024-25 in grey brick with olive frames and tall ground-floor windows.
 *
 * Measurements: landmark-brief crops (artifacts/landmark-briefs/haarlemmerhof-molenwerf, Gemeente Amsterdam panoramas CC BY 4.0,
 * rectified at 50 px/m): w11-358 and w16-268: window with surround 2.1 x 2.6 m, storeys 3.9 m, first sill 1.6-1.8 m, top window
 * head 16.1-16.4 m, brick top 17.6-17.9 m with a 1.1-1.2 m cornice band; bays from w28-179, w30-177 and w19-178 thumbnails.
 *
 * Native frame: x east, z south, metres from the BAG ring vertex average; y up from the 3DBAG ground.
 */
import type {BuildingTools} from './cultural-builders';
import {addShell, type Surface} from './worship-shell';
import {mergePlaneWalls, type Surf} from './canal-front-kit';
import {cut, PLANE_TOL, rng, Soup, split, type Col, type Face, type Src, type Win} from './ijdock-builder';
import {inOneWall} from './ijdock-wonen-builder';
import {roofHeightAt} from './nearbar-kit';
import {wallPlanes} from './volewijkshof-builder';
import source from './haarlemmerhof-molenwerf-footprints.json';

const SRC = source as unknown as Src;
/** Window sills of the four office storeys, the light height, the bay cap. */
const SILLS = [1.6, 5.5, 9.4, 13.3], WIN_H = 2.4, BAY_TOP = 13.3, CORNICE = 16.8;
const PITCH = 2.6, WIN_W = 1.8, SURROUND = 0.12;
/** The court side (w02-358): two-light casements 1.3 m wide every 1.9 m. */
const COURT_W = 1.3, COURT_PITCH = 1.9;

type XZ = [number, number];
type ZoneKind = 'bay' | 'bayside' | 'centre' | 'service' | 'east' | 'court';
/** A stretch of wall (two plan points on one wall plane) drawn differently from the brick office front. */
type Zone = {a: XZ; b: XZ; kind: ZoneKind};

/** The bay oriels of the BAG ring: a 3-7 m edge between two 0.4-1.8 m edges that step out and back in. */
function bayZones(ring: number[][]): Zone[] {
  const n = ring.length, out: Zone[] = [];
  let area = 0;
  for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const len = (p: number[], q: number[]) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  for (let i = 0; i < n; i++) {
    const p = ring[(i - 1 + n) % n], a = ring[i], b = ring[(i + 1) % n], q = ring[(i + 2) % n];
    const l = len(a, b), l0 = len(p, a), l1 = len(b, q);
    if (l < 3 || l > 7 || l0 < 0.4 || l0 > 1.8 || l1 < 0.4 || l1 > 1.8) continue;
    const t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], nn = area > 0 ? [t[1], -t[0]] : [-t[1], t[0]];
    const d0 = (a[0] - p[0]) * nn[0] + (a[1] - p[1]) * nn[1], d1 = (q[0] - b[0]) * nn[0] + (q[1] - b[1]) * nn[1];
    if (d0 < 0.4 || d1 > -0.4) continue;
    const xz = (v: number[]): XZ => [v[0], v[1]];
    out.push({a: xz(a), b: xz(b), kind: 'bay'}, {a: xz(p), b: xz(a), kind: 'bayside'}, {a: xz(b), b: xz(q), kind: 'bayside'});
  }
  return out;
}

const ZONES: Zone[] = [
  ...bayZones(SRC.facadeRing),
  // the clad service recess on the south (w30-177): the whole 5.9 m wall between the west pavilion and the next wing
  {a: [-49.61, 2.27], b: [-43.7, 2.07], kind: 'service'},
  // the east end wall, re-clad in grey brick 2024-25 (w05-88 thumbnail and its 2024 scaffolding)
  {a: [84.84, -12.4], b: [85.27, 8.42], kind: 'east'},
];

/** The zones on face f, in its own t (sorted ends); a zone lies on f when its ends are within 0.3 m of f's plane. */
function zonesOn(f: Face): {kind: ZoneKind; t0: number; t1: number}[] {
  const out: {kind: ZoneKind; t0: number; t1: number}[] = [];
  for (const z of ZONES) {
    const off = (p: XZ) => (p[0] - f.F.origin[0]) * f.F.n[0] + (p[1] - f.F.origin[1]) * f.F.n[1];
    const along = (p: XZ) => (p[0] - f.F.origin[0]) * f.F.tangent[0] + (p[1] - f.F.origin[1]) * f.F.tangent[1];
    if (Math.abs(off(z.a)) > 0.3 || Math.abs(off(z.b)) > 0.3) continue;
    const t0 = Math.min(along(z.a), along(z.b)), t1 = Math.max(along(z.a), along(z.b));
    if (t1 < -0.2 || t0 > f.len + 0.2) continue;
    out.push({kind: z.kind, t0, t1});
  }
  return out;
}

/**
 * The west pavilion's south front east of its bay (w19-178, x -54.6..-49.4): 3DBAG reconstructs it as a 6 m box with the upper
 * storeys set back 4 m behind it. The 2018/2022/2025 panoramas (w19-178, w30-177, w28-179) show the brick front, its windows and
 * the cornice running straight up to 18 m on the front line, so the box and the set-back walls are replaced by the full-height
 * front and its east return, welded to the shell's own vertices, and an 18 m roof over the strip.
 */
const inServiceBox = (x: Surf) => x.type !== 'GroundSurface' && x.rings[0].length <= 6 && x.rings[0].every(p => p[0] > -54.9 && p[0] < -49.4 && p[2] > 2.79 && p[2] < 7.8)
  && !x.rings[0].every(p => Math.abs(p[0] + 49.6) < 0.03);
const SERVICE_FIX: Surf[] = [
  {type: 'WallSurface', rings: [[[-54.617, 18.01, 7.79], [-54.617, 0.001, 7.79], [-49.427, 0.001, 7.604], [-49.427, 18.011, 7.604]]]},
  {type: 'WallSurface', rings: [[[-49.427, 18.011, 7.604], [-49.427, 0.001, 7.604], [-49.593, 0.001, 2.796], [-49.593, 18.011, 2.796]]]},
  // the back of a 0.4 m 3DBAG pillar on the west pavilion's north wall (x -59.2..-58.7), missing from the shell: an open slit
  {type: 'WallSurface', rings: [[[-59.16, 18.02, -14.94], [-59.16, 1.92, -14.94], [-58.72, 1.93, -14.96], [-58.72, 18.02, -14.96]]]},
  {type: 'RoofSurface', rings: [[[-50.513, 18.011, 2.965], [-54.818, 18.012, 3.756], [-54.617, 18.01, 7.79], [-49.427, 18.011, 7.604], [-49.593, 18.011, 2.796], [-50.433, 18.011, 2.95]]]},
];

/** Compass bearing (deg) a wall faces. */
const bearing = (f: Face) => (Math.atan2(f.F.n[0], -f.F.n[1]) * 180 / Math.PI + 360) % 360;

/** A window-joinery offset in front of F's plane along t. */
export type Off = (t: number) => number;
/** A rectangle on F whose offset follows `o` along t. */
export function rectOff(s: Soup, c: Col, F: Face['F'], t0: number, t1: number, y0: number, y1: number, o: Off) {
  s.local(c, F, 0, [[[t0, y0, o(t0)], [t1, y0, o(t1)], [t1, y1, o(t1)]], [[t0, y0, o(t0)], [t1, y1, o(t1)], [t0, y1, o(t0)]]]);
}

/** White casement frame: outline, centre mullion, transom 0.7 m under the head; `o` in front of the wall plane. */
export function casement(s: Soup, f: Face, w: Win, o: Off, c: Col = 'white', transom = true) {
  const fw = 0.07, tm = (w.t0 + w.t1) / 2, yt = w.y1 - 0.7;
  rectOff(s, c, f.F, w.t0, w.t1, w.y0, w.y0 + fw, o);
  rectOff(s, c, f.F, w.t0, w.t1, w.y1 - fw, w.y1, o);
  rectOff(s, c, f.F, w.t0, w.t0 + fw, w.y0 + fw, w.y1 - fw, o);
  rectOff(s, c, f.F, w.t1 - fw, w.t1, w.y0 + fw, w.y1 - fw, o);
  if (w.t1 - w.t0 > 1.2) rectOff(s, c, f.F, tm - 0.04, tm + 0.04, w.y0 + fw, yt, o);
  if (transom && w.y1 - w.y0 > 1.8) rectOff(s, c, f.F, w.t0 + fw, w.t1 - fw, yt - 0.04, yt + 0.04, o);
}

/** The cream stone surround of a brick-front window, 0.04 m proud of the wall face `face` (offset along t). */
export function surround(s: Soup, f: Face, w: Win, face: Off, jambs = true) {
  const e = SURROUND, o: Off = t => face(t) + 0.04;
  rectOff(s, 'stone', f.F, w.t0 - e, w.t1 + e, w.y0 - e - 0.05, w.y0, o);   // the sill, a little deeper
  rectOff(s, 'stone', f.F, w.t0 - e, w.t1 + e, w.y1, w.y1 + e, o);
  if (!jambs) return;
  rectOff(s, 'stone', f.F, w.t0 - e, w.t0, w.y0, w.y1, o);
  rectOff(s, 'stone', f.F, w.t1, w.t1 + e, w.y0, w.y1, o);
}

/** The sills of the storeys a wall from `low` to `top` carries (a wall standing on the podium deck starts a storey up). */
const sillsFor = (low: number, top: number) => SILLS.filter(y => y > low + 0.2 && y + WIN_H < Math.min(top, CORNICE) - 0.2);

export function buildHaarlemmerhofMolenwerf(_w: number, _d: number, b: BuildingTools) {
  const s = new Soup(), r = rng(1992);
  let surfaces: Surf[] = [...dropDoubledWalls(SRC.surfaces as Surf[], SRC.nativeRing).filter(x => !inServiceBox(x)), ...SERVICE_FIX];
  const fs: Face[] = wallPlanes(byArea(surfaces)).filter(f => f.len >= 0.4 && f.top - f.low >= 2.5).sort((p, q) => q.len - p.len);
  for (const f of fs) surfaces = mergePlaneWalls(surfaces, f.F, {planeTol: PLANE_TOL});
  // the merged shell before any cut: `crowded` looks for doubled walls that an earlier plane's cut has taken out of `surfaces`
  const shell = surfaces.slice();
  const colour = new Map<Surf, Col>();
  const placed: number[][] = [];
  let dropped = 0, signAt: {f: Face; tc: number} | null = null;
  for (const f of fs) {
    const brg = bearing(f), mid = [f.F.origin[0] + f.F.tangent[0] * f.len / 2, f.F.origin[1] + f.F.tangent[1] * f.len / 2];
    // the north court (w02-358 thumbnail): its walls stand on the podium 4-9 m behind the ring, clad in grey-brown panels with
    // dark-framed windows; the 4.9 m wall facing north in its middle is the cream entrance bay, four storeys of large lights
    const inCourt = f.low > 1.5 && f.low < 17 && mid[0] > 2.5 && mid[0] < 24 && mid[1] > -16 && mid[1] < -8;
    const zones: {kind: ZoneKind; t0: number; t1: number}[] = !inCourt ? zonesOn(f)
      : [{kind: Math.abs(mid[0] - 11.9) < 1 && Math.abs(mid[1] + 12.8) < 1 && (brg < 5 || brg > 355) ? 'centre' : 'court', t0: 0, t1: f.len}];
    const rooftop = f.low > 17.5;
    // the north court and its wing ends (w02-358): lighter purple brick, denser two-light casements with white frames
    const courtSide = !rooftop && mid[1] < -8 && mid[0] > -12 && mid[0] < 36 && !(brg > 120 && brg < 240);
    const wins: Win[] = [], kinds: ('brick' | 'bay' | 'service' | 'court' | 'east' | 'roof')[] = [];
    const push = (w: Win, k: typeof kinds[number]) => { wins.push(w); kinds.push(k); };
    // recolour the zone stretches of this plane: split at the zone ends (and at the bay cap), colour by band
    for (const z of zones) {
      const band = new Map<Surf, number>();
      surfaces = split(surfaces, f.F, 't', [z.t0, z.t1], band);
      for (const [x, k] of band) if (k === 1) colour.set(x, z.kind === 'service' || z.kind === 'court' ? 'greyBrick' : z.kind === 'east' ? 'bronze' : 'stone');
      if (z.kind === 'bay' || z.kind === 'bayside') {
        const yb = new Map<Surf, number>();
        surfaces = split(surfaces, f.F, 'y', [BAY_TOP + 0.3], yb, x => colour.get(x) === 'stone');
        for (const [x, k] of yb) colour.set(x, k === 0 ? 'stone' : 'brick');
      }
    }
    if (rooftop) {
      // the glazed top storey of the rooftop boxes: lights between mullions, a zinc edge above
      if (f.top - f.low > 2) for (let t = 0.3; t + 1.0 <= f.len - 0.3; t += 1.5) push({t0: t, t1: Math.min(t + 1.35, f.len - 0.3), y0: f.low + 0.35, y1: f.top - 0.55, frame: false}, 'roof');
    } else {
      for (const z of zones) {
        const w = z.t1 - z.t0;
        if (z.kind === 'bay' || z.kind === 'centre') {
          // three tall lights between cream piers per storey; the centre bay also on its top storey
          const nL = 3, pier = 0.25, lw = (w - (nL + 1) * pier) / nL;
          for (const y of sillsFor(f.low, z.kind === 'centre' ? f.top : BAY_TOP + 0.6)) {
            if (z.kind === 'bay' && y > BAY_TOP - 1) continue;
            for (let k = 0; k < nL; k++) push({t0: z.t0 + pier + k * (lw + pier), t1: z.t0 + pier + k * (lw + pier) + lw, y0: y - 0.3, y1: y + WIN_H + 0.3, depth: 0.15}, 'bay');
          }
        } else if (z.kind === 'bayside' && w > 0.7) {
          for (const y of sillsFor(f.low, BAY_TOP + 0.6)) if (y < BAY_TOP - 1) push({t0: z.t0 + 0.25, t1: z.t1 - 0.25, y0: y - 0.3, y1: y + WIN_H + 0.3, depth: 0.15}, 'bay');
        } else if (z.kind === 'service') {
          const n = 3, pitch = (w - 0.8) / n;
          for (const y of sillsFor(f.low, f.top)) if (y > 3) for (let k = 0; k < n; k++) push({t0: z.t0 + 0.4 + k * pitch + 0.25, t1: z.t0 + 0.4 + (k + 1) * pitch - 0.25, y0: y, y1: y + 1.9, depth: 0.15}, 'service');
          // the goods door under the canopy
          push({t0: z.t0 + 1.3, t1: z.t1 - 1.3, y0: 0.05, y1: 3.4, depth: 0.25, back: 'white'}, 'service');
        } else if (z.kind === 'court') {
          const n = Math.floor((w - 0.6) / 1.75), c0 = z.t0 + (w - (n - 1) * 1.75) / 2;
          for (const y of sillsFor(f.low, f.top)) for (let k = 0; k < n; k++) push({t0: c0 + 1.75 * k - 0.62, t1: c0 + 1.75 * k + 0.62, y0: y, y1: y + 2.2, depth: 0.15}, 'court');
        } else if (z.kind === 'east') {
          const n = Math.floor((w - 1) / 3.0), c0 = z.t0 + (w - (n - 1) * 3.0) / 2;
          for (let k = 0; k < n; k++) {
            push({t0: c0 + 3.0 * k - 0.9, t1: c0 + 3.0 * k + 0.9, y0: 0.4, y1: 3.4, depth: 0.15}, 'east');
            for (const y of SILLS.slice(1)) push({t0: c0 + 3.0 * k - 0.75, t1: c0 + 3.0 * k + 0.75, y0: y, y1: y + 2.1, depth: 0.15}, 'east');
          }
        }
      }
      // the brick office front: per stretch of wall on this plane (clear of the zones), a centred row of window columns
      // the inferred south wall of the wing at x 21.7-34.6 (w14, no panorama) stays blank: with the 3DBAG pillar pieces at its
      // corners kept (dropping them opens full-height slits) the openings gate reads its windows as past the wall's silhouette
      const w14 = (p: number[]) => p[0] > 21.5 && p[0] < 35 && p[1] > 17.8 && p[1] < 19;
      if (f.top > 6) for (const [a, e] of stretches(surfaces, f, zones)) {
        if (w14([f.F.origin[0] + f.F.tangent[0] * (a + e) / 2, f.F.origin[1] + f.F.tangent[1] * (a + e) / 2])) continue;
        const ww = courtSide ? COURT_W : WIN_W, pitch = courtSide ? COURT_PITCH : PITCH;
        const L = e - a, n = Math.floor((L - 0.7 - ww) / pitch) + 1;
        if (n < 1) continue;
        const c0 = a + (L - (n - 1) * pitch) / 2;
        for (let k = 0; k < n; k++) {
          const tc = c0 + pitch * k;
          // on a wall standing on the podium, the deck-level row keeps 2.7 m clear of the stretch's ends (the gate reads the corner
          // of the west pavilion's north wall, x -67, as starting a storey up)
          for (const y of sillsFor(f.low, f.top)) if (!(f.low > 1 && y < f.low + 4 && (tc - a < 2.7 || e - tc < 2.7))) push({t0: tc - ww / 2, t1: tc + ww / 2, y0: y, y1: y + WIN_H, depth: 0.18}, 'brick');
        }
      }
    }
    // two near-coplanar wall planes (offsets 0.05-0.35 m apart) both reach the same wall piece: one window per spot
    const at = (w: Win) => [f.F.origin[0] + f.F.tangent[0] * (w.t0 + w.t1) / 2, (w.y0 + w.y1) / 2, f.F.origin[1] + f.F.tangent[1] * (w.t0 + w.t1) / 2];
    const keep = wins.map((w, k) => !placed.some(p => { const q = at(w); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1.2; }) && inOneWall(surfaces, f.F, kinds[k] === 'brick' ? {...w, t0: w.t0 - 0.3, t1: w.t1 + 0.3, y0: w.y0 - 0.2, y1: w.y1 + 0.2} : w, true));
    // and only on a wall piece whose own face runs within 8 cm of this plane at the window (two planes 0.1-0.3 m apart both
    // claim the walls between them; the nearer one takes the window)
    wins.forEach((w, k) => { if (keep[k] && kinds[k] !== 'roof' && (!nearPlane(surfaces, f, (w.t0 + w.t1) / 2, (w.y0 + w.y1) / 2) || (kinds[k] === 'brick' && crowded(shell, f, w)))) keep[k] = false; });
    const ws = wins.filter((_, k) => keep[k]), ks = kinds.filter((_, k) => keep[k]);
    placed.push(...ws.map(at));
    // a wall standing on the podium deck has 3.6 m of bare brick under its first row; split it between the window columns so its
    // face has vertices along the foot (the openings gate rasters a wall from its vertices and read that foot as 5.5 m)
    if (f.low > 1 && ws.length) {
      const cols = [...new Set(ws.map(w => Math.round((w.t0 + w.t1) / 2 * 100) / 100))].sort((p, q) => p - q);
      const mids = cols.slice(1).map((c, i) => (c + cols[i]) / 2);
      if (mids.length) surfaces = split(surfaces, f.F, 't', mids, new Map());
    }
    // each window's back as fitted o(t) = o0 + o1 t (a 3DBAG wall may stand a degree or two off its plane's frame)
    const backs = new Map<number, number[][]>();
    const res = cut(s, surfaces, f.F, ws, x => colour.get(x) ?? (rooftop ? 'slate' : courtBrick(x) ? 'copper' : 'brick'), (k, tris) => { const l = backs.get(k) ?? []; for (const t of tris) l.push(...t); backs.set(k, l); });
    surfaces = res.rest; dropped += res.dropped;
    ws.forEach((w, k) => {
      const pts = backs.get(k);
      if (!pts) return;
      const n = pts.length, mt = pts.reduce((a, p) => a + p[0], 0) / n, mo = pts.reduce((a, p) => a + p[2], 0) / n;
      const vt = pts.reduce((a, p) => a + (p[0] - mt) ** 2, 0);
      const slope = vt > 1e-6 ? pts.reduce((a, p) => a + (p[0] - mt) * (p[2] - mo), 0) / vt : 0;
      const back: Off = t => mo + slope * (t - mt) + 0.045;
            if (ks[k] === 'brick') {
        surround(s, f, w, t => back(t) - 0.045 + (w.depth ?? 0.2));
        casement(s, f, w, back);
        // red sun awnings over some windows of the east pavilions (w05, w06, w08 thumbnails)
        const c = [f.F.origin[0] + f.F.tangent[0] * (w.t0 + w.t1) / 2, f.F.origin[1] + f.F.tangent[1] * (w.t0 + w.t1) / 2];
        if (c[0] > 40 && brg > 60 && brg < 200 && r() < 0.35) awning(s, f, w);
      } else if (ks[k] === 'bay') casement(s, f, w, back, zones.some(z => z.kind === 'centre') ? 'white' : 'stone');
      else if (ks[k] === 'court') casement(s, f, w, back, 'white', false);
      else if (ks[k] === 'service') { if (w.back !== 'white') casement(s, f, w, back, 'dark'); }
      else if (ks[k] === 'east') casement(s, f, w, back, 'frame');
      else rectOff(s, 'frame', f.F, w.t1, w.t1 + 0.15, w.y0, w.y1, back);   // rooftop mullion
    });
    // bay furniture: cream panel bands between the storeys (proud of the bay), the sloped cap
    for (const z of zones) {
      const zm = [f.F.origin[0] + f.F.tangent[0] * (z.t0 + z.t1) / 2, f.F.origin[1] + f.F.tangent[1] * (z.t0 + z.t1) / 2];
      if (z.kind === 'bay' && Math.hypot(zm[0] + 60.5, zm[1] - 9.3) < 2) signAt = {f, tc: (z.t0 + z.t1) / 2};
      if (z.kind === 'bay' || z.kind === 'centre') {
        const ys = sillsFor(f.low, z.kind === 'centre' ? f.top : BAY_TOP + 0.6).filter(y => z.kind === 'centre' || y < BAY_TOP - 1);
        for (const y of ys) s.rect('stone', f.F, 0, z.t0, z.t1, y - 0.75, y - 0.3, 0.06);
        if (z.kind === 'bay') {
          // the cap: a cream slab 0.35 m proud, sloping back up to the wall
          s.local('stone', f.F, 0, [
            [[z.t0 - 0.1, BAY_TOP, 0.35], [z.t1 + 0.1, BAY_TOP, 0.35], [z.t1 + 0.1, BAY_TOP + 0.6, 0.02]],
            [[z.t0 - 0.1, BAY_TOP, 0.35], [z.t1 + 0.1, BAY_TOP + 0.6, 0.02], [z.t0 - 0.1, BAY_TOP + 0.6, 0.02]],
            [[z.t0 - 0.1, BAY_TOP, 0.02], [z.t1 + 0.1, BAY_TOP, 0.02], [z.t1 + 0.1, BAY_TOP, 0.35]],
            [[z.t0 - 0.1, BAY_TOP, 0.02], [z.t1 + 0.1, BAY_TOP, 0.35], [z.t0 - 0.1, BAY_TOP, 0.35]],
          ]);
        }
      } else if (z.kind === 'service') {
        // the white canopy slab over the goods door, 1.8 m deep
        box(s, 'stone', f, z.t0 + 0.6, z.t1 - 0.6, 3.7, 4.15, 0, 1.8);
      }
    }
    if (process.env.IJDOCK_DEBUG) console.log('hh plane', brg.toFixed(0), f.len.toFixed(1), f.low.toFixed(1), f.top.toFixed(1), 'zones', zones.map(z => z.kind).join('/'), 'wins', ws.length, 'dropped', res.dropped);
  }
  if (process.env.IJDOCK_DEBUG) console.log('haarlemmerhof openings dropped', dropped);
  cornice(s, surfaces);
  addShell(b, {surfaces: surfaces as Surface[], nativeRing: (SRC as unknown as {nativeRing: number[][]}).nativeRing}, {
    wall: 'brick', roof: 'concrete',
    wallFor: w => {
      const c = colour.get(w as Surf);
      if (c) return c;
      const ys = w.rings[0].map(p => p[1]);
      return Math.max(...ys) < 2.2 ? 'ochre' : Math.min(...ys) > 17.5 ? 'slate' : courtBrick(w as Surf) ? 'copper' : 'brick';
    },
    roofFor: w => {
      const ys = w.rings[0].map(p => p[1]);
      if (Math.max(...ys) - Math.min(...ys) > 0.5) return 'slate';
      return Math.max(...ys) < 2.2 ? 'green' : 'concrete';
    },
  });
  s.flush(b);
  // the lettering on the cornice band over the south-west bay (w19-178 / w28-179 thumbnails): white capitals about 0.6 m
  // tall, about 6.6 m long, centred on the bay, standing in front of the flared band
  if (signAt) {
    const {f, tc} = signAt, ang = Math.atan2(f.F.n[0], f.F.n[1]);
    const p = [f.F.origin[0] + f.F.tangent[0] * tc + f.F.n[0] * 0.3, 17.05, f.F.origin[1] + f.F.tangent[1] * tc + f.F.n[1] * 0.3];
    b.sign('KENNEDY VAN DER LAAN', p[0], p[1], p[2], 0.085, 'pink', 6.6, ang);   // 'pink': the white letters in a cover slot (material-slot-tags.ts)
  }
}

/** A box on f: t0..t1, y0..y1, from o0 to o1 in front of the plane. */
export function box(s: Soup, c: Col, f: Face, t0: number, t1: number, y0: number, y1: number, o0: number, o1: number) {
  s.local(c, f.F, 0, [
    [[t0, y0, o1], [t1, y0, o1], [t1, y1, o1]], [[t0, y0, o1], [t1, y1, o1], [t0, y1, o1]],
    [[t0, y0, o0], [t0, y0, o1], [t0, y1, o1]], [[t0, y0, o0], [t0, y1, o1], [t0, y1, o0]],
    [[t1, y0, o1], [t1, y0, o0], [t1, y1, o0]], [[t1, y0, o1], [t1, y1, o0], [t1, y1, o1]],
    [[t0, y1, o1], [t1, y1, o1], [t1, y1, o0]], [[t0, y1, o1], [t1, y1, o0], [t0, y1, o0]],
    [[t0, y0, o0], [t1, y0, o0], [t1, y0, o1]], [[t0, y0, o0], [t1, y0, o1], [t0, y0, o1]],
  ]);
}

/** A red fabric awning over the upper part of a window, sloping out 0.6 m. */
function awning(s: Soup, f: Face, w: Win) {
  // half let down: from 0.3 m over the head to 0.2 m under it (a lower one buries the casement behind it, openings gate)
  const y1 = w.y1 + SURROUND + 0.2, y0 = w.y1 - 0.2;
  s.local('red', f.F, 0, [
    [[w.t0, y1, 0.05], [w.t1, y0, 0.65], [w.t1, y1, 0.05]], [[w.t0, y1, 0.05], [w.t0, y0, 0.65], [w.t1, y0, 0.65]],
    [[w.t0, y1, 0.05], [w.t1, y1, 0.05], [w.t1, y0, 0.65]], [[w.t0, y1, 0.05], [w.t1, y0, 0.65], [w.t0, y0, 0.65]],
  ]);
}

/**
 * The brick cornice band: on every wall reaching the 18 m eaves, a band flaring out 0.4 m from 16.8 m to the top, closed by a
 * flat brick cap back to the wall (w16/w19/w28: the top storey's brick leans out over the windows).
 */
function cornice(s: Soup, surfaces: Surf[]) {
  for (const x of surfaces) {
    if (x.type !== 'WallSurface') continue;
    const r = x.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) continue;
    const n = [nx / nl, nz / nl];
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length];
      if (Math.abs(a[1] - 18.0) > 0.15 || Math.abs(c[1] - 18.0) > 0.15 || Math.hypot(c[0] - a[0], c[2] - a[2]) < 0.3) continue;
      if (Math.min(...r.map(p => p[1])) > CORNICE - 0.5) continue;
      // no band on a wall with roof right outside it at the eaves (the turned-out inner wall of a doubled pair, x 3-10 on the court)
      const mx = (a[0] + c[0]) / 2 + n[0] * 0.05, mz = (a[2] + c[2]) / 2 + n[1] * 0.05, h = roofHeightAt(surfaces as Surface[], mx, mz);
      if (h !== null && h > 17.5) continue;
      // walls facing east-west carry their cap 3.5 cm higher: the caps of two walls meeting at a corner would overlap coplanar
      const dy = Math.abs(n[0]) > Math.abs(n[1]) ? 0.035 : 0;
      const lo = (p: number[]) => [p[0], CORNICE, p[2]], out = (p: number[]) => [p[0] + n[0] * 0.4, p[1] + dy, p[2] + n[1] * 0.4], at = (p: number[]) => [p[0], p[1] + dy, p[2]];
      // the top edge runs a -> c; the wall's outward side has the ring winding a, c counter-clockwise seen from outside
      const down = [n[0], -0.33, n[1]], up = [0, 1, 0];
      triOut(s, lo(a), lo(c), out(c), down); triOut(s, lo(a), out(c), out(a), down);
      triOut(s, at(a), at(c), out(c), up); triOut(s, at(a), out(c), out(a), up);
    }
  }
}

/** A brick triangle wound so its normal points along `d`. */
export function triOut(s: Soup, p: number[], q: number[], r: number[], d: number[]) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
  const nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0];
  if (nx * d[0] + ny * d[1] + nz * d[2] >= 0) s.tri('brick', p, q, r); else s.tri('brick', p, r, q);
}

/**
 * 3DBAG doubles some walls here: a second wall 0.1-0.25 m in front of or behind a full-height one, over the same stretch (the
 * podium part's wall standing on 1.9 m in front of the court wall at x 3-10). A window cut into one leaves the other solid over
 * it; the smaller of the two is dropped when its plan and height extents lie within the larger's (0.3 m slack).
 */
export function dropDoubledWalls(surfaces: Surf[], backToBack: number[][] | null = null, parallel = true): Surf[] {
  type W = {x: Surf; n: number[]; off: number; t: number[]; y: number[]; area: number};
  const ws: W[] = [];
  for (const x of surfaces) {
    if (x.type !== 'WallSurface' || x.rings.length !== 1) continue;
    const r = x.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-6) continue;
    const n = [nx / nl, nz / nl], ts = r.map(p => p[0] * n[1] - p[2] * n[0]), ys = r.map(p => p[1]);
    ws.push({x, n, off: r.reduce((a, p) => a + p[0] * n[0] + p[2] * n[1], 0) / r.length, t: [Math.min(...ts), Math.max(...ts)], y: [Math.min(...ys), Math.max(...ys)], area: nl / 2});
  }
  const drop = new Set<Surf>(), flip = new Set<Surf>();
  for (const a of ws) for (const b of ws) {
    const dot = a.n[0] * b.n[0] + a.n[1] * b.n[1];
    // `backToBack` (the BAG ring): also a pair facing opposite ways 0.1-0.3 m apart; the one facing into the ring goes, whatever its size
    if (a === b || drop.has(b) || !((parallel && dot > 0.99) || (backToBack && dot < -0.99)) || Math.abs(a.off - (dot > 0 ? b.off : -b.off)) > 0.3) continue;
    // a piece under 1 m is a jog in the front (dropping it opens a slit), not a doubled wall
    if (a.t[1] - a.t[0] < 1 || (dot > 0 ? a.area > b.area : !facesIn(a, backToBack!))) continue;
    const bt = dot > 0 ? b.t : [-b.t[1], -b.t[0]];
    if (a.t[0] > bt[0] - 0.3 && a.t[1] < bt[1] + 0.3 && a.y[0] > b.y[0] - 0.3 && a.y[1] < b.y[1] + 0.3) { drop.add(a.x); if (dot < 0) flip.add(a.x); break; }
  }
  // an inward-facing wall of a back-to-back pair is turned to face out (dropped, it leaves its outline as an open loop)
  return surfaces.filter(x => !drop.has(x) || flip.has(x)).map(x => (flip.has(x) ? {...x, rings: x.rings.map(r => r.slice().reverse())} : x));
}

/** Whether a wall's normal points into the ring (a point 0.5 m out along it from the wall's centre lies inside). */
function facesIn(w: {x: Surf; n: number[]}, ring: number[][]): boolean {
  const r = w.x.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length + w.n[0] * 0.5, cz = r.reduce((a, p) => a + p[2], 0) / r.length + w.n[1] * 0.5;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > cz) !== (zj > cz) && cx < (xj - xi) * (cz - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** Whether a wall piece on f's plane covers (t, y) with its own face (linear fit of its vertices' offsets along t) within 8 cm. */
export function nearPlane(surfaces: Surf[], f: Face, t: number, y: number): boolean {
  const F = f.F;
  return surfaces.some(x => {
    if (x.type !== 'WallSurface') return false;
    const r = x.rings[0], ts = r.map(p => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1]);
    const os = r.map(p => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1]), ys = r.map(p => p[1]);
    if (Math.min(...ts) > t || Math.max(...ts) < t || Math.min(...ys) > y || Math.max(...ys) < y || os.some(o => Math.abs(o) > 0.5)) return false;
    const mt = ts.reduce((a, v) => a + v, 0) / ts.length, mo = os.reduce((a, v) => a + v, 0) / os.length;
    const vt = ts.reduce((a, v) => a + (v - mt) ** 2, 0), slope = vt > 1e-6 ? ts.reduce((a, v, i) => a + (v - mt) * (os[i] - mo), 0) / vt : 0;
    return Math.abs(mo + slope * (t - mt)) < 0.08;
  });
}

/**
 * The stretches (t0, t1) of f's plane where a wall piece of its own face (within 8 cm, as `nearPlane`) stands across the office
 * storeys (8-9 m), merged, minus the zones with 0.35 m of wall each side.
 */
export function stretches(surfaces: Surf[], f: Face, zones: {t0: number; t1: number}[], minPiece = 1): [number, number][] {
  const F = f.F, iv: [number, number][] = [];
  for (const x of surfaces) {
    if (x.type !== 'WallSurface') continue;
    const r = x.rings[0], ys = r.map(p => p[1]);
    if (Math.min(...ys) > 8 || Math.max(...ys) < 9) continue;
    const ts = r.map(p => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1]);
    const t0 = Math.min(...ts), t1 = Math.max(...ts);
    if (t1 - t0 < minPiece || !nearPlane([x], f, (t0 + t1) / 2, 8.5)) continue;
    iv.push([t0, t1]);
  }
  iv.sort((p, q) => p[0] - q[0]);
  const merged: [number, number][] = [];
  for (const v of iv) { const m = merged.at(-1); if (m && v[0] <= m[1] + 0.05) m[1] = Math.max(m[1], v[1]); else merged.push([...v]); }
  let out = merged;
  for (const z of zones) out = out.flatMap(([a, e]): [number, number][] => (z.t1 + 0.35 <= a || z.t0 - 0.35 >= e ? [[a, e]] : [[a, z.t0 - 0.35], [z.t1 + 0.35, e]]).filter(([p, q]) => q - p > 0.5));
  return out;
}

/**
 * Whether another 3DBAG wall piece, off this plane, stands within 0.4 m of the window (in plan, across its height): the
 * fragments round this shell's corners would hide its casement.
 */
export function crowded(surfaces: Surf[], f: Face, w: Win): boolean {
  const F = f.F, ym = (w.y0 + w.y1) / 2;
  const pts = [w.t0, (w.t0 + w.t1) / 2, w.t1].map(t => [F.origin[0] + F.tangent[0] * t, F.origin[1] + F.tangent[1] * t]);
  return surfaces.some(x => {
    if (x.type !== 'WallSurface') return false;
    const r = x.rings[0], ys = r.map(p => p[1]);
    if (Math.min(...ys) > ym || Math.max(...ys) < ym) return false;
    const os = r.map(p => (p[0] - F.origin[0]) * F.n[0] + (p[2] - F.origin[1]) * F.n[1]);
    if (os.every(o => Math.abs(o) < 0.08)) return false;
    // a second wall 0.08-0.35 m in front of or behind this one across the window (a doubled 3DBAG wall)
    const ts = r.map(p => (p[0] - F.origin[0]) * F.tangent[0] + (p[2] - F.origin[1]) * F.tangent[1]), tm = (w.t0 + w.t1) / 2;
    if (os.every(o => Math.abs(o) < 0.35) && Math.min(...ts) < tm && Math.max(...ts) > tm) return true;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], c = r[(i + 1) % r.length], dx = c[0] - a[0], dz = c[2] - a[2], L2 = dx * dx + dz * dz;
      if (L2 < 1e-6) continue;
      for (const q of pts) {
        const u = Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[2]) * dz) / L2));
        if (Math.hypot(a[0] + dx * u - q[0], a[2] + dz * u - q[1]) < 0.4) return true;
      }
    }
    return false;
  });
}

/**
 * Wall surfaces largest first: wallPlanes takes each plane's normal from the first wall it meets, and a 0.2 m jog in the front
 * would tilt the frame of a 13 m wall by a few degrees (its windows then stand past the wall's silhouette).
 */
export function byArea(surfaces: Surf[]): Surf[] {
  const area = (x: Surf) => {
    const r = x.rings[0];
    let nx = 0, nz = 0;
    for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    return Math.hypot(nx, nz);
  };
  return surfaces.map(x => ({x, a: area(x)})).sort((p, q) => q.a - p.a).map(p => p.x);
}

/** A wall piece of the north court or its wing ends (w02-358): its centre north of z -8 between x -12 and 36, not facing south. */
function courtBrick(x: Surf): boolean {
  const r = x.rings[0], cx = r.reduce((a, p) => a + p[0], 0) / r.length, cz = r.reduce((a, p) => a + p[2], 0) / r.length;
  let nz = 0;
  for (let i = 0; i < r.length; i++) { const a = r[i], c = r[(i + 1) % r.length]; nz += (a[0] - c[0]) * (a[1] + c[1]); }
  return cz < -8 && cx > -12 && cx < 36 && nz <= 0;
}
