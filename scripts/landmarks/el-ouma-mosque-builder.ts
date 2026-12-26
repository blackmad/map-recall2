import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {opening, outline, rect, round, solidBox, type Col, type Front, type Hole, type P2} from './masonry-front-kit';
import {hallKit} from './plain-hall-kit';
import source from './el-ouma-mosque-footprints.json';

/**
 * El Ouma mosque in Slotervaart: the pale brick mosque of 1992 with its minaret, and the red brick wing added to it on the south and east, with a
 * second tower, tall splayed windows and two portals. North, east and south sides are measured on panoramas of 2019 to 2022 laid flat, roofs, domes
 * and towers on the national height scan. The garden side shows only between trees, so its window places are approximate; the Arabic texts are left out.
 *
 * Axes: `v` runs north, `u` east; y = 0 is the pavement, 0.85 m below Amsterdam level.
 */
const C = {pale: 'greyBrick', red: 'brick', cream: 'stone', band: 'concrete', dark: 'dark', glass: 'glass', lead: 'slate', roof: 'pink', door: 'bronze'} as const;
const RED = 10.65, LOW = 5.9, MID = 7.25;

export function buildElOumaMosque(_w: number, _d: number, tools: BuildingTools) {
  const {b, at, wall, cut, pane, flat, plain} = hallKit(tools, source.anchorRD, [117676.643, 486334.981], -0.6, C.pale);
  const sq = (t: number, y0: number, w: number, h: number) => opening(t - w / 2, t + w / 2, y0, y0 + h);
  const window = (f: Front, h: Hole, lights = 1, transoms: number[] = []) => { pane(f, h, {frame: C.dark, glass: C.glass, lights, transoms, bar: 0.06, depth: 0.16}); f.box(h.t - h.w / 2 - 0.12, h.t + h.w / 2 + 0.12, h.y0 - 0.12, h.y0 + 0.04, 0, 0.09, C.band); };
  const lintel = (f: Front, h: Hole) => f.box(h.t - h.w / 2 - 0.15, h.t + h.w / 2 + 0.15, h.y1 + 0.02, h.y1 + 0.14, 0, 0.05, C.band);
  const dome = (u: number, v: number, y: number, r: number, h: number, lift = 0) => {
    const p = at(u, v), pts = [[r * 0.9, 0], [r, 0], [r * 1.02, h * 0.18], [r * 0.93, h * 0.45], [r * 0.74, h * 0.7], [r * 0.45, h * 0.89], [r * 0.12, h]].map(q => new T.Vector2(q[0], q[1]));
    if (lift) b.add(new T.CylinderGeometry(r * 0.94, r * 0.94, lift, 16, 1, true), C.lead, p[0], y + lift / 2, p[1]); b.add(new T.LatheGeometry(pts, 16), C.lead, p[0], y + lift, p[1]);
    for (let k = 0; k < 16; k += 2) { const a = k * Math.PI / 8, line = pts.slice(1).map(q => new T.Vector3(q.x * 1.012 * Math.sin(a), q.y + 0.02, q.x * 1.012 * Math.cos(a))); b.add(new T.TubeGeometry(new T.CatmullRomCurve3(line), 6, 0.05, 3), C.lead, p[0], y + lift, p[1]); }
    return p;
  };

  // ==== Pale mosque: long north side in two parts with a dark joint, and the wing behind it
  {
    const a = wall([7.6, 18.1], [0.2, 18.1]), wa = [2.75, 5.8].map(t => sq(t, 1.05, 1.05, 1.9)); cut(a, rect(0, a.len, 0, LOW), wa); wa.forEach(h => { window(a, h); lintel(a, h); });
    const g = wall([0.2, 17.8], [-0.5, 17.8]); g.wall(rect(0, g.len, 0, LOW - 0.25), [], C.band); plain([0.2, 18.1], [0.2, 17.8], 0, LOW); plain([-0.5, 17.8], [-0.5, 18.1], 0, LOW);
    const c = wall([-0.5, 18.1], [-17.4, 18.1]), big = [2.0, 5.05, 8.2, 11.3, 14.4].map(t => sq(t, 1.1, 1.15, 1.2)), small = Array.from({length: 13}, (_, k) => sq(0.95 + k * 1.23, 4.14, 0.46, 0.5));
    cut(c, rect(0, c.len, 0, LOW), [...big, ...small]); big.forEach(h => { window(c, h); lintel(c, h); }); small.forEach(h => window(c, h)); c.box(0.02, c.len - 0.02, 4.76, 4.88, 0, 0.05, C.band);
    for (let k = 0; k <= 13; k++) { const p = k ? 0.95 + (k - 1) * 1.23 + 0.37 : 0.02, q = k < 13 ? 0.95 + k * 1.23 - 0.37 : c.len - 0.02; c.box(p, q, 4.02, 4.14, 0, 0.05, C.band); }
    const j = wall([-17.4, 17.7], [-18.1, 17.7]); j.wall(rect(0, j.len, 0, LOW - 0.25), [], C.band); plain([-17.4, 18.1], [-17.4, 17.7], 0, LOW);
    const w = wall([-17.4, 15.4], [-17.4, -6.6]), up = [1.6, 3.9, 6.2, 11, 13.6, 16.2, 18.8].map(t => sq(t, 3.75, 1.2, 1.3)), low = [1.6, 6.2, 11, 13.6, 18.8].map(t => sq(t, 0.95, 1.2, 1.3)), doors = [3.9, 16.2].map(t => sq(t, 0.06, 1, 2.2));
    cut(w, [[0, 0], [w.len, 0], [w.len, MID], [9.4, MID], [9.4, LOW], [0, LOW]], [...up, ...low, ...doors]); [...up, ...low].forEach(h => window(w, h, 2)); doors.forEach(h => w.blind(h, C.door, 0.16));
    const s = wall([-17.4, -6.6], [-0.4, -6.6]), su = [1.6, 4.3, 7, 9.7, 12.4, 15.1].map(t => sq(t, 3.75, 1.5, 1.4)), sl = [1.6, 4.3, 9.7, 12.4].map(t => sq(t, 0.95, 1.5, 1.4)), sd = sq(7, 0.06, 1, 2.2); cut(s, rect(0, s.len, 0, MID), [...su, ...sl, sd]); [...su, ...sl].forEach(h => window(s, h, 2)); s.blind(sd, C.door, 0.16);
    plain([-0.4, 6], [-17.4, 6], LOW - 0.3, MID);
    flat([[-17.4, 6], [-0.5, 6], [7.6, 6], [7.6, 18.1], [-17.4, 18.1]], LOW, 0.12, C.band, C.roof, [0, 1], 0.05); flat([[-17.4, -6.6], [-0.4, -6.6], [-0.4, 6], [-17.4, 6]], MID, 0.12, C.band, C.roof, [1], 0.05);
  }

  // ==== North-east corner: entrance doors under the wall and a round bay of narrow brick faces
  {
    const f = wall([7.6, 5.4], [7.6, 18.1]), L = f.len, doors = [opening(0.95, 3.0, 0.08, 2.75), opening(10.1, 11.75, 0.08, 2.75)]; cut(f, rect(0, L, 0, LOW), doors, C.pale, 0.3); doors.forEach(h => pane(f, h, {frame: C.dark, glass: C.glass, lights: 2, transoms: [2.2], bar: 0.09, depth: 0.26})); f.box(0.6, 12.2, 2.9, 3.05, 0, 0.12, C.band);
    const bay: P2[] = [[7.62, 8.8], [8.0, 9.3], [8.4, 10.0], [8.6, 10.6], [8.8, 11.4], [8.8, 12.8], [8.6, 13.5], [8.3, 14.2], [8.0, 14.75], [7.62, 14.95]];
    bay.slice(0, -1).forEach((p, i) => { const g = plain(p, bay[i + 1], 0, 2.88); g.box(-0.04, 0.04, 0, 2.88, -0.02, 0.05, C.pale); }); flat(bay, 2.98, 0.12, C.band, C.roof, [9], 0.05);
    const u = 3.4, v = 12.2, r = 2.95, p = at(u, v), n = 12; dome(u, v, LOW + 0.95, r, 2.15);
    b.add(new T.CylinderGeometry(r * 0.97, r * 0.97, 1.05, 24, 1, true), C.lead, p[0], LOW + 0.45, p[1]);
    for (let k = 0; k < n; k++) { const a = k * 2 * Math.PI / n, q = (d: number): P2 => [u + (r + 0.02) * Math.sin(a + d), v + (r + 0.02) * Math.cos(a + d)], g = wall(q(0.1), q(-0.1)); g.slab(outline(round(g.len / 2, g.len, LOW + 0.05, LOW + 0.85)), -0.1, 0.05, C.cream, [outline(round(g.len / 2, g.len - 0.2, LOW + 0.13, LOW + 0.75))]); g.face(outline(round(g.len / 2, g.len - 0.2, LOW + 0.13, LOW + 0.75)), [], -0.01, C.glass); }
    b.add(new T.CylinderGeometry(0.16, 0.24, 0.3, 8), C.lead, p[0], LOW + 3.2, p[1]);
  }

  /** Square tower with an open gallery of posts under its top beam. */
  const gallery = (u0: number, v0: number, u1: number, v1: number, y: number, h: number, brick: Col, beam: Col) => {
    const c: P2[] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    c.forEach((p, i) => { const f = wall(p, c[(i + 1) % 4]), L = f.len; for (let k = 0; k < 4; k++) { const t = 0.16 + k * (L - 0.32) / 3; solidBox(f, t - 0.13, t + 0.13, y - 0.02, y + h - 0.24, -0.26, 0, k % 3 ? beam : brick); } solidBox(f, 0, L, y + h - 0.26, y + h, -0.3, 0.05, beam); });
    flat(c, y + 0.02, 0.1, beam, C.roof, [], 0.07);
  };
  // ==== Minaret of 1992 with the old entrance at its foot
  {
    const u0 = -20.7, u1 = -18.1, v0 = 15.4, v1 = 18.1, H = 13.75, c: P2[] = [[u1, v1], [u0, v1], [u0, v0], [u1, v0]];
    c.forEach((p, i) => {
      const f = wall(p, c[(i + 1) % 4]), L = f.len, wins = i % 2 ? [] : [11.1, 8.45, 5.85].map(y => sq(L / 2, y, 0.5, 0.55)), door = i ? [] : [opening(0.52, 2.0, 0.08, 2.15)];
      cut(f, rect(0, L, 0, H), [...wins, ...door]); wins.forEach(h => window(f, h)); for (const y of [4.3, 7.15, 9.85, 12.45]) f.box(-0.03, L + 0.03, y, y + 0.14, 0, 0.05, C.band);
      door.forEach(h => { f.blind(h, C.door, 0.18); f.box(1.24, 1.28, 0.1, 2.1, -0.18, -0.13, C.dark); for (const s of [0.62, 1.38]) for (const y of [0.25, 0.85, 1.45]) f.box(s, s + 0.5, y, y + 0.45, -0.18, -0.135, C.door); f.box(0.35, 2.17, 2.15, 2.3, 0, 0.12, C.band); f.box(0.45, 1.95, 2.68, 3.15, 0, 0.1, C.cream); f.box(0.5, 1.9, 2.73, 3.1, 0.1, 0.145, C.glass); });
    });
    gallery(u0, v0, u1, v1, H, 1.05, C.pale, C.band); const p = dome((u0 + u1) / 2, (v0 + v1) / 2, H + 1.05, 1.02, 1.5); b.add(new T.CylinderGeometry(0.9, 0.9, 1.1, 12, 1, true), C.cream, p[0], H + 0.53, p[1]);
    b.add(new T.CylinderGeometry(0.03, 0.03, 1.5, 5), C.dark, p[0], H + 3.2, p[1]); for (const [y, r] of [[2.75, 0.17], [3.15, 0.14], [3.5, 0.1]]) b.add(new T.SphereGeometry(r, 8, 6), C.dark, p[0], H + y, p[1]);
  }

  // ==== Red wing
  /** Pale portal with a pointed arch, glass and a screen door in it, and a panel above. */
  const portal = (f: Front, m: number, w: number, aw: number, top: number, arch: number, split: number) => {
    const n: Hole = {t: m, w: aw, y0: 0.04, y1: arch, rise: aw * 0.58, pointed: true}, o = 0.06; f.slab(rect(m - w / 2, m + w / 2, 0.04, top), 0, o, C.cream, [outline(n)]);
    f.box(m - w / 2, m + w / 2, split, split + 0.06, o, o + 0.05, C.dark); f.slab(rect(m - w / 2 + 0.12, m + w / 2 - 0.12, split + 0.22, top - 0.14), o, o + 0.05, C.cream, [rect(m - w / 2 + 0.24, m + w / 2 - 0.24, split + 0.34, top - 0.26)]);
    f.rim(outline(n), -0.55, 0, C.cream, true); pane(f, n, {frame: C.dark, glass: C.glass, lights: 3, transoms: [2.95, 4.05], bar: 0.09, depth: 0.5}); f.box(m - aw / 2 + 0.1, m + aw / 2 - 0.1, 3, 4, -0.5, -0.4, C.dark);
    for (const s of [-1, 1]) { const c = m + s * aw * 0.19, q = aw * 0.18; f.box(c - q, c + q, 0.12, 2.88, -0.42, -0.34, C.cream); for (let r = 0; r < 5; r++) for (const e of [-1, 1]) { const star = (z: number) => Array.from({length: 8}, (_, k): P2 => [c + e * q * 0.48 + z * Math.cos(k * Math.PI / 4), 0.45 + r * 0.53 + z * Math.sin(k * Math.PI / 4)]); f.slab(star(q * 0.46), -0.34, -0.295, C.dark, [star(q * 0.34)]); } }
  };
  const arched = (m: number, aw: number, arch: number) => outline({t: m, w: aw, y0: 0.04, y1: arch, rise: aw * 0.58, pointed: true} as Hole);
  {
    // street front to the south, with the tower on its right
    const f = wall([-2.3, -28.7], [7.55, -28.7]), L = f.len, m = 4.55, slots = [opening(0.7, 1.25, 0.1, 4.1), opening(7.85, 8.4, 0.1, 4.1)], eyes = [sq(0.98, 5.65, 0.52, 0.6), sq(8.12, 5.7, 0.52, 0.6), sq(8.12, 8.95, 0.52, 0.6), sq(8.12, 11.9, 0.52, 0.6)];
    f.face([[0, 0], [L, 0], [L, 13.75], [6.95, 13.75], [6.95, RED], [0, RED]], [...slots, ...eyes].map(h => outline(h)).concat([arched(m, 3.2, 6.45)]), 0, C.red); for (const h of [...slots, ...eyes]) f.rim(outline(h), -0.2, 0, C.red, true); slots.forEach(h => pane(f, h, {frame: C.dark, glass: C.glass, lights: 1, transoms: [2.6], bar: 0.06, depth: 0.18})); eyes.forEach(h => window(f, h));
    portal(f, m, 4.05, 3.2, 9.8, 6.45, 7.7); for (const y of [4.15, 7.85]) { f.box(0, 1.35, y, y + 0.16, 0, 0.05, C.cream); f.box(7.75, L + 0.05, y, y + 0.16, 0, 0.05, C.cream); }
    f.box(6.95, L + 0.05, 13.1, 13.26, 0, 0.05, C.cream);
    // tower: its other three sides, gallery and little domed turret
    const e = wall([7.55, -28.7], [7.55, -25.7]); e.wall(rect(0, e.len, 0, 13.75), [], C.red); for (const y of [4.15, 7.85, 10.5, 13.1]) e.box(0, e.len, y, y + 0.16, 0, 0.05, C.cream);
    plain([7.55, -25.7], [4.65, -25.7], 0, 13.75, C.red); plain([4.65, -25.7], [4.65, -28.7], RED - 0.2, 13.75, C.red); gallery(4.65, -28.7, 7.55, -25.7, 13.75, 1.05, C.red, C.cream);
    const p = dome(6.1, -27.2, 15.55, 0.72, 1.05); b.add(new T.CylinderGeometry(0.66, 0.66, 1.85, 12, 1, true), C.red, p[0], 14.65, p[1]); b.add(new T.CylinderGeometry(0.02, 0.03, 0.8, 5), C.dark, p[0], 16.95, p[1]);
  }
  {
    // east side: staircase glass beside the tower, splayed windows, second portal
    const f = wall([7.6, -23.5], [7.6, 5.4]), L = f.len, t = (v: number) => v + 23.5, m = t(-9.15), ups = [1.2, 3.75, 6.3, 8.85, 18.75, 21.4, 24.0, 26.55].map(c => opening(c - 0.6, c + 0.6, 3.2, 10.2)), low = [...Array.from({length: 8}, (_, k) => 0.95 + k * 1.36), ...Array.from({length: 9}, (_, k) => 17.45 + k * 1.33)].map(c => opening(c - 0.38, c + 0.38, 0.12, 2.86));
    const stair = opening(-2.05, -0.14, 0.08, 10.3);
    f.face([[-2.2, 0], [0, 0], [0, 3.02], [m - 2.1, 3.02], [m - 2.1, 0], [m + 2.1, 0], [m + 2.1, 3.02], [L, 3.02], [L, RED - 0.07], [-2.2, RED - 0.07]], [outline(stair), ...ups.map(h => outline(h)), arched(m, 2.7, 6.2)], 0, C.red);
    f.rim(outline(stair), -0.27, 0, C.red, true); pane(f, stair, {frame: C.dark, glass: C.glass, lights: 2, transoms: [2.4, 3.6, 5.2, 6.9, 8.6], bar: 0.08, depth: 0.25});
    for (const [p, q] of [[0, m - 2.1], [m + 2.1, L]]) { const hs = low.filter(h => h.t > p && h.t < q); cut(f, rect(p, q, 0, 3.02), hs, C.pale, 0.22); hs.forEach(h => pane(f, h, {frame: C.dark, glass: C.glass, lights: 1, bar: 0.05, depth: 0.2})); }
    for (const h of ups) { const a = h.t - 0.6, z = h.t + 0.6, d = -0.34; f.quad([a, 3.2, 0], [h.t - 0.36, 3.2, d], [h.t - 0.36, 10.2, d], [a, 10.2, 0], C.cream); f.quad([h.t + 0.36, 3.2, d], [z, 3.2, 0], [z, 10.2, 0], [h.t + 0.36, 10.2, d], C.cream); f.tris([[a, 3.2, 0], [z, 3.2, 0], [h.t + 0.36, 3.2, d], [a, 3.2, 0], [h.t + 0.36, 3.2, d], [h.t - 0.36, 3.2, d]], C.cream); f.tris([[z, 10.2, 0], [a, 10.2, 0], [h.t - 0.36, 10.2, d], [z, 10.2, 0], [h.t - 0.36, 10.2, d], [h.t + 0.36, 10.2, d]], C.cream); f.glaze(opening(h.t - 0.36, h.t + 0.36, 3.2, 10.2), {frame: C.dark, glass: C.glass, lights: 1, transoms: [4.9, 6.7, 8.5], bar: 0.05, depth: 0.05, rail: true}, d); }
    for (const [p, q] of [[0, m - 2.2], [m + 2.2, L]]) f.box(p, q, 2.94, 3.08, 0, 0.12, C.cream); portal(f, m, 4.35, 2.7, 9.4, 6.2, 7.5); f.box(m - 1.97, m + 1.97, 7.95, 9.05, 0.06, 0.105, C.band);
    const n = plain([7.6, 5.4], [-0.4, 5.4], 0, RED - 0.07, C.red); n.box(0.6, 0.72, LOW + 0.1, RED - 0.2, 0.02, 0.12, C.band);
    // the garden side is blind
    plain([-2.3, -11.5], [-2.3, -28.7], 0, RED - 0.07, C.red); const w = wall([-0.4, -11.5], [-2.3, -11.5]), hs = [4.6, 7.7].map(y => sq(0.95, y, 0.8, 1.7)); cut(w, rect(0, w.len, 0, RED - 0.07), hs, C.red); hs.forEach(h => window(w, h)); plain([-0.4, 5.4], [-0.4, -11.5], 0, RED - 0.07, C.red);
    flat([[-2.3, -28.7], [7.55, -28.7], [7.55, -25.7], [7.6, -25.7], [7.6, 5.4], [-0.4, 5.4], [-0.4, -11.5], [-2.3, -11.5]], RED, 0.16, C.cream, C.roof, [1], 0.04);
    const p = dome(3.4, -9.6, RED - 0.05, 2.75, 2.6, 0.85); b.add(new T.CylinderGeometry(0.16, 0.24, 0.3, 8), C.lead, p[0], RED + 3.5, p[1]);
  }
}
