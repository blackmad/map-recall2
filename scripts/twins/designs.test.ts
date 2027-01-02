import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {rasteriseModels} from '../../src/canalRecall/glbRaster/render.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import type {RuntimeInstance} from '../../src/canalRecall/buildingTypes/runtime.ts';
import {designs, made} from './designs/index.ts';
import {House} from './house.ts';
import {rows} from './rows.ts';

const DIR = 'public/canal-drive/building-types', placed = (JSON.parse(fs.readFileSync(`${DIR}/instances.json`, 'utf8')) as RuntimeInstance[]).filter(i => i.area?.startsWith('twins-'));

test('every house of a row is placed once, with a model that exists', () => {
  const asked = rows.flatMap(r => r.twins.map(t => t.pand));
  assert.equal(new Set(asked).size, asked.length, 'a house stands in two rows');
  assert.deepEqual(placed.map(i => i.pand).sort(), [...asked].sort());
  for (const u of new Set(placed.map(i => i.unit))) assert.ok(fs.existsSync(`${DIR}/${u}.glb`), u);
  for (const i of placed) assert.ok(Math.abs(i.scale[0] - 1) <= 0.12, `${i.pand} is stretched ${i.scale[0]}`);
});

test('a house painted otherwise than its design shows that colour', () => {
  // railings all had one dark colour until David stood before the red ones of Jacob van Lennepkade 4 (2 Jan 2027); a design that draws its doors or railings in another slot would swallow the colour in silence
  const by = new Map(made.map(d => [d.id, d])), lost = rows.flatMap(r => r.twins.flatMap(t => { const own = [t.tint, t.iron, t.leaf].filter(Boolean) as string[]; if (!own.length) return []; const seen = [...by.get(r.design)!.unit(t.ground ?? by.get(r.design)!.grounds[0], t.mirror, t).mesh.buckets.keys()]; return own.filter(c => !seen.some(k => k.includes(c))).map(c => `${t.pand} ${c}`); }));
  assert.deepEqual(lost, []);
});

test('no house with an open shop is drawn as a building type', () => {
  // a building type has no live shop front, so its shop would vanish from the street; practices, offices and guest houses have no shop window to lose
  const shops = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as {templates: string[]; buildings: Record<string, [number, number, number, ...unknown[]]>};
  const quiet = new Set(['hotel', 'dentalClinic', 'practice', 'veterinary', 'office', 'famHealth', 'famServices', 'vacant', 'daycare']);
  const lost = rows.flatMap(r => r.twins).flatMap(t => { const shop = shops.buildings[`NL.IMBAG.Pand.${t.pand}`], trade = shop && shops.templates[shop[0]]; return trade && !quiet.has(trade) ? [`${t.pand} ${trade} ${String(shop[3] ?? '')}`] : []; });
  assert.deepEqual(lost, [], 'take these out of rows.ts');
});

test('no house stands in the same place as a hand-made model or a street face', () => {
  // both would be drawn, one inside the other: seven older houses were (2 Jan 2027)
  const covers = JSON.parse(fs.readFileSync('public/canal-drive/models/covers.json', 'utf8')) as {models: Record<string, {p?: string[]}>}, model = new Map(Object.entries(covers.models).flatMap(([id, m]) => (m.p ?? []).map((p): [string, string] => [p, id])));
  assert.deepEqual(rows.flatMap(r => r.twins).filter(t => model.has(t.pand)).map(t => `${t.pand} ${model.get(t.pand)}`), [], 'take these out of rows.ts');
});

test('half a porch always stands beside the house with its other half', () => {
  const unit = new Map(made.flatMap(d => d.grounds.flatMap(g => [false, true].map(m => [`twin__${d.id}__${g}${m ? '__mirror' : ''}`, {W: d.W, half: d.unit(g, m).half}] as const))));
  const halves = placed.map(i => ({i, u: unit.get(i.unit)})).filter(q => q.u?.half);
  assert.ok(halves.length);
  const alone: string[] = [];
  for (const {i, u} of halves) {
    const f = -(i.northOffsetDegrees ?? 0) * Math.PI / 180, mate = halves.find(q => { const e = (q.i.anchor[0] - i.anchor[0]) * 67960, n = (q.i.anchor[1] - i.anchor[1]) * 111200, along = e * Math.cos(f) + n * Math.sin(f); return q.u!.half === -u!.half! && Math.abs(along * u!.half! - (u!.W + q.u!.W) / 2) < 1 && Math.abs(n * Math.cos(f) - e * Math.sin(f)) < 2; });
    if (!mate) alone.push(`${i.pand} ${i.unit}`);
  }
  assert.deepEqual(alone, [], 'nobody has the other half of these porches');
});

test('no front can be looked through, from either side', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twins-'));
  for (const d of made) for (const ground of d.grounds) {
    const {mesh, nominal, half} = d.unit(ground), file = path.join(dir, `${d.id}-${ground}.glb`), z = nominal.W0 / 2;
    // half a porch is open to the house next door, so that house stands beside it
    if (half) for (const [id, b] of d.unit(ground, true).mesh.mapped(([x, y, v]) => [x + half * d.W, y, v], n => n).buckets) { const to = mesh.buckets.get(id); assert.ok(to, `${d.id} ${ground}: ${id}`); for (const k of ['positions', 'normals', 'uvs'] as const) for (const v of b[k]) to[k].push(v); }
    assert.ok(mesh.triangles < (half ? 2 : 1) * (1000 + 3500 * d.fronts), `${d.id} ${ground}: ${mesh.triangles} triangles`);
    fs.writeFileSync(file, (await writeTypeGlb(d.id, mesh, {nominal}, {compress: 'none'})).bytes);
    // from far off to one side, so that lines of sight are parallel: the wall's own rectangle must be filled
    for (const side of [-1, 1]) {
      const W = 240, H = 400, [img] = await rasteriseModels([{file}], [{eye: [side * 60, 0, z + 60], target: [0, 0, z], fov: 30, width: W, height: H, ortho: [-4, 4, nominal.E0, 0], background: '#ff00ff'}], {ground: null, forceDoubleSided: false, supersample: 1});
      const reach = nominal.L0 / 2 * Math.SQRT1_2 - 0.25;
      let open = 0;
      for (let y = 12; y < H - 12; y++) for (let x = Math.ceil((4 - reach) / 8 * W); x < (4 + reach) / 8 * W; x++) { const o = (y * W + x) * 4; if (img.rgba[o] === 255 && img.rgba[o + 1] === 0 && img.rgba[o + 2] === 255) open++; }
      assert.ok(open < 5, `${d.id} ${ground}: ${open} open pixels seen from ${side < 0 ? 'the left' : 'the right'}`);
    }
  }
  fs.rmSync(dir, {recursive: true});
});

test('a corner house has windows in every street wall of its outline', () => {
  const corners = designs.filter(d => d.outline);
  assert.ok(corners.length);
  for (const d of corners) {
    const {ring, draw, plain = []} = d.outline!, l = d.left ?? 0;
    assert.deepEqual(ring.slice(0, 2).map(p => p.map(v => v + 0)), [[l, 0], [Math.round((l + d.W) * 100) / 100, 0]], `${d.id}: the outline starts with the front`);
    let all = 0;
    for (const k of Object.keys(draw)) {
      const a = ring[+k], b = ring[(+k + 1) % ring.length], wall = new House({add: () => {}} as unknown as ConstructorParameters<typeof House>[0], 0, Math.hypot(b[0] - a[0], b[1] - a[1]), d.e);
      assert.ok(+k > 0, `${d.id}: wall 0 is the front`); draw[+k](wall); all += wall.holes.length;
      // a cut corner may be plain, and a low wing may have one window
      assert.ok(wall.r < 1.8 || plain.includes(+k) || wall.holes.length, `${d.id}: wall ${k} is blank`);
      for (const h of wall.holes) for (const [x] of h) assert.ok(x > 0.1 && x < wall.r - 0.1, `${d.id}: an opening runs off wall ${k}`);
    }
    assert.ok(all >= 2, `${d.id}: ${all} openings in its side walls`);
  }
});
