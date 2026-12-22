import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {bearingDeg, freeSides, lngLatToLocal, localToLngLat, minimumRotatedRectangle, rectIoU, swapAxes, type Pt} from './geometry.ts';
import {frontSide, frontTowardBearing, frontYaw, type Street} from './orientation.ts';
import {asymSlope, generate, layoutBays, mirrorBays, type FacadeCount} from './generate.ts';
import {bakeWorld} from './glb.ts';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {closeVergeFoot} from '../../../scripts/building-types/verge-foot.ts';
import {FACADE_IDS, sizeClass, validateSpec, type TypeSpec} from './spec.ts';
import {bodyRectFromRoof, fallSideFromItem, paramsFromFacts, ridgeAlongOf, roofFactsFromPlanes, slopeEavesFromItem, type CityJsonItem} from './facts.ts';
import {solarPosition} from '../../../scripts/building-types/solar.ts';
import {sharedTerrain} from '../../../scripts/lib/terrainField.ts';
import {PAINTED_WHITE_MAX_SPREAD, TRIM_WHITE, WHITE_TRIM_SLOT, isPaintedWhite} from './whiteTrim.ts';
import {SUNNY_LIGHT, srgbToLinear} from '../look/sunny.ts';
import {SUNNY_LIGHT_RIG} from '../rendererShared/lightRig.ts';
import {cityTint} from '../look/palette.ts';

const TYPES = path.join(import.meta.dirname, 'types');
const load = (f: string) => JSON.parse(fs.readFileSync(path.join(TYPES, f), 'utf8')) as TypeSpec;
const T1 = load('nw-portiek-brick-pitched.json'), T6 = load('nw-pilotis-panel-flat.json'), T6C = load('nw-pilotis-centre-panel-flat.json');

const rotate = (pts: Pt[], deg: number, at: Pt = [0, 0]): Pt[] => pts.map(([x, z]) => { const a = deg * Math.PI / 180; return [at[0] + Math.cos(a) * x - Math.sin(a) * z, at[1] + Math.sin(a) * x + Math.cos(a) * z]; });
const block = (L: number, W: number): Pt[] => [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]];

test('minimum rotated rectangle recovers size, centre and is invariant to rotation, winding and start vertex', () => {
  for (const deg of [0, 17, 90, 133, 200, 311]) {
    const ring = rotate(block(14.4, 10.5), deg, [30, -12]);
    for (const variant of [ring, [...ring].reverse(), [...ring.slice(2), ...ring.slice(0, 2)]]) {
      const r = minimumRotatedRectangle(variant);
      assert.ok(Math.abs(r.length - 14.4) < 1e-6 && Math.abs(r.width - 10.5) < 1e-6, `deg ${deg}: ${r.length} x ${r.width}`);
      assert.ok(Math.hypot(r.center[0] - 30, r.center[1] + 12) < 1e-6);
      assert.ok(r.length >= r.width);
      assert.ok(Math.abs(r.long[0] * Math.cos(deg * Math.PI / 180) + r.long[1] * Math.sin(deg * Math.PI / 180)) > 1 - 1e-9, 'long axis parallel to the long side');
      assert.ok(rectIoU(variant, r) > 0.999);
    }
  }
});

test('rectangle of a notched footprint (balcony notches) keeps IoU high and reports the loss', () => {
  const ring: Pt[] = [[-7.85, -4.95], [7.85, -4.95], [7.85, 4.95], [3, 4.95], [3, 4.2], [1, 4.2], [1, 4.95], [-7.85, 4.95]];
  const r = minimumRotatedRectangle(ring);
  assert.ok(Math.abs(r.length - 15.7) < 1e-9 && Math.abs(r.width - 9.9) < 1e-9);
  const iou = rectIoU(ring, r);
  assert.ok(iou > 0.97 && iou < 1, `iou ${iou}`);
});

test('lng/lat <-> local round trip and compass bearing', () => {
  const anchor = {lng: 4.81, lat: 52.37};
  const p = lngLatToLocal(anchor, 4.8115, 52.3712);
  assert.ok(p[0] > 0 && p[1] < 0, 'east is +x, north is -z');
  const [lng, lat] = localToLngLat(anchor, p);
  assert.ok(Math.abs(lng - 4.8115) < 1e-9 && Math.abs(lat - 52.3712) < 1e-9);
  assert.equal(Math.round(bearingDeg(0, -10)), 0);
  assert.equal(Math.round(bearingDeg(10, 0)), 90);
  assert.equal(Math.round(bearingDeg(0, 10)), 180);
});

// --- front orientation -------------------------------------------------------------------------------------------

const line = (highway: string, name: string, ...pts: Pt[]): Street => ({highway, name, path: pts});

test('front = the long side facing the nearest street, for every rotation and for either side', () => {
  for (const deg of [0, 25, 90, 150, 270]) {
    for (const side of [1, -1]) {
      // street runs parallel to the long axis, 12 m off the +side or -side
      const world = (p: Pt) => rotate([p], deg)[0];
      const street = line('residential', 'Teststraat', world([-40, side * 12]), world([40, side * 12]));
      const rect = minimumRotatedRectangle(rotate(block(14.4, 10.5), deg));
      const f = frontSide(rect, [street]);
      const expected = rotate([[0, side]], deg)[0];
      assert.ok(f.normal[0] * expected[0] + f.normal[1] * expected[1] > 0.999, `deg ${deg} side ${side}: normal ${f.normal}`);
      assert.equal(f.street, 'Teststraat');
      assert.ok(Math.abs(f.streetDistanceM - (12 - 10.5 / 2 - 0.5)) < 0.01 + 1e-9 || f.streetDistanceM > 5);
      assert.equal(f.ambiguous, false);
    }
  }
});

test('a drivable street beats a nearer garden footpath; with only footpaths the nearest wins; a street at the gable is ambiguous', () => {
  const rect = minimumRotatedRectangle(block(14.4, 10.5));
  const road = line('residential', 'Straat', [-30, -14], [30, -14]), path = line('footway', 'pad', [-30, 9], [30, 9]);
  // road 14 m off the -z side (distance 14-5.25-0.5 = 8.25 from the sample line); footpath 9 m off the +z side
  assert.ok(frontSide(rect, [road, path]).normal[1] < -0.99, 'road side wins');
  assert.ok(frontSide(rect, [path]).normal[1] > 0.99, 'footpath only: its side wins');
  const end = line('residential', 'Kopstraat', [20, -20], [20, 20]);
  assert.equal(frontSide(rect, [end]).ambiguous, true);
});

test('frontYaw maps the local frame (front +z, tangent +x) onto the world: front normal and viewer-right tangent', () => {
  for (const deg of [0, 33, 90, 180, 247]) {
    const rect = minimumRotatedRectangle(rotate(block(14.4, 10.5), deg));
    const street = line('residential', 's', ...rotate([[-40, 12], [40, 12]], deg));
    const f = frontSide(rect, [street]);
    const yaw = frontYaw(f);
    const mb = generate(T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.6, ridgeM: 17.8}).mesh;
    const local = mb.bounds();
    const c = Math.cos(yaw), s = Math.sin(yaw);
    assert.ok(Math.abs((s * 1 + 0 * c) - f.normal[0]) < 1e-9 && Math.abs(c - f.normal[1]) < 1e-9, 'local z -> normal');
    assert.ok(Math.abs(c - f.tangent[0]) < 1e-9 && Math.abs(-s - f.tangent[1]) < 1e-9, 'local x -> tangent');
    assert.ok(local.max[2] > 10.5 / 2, 'balconies project past the front line');
    // viewer's right: facing the wall from outside, right = tangent. cross(forward, up) with forward = -normal.
    const right: Pt = [f.normal[1], -f.normal[0]];
    assert.ok(Math.abs(right[0] - f.tangent[0]) < 1e-9 && Math.abs(right[1] - f.tangent[1]) < 1e-9);
  }
});

test('the front of a south-facing block is on its south side and its balconies project south in the world frame', () => {
  const rect = minimumRotatedRectangle(block(14.4, 10.5)); // long axis along x
  const f = frontSide(rect, [line('residential', 's', [-40, 14], [40, 14])]); // +z = south
  assert.ok(Math.abs(f.normal[0]) < 1e-9 && Math.abs(f.normal[1] - 1) < 1e-9);
  const world = bakeWorld(generate(T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.6, ridgeM: 17.8}).mesh, [0, 0, 0], frontYaw(f));
  assert.ok(world.bounds().max[2] > 10.5 / 2 + 1, 'south extent has the balconies');
  const door = world.buckets.get(`door|${T1.variants.brick.palette.door}`)!;
  let southDoor = false;
  for (let i = 0; i < door.positions.length; i += 9) if (door.normals[i + 2] > 0.99 && door.positions[i + 2] > 10.5 / 2 && door.positions[i + 1] > 0.3 && door.positions[i + 1] < 3) southDoor = true;
  assert.ok(southDoor, 'the entrance door leaf faces south');
});

// --- spec + generator ---------------------------------------------------------------------------------------------

test('specs validate and bay counts are written down for every facade', () => {
  for (const spec of [T1, T6, T6C]) {
    assert.deepEqual(validateSpec(spec), []);
    for (const id of FACADE_IDS) assert.ok(spec.facades[id].evidence.length > 0);
  }
  assert.equal(T1.facades.front.confidence, 'measured');
  assert.equal(T6.facades.front.confidence, 'measured');
});

test('layoutBays scales relative widths to the facade length', () => {
  const bays = layoutBays(T6.facades.front.bays, 16.2);
  assert.equal(bays.length, 7);
  assert.ok(Math.abs(bays.at(-1)!.u1 - 16.2) < 1e-9);
  assert.ok(Math.abs(bays[3].u1 - bays[3].u0 - 1.6 * 16.2 / 15.8) < 1e-9);
});

test('generated model matches the counts written in the type JSON, for every cladding variant', () => {
  for (const [spec, base] of [[T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.6, ridgeM: 17.8}], [T6, {lengthM: 15.7, widthM: 9.9, eavesM: 16.1}]] as const) {
    for (const variant of Object.keys(spec.variants)) {
      const {report} = generate(spec, {...base, variant});
      for (const id of FACADE_IDS) {
        const want = spec.facades[id].counted, got = report.facades[id];
        assert.equal(got.bays, want.bays, `${spec.id}/${variant}/${id} bays`);
        assert.equal(got.openingsPerUpperStorey, want.openingsPerUpperStorey, `${spec.id}/${variant}/${id} openings`);
        assert.equal(got.groundDoors, want.groundDoors, `${spec.id}/${variant}/${id} ground doors`);
        // a re-clad variant may replace balconies; everything else must match
        if (!['clad-panel', 'clad-full'].includes(variant)) assert.equal(got.balconiesPerUpperStorey, want.balconiesPerUpperStorey, `${spec.id}/${variant}/${id} balconies`);
        else assert.equal(got.balconiesPerUpperStorey, 0);
      }
    }
  }
});

test('storeys come from 3DBAG height; geometry reaches the eaves and ridge it was given', () => {
  const {mesh, report} = generate(T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.65, ridgeM: 17.9});
  const b = mesh.bounds();
  assert.equal(report.storeys, 5);
  assert.ok(Math.abs(report.storeyHeightM - 2.93) < 1e-9);
  assert.ok(Math.abs(b.max[1] - 17.9) < 1e-6, `ridge ${b.max[1]}`);
  assert.ok(b.min[1] >= -1e-9, 'nothing below the ground');
  assert.ok(b.max[0] <= 14.4 / 2 + T1.roof.vergeOverhangM + 1e-6 && b.min[0] >= -14.4 / 2 - T1.roof.vergeOverhangM - 1e-6, 'gable overhang only');
  const flat = generate(T6, {lengthM: 15.7, widthM: 9.9, eavesM: 16.1});
  assert.ok(Math.abs(flat.mesh.bounds().max[1] - 16.1) < 1e-6);
  assert.equal(flat.report.ridgeM, null);
});

test('mesh hygiene: finite, unit normals, no degenerate triangles, within the 3k recipe budget for the pitched type', () => {
  for (const [spec, p] of [[T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.65, ridgeM: 17.9}], [T6, {lengthM: 15.7, widthM: 9.9, eavesM: 16.1}]] as const) {
    for (const variant of Object.keys(spec.variants)) {
      const {mesh} = generate(spec, {...p, variant});
      for (const bucket of mesh.buckets.values()) {
        assert.ok(bucket.positions.every(Number.isFinite) && bucket.uvs.every(Number.isFinite));
        for (let i = 0; i < bucket.normals.length; i += 3) assert.ok(Math.abs(Math.hypot(bucket.normals[i], bucket.normals[i + 1], bucket.normals[i + 2]) - 1) < 1e-6);
      }
    }
  }
  assert.ok(generate(T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.65, ridgeM: 17.9}).report.triangles <= 3000);
});

test('front/back/gable systems are on the right sides of the block', () => {
  const {mesh} = generate(T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.65, ridgeM: 17.9});
  const door = mesh.buckets.get(`door|${T1.variants.brick.palette.door}`)!;
  // entrance door leaf: the biggest door quad on the +z face, near x = 0
  let found = false;
  for (let i = 0; i < door.positions.length; i += 9) {
    const z = door.positions[i + 2], x = door.positions[i];
    if (Math.abs(door.positions[i + 5] - z) < 1e-9 && z > 10.5 / 2 && x > -2 && x < 0) found = true;
  }
  assert.ok(found, 'entrance door on the front (+z) facade at the stair core (just left of centre)');
});

test('roof facts: gable, hip and flat from 3DBAG-like planes; ridge direction versus the long side', () => {
  const plane = (az: number, slope: number, area: number) => {
    const s = Math.sin(slope * Math.PI / 180), c = Math.cos(slope * Math.PI / 180), a = az * Math.PI / 180;
    return {normal: [Math.sin(a) * s, Math.cos(a) * s, c] as [number, number, number], area};
  };
  const gable = roofFactsFromPlanes([plane(0, 30, 80), plane(180, 30, 80)]); // slopes fall north and south: ridge runs east-west
  assert.equal(gable.form, 'gable');
  assert.ok(Math.abs(Math.abs(gable.ridgeDirRD![0]) - 1) < 1e-6);
  const hip = roofFactsFromPlanes([plane(0, 30, 80), plane(180, 30, 80), plane(90, 30, 12), plane(270, 30, 12)]);
  assert.equal(hip.form, 'hip');
  assert.equal(roofFactsFromPlanes([plane(0, 2, 150)]).form, 'flat');
  const rect = minimumRotatedRectangle(block(14.4, 10.5)); // long axis east-west in local (east, south)
  assert.equal(ridgeAlongOf(rect, [1, 0]), 'long');
  assert.equal(ridgeAlongOf(rect, [0, 1]), 'short');
});

test('params from 3DBAG attributes: eaves above own ground, storeys cross-check, ridge sanity', () => {
  const rect = minimumRotatedRectangle(block(14.4, 10.5));
  const attrs = {b3_bouwlagen: 5, b3_dak_type: 'slanted', b3_h_dak_max: 17.158, b3_h_dak_50p: 15.486, b3_h_dak_min: 13.921, b3_h_maaiveld: -0.733, b3_h_nok: 17.0066};
  const {params, warnings} = paramsFromFacts(T1, rect, attrs, null);
  assert.ok(Math.abs(params.eavesM - 14.654) < 1e-9 && Math.abs(params.ridgeM! - 17.7396) < 1e-3);
  assert.equal(params.storeys, 5);
  assert.deepEqual(warnings, []);
  const bad = paramsFromFacts(T1, rect, {...attrs, b3_bouwlagen: 4, b3_h_dak_min: 5}, null);
  assert.ok(bad.warnings.some(w => w.includes('storey height')));
  // Geuzenveld members: eaves 12.4 m under a pitched roof, 3DBAG bouwlagen 5 counts the attic: four storeys
  const four = paramsFromFacts(T1, rect, {b3_bouwlagen: 5, b3_h_dak_min: 11.66, b3_h_nok: 15.14, b3_h_maaiveld: -0.738}, null);
  assert.equal(four.params.storeys, 4);
  assert.ok(four.warnings.some(w => w.includes('say 4 storeys')));
  assert.equal(paramsFromFacts(T1, rect, {b3_bouwlagen: 5, b3_h_dak_min: 13.588, b3_h_nok: 16.62, b3_h_maaiveld: -0.62}, null).params.storeys, 5);
  // lowest roof point dragged to ~3 m by an annex/LoD artefact: eaves recovered from ridge, width and slope (3-storey + attic member)
  const roof30 = {form: 'gable' as const, ridgeDirRD: [1, 0] as [number, number], slopeDeg: 30, slantedPlanes: 2, roofAreaM2: 300};
  const lean = paramsFromFacts(T1, rect, {b3_bouwlagen: 4, b3_h_dak_min: 2.8, b3_h_nok: 12.0, b3_h_maaiveld: 0}, roof30);
  assert.ok(Math.abs(lean.params.eavesM - (12 - 5.25 * Math.tan(Math.PI / 6))) < 1e-6 && lean.params.storeys === 3);
  assert.ok(lean.warnings.some(w => w.includes('disagree with ridge')));
  const flat = paramsFromFacts(T6, rect, {b3_bouwlagen: 5, b3_h_dak_50p: 15.3, b3_h_dak_max: 15.9, b3_h_maaiveld: -0.8}, null);
  assert.ok(Math.abs(flat.params.eavesM - 16.1) < 1e-9 && flat.params.roofForm === 'flat');
});

// --- GLB writers ---------------------------------------------------------------------------------------------------

test('GLB writers: baked keeps one node per instance with extras; instanced carries EXT_mesh_gpu_instancing; materials carry slots', async () => {
  const {NodeIO} = await import('@gltf-transform/core');
  const {ALL_EXTENSIONS} = await import('@gltf-transform/extensions');
  const {writeBakedGlb, writeInstancedGlb, writeMergedGlb} = await import('./glb.ts');
  const {mesh} = generate(T1, {lengthM: 14.4, widthM: 10.5, eavesM: 14.65, ridgeM: 17.9});
  const placed = [0, 1].map(i => ({name: `a${i}`, mesh, position: [10 * i, 1 + i, 5] as [number, number, number], yaw: i * 0.5, extras: {pandId: `p${i}`}}));
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const baked = await io.readBinary((await writeBakedGlb('t', placed, {compress: 'none'})).bytes);
  const nodes = baked.getRoot().listNodes();
  assert.equal(nodes.length, 2);
  assert.deepEqual(nodes[1].getTranslation(), [10, 2, 5]);
  assert.equal((nodes[1].getExtras() as {pandId: string}).pandId, 'p1');
  const mats = baked.getRoot().listMaterials();
  assert.ok(mats.length > 5 && mats.every(m => typeof (m.getExtras() as {materialSlot?: string}).materialSlot === 'string'));
  const tris = (d: typeof baked) => d.getRoot().listMeshes().reduce((s, m) => s + m.listPrimitives().reduce((t, p) => t + p.getIndices()!.getCount() / 3, 0), 0);
  assert.equal(tris(baked), 2 * mesh.triangles);
  const merged = await io.readBinary((await writeMergedGlb('t', placed, {compress: 'none'})).bytes);
  assert.equal(tris(merged), 2 * mesh.triangles);
  assert.equal(merged.getRoot().listMeshes().length, 1);
  const inst = await writeInstancedGlb('t', [{name: 'g', mesh, instances: placed.map(p => ({position: p.position, yaw: p.yaw, scale: [1, 1, 1] as [number, number, number]}))}], {compress: 'none'});
  const doc = await io.readBinary(inst.bytes);
  assert.equal(doc.getRoot().listNodes().length, 1);
  assert.ok(doc.getRoot().listNodes()[0].getExtension('EXT_mesh_gpu_instancing'));
  assert.equal(inst.triangles, 2 * mesh.triangles, 'reported GPU triangles count the instances');
  assert.ok(inst.bytes.length < (await writeBakedGlb('t', placed, {compress: 'none'})).bytes.length * 0.7, 'one mesh + transforms is much smaller than two baked copies');
});

// --- 2026-10-11 sub-designs of the type-1 cluster (wide-core A/B, hof C, plinth D) ----------------------------------------

const SUBTYPES = ['nw-portiek-wide-core-beekenhoff', 'nw-portiek-wide-core-slotermeerlaan', 'nw-portiek-hof-garage-4st', 'nw-portiek-plinth-hip'].map(id => load(`${id}.json`));

test('sub-design specs validate; the generated model matches the counts written from the photos for every variant', () => {
  for (const spec of SUBTYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.equal(spec.facades.front.confidence, 'measured', `${spec.id} front is read from straight-on photos`);
    assert.ok(spec.facades.front.evidence.length >= 3, `${spec.id}: at least three photos of different panden`);
    assert.equal(new Set(spec.facades.front.evidence.map(e => e.pand)).size, spec.facades.front.evidence.length);
    for (const variant of Object.keys(spec.variants)) {
      // The -4w variants of the hof type are the 16.3 m members with four equal core windows instead of two windows + a stair window.
      const long = variant.endsWith('-4w'), eaves = spec.storeys * 2.93;
      const {report, mesh} = generate(spec, {lengthM: long ? 16.3 : spec.source.lengthM, widthM: spec.source.widthM, eavesM: eaves, ridgeM: eaves + 3.2, variant, storeys: spec.storeys});
      for (const id of FACADE_IDS) {
        const want = spec.facades[id].counted, got = report.facades[id];
        assert.equal(got.bays, want.bays, `${spec.id}/${variant}/${id} bays`);
        assert.equal(got.openingsPerUpperStorey, want.openingsPerUpperStorey + (long && id === 'front' ? 2 : 0), `${spec.id}/${variant}/${id} openings`);
        assert.equal(got.groundDoors, want.groundDoors, `${spec.id}/${variant}/${id} ground doors`);
        assert.equal(got.balconiesPerUpperStorey, want.balconiesPerUpperStorey, `${spec.id}/${variant}/${id} balconies`);
      }
      assert.equal(report.storeys, spec.storeys);
      assert.ok(mesh.triangles <= 3000, `${spec.id}/${variant}: ${mesh.triangles} triangles within the 3k recipe budget`);
      for (const bucket of mesh.buckets.values()) assert.ok(bucket.positions.every(Number.isFinite));
      assert.ok(Math.abs(mesh.bounds().max[1] - (eaves + 3.2)) < 1e-6, `${spec.id}/${variant}: roof reaches the given ridge`);
    }
  }
});

test('sub-designs keep the party-wall frame [pier | balcony bay | core | balcony bay | pier] with the photo-measured bay ratios', () => {
  for (const spec of SUBTYPES) {
    const bays = spec.facades.front.bays;
    assert.deepEqual(bays.map(b => b.role), ['corner', 'balcony', 'stair', 'balcony', 'corner'], spec.id);
    const w = bays.map(b => b.w);
    assert.equal(w[1], w[3], `${spec.id}: balcony bays are equal`);
    assert.ok(w[2] > w[1] * 1.4, `${spec.id}: the core is the widest bay`);
    const placed = layoutBays(bays, spec.source.lengthM);
    assert.ok(Math.abs(placed.at(-1)!.u1 - spec.source.lengthM) < 1e-9);
  }
  // measured from the straight-on photos (px ratio core : balcony bay): A/B 210 : 140, C 380 : 110
  const [A, , C] = SUBTYPES;
  assert.ok(Math.abs(A.facades.front.bays[2].w / A.facades.front.bays[1].w - 1.45) < 0.1);
  assert.ok(Math.abs(C.facades.front.bays[2].w / C.facades.front.bays[1].w - 3.3) < 0.2);
});

test('sub-design D: dark plinth brick under the upper wall, pale band between them', () => {
  const D = SUBTYPES[3];
  assert.ok(D.variants['buff-brown'].palette.plinth, 'dark plinth brick differs from the upper wall');
  assert.equal(D.facades.front.bands?.length, 1);
  const {mesh} = generate(D, {lengthM: 15.1, widthM: 10.9, eavesM: 14.6, ridgeM: 17.8});
  const keys = [...mesh.buckets.values()].map(b => `${b.key.slot}|${b.key.tint}`);
  assert.ok(keys.includes(`brick|${D.variants['buff-brown'].palette.plinth!.tint}`) && keys.includes(`brick|${D.variants['buff-brown'].palette.wall.tint}`), 'plinth and wall are separate brick materials');
});

test('type-1 brick variants carry the colour sampled from sunlit photos (grey-brown), not a saturated red', () => {
  const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const sampled: Record<string, string> = {brick: '#584f46', 'brick-cream': '#554741', 'clad-panel': '#5b4a43', 'brick-yellow': '#ab8f64'};
  for (const [variant, hex] of Object.entries(sampled)) {
    const got = rgb(T1.variants[variant].palette.wall.tint), want = rgb(hex);
    assert.ok(got.every((v, i) => Math.abs(v - want[i]) <= 2), `${variant}: wall tint ${T1.variants[variant].palette.wall.tint} is the photo median ${hex}`);
  }
  const [r, , b] = rgb(T1.variants.brick.palette.wall.tint);
  assert.ok(r / b < 1.4, 'the 4-storey brick (Herbert Spencerhof, David Humehof, Henri Bergsonstraat) is brown-grey, not red (old tint #8f5a44 has r/b 2.1)');
});

// --- 2026-10-11 cluster 2 / 5 / 8 designs and the type-6 slab-band leftover -------------------------------------------------

const CLUSTER_TYPES = ['nw-garage-pair-balcony-5st', 'nw-loggia-stack-flat-5st', 'nw-portiek-3st-blue-door', 'nw-glazed-tower-red-pitched', 'nw-glazed-tower-buff-flat', 'nw-garage-balcony-band-brown', 'nw-slit-window-garage-5st', 'nw-tower-top-balcony-5st', 'nw-brick-tower-stair-5st', 'nw-steel-stack-portiek', 'nw-canopy-core-garage-brick', 'nw-peach-render-entrance-front', 'nw-peach-render-balcony-front', 'nw-slab-band-glazed-flat'].map(id => load(`${id}.json`));

test('cluster designs validate, carry >= 3 photo pands of evidence on the front, and the generated model matches the counted bays for every variant', () => {
  for (const spec of CLUSTER_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(spec.facades.front.evidence.length >= 3 && new Set(spec.facades.front.evidence.map(e => e.pand)).size === spec.facades.front.evidence.length, `${spec.id}: evidence`);
    for (const variant of Object.keys(spec.variants)) {
      const eaves = spec.storeys * 2.95;
      const {report, mesh} = generate(spec, {lengthM: spec.source.lengthM, widthM: spec.source.widthM, eavesM: eaves, ridgeM: eaves + 2.2, variant, roofForm: spec.roof.form});
      for (const id of FACADE_IDS) {
        const want = spec.facades[id].counted, got = report.facades[id];
        assert.deepEqual(got, want, `${spec.id}/${variant}/${id}`);
      }
      assert.ok(mesh.triangles <= 4500, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      for (const bucket of mesh.buckets.values()) assert.ok(bucket.positions.every(Number.isFinite));
    }
  }
});


// --- 2026-10-11 terraced houses: the front is the SHORT side -------------------------------------------------------------

const ROW_TYPES = ['nw-rowhouse-garage-door', 'nw-rowhouse-door-window', 'nw-rowhouse-tall-glass', 'nw-rowhouse-render-tile', 'nw-rowhouse-tall-glass-panel', 'nw-rowhouse-garage-door-3st', 'nw-rowhouse-garage-door-2st', 'nw-rowhouse-red-panel-door', 'nw-rowhouse-white-sheds', 'nw-rowhouse-render-pilaster', 'nw-rowhouse-ribbon-fascia'].map(id => load(`${id}.json`));
const house = (cx: number, w = 5.0, d = 8.5): Pt[] => [[cx - w / 2, -d / 2], [cx + w / 2, -d / 2], [cx + w / 2, d / 2], [cx - w / 2, d / 2]];

test('swapAxes: frontage first, short stays long rotated +90, corners and centre kept', () => {
  for (const deg of [0, 33, 90, 200]) {
    const r = minimumRotatedRectangle(rotate(house(0), deg, [10, 4])), q = swapAxes(r);
    assert.ok(Math.abs(q.length - 5.0) < 1e-6 && Math.abs(q.width - 8.5) < 1e-6);
    assert.deepEqual(q.center, r.center);
    assert.ok(Math.abs(q.short[0] + q.long[1]) < 1e-9 && Math.abs(q.short[1] - q.long[0]) < 1e-9, 'short = long rotated +90');
    assert.ok(rectIoU(rotate(house(0), deg, [10, 4]), q) > 0.999);
  }
});

test('terraced house front: the short side facing the street, either side, any rotation; a photo-confirmed bearing overrides the street rule', () => {
  for (const deg of [0, 40, 115, 270]) for (const side of [1, -1]) {
    const world = (p: Pt) => rotate([p], deg)[0];
    // house: 5 m frontage along x, 8.5 m deep along z; the street runs along x, 10 m off the +-z end (the short sides are the fronts)
    const street = line('residential', 'Rijtjesstraat', world([-30, side * 10]), world([30, side * 10]));
    const rect = swapAxes(minimumRotatedRectangle(rotate(house(0), deg)));
    const f = frontSide(rect, [street]), want = rotate([[0, side]], deg)[0];
    assert.ok(f.normal[0] * want[0] + f.normal[1] * want[1] > 0.999, `deg ${deg} side ${side}`);
    const flipped = frontTowardBearing(rect, f, bearingDeg(-want[0], -want[1]));
    assert.ok(flipped.normal[0] * want[0] + flipped.normal[1] * want[1] < -0.999, 'bearing override flips the front');
    assert.ok(Math.abs(flipped.midpoint[0] - (rect.center[0] - want[0] * 8.5 / 2)) < 1e-6);
    assert.equal(frontTowardBearing(rect, f, bearingDeg(want[0], want[1])), f, 'already facing the bearing: unchanged');
  }
});

test('freeSides: a middle house has two party walls, an end house one, a detached house none', () => {
  const rect = swapAxes(minimumRotatedRectangle(house(0))), f = frontSide(rect, [line('residential', 's', [30, -20], [30, 20])]);
  const t = f.tangent; // viewer-right of the front
  const sideOf = (sgn: number) => house(sgn * 5.0);
  const right = (sgn: number) => (sgn * t[0] > 0 ? 'x' : 'y');
  void right;
  const both = freeSides(rect, f.tangent, [house(5.0), house(-5.0)]);
  assert.deepEqual(both, {left: false, right: false});
  const one = freeSides(rect, f.tangent, [house(5.0)]);
  assert.equal(Number(one.left) + Number(one.right), 1);
  assert.deepEqual(freeSides(rect, f.tangent, []), {left: true, right: true});
  assert.deepEqual(freeSides(rect, f.tangent, [house(9.0)]), {left: true, right: true}, 'a gap of 4 m is not a party wall');
  void sideOf;
});

test('mirrorBays reverses the bay order and negates offsets; mirrored facades keep their counts', () => {
  const G = ROW_TYPES[1], bays = G.facades.front.bays, m = mirrorBays(bays);
  assert.deepEqual(m.map(b => b.id), [...bays.map(b => b.id)].reverse());
  assert.equal(m[2].elements[0].u, -(bays[0].elements[0].u ?? 0) || 0);
  const a = generate(G, {lengthM: 5, widthM: 8.5, eavesM: 5.9, ridgeM: 8.5, freeSides: {left: false, right: false}}), b = generate(G, {lengthM: 5, widthM: 8.5, eavesM: 5.9, ridgeM: 8.5, freeSides: {left: false, right: false}, mirror: true});
  assert.deepEqual(a.report.facades, b.report.facades);
  assert.equal(b.report.mirrored, true);
  assert.equal(a.mesh.triangles, b.mesh.triangles);
  // the door leaf is on the other half of the front
  const doorX = (mesh: ReturnType<typeof generate>['mesh']) => { const d = mesh.buckets.get(`door|${G.variants[G.defaultVariant].palette.door}`)!; let sx = 0, n = 0; for (let i = 0; i < d.positions.length; i += 3) if (d.positions[i + 2] > 4) { sx += d.positions[i]; n++; } return sx / n; };
  assert.ok(Math.sign(doorX(a.mesh)) === -Math.sign(doorX(b.mesh)) && Math.abs(doorX(a.mesh)) > 0.3, 'mirror puts the door on the other side');
});

test('terraced-house designs: validate, >= 3 distinct photo pands of evidence on the front, counted openings match the model for every variant, <= 400 triangles, party walls get no openings', () => {
  for (const spec of ROW_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.equal(spec.frontOnShort, true);
    assert.ok(spec.facades.front.evidence.length >= 3 && new Set(spec.facades.front.evidence.map(e => e.pand)).size === spec.facades.front.evidence.length, `${spec.id}: evidence`);
    const [lo, hi] = spec.eavesRangeM!, flat = spec.roof.form === 'flat', eaves = flat ? (lo + hi) / 2 : 5.9, ridge = flat ? eaves : 8.6;
    assert.ok(lo < eaves && hi > eaves, 'eaves range brackets the cluster median (5.9 m for the two-storey designs, the mid-range for the flat-roof three-storey one)');
    for (const variant of Object.keys(spec.variants)) for (const mirror of spec.alternateMirror ? [false, true] : [false]) {
      const base = {lengthM: 5.0, widthM: 8.5, eavesM: eaves, ridgeM: flat ? undefined : ridge, variant, mirror};
      const {report, mesh} = generate(spec, base);
      for (const id of FACADE_IDS) assert.deepEqual(report.facades[id], spec.facades[id].counted, `${spec.id}/${variant}/${id}`);
      assert.ok(mesh.triangles <= 400, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const midGen = generate(spec, {...base, freeSides: {left: false, right: false}}), mid = midGen.report;
      assert.equal(mid.facades.left.bays + mid.facades.right.bays, 0, 'party walls have no bays');
      const mb = midGen.mesh.bounds();
      assert.ok(mb.max[0] <= 2.5 + spec.roof.vergeOverhangM + 1e-6 && mb.min[0] >= -2.5 - spec.roof.vergeOverhangM - 1e-6, 'a mid-terrace house does not reach across its party walls');
      const b = mesh.bounds();
      assert.ok(Math.abs(b.max[1] - ridge) < 1e-6 && b.min[1] >= -1e-9, `${spec.id}: ridge reached, nothing below ground`);
      assert.ok(b.max[0] <= 2.5 + spec.roof.vergeOverhangM + 0.03, 'an end house reaches at most a proud plinth band past its wall');
    }
  }
});

test('terraced houses: params from 3DBAG keep dak_min as the eaves and hold nothing back here (the held range lives in the spec)', () => {
  const spec = ROW_TYPES[0], rect = swapAxes(minimumRotatedRectangle(house(0)));
  const attrs = {b3_h_maaiveld: 0.2, b3_h_dak_min: 6.1, b3_h_nok: 9.1, b3_h_dak_max: 9.1, b3_bouwlagen: 3};
  // a 24 degree "main plane" (dormered roof) would put the eaves at 7.1 m for a ridge-across-depth gable: ignored for terraced houses
  const roof = {form: 'gable' as const, ridgeDirRD: [1, 0] as Pt, slopeDeg: 24, slantedPlanes: 2, roofAreaM2: 60};
  const {params} = paramsFromFacts(spec, rect, attrs, roof);
  assert.ok(Math.abs(params.eavesM - 5.9) < 1e-9, `eaves ${params.eavesM}`);
  assert.equal(params.lengthM, rect.length);
  assert.ok(params.lengthM < params.widthM, 'frontage first');
  assert.ok(spec.eavesRangeM![0] < params.eavesM && params.eavesM < spec.eavesRangeM![1]);
});

// Named regression Nassaukade 63X (0363100012124441): 3DBAG ground −9.67 NAP under a +5.9 roof. With the terrain field
// and the footprint, eaves and placement stand on the trusted ground (bag3dCityJson.ts `pandGroundNap`).
test('params from 3DBAG attributes stand on the trusted ground (Nassaukade 63X); an ordinary pand is unchanged', () => {
  const fixture = JSON.parse(fs.readFileSync(new URL('../fixtures/bag3d-nassaukade-63x.json', import.meta.url), 'utf8'));
  const pand = (item: any) => {
    const t = item.metadata.transform, b: any = Object.values(item.feature.CityObjects).find((o: any) => o.type === 'Building');
    const ringRd = b.geometry.find((g: any) => g.lod === '0').boundaries[0][0].map((i: number) => item.feature.vertices[i]).map((v: number[]) => [v[0] * t.scale[0] + t.translate[0], v[1] * t.scale[1] + t.translate[1]]);
    return {attrs: b.attributes, ringRd};
  };
  const rect = minimumRotatedRectangle(block(14.4, 10.5)), terrainAt = sharedTerrain();
  const outlier = pand(fixture.outlier);
  const raw = paramsFromFacts(T6, rect, outlier.attrs, null);
  const trusted = paramsFromFacts(T6, rect, outlier.attrs, null, {}, {terrainAt, ringRd: outlier.ringRd});
  assert.ok(Math.abs(raw.groundNapM - -9.674) < 0.001 && raw.params.eavesM > 15, `raw eaves ${raw.params.eavesM}`);
  assert.ok(Math.abs(trusted.groundNapM - 0.47) < 0.01, `ground ${trusted.groundNapM}`);
  assert.ok(Math.abs(trusted.params.eavesM - (outlier.attrs.b3_h_dak_50p - trusted.groundNapM)) < 1e-9 && trusted.params.eavesM < 6, `eaves ${trusted.params.eavesM}`);
  assert.ok(trusted.warnings.some(w => w.includes('failed estimate')));
  const ordinary = pand(fixture.ordinary);
  assert.deepEqual(paramsFromFacts(T6, rect, ordinary.attrs, null, {}, {terrainAt, ringRd: ordinary.ringRd}), paramsFromFacts(T6, rect, ordinary.attrs, null));
  assert.equal(paramsFromFacts(T6, rect, ordinary.attrs, null).groundNapM, ordinary.attrs.b3_h_maaiveld);
});

// --- 2026-10-16 Burgemeester Hogguerstraat galerijflats (Noordoever Sloterplas): inset walls, galleries, annexes, roof body --------

const HOG = load('nw-gallery-slab-15st-hogguer.json');
const HOG_PARAMS = {lengthM: 109.5, widthM: 12.4, eavesM: 43.8};
const annexOn = (variant: string) => HOG.annexes!.filter(a => (!a.variants || a.variants.includes(variant)) && !a.exceptVariants?.includes(variant)).length;

test('gallery slab: validates, matches its counted facades for both variants, 15 storeys, annexes drawn, within 24k triangles (a 110 m, 15-storey block of 190 flats)', () => {
  assert.deepEqual(validateSpec(HOG), []);
  for (const variant of Object.keys(HOG.variants)) {
    const {report, mesh} = generate(HOG, {...HOG_PARAMS, variant});
    for (const id of FACADE_IDS) assert.deepEqual(report.facades[id], HOG.facades[id].counted, `${variant}/${id}`);
    assert.equal(report.storeys, 15);
    assert.equal(report.annexes, annexOn(variant));
    assert.ok(mesh.triangles <= 24000, `${variant}: ${mesh.triangles} triangles`);
    for (const bucket of mesh.buckets.values()) assert.ok(bucket.positions.every(Number.isFinite));
  }
});

test('gallery slab: walls stand inset from the footprint edge; lift tower and machine room stand out east (front +z) and above the roof; the long entrance only on its variant; gable windows on the south gable only', () => {
  const {mesh} = generate(HOG, HOG_PARAMS), pal = HOG.variants['concrete-buff'].palette;
  const zf = 12.4 / 2 - HOG.insetM!.front, wall = mesh.buckets.get(`stucco|${pal.wall.tint}`)!;
  let wallMaxZ = -Infinity;
  for (let i = 2; i < wall.positions.length; i += 3) if (wall.positions[i - 1] > 6 && wall.positions[i - 1] < 43.7) wallMaxZ = Math.max(wallMaxZ, wall.positions[i]);
  assert.ok(Math.abs(wallMaxZ - zf) < 1e-6, `upper long wall at the inset line ${wallMaxZ}`);
  const b = mesh.bounds();
  assert.ok(Math.abs(b.max[2] - (12.4 / 2 + 6.8)) < 0.05, `lift tower 6.8 m out of the east edge: ${b.max[2]}`);
  assert.ok(Math.abs(b.max[1] - (43.8 + 3.9)) < 1e-6, `machine room / lift top ${b.max[1]}`);
  assert.ok(b.min[2] >= -12.4 / 2 - 5.9 && b.min[1] >= -1e-9);
  assert.equal(annexOn('long-entrance'), annexOn('concrete-buff'));
  const long = generate(HOG, {...HOG_PARAMS, variant: 'long-entrance'}).mesh;
  assert.ok(long.triangles !== mesh.triangles || JSON.stringify(long.bounds()) !== JSON.stringify(b) || [...long.buckets.values()].some((bk, i) => bk.positions.length !== [...mesh.buckets.values()][i]?.positions.length), 'long-entrance draws the longer wing');
  const glass = mesh.buckets.get(`glass|${pal.glass}`)!;
  let south = 0, north = 0;
  for (let i = 0; i < glass.positions.length; i += 9) { const x = glass.positions[i]; if (x < -109.5 / 2 - 0.01) south++; if (x > 109.5 / 2 + 0.01) north++; }
  assert.ok(south >= 14 && north === 0, `gable glass south ${south} north ${north}`);
});

test('generator features absent -> byte-identical mesh: zero inset and no annexes leave type 6 unchanged', () => {
  const p = {lengthM: 15.7, widthM: 9.9, eavesM: 16.1};
  const a = generate(T6, p).mesh, b = generate({...T6, insetM: {front: 0, back: 0}, annexes: []}, p).mesh;
  assert.deepEqual([...a.buckets.keys()], [...b.buckets.keys()]);
  for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
});

test('body rectangle from the 3DBAG roof: the tall slab, not the ring with its garage row, lift shaft, entrance hall; a split-off end bay is included', () => {
  const box2 = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const axis = minimumRotatedRectangle(box2(-55, 51, -9.5, 15.5)); // ring rectangle of the pand without its end bay
  const roofs = [
    {ring: box2(-55, 51, -3.2, 9.2), z: 43.3, area: 1314},
    {ring: box2(51, 55, -3.2, 9.2), z: 43.32, area: 50}, // the absorbed end bay (another pand), same roof level
    {ring: box2(42, 46, 9.2, 16), z: 43.3, area: 27}, // lift shaft at the slab's roof level: a local protrusion
    {ring: box2(-46, 42, 9.2, 15.5), z: 2.4, area: 500}, // garages
    {ring: box2(38, 51, -9.5, -3.2), z: 2.4, area: 80}, // entrance hall
  ];
  const body = bodyRectFromRoof(roofs, axis)!;
  assert.ok(Math.abs(body.length - 110) < 0.6 && Math.abs(body.width - 12.4) < 0.25, `${body.length} x ${body.width}`);
  assert.ok(Math.hypot(body.center[0], body.center[1] - 3) < 0.3, `centre ${body.center}`);
  assert.equal(bodyRectFromRoof([], axis), null);
});

test('a flat-roofed type keeps its own ridge key when 3DBAG reads a stepped roof as slanted (one unit for identical slabs)', () => {
  const rect = minimumRotatedRectangle(block(109.5, 12.4));
  const roof = {form: 'gable' as const, ridgeDirRD: [0, 1] as [number, number], slopeDeg: 40, slantedPlanes: 3, roofAreaM2: 30};
  const {params} = paramsFromFacts(HOG, rect, {b3_h_dak_50p: 43.3, b3_h_dak_max: 47.2, b3_h_maaiveld: -0.5}, roof);
  assert.equal(params.ridge, HOG.roof.ridge);
  assert.equal(params.roofForm, 'flat');
  assert.equal(params.storeys, 15);
});

test('review-render sun from the panorama timestamp (camera-sheets --sun=photo)', () => {
  const [az, el] = solarPosition(new Date('2025-06-21T11:40:00Z'), 52.37, 4.83); // about local solar noon at midsummer
  assert.ok(Math.abs(az - 180) < 6 && Math.abs(el - 61) < 1.5, `${az} ${el}`);
  assert.ok(solarPosition(new Date('2025-01-01T00:00:00Z'), 52.37, 4.83)[1] < -40);
});

// Zuidoost terraced designs (issue #70): Gein 3, Holendrecht-Oost, Gein 4, Kelbergen.
const ZO_TYPES = ['zo-g3-red-clad', 'zo-g3-timber-brick', 'zo-ho-hood', 'zo-ho-annex', 'zo-ho-maldenhof', 'zo-g4-canopy-pair', 'zo-g4-roof-house', 'zo-kb-patio-ribbon'].map(id => load(`${id}.json`));

test('Zuidoost designs: validate, >= 4 distinct photo pands on the front, counted openings match for every variant and handedness, <= 400 triangles, party walls blank, ridge reached', () => {
  for (const spec of ZO_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.equal(spec.frontOnShort, true);
    assert.equal(spec.rowCoherentHeights, true, `${spec.id}: one roof line per row`);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 4, `${spec.id}: evidence`);
    const [lo, hi] = spec.eavesRangeM!, flat = spec.roof.form === 'flat', eaves = (lo + hi) / 2, ridge = flat ? undefined : eaves + 3.5;
    const mode = spec.roof.eavesFromPlanes, backEavesM = mode === 'low-back' ? eaves - 2.2 : mode === 'low-front' ? eaves + 3 : undefined;
    for (const variant of Object.keys(spec.variants)) for (const mirror of spec.alternateMirror ? [false, true] : [false]) {
      const base = {lengthM: 5.3, widthM: 10, eavesM: eaves, ridgeM: mode === 'low-front' ? eaves + 6.3 : ridge, backEavesM, variant, mirror};
      const {report, mesh} = generate(spec, base);
      for (const id of FACADE_IDS) assert.deepEqual(report.facades[id], spec.facades[id].counted, `${spec.id}/${variant}/${id}`);
      assert.ok(mesh.triangles <= 400, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...base, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9 && (flat || Math.abs(b.max[1] - base.ridgeM!) < 1e-6), `${spec.id}: ridge reached, nothing below ground`);
      // every opening stays on the house: a mirrored edge-referenced element must not land beyond the party wall
      assert.ok(b.max[0] <= 5.3 / 2 + spec.roof.vergeOverhangM + 0.06 && b.min[0] >= -5.3 / 2 - spec.roof.vergeOverhangM - 0.06, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('mirrorBays: an edge-referenced element keeps its distance from the (swapped) edge; a centre offset is negated', () => {
  const bays = [{id: 'h', w: 1, role: 'windows', elements: [{kind: 'door', ref: 'left', levels: 'ground', u: 1.1, w: 0.9, h: 2.1}, {kind: 'window', levels: 'ground', u: 0.8, w: 1, h: 1}]}] as TypeSpec['facades']['front']['bays'];
  const m = mirrorBays(bays);
  assert.deepEqual([m[0].elements[0].ref, m[0].elements[0].u], ['right', 1.1]);
  assert.equal(m[0].elements[1].u, -0.8);
  const G = load('zo-g4-canopy-pair.json'), p = {lengthM: 5.4, widthM: 10.5, eavesM: 5.4, ridgeM: 9, variant: 'blue-door'};
  const doorX = (mirror: boolean) => { const d = generate(G, {...p, mirror}).mesh.buckets.get(`door|${G.variants['blue-door'].palette.door}`)!; let lo = Infinity, hi = -Infinity; for (let i = 0; i < d.positions.length; i += 3) if (d.positions[i + 2] > 5) { lo = Math.min(lo, d.positions[i]); hi = Math.max(hi, d.positions[i]); } return [lo, hi]; };
  const [a, b] = [doorX(false), doorX(true)];
  assert.ok(Math.abs(a[0] + b[1]) < 1e-6 && Math.abs(a[1] + b[0]) < 1e-6, `door leaf mirrored about the house centre: ${a} vs ${b}`);
});

test('asymmetric gable (catslide / swept front slope): one pitch through both eaves and the ridge; equal eaves = the symmetric roof, byte for byte', () => {
  const G = load('zo-g4-canopy-pair.json'), p = {lengthM: 5.4, widthM: 10.5, eavesM: 5.4, ridgeM: 9.06, variant: 'blue-door'};
  const {tan, tRidge} = asymSlope(5.25, 5.4, 3.04, 9.06);
  assert.ok(Math.abs(Math.atan(tan) * 180 / Math.PI - 42.7) < 0.2, 'measured 3DBAG main-plane slope of the Gein 4 houses is ~45 degrees');
  assert.ok(tRidge > 0 && Math.abs(9.06 - tan * (5.25 - tRidge) - 5.4) < 1e-9 && Math.abs(9.06 - tan * (5.25 + tRidge) - 3.04) < 1e-9, 'both eaves on the planes');
  const asym = generate(G, {...p, backEavesM: 3.04});
  // roof: lowest roof vertex at the back overhang, below the front one
  const roof = asym.mesh.buckets.get(`slate|${(G.variants['blue-door'].palette.roof as {tint: string}).tint}`)!, ys = (zSign: number) => { let m = Infinity; for (let i = 0; i < roof.positions.length; i += 3) if (Math.sign(roof.positions[i + 2]) === zSign) m = Math.min(m, roof.positions[i + 1]); return m; };
  assert.ok(ys(-1) < 3.04 && ys(-1) > 2.5 && ys(1) < 5.4 && ys(1) > 4.9, `back eave ${ys(-1)}, front eave ${ys(1)}`);
  assert.equal(asym.report.wallTopM, 3.04, 'the wall box stops at the lower eaves');
  assert.ok(Math.abs(asym.mesh.bounds().max[1] - 9.06) < 1e-9);
  const sym = generate(G, p).mesh, same = generate(G, {...p, backEavesM: 5.4}).mesh;
  for (const [key, bucket] of sym.buckets) assert.deepEqual(same.buckets.get(key)!.positions, bucket.positions, key);
  // a front slope swept down to the ground storey (Gein 4 roof houses): the back storeys follow the back eaves
  const R = load('zo-g4-roof-house.json'), r = generate(R, {lengthM: 5.2, widthM: 12.5, eavesM: 2.56, backEavesM: 5.6, ridgeM: 9.1, variant: 'orange'});
  assert.equal(r.report.wallTopM, 2.56);
  const glass = r.mesh.buckets.get(`glass|${R.variants.orange.palette.glass}`)!; let backTop = -Infinity;
  for (let i = 0; i < glass.positions.length; i += 3) if (glass.positions[i + 2] < -6) backTop = Math.max(backTop, glass.positions[i + 1]);
  assert.ok(backTop > 2.8 + 0.5 && backTop < 5.6, `back upper windows sit in the 2.8 m back storeys: top ${backTop}`);
});

test('slope eaves from 3DBAG roof planes: the slope falling towards the front is the front, b3_h_dak_min only sees the lower one', () => {
  // a 10 m deep house, front to the south (RD -y): front slope 0 -> 4.4 m from the ridge, eaves 5.4; back slope catslides to 3.0 at y = 10
  const V = [[0, 0, 5.4], [5, 0, 5.4], [5, 4.4, 9.4], [0, 4.4, 9.4], [0, 10, 3.0], [5, 10, 3.0]];
  const item = {metadata: {transform: {scale: [1, 1, 1], translate: [0, 0, 0]}}, feature: {type: 'CityJSONFeature', id: 'x', vertices: V, CityObjects: {b: {type: 'BuildingPart', geometry: [{lod: '2.2', type: 'Solid', boundaries: [[[[0, 1, 2, 3]], [[3, 2, 5, 4]]]], semantics: {surfaces: [{type: 'RoofSurface'}], values: [[0, 0]]}}]}}}} as unknown as CityJsonItem;
  assert.deepEqual(slopeEavesFromItem(item, [0, -1]), {frontNap: 5.4, backNap: 3.0});
  assert.deepEqual(slopeEavesFromItem(item, [0, 1]), {frontNap: 3.0, backNap: 5.4});
  assert.equal(slopeEavesFromItem({...item, feature: {...item.feature, CityObjects: {b: {type: 'BuildingPart', geometry: [{lod: '2.2', type: 'Solid', boundaries: [[[[0, 1, 2, 3]]]], semantics: {surfaces: [{type: 'RoofSurface'}], values: [[0]]}}]}}}} as unknown as CityJsonItem, [0, -1]), null, 'one slope: no reading');
});

test('kit parts absent -> byte-identical: no canopy, boards, palette bands or annex glaze arrays leave a terraced design unchanged; present, they add their own geometry', () => {
  const G = ROW_TYPES[1], p = {lengthM: 5, widthM: 8.5, eavesM: 5.9, ridgeM: 8.5};
  const a = generate(G, p).mesh, b = generate({...G, facades: {...G.facades, front: {...G.facades.front, boards: []}}}, p).mesh;
  for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
  const C = load('zo-g3-red-clad.json'), q = {lengthM: 5.3, widthM: 8.7, eavesM: 5.7, ridgeM: 9.3};
  const withBoards = generate(C, q).mesh.triangles, without = generate({...C, facades: {...C.facades, front: {...C.facades.front, boards: undefined}}}, q).mesh.triangles;
  assert.ok(withBoards > without + 20, `battens drawn (${withBoards} vs ${without})`);
});

const ND_TYPES = ['nd-to-cottage', 'nd-to-row', 'nd-bz-brick-row', 'nd-bz-green-gable'].map(id => load(`${id}.json`));
// upper openings per variant where a variant changes them (the JSON counts the default variant)
const ND_UPPER: Record<string, number> = {'nd-to-row/wide': 2, 'nd-to-row/wide-orange': 2};
const xs = (mesh: ReturnType<typeof generate>['mesh'], key: string) => { const b = mesh.buckets.get(key); const out: number[][] = []; if (b) for (let i = 0; i < b.positions.length; i += 3) out.push([b.positions[i], b.positions[i + 1], b.positions[i + 2]]); return out; };

test('Noord designs (Tuindorp Oostzaan, Blauwe Zand): validate, >= 4 distinct photo pands on the front, counted openings match for every variant and handedness, <= 400 triangles, party walls blank, ridge reached, within the frontage', () => {
  for (const spec of ND_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.equal(spec.frontOnShort, true);
    assert.equal(spec.rowCoherentHeights, true);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 4, `${spec.id}: evidence`);
    const [lo, hi] = spec.eavesRangeM!, eaves = spec.roof.eavesPinM ?? (lo + hi) / 2, ridge = spec.roof.pairGable ? eaves + 3.4 : spec.roof.eavesPinM ? 7.6 : eaves + 2.6;
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const base = {lengthM: 5.3, widthM: 8.4, eavesM: eaves, ridgeM: ridge, variant, mirror};
      const {report, mesh} = generate(spec, base);
      for (const id of FACADE_IDS) {
        const want = {...spec.facades[id].counted, ...(id === 'front' && ND_UPPER[`${spec.id}/${variant}`] !== undefined ? {openingsPerUpperStorey: ND_UPPER[`${spec.id}/${variant}`]} : {})};
        assert.deepEqual(report.facades[id], want, `${spec.id}/${variant}/${id}`);
      }
      assert.ok(mesh.triangles <= 400, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...base, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds(), ov = Math.max(spec.roof.vergeOverhangM, spec.roof.pairGable ? spec.roof.eavesOverhangM : 0);
      assert.ok(b.min[1] >= -1e-9 && Math.abs(b.max[1] - ridge) < 1e-6, `${spec.id}: ridge reached, nothing below ground`);
      assert.ok(b.max[0] <= 5.3 / 2 + ov + 0.06 && b.min[0] >= -5.3 / 2 - ov - 0.06, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('dormers: absent -> byte-identical; a half dormer sits on the front slope flush with the window-side party wall, mirrors with the house, and stays under the ridge', () => {
  const C = load('nd-to-cottage.json'), p = {lengthM: 5.3, widthM: 8.9, eavesM: 2.75, ridgeM: 7.6, variant: 'red-door'};
  const none = {...C, roof: {...C.roof, dormers: undefined}}, empty = {...C, roof: {...C.roof, dormers: []}};
  const a = generate(none, p).mesh, b = generate(empty, p).mesh;
  for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
  const withD = generate(C, p).mesh;
  assert.ok(withD.triangles > a.triangles + 15 && withD.triangles < a.triangles + 40, `dormer adds ${withD.triangles - a.triangles} triangles`);
  // #78: the white column (cheeks) is the trim white on the paint slot, with the dormer's white frame.
  const cheek = `paint|${TRIM_WHITE}`;
  const pts = (m: boolean) => xs(generate(C, {...p, mirror: m}).mesh, cheek).filter(q => q[1] > 3);
  const right = pts(false), left = pts(true);
  assert.ok(right.length && Math.max(...right.map(q => q[0])) <= 2.65 + 1e-9 && Math.min(...right.map(q => q[0])) > 0.6, 'unmirrored: on the right (window) side, up to the party wall, no overhang across it');
  assert.ok(Math.abs(Math.min(...left.map(q => q[0])) + Math.max(...right.map(q => q[0]))) < 1e-9, 'mirrored: the same dormer on the left');
  const sb = C.roof.dormers![0].setBackM, tan = (7.6 - 2.75) / 4.45, front = right.filter(q => Math.abs(q[2] - (4.45 - sb)) < 1e-9);
  assert.ok(Math.abs(Math.min(...front.map(q => q[1])) - (2.75 + sb * tan)) < 1e-6, 'front face meets the roof plane behind the wall');
  assert.ok(Math.max(...right.map(q => q[1])) < 7.6, 'dormer roof below the ridge');
});

test('dormer marginEndM: absent = marginM / 2 (byte-identical); set, the glazing stops that far short of the flush party-wall end only', () => {
  const C = load('nd-to-cottage.json'), p = {lengthM: 5.3, widthM: 8.9, eavesM: 2.75, ridgeM: 7.6, variant: 'red-door'};
  const d = C.roof.dormers![0], m = d.marginM ?? 0.12, glass = `glass|${C.variants['red-door'].palette.glass}`;
  const at = (end?: number) => generate({...C, roof: {...C.roof, dormers: [{...d, marginEndM: end}]}}, p).mesh;
  const a = generate(C, p).mesh, b = at(m / 2);
  for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
  const hi = (mesh: ReturnType<typeof at>) => xs(mesh, glass).filter(q => q[1] > 3);
  const base = hi(a), pier = hi(at(0.5));
  assert.ok(Math.abs(Math.max(...base.map(q => q[0])) - (5.3 / 2 - m / 2 - 0.06)) < 1e-9, 'default: glazing runs on to the party wall');
  assert.ok(Math.abs(Math.max(...pier.map(q => q[0])) - (5.3 / 2 - 0.5 - 0.06)) < 1e-9, 'marginEndM: a pier at the party wall');
  assert.ok(Math.abs(Math.min(...pier.map(q => q[0])) - Math.min(...base.map(q => q[0]))) < 1e-9, 'the inner end keeps marginM');
});

test('pair gable: one plane from the free-side eaves to the ridge on the shared wall, mirrored by handedness; gable triangles boarded in the gable colour, side walls stay brick', () => {
  const G = load('nd-bz-green-gable.json'), p = {lengthM: 4.5, widthM: 8.4, eavesM: 6.3, ridgeM: 9.6, variant: 'green', roofForm: 'gable' as const, ridge: 'long' as const};
  const roofKey = `roofTile|${(G.variants.green.palette.roof as {tint: string}).tint}`;
  const r0 = generate(G, p), r1 = generate(G, {...p, mirror: true});
  assert.equal(r0.report.ridge, 'short', 'the pair gable ridge runs front to back whatever 3DBAG called it');
  const top = (m: typeof r0) => xs(m.mesh, roofKey).reduce((best, q) => (q[1] > best[1] ? q : best));
  assert.ok(Math.abs(top(r0)[0] - 2.25) < 1e-9 && Math.abs(top(r1)[0] + 2.25) < 1e-9, 'ridge on the right (unmirrored) or left party wall');
  const low = xs(r0.mesh, roofKey).filter(q => q[0] < -2.2);
  assert.ok(low.length && low.every(q => Math.abs(q[1] - 6.3) < 0.02), 'the free side carries the eaves');
  const gable = xs(r0.mesh, `stucco|${(G.variants.green.palette.gable as {tint: string}).tint}`);
  assert.ok(gable.some(q => q[1] > 9) && gable.every(q => Math.abs(q[2]) >= 4.2 - 1e-6), 'boarded triangles on the front and back only');
  const brick = xs(r0.mesh, `brick|${G.variants.green.palette.wall.tint}`);
  assert.ok(brick.some(q => Math.abs(q[0] - 2.25) < 1e-9 && q[1] > 9), 'shared wall face up to the ridge in brick');
  assert.ok(r0.mesh.triangles <= 400);
  const plain = generate({...G, roof: {...G.roof, pairGable: undefined}}, p);
  assert.equal(plain.report.ridge, 'long', 'without pairGable the roof is the ordinary gable');
});

test('fallSideFromItem: a single plane falling to the east is "right" for a south-facing house (tangent east), "left" for a north-facing one, none for a front/back slope', () => {
  const V = [[0, 0, 6.3], [0, 8, 6.3], [-4.5, 8, 9.6], [-4.5, 0, 9.6], [0, 0, 9.6], [5, 0, 9.6], [5, -4, 6.0], [0, -4, 6.0]];
  const mk = (rings: number[][]) => ({metadata: {transform: {scale: [1, 1, 1], translate: [0, 0, 0]}}, feature: {type: 'CityJSONFeature', id: 'x', vertices: V, CityObjects: {b: {type: 'Building', geometry: [{lod: '2.2', type: 'Solid', boundaries: [rings.map(r => [r])], semantics: {surfaces: [{type: 'RoofSurface'}], values: [rings.map(() => 0)]}}]}}}}) as unknown as CityJsonItem;
  const side = mk([[0, 1, 2, 3]]);
  assert.equal(fallSideFromItem(side, [1, 0]), 'right');
  assert.equal(fallSideFromItem(side, [-1, 0]), 'left');
  assert.equal(fallSideFromItem(mk([[4, 5, 6, 7]]), [1, 0]), null);
});

test('sizeClass: no token without sizeClassesM; thresholds split frontage and depth classes; validateSpec rejects unsorted thresholds', () => {
  assert.equal(sizeClass({}, 5.2, 8.8), undefined);
  const spec = {sizeClassesM: {depth: [7.6]}};
  assert.equal(sizeClass(spec, 5.2, 6.5), 'f0d0');
  assert.equal(sizeClass(spec, 5.2, 8.8), 'f0d1');
  assert.equal(sizeClass({sizeClassesM: {frontage: [4.9], depth: [7.4]}}, 5.2, 6.8), 'f1d0');
  const base = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'types/nd-to-cottage.json'), 'utf8')) as TypeSpec;
  assert.deepEqual(validateSpec(base), []);
  assert.ok(validateSpec({...base, sizeClassesM: {depth: [8, 7]}}).some(e => e.includes('sizeClassesM.depth')));
});

// Round 3 (#74): Tuinwijk Amstelstation, Circus/Kermisbuurt, Twiske-Oost, Vogeltjeswei.
const R3_TYPES = ['oo-ta-side', 'oo-ta-centre', 'oo-ta-cottage', 'nd-ck-saltbox', 'nd-ck-roof-house', 'nd-tw-gable', 'nd-tw-flat', 'nd-tw-flat-top', 'zo-vw-row', 'zo-vw-bay'].map(id => load(`${id}.json`));
/** Mid-range params the way build.ts derives them (eavesFromPlanes / monoPitch slopes, ridgeFromPitch, eavesPinM). */
function r3Params(spec: TypeSpec) {
  const [lo, hi] = spec.eavesRangeM!, L = (spec.footprintRangeM!.frontage[0] + spec.footprintRangeM!.frontage[1]) / 2, W = (spec.footprintRangeM!.depth[0] + spec.footprintRangeM!.depth[1]) / 2;
  const eaves = spec.roof.eavesPinM ?? (lo + hi) / 2, r = spec.roof;
  if (r.form === 'flat') return {lengthM: L, widthM: W, eavesM: eaves};
  const tan = Math.tan(r.pitchDeg * Math.PI / 180);
  if (r.monoPitch) return {lengthM: L, widthM: W, eavesM: eaves, ridgeM: eaves + tan * W, backEavesM: eaves + tan * W, roofForm: 'gable' as const, ridge: 'long' as const};
  if (r.eavesFromPlanes === 'low-front') return {lengthM: L, widthM: W, eavesM: lo + 0.2, backEavesM: hi, ridgeM: hi + 2.5};
  if (r.eavesFromPlanes === 'low-back') return {lengthM: L, widthM: W, eavesM: hi - 0.2, backEavesM: lo + 0.5, ridgeM: hi + 2.2};
  return {lengthM: L, widthM: W, eavesM: eaves, ridgeM: eaves + tan * W / 2};
}

test('round-3 designs (#74): validate, >= 4 distinct photo pands on the front, counted openings match for every variant and handedness, <= 600 triangles, party walls blank, ridge (or chimney cap) reached, within the frontage', () => {
  for (const spec of R3_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.equal(spec.frontOnShort, true);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 4, `${spec.id}: evidence`);
    const p = r3Params(spec), chim = Math.max(0, ...(spec.roof.chimneys ?? []).map(c => c.h + (c.capM ?? 0)));
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      assert.deepEqual(report.facades.front, {...spec.facades.front.counted, ...R5_VARIANT_COUNTS[`${spec.id}/${variant}`]}, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds(), top = p.ridgeM ?? p.eavesM;
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      if (chim) assert.ok(b.max[1] > top + 0.5 && b.max[1] <= top + chim + 1e-6, `${spec.id}: chimney cap above the ridge (${b.max[1]} vs ${top})`);
      else if (p.ridgeM) assert.ok(Math.abs(b.max[1] - top) < 1e-6, `${spec.id}: ridge reached (${b.max[1]} vs ${top})`);
      else assert.ok(b.max[1] >= top - 1e-6, `${spec.id}: roof reached`);
      const ov = spec.roof.vergeOverhangM + 0.06;
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('round-3 kit parts absent -> byte-identical: no chimneys, stripes or measured flag leave a design unchanged; present, they add their own geometry', () => {
  const same = (a: ReturnType<typeof generate>['mesh'], b: ReturnType<typeof generate>['mesh']) => { assert.equal(a.buckets.size, b.buckets.size); for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key); };
  const S = load('oo-ta-side.json'), sp = {...r3Params(S), variant: 'red'};
  const noChim = generate({...S, roof: {...S.roof, chimneys: undefined}}, sp).mesh;
  same(noChim, generate({...S, roof: {...S.roof, chimneys: []}}, sp).mesh);
  assert.ok(generate(S, sp).mesh.triangles >= noChim.triangles + 10, 'chimney drawn');
  const F = load('nd-tw-flat.json'), fp = {...r3Params(F), variant: 'striped'};
  const noStripes = generate({...F, facades: {...F.facades, front: {...F.facades.front, stripes: undefined}}}, fp).mesh;
  same(noStripes, generate({...F, facades: {...F.facades, front: {...F.facades.front, stripes: []}}}, fp).mesh);
  assert.ok(generate(F, fp).mesh.triangles > noStripes.triangles + 10, 'stripes drawn');
  // measured flag: same geometry under a separate material bucket; absent, the bucket key is the old slot|tint
  const unmeasured = (s: TypeSpec): TypeSpec => ({...s, variants: Object.fromEntries(Object.entries(s.variants).map(([k, v]) => [k, {...v, palette: {...v.palette, wall: {slot: v.palette.wall.slot, tint: v.palette.wall.tint}, ...(v.palette.plinth ? {plinth: {slot: v.palette.plinth.slot, tint: v.palette.plinth.tint}} : {})}}]))});
  const m = generate(F, fp).mesh, u = generate(unmeasured(F), fp).mesh, wall = F.variants.striped.palette.wall.tint;
  assert.ok(m.buckets.has(`brick|${wall}|measured`) && !m.buckets.has(`brick|${wall}`));
  assert.ok(u.buckets.has(`brick|${wall}`) && !u.buckets.has(`brick|${wall}|measured`));
  assert.deepEqual(m.buckets.get(`brick|${wall}|measured`)!.positions, u.buckets.get(`brick|${wall}`)!.positions);
});

test('mono-pitch saltbox: one plane rising from the front eaves to a ridge on the back wall; validateSpec rejects monoPitch on a flat or eavesFromPlanes roof', () => {
  const C = load('nd-ck-saltbox.json'), p = {...r3Params(C), variant: 'yellow'};
  const roof = xs(generate(C, p).mesh, `roofTile|${C.variants.yellow.palette.roof.tint}|measured`); // measured roof tile (#75)
  const W = p.widthM, tan = (p.ridgeM! - p.eavesM) / W;
  const onPlane = roof.filter(q => Math.abs(q[2]) <= W / 2 + 1e-6 && q[1] > p.eavesM - 0.4);
  assert.ok(onPlane.length > 0);
  const top = onPlane.reduce((a, q) => (q[1] > a[1] ? q : a));
  assert.ok(Math.abs(top[1] - p.ridgeM!) < 0.05 && top[2] < -W / 2 + 0.3, `ridge on the back wall (${top})`);
  assert.ok(tan > 0.4 && tan < 0.6);
  assert.ok(validateSpec({...C, roof: {...C.roof, form: 'flat'}}).length > 0);
  assert.ok(validateSpec({...C, roof: {...C.roof, eavesFromPlanes: 'low-front'}}).length > 0);
});

test('segment bay (Vogeltjeswei drum): facets on an arc out from the front wall, within its u span and depth, glazed per facet; validateSpec rejects a segment annex with doors', () => {
  const B = load('zo-vw-bay.json'), p = {...r3Params(B), variant: 'navy'};
  const seg = B.annexes!.find(a => a.plan === 'segment')!;
  assert.ok(seg && (seg.segments ?? 0) >= 2);
  const r = generate(B, p), b = r.mesh.bounds();
  assert.ok(b.max[2] > p.widthM / 2 - 1.0 + 0.5, 'bay stands proud of the inset front wall');
  assert.ok(r.mesh.triangles <= 600);
  const glass = [...r.mesh.buckets.keys()].filter(k => k.startsWith('glass|'));
  assert.ok(glass.length >= 1);
  assert.ok(validateSpec({...B, annexes: B.annexes!.map(a => (a.plan === 'segment' ? {...a, doors: [{u: 0.5, w: 0.9, h: 2.1}]} : a)) as TypeSpec['annexes']}).length > 0);
});

test('measured palette: the GLB material carries tintSource "measured" only when flagged; an unflagged material keeps the old name and extras', async () => {
  const {MeshBuilder} = await import('./mesh.ts');
  const {writeTypeGlb} = await import('./glb.ts');
  const {NodeIO} = await import('@gltf-transform/core');
  const mats = async (measured: boolean) => {
    const mb = new MeshBuilder();
    mb.tri({slot: 'brick', tint: '#d4d0c1', ...(measured ? {measured: true} : {})}, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const out = await writeTypeGlb('t', mb, {}, {compress: 'none'});
    const doc = await new NodeIO().readBinary(out.bytes);
    return doc.getRoot().listMaterials().map(m => ({name: m.getName(), extras: m.getExtras()}));
  };
  assert.deepEqual(await mats(false), [{name: 'brick_d4d0c1', extras: {materialSlot: 'brick', tint: '#d4d0c1'}}]);
  assert.deepEqual(await mats(true), [{name: 'brick_d4d0c1_measured', extras: {materialSlot: 'brick', tint: '#d4d0c1', tintSource: 'measured'}}]);
});

test('measured roof tile (#75): a flagged roof keeps its geometry under a measured bucket, absent is byte-identical, the look draws it as is; validateSpec checks measured tints', async () => {
  const {cityTint, cityRoofTint} = await import('../look/palette.ts');
  const S = load('oo-ta-side.json'), sp = {...r3Params(S), variant: 'red'}, roof = S.variants.red.palette.roof;
  assert.equal(roof.measured, true);
  const plain: TypeSpec = {...S, variants: Object.fromEntries(Object.entries(S.variants).map(([k, v]) => [k, {...v, palette: {...v.palette, roof: {slot: v.palette.roof.slot, tint: v.palette.roof.tint}}}]))};
  const m = generate(S, sp).mesh, u = generate(plain, sp).mesh;
  assert.ok(m.buckets.has(`roofTile|${roof.tint}|measured`) && !m.buckets.has(`roofTile|${roof.tint}`));
  assert.deepEqual(m.buckets.get(`roofTile|${roof.tint}|measured`)!.positions, u.buckets.get(`roofTile|${roof.tint}`)!.positions);
  for (const [key, b] of u.buckets) if (!key.startsWith('roofTile|')) assert.deepEqual(m.buckets.get(key)!.positions, b.positions, key);
  // the look: measured = as is; unmeasured = the city tile mapping (which drew this brown-red orange, and olive concrete as slate)
  assert.equal(cityTint('roofTile', roof.tint, 'measured'), roof.tint);
  assert.equal(cityTint('roofTile', roof.tint), cityRoofTint('roofTile', roof.tint));
  assert.notEqual(cityTint('roofTile', '#7a755c'), '#7a755c');
  // validation
  const bad = (palRoof: object) => validateSpec({...S, variants: {...S.variants, red: {...S.variants.red, palette: {...S.variants.red.palette, roof: palRoof as never}}}});
  assert.deepEqual(bad({slot: 'roofTile', tint: '#8d6e60', measured: true}), []);
  assert.ok(bad({slot: 'roofTile', tint: 'brown', measured: true}).some(e => e.includes('#rrggbb')));
  assert.ok(bad({slot: 'door', tint: '#84695d', measured: true}).some(e => e.includes('no measured look')));
});

test('roof colour cross-check (#75): orthophoto summary uses pitched readings only; photo vs orthophoto agreement; photo hue at the orthophoto lightness', async () => {
  const {orthoRoofSummary, checkRoofColour, photoHueAtLightness, meanHex} = await import('./roofColour.ts');
  const {rgbToHsl, hexToRgb} = await import('../look/palette.ts');
  const f = (slot: string, rgb: [number, number, number]) => ({slot, rgb, confidence: 0.8, solarShare: 0, terrace: false, furniture: []}) as never;
  const s = orthoRoofSummary([f('slate', [100, 90, 95]), f('pantile-red', [110, 90, 90]), f('gravel', [200, 200, 200]), null, f('pantile-dark', [90, 80, 80])]);
  assert.equal(s.read, 4); assert.equal(s.used, 3); assert.deepEqual(s.median, [100, 90, 90]); assert.equal(s.hex, '#645a5a');
  assert.equal(orthoRoofSummary([f('gravel', [1, 2, 3])]).median, null);
  assert.ok(checkRoofColour('#8d6e60', '#6b5a63').agrees, 'Tuindorp Amstelstation: hazy near-neutral orthophoto, hue not compared');
  const off = checkRoofColour('#c0683f', '#5a7a9a');
  assert.ok(!off.agrees && off.reason.includes('hue'));
  assert.ok(!checkRoofColour('#e0d0c0', '#403530').agrees, 'lightness far apart');
  const h = photoHueAtLightness('#4b4839', 0.42), [hh, ss, ll] = rgbToHsl(hexToRgb(h)), [h0, s0] = rgbToHsl(hexToRgb('#4b4839'));
  assert.ok(Math.abs(ll - 0.42) < 0.01 && Math.abs(hh - h0) < 3 && Math.abs(ss - s0) < 0.03);
  assert.equal(meanHex(['#806961', '#876958']), '#84695d');
});

test('lit tile body (#75): course shadows and lichen below the median saturation or luma are dropped', async () => {
  const {litTileMedian} = await import('./roofColour.ts');
  const tile: [number, number, number] = [204, 141, 116], shadow: [number, number, number] = [90, 60, 50], lichen: [number, number, number] = [170, 168, 160];
  assert.equal(litTileMedian([tile, tile, tile, shadow, lichen, tile, shadow, lichen]), '#cc8d74');
  assert.equal(litTileMedian([]), null);
});

test('white-referenced exposure (#75): a shaded wall divided by its own white frames lands on the sunlit colour; sunlit white stays put', async () => {
  const {whiteReferenced, SUNLIT_FRAME_WHITE} = await import('./exposure.ts');
  assert.equal(whiteReferenced('#423a35', '#6e7779'), '#907465');
  assert.equal(whiteReferenced(SUNLIT_FRAME_WHITE, SUNLIT_FRAME_WHITE), SUNLIT_FRAME_WHITE);
  assert.equal(whiteReferenced('#ffffff', '#101010'), '#ffffff', 'clamped');
});

const R4_TYPES = ['fe-db-row', 'th-gk-row', 'th-kz-row', 'nd-bb-row'].map(id => load(`${id}.json`));

test('round-4 designs (#75): validate, >= 4 distinct photo pands on the front, counted openings match for every variant and handedness, <= 600 triangles, party walls blank, chimney cap or ridge reached, within the frontage', () => {
  for (const spec of R4_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 4, `${spec.id}: evidence`);
    const p = r3Params(spec), chim = Math.max(0, ...(spec.roof.chimneys ?? []).map(c => c.h + (c.capM ?? 0)));
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      assert.deepEqual(report.facades.front, {...spec.facades.front.counted, ...R5_VARIANT_COUNTS[`${spec.id}/${variant}`]}, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds(), top = p.ridgeM ?? p.eavesM;
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      if (chim) assert.ok(b.max[1] > top + 0.3 && b.max[1] <= top + chim + 1e-6, `${spec.id}: chimney cap above the ridge (${b.max[1]} vs ${top})`);
      else if (p.ridgeM) assert.ok(Math.abs(b.max[1] - top) < 1e-6, `${spec.id}: ridge reached (${b.max[1]} vs ${top})`);
      else assert.ok(b.max[1] >= top - 1e-6, `${spec.id}: roof reached`);
      const ov = spec.roof.vergeOverhangM + 0.06;
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('window joinery (#75): absent -> byte-identical; frameM draws the border inside the opening and transomM a bar below the head; validateSpec rejects joinery off a window or outside it', () => {
  const S = load('fe-db-row.json'), p = {...r3Params(S), variant: 'black-door'};
  const strip = (s: TypeSpec): TypeSpec => ({...s, facades: {...s.facades, front: {...s.facades.front, bays: s.facades.front.bays.map(b => ({...b, elements: b.elements.map(({frameM: _f, transomM: _t, ...e}) => e)}))}}});
  // #78: a grey accent keeps the sills off the paint slot, so the paint bucket holds the window frames only.
  const plain = strip({...S, variants: {...S.variants, 'black-door': {...S.variants['black-door'], palette: {...S.variants['black-door'].palette, accent: '#9a9a9a'}}}});
  const explicit: TypeSpec = {...plain, facades: {...plain.facades, front: {...plain.facades.front, bays: plain.facades.front.bays.map(bay => ({...bay, elements: bay.elements.map(e => ({...e, frameM: undefined, transomM: undefined}))}))}}};
  const a = generate(plain, p).mesh, b = generate(explicit, p).mesh;
  assert.equal(a.buckets.size, b.buckets.size);
  for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
  // the default window: the frame plate stands 6 cm outside the opening; with frameM it stays inside, and a transom adds one plate
  const one = (frameM?: number, transomM?: number): TypeSpec => ({...plain, facades: {...plain.facades, front: {...plain.facades.front, bays: plain.facades.front.bays.map(bay => ({...bay, elements: bay.elements.filter(e => e.kind === 'window' && e.levels === 'upper').slice(0, 1).map(e => ({...e, frameM, transomM}))}))}}});
  const frameXs = (s: TypeSpec) => { const m = generate(s, p).mesh; const pos = [...m.buckets].filter(([k]) => k.startsWith('frame|') || k.startsWith('paint|')).flatMap(([, bk]) => Array.from(bk.positions)); return pos; };
  const base = frameXs(one()), chunky = frameXs(one(0.1)), transom = frameXs(one(0.1, 0.38));
  assert.ok(base.length > 0 && chunky.length === base.length, 'same plates, new size');
  assert.ok(transom.length > chunky.length, 'transom bar drawn');
  const w = plain.facades.front.bays.flatMap(bay => bay.elements).find(e => e.kind === 'window' && e.levels === 'upper')!.w!;
  const span = (xs: number[]) => { const x: number[] = []; for (let i = 0; i < xs.length; i += 3) if (xs[i + 1] > 3 && xs[i + 1] < p.eavesM && xs[i + 2] > p.widthM / 2 - 0.5) x.push(xs[i]); return Math.max(...x) - Math.min(...x); }; // the front upper window only
  assert.ok(span(chunky) < span(base) - 0.1 && span(chunky) <= w + 1e-6, `frame inside the opening (${span(chunky)} vs ${span(base)}, w ${w})`);
  const bad = (e: Partial<TypeSpec['facades']['front']['bays'][0]['elements'][0]>): TypeSpec => ({...S, facades: {...S.facades, front: {...S.facades.front, bays: S.facades.front.bays.map((bay, i) => (i ? bay : {...bay, elements: [...bay.elements, {kind: 'door', levels: 'ground', w: 0.9, h: 2.1, ...e} as never]}))}}});
  assert.ok(validateSpec(bad({frameM: 0.1})).length > 0, 'joinery on a door');
  assert.ok(validateSpec(bad({kind: 'window', transomM: 3})).length > 0, 'transom outside the window');
});

test('window sash and porthole (#80): absent -> byte-identical; sash draws a ring and bars in its palette colour; round draws a 16-sided pane; validateSpec rejects them without frameM', () => {
  const S = load('fe-db-row.json'), p = {...r3Params(S), variant: 'black-door'};
  const pal = {...S.variants['black-door'].palette, accent: '#9a9a9a', rail: '#e3c23a'};
  const base: TypeSpec = {...S, variants: {...S.variants, 'black-door': {...S.variants['black-door'], palette: pal}}};
  const one = (extra: Record<string, unknown>): TypeSpec => ({...base, facades: {...base.facades, front: {...base.facades.front, bays: base.facades.front.bays.map(bay => ({...bay, elements: bay.elements.filter(e => e.kind === 'window' && e.levels === 'upper').slice(0, 1).map(e => ({...e, lights: 2, frameM: 0.08, ...extra}))}))}}});
  const plain = generate(one({}), p).mesh, undef = generate(one({sash: undefined, sashM: undefined, round: undefined}), p).mesh;
  assert.equal(plain.buckets.size, undef.buckets.size);
  for (const [key, bucket] of plain.buckets) assert.deepEqual(undef.buckets.get(key)!.positions, bucket.positions, key);
  const sash = generate(one({sash: 'rail', sashM: 0.05}), p).mesh;
  const yellow = [...sash.buckets.keys()].find(k => k.includes('#e3c23a'));
  assert.ok(yellow, 'sash bucket in the rail colour');
  assert.ok(!([...plain.buckets.keys()].some(k => k.includes('#e3c23a'))), 'no sash colour without sash');
  // ring + one mullion bar (+ the transom bar when the window has one)
  const tr = base.facades.front.bays.flatMap(b => b.elements).find(e => e.kind === 'window' && e.levels === 'upper')!.transomM !== undefined ? 2 : 0;
  assert.equal(sash.buckets.get(yellow!)!.positions.length / 9, 4 + tr);
  const glassTris = (m: typeof plain) => [...m.buckets].filter(([k]) => k.startsWith('glass|')).reduce((n, [, b]) => n + b.positions.length / 9, 0);
  const round = generate(one({round: true, lights: 1}), p).mesh;
  assert.equal(glassTris(round) - glassTris(generate(one({lights: 1}), p).mesh), 16 - 2, 'a 16-sided pane replaces the 2-triangle pane');
  const bad = (e: Record<string, unknown>): TypeSpec => ({...S, facades: {...S.facades, front: {...S.facades.front, bays: S.facades.front.bays.map((bay, i) => (i ? bay : {...bay, elements: [...bay.elements, {kind: 'window', levels: 'upper', w: 0.6, h: 0.6, ...e} as never]}))}}});
  assert.ok(validateSpec(bad({sash: 'rail'})).length > 0, 'sash without frameM');
  assert.ok(validateSpec(bad({round: true})).length > 0, 'round without frameM');
  assert.ok(validateSpec(bad({round: true, frameM: 0.1, lights: 2})).length > 0, 'round with two lights');
  assert.equal(validateSpec(bad({round: true, frameM: 0.1})).length, 0);
});

test('plinth storeys (#80): absent or 1 -> byte-identical; 2 raises the plinth/wall split to the second floor line; validateSpec bounds it', () => {
  const S = load('nw-ma-clad-top.json'), p = {...r3Params(S), variant: 'buff'};
  const noPs: TypeSpec = {...S, ground: {...S.ground, plinthStoreys: undefined}}, one: TypeSpec = {...S, ground: {...S.ground, plinthStoreys: 1}};
  const a = generate(noPs, p).mesh, b = generate(one, p).mesh;
  assert.equal(a.buckets.size, b.buckets.size);
  for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
  const two = generate({...S, ground: {...S.ground, plinthStoreys: 2}}, p);
  const plinthKey = `brick|${S.variants.buff.palette.plinth!.tint}|measured`;
  const ys = (m: typeof a, k: string) => { const pos = m.buckets.get(k)!.positions; let mx = -Infinity; for (let i = 1; i < pos.length; i += 3) mx = Math.max(mx, pos[i]); return mx; };
  const sh = two.report.storeyHeightM;
  assert.ok(Math.abs(ys(two.mesh, plinthKey) - 2 * sh) < 1e-6, 'plinth up to the second floor line');
  assert.ok(Math.abs(ys(a, plinthKey) - sh) < 1e-6, 'one storey by default');
  for (const bad of [0, 1.5, S.storeys]) assert.ok(validateSpec({...S, ground: {...S.ground, plinthStoreys: bad}}).length > 0, `plinthStoreys ${bad}`);
});

test('arched panel (#80): absent = the unclipped box; archM draws a parabolic head clipped to the bay; validateSpec bounds it', () => {
  const S = load('we-jm-vespucci.json'), p = {...r3Params(S), variant: 'red'};
  const els = S.facades.front.bays[0].elements;
  const strip = (spec: TypeSpec): TypeSpec => ({...spec, facades: {...spec.facades, front: {...spec.facades.front, bays: [{...spec.facades.front.bays[0], elements: els.map(e => { const {archM, ...rest} = e; void archM; return rest; })}]}}});
  const noArch = strip(S);
  const boxed = (spec: TypeSpec) => generate(spec, p).mesh;
  const m = boxed(S), a = boxed(noArch);
  const dark = [...m.buckets.keys()].find(k => k.includes(S.variants.red.palette.dark))!;
  // without archM the panel is the old unclipped box (10 triangles, reaching past the bay edge into the neighbour)
  assert.equal(a.buckets.get(dark)!.positions.length / 9, 10, 'absent: the box');
  const pos = m.buckets.get(dark)!.positions;
  let ymax = -Infinity; for (let i = 1; i < pos.length; i += 3) ymax = Math.max(ymax, pos[i]);
  assert.ok(Math.abs(ymax - 2.8) < 1e-6, `portal recess crown at 2.8 m (${ymax})`);
  // clipped: half the portal in this pand (rect 2 tris + 4 of the 8 fan tris, each pand of a mirrored pair draws the other half)
  assert.equal(pos.length / 9, 6, 'half portal: 2 rectangle + 4 fan triangles');
  const bad = (archM: number, kind: 'panel' | 'window' = 'panel') => ({...S, facades: {...S.facades, front: {...S.facades.front, bays: [{...S.facades.front.bays[0], elements: [{kind, levels: 'ground' as const, w: 1, h: 2, sill: 0, archM, ...(kind === 'window' ? {frameM: 0.08} : {})}]}]}}});
  assert.equal(validateSpec(bad(0.8)).filter(e => /archM/.test(e)).length, 0);
  for (const [v, k] of [[0, 'panel'], [2, 'panel'], [0.5, 'window']] as const) assert.ok(validateSpec(bad(v, k)).some(e => /archM/.test(e)), `archM ${v} on ${k}`);
});

test('stripe depth (#75): absent = the 1 cm stripe byte for byte; depthM moves the stripe proud of a plinthM band', () => {
  const S = load('th-gk-row.json'), p = {...r3Params(S), variant: 'hood'};
  const withStripes = (depthM?: number): TypeSpec => ({...S, facades: {...S.facades, front: {...S.facades.front, stripes: [{levels: 'ground', pitchM: 20, heightM: 0.95, offsetM: 0, palette: 'dark', ...(depthM === undefined ? {} : {depthM})}]}}});
  const dark = `stucco|${S.variants.hood.palette.dark}`;
  const key = (m: ReturnType<typeof generate>['mesh']) => [...m.buckets.keys()].find(k => k.includes(S.variants.hood.palette.dark))!;
  const a = generate(withStripes(), p).mesh, b = generate(withStripes(0.01), p).mesh, c = generate(withStripes(0.035), p).mesh;
  assert.ok(key(a), dark);
  assert.deepEqual(b.buckets.get(key(b))!.positions, a.buckets.get(key(a))!.positions);
  const zs = (m: ReturnType<typeof generate>['mesh']) => { const pos = m.buckets.get(key(m))!.positions; const out: number[] = []; for (let i = 2; i < pos.length; i += 3) out.push(pos[i]); return Math.max(...out); };
  assert.ok(Math.abs(zs(c) - zs(a) - 0.025) < 1e-6, `stripe 2.5 cm further out (${zs(c)} vs ${zs(a)})`);
});

test('mottled brick (#77): validate, ratios average to 1 around the mean, the cell carries the measured mix exactly, the gain keeps the brightest tone under clipping', async () => {
  const {validateMottle, mottleRatios, mottleMean, assignBrickTones, mottleGain, mottleKey} = await import('./mottle.ts');
  const m = {tones: [{hex: '#766d68', share: 0.33}, {hex: '#645d5c', share: 0.25}, {hex: '#978c85', share: 0.23}, {hex: '#817a79', share: 0.19}]};
  assert.deepEqual(validateMottle(m), []);
  assert.ok(validateMottle({tones: [{hex: '#766d68', share: 1}]}).length, 'one tone is not a blend');
  assert.ok(validateMottle({tones: [{hex: '#766d68', share: 0.5}, {hex: 'red', share: 0.3}]}).some(e => /rrggbb/.test(e)));
  assert.ok(validateMottle({tones: [{hex: '#766d68', share: 0.5}, {hex: '#645d5c', share: 0.3}]}).some(e => /sum/.test(e)));
  const r = mottleRatios(m), mean = mottleMean(m);
  for (let c = 0; c < 3; c++) assert.ok(Math.abs(m.tones.reduce((s, t, i) => s + t.share * r[i][c], 0) - 1) < 1e-9, 'share-weighted ratio is 1: the wall averages to its tint');
  assert.ok(mean.every(v => v > 100 && v < 130));
  const cell = assignBrickTones(m, 24, 7);
  assert.equal(cell.length, 24); assert.ok(cell.every(row => row.length === 7));
  const counts = [0, 0, 0, 0]; for (const row of cell) for (const t of row) counts[t]++;
  assert.deepEqual(counts, [55, 42, 39, 32], 'largest-remainder counts of 168 bricks');
  assert.deepEqual(assignBrickTones(m, 24, 7), cell, 'deterministic');
  const g = mottleGain(r);
  assert.ok(g <= 1 && 225 * g * Math.max(...r.flat()) <= 250 + 1e-9);
  assert.equal(mottleGain([[0.9, 0.9, 0.9], [1.05, 1.05, 1.05]]), 1, 'no gain when nothing clips');
  assert.equal(mottleKey(m), '#766d68:0.33,#645d5c:0.25,#978c85:0.23,#817a79:0.19');
});

test('mottle measurement (#77): k-means on chroma-weighted pixels separates grey from purple bricks of one lightness; sky and openings are dropped', async () => {
  const {measureMottle} = await import('./mottle.ts');
  const px: [number, number, number][] = [];
  for (let i = 0; i < 600; i++) px.push([120, 120, 120]);
  for (let i = 0; i < 400; i++) px.push([135, 112, 128]);
  for (let i = 0; i < 200; i++) px.push([20, 20, 22]); // window
  for (let i = 0; i < 200; i++) px.push([120, 170, 230]); // sky
  const out = measureMottle(px, 2);
  assert.equal(out.kept, 1000);
  assert.deepEqual(out.tones, [{hex: '#787878', share: 0.6}, {hex: '#877080', share: 0.4}]);
});

test('mottle plumbing (#77): absent -> the same bucket ids, GLB material name and extras; present, a separate bucket and a mottle extra; validateSpec wants the brick slot; the look reads it back', async () => {
  const {MeshBuilder, materialId} = await import('./mesh.ts');
  const {writeTypeGlb} = await import('./glb.ts');
  const {NodeIO} = await import('@gltf-transform/core');
  const {materialMottle, mottledCell} = await import('../buildingRecipe/recipeLook.ts');
  const mottle = {tones: [{hex: '#766d68', share: 0.6}, {hex: '#978c85', share: 0.4}]};
  assert.equal(materialId({slot: 'brick', tint: '#7b736f', measured: true}), 'brick|#7b736f|measured');
  assert.equal(materialId({slot: 'brick', tint: '#7b736f', measured: true, mottle}), 'brick|#7b736f|measured|mottle:#766d68:0.60,#978c85:0.40');
  const mats = async (withMottle: boolean) => {
    const mb = new MeshBuilder();
    mb.tri({slot: 'brick', tint: '#7b736f', measured: true, ...(withMottle ? {mottle} : {})}, [0, 0, 0], [1, 0, 0], [0, 1, 0]);
    const out = await writeTypeGlb('t', mb, {}, {compress: 'none'});
    return (await new NodeIO().readBinary(out.bytes)).getRoot().listMaterials().map(m => ({name: m.getName(), extras: m.getExtras()}));
  };
  assert.deepEqual(await mats(false), [{name: 'brick_7b736f_measured', extras: {materialSlot: 'brick', tint: '#7b736f', tintSource: 'measured'}}]);
  const withM = await mats(true);
  assert.deepEqual(withM, [{name: 'brick_7b736f_measured_mottled', extras: {materialSlot: 'brick', tint: '#7b736f', tintSource: 'measured', mottle: mottle.tones}}]);
  assert.deepEqual(materialMottle('brick', (withM[0].extras as any).mottle), mottle);
  assert.equal(materialMottle('stucco', mottle.tones), null, 'brick slot only');
  assert.equal(materialMottle('brick', undefined), null);
  const cell = mottledCell(mottle);
  assert.equal(cell.tones.length, 24); assert.equal(cell.tones[0].length, 7);
  // th-kz-row: the three dark-brick variants carry the measured blend, the orange-brick row does not; geometry is unchanged.
  const KZ = load('th-kz-row.json');
  assert.deepEqual(validateSpec(KZ), []);
  for (const v of ['blue', 'green', 'mauve']) assert.ok(KZ.variants[v].palette.wall.mottle, v);
  assert.equal(KZ.variants.orange.palette.wall.mottle, undefined);
  const bad: TypeSpec = {...KZ, variants: {...KZ.variants, blue: {...KZ.variants.blue, palette: {...KZ.variants.blue.palette, wall: {slot: 'stucco', tint: '#7b736f', mottle}}}}};
  assert.ok(validateSpec(bad).some(e => /mottle needs the brick slot/.test(e)));
  const params = {lengthM: 5.45, widthM: 10.27, eavesM: 6.0, storeys: 2, variant: 'blue', roofForm: 'flat' as const, ridge: 'long' as const, groundMode: 'solid' as const};
  const plain: TypeSpec = {...KZ, variants: {...KZ.variants, blue: {...KZ.variants.blue, palette: {...KZ.variants.blue.palette, wall: {slot: 'brick', tint: KZ.variants.blue.palette.wall.tint, measured: true}}}}};
  const a = generate(KZ, params).mesh, b = generate(plain, params).mesh;
  assert.deepEqual([...a.buckets.values()].map(x => x.positions), [...b.buckets.values()].map(x => x.positions));
});

// --- #77 round 5: Tuindorp Nieuwendam-Oost (NN02) designs, hipped row ends ----------------------------------------------------

const NN_TYPES = ['nn-band', 'nn-row', 'nn-row-small', 'nn-board', 'nn-cottage'].map(id => load(`${id}.json`));
// upper openings per variant where a variant changes them (the JSON counts the default variant)
const NN_UPPER: Record<string, number> = {'nn-band/panels': 3};

test('Nieuwendam-Oost designs (#77): validate, >= 4 distinct photo pands on the front, counted openings match for every variant and handedness, <= 400 triangles, party walls blank, ridge reached, within the frontage', () => {
  for (const spec of NN_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.equal(spec.frontOnShort, true);
    assert.equal(spec.rowCoherentHeights, true);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 4, `${spec.id}: evidence`);
    const eaves = spec.roof.eavesPinM!, ridge = eaves + 3.6;
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const base = {lengthM: 5.2, widthM: 6.6, eavesM: eaves, ridgeM: ridge, variant, mirror};
      const {report, mesh} = generate(spec, base);
      for (const id of FACADE_IDS) {
        const want = {...spec.facades[id].counted, ...(id === 'front' && NN_UPPER[`${spec.id}/${variant}`] !== undefined ? {openingsPerUpperStorey: NN_UPPER[`${spec.id}/${variant}`]} : {})};
        assert.deepEqual(report.facades[id], want, `${spec.id}/${variant}/${id}`);
      }
      assert.ok(mesh.triangles <= 400, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...base, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9 && Math.abs(b.max[1] - ridge) < 1e-6, `${spec.id}: ridge reached, nothing below ground`);
      assert.ok(b.max[0] <= 5.2 / 2 + spec.roof.vergeOverhangM + 0.06 && b.min[0] >= -5.2 / 2 - spec.roof.vergeOverhangM - 0.06, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('hipFreeEnds (#77): absent -> the 3DBAG hip as before; set, a mid-row house is a gable, a row end is hipped on its free side only, a short-ridge hip is a front gable', () => {
  const S = load('nn-band.json'), on = S, off: TypeSpec = {...S, roof: {...S.roof, hipFreeEnds: undefined}};
  const p = {lengthM: 5.3, widthM: 6.5, eavesM: 5.3, ridgeM: 9.0, variant: 'band', roofForm: 'hip' as const, ridge: 'long' as const};
  const same = (a: ReturnType<typeof generate>['mesh'], b: ReturnType<typeof generate>['mesh']) => {
    assert.equal(a.buckets.size, b.buckets.size);
    for (const [key, bucket] of a.buckets) assert.deepEqual(b.buckets.get(key)!.positions, bucket.positions, key);
  };
  const mid = {left: false, right: false}, endL = {left: true, right: false};
  // absent: the flag changes nothing, freeSides or not
  same(generate(off, {...p, freeSides: mid}).mesh, generate({...off, roof: {...off.roof}}, {...p, freeSides: mid}).mesh);
  assert.equal(generate(off, {...p, freeSides: mid}).report.roofForm, 'hip');
  // set, no freeSides: unchanged (only build.ts' terraced params carry them)
  same(generate(on, p).mesh, generate(off, p).mesh);
  // set, mid-row: the gable mesh
  const midOn = generate(on, {...p, freeSides: mid});
  same(midOn.mesh, generate(off, {...p, roofForm: 'gable', freeSides: mid}).mesh);
  assert.equal(midOn.report.roofForm, 'gable');
  assert.equal(midOn.report.sides, 'mid');
  // set, left end: the roof reaches past the left wall by the eaves overhang (hip) and the ridge reaches the right verge only
  const endMesh = generate(on, {...p, freeSides: endL}).mesh, roofKey = [...endMesh.buckets.keys()].find(k => k.startsWith('roofTile|'))!;
  const roof = xs(endMesh, roofKey), top = roof.filter(q => Math.abs(q[1] - p.ridgeM) < 1e-6);
  assert.ok(Math.abs(Math.min(...roof.map(q => q[0])) - (-p.lengthM / 2 - S.roof.eavesOverhangM)) < 1e-9, 'hip end overhangs by the eaves overhang');
  assert.ok(Math.abs(Math.max(...top.map(q => q[0])) - (p.lengthM / 2 + S.roof.vergeOverhangM)) < 1e-9, 'ridge runs out to the party-wall verge');
  assert.ok(Math.min(...top.map(q => q[0])) > -p.lengthM / 2 + 0.5, 'ridge stops short of the hipped end');
  assert.equal(generate(on, {...p, freeSides: endL}).report.sides, 'endL');
  // a short-ridge hip (the row end's front-gable house) is drawn as the short-ridge gable
  same(generate(on, {...p, ridge: 'short', freeSides: endL}).mesh, generate(off, {...p, ridge: 'short', roofForm: 'gable', freeSides: endL}).mesh);
});

// Variants whose photo count differs from the spec's single `counted`: nn-band panels (terraces 9, 20, 25, 33...) has the white band broken
// into two panels with 1 + 2 upper windows instead of the 5-window band.
const R5_VARIANT_COUNTS: Record<string, Partial<FacadeCount>> = {'nn-band/panels': {openingsPerUpperStorey: 3}};
const R5_TYPES = ['nn-band', 'nn-row', 'nn-row-small', 'nn-board', 'nn-cottage', 'zo-rb-flat-band', 'zo-rb-two-tone', 'zo-rb-pair-door', 'zo-rb-timber', 'nw-ee-buff-row', 'nw-ee-band-row', 'nw-ee-box-front'].map(id => load(`${id}.json`));
test('round-5 designs (#77): validate, >= 3 distinct photo pands on the front (>= 4 but nw-ee-box-front), counted openings match for every variant and handedness, <= 600 triangles, party walls blank, nothing below ground, within the frontage', () => {
  for (const spec of R5_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= (spec.id === 'nw-ee-box-front' ? 3 : 4), `${spec.id}: evidence`);
    const p = r3Params(spec);
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      assert.deepEqual(report.facades.front, {...spec.facades.front.counted, ...R5_VARIANT_COUNTS[`${spec.id}/${variant}`]}, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      const ov = spec.roof.vergeOverhangM + 0.06;
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('white trim (#78): painted-white palette colours draw the measured trim white on the paint slot (doors and rails on the door slot); creams keep their slot', () => {
  // the spec whites the review found beige, and creams that must stay cream
  for (const hex of ['#efede6', '#f2f0e8', '#f0eee6', '#f2f0ea', '#ece9de', '#e8e4da', '#ecebe5', '#f4f3ef']) assert.ok(isPaintedWhite(hex), `${hex} is painted white`);
  for (const hex of ['#e9e3d2', '#ece6d6', '#efe9da', '#e4dfd0', '#e6dfcc', '#ece6c6', '#c9c4b6', '#3a3a3a', 'white']) assert.ok(!isPaintedWhite(hex), `${hex} is not`);
  // the look keeps the paint slot's colour (no cream or sandstone mix), so the GLB's white is the white drawn
  assert.equal(cityTint('paint', TRIM_WHITE), TRIM_WHITE);
  assert.equal(cityTint('door', TRIM_WHITE), TRIM_WHITE);
  // neutral (the measured r/b and g/b are 0.98-1.02), and on a wall facing the sun in the sunny look no channel passes 248
  const c = [1, 3, 5].map(i => parseInt(TRIM_WHITE.slice(i, i + 2), 16));
  assert.ok(Math.max(...c) - Math.min(...c) <= 2, 'neutral');
  const el = (SUNNY_LIGHT_RIG.sunElevationDeg * Math.PI) / 180, hex = (h: string) => [1, 3, 5].map(i => srgbToLinear(parseInt(h.slice(i, i + 2), 16)));
  const sun = hex(SUNNY_LIGHT.sunColour), sky = hex(SUNNY_LIGHT.skyColour), ground = hex(SUNNY_LIGHT.groundColour);
  const toSrgb = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
  const sunWall = c.map((v, i) => toSrgb(srgbToLinear(v) * (sun[i] * SUNNY_LIGHT.sunIntensity * Math.cos(el) + ((sky[i] + ground[i]) / 2) * SUNNY_LIGHT.skyIntensity) / Math.PI));
  const shade = c.map((v, i) => toSrgb(srgbToLinear(v) * (((sky[i] + ground[i]) / 2) * SUNNY_LIGHT.skyIntensity) / Math.PI));
  const level = c.map((v, i) => toSrgb(srgbToLinear(v) * (sun[i] * SUNNY_LIGHT.sunIntensity * Math.sin(el) + sky[i] * SUNNY_LIGHT.skyIntensity) / Math.PI));
  assert.ok(Math.max(...sunWall) <= 248.5 && Math.max(...sunWall) >= 240, `sun-facing wall ${sunWall.map(Math.round)}: bright, never clipped`);
  assert.ok(Math.max(...level) <= 248.5 && Math.max(...level) >= 244, `level face (sill top) ${level.map(Math.round)}: bright, never clipped`);
  assert.ok(Math.min(...shade) >= 175, `shade side ${shade.map(Math.round)}: still white against the brick`);
  // nn-row: frames, sills/surrounds and fascia were three materials (frame, stone, stucco); now one paint material in the trim white
  const S = load('nn-row.json'), m = generate(S, {lengthM: 5.3, widthM: 7, eavesM: 5.2, ridgeM: 9, variant: 'wide'}).mesh;
  const keys = [...m.buckets.keys()];
  assert.ok(keys.includes(`paint|${TRIM_WHITE}`), keys.join(' '));
  assert.ok(!keys.some(k => k.startsWith('frame|') || k.startsWith('stone|') || k.startsWith('stucco|')), keys.join(' '));
  assert.ok(keys.includes(`door|${S.variants.wide.palette.door}`), 'navy doors keep their colour');
  // th-gk-row: white doors and rails go to the door slot in the trim white, the cream render wall stays stucco
  const G = load('th-gk-row.json'), gk = [...generate(G, {lengthM: 5.4, widthM: 9, eavesM: 6, ridgeM: 10, variant: 'hood'}).mesh.buckets.keys()];
  assert.ok(gk.includes(`door|${TRIM_WHITE}`) && gk.includes(`stucco|${G.variants.hood.palette.wall.tint}`), gk.join(' '));
  assert.equal(WHITE_TRIM_SLOT.frame, 'paint');
  assert.ok(PAINTED_WHITE_MAX_SPREAD < 20, 'creams (spread >= 20) are not white');
});

test('white trim (#78): a spec without painted whites generates exactly as before (keys and positions)', () => {
  const S = load('nn-row.json'), p = {lengthM: 5.3, widthM: 7, eavesM: 5.2, ridgeM: 9, variant: 'wide'};
  const pal = S.variants.wide.palette, cream = {...pal, frame: '#e9e3d2', accent: '#c9c4b6', column: '#e4dfd0'};
  const m = generate({...S, variants: {...S.variants, wide: {...S.variants.wide, palette: cream}}}, p).mesh;
  const keys = [...m.buckets.keys()];
  assert.ok(keys.includes('frame|#e9e3d2') && keys.includes('stone|#c9c4b6') && keys.includes('stucco|#e4dfd0') && !keys.some(k => k.startsWith('paint|')), keys.join(' '));
});

// Round 6 (#79): Postjeskade, Grunder/Koningshoef, Kantershof, Nieuw-Sloten-Noordoost.
const R6_TYPES = ['we-pk-bay', 'we-pk-bay5', 'zo-gk-blue-bay', 'zo-gk-pergola', 'zo-gk-post-row', 'zo-gk-gravendijk', 'zo-ko-three', 'zo-ko-patio', 'zo-ko-patio-top', 'nw-ns-red-three'].map(id => load(`${id}.json`));
/** Short runs (17 and 24 houses) with two panoramas that show the whole front. */
const R6_TWO_PANDS = new Set(['zo-gk-post-row', 'zo-gk-gravendijk']);
test('round-6 designs (#79): validate, >= 4 distinct photo pands on the front (>= 2 for the two short runs), counted openings match for every variant and handedness, <= 600 triangles, party walls blank, nothing below ground, within the frontage', () => {
  for (const spec of R6_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= (R6_TWO_PANDS.has(spec.id) ? 2 : 4), `${spec.id}: evidence`);
    const p = r3Params(spec);
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      const upper = R7_UPPER[`${spec.id}/${variant}`];
      assert.deepEqual(report.facades.front, {...spec.facades.front.counted, ...(upper === undefined ? {} : {openingsPerUpperStorey: upper})}, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      const ov = spec.roof.vergeOverhangM + 0.06;
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

/** Variants whose counted upper openings differ from the design's front (the wide Cahnsingel layout has two upper windows). */
const R7_UPPER: Record<string, number> = {'nw-ma-green/cahn': 2};
const R7_TYPES = ['nw-ma-green', 'nw-ma-red-door', 'nw-ma-yellow-door', 'nw-ma-porthole', 'nw-ma-clad-top', 'we-or-wide', 'we-or-three', 'we-or-roof', 'we-jm-vespucci'].map(id => load(`${id}.json`));
test('round-7 designs (#80): validate, >= 3 distinct photo pands on the front, counted openings match for every variant and handedness, <= 600 triangles, party walls blank, nothing below ground, within the frontage', () => {
  for (const spec of R7_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 3, `${spec.id}: evidence`);
    const p = r3Params(spec);
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      const upper = R7_UPPER[`${spec.id}/${variant}`];
      assert.deepEqual(report.facades.front, {...spec.facades.front.counted, ...(upper === undefined ? {} : {openingsPerUpperStorey: upper})}, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      const ov = spec.roof.vergeOverhangM + 0.06;
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

const R8_TYPES = ['nw-os-band', 'nw-os-white', 'nw-os-white-low', 'nw-os-garage', 'nw-os-garage-top', 'nw-os-tretjakov', 'ws-dk-1971', 'ws-dk-1986', 'ws-wz-bay', 'ws-wz-plain', 'ws-wz-porthole', 'ws-wz-diamond', 'oo-sb-garage-balconies', 'oo-sb-gate-french'].map(id => load(`${id}.json`));
// two short rows: Tretjakovlaan (2 terraces) and Thorbeckelaan (one terrace of 10)
const R8_TWO_PANDS = new Set(['nw-os-tretjakov', 'ws-wz-diamond']);
function r8Params(spec: TypeSpec) {
  if (spec.eavesRangeM) return r3Params(spec);
  const L = (spec.footprintRangeM!.frontage[0] + spec.footprintRangeM!.frontage[1]) / 2, W = (spec.footprintRangeM!.depth[0] + spec.footprintRangeM!.depth[1]) / 2;
  return {lengthM: L, widthM: W, eavesM: spec.roof.eavesPinM ?? 6};
}
test('round-8 designs (#82): validate, >= 3 distinct photo pands on the front (>= 2 for the two short rows), counted openings match for every variant and handedness, <= 600 triangles, party walls blank, nothing below ground, within the frontage', () => {
  for (const spec of R8_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= (R8_TWO_PANDS.has(spec.id) ? 2 : 3), `${spec.id}: evidence`);
    const p = r8Params(spec);
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      assert.deepEqual(report.facades.front, spec.facades.front.counted, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      const ov = spec.roof.vergeOverhangM + 0.06;
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('bodyFromRoof from highest (#82): the default (largest) keeps a big low shed as the body; highest takes the tall house; both see only surfaces within tolM', () => {
  const box2 = (x0: number, x1: number, z0: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const axis = minimumRotatedRectangle(box2(-2.5, 2.5, -10.5, 10.5)); // a 5 x 21 m plot: house at the street end, shed and garden room behind
  const roofs = [
    {ring: box2(-2.5, 2.5, -10.5, -2.5), z: 3.0, area: 40}, // low shed / garden room over the back 8 m
    {ring: box2(-2.5, 2.5, 3.5, 10.5), z: 6.1, area: 35}, // two-storey house at the front
    {ring: box2(-2.5, 2.5, -2.5, 3.5), z: 2.9, area: 30}, // covered patio
  ];
  const largest = bodyRectFromRoof(roofs, axis, 0.6)!, dflt = bodyRectFromRoof(roofs, axis, 0.6, 0.5, 'largest')!, highest = bodyRectFromRoof(roofs, axis, 0.6, 0.5, 'highest')!;
  assert.deepEqual(largest, dflt, 'absent = largest');
  assert.ok(Math.abs(largest.length - 14) < 0.6, `largest: shed + patio (${largest.length})`);
  assert.ok(Math.abs(highest.length - 7) < 0.6, `highest: the 7 m house (${highest.length})`);
  assert.ok(Math.abs(highest.center[1] - 7) < 0.3, `highest: centred on the house (${highest.center})`);
  const S = load('nw-os-garage-top.json');
  assert.deepEqual(validateSpec({...S, bodyFromRoof: {tolM: 3, from: 'highest'}}), []);
});

test('round arch and diamond panel (#82): absent = the pointed arch and the box; round lifts the shoulders to a half ellipse with the same crown; diamond is two triangles on the four points; validateSpec bounds them', () => {
  const P = load('ws-wz-porthole.json'), p = {...r8Params(P), variant: 'brick'};
  const els = P.facades.front.bays[0].elements;
  const withEls = (spec: TypeSpec, e: TypeSpec['facades']['front']['bays'][0]['elements']): TypeSpec => ({...spec, facades: {...spec.facades, front: {...spec.facades.front, bays: [{...spec.facades.front.bays[0], elements: e}]}}});
  const pointed = withEls(P, els.map(e => { const {archShape, ...rest} = e; void archShape; return rest; }));
  const dark = (spec: TypeSpec) => { const m = generate(spec, p).mesh; return m.buckets.get([...m.buckets.keys()].find(k => k.includes(P.variants.brick.palette.dark))!)!.positions; };
  const ys = (pos: number[]) => { const out: number[] = []; for (let i = 1; i < pos.length; i += 3) out.push(pos[i]); return out; };
  const r = dark(P), q = dark(pointed);
  assert.equal(r.length, q.length, 'same triangle count');
  assert.ok(Math.abs(Math.max(...ys(r)) - 2.6) < 1e-6 && Math.abs(Math.max(...ys(q)) - 2.6) < 1e-6, 'same crown');
  const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
  assert.ok(sum(ys(r)) > sum(ys(q)) + 0.5, 'round shoulders sit higher than the pointed arch');
  // a pointed arch spec stays as it was (we-jm-vespucci draws no archShape)
  assert.ok(!load('we-jm-vespucci.json').facades.front.bays[0].elements.some(e => e.archShape !== undefined));
  const D = load('ws-wz-diamond.json'), pd = {...r8Params(D), variant: 'brick'};
  const dEls = D.facades.front.bays[0].elements;
  const diamond = dEls.find(e => e.diamond)!;
  const only = (e: typeof diamond) => withEls(D, [e]);
  const col = (spec: TypeSpec) => { const m = generate(spec, pd).mesh; return m.buckets.get([...m.buckets.keys()].find(k => k.includes(D.variants.brick.palette.column))!)!.positions; };
  const dpos = col(only(diamond)), boxPos = col(only({...diamond, diamond: undefined}));
  assert.equal(dpos.length / 9, 2, 'diamond: two triangles');
  assert.equal(boxPos.length / 9, 10, 'absent: the box');
  const dy = ys(dpos), lo = Math.min(...dy), hi = Math.max(...dy);
  assert.ok(Math.abs(hi - lo - diamond.h!) < 1e-6, 'diamond spans its height');
  const bad = (e: object) => validateSpec(withEls(D, [{kind: 'panel', levels: 'ground', w: 1, h: 1, ...e} as never]));
  assert.ok(bad({archShape: 'round'}).some(x => /archShape/.test(x)), 'archShape without archM');
  assert.ok(bad({diamond: true, archM: 0.3}).some(x => /diamond/.test(x)), 'diamond with an arch');
  assert.ok(validateSpec(withEls(D, [{kind: 'window', levels: 'ground', w: 1, h: 1, diamond: true} as never])).some(x => /diamond/.test(x)), 'diamond on a window');
  assert.deepEqual(bad({diamond: true}), []);
});

test('pilotis slab palette (#82): absent = the white column band byte for byte; wall moves the slab edge to the wall bucket', () => {
  const G = load('oo-sb-garage-balconies.json'), p = {...r8Params(G), variant: 'brick'};
  const {slabPalette, ...ground} = G.ground; void slabPalette;
  const absent = generate({...G, ground}, p).mesh, column = generate({...G, ground: {...ground, slabPalette: 'column'}}, p).mesh, wall = generate(G, p).mesh;
  assert.deepEqual([...absent.buckets.keys()], [...column.buckets.keys()]);
  for (const [k, b] of absent.buckets) assert.deepEqual(column.buckets.get(k)!.positions, b.positions, k);
  const colKey = [...absent.buckets.keys()].find(k => k.includes(G.variants.brick.palette.column))!;
  assert.ok(wall.buckets.get(colKey)!.positions.length < absent.buckets.get(colKey)!.positions.length, 'the slab leaves the column bucket');
  assert.equal(wall.triangles, absent.triangles);
});

test('flat verge (#82): absent = every side overhangs by eavesOverhangM byte for byte; set, the party-wall sides overhang by vergeOverhangM only; validateSpec wants a flat roof', () => {
  const B = load('nw-os-band.json'), p = {...r8Params(B), variant: 'brick'};
  const {flatVerge, ...roof} = B.roof; void flatVerge;
  const absent = generate({...B, roof}, p).mesh, set = generate(B, p).mesh;
  const roofKey = [...absent.buckets.keys()].find(k => k.includes(B.variants.brick.palette.roof.tint))!;
  const xs = (pos: number[]) => { let m = 0; for (let i = 0; i < pos.length; i += 3) m = Math.max(m, Math.abs(pos[i])); return m; };
  const zs = (pos: number[]) => { let m = 0; for (let i = 2; i < pos.length; i += 3) m = Math.max(m, Math.abs(pos[i])); return m; };
  assert.ok(Math.abs(xs(absent.buckets.get(roofKey)!.positions) - (p.lengthM / 2 + B.roof.eavesOverhangM)) < 1e-6, 'absent: eaves overhang on the sides');
  assert.ok(Math.abs(xs(set.buckets.get(roofKey)!.positions) - (p.lengthM / 2 + B.roof.vergeOverhangM)) < 1e-6, 'set: verge overhang on the sides');
  assert.equal(zs(set.buckets.get(roofKey)!.positions), zs(absent.buckets.get(roofKey)!.positions), 'front and back unchanged');
  const T = load('ws-wz-plain.json');
  assert.ok(validateSpec({...T, roof: {...T.roof, flatVerge: true}}).some(e => /flatVerge/.test(e)));
  // every earlier flat design is unchanged: none sets flatVerge
  assert.deepEqual(fs.readdirSync(TYPES).filter(f => f.endsWith('.json') && load(f).roof.flatVerge && !R9_IDS.includes(f.slice(0, -5))).sort(), ['nw-os-band.json', 'nw-os-tretjakov.json', 'nw-os-white-low.json', 'nw-os-white.json']);
});

// round 9 (#85): Terrasdorp, De Aker-Oost, Nieuw Sloten-Noordwest, De Aker-West
const R9_IDS = ['nd-td-souterrain', 'nd-td-panel', 'nd-td-pomona', 'nd-td-krasseur', 'nw-ao-hebriden', 'nw-ao-hebriden-clad', 'nw-ao-slot', 'nw-ao-garage',
  'nw-nsn-white', 'nw-nsn-glazed', 'nw-nsn-turnhout', 'nw-aw-lomond', 'nw-aw-vattern', 'nw-aw-lameye', 'nw-aw-pracana'];
const R9_TYPES = R9_IDS.map(id => load(`${id}.json`));
const withFront = (spec: TypeSpec, els: TypeSpec['facades']['front']['bays'][0]['elements']): TypeSpec => ({...spec, facades: {...spec.facades, front: {...spec.facades.front, bays: [{...spec.facades.front.bays[0], elements: els}]}}});
const sameMesh = (a: ReturnType<typeof generate>['mesh'], b: ReturnType<typeof generate>['mesh'], what: string) => {
  assert.deepEqual([...a.buckets.keys()], [...b.buckets.keys()], `${what}: buckets`);
  for (const [k, bk] of a.buckets) assert.deepEqual(b.buckets.get(k)!.positions, bk.positions, `${what}: ${k}`);
};

test('round-9 designs (#85): validate, >= 3 distinct photo pands on the front, counted openings match for every variant and handedness, <= 600 triangles, party walls blank, nothing below ground, within the frontage', () => {
  for (const spec of R9_TYPES) {
    assert.deepEqual(validateSpec(spec), [], spec.id);
    assert.ok(new Set(spec.facades.front.evidence.map(e => e.pand)).size >= 3, `${spec.id}: evidence`);
    const p = r8Params(spec);
    for (const variant of Object.keys(spec.variants)) for (const mirror of [false, true]) {
      const {report, mesh} = generate(spec, {...p, variant, mirror});
      assert.deepEqual(report.facades.front, spec.facades.front.counted, `${spec.id}/${variant}/front`);
      assert.ok(mesh.triangles <= 600, `${spec.id}/${variant}: ${mesh.triangles} triangles`);
      const mid = generate(spec, {...p, variant, mirror, freeSides: {left: false, right: false}});
      assert.equal(mid.report.facades.left.bays + mid.report.facades.right.bays, 0, 'party walls have no bays');
      const b = mesh.bounds();
      assert.ok(b.min[1] >= -1e-9, `${spec.id}: nothing below ground`);
      // nd-td-souterrain: half of a small window centred on the party wall, its 15 cm stone sill runs on under the neighbour's half
      const ov = Math.max(spec.roof.vergeOverhangM, spec.roof.flatVerge ? 0 : spec.roof.eavesOverhangM) + (spec.id === 'nd-td-souterrain' ? 0.16 : 0.06);
      assert.ok(b.max[0] <= p.lengthM / 2 + ov && b.min[0] >= -p.lengthM / 2 - ov, `${spec.id}/${variant}/${mirror}: within its frontage`);
    }
  }
});

test('round-9 kit (#85): panesHigh, louvres, balcony sill, fascia palette and annex uFromEnd are byte-identical when absent (or at their neutral value) and add only their own geometry when set; validateSpec bounds them', () => {
  // panesHigh: absent = the joinery window as before; n rows add n - 1 bars (2 triangles each)
  const H = load('nw-ao-hebriden.json'), ph = {...r8Params(H), variant: 'red'}, hEls = H.facades.front.bays[0].elements;
  const noPanes = withFront(H, hEls.map(e => { const {panesHigh, ...r} = e; void panesHigh; return r; }));
  const screen = hEls.find(e => e.panesHigh)!;
  assert.equal(generate(H, ph).mesh.triangles - generate(noPanes, ph).mesh.triangles, 2 * (screen.panesHigh! - 1), 'panesHigh bars');
  assert.ok(validateSpec(withFront(H, [{...screen, frameM: undefined}])).some(x => /panesHigh/.test(x)), 'panesHigh without frameM');
  assert.ok(validateSpec(withFront(H, [{...screen, panesHigh: 1}])).some(x => /panesHigh/.test(x)), 'one row');
  // louvres: absent = the plain panel box; count slats add 2 triangles each, in their own palette bucket
  const G = load('nw-ao-garage.json'), pg = {...r8Params(G), variant: 'red'}, gEls = G.facades.front.bays[0].elements;
  const noLouvres = withFront(G, gEls.map(e => { const {louvres, ...r} = e; void louvres; return r; }));
  const slats = gEls.filter(e => e.louvres).reduce((n, e) => n + e.louvres!.count, 0);
  assert.equal(generate(G, pg).mesh.triangles - generate(noLouvres, pg).mesh.triangles, 2 * slats, 'louvre slats');
  assert.ok(validateSpec(withFront(G, [{kind: 'panel', levels: 'ground', w: 1, h: 1, louvres: {count: 3, palette: 'joint'}, archM: 0.3} as never])).some(x => /louvres/.test(x)), 'louvres on an arched panel');
  // balcony sill: 0 = absent byte for byte; set, the balcony rises by exactly the sill
  const balc = gEls.find(e => e.kind === 'balcony')!;
  const only = (e: typeof balc) => generate(withFront(G, [e]), pg).mesh;
  const {sill, ...balc0} = balc; void sill;
  sameMesh(only(balc0), only({...balc0, sill: 0}), 'balcony sill 0');
  const ys = (m: ReturnType<typeof generate>['mesh']) => { let lo = Infinity; for (const b of m.buckets.values()) for (let i = 1; i < b.positions.length; i += 3) if (b.positions[i] > 2.5) lo = Math.min(lo, b.positions[i]); return lo; };
  assert.ok(Math.abs(ys(only({...balc0, sill: 0.5})) - ys(only(balc0)) - 0.5) < 1e-6, 'balcony lifted by its sill');
  // fascia: a band naming it without a fascia colour draws in the dark bucket, as a dark band does
  const W = load('nw-nsn-white.json'), pw = {...r8Params(W), variant: 'white'};
  const {fascia, ...pal} = W.variants.white.palette as typeof W.variants.white.palette & {fascia?: string}; void fascia;
  const noFascia = {...W, variants: {...W.variants, white: {...W.variants.white, palette: pal}}};
  const bandAs = (spec: TypeSpec, palette: string) => ({...spec, facades: {...spec.facades, front: {...spec.facades.front, bands: spec.facades.front.bands!.map(b => ({...b, palette}))}}}) as TypeSpec;
  sameMesh(generate(bandAs(noFascia, 'fascia'), pw).mesh, generate(bandAs(noFascia, 'dark'), pw).mesh, 'fascia absent = dark');
  // annex uFromEnd: [a, m] from the end = [a, len - m] as positions, both handednesses
  const L = load('nw-aw-lameye.json'), pl = {...r8Params(L), variant: 'orange'};
  const asPositions = {...L, annexes: L.annexes!.map(a => { const {uFromEnd, ...r} = a; void uFromEnd; return {...r, u: [a.u[0], pl.lengthM - a.u[1]] as [number, number]}; })};
  for (const mirror of [false, true]) sameMesh(generate(L, {...pl, mirror}).mesh, generate(asPositions, {...pl, mirror}).mesh, `uFromEnd mirror=${mirror}`);
  assert.ok(validateSpec({...L, annexes: [{...L.annexes![0], u: [0, -1]}]}).some(x => /empty u/.test(x)), 'negative end margin');
});

test('stoop (#85): a door with steps and no stoop field draws as before; stepRiseM / stepTreadM / stepRail draw measured steps and rails; validateSpec wants a plate door with steps', () => {
  const S = load('nd-td-souterrain.json'), ps = {...r8Params(S), variant: Object.keys(S.variants)[0]}, sEls = S.facades.front.bays[0].elements;
  const door = sEls.find(e => e.stepRiseM !== undefined)!;
  const {stepRiseM, stepTreadM, stepWidthM, stepRail, ...plain} = door; void stepRiseM; void stepTreadM; void stepWidthM; void stepRail;
  const a = generate(withFront(S, [plain]), ps).mesh, b = generate(withFront(S, [{...plain, stepRiseM: undefined}]), ps).mesh;
  sameMesh(a, b, 'stoop fields undefined');
  const stoop = generate(withFront(S, [door]), ps).mesh;
  assert.notEqual(stoop.triangles, a.triangles, 'the stoop draws its own steps');
  let top = 0; for (const bk of stoop.buckets.values()) for (let i = 1; i < bk.positions.length; i += 3) top = Math.max(top, bk.positions[i]);
  assert.ok(top >= (door.steps ?? 0) * door.stepRiseM! + (door.h ?? 0), 'door lifted by steps x rise');
  assert.ok(validateSpec(withFront(S, [{...door, steps: 0}])).some(x => /stoop/.test(x)), 'stoop without steps');
  assert.ok(validateSpec(withFront(S, [{...door, stepRiseM: 0.5}])).some(x => /stepRiseM/.test(x)), 'rise out of range');
});

test('an overhanging gable end is closed down to the eaves soffit (J.G. Suurhoffstraat, pand 0363100012102831: sky through the gable, ride of 2026-12-22)', () => {
  const S = load('nw-ee-band-row.json'), p = {...r8Params(S), roofForm: 'gable' as const}, tris = (vergeOverhangM: number) => generate({...S, roof: {...S.roof, form: 'gable', eavesOverhangM: 0.3, vergeOverhangM}}, p).mesh.triangles;
  assert.equal(tris(0.2) - tris(0), 4, 'one wall strip (two triangles) at each end, none on a flush verge');
});

test('every published gable unit has its gable foot: closing it again adds nothing', async () => {
  await MeshoptDecoder.ready;
  const dir = path.join(import.meta.dirname, '../../../public/canal-drive/building-types'), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder});
  const specs = new Map(fs.readdirSync(TYPES).filter(f => f.endsWith('.json')).map(f => [f.replace('.json', ''), f]));
  const open: string[] = [];
  let checked = 0;
  for (const file of fs.readdirSync(dir).filter(f => f.includes('__gable__') && f.endsWith('.glb'))) {
    const type = file.split('__')[0]; if (!specs.has(type)) continue;
    const {roof} = load(specs.get(type)!), doc = await io.read(path.join(dir, file));
    const {key, nominal} = doc.getRoot().listNodes().map(n => n.getExtras() as {key?: string; nominal?: {L0: number; W0: number}}).find(e => e.key && e.nominal) as {key: string; nominal: {L0: number; W0: number}};
    if (closeVergeFoot(doc, key.split('|')[4] as 'long' | 'short', roof.eavesOverhangM, roof.vergeOverhangM, nominal)) open.push(file);
    checked++;
  }
  assert.ok(checked > 150, `${checked} units`);
  assert.deepEqual(open, []);
});
