import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_BIKE, cityBike, wheelTris, type BikeTri } from './cityBike';

/** How wide (across the bike) and how tall what `tris` shows is to an eye straight ahead of the bike, front faces only. */
const fromTheFront = (tris: readonly BikeTri[]) => {
  const seen = tris.filter(({ p: [a, b, c] }) => (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]) > 1e-6).flatMap(t => t.p);
  const ys = seen.map(p => p[1]), zs = seen.map(p => p[2]);
  return { w: Math.max(...ys) - Math.min(...ys), h: Math.max(...zs) - Math.min(...zs) };
};

test('the tyres have real width from the front, near and far (David 2026-12-23: "bike wheels too thin")', () => {
  for (const level of ['show', 'near', 'window', 'far'] as const) {
    const tyres = cityBike(level).filter(t => t.part === 'tyre'), f = fromTheFront(tyres);
    assert.ok(f.w >= 0.058 && f.h > 0.6, `${level}: ${f.w} x ${f.h}`);
    // And as thick seen from the side: nothing of the tyre further in than its depth.
    for (const t of tyres) for (const [x, , z] of t.p) assert.ok(Math.hypot(Math.abs(x) - CITY_BIKE.axle, z - CITY_BIKE.r) >= CITY_BIKE.r - CITY_BIKE.tyreD - 1e-9);
  }
});

test('a wheel is a closed solid with its faces outward', () => {
  const vol = (t: readonly BikeTri[]) => t.reduce((n, { p: [a, b, c] }) => n + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6, 0);
  assert.ok(vol(wheelTris(0, 0.36, 9)) > 0.002);
  const edges = new Map<string, number>(), k = (p: readonly number[]) => p.map(v => v.toFixed(5).replace('-0.00000', '0.00000')).join();
  for (const { p } of wheelTris(0, 0.36, 9)) for (let i = 0; i < 3; i++) { const a = k(p[i]), b = k(p[(i + 1) % 3]); edges.set(`${a}|${b}`, (edges.get(`${a}|${b}`) ?? 0) + 1); }
  for (const e of edges.keys()) assert.ok(edges.has(e.split('|').reverse().join('|')), e);
});

test('it stands on the ground, a bike long, its bars across', () => {
  const p = cityBike('near').flatMap(t => t.p), span = (i: number) => [Math.min(...p.map(q => q[i])), Math.max(...p.map(q => q[i]))];
  const [x, y, z] = [span(0), span(1), span(2)];
  assert.ok(x[1] - x[0] > 1.8 && x[1] - x[0] < 2 && y[1] - y[0] > 0.5 && y[1] - y[0] < 0.65 && Math.abs(z[0]) < 0.02 && z[1] > 1 && z[1] < 1.2, JSON.stringify({ x, y, z }));
});
