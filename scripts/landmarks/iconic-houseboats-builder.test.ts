/**
 * Houseboat regressions (lane lowpoly-boats, 2026-12-17).
 *  - David: "Najade Eco Houseboat and Houseboat Doris both have rectangles cutting through the hull": the shared builder
 *    placed a straight-sided cabin box wider than the tapering traced hull, so its bow corners cut out through the
 *    bulwark and hull sides. fitCabinInsideHull now trims the cabin end; boats whose cabin already fitted are unchanged.
 *  - Nessy (Amstelveld): one smooth Corten loft inside its footprint, under the triangle budget.
 *
 *   node --import tsx --test scripts/landmarks/iconic-houseboats-builder.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as T from 'three';
import { addBowWindlassAndAnchors, buildLoftedShipHull, fitBoatFrame } from './houseboat-kit';
import { buildIconicHouseboat, fitCabinInsideHull, ICONIC_HOUSEBOATS } from './iconic-houseboats-builder';
import { monotoneCurve } from './nessy-builder';

const fps = JSON.parse(fs.readFileSync('scripts/landmarks/iconic-houseboats-footprints.json', 'utf8')) as Record<string, { ring: [number, number][] }>;
const noop = () => {};
const silent = { add: noop, box: noop, prism: noop, gableRoof: noop, hip: noop, window: noop, clock: noop, sign: noop };
/** Shared-path boats (no bespoke builder) on a traced hull. */
const GENERIC_TRACED = ['houseboat-doris', 'houseboat-najade', 'houseboat-angeline', 'houseboat-martini', 'houseboat-haddock', 'houseboat-prins-van-oranje'];

function cabinOf(id: string) {
  const spec = ICONIC_HOUSEBOATS.find(s => s.id === id)!;
  const f = fitBoatFrame(fps[id].ring);
  const hull = buildLoftedShipHull(f, silent as never, { hullHeight: spec.hullHeight, hullColour: spec.hullColour, bulwarkHeight: 0.32, stations: 84 });
  const cw = f.W * spec.cabinWidthShare, cl = f.L * spec.cabinLengthShare, shift = spec.wheelhouse ? -f.L * 0.055 : 0;
  return { f, hull, cw, cl, shift, fit: fitCabinInsideHull(hull.halfWidthAt, cw, cl, shift, -f.L * 0.38 + 0.73) };
}

test('every shared-path cabin stays inside its bulwark (Najade, Doris: rectangles through the hull)', () => {
  for (const id of GENERIC_TRACED) {
    const { hull, cw, fit } = cabinOf(id);
    for (let k = 0; k <= 40; k++) {
      const s = fit.cabinShift - fit.cl / 2 - 0.075 + ((fit.cl + 0.15) * k) / 40; // pilasters reach 5.5 cm past the ends
      const room = hull.halfWidthAt(s) - 0.12; // bulwark inner face
      assert.ok(cw / 2 + 0.055 <= room + 1e-9, `${id}: cabin side (with pilasters) ${(cw / 2 + 0.055).toFixed(2)} m past the bulwark ${room.toFixed(2)} m at s=${s.toFixed(2)}`);
    }
  }
});

test('the fit trims only boats that overhung, and leaves the rest exactly as they were', () => {
  const changed = GENERIC_TRACED.filter(id => { const c = cabinOf(id); return c.fit.cl !== c.cl || c.fit.cabinShift !== c.shift; });
  assert.deepEqual(changed.sort(), ['houseboat-angeline', 'houseboat-doris', 'houseboat-najade']);
  assert.deepEqual(fitCabinInsideHull(null, 4, 10, 1), { cl: 10, cabinShift: 1 });
});

test('a trimmed bow end stops aft of the bow windlass', () => {
  const { f, fit } = cabinOf('houseboat-angeline');
  assert.ok(fit.cabinShift - fit.cl / 2 >= -f.L * 0.38 + 0.73 - 1e-9);
});

test('monotoneCurve passes through its knots without overshoot', () => {
  const c = monotoneCurve([[0, 1], [0.5, 3], [0.6, 3], [1, 2]]);
  assert.equal(c(0), 1);
  assert.equal(c(0.5), 3);
  for (let x = 0; x <= 1; x += 0.01) assert.ok(c(x) <= 3 + 1e-9 && c(x) >= 1 - 1e-9);
});

test('Nessy is one smooth shell inside its footprint and under budget', () => {
  const parts: { g: T.BufferGeometry; c: string }[] = [];
  const tools = {
    ...silent,
    add(g: T.BufferGeometry, c: string, x = 0, y = 0, z = 0, angle = 0) { g.rotateY(angle); g.translate(x, y, z); parts.push({ g, c }); },
    box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, angle = 0) { tools.add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, angle); },
  };
  buildIconicHouseboat('houseboat-nessy', 0, 0, tools as never);
  const tris = parts.reduce((n, p) => n + (p.g.index ? p.g.index.count : p.g.getAttribute('position').count) / 3, 0);
  assert.ok(tris > 8000 && tris < 40000, `tris ${tris}`);
  const f = fitBoatFrame(fps['houseboat-nessy'].ring);
  let maxT = 0, maxS = 0, maxY = 0;
  for (const p of parts) {
    const a = p.g.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      maxS = Math.max(maxS, Math.abs((x - f.cx) * f.ux + (z - f.cz) * f.uz));
      maxT = Math.max(maxT, Math.abs((x - f.cx) * f.uz - (z - f.cz) * f.ux));
      maxY = Math.max(maxY, y);
    }
  }
  assert.ok(maxS <= f.L / 2 + 0.05, `length ${maxS}`);
  assert.ok(maxT <= f.W / 2 + 0.15, `beam ${maxT}`); // steel shrouds stand 9 cm proud of the shell
  assert.ok(maxY > 3.5 && maxY < 4.2, `crown ${maxY}`);
  // The shell is smooth-shaded: a triangle's three vertex normals differ (a flat-faceted extrusion repeats one per face).
  const shell = parts.find(p => p.c === 'copper')!.g;
  const n = shell.getAttribute('normal');
  let smooth = 0;
  for (let i = 0; i + 2 < n.count; i += 3) {
    const d = Math.abs(n.getX(i) - n.getX(i + 1)) + Math.abs(n.getY(i) - n.getY(i + 1)) + Math.abs(n.getZ(i) - n.getZ(i + 1));
    if (d > 1e-4) smooth++;
  }
  assert.ok(smooth > 0.8 * (n.count / 3), `smooth triangles ${smooth} of ${n.count / 3}`);
});

test('skylightStations: unchanged without solar, kept clear of the array or dropped with it', async () => {
  const {skylightStations} = await import('./iconic-houseboats-builder');
  assert.deepEqual(skylightStations(0, 10, 1.45, null), [-2.4, 2]);
  const span: [number, number] = [-2, 2];
  for (const s of skylightStations(0, 10, 1.45, span)) assert.ok(s + 0.725 <= span[0] || s - 0.725 >= span[1], `skylight at ${s} overlaps`);
  assert.deepEqual(skylightStations(0, 6, 1.45, [-2.8, 2.8]), []);
});

test('addBowWindlassAndAnchors conforms anchors to curved bows (angled along hull tangent, no poke-through)', () => {
  for (const id of GENERIC_TRACED) {
    const spec = ICONIC_HOUSEBOATS.find(s => s.id === id)!;
    const f = fitBoatFrame(fps[id].ring);
    const hull = buildLoftedShipHull(f, silent as never, { hullHeight: spec.hullHeight, hullColour: spec.hullColour, bulwarkHeight: 0.32, stations: 84 });
    const anchorBoxes: { x: number; y: number; z: number; angle: number }[] = [];
    const spy = {
      ...silent,
      box(x: number, y: number, z: number, _w: number, _h: number, _d: number, c: string, angle = 0) {
        if (c === 'slate') anchorBoxes.push({ x, y, z, angle });
      },
    };
    const sAnchor = -f.L * 0.43;
    const yAnchor = spec.hullHeight * 0.65;
    addBowWindlassAndAnchors(f, spy as never, -f.L * 0.38, hull.deckAt(-f.L * 0.38, 0), sAnchor, yAnchor, hull.halfWidthAt(sAnchor), hull);
    assert.equal(anchorBoxes.length, 8, `${id}: expected 4 boxes per side`);
    // Port and starboard anchors must be angled symmetrically opposite to follow the curved bow taper
    const portAng = anchorBoxes[0].angle - f.ang;
    const stbdAng = anchorBoxes[4].angle - f.ang;
    assert.ok(Math.abs(portAng) > 0.08 && Math.abs(stbdAng) > 0.08, `${id}: anchors should angle with curved bow, got port=${portAng.toFixed(3)}, stbd=${stbdAng.toFixed(3)}`);
    assert.ok(portAng * stbdAng < 0, `${id}: port and starboard anchor angles must mirror each other`);
    // Every anchor box center must sit just outside the flared bow hull surface (within 20 cm, never deep inside)
    const vFrac = Math.min(0.92, Math.max(0.25, yAnchor / Math.max(0.4, hull.sheerAt(sAnchor))));
    for (const bx of anchorBoxes) {
      const s = (bx.x - f.cx) * f.ux + (bx.z - f.cz) * f.uz;
      const t = (bx.x - f.cx) * f.uz - (bx.z - f.cz) * f.ux;
      const side: -1 | 1 = t >= 0 ? 1 : -1;
      const hs = hull.hullSurfaceAt(s, vFrac, side);
      const out = (t - hs.t) * side;
      assert.ok(out >= -0.02 && out <= 0.22, `${id}: anchor offset from hull surface ${out.toFixed(3)} m out of bounds at s=${s.toFixed(2)}`);
    }
  }
});
