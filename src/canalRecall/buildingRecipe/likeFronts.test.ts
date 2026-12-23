/**
 * Walls nobody described on a large building (likeFronts.ts, building triage 2026-12-22): they take the facade of the
 * nearest described front of about their height, never the generic grid of small square windows.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import type {Panel} from '../blockBuilding/panels.ts';
import type {LargeBuildingIntent, LargeWallIntent} from './intent.ts';
import {MIN_LIGHT_M, panelRuns, runBayAxes, runLights} from '../blockBuilding/curve.ts';
import {frontFor, likeFrontsIntent, likeKind, paintedWindow, repeatedFacade, wallChains, type FrontPanel} from './likeFronts.ts';

/** A straight wall from a to b (plan x, z), outer side to the right of its run, `h` metres tall. */
function wall(index: number, a: [number, number], b: [number, number], h: number, over: Partial<Panel> = {}): Panel {
  const w = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / w, 0, (b[1] - a[1]) / w];
  return {index, next: -1, prev: -1, o: [a[0], 0, a[1]], r, n: [-r[2], 0, r[0]], uMin: 0, uMax: w, vMin: 0, vMax: h, partyH: 0, polys: [], walls: [index], ...over} as unknown as Panel;
}
const listed = (panel: Panel, group: number): FrontPanel => ({panel, group, surfaces: [panel.index]});
const intent = (walls: Partial<LargeWallIntent>[], over: Partial<LargeBuildingIntent> = {}) =>
  ({palette: {brick: '#806050', frame: '#eeeeee', door: '#222222'}, walls: walls.map((w, i) => ({wallSurfaces: [i], system: 'brick-bay-grid', ...w})), otherWalls: 'like-fronts', ...over}) as unknown as LargeBuildingIntent;
const fit = (index: number, storey = 3) => ({index, pitchM: 4, storeyHeightsM: [storey + 0.5, storey, storey]});

test('a tower side follows the tower front, not the low wing it touches', () => {
  const tower = wall(0, [0, 0], [20, 0], 40), wing = wall(1, [30, 0], [50, 0], 8), side = wall(2, [30, 0], [30, -15], 40);
  assert.equal(frontFor([side], [listed(tower, 0), listed(wing, 1)], new Set([0, 1])), 0);
  assert.equal(frontFor([side], [listed(tower, 0), listed(wing, 1)], new Set([1])), 1, 'only fronts with windows count');
  assert.equal(frontFor([side], [], new Set([0])), null);
});

test('party walls, narrow returns and roof boxes stay plain; a wall no street sees is painted', () => {
  assert.equal(likeKind(wall(0, [0, 0], [10, 0], 12), false), 'windows');
  assert.equal(likeKind(wall(0, [0, 0], [10, 0], 12), true), 'painted');
  assert.equal(likeKind(wall(0, [0, 0], [10, 0], 12, {partyH: 9}), false), 'plain');
  assert.equal(likeKind(wall(0, [0, 0], [1.2, 0], 12), false), 'plain');
  assert.equal(likeKind(wall(0, [0, 0], [6, 0], 15, {vMin: 12}), false), 'plain', 'a lift box on the roof');
  assert.equal(likeKind(wall(0, [0, 0], [1.2, 0], 12), false, 14), 'windows', 'a narrow facet of a long bent wall (Nieuwe Achtergracht 253754)');
});

test('facets of one bent wall are one wall, a corner starts another', () => {
  const a = wall(0, [0, 0], [5, 0], 12, {next: 1}), b = wall(1, [5, 0], [9.8, 1.4], 12, {next: 2}), c = wall(2, [9.8, 1.4], [9.8, 12], 12);
  assert.deepEqual(wallChains([listed(a, -1), listed(b, -1), listed(c, -1)]).map(l => l.map(f => f.panel.index)), [[0, 1], [2]]);
});

test('the copy keeps what repeats and leaves the one-off features at the photographed place', () => {
  const copy = repeatedFacade({wallSurfaces: [1], system: 'plinth-shopfronts', windows: 'cross', storeys: 5, blankStoreys: [0], entrance: true, signage: {text: 'OBA'}} as unknown as LargeWallIntent);
  assert.deepEqual(copy, {system: 'brick-bay-grid', windows: 'cross'});
  assert.deepEqual(repeatedFacade({wallSurfaces: [1], system: 'brick-bay-grid', storeys: 3, blankStoreys: [1, 2]} as unknown as LargeWallIntent).blankStoreys, [1, 2], 'a sheet hall is windowless all round');
});

test('copied walls are measured when their front is, and painted ones carry the front window', () => {
  const panels = [listed(wall(0, [0, 0], [20, 0], 12), 0), listed(wall(1, [20, 0], [20, -12], 12), -1), listed(wall(2, [20, -12], [0, -12], 12), -1)];
  const {intent: out, painted, added} = likeFrontsIntent(intent([{windowShape: {w: 0.5, h: 0.6, sill: 0.2}, palette: {brick: '#705040'}}], {courtyardWalls: [2], measured: {date: '2026-12-22', groups: [0]}}), panels, [fit(0)]);
  assert.equal(out.walls.length, 3);
  assert.deepEqual(out.measured!.groups, [0, 1, 2], 'an unmeasured copy would be shifted to the city palette beside its measured front');
  assert.equal(out.walls[1].palette!.brick, '#705040');
  assert.equal(out.walls[1].baysPerStorey, 3);
  assert.equal(out.walls[2].system, 'blank');
  assert.deepEqual([...painted.keys()], [2]);
  assert.deepEqual(painted.get(2), paintedWindow(out.walls[0], fit(0)));
  assert.equal(added.length, 2);
});

test('a front of one 19 m storey is no example, and a hall without windows gives none', () => {
  const penthouse = wall(1, [0, 1], [20, 1], 12), side = wall(2, [20, 0], [20, -12], 12);
  const two = likeFrontsIntent(intent([{}, {system: 'ribbon-windows'}]), [listed(wall(0, [0, 40], [20, 40], 12), 0), listed(penthouse, 1), listed(side, -1)], [fit(0), {index: 1, pitchM: 3, storeyHeightsM: [19]}]);
  assert.deepEqual(two.added.map(a => a.front), [0]);
  const hall = likeFrontsIntent(intent([{system: 'blank'}]), [listed(wall(0, [0, 0], [20, 0], 9), 0), listed(side, -1)], [fit(0)]);
  assert.equal(hall.added.length, 0);
  assert.equal(hall.intent.walls[1].system, 'blank');
});

/** Installed large buildings whose undescribed walls still show the generic grid of small square windows (pand-094874 and
 * pand-137174 have no recipe in the repository to rebuild from). May only fall. */
const DEFAULT_GRID_CEILING = 2;
test('no installed large building shows the generic window grid on walls nobody described', () => {
  const models = JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/catalogue.json', 'utf8')).models as {source?: string; recipe: {id: string}}[];
  const left = models.filter(m => m.source === 'building-recipes-large').map(m => m.recipe.id).filter(id => {
    const file = `scripts/building-recipes/houses/${id}/intent.json`;
    if (!fs.existsSync(file)) return true;
    const i = JSON.parse(fs.readFileSync(file, 'utf8')) as LargeBuildingIntent;
    return !i.blankWalls && [undefined, 'blank', 'brick-bay-grid', 'window-grid'].includes(i.otherWalls);
  });
  assert.ok(left.length <= DEFAULT_GRID_CEILING, `${left.length} with the generic grid: ${left.join(', ')}. Run scripts/building-recipes/courtyard-walls.ts --house=<id> --write and reinstall.`);
});

test('windows run round a bend in slices narrower than a window (Celebesstraat 104501)', () => {
  // eight 1.6 m facets of a quarter circle: 12.8 m, 3.2 m bays, 1.8 m windows that no single facet can hold
  const pts = Array.from({length: 9}, (_, i): [number, number] => { const a = i * 7 * Math.PI / 180, r = 1.6 / (2 * Math.sin(3.5 * Math.PI / 180)); return [r * Math.sin(a), r * (1 - Math.cos(a))]; });
  const panels = pts.slice(0, -1).map((p, i) => ({...wall(i, p, pts[i + 1], 12), prev: i - 1, next: i < 7 ? i + 1 : -1}));
  const [run] = panelRuns(panels, () => true);
  assert.equal([...runBayAxes(panels, run, 4, 0.9, 0.12).values()].flat().length, 0);
  const lights = runLights(panels, run, 4, 0.9);
  assert.ok(lights.size >= 4, `${lights.size} lights`);
  for (const [i, {centre, widthM}] of lights) assert.ok(widthM >= MIN_LIGHT_M && centre - widthM / 2 >= 0.079 && centre + widthM / 2 <= panels[i].uMax - panels[i].uMin - 0.079);
});
