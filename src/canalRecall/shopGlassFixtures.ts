// Lane shop-glass-20261212: fixtures shared by shopGlass.test.ts (the HEMA and Club 204 pands of shopCellRooms.test.ts,
// a concave curved shop corner) and the byte-identity digests pinned there.
import { createHash } from 'node:crypto';
import { buildChunk, type Chunk } from './threeBuildingMesh.js';

type Mb = Parameters<typeof buildChunk>[0][number];
export const origin = { lng: 4.863, lat: 52.3646 };
const kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
export const local = (lng: number, lat: number): [number, number] => [(lng - origin.lng) * kx, (lat - origin.lat) * 110540];
export const lngLatOf = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];

export const HEMA_RING: Array<[number, number]> = [[4.862891, 52.364721], [4.863111, 52.364376], [4.863668, 52.36451], [4.863662, 52.364519], [4.86381, 52.364554], [4.863753, 52.364643], [4.86355, 52.364594], [4.863505, 52.364663], [4.863501, 52.364662], [4.863367, 52.364869], [4.86292, 52.364761], [4.862939, 52.364732], [4.862891, 52.364721]];
export const hema = { id: 'NL.IMBAG.Pand.0363100012093995', polygons: [[HEMA_RING]], heightM: 15.3, minHeightM: 0, style: 'c19', wallHex: '#6b5040', plainLayer: 1, accentHex: '#1f4d3a',
  layers: { upper: 82, ground: 70, door: 84 }, lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'hema', at: [4.862965, 52.364772] } } as unknown as Mb;
const [k0, k1] = [local(4.8636, 52.36495), local(4.8624, 52.36466)], [j0, j1] = [local(4.86272, 52.36475), local(4.86296, 52.36437)];
export const hemaStreets = Float32Array.from([...k0, ...k1, ...j0, ...j1]);

export const CLUB_RING: Array<[number, number]> = [[4.86009, 52.359222], [4.860143, 52.359141], [4.860168, 52.359134], [4.860283, 52.359164], [4.860282, 52.359166], [4.860436, 52.359205], [4.86028, 52.359428], [4.860232, 52.359416], [4.860268, 52.359363], [4.860187, 52.359343], [4.860211, 52.359307], [4.860193, 52.359302], [4.860224, 52.359254], [4.86009, 52.359222]];
export const club = { id: 'NL.IMBAG.Pand.0363100012153778', polygons: [[CLUB_RING]], heightM: 11.3, minHeightM: 0, style: 'c19', wallHex: '#63493e', accentHex: '#22313a', groundHex: '#2f4a3a', plainLayer: 75,
  layers: { upper: 88, ground: 74, door: 90 }, lid: { hex: '#6e7074', flatLayer: 194 }, shopfront: true, retailFront: { template: 'bike', at: [4.860313, 52.359202], word: 'CLUB 204', bike: { cls: 'premium' } } } as unknown as Mb;
const [o0, o1] = [local(4.8597, 52.358965), local(4.8612, 52.359355)], [w0, w1] = [local(4.85996, 52.35940), local(4.86004, 52.35900)];
export const clubStreets = Float32Array.from([...o0, ...o1, ...w0, ...w1]);

/**
 * A shop block whose street face is a concave curve (round 48's curvedFronts; the Dam room of note 2a6c7f00 stood out of
 * a front like it): a 36 m face bowed 4.5 m into the block over 12 facets of ~3 m, 6 m deep, a template front at its
 * west end.
 */
export function concaveRing(): Array<[number, number]> {
  const pts: Array<[number, number]> = [], L = 36, sag = 4.5, n = 12, depth = 6;
  for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, t = x / (L / 2); pts.push([x, sag * (1 - t * t)]); }
  pts.push([L / 2, sag + depth], [-L / 2, sag + depth], pts[0]);
  return pts.map(([x, y]) => lngLatOf(x, y));
}
export const curve = { id: 'NL.IMBAG.Pand.0363100099990001', polygons: [[concaveRing()]], heightM: 14, minHeightM: 0, style: 'c19', wallHex: '#6b5040', plainLayer: 1, accentHex: '#1f4d3a',
  layers: { upper: 82, ground: 70, door: 84 }, lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'hema', at: lngLatOf(-15, 1.5) } } as unknown as Mb;
export const curveStreets = Float32Array.from([-30, -8, 30, -8]);

/**
 * A rounded shop corner (note 969841cf, the Reguliersbreestraat corner of round 48): 14 m along the south street, a
 * quarter turn of radius 5 m in 8 facets of ~1 m, 14 m up the east street; a template front on the south face.
 */
export function cornerRing(): Array<[number, number]> {
  const R = 5, pts: Array<[number, number]> = [[-14, 0]];
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / 8; pts.push([R * Math.cos(a), R + R * Math.sin(a)]); }
  pts.push([5, 19], [-14, 19], [-14, 0]);
  return pts.map(([x, y]) => lngLatOf(x, y));
}
export const corner = { id: 'NL.IMBAG.Pand.0363100099990002', polygons: [[cornerRing()]], heightM: 16, minHeightM: 0, style: 'c19', wallHex: '#c9a86a', plainLayer: 1, accentHex: '#1f4d3a',
  layers: { upper: 82, ground: 70, door: 84 }, lid: { hex: '#555555', flatLayer: 2 }, retailFront: { template: 'hema', at: lngLatOf(-11, 0) } } as unknown as Mb;
export const cornerStreets = Float32Array.from([-30, -7, 30, -7, 12, -30, 12, 40]);

type G = Record<string, unknown>;
const FLAGS = ['__canalRecallShopCellRooms', '__canalRecallCutColumns', '__canalRecallBusinessRooms', '__canalRecallShop3dInteriors', '__canalRecallShopCornerWrap', '__canalRecallFrontEnds', '__canalRecallCellCutPanes', '__canalRecallCellRoomCells', '__canalRecallCellPaneGoods', '__canalRecallRoomGlass', '__canalRecallRoomClip', '__canalRecallPaneFill', '__canalRecallCurvedFronts',
  '__canalRecallFrontFit', '__canalRecallPaneGlass', '__canalRecallFrontTone', '__canalRecallRoomFade', '__canalRecallChainFrontOnce', '__canalRecallSpecFit', '__canalRecallChainUnits', '__canalRecallHotelPlain', '__canalRecallCornerMeet', '__canalRecallChainFronts', '__canalRecallRoomBackstop'];
/** Build with globals set for the call (unset ones keep their defaults); every lane flag listed is restored after. */
export function withFlags<T>(flags: Record<string, boolean>, run: () => T): T {
  const g = globalThis as G, before = new Map(FLAGS.map(k => [k, g[k]] as const));
  try { for (const [k, v] of Object.entries(flags)) g[`__canalRecall${k[0].toUpperCase()}${k.slice(1)}`] = v; return run(); }
  finally { for (const [k, v] of before) { if (v === undefined) delete g[k]; else g[k] = v; } }
}
/** The lane's flags all off. */
export const LANE_OFF = { cellRoomCells: false, cellPaneGoods: false, roomGlass: false, roomClip: false, paneFill: false } as const;

/** A chunk's digest: positions, tints, layers, uvs, indices and ranges. */
export function chunkDigest(c: Chunk): string {
  const h = createHash('sha256');
  for (const a of [c.positions, c.tints, c.layers, c.uvs, c.indices]) if (a) h.update(Buffer.from((a as ArrayBufferView).buffer, (a as ArrayBufferView).byteOffset, (a as ArrayBufferView).byteLength));
  h.update(JSON.stringify(c.ranges));
  return h.digest('hex').slice(0, 16);
}
