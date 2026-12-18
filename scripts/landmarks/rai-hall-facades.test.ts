import assert from 'node:assert/strict';
import {test} from 'node:test';
import {GLASS_OFFSET, facadeRuns, planRun, sideOf, type Pt} from './rai-hall-facades';

// A 40 x 20 m block, z grows to the south; the west half is a 12 m hall, the east half an 8 m hall.
const outline: Pt[] = [[0, 0], [40, 0], [40, 20], [0, 20], [0, 0]];
const halls = [{ring: [[0, 0], [20, 0], [20, 20], [0, 20]] as Pt[], height: 12}, {ring: [[20, 0], [40, 0], [40, 20], [20, 20]] as Pt[], height: 8}];

test('sides follow the outward normal', () => {
  assert.equal(sideOf([0, -1]), 'north');
  assert.equal(sideOf([1, .2]), 'east');
  assert.equal(sideOf([0, 1]), 'south');
  assert.equal(sideOf([-1, 0]), 'west');
});

test('the outline splits into runs of one hall height, each facing out', () => {
  const runs = facadeRuns(outline, halls);
  const north = runs.filter(r => r.side === 'north').map(r => r.height).sort();
  assert.deepEqual(north, [12, 8]);
  assert.deepEqual(runs.filter(r => r.side === 'east').map(r => r.height), [8]);
  assert.deepEqual(runs.filter(r => r.side === 'west').map(r => r.height), [12]);
  for (const r of runs) {
    const mid: Pt = [(r.a[0] + r.b[0]) / 2 + r.normal[0], (r.a[1] + r.b[1]) / 2 + r.normal[1]];
    assert.ok(mid[0] < 0 || mid[0] > 40 || mid[1] < 0 || mid[1] > 20, `${r.side} normal points out`);
  }
});

test('no facade where no hall stands, nor on short jogs', () => {
  assert.equal(facadeRuns(outline, []).length, 0);
  assert.equal(facadeRuns([[0, 0], [5, 0], [5, 5], [0, 5]], [{ring: [[0, 0], [5, 0], [5, 5], [0, 5]], height: 10}]).length, 0);
});

test('every side sets its glass in: members stand proud of the glass, nothing tops the hall', () => {
  for (const r of facadeRuns(outline, halls)) {
    const panels = planRun(r);
    const glass = panels.filter(p => p.colour === 'glass' || p.colour === 'dark');
    assert.ok(glass.length > 0, `${r.side} has glazing or a backing`);
    for (const g of panels.filter(p => p.colour === 'glass')) assert.ok(g.d0 === 0 && g.d1 <= GLASS_OFFSET, `${r.side} glass stays on the wall plane`);
    assert.ok(panels.some(p => p.colour === 'white' && p.d1 >= .25), `${r.side} has white members proud of the glass`);
    for (const p of panels) assert.ok(p.y1 <= r.height + 1e-9 && p.y0 >= 0, `${r.side} panel inside the wall height`);
  }
});
