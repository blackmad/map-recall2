import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import type { BuildingTools } from './cultural-builders';
import type { Pt2 } from './houseboat-kit';
import {
  addShrouds,
  buildSquareMast,
  buildTallShipHull,
  frameFromAxis,
  hullStations,
  piecewise,
  planHalfBreadth,
  planMast,
  planRatlines,
  sectionShare,
  type SquareMastSpec,
} from './tall-ship-kit';

function record() {
  const parts: { box: T.Box3; colour: string; tris: number }[] = [];
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, a = 0) => {
    g.rotateY(a);
    g.translate(x, y, z);
    g.computeBoundingBox();
    const n = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    parts.push({ box: g.boundingBox!.clone(), colour: c, tris: n });
  };
  const b = {
    add,
    box: (x: number, y: number, z: number, w: number, h: number, d: number, c: string, a = 0) => add(new T.BoxGeometry(w, h, d), c as never, x, y + h / 2, z, a),
  } as unknown as BuildingTools;
  return { b, parts };
}

const RING: Pt2[] = [[0, -20], [4, -16], [5, 0], [4.5, 18], [3.5, 20], [-3.5, 20], [-4.5, 18], [-5, 0], [-4, -16]];

test('frameFromAxis puts the bow at -s and keeps the ring in boat coordinates', () => {
  const f = frameFromAxis([0, -20], [0, 20], RING);
  assert.equal(Math.round(f.L), 40);
  const [bx, bz] = f.at(-20, 0);
  assert.ok(Math.abs(bx) < 1e-9 && Math.abs(bz + 20) < 1e-9, 'bow end lands on the bow point');
  // t is starboard: with the bow north, +t is east.
  const [sx] = f.at(0, 5);
  assert.ok(sx > 4.99);
  assert.ok(Math.abs(planHalfBreadth(f.localRing, 0) - 5) < 1e-9);
  assert.equal(planHalfBreadth(f.localRing, 25), 0);
});

test('piecewise interpolates and clamps', () => {
  const p = piecewise([[0, 1], [10, 3]]);
  assert.equal(p(-5), 1);
  assert.equal(p(5), 2);
  assert.equal(p(20), 3);
});

test('hull stations are cosine-spaced, denser at the ends', () => {
  const u = hullStations(10);
  assert.equal(u[0], 0);
  assert.ok(Math.abs(u[10] - 1) < 1e-12);
  assert.ok(u[1] - u[0] < u[5] - u[4]);
});

test('section: widest at the wale, narrower at the keel and (tumblehome) at the rail', () => {
  const o = { keelY: -0.6, maxBreadthY: 3, keelBreadth: 0.84, tumblehome: 0.12 };
  assert.equal(sectionShare(3, 7, o), 1);
  assert.ok(Math.abs(sectionShare(-0.6, 7, o) - 0.84) < 1e-9);
  assert.ok(Math.abs(sectionShare(7, 7, o) - 0.88) < 1e-9);
});

test('hull: every band is drawn, inside the plan, from the keel to the rail', () => {
  const f = frameFromAxis([0, -20], [0, 20], RING);
  const { b, parts } = record();
  const rail = piecewise([[-20, 7], [0, 6], [20, 9]]);
  buildTallShipHull(f, b, {
    halfBreadthAt: s => planHalfBreadth(f.localRing, Math.max(-19.95, Math.min(19.95, s))),
    sBow: -20,
    sStern: 20,
    railTopAt: rail,
    deckAt: () => 5,
    bands: [{ top: () => 2, colour: 'copper' }, { top: s => rail(s), colour: 'blue' }],
    innerColour: 'brick',
    capColour: 'gold',
    deckColour: 'concrete',
    stations: 24,
  });
  const colours = parts.map(p => p.colour);
  for (const c of ['copper', 'blue', 'brick', 'gold', 'concrete']) assert.ok(colours.includes(c), `${c} drawn`);
  const all = new T.Box3();
  for (const p of parts) all.union(p.box);
  assert.ok(all.max.x <= 5 + 1e-6 && all.min.x >= -5 - 1e-6, 'skin within the plan half-breadth');
  assert.ok(Math.abs(all.min.y + 0.6) < 1e-6, 'keel line at -0.6');
  assert.ok(Math.abs(all.max.y - 9) < 1e-6, 'stern rail top');
});

const MAST: SquareMastSpec = {
  s: 0,
  footY: 5,
  doubling: 2,
  sections: [
    { length: 15, radiusBottom: 0.4, radiusTop: 0.3, colour: 'ochre' },
    { length: 12, radiusBottom: 0.2, radiusTop: 0.15, colour: 'ochre' },
    { length: 10, radiusBottom: 0.1, radiusTop: 0.05, colour: 'ochre' },
  ],
  tops: [{ section: 0, radius: 2, colour: 'dark', round: true }],
  yards: [{ y: 18, length: 20, radius: 0.25, colour: 'ochre', furled: { colour: 'stone', radius: 0.4 } }],
  truck: { colour: 'dark', radius: 0.1 },
};

test('mast sections stack with their doublings, topmasts forward of the head', () => {
  const p = planMast(MAST);
  assert.deepEqual(p.sections.map(s => [s.y0, s.y1]), [[5, 20], [18, 30], [28, 38]]);
  assert.equal(p.topY, 38);
  assert.ok(p.sections[1].ds < 0 && p.sections[2].ds < p.sections[1].ds);
});

test('square mast draws its yard across the ship and the furled sail on it', () => {
  const f = frameFromAxis([0, -20], [0, 20], RING);
  const { b, parts } = record();
  buildSquareMast(f, b, MAST);
  const stone = parts.filter(p => p.colour === 'stone');
  assert.equal(stone.length, 2, 'furled sail in two tapered halves');
  const span = new T.Box3();
  for (const p of parts.filter(p => p.colour === 'ochre' && p.box.max.y - p.box.min.y < 1)) span.union(p.box);
  assert.ok(Math.abs(span.max.x - span.min.x - 20) < 0.6, 'yard 20 m across');
  const top = parts.find(p => p.colour === 'dark' && p.box.max.x - p.box.min.x > 3.5);
  assert.ok(top, 'round top drawn');
});

test('ratlines leave the chain and the head clear', () => {
  assert.deepEqual(planRatlines(6, 9, 1), [6.7, 7.7]);
  assert.deepEqual(planRatlines(6, 7, 1), []);
  assert.deepEqual(planRatlines(6, 20, 0), []);
});

test('shrouds: count per side, ratlines between the outermost', () => {
  const f = frameFromAxis([0, -20], [0, 20], RING);
  const { b, parts } = record();
  addShrouds(f, b, { headS: 0, headY: 18, headT: 0.4, chainS: -1, chainSpacing: 0.8, chainY: 6, chainT: 5.5, count: 5, radius: 0.04, colour: 'slate', ratlineStep: 1, ratlineRadius: 0.02, ratlineColour: 'dark' });
  assert.equal(parts.filter(p => p.colour === 'slate').length, 10);
  assert.equal(parts.filter(p => p.colour === 'dark').length, 2 * planRatlines(6, 18, 1).length);
});
