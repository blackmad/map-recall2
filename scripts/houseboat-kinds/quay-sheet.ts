// G5 review sheet: the PDOK orthophoto of a site beside Node renders of the boats with
// their quay fittings (houseboatQuay.ts) over the own ground's land, piers and water as
// the quay reading sees them (land in stone at its measured top, piers in timber). No browser.
//   npx tsx scripts/houseboat-kinds/quay-sheet.ts [out-dir] [site,...]
//     -> <out-dir>/<site>.jpg (default artifacts/houseboat-kinds/quays-g5)
import fs from 'node:fs';
import proj4 from 'proj4';
import sharp from 'sharp';
import { readFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal, WATER_Z, GAME_ORIGIN } from '../../src/canalRecall/ownGround/groundStore.ts';
import { houseboatFrame, houseboatGeometry, houseboatReceipt, type Houseboat } from '../../src/canalRecall/houseboats.ts';
import { readBerth, berthRecord, quayPlan, quayFittings } from '../../src/canalRecall/houseboatQuay.ts';
import { rasteriseScene, srgbDecode, type RasterScene } from '../../src/canalRecall/glbRaster/raster.ts';
import { GAME_RIG } from '../../src/canalRecall/glbRaster/look.ts';
import { RD } from './ortho.ts';
import { groundProbe } from './quays.ts';

export const SITES: Record<string, { at: [number, number]; half: number; note: string }> = {
  'prinsengracht-westermarkt': { at: [4.88553, 52.37763], half: 35, note: 'Prinsengracht by the Westermarkt: arks and ships alongside the quay' },
  'hendrika-maria': { at: [4.88265, 52.37015], half: 30, note: 'Prinsengracht: the Houseboat Museum (Hendrika Maria w174999382) alongside' },
  bilderdijkgracht: { at: [4.87123, 52.36603], half: 35, note: 'Bilderdijkgracht arks (feedback 2c948e94)' },
  'ijburg-harbour': { at: [4.98955, 52.36085], half: 55, note: 'IJburg ship harbour: ships end-on to the jetty, sterns to the pier' },
  'amstel-rafted': { at: [4.90107, 52.36506], half: 35, note: 'Amstel: w268446498 rafted outside w268446497' },
};

const ROOT = 'public/data/extracts/amsterdam';
const args = process.argv.slice(2);
const OUT = args[0] ?? 'artifacts/houseboat-kinds/quays-g5', only = args[1]?.split(',');
fs.mkdirSync(OUT, { recursive: true });
const CACHE = 'artifacts/houseboat-kinds/quays-g5-photos';
fs.mkdirSync(CACHE, { recursive: true });
const { boats }: { boats: Houseboat[] } = JSON.parse(fs.readFileSync(join(ROOT, 'houseboats.json'), 'utf8'));
const readExtract = async (path: string) => { const file = join(ROOT, path); if (!existsSync(file)) throw new Error(`${path}: missing`); const bytes = readFileSync(file); return new Uint8Array(bytes[0] === 0x1f && bytes[1] === 0x8b ? gunzipSync(bytes) : bytes); };
const store = new GroundStore(readExtract, {});
await store.init();

const linear = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [srgbDecode(((n >> 16) & 255) / 255), srgbDecode(((n >> 8) & 255) / 255), srgbDecode((n & 255) / 255)]; };
/** The generator's hull tops (houseboats.ts): the deck the gangway lands on. */
const DECK = { ark: 0.58, pontoon: 0.5, barge: 0.9, hullbox: 0.7 } as const;
function fnv(text: string) { let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }

async function photo(site: string, at: [number, number], half: number) {
  const file = `${CACHE}/${site}.jpg`;
  if (!fs.existsSync(file)) {
    const [x, y] = proj4('EPSG:4326', RD, at) as [number, number];
    const size = Math.round(2 * half / 0.1);
    const url = new URL('https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0');
    url.search = new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: 'Actueel_orthoHR', styles: '', crs: 'EPSG:28992', bbox: [x - half, y - half, x + half, y + half].join(','), width: String(size), height: String(size), format: 'image/jpeg' }).toString();
    const res = await fetch(url);
    if (!res.ok) throw Error(`${site}: PDOK ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}

const label = (text: string, w: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30"><rect width="100%" height="100%" fill="#111"/><text x="8" y="21" font-family="Helvetica" font-size="16" fill="#fff">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`);

for (const [site, { at, half, note }] of Object.entries(SITES)) {
  if (only && !only.includes(site)) continue;
  const [sx, sy] = toLocal(at[0], at[1]);
  const key = store.cellAt(sx, sy);
  for (const k of [key, ...GroundStore.neighbours(key)]) await store.waterCell(k);
  await store.ensureRelief([sx - half - 30, sy - half - 30, sx + half + 30, sy + half + 30]);
  const wz = store.waterZ(sx, sy), waterZ = Number.isFinite(wz) ? wz : WATER_Z;
  const scene = boats.filter(b => !b.stale).map(b => {
    const ring = b.ring.map(([lng, lat]) => toLocal(lng, lat) as [number, number]);
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    return { id: b.id, ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as [number, number, number, number], boat: b };
  }).filter(s => Math.abs(s.box[0] - sx) < half * 1.6 && Math.abs(s.box[1] - sy) < half * 1.6);
  const probe = groundProbe(store, scene, waterZ);
  // Raster frame: x east, y up, z south, metres from the site centre; scene z = height above the water.
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const push = (p: readonly number[], n: readonly number[], c: readonly number[]) => { pos.push(p[0] - sx, p[2], -(p[1] - sy)); nor.push(n[0], n[2], -n[1]); col.push(...c); };
  const W = linear('#3f5f72'), R = half * 4;
  for (const [a, b] of [[-R, -R], [R, -R], [R, R], [-R, -R], [R, R], [-R, R]]) push([sx + a, sy + b, -0.05], [0, 0, 1], W);
  // Ground cells as the probe reads them (0.5 m), land in stone at its top, piers in timber.
  const step = 0.5, stone = linear('#b9b3a6'), timber = linear('#8d7656');
  for (let x = sx - half; x < sx + half; x += step) for (let y = sy - half; y < sy + half; y += step) {
    const s = probe(x + step / 2, y + step / 2);
    if (s.kind !== 'land' && s.kind !== 'pier') continue;
    const z = s.top, c = s.kind === 'pier' ? timber : stone;
    for (const [a, b] of [[0, 0], [step, 0], [step, step], [0, 0], [step, step], [0, step]]) push([x + a, y + b, z], [0, 0, 1], c);
  }
  let notes: string[] = [], tris = 0, focus: [number, number, number, number] | null = null, focusD = Infinity;
  for (const s of scene) {
    const frame = houseboatFrame(s.boat, GAME_ORIGIN), g = houseboatGeometry(s.boat, GAME_ORIGIN);
    if (!frame || !g) continue;
    const quay = berthRecord(frame, readBerth(frame, probe, s.id), (x, y) => fromLocal(x, y) as [number, number]);
    const plan = quayPlan(frame, quay, GAME_ORIGIN), draw = houseboatReceipt(s.boat, frame).draw;
    const deckZ = draw === 'hidden' ? 0.5 : DECK[draw];
    // An ark's gangway lands on its open deck end (houseboats.ts deckAtStart / deckLen).
    const deckLen = Math.min(3.5, Math.max(1.4, frame.length * 0.14));
    const gangwayAt = draw === 'ark' && plan?.axis === 'v' ? (fnv(`${s.id}:deck`) < 0.5 ? -1 : 1) * (frame.length / 2 - deckLen / 2) : undefined;
    const fit = quayFittings(frame, plan, { deckZ, gangwayAt });
    tris = Math.max(tris, fit.length);
    if (plan?.gangway && plan.edge.length && Math.hypot(frame.cx - sx, frame.cy - sy) < focusD) {
      // The quay edge where the gangway lands, and the outward direction of the face.
      focusD = Math.hypot(frame.cx - sx, frame.cy - sy);
      const a = gangwayAt ?? 0, e = plan.edge.reduce((b, p) => Math.abs(p.along - a) < Math.abs(b.along - a) ? p : b);
      const [u, v] = plan.axis === 'v' ? [e.along, plan.sign * e.out] : [plan.sign * e.out, e.along], [du, dv] = plan.axis === 'v' ? [0, plan.sign] : [plan.sign, 0];
      focus = [frame.cx + frame.ux * u + frame.vx * v - sx, frame.cy + frame.uy * u + frame.vy * v - sy, frame.ux * du + frame.vx * dv, frame.uy * du + frame.vy * dv];
    }
    if (Math.hypot(frame.cx - sx, frame.cy - sy) < half) notes.push(`${s.id} ${quay.berth}${plan ? ` ${plan.axis}${plan.sign > 0 ? '+' : '-'} gap ${plan.gap.toFixed(1)} top ${plan.top.toFixed(2)}${plan.gangway ? '' : ' no-gangway'}` : ''} ${fit.length}t`);
    for (const t of [...g.tris, ...fit]) { const c = linear(t.hex); for (const p of t.p) push(p, t.n, c); }
  }
  const n = pos.length / 3;
  const sc: RasterScene = {
    positions: new Float32Array(pos), normals: new Float32Array(nor), uvs: new Float32Array(n * 2), shade: new Float32Array(n).fill(1), colors: new Float32Array(col),
    indices: Uint32Array.from({ length: n }, (_, i) => i), triMaterial: new Uint16Array(n / 3),
    materials: [{ kind: 'lit', color: [1, 1, 1], doubleSided: true }],
  };
  const S = 760;
  const top = rasteriseScene(sc, { eye: [0, 400, 0.001], target: [0, 0, 0], fov: 30, width: S, height: S, ortho: [-half, half, half, -half] }, { light: GAME_RIG, background: [63, 95, 114] });
  // From the quay, 9 m back from the edge the gangway lands on and 6 m to one side, looking back at the boat.
  const [fx, fy, qx, qy] = focus ?? [0, 0, 0, -1];
  const ex = fx + qx * 9 - qy * 6, ey = fy + qy * 9 + qx * 6;
  const oblique = rasteriseScene(sc, { eye: [ex, 4.5, -ey], target: [fx - qx * 2, 0.8, -(fy - qy * 2)], fov: 50, width: S, height: S }, { light: GAME_RIG, background: [201, 214, 224] });
  const png = (img: { width: number; height: number; rgba: Uint8ClampedArray }) => sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), { raw: { width: img.width, height: img.height, channels: 4 } }).png().toBuffer();
  const panels = [
    { b: await sharp(await photo(site, at, half)).resize(S, S).png().toBuffer(), t: `${site}: PDOK orthophoto` },
    { b: await png(top), t: 'G5 top: land (stone) / piers (timber) as read, gangways, lines, fenders' },
    { b: await png(oblique), t: 'G5 close-up from the quay: the boat nearest the centre with a gangway' },
  ];
  const Wd = panels.length * (S + 6);
  const comps: sharp.OverlayOptions[] = [{ input: label(note, Wd), left: 0, top: 0 }];
  panels.forEach((p, i) => comps.push({ input: label(p.t, S), left: i * (S + 6), top: 30 }, { input: p.b, left: i * (S + 6), top: 60 }));
  const file = `${OUT}/${site}.jpg`;
  const full = await sharp({ create: { width: Wd, height: S + 60, channels: 3, background: '#111' } }).composite(comps).png().toBuffer();
  await sharp(full).resize({ width: 2000, withoutEnlargement: true }).jpeg({ quality: 86 }).toFile(file);
  console.log(file, `max fittings ${tris} tris`);
  for (const line of notes.sort()) console.log('  ', line);
}
