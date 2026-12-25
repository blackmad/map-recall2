// Houseboat generator over the published extract: every mapped boat gets a hull, the
// geometry stays inside a sane budget, sits on the water, and faces outward/up.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { withLooks } from '../src/canalRecall/houseboatLook.ts';
import { houseboatGeometry, houseboatReceipt, houseboatsByTile, type Houseboat } from '../src/canalRecall/houseboats.ts';

// As the game loads them: with their photographed colours and measured shapes.
const boats = withLooks<Houseboat>(JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8')).boats, JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboat-looks.json', 'utf8')));
assert.ok(boats.length > 2500, `extract carries the city's houseboats (${boats.length})`);
const origin = { lng: 4.9, lat: 52.37 };
let tris = 0, failed = 0, stale = 0, nearTris = 0, nearMax = 0, offTris = 0;
for (const boat of boats) {
  const g = houseboatGeometry(boat, origin, { tier: 'far', parts: true });
  const near = houseboatGeometry(boat, origin, { tier: 'near', parts: true }), off = houseboatGeometry(boat, origin, { parts: false });
  // An outline the orthophoto shows as an empty berth is deliberately not drawn.
  if (boat.stale) { assert.equal(g, null, `${boat.id}: stale outline draws nothing`); stale++; continue; }
  if (!g || !near || !off) { failed++; continue; }
  tris += g.tris.length; nearTris += near.tris.length; nearMax = Math.max(nearMax, near.tris.length); offTris += off.tris.length;
  // Near tier (G3): about 1,500 triangles at most, hard cap 3,300: one 60 m boat of two floors has 3,200, the average is about 1,000
  // (2,200 until 2026-12-24, when every cabin took its measured height and its own windows).
  assert.ok(near.tris.length <= 3300, `${boat.id}: near tier ${near.tris.length} triangles`);
  // A sailing barge's mast (G4, Museumhaven) stands up to 16 m over its deck; nothing else over 12 m.
  const top = houseboatReceipt(boat).rig === 'location' ? 19 : 12;
  for (const t of [...g.tris, ...near.tris]) {
    for (const p of t.p) assert.ok(p[2] >= -0.16 && p[2] < top, `${boat.id}: vertex height ${p[2]}`);
    const l = Math.hypot(...t.n);
    assert.ok(Math.abs(l - 1) < 1e-6, 'unit normals');
  }
  // Decks (the horizontal faces near the waterline) face up; only roof overhangs show an underside.
  assert.ok(g.tris.filter(t => t.hex !== '#4a4640' && t.p.every(p => p[2] === t.p[0][2]) && t.p[0][2] > 0.2 && t.p[0][2] < 1.2).every(t => t.n[2] > 0), `${boat.id}: decks face up`);
}
assert.ok(failed / boats.length < 0.01, `almost every footprint builds (${failed} failed)`);
const perBoat = tris / (boats.length - failed - stale), perBoatOff = offTris / (boats.length - failed - stale);
assert.ok(perBoat < 250, `triangle budget per boat (${perBoat.toFixed(0)})`);
// The far tier with the parts on stays within 12 % of the pre-G3 mesh (533,196 triangles on 2026-12-18): within 1 % until
// 2026-12-23, when posts, roof lights and the underside of the deep roof edge came (houseboatLook.ts); within 30 % since 2026-12-24, when a boat
// took its measured cabins and roofs (houseboatVolumes.ts): half the boats have more than one.
assert.ok(tris <= offTris * 1.3, `far tier with parts ${tris} vs ${offTris} without`);
assert.equal([...houseboatsByTile(boats).values()].reduce((n, list) => n + list.length, 0), boats.length, 'every boat lands in one tile');
console.log(`houseboats: ok (${boats.length} boats, ${failed} without geometry, ${stale} empty berths hidden, far ${perBoat.toFixed(0)} triangles each (${tris} in all; ${perBoatOff.toFixed(0)} / ${offTris} with the parts off), near ${(nearTris / (boats.length - failed - stale)).toFixed(0)} each, max ${nearMax})`);

// A landmark aboard a boat lights that boat (user report 2026-10-03,
// "houseboat museum doesn't light up yellow when the trivia comes up"); one
// on the quay beside a boat does not.
{
  const { boatForLandmark } = await import('../src/canalRecall/houseboats.ts');
  const museum: [number, number] = [4.882602, 52.3701526]; // Houseboat Museum, Prinsengracht
  assert.equal(boatForLandmark(boats, museum, 'museum'), 'w174999382', 'Houseboat Museum lights the Hendrika Maria');
  assert.equal(boatForLandmark(boats, museum, 'landmark'), null, 'only kinds of place a boat can be');
  const lm = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/landmarks.json', 'utf8'));
  const kraan = (lm.landmarks ?? lm).find((l: { name: string }) => l.name === 'Kraan 2868');
  if (kraan) assert.equal(boatForLandmark(boats, [kraan.center[1], kraan.center[0]], 'museum'), null, 'a crane 4 m from a boat is on the quay');
  console.log('houseboats: Houseboat Museum lights its boat');
}

// Named regression sites (houseboat plan G10, 2026-12-17). Review sheets: orthophoto beside
// Node renders of the generator, `npx tsx scripts/houseboat-kinds/sites.ts <tag>`.
{
  const { houseboatFrame, houseboatReceipt, OVERSIZE_ARK_M2 } = await import('../src/canalRecall/houseboats.ts');
  const byId = new Map<string, Houseboat>(boats.map((b: Houseboat) => [b.id, b]));
  const draw = (id: string) => houseboatReceipt(byId.get(id)!);
  const maxZ = (id: string) => { const b = byId.get(id)!; return Math.max(...houseboatGeometry(b, { lng: b.ring[0][0], lat: b.ring[0][1] })!.tris.flatMap(t => t.p.map(p => p[2]))); };
  // Waterline plan of the drawn hull: its width within 0.3 m of each tip over the beam.
  const endNarrowing = (id: string) => {
    const b = byId.get(id)!, f = houseboatFrame(b, { lng: b.ring[0][0], lat: b.ring[0][1] })!;
    const wl = houseboatGeometry(b, { lng: b.ring[0][0], lat: b.ring[0][1] })!.tris.flatMap(t => t.p).filter(p => Math.abs(p[2] + 0.1) < 1e-6)
      .map(p => [(p[0] - f.cx) * f.ux + (p[1] - f.cy) * f.uy, (p[0] - f.cx) * f.vx + (p[1] - f.cy) * f.vy]);
    const span = (lo: number, hi: number) => { const vs = wl.filter(([a]) => a >= lo && a <= hi).map(([, v]) => v); return vs.length ? Math.max(...vs) - Math.min(...vs) : 0; };
    const lo = Math.min(...wl.map(([a]) => a)), hi = Math.max(...wl.map(([a]) => a)), beam = span(-Infinity, Infinity);
    return [span(lo, lo + 0.3), span(hi - 0.3, hi)].map(w => w / beam);
  };

  // IJburg ship harbour (~52.3607, 4.9890): about thirty ~40 m ships moored bow-on to the
  // quay, mapped as 40.7 x 6.6 m rectangles and drawn as a row of single-storey box arks
  // until the rectangle photo pass. Each is a ship with a pointed bow now.
  const harbour = boats.filter((b: Houseboat) => { const f = houseboatFrame(b); return f && Math.abs(b.ring[0][0] - 4.9897) < 0.0025 && Math.abs(b.ring[0][1] - 52.3608) < 0.0012 && f.length > 37 && f.length < 42 && f.width < 8.5; });
  assert.ok(harbour.length >= 28, `IJburg harbour outlines (${harbour.length})`);
  const ships = harbour.filter((b: Houseboat) => { const r = houseboatReceipt(b); return r.draw === 'barge' || r.draw === 'hullbox'; });
  assert.ok(ships.length >= harbour.length - 1, `IJburg harbour: ${ships.length}/${harbour.length} drawn as ships`);
  for (const [id, kind] of Object.entries({ w399278733: 'hullbox', w399278750: 'hullbox', w399278736: 'barge', w399278726: 'barge', w895705274: 'barge', w399278741: 'hullbox' })) {
    const r = draw(id);
    assert.equal(r.draw, kind, `IJburg harbour ${id} is a ${kind}`);
    assert.equal(r.hull, 'synthetic', `IJburg harbour ${id}: rectangle outline gets a ship hull plan`);
    const ends = endNarrowing(id);
    assert.ok(Math.min(...ends) < 0.4 && Math.max(...ends) < 0.8, `IJburg harbour ${id}: hull narrows at bow and stern (tip widths / beam (${ends.map(e => e.toFixed(2))})`);
  }
  // Oversize outlines: one cabin box over 800 m² reads as a warehouse on the water. Over
  // OVERSIZE_ARK_M2 an ark draws as a bare pontoon until it has a bespoke model.
  for (const id of ['w280034281', 'w844373451']) {
    assert.equal(draw(id).draw, 'pontoon', `${id}: oversize outline is a bare pontoon, not one cabin box`);
    assert.ok(maxZ(id) <= 0.5 + 1e-9, `${id}: nothing stands on the pontoon (${maxZ(id).toFixed(2)} m)`);
  }
  const area = (b: Houseboat) => { const f = houseboatFrame(b)!; return Math.abs(f.local.reduce((a, p, i) => { const q = f.local[(i + 1) % f.local.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2; };
  for (const b of boats as Houseboat[]) if (!b.stale && houseboatFrame(b) && area(b) > OVERSIZE_ARK_M2) assert.notEqual(houseboatReceipt(b).draw, 'ark', `${b.id}: ${area(b).toFixed(0)} m² drawn as one ark cabin`);
  // A mooring of six ships mapped as one outline, and a pier, are not houseboats.
  for (const id of ['w490964570', 'w976907379']) assert.equal(draw(id).draw, 'hidden', `${id}: not a houseboat on the photo`);
  console.log(`houseboats: pinned sites ok (IJburg harbour ${ships.length}/${harbour.length} ships, Slurink and w844373451 bare pontoons)`);
}

// Storeys measured on the AHN4 DSM (houseboat plan G7, 2026-12-18; scripts/houseboat-kinds/storeys.ts).
// Two-storey arks the OSM tags drew as one; a tall one-storey glass pavilion row on the Amstel and
// a partial upper storey stay unmeasured; and the rule's own cut-offs.
{
  const { storeyLevels, storeyFeatures, WATER_NAP } = await import('./houseboat-kinds/storeyLevels.ts');
  const { boats: verdicts }: { boats: Record<string, number> } = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/storey-levels.json', 'utf8'));
  const twoStorey = {
    w280116514: 'ark at 52.3577, 4.9685, cabin top 6.1 m above the water',
    w276997922: 'ark at 52.3416, 4.8481, 5.9 m',
    w276997937: 'its neighbour (52.3419, 4.8482), 5.7 m over the whole outline',
    w280516461: 'ark at 52.4244, 4.8582, 5.7 m',
    w276272668: 'ark at 52.3773, 4.8695, 5.9 m',
  };
  for (const [id, where] of Object.entries(twoStorey)) assert.equal(verdicts[id], 2, `${id}: two storeys measured, ${where}`);
  // Amstel glass pavilions (52.3667, 4.8925): one tall storey, 4.3-5.3 m; OSM says 1, AHN must not say 2.
  for (const id of ['w266907899', 'w266907900', 'w266907901', 'w266907902', 'w266907903']) assert.ok(verdicts[id] !== 2, `${id}: Amstel pavilion is not two storeys`);
  // Fitzcarraldo (OSM 2): its upper deckhouse covers a fifth of the hull; too small to call, so OSM's tag stands alone.
  assert.equal(verdicts.w276997857, undefined, 'Fitzcarraldo: partial upper storey not measured');
  // Stale outlines (the photo pass's empty berths) never get a verdict.
  for (const b of boats as Houseboat[]) if (b.stale) assert.equal(verdicts[b.id], undefined, `${b.id}: stale outline has no measured levels`);
  const counts = Object.values(verdicts).reduce((a, v) => { a[v] = (a[v] ?? 0) + 1; return a; }, {} as Record<number, number>);
  assert.ok(counts[2] >= 150 && counts[2] < 400, `two-storey verdicts in a plausible range (${counts[2]})`);
  // The rule: a flat roof 2.6 m up is one storey, 5.6 m two; a roof light over 10 % is not a storey.
  const flat = (h: number, n = 200, extra: number[] = []) => storeyFeatures(n, [...new Array(n - extra.length).fill(h), ...extra]);
  assert.equal(storeyLevels(flat(2.6)).levels, 1);
  assert.equal(storeyLevels(flat(5.6)).levels, 2);
  assert.equal(storeyLevels(flat(4.4)).levels, null, 'between bands: no level');
  assert.equal(storeyLevels(flat(2.6, 200, new Array(20).fill(5.6))).levels, 1, 'a 10 % roof light is not a storey');
  assert.equal(storeyLevels(flat(2.6, 200, new Array(60).fill(9))).levels, null, 'canopy over the roof: no level');
  assert.equal(storeyLevels(storeyFeatures(200, new Array(100).fill(2.6))).levels, null, 'half the outline open water in 2020: no level');
  assert.ok(Math.abs(WATER_NAP + 0.4) < 1e-9);
  // The published extract carries them, marked as measured; OSM's tag is never overwritten.
  const { houseboatGeometry: geo } = await import('../src/canalRecall/houseboats.ts');
  type M = Houseboat & { levelsFrom?: 'ahn' };
  const pub = new Map<string, M>((boats as M[]).map(b => [b.id, b]));
  for (const id of Object.keys(twoStorey)) {
    const b = pub.get(id)!;
    assert.equal(b.levels, 2, `${id}: extract carries the measured two storeys`);
    assert.equal(b.levelsFrom, 'ahn', `${id}: marked as measured`);
    const top = Math.max(...geo(b, { lng: b.ring[0][0], lat: b.ring[0][1] })!.tris.flatMap(t => t.p.map(p => p[2])));
    assert.ok(top > 5, `${id}: drawn two storeys high (${top.toFixed(2)} m)`);
  }
  assert.equal(pub.get('w276997857')!.levels, 2, 'Fitzcarraldo keeps OSM building:levels=2');
  for (const b of pub.values()) if (b.levelsFrom) assert.equal(b.levels, verdicts[b.id], `${b.id}: extract levels match the verdict`);
  console.log(`houseboats: storeys measured on ${Object.keys(verdicts).length} boats (${JSON.stringify(counts)}), pinned two-storey arks ok`);
}
