/**
 * P.C. Hooftstraat named regressions (lane pch-20261217), pinned on the compiled houses and chunk:
 *  - 39a05e65 / 3bf229b3 Cartier 142 (163305) and 127-129 (166614, 236705), 64515296 Dolce & Gabbana 123 (235986),
 *    12e1715a Isabel Marant 114 (236042) and IRO 116 (236029): with `continuity.shopRooms` every display pane is a 3D
 *    room (back wall >= 2 m deep, props), seen from the street through the opening: no wall in front of it;
 *  - 64515296 / 12e1715a: no wall shows over or beside a shop door (the pui closes round it: shopfront.doorPui, set
 *    face-wide by continuity.shopRooms; absent, the house fits as before);
 *  - 428d7b28 Balenciaga 99 (158770, returns.partSpan): its Van Baerlestraat-side return draws upper windows though a low wing stands
 *    behind the main block on the same flank.
 *   node --import tsx --test src/canalRecall/blockFace/shopRooms.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as T from 'three';
import {compileBuilding} from '../buildingRecipe/compile.ts';
import {validateIntent, type CanalHouseIntent} from '../buildingRecipe/intent.ts';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {addShopRooms, separateRoomFaces, shopRoomArchetype, shopRoomTris, shopRoomLook, SHOP_PANE} from './shopRooms.ts';
import {longestRun} from './returnGrid.ts';
import {groupToBuckets, recipeSlotFor} from '../streetChunks/soup.ts';
import {isInteriorMaterial} from '../landmarks/geometryAudit.ts';
import {houseIntents, type BlockFaceIntent} from './intent.ts';

const FACES = 'scripts/block-face/faces';
const read = (face: string, f: string) => JSON.parse(fs.readFileSync(path.join(FACES, face, f), 'utf8'));

function house(face: string, pand6: string) {
  const h = read(face, 'intent.json').houses.find((x: {pandId: string}) => x.pandId.endsWith(pand6));
  const facts: BuildingFacts = read(face, `pands/${h.pandId}/facts.json`);
  // As the face compiles it: `continuity.shopRooms` sets every shopfront's doorPui (houseIntents).
  const face0 = read(face, 'intent.json') as BlockFaceIntent, intent = houseIntents(face0).find(x => x.pandId === h.pandId)!;
  return {h, intent, facts, built: compileBuilding(intent, facts), sf: intent.fronts[0].shopfront!};
}
const front0 = (g: T.Object3D) => { let f: T.Object3D | undefined; g.traverse(o => { if (o.name === 'elevation/front0') f = o; }); return f!; };
/** The first thing a ray from the street (facade-local x, y, 5 m out) meets, looking square at the front. */
function firstHit(g: T.Group, x: number, y: number) {
  g.updateMatrixWorld(true);
  const f = front0(g), ray = new T.Raycaster(new T.Vector3(x, y, 5).applyMatrix4(f.matrixWorld), new T.Vector3(0, 0, -1).transformDirection(f.matrixWorld));
  return ray.intersectObject(g, true)[0];
}

test('archetypes from the strip read: jewellers, boutiques, vacant', () => {
  assert.equal(shopRoomArchetype({category: 'shop=jewelry'}), 'jeweller');
  assert.equal(shopRoomArchetype({category: 'shop=watches'}), 'jeweller');
  assert.equal(shopRoomArchetype({category: 'shop=clothes'}), 'boutique');
  assert.equal(shopRoomArchetype({category: 'shop=shoes'}), 'shoes');
  assert.equal(shopRoomArchetype({category: 'shop=vacant', use: 'vacant'}), 'vacant');
  assert.equal(shopRoomArchetype({category: 'shop=clothes', use: 'vacant'}), 'vacant');
});

const NAMED: [string, string, string][] = [
  ['hooft-114-142', '163305', 'Cartier 142 (39a05e65)'],
  ['hooft-111-133', '166614', 'Cartier 127 (3bf229b3)'],
  ['hooft-111-133', '236705', 'Cartier 129 (3bf229b3)'],
  ['hooft-111-133', '235986', 'Dolce & Gabbana 123 (64515296)'],
  ['hooft-114-142', '236042', 'Isabel Marant 114 (12e1715a)'],
  ['hooft-114-142', '236029', 'IRO 116 (12e1715a)'],
];

for (const [face, pand6, what] of NAMED) test(`${what}: every display pane is a 3D room seen through an open front`, () => {
  const {h, built, sf} = house(face, pand6);
  const panes: T.Box3[] = [];
  built.group.traverse(o => { if (o instanceof T.Mesh && SHOP_PANE.test(o.name)) { o.geometry.computeBoundingBox(); panes.push(o.geometry.boundingBox!.clone()); } });
  assert.ok(panes.length >= 1, 'the shop has display glass');
  const r = addShopRooms(built.group, {category: h.groundFloor?.category, use: h.groundFloor?.use, name: sf.name, display: sf.display, seed: `t:${pand6}`, pandId: h.pandId});
  assert.equal(r.rooms.length, panes.length);
  let left = 0, roomDepth = 0, roomTris = 0;
  built.group.traverse(o => {
    if (!(o instanceof T.Mesh)) return;
    if (SHOP_PANE.test(o.name)) left++;
    if (/\/room$/.test(o.name)) { o.geometry.computeBoundingBox(); roomDepth = Math.max(roomDepth, -o.geometry.boundingBox!.min.z); roomTris += o.geometry.getAttribute('position').count / 3; }
  });
  assert.equal(left, 0, 'no flat pane left');
  assert.ok(roomDepth >= 2, `a room with depth (${roomDepth} m)`);
  // A room is more than its shell: props stand in it (a boutique's rails, a jeweller's cases).
  assert.ok(roomTris > 12 * panes.length + 40, `props in the room (${roomTris} tris)`);
  // Through the middle of each opening, from the street, the ray meets the room, never a wall in front of it.
  for (const b of panes) for (const [u, v] of [[0.5, 0.5], [0.2, 0.3], [0.8, 0.7]]) {
    const x = b.min.x + (b.max.x - b.min.x) * u, y = b.min.y + (b.max.y - b.min.y) * v, hit = firstHit(built.group, x, y);
    assert.ok(hit, `something at ${x.toFixed(2)},${y.toFixed(2)}`);
    assert.notEqual(hit.object.userData.surface, 'wall', `${what}: wall ${hit.object.name} in the opening at ${x.toFixed(2)},${y.toFixed(2)}`);
  }
});

test('Dolce & Gabbana 123 and Isabel Marant 114 (64515296, 12e1715a): the pui closes over and beside the shop door', () => {
  for (const [face, pand6] of [['hooft-111-133', '235986'], ['hooft-114-142', '236042']]) {
    const {built} = house(face, pand6);
    let door: T.Box3 | undefined, head = 0;
    built.group.traverse(o => { if (o instanceof T.Mesh && o.name === 'opening/shop-door/frame') { o.geometry.computeBoundingBox(); door = o.geometry.boundingBox!.clone(); } });
    let glassTop = 0;
    built.group.traverse(o => { if (o instanceof T.Mesh && /^opening\/shop-\d+\/frame$/.test(o.name)) { o.geometry.computeBoundingBox(); glassTop = Math.max(glassTop, o.geometry.boundingBox!.max.y); } });
    assert.ok(door && glassTop > door.max.y + 0.5, 'the door is lower than the glass');
    const mid = (door!.min.x + door!.max.x) / 2;
    for (const y of [door!.max.y + 0.05, (door!.max.y + glassTop) / 2, glassTop - 0.05]) {
      const hit = firstHit(built.group, mid, y);
      assert.equal(hit.object.userData.surface, 'shop', `${pand6}: over the door at ${y.toFixed(2)} m: ${hit.object.name}`); head++;
    }
    for (const x of [door!.min.x - 0.04, door!.max.x + 0.04]) for (const y of [1.0, door!.max.y - 0.1]) {
      const hit = firstHit(built.group, x, y);
      assert.notEqual(hit.object.userData.surface, 'wall', `${pand6}: beside the door at ${x.toFixed(2)},${y}: ${hit.object.name}`);
    }
    assert.equal(head, 3);
  }
});

test('room faces of different colours never lie coplanar (no z-fight from the street)', () => {
  const tris = shopRoomTris('boutique', 0, 4, 0.2, 4, 'z', shopRoomLook('boutique', 1, '#f0c070'), 0.05);
  assert.ok(tris.length > 100);
  const sep = separateRoomFaces(tris);
  assert.deepEqual(separateRoomFaces(sep).map(t => t.p), sep.map(t => t.p), 'separation is stable');
});

test('longestRun', () => {
  assert.deepEqual(longestRun([false, true, true, false, true]), [1, 2]);
  assert.deepEqual(longestRun([true, true, true]), [0, 2]);
  assert.equal(longestRun([false, false]), null);
});

test('Balenciaga 99 (428d7b28): the Van Baerlestraat-side return of the main block draws upper windows past the low wing', async () => {
  const {compileBlockFace} = await import('./compile.ts');
  const {validateBlockFace} = await import('./intent.ts');
  const {fileTypeLoader} = await import('./typeLibrary.ts');
  const face = validateBlockFace(read('hooft-67-99', 'intent.json'), read('hooft-67-99', 'discovery.json').members, fileTypeLoader());
  // The last two houses keep the compile quick: Loewe 97 and Balenciaga 99, the corner. Without its photo read (`upper`), which
  // places the real openings from wall-windows.json instead of a grid.
  const small = {...face, houses: face.houses.slice(-2).map(h => ({...h, ...(h.returns ? {returns: {...h.returns, upper: undefined}} : {})})), continuity: {...face.continuity, corniceGroups: [], measuredEaves: [], crownFromPhoto: [], canopy: [], streetLevelPands: undefined, shopRooms: undefined}};
  const facts = new Map(small.houses.map(h => [h.pandId, read('hooft-67-99', `pands/${h.pandId}/facts.json`)]));
  const r = await compileBlockFace(small as any, facts, 'face-t', {roofSource: 'survey'});
  const ret = r.returns?.find(x => x.pandId === '0363100012158770');
  const edge = ret?.edges.find(e => e.facesDeg > 200 && e.facesDeg < 290 && e.lengthM > 15);
  assert.ok(edge, JSON.stringify(ret?.edges));
  assert.equal(edge.skipped, undefined, `skipped ${edge.skipped}`);
  assert.ok(edge.windows > 0 && edge.storeys >= 2, JSON.stringify(edge));
  // Opt-in: without the house's returns.partSpan the same return stays 'no-storey' (every other face byte-identical).
  const bare = {...small, houses: small.houses.map(h => ({...h, returns: undefined}))};
  const r0 = await compileBlockFace(bare as any, facts, 'face-t', {roofSource: 'survey'});
  const e0 = r0.returns?.find(x => x.pandId === '0363100012158770')?.edges.find(e => e.facesDeg > 200 && e.facesDeg < 290 && e.lengthM > 15);
  assert.equal(e0?.skipped, 'no-storey');
});

test('a shop room bakes to its own paint material, which the geometry audit reads as an interior, not a wall', () => {
  const g = new T.Group(), facade = new T.Group();
  facade.name = 'elevation/front0'; g.add(facade);
  const pane = new T.Mesh(new T.PlaneGeometry(2, 2.4).translate(1.5, 1.6, 0.06), new T.MeshStandardMaterial({color: '#d8c8a0'}));
  pane.name = 'opening/shop-0/pane'; pane.userData = {surface: 'glass'}; facade.add(pane);
  const wall = new T.Mesh(new T.PlaneGeometry(4, 4).translate(2, 2, 0), new T.MeshStandardMaterial({color: '#806050'}));
  wall.name = 'shell/0'; wall.userData = {surface: 'wall'}; facade.add(wall);
  const r = addShopRooms(g, {category: 'shop', use: 'clothes', name: 'X', display: '#d8c8a0', seed: 's', pandId: 'p'});
  assert.equal(r.rooms.length, 1);
  const intent = {roof: {material: 'tile'}, palette: {wallMaterial: 'brick'}} as unknown as CanalHouseIntent;
  const buckets = groupToBuckets(g, new T.Matrix4(), recipeSlotFor(intent));
  const rooms = [...buckets.values()].filter(b => b.surface === 'shopRoom');
  assert.ok(rooms.length > 0 && rooms.every(b => b.slot === 'paint' && b.key.endsWith('_room') && isInteriorMaterial({name: b.key})), 'rooms are <hex>_paint_room');
  assert.ok([...buckets.values()].filter(b => b.surface !== 'shopRoom').every(b => !isInteriorMaterial({name: b.key})), 'nothing else is');
});

test('doorPui is opt-in: without it the shop door has no head panel or jambs (fit-golden stays byte-identical)', () => {
  const {intent, facts} = house('hooft-111-133', '235986');
  assert.equal(intent.fronts[0].shopfront!.doorPui, true, 'continuity.shopRooms sets it');
  const off = validateIntent({...intent, fronts: intent.fronts.map(f => ({...f, shopfront: f.shopfront && {...f.shopfront, doorPui: undefined}}))} as CanalHouseIntent);
  const names: string[] = [];
  compileBuilding(off, facts).group.traverse(o => { names.push(o.name); });
  assert.ok(!names.some(n => /shop-door-(head|jamb)/.test(n)), names.filter(n => /shop-door/.test(n)).join(', '));
});
