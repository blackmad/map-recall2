import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { outlineFiles } from '../../../scripts/landmarks/build-outlines';
import { MANUAL_LANDMARKS } from './manualModels';
import { ORDINARY_BUILDINGS } from './ordinaryModels';
import { Outlines, OUTLINES_DIR, outlineSquare } from './outlines';

const DIR = `public/canal-drive/${OUTLINES_DIR}`;
const settle = () => new Promise(r => setTimeout(r, 0));
const spec = (id: string) => ({ id, footprint: { centre: [4.9, 52.37] } });

test('the committed files are what the catalogues say (npm run build:canal-landmark-outlines)', () => {
  const files = outlineFiles();
  assert.deepEqual(fs.readdirSync(DIR).sort(), [...files.keys()].sort());
  for (const [name, text] of files) assert.equal(fs.readFileSync(`${DIR}/${name}`, 'utf8'), text, name);
});

test('every building that is drawn finds the outline its catalogue gives it, to a centimetre', async () => {
  const all = [...MANUAL_LANDMARKS, ...ORDINARY_BUILDINGS], had = all.filter(s => s.buildingFootprint?.type);
  const outlines = new Outlines(async path => JSON.parse(fs.readFileSync(`public/canal-drive/${path}`, 'utf8')));
  const lean = had.map(({ buildingFootprint: _, ...s }) => s);
  for (const s of lean) outlines.want(s);
  await settle(); await settle();
  assert.ok(had.length > 1900);
  for (const [i, s] of lean.entries()) {
    const got = outlines.of(s), a = JSON.stringify(got?.coordinates).match(/-?[\d.]+(e-?\d+)?/g)!, b = JSON.stringify(had[i].buildingFootprint!.coordinates).match(/-?[\d.]+(e-?\d+)?/g)!;
    assert.equal(got?.type, had[i].buildingFootprint!.type, s.id);
    assert.equal(a.length, b.length, s.id);
    assert.ok(a.every((v, k) => Math.abs(+v - +b[k]) <= 0.51e-7), s.id);
  }
});

test('one fetch a square, none for a building that carries its outline, three tries when it fails', async () => {
  let asked = 0;
  const outline = { type: 'Polygon' as const, coordinates: [] };
  const good = new Outlines(async () => { asked++; return { a: outline }; });
  assert.equal(good.of(spec('a')), undefined);
  good.want(spec('b')); await settle();
  assert.equal(good.of(spec('a')), outline);
  assert.equal(good.of(spec('b')), undefined);
  assert.equal(good.of({ ...spec('c'), buildingFootprint: outline }), outline);
  assert.equal(asked, 1);
  let tries = 0;
  const bad = new Outlines(async () => { tries++; throw new Error('offline'); });
  for (let i = 0; i < 6; i++) { bad.want(spec('a')); await settle(); }
  assert.equal(tries, 3);
  assert.equal(outlineSquare({ id: 'x' }), null);
});
