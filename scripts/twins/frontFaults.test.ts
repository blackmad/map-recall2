import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import type {RuntimeInstance} from '../../src/canalRecall/buildingTypes/runtime.ts';
import {rect} from '../landmarks/amsterdam-1900/pieces';
import {made} from './designs/index.ts';
import {frontFaults} from './frontFaults.ts';
import {joined, levels, type Standing} from './gutters.ts';
import {unitOf, type Design, type House} from './house.ts';
import {read, unitOfLine, type Read} from './line.ts';

test('no stripe across a door or window, no flat door, no pale open landing, no sign board without a name', () => {
  assert.deepEqual(made.flatMap(d => d.grounds.flatMap(g => frontFaults(d.unit(g)).map(f => `${d.id} ${g}: ${f}`))), []);
});

// each of these is a picture David stopped at on 1 January 2027
const plain = (home: (h: House) => void): Design => ({id: 'old', from: '', W: 6, e: 9, draw: () => {}, grounds: {home}}), faults = (home: (h: House) => void) => frontFaults(unitOf(plain(home), 'home')).join('; ');
const line = (o: Partial<Read>) => frontFaults(unitOfLine(read('old', '', '#7d5548', {at: [0, 0], W: 6, s: [[4, 6]], t: [2], e: 8, foot: 3.5, ...o}))).join('; ');
test('the faults are found', () => {
  assert.match(faults(h => { h.box(0, 6, 1.5, 1.74, 0.035, 'gold'); h.porch(2, 3.4, 0.2, 3, 1); }), /a stripe crosses the front door/, 'Parnassusweg');
  assert.equal(faults(h => { h.porch(2, 3.4, 0.2, 3, 1); h.stripes([], 1, [1.5], 0.24, 'gold'); h.course(1.9); }), '', 'a stripe drawn after the porch stops beside it');
  assert.match(line({more: () => [p => { p.face(rect(2, 3.4, 0.02, 2.6), [], 0.02, 'green'); for (const t of [2.1, 2.8]) p.box(t, t + 0.5, 0.15, 2, 0.02, 0.05, 'dark'); p.face(rect(2.1, 3.3, 1.5, 1.8), [], 0.06, 'glass'); }]}), /a door of 1.4 m is painted on the wall/, 'Cornelis Anthoniszstraat 46');
  assert.equal(line({porch: [2.7, 1.4, 2.8]}), '', 'the porch that replaced it');
  assert.match(faults(h => h.recess(rect(2, 3.4, 4, 5.6), 0.9, 'white')), /the open landing .* has a pale back/, 'Cornelis Anthoniszstraat, beside the crossing');
});

test('the end stones of an arch lie level with the brick', () => {
  const ends = (out: number) => faults(h => { for (const t of [1.5, 4.5]) { h.win([t], 1, 1, 3, {rise: 0}); for (const s of [-1, 1]) { const x = t + s * 0.55, q: [number, number][] = [[x - s * 0.06, 2.95], [x + s * 0.12, 2.95], [x + s * 0.24, 3.35], [x + s * 0.06, 3.35]]; h.p.slab(s > 0 ? q : q.reverse(), 0, out, 'ochre'); } } });
  assert.match(ends(0.06), /4 end stones/); assert.equal(ends(0.02), '');
});
const row = (grounds: number[], e: number[] = []): Standing[] => grounds.map((ground, i) => ({id: String(i), a: [i * 5, 0], b: [i * 5 + 5, 0], ground, e: e[i] ?? 6}));
const eaves = (all: Standing[]) => { const l = levels(all); return all.map(s => +(l.get(s.id)! + s.e).toFixed(3)); };
test('joined houses of one height share a gutter', () => {
  assert.equal(new Set(eaves(row([1, 1.1, 1.17, 1.3]))).size, 1, 'the slope of the Nieuwendammerdijk');
  assert.equal(new Set(eaves(row([1, 1, 1], [6, 6.08, 6]))).size, 1, 'a few centimetres of reading off the photo are no step');
  assert.equal(new Set(eaves(row([1, 1], [6, 7]))).size, 2, 'a lower house stays lower');
  const steep = eaves(row([1, 1.15, 1.3, 1.45, 1.6, 1.75])); assert.equal(new Set(steep).size, 2, 'a steep street steps once, not at every house');
  const l = levels(row([1, 1.1, 1.2, 1.35])); for (const s of row([1, 1.1, 1.2, 1.35])) assert.ok(Math.abs(l.get(s.id)! - s.ground) <= 0.181, 'no door more than a step off its pavement');
});

test('the houses in the game stand that way', () => {
  const list = (JSON.parse(fs.readFileSync('public/canal-drive/building-types/instances.json', 'utf8')) as RuntimeInstance[]).filter(i => i.area?.startsWith('twins-')), by = new Map(made.map(d => [d.id, d]));
  const at = list.map(i => { const d = by.get(i.unit.split('__')[1])!, out = ((i.northOffsetDegrees ?? 0) + 180) * Math.PI / 180, n = [Math.sin(out), Math.cos(out)], x = i.anchor[0] * 67960 + n[0] * d.deep / 2, y = i.anchor[1] * 111300 + n[1] * d.deep / 2, w = d.W * i.scale[0] / 2;
    return {i, s: {id: i.pand, a: [x - n[1] * w, y + n[0] * w], b: [x + n[1] * w, y - n[0] * w], ground: i.groundAltitudeMetres ?? 0, e: d.high()} as Standing}; });
  const steps: string[] = []; let pairs = 0;
  for (const p of at) for (const q of at) { if (p === q || p.i.area !== q.i.area || Math.hypot(p.s.b[0] - q.s.a[0], p.s.b[1] - q.s.a[1]) > 0.5 || !joined(p.s, q.s)) continue; pairs++; const d = Math.abs(p.s.ground + p.s.e - q.s.ground - q.s.e); if (d > 0.02 && d < 0.1) steps.push(`${p.i.pand} ${q.i.pand} ${d.toFixed(2)} m`); }
  assert.ok(pairs > 200, `${pairs} pairs`); assert.deepEqual(steps, [], 'gutters that step a few centimetres');
});

/** Stepped corner stones, by file. The Nassaukade had them on eight houses whose photos show a smooth or banded strip (David, 28 December 2026): `strips` in line.ts draws that one. Add to the count only after seeing the steps on a photo. */
test('stepped corner stones only where a photo shows them', () => {
  const dir = new URL('./designs/', import.meta.url), seen: Record<string, number> = {};
  for (const f of fs.readdirSync(dir)) { const n = fs.readFileSync(new URL(f, dir), 'utf8').match(/\b(quoins|flatQuoins)\(/g)?.length; if (n) seen[f] = n; }
  assert.deepEqual(seen, {'nassaukade.ts': 2, 'vondelstraat.ts': 1, 'weteringschans.ts': 3}, 'does the photo show steps, or one smooth strip?');
});
