// Review sheet per pinned houseboat site (scripts/check-houseboats.ts): the PDOK orthophoto
// of the site beside Node renders of what the generator draws there (houseboatGeometry,
// rasterised by src/canalRecall/glbRaster under the game's light rig): a top view at the
// photo's scale, and an oblique view from the south-west quay side. No browser.
//   npx tsx scripts/houseboat-kinds/sites.ts [tag] [site,...] [--extract=path] [--tier=far|near] [--parts=0] [--out=dir/] [--focus=wayId]
//     -> artifacts/houseboat-kinds/sites/<site>-<tag>.jpg (long edge <= 2400)
// A fourth panel is a close-up from the quay side (~30 m), the distance the near tier draws at.
// The aerial crop is cached per site in artifacts/houseboat-kinds/sites/<site>-photo.jpg.
import fs from 'node:fs';
import proj4 from 'proj4';
import sharp from 'sharp';
import { withLooks } from '../../src/canalRecall/houseboatLook.ts';
import { houseboatGeometry, type Houseboat } from '../../src/canalRecall/houseboats.ts';
import { rasteriseScene, srgbDecode, type RasterScene } from '../../src/canalRecall/glbRaster/raster.ts';
import { GAME_RIG } from '../../src/canalRecall/glbRaster/look.ts';
import { RD } from './ortho.ts';

/** Centre [lng, lat], half extent (m). Every boat whose first vertex lies inside is drawn. */
export const SITES: Record<string, { at: [number, number]; half: number; note: string; focus?: string }> = {
  'ijburg-harbour': { at: [4.98955, 52.36085], half: 120, note: 'IJburg ship harbour: ~30 ships mapped as 40 x 6.6 m rectangles' },
  slurink: { at: [4.95637, 52.37402], half: 60, note: 'Bunkerstation Slurink w280034281, 809 m2' },
  w844373451: { at: [4.87736, 52.41120], half: 45, note: 'floating office w844373451, 820 m2' },
  prinsengracht: { at: [4.88268, 52.36930], half: 55, note: 'Prinsengracht south of the Houseboat Museum: arks and barges', focus: 'w266659815' },
  'barge-row': { at: [4.96500, 52.38190], half: 55, note: 'Zeeburg, Nieuwe Vaart: a row of converted barges (woonschepen)', focus: 'w280843674' },
  museumhaven: { at: [4.91270, 52.37330], half: 90, note: 'Museumhaven, Oosterdok between NEMO and the Scheepvaartmuseum' },
  singelgracht: { at: [4.8932, 52.35828], half: 45, note: 'Singelgracht at the Weteringschans (note 57ac4371): "boats look a bit ... flat? heavy?"', focus: 'w268458989' },
  storeys: { at: [4.84815, 52.34165], half: 40, note: 'G7: arks whose AHN cabin top reads two storeys (w276997922, w276997937)' },
};

const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
const tag = args[0] ?? 'now', only = args[1]?.split(',');
const extractPath = process.argv.find(a => a.startsWith('--extract='))?.slice(10) ?? 'public/data/extracts/amsterdam/houseboats.json';
const boats: Houseboat[] = withLooks(JSON.parse(fs.readFileSync(extractPath, 'utf8')).boats, JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboat-looks.json', 'utf8')));
const OUT = process.argv.find(a => a.startsWith('--out='))?.slice(6).replace(/\/$/, '') ?? 'artifacts/houseboat-kinds/sites';
const PHOTOS = 'artifacts/houseboat-kinds/sites';
const tier = (process.argv.find(a => a.startsWith('--tier='))?.slice(7) ?? 'far') as 'far' | 'near';
const parts = !process.argv.includes('--parts=0');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(PHOTOS, { recursive: true });
const PX = 0.25; // photo metres per pixel
const WATER = '#3f5f72';

const linear = (hex: string): [number, number, number] => { const n = parseInt(hex.slice(1), 16); return [srgbDecode(((n >> 16) & 255) / 255), srgbDecode(((n >> 8) & 255) / 255), srgbDecode((n & 255) / 255)]; };

async function photo(site: string, at: [number, number], half: number) {
  const file = `${PHOTOS}/${site}-photo.jpg`;
  if (!fs.existsSync(file)) {
    const [x, y] = proj4('EPSG:4326', RD, at) as [number, number];
    const size = Math.round(2 * half / PX);
    const url = new URL('https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0');
    url.search = new URLSearchParams({ service: 'WMS', version: '1.3.0', request: 'GetMap', layers: '2026_orthoHR', styles: '', crs: 'EPSG:28992', bbox: [x - half, y - half, x + half, y + half].join(','), width: String(size), height: String(size), format: 'image/jpeg' }).toString();
    const res = await fetch(url);
    if (!res.ok) throw Error(`${site}: PDOK ${res.status}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}

/** The site's boats as one raster scene in the renderer's frame (x east, y up, z south). */
function scene(at: [number, number], half: number): RasterScene {
  const origin = { lng: at[0], lat: at[1] };
  const kx = 111_320 * Math.cos(at[1] * Math.PI / 180), ky = 110_540;
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const push = (p: readonly number[], n: readonly number[], c: readonly number[]) => { pos.push(p[0], p[2], -p[1]); nor.push(n[0], n[2], -n[1]); col.push(...c); };
  // Water: one big quad just under the waterline.
  const w = linear(WATER), R = half * 4;
  for (const [a, b] of [[-R, -R], [R, -R], [R, R], [-R, -R], [R, R], [-R, R]]) push([a, b, -0.12], [0, 0, 1], w);
  for (const boat of boats) {
    const [lng, lat] = boat.ring[0];
    if (Math.abs((lng - at[0]) * kx) > half * 1.3 || Math.abs((lat - at[1]) * ky) > half * 1.3) continue;
    const g = houseboatGeometry(boat, origin, { tier, parts });
    if (!g) continue;
    for (const t of g.tris) { const c = linear(t.hex); for (const p of t.p) push(p, t.n, c); }
  }
  const n = pos.length / 3;
  return {
    positions: new Float32Array(pos), normals: new Float32Array(nor), uvs: new Float32Array(n * 2), shade: new Float32Array(n).fill(1), colors: new Float32Array(col),
    indices: Uint32Array.from({ length: n }, (_, i) => i), triMaterial: new Uint16Array(n / 3),
    materials: [{ kind: 'lit', color: [1, 1, 1], doubleSided: true }],
  };
}

const label = (text: string, w: number) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30"><rect width="100%" height="100%" fill="#111"/><text x="8" y="21" font-family="Helvetica" font-size="17" fill="#fff">${text.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text></svg>`);

for (const [site, { at, half, note }] of Object.entries(SITES)) {
  if (only && !only.includes(site)) continue;
  const S = 760;
  // OSM outlines over the photo, so a misplaced outline reads as such.
  const [ox, oy] = proj4('EPSG:4326', RD, at) as [number, number];
  const polys = boats.filter(b => { const p = proj4('EPSG:4326', RD, b.ring[0]) as [number, number]; return Math.abs(p[0] - ox) < half * 1.3 && Math.abs(p[1] - oy) < half * 1.3; })
    .map(b => `<polygon points="${b.ring.map(ll => { const [x, y] = proj4('EPSG:4326', RD, ll) as [number, number]; return `${((x - ox + half) / (2 * half) * S).toFixed(1)},${((oy + half - y) / (2 * half) * S).toFixed(1)}`; }).join(' ')}" fill="none" stroke="${b.stale ? '#ff5050' : '#00e5ff'}" stroke-width="1" stroke-opacity="0.8"/>`).join('');
  const photoPng = await sharp(await sharp(await photo(site, at, half)).resize(S, S).png().toBuffer()).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${polys}</svg>`) }]).png().toBuffer();
  const sc = scene(at, half);
  const top = rasteriseScene(sc, { eye: [0, 400, 0.001], target: [0, 0, 0], fov: 30, width: S, height: S, ortho: [-half, half, half, -half] }, { light: GAME_RIG, background: [63, 95, 114] });
  const d = half * 1.6;
  const oblique = rasteriseScene(sc, { eye: [-d * 0.55, d * 0.55, d * 0.95], target: [0, 0, -half * 0.05], fov: 40, width: S, height: S }, { light: GAME_RIG, background: [201, 214, 224] });
  // Close-up: an eye 8 m up (a quay or bridge), ~25 m south-west of the drawn boat nearest the site centre (`focus` names one).
  const kx = 111_320 * Math.cos(at[1] * Math.PI / 180), ky = 110_540;
  const centreOf = (b: Houseboat) => { const n = b.ring.length - 1; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += (b.ring[i][0] - at[0]) * kx; y += (b.ring[i][1] - at[1]) * ky; } return [x / n, y / n]; };
  const focusBoat = boats.find(b => b.id === (process.argv.find(a => a.startsWith('--focus='))?.slice(8) ?? SITES[site].focus)) ?? boats.filter(b => !b.stale).sort((p, q) => Math.hypot(...centreOf(p)) - Math.hypot(...centreOf(q)))[0];
  const [fx, fy] = centreOf(focusBoat);
  const close = rasteriseScene(sc, { eye: [fx - 17, 8, -fy + 17], target: [fx, 1.2, -fy], fov: 50, width: S, height: S }, { light: GAME_RIG, background: [201, 214, 224] });
  const png = (img: { width: number; height: number; rgba: Uint8ClampedArray }) => sharp(Buffer.from(img.rgba.buffer, img.rgba.byteOffset, img.rgba.byteLength), { raw: { width: img.width, height: img.height, channels: 4 } }).png().toBuffer();
  const panels = [
    { b: photoPng, t: `${site}: PDOK 2026 orthophoto, OSM outlines (red: hidden)` },
    { b: await png(top), t: `generator, top (${tag})` },
    { b: await png(oblique), t: `generator, oblique from SW (${tag})` },
    { b: await png(close), t: `close-up of ${focusBoat.id}, 25 m (${tier} tier${parts ? '' : ', parts off'})` },
  ];
  const W = panels.length * (S + 6);
  const comps: sharp.OverlayOptions[] = [{ input: label(note, W), left: 0, top: 0 }];
  panels.forEach((p, i) => comps.push({ input: label(p.t, S), left: i * (S + 6), top: 30 }, { input: p.b, left: i * (S + 6), top: 60 }));
  const file = `${OUT}/${site}-${tag}.jpg`;
  const full = await sharp({ create: { width: W, height: S + 60, channels: 3, background: '#111' } }).composite(comps).png().toBuffer();
  await sharp(full).resize({ width: 2400, withoutEnlargement: true }).jpeg({ quality: 86 }).toFile(file);
  console.log(file);
}
