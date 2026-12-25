import test from 'node:test';
import assert from 'node:assert/strict';
import SET from './office-fronts.json' with { type: 'json' };
import TABLE from '../../../public/data/extracts/amsterdam/industrial-buildings.json' with { type: 'json' };
import { WALLS, frontOf, officeFront } from './officeFronts.ts';
import { BAY_ENTRIES } from '../bayLook.ts';
import { ORIGIN, meshBuildingFor, type Feature } from '../threeBuildingFeatures.ts';

const FRONTS = (SET as { fronts: Record<string, string> }).fronts, KINDS = (TABLE as { ids: Record<string, string> }).ids;
const block = (id: string): Feature => {
  const { lng, lat } = ORIGIN, dx = 40 / 68000, dy = 18 / 111320;
  return { type: 'Feature', properties: { id: `NL.IMBAG.Pand.${id}`, constructionYear: 1985, height: 16, minHeight: 0, facade: 'x', facadeStyle: 'postwar', industrial: KINDS[`NL.IMBAG.Pand.${id}`], buildingType: 'office' },
    geometry: { type: 'Polygon', coordinates: [[[lng, lat], [lng + dx, lat], [lng + dx, lat + dy], [lng, lat + dy], [lng, lat]]] } } as Feature;
};
/** The first building of a kind read as this code. */
const find = (kind: string, code: string) => Object.keys(FRONTS).find(k => FRONTS[k] === code && KINDS[`NL.IMBAG.Pand.${k}`] === kind)!;
const flag = globalThis as { __canalRecallOfficeFronts?: boolean };

test('every reading is a code, for an office, a shed, a workshop or a shed that is really a greenhouse', () => {
  for (const [id, code] of Object.entries(FRONTS)) {
    assert.ok(frontOf(code), `${id}: ${code}`);
    // 25 sheds read from the street turned out to be greenhouses from above; those stay glass and leave the reading unused.
    assert.ok(['office', 'shed', 'works', 'greenhouse'].includes(KINDS[`NL.IMBAG.Pand.${id}`]), id);
  }
});

test('the David Ricardostraat office is sand stone with separate windows, and its colour is not refitted as brick', () => {
  const b = meshBuildingFor(block('0363100012102977'), 'photo')!;
  assert.equal(officeFront('NL.IMBAG.Pand.0363100012102977')?.wall, WALLS.C.hex);
  assert.equal(b.wallHex.toLowerCase(), WALLS.C.hex);
  assert.ok(b.layers && !b.bare);
});

test('a hall with hardly a window is drawn as one in the colour that was read; the flag puts the office back', () => {
  const id = find('office', 'Nb');
  const hall = meshBuildingFor(block(id), 'photo')!;
  assert.ok(hall.bare && hall.industrial?.kind === 'shed');
  assert.equal(hall.wallHex.toLowerCase(), WALLS.N.hex);
  flag.__canalRecallOfficeFronts = false;
  try { assert.ok(!meshBuildingFor(block(id), 'photo')!.bare); } finally { delete flag.__canalRecallOfficeFronts; }
});

test('a shed draws in the panel colour that was read, a brick garage in brick', () => {
  const panel = meshBuildingFor(block(find('shed', 'Sb')), 'photo')!, brick = meshBuildingFor(block(find('shed', 'Bb')), 'photo')!;
  assert.ok(panel.bare && brick.bare && panel.industrial?.kind === 'shed' && brick.industrial?.kind === 'shed');
  assert.equal(panel.wallHex.toLowerCase(), WALLS.S.hex);
  assert.notEqual(brick.plainLayer, panel.plainLayer);
  assert.equal(BAY_ENTRIES.find(e => e.layer === brick.plainLayer)?.kind, 'plain');
  assert.ok(brick.industrial!.wallCellM > panel.industrial!.wallCellM, 'courses, not ribs');
});

test('a shed with rows of windows keeps them; the flag puts the metal shed back', () => {
  for (const kind of ['shed', 'works']) {
    const id = find(kind, 'Gr'), b = meshBuildingFor(block(id), 'photo')!;
    assert.ok(b.layers && !b.bare && !b.industrial, kind);
    flag.__canalRecallOfficeFronts = false;
    try { assert.ok(meshBuildingFor(block(id), 'photo')!.bare); } finally { delete flag.__canalRecallOfficeFronts; }
  }
});
