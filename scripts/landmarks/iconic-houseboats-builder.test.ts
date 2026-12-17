/**
 * Houseboat regressions (lane lowpoly-boats, 2026-12-17).
 *  - David: "Najade Eco Houseboat and Houseboat Doris both have rectangles cutting through the hull": the shared builder
 *    placed a straight-sided cabin box wider than the tapering traced hull, so its bow corners cut out through the
 *    bulwark and hull sides. fitCabinInsideHull now trims the cabin end; boats whose cabin already fitted are unchanged.
 *
 *   node --import tsx --test scripts/landmarks/iconic-houseboats-builder.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { buildLoftedShipHull, fitBoatFrame } from './houseboat-kit';
import { fitCabinInsideHull, ICONIC_HOUSEBOATS } from './iconic-houseboats-builder';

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
