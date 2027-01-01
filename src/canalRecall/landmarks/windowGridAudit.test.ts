import assert from 'node:assert/strict';
import test from 'node:test';
import {setBehindOtherFace, gridResiduals, isGlassMaterial, isBackOf, runDrift, windowGridScore} from './windowGridAudit';

const grid = (us: number[], rows: number, w = 1.5) => rows > 0 ? Array.from({length: rows}, (_, k) => us.map(u => ({u, y: 2 + 3.4 * k, w}))).flat() : [];

test('a regular grid has no breaks, steps or misstacks', () => {
  const r = runDrift(grid(Array.from({length: 12}, (_, i) => i * 3.6), 4));
  assert.equal(r.offGrid, 0);
  assert.equal(r.pitch!.toFixed(1), '3.6');
});

test('paired windows (two repeating gaps) are a rhythm, not drift', () => {
  const us: number[] = [];
  for (let b = 0; b < 8; b++) us.push(b * 4, b * 4 + 1.2);
  const r = runDrift(grid(us, 3, 0.9));
  assert.equal(r.offGrid, 0);
});

test('per-edge grids along one wall are pitch steps', () => {
  const us: number[] = [];
  for (const [x0, x1] of [[0, 13.5], [13.5, 37], [37, 60]]) { const n = Math.floor((x1 - x0) / 3.6); for (let j = 0; j < n; j++) us.push(x0 + (x1 - x0) * (j + 0.5) / n); }
  const r = runDrift(grid(us, 4));
  assert.ok((r.pitchSteps ?? 0) + (r.breaks ?? 0) >= 2, JSON.stringify(r));
  assert.ok(r.offGrid! > 0.2);
});

test('a storey shifted sideways by 0.4 m is misstacked', () => {
  const us = Array.from({length: 10}, (_, i) => i * 3.6);
  const panes = [...grid(us, 2), ...us.map(u => ({u: u + 0.4, y: 2 + 3.4 * 2, w: 1.5}))];
  const r = runDrift(panes);
  assert.ok(r.misstacked! >= 10);
});

test('gridResiduals, glass material and score', () => {
  assert.deepEqual(gridResiduals([0, 2, 4], 2).map(x => Math.abs(Math.round(x * 100))), [0, 0, 0]);
  assert.equal(isGlassMaterial({name: 'glass'}), true);
  assert.equal(isGlassMaterial({name: 'x_frame', slot: 'frame'}), false);
  assert.equal(isGlassMaterial({name: 'glass', unlit: true}), false);
  assert.equal(windowGridScore(0, 0), 0);
  assert.equal(windowGridScore(1, 1), 1);
});

test('a set-in pane in a wall with both facings in one plane does not read from the back; a proud or thin-walled one keeps its reading', () => {
  const c = (reveal: number, d: number, hit = 36) => ({reveal, hit, run: {plane: {d}}});
  assert.equal(isBackOf(c(0.158, -7.05), c(-0.164, 7.05)), true);
  assert.equal(isBackOf(c(-0.164, 7.05), c(0.158, -7.05)), false);
  assert.equal(isBackOf(c(0.05, -7.05), c(-0.05, 7.05)), false);         // glass stuck on the wall
  assert.equal(isBackOf(c(0.1, -7.05), c(-0.12, 7.27)), false);          // a thin wall with a front and a back
  assert.equal(isBackOf(c(0.158, -7.05, 36), c(-0.164, 7.05, 18)), false); // the front barely surrounds the pane
});

test('a pane set behind a wall with trim before it is not a sticker on the wall\'s inner face', () => {
  // Geldersekade 83: glass 20 cm behind the shop front all round, the front's inner face at the same place round half of it
  assert.equal(setBehindOtherFace({reveal: 0.2, ring: 0.56}, {reveal: -0.2, ring: 1}, -0.04), true);
  // a pane really standing 10 cm proud of a 30 cm wall: the inner face is further off
  assert.equal(setBehindOtherFace({reveal: 0.1, ring: 1}, {reveal: -0.4, ring: 1}, -0.04), false);
  // a face that shows round less of the pane does not count
  assert.equal(setBehindOtherFace({reveal: 0.2, ring: 0.9}, {reveal: -0.2, ring: 0.5}, -0.04), false);
  // an inset pane stays what it is
  assert.equal(setBehindOtherFace({reveal: -0.1, ring: 1}, {reveal: -0.05, ring: 1}, -0.04), false);
});
