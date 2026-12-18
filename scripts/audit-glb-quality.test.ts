import assert from 'node:assert/strict';
import {test} from 'node:test';
import {argValue, failNewExportBlankWalls, flatnessWarning, missingIds} from './audit-glb-quality.ts';

test('argValue reads --id=x and --id x alike', () => {
  assert.equal(argValue(['node', 's', '--id=de-mirandabad'], 'id'), 'de-mirandabad');
  assert.equal(argValue(['node', 's', '--id', 'de-mirandabad'], 'id'), 'de-mirandabad');
  assert.equal(argValue(['node', 's', '--quiet'], 'id'), undefined);
});
test('argValue throws on a valued option without its value (no silent every-model run)', () => {
  assert.throws(() => argValue(['node', 's', '--id'], 'id'), /needs a value/);
  assert.throws(() => argValue(['node', 's', '--id', '--quiet'], 'id'), /needs a value/);
});
test('missingIds names ids with no GLB', () => {
  assert.deepEqual(missingIds(['a', 'b'], [{id: 'a'}]), ['b']);
  assert.deepEqual(missingIds([], []), []);
});
test('flatnessWarning flags low triangle density and sticker glazing on non-tiny buildings', () => {
  const box = {min: [0, 0, 0] as [number, number, number], max: [20, 10, 20] as [number, number, number]}; // 800 m2 wallBoxArea
  assert.match(flatnessWarning({triangles: 200, bounds: box}) ?? '', /low triangle density/);
  assert.equal(flatnessWarning({triangles: 2000, bounds: box}), undefined);
  const stickerSlots = {coverage: 1, slottedArea: 100, inferredArea: 0, totalArea: 100, materials: [
    {name: 'brick', slot: 'brick', share: 0.85, area: 85, exempt: false, inferred: false},
    {name: 'glass', slot: 'glass', share: 0.14, area: 14, exempt: false, inferred: false},
    {name: 'frame', slot: 'frame', share: 0.01, area: 1, exempt: false, inferred: false},
  ]};
  assert.match(flatnessWarning({triangles: 2000, bounds: box}, stickerSlots) ?? '', /sticker-style glazing/);
});

test('flatnessWarning: 1.5 tris/m2 is the flat line (0.5 caught 1 of 26 low-poly landmarks)', () => {
  const box = {min: [0, 0, 0] as [number, number, number], max: [20, 10, 20] as [number, number, number]}; // 800 m2
  assert.match(flatnessWarning({triangles: 1100, bounds: box}) ?? '', /low triangle density \(1\.38/);
  assert.equal(flatnessWarning({triangles: 1300, bounds: box}), undefined);
});
test('failNewExportBlankWalls: a new export fails an undeclared blank wall over 100 m2; older exports keep the warning', () => {
  const blank = (a: number) => ({kind: 'blank-wall', severity: 'warn' as const, message: `blank wall facing 233 deg (SW): ${a} m2 (40.0 x 6.0 m), openings 0.0% - no windows`});
  const make = () => ({pass: true, findings: [blank(240), blank(80), {kind: 'zfight', severity: 'warn' as const, message: 'x'}]});
  const fresh = make();
  assert.equal(failNewExportBlankWalls(fresh, undefined), 1);
  assert.equal(fresh.pass, false);
  assert.deepEqual(fresh.findings.map(f => f.severity), ['fail', 'warn', 'warn']);
  const today = make();
  assert.equal(failNewExportBlankWalls(today, '2026-12-19T10:00:00+01:00'), 1);
  const old = make();
  assert.equal(failNewExportBlankWalls(old, '2026-12-13T10:00:00+01:00'), 0);
  assert.equal(old.pass, true);
  assert.ok(old.findings.every(f => f.severity === 'warn'));
});
