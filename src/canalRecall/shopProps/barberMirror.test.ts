// Run: node --import tsx --test src/canalRecall/shopProps/barberMirror.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { barberStation } from './props';
import { buildChunk } from '../threeBuildingMesh';

// Named regression (feedback 91f17bb1 "texture fighting in barber shop window" and 586ae05c "mirrors acting weird?",
// Ferdinand Bolstraat from the air: Waylluyy barber, pand 0363100012153210): the barber station's mirror frame was a
// panel 1 cm behind its glass, 0.12 mm in the window relief (retailFront.ts INSIDE.squash), and the two z-fought.
const off = <T>(f: () => T): T => { (globalThis as Record<string, unknown>).__canalRecallBarberMirror = false; try { return f(); } finally { delete (globalThis as Record<string, unknown>).__canalRecallBarberMirror; } };

/** Pairs of street-facing (+y) prop faces that overlap across the wall and stand at different depths. */
function stacked(tris: ReturnType<typeof barberStation>): number {
  const facing = tris.filter(t => t.n[1] > 0.99 && Math.abs(t.n[0]) < 1e-6 && Math.abs(t.n[2]) < 1e-6);
  const box = (t: (typeof facing)[number]) => [Math.min(...t.p.map(p => p[0])), Math.max(...t.p.map(p => p[0])), Math.min(...t.p.map(p => p[2])), Math.max(...t.p.map(p => p[2]))];
  let n = 0;
  for (let i = 0; i < facing.length; i++) for (let j = i + 1; j < facing.length; j++) {
    const a = box(facing[i]), b = box(facing[j]);
    if (Math.abs(facing[i].p[0][1] - facing[j].p[0][1]) < 1e-9 || facing[i].hex === facing[j].hex) continue;
    if (Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.01 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.01) n++;
  }
  return n;
}

test('the barber mirror is glass inside four frame bars, in one plane; ?barberMirror=0 draws the panel behind it', () => {
  const tris = barberStation('#7a1f2b');
  const mirror = tris.filter(t => t.hex === '#2b2724' || t.hex === '#cfd9dd');
  assert.ok(mirror.every(t => t.p.every(p => p[1] === -0.8)), 'frame and glass in the plane y -0.8');
  assert.equal(stacked(tris.filter(t => t.hex === '#2b2724' || t.hex === '#cfd9dd')), 0, 'no frame face behind the glass');
  assert.ok(stacked(off(() => barberStation('#7a1f2b')).filter(t => t.hex === '#2b2724' || t.hex === '#cfd9dd')) > 0, 'the old panel sat behind it');
});

test('a barber front in the window relief has no mirror glass over its frame a fraction of a millimetre apart', () => {
  const origin = { lng: 4.89, lat: 52.355 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
  const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
  const shop = { id: 'NL.IMBAG.Pand.0363100012153210', polygons: [[[pt(0, 0), pt(0, 10), pt(6, 10), pt(6, 0), pt(0, 0)]]], heightM: 16.05, minHeightM: 0, style: 'c19', wallHex: '#c5a883', plainLayer: 1,
    lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'hairdresser', at: pt(3, 0.3), word: 'WAYLLUYY' } } as unknown as Parameters<typeof buildChunk>[0][number];
  const streets = Float32Array.from([-20, -3, 30, -3]);
  // Overlapping parallel faces of different colours under 0.5 mm apart (the z-fight's signature at 100 m from the air),
  // one of them the mirror glass (its relief tint). The till screen on the counter (5 mm proud of its box, 0.06 mm in
  // the relief) is the same kind of stack, a few pixels from the air: not counted here.
  const glass = (col: string) => col.endsWith(':159,161,161');
  const fights = (c: ReturnType<typeof buildChunk>) => {
    const t: { n: number[]; d: number; b: number[]; col: string }[] = [];
    for (let i = 0; i < c.indices.length; i += 3) {
      const p = [0, 1, 2].map(k => { const v = c.indices[i + k]; return [c.positions[v * 3], c.positions[v * 3 + 1], c.positions[v * 3 + 2]]; });
      const u = p[1].map((v, k) => v - p[0][k]), w = p[2].map((v, k) => v - p[0][k]);
      const nn = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], L = Math.hypot(...nn);
      if (L < 1e-9 || Math.abs(nn[2] / L) > 0.2) continue;
      const n = nn.map(x => x / L), a = p.map(q => -n[1] * q[0] + n[0] * q[1]), z = p.map(q => q[2]), v = c.indices[i];
      t.push({ n, d: n[0] * p[0][0] + n[1] * p[0][1], b: [Math.min(...a), Math.max(...a), Math.min(...z), Math.max(...z)], col: c.tints ? `${c.layers?.[v]}:${c.tints[v * 4]},${c.tints[v * 4 + 1]},${c.tints[v * 4 + 2]}` : String(c.layers?.[v]) });
    }
    let n = 0;
    for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) {
      const A = t[i], B = t[j];
      if (!glass(A.col) && !glass(B.col)) continue;
      if (A.col === B.col || A.n[0] * B.n[0] + A.n[1] * B.n[1] < 0.9999 || Math.abs(A.d - B.d) > 5e-4) continue;
      if (Math.min(A.b[1], B.b[1]) - Math.max(A.b[0], B.b[0]) > 0.02 && Math.min(A.b[3], B.b[3]) - Math.max(A.b[2], B.b[2]) > 0.02) n++;
    }
    return n;
  };
  // Lane shop-interiors-20261211: the window relief is the path without a 3D room (`?shop3dInteriors=0`); with rooms on
  // (the default) the barber stands in its room, and that too must not fight.
  const g = globalThis as { __canalRecallShop3dInteriors?: boolean };
  g.__canalRecallShop3dInteriors = false;
  try {
    const before = off(() => fights(buildChunk([shop], origin, 'walls', streets)));
    const after = fights(buildChunk([shop], origin, 'walls', streets));
    assert.ok(before > 0, `the old mirrors fought (${before})`);
    assert.equal(after, 0, 'no stacked faces under half a millimetre');
  } finally { delete g.__canalRecallShop3dInteriors; }
  assert.equal(fights(buildChunk([shop], origin, 'walls', streets)), 0, 'no stacked faces in the 3D room either');
});
