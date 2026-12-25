// Repaints a borrowed model in the game's own look: a few flat, bright colours and clear shapes instead of a photograph
// (David, 2026-12-25: "these might be a little too high fidelity?").
//
//   npx tsx scripts/city-life/flat.ts [id ...] [--from dir]        no id: all of them; --from: read the files elsewhere
//
// Run it after slim.ts. Per model below: `plain`, one colour and no picture; `paint`, a drawing on the model's own
// unfolded skin (paint/<id>.svg); `snap`, its picture with every spot set to the nearest of a few colours.
import { readFileSync, statSync } from 'node:fs';
import { NodeIO, type Document, type Material } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, normals, simplify, unweld, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
/** `snap`: what is found in the picture -> what is drawn. By material name where a model has several. */
interface Look { plain?: string; /** With `plain`: this colour under height 0 of the file, painted on the unfolded skin. */ under?: string; /** Hard edges: every face its own light. */ hard?: true; paint?: true; snap?: Record<string, string>; tris?: number; px?: number }
export const LOOKS: Record<string, Look | Record<string, Look>> = {
  pigeon: { paint: true, tris: 420 },
  mallard: { paint: true, tris: 640 },
  gull_flying: { paint: true, tris: 420 },
  gull: { snap: { '#eaeaea': '#f4f5f3', '#707070': '#98a4b3', '#c27d10': '#f5a623', '#1c1c1c': '#2c2f36' }, tris: 560 },
  coot: { snap: { '#404040': '#3a3f4a', '#101010': '#3a3f4a', '#ffffff': '#ffffff', '#7a1010': '#d8402f' }, tris: 420 },
  garden_gnome: { snap: { '#c8161d': '#e23b34', '#7fb516': '#7cc242', '#5c8a10': '#7cc242', '#f5f5f5': '#fbfaf5', '#c9c9c9': '#fbfaf5', '#f0c4a8': '#f6c9a6', '#1f66a8': '#2f7fd0', '#7593b0': '#5f86ad', '#2d2a2c': '#3a3a40', '#e8a51c': '#ffd23e', '#9a7420': '#ffd23e', '#6e5418': '#ffd23e' }, tris: 700 },
  concrete_cat_statue: { plain: '#d9d3c3', tris: 360 },
  watering_can_metal_01: { plain: '#8fb8c4', hard: true },
  planter_box_01: { plain: '#b98a5a', hard: true },
  wooden_picnic_table: { plain: '#b98a5a', hard: true, tris: 500 },
  standing_chalkboard_01: { standing_chalkboard_01_frame: { plain: '#c07a45' }, standing_chalkboard_01_board: { snap: { '#303030': '#2f3f3a', '#7a4a20': '#c07a45' } } },
  krop_hands: { Default_OBJ: { plain: '#d2c8b8', under: '#a4614f', px: 512 }, drum: { plain: '#a4614f' } },
};

const DIR = 'public/canal-drive/models/borrowed', args = process.argv.slice(2), fromAt = args.indexOf('--from'), from = fromAt < 0 ? DIR : args[fromAt + 1];
const ids = args.filter((a, i) => fromAt < 0 || (i !== fromAt && i !== fromAt + 1));
await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const flatPng = (s: sharp.Sharp) => s.png({ palette: true, colours: 32, dither: 0, compressionLevel: 9 }).toBuffer();
async function snapped(picture: Uint8Array, snap: Record<string, string>, px: number): Promise<Buffer> {
  // Bigger first, and speckles out, so that the edges between colours come out smooth.
  const { data } = await sharp(Buffer.from(picture)).removeAlpha().resize(px, px, { fit: 'fill', kernel: 'cubic' }).median(5).raw().toBuffer({ resolveWithObject: true });
  const pairs = Object.entries(snap).map(([a, b]) => [rgb(a), rgb(b)] as const);
  for (let i = 0; i < data.length; i += 3) {
    let best = pairs[0], d = Infinity;
    for (const p of pairs) { const e = (data[i] - p[0][0]) ** 2 + (data[i + 1] - p[0][1]) ** 2 + (data[i + 2] - p[0][2]) ** 2; if (e < d) { d = e; best = p; } }
    data[i] = best[1][0]; data[i + 1] = best[1][1]; data[i + 2] = best[1][2];
  }
  return flatPng(sharp(data, { raw: { width: px, height: px, channels: 3 } }));
}
/** The skin as a drawing: `plain`, and over it the part of every triangle that lies under height 0 in `under`. */
function twoColours(doc: Document, material: Material, look: Look, px: number): string {
  let path = '';
  for (const node of doc.getRoot().listNodes()) for (const p of node.getMesh()?.listPrimitives() ?? []) if (p.getMaterial() === material) {
    const m = node.getWorldMatrix(), at = p.getAttribute('POSITION')!, uv = p.getAttribute('TEXCOORD_0')!, ix = p.getIndices()!;
    const corner = (i: number) => { const [x, y, z] = at.getElement(i, []), [u, v] = uv.getElement(i, []); return [u * px, v * px, m[1] * x + m[5] * y + m[9] * z + m[13]]; };
    for (let i = 0; i < ix.getCount(); i += 3) {
      const t = [0, 1, 2].map(k => corner(ix.getScalar(i + k))), low = t.flatMap((a, k) => {
        const b = t[(k + 1) % 3], s = a[2] / (a[2] - b[2]), out = a[2] < 0 ? [a] : [];
        return (a[2] < 0) === (b[2] < 0) ? out : [...out, [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s]];
      });
      if (low.length) path += `M${low.map(q => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')}Z`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}"><rect width="100%" height="100%" fill="${look.plain}"/><path d="${path}" fill="${look.under}" stroke="${look.under}" stroke-width="1"/></svg>`;
}
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

for (const id of ids.length ? ids : Object.keys(LOOKS)) {
  const doc = await io.read(`${from}/${id}.glb`), all = LOOKS[id];
  for (const m of doc.getRoot().listMaterials()) {
    const look = ((all as Record<string, Look>)[m.getName()] ?? all) as Look, tex = m.getBaseColorTexture(), px = look.px ?? 256;
    if (look.under) { tex!.setImage(await flatPng(sharp(Buffer.from(twoColours(doc, m, look, px))))).setMimeType('image/png'); continue; }
    if (look.plain) { m.setBaseColorTexture(null).setBaseColorFactor([...rgb(look.plain).map(lin), 1] as [number, number, number, number]); continue; }
    if (look.paint) tex!.setImage(await flatPng(sharp(readFileSync(`scripts/city-life/paint/${id}.svg`), { density: 72 * px / 100 * 2 }).resize(px, px))).setMimeType('image/png');
    else if (look.snap) tex!.setImage(await snapped(tex!.getImage()!, look.snap, px)).setMimeType('image/png');
    else throw new Error(`${id}: no look for ${m.getName()}`);
  }
  const count = () => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).reduce((n, p) => n + p.getIndices()!.getCount() / 3, 0), before = count(), tris = (all as Look).tris;
  await doc.transform(dedup(), prune(), weld());
  if (tris && tris < before) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: tris / before, error: 0.05 }));
  if ((all as Look).hard) await doc.transform(unweld(), normals({ overwrite: true }), weld());
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
  await io.write(`${DIR}/${id}.glb`, doc);
  console.log(`${id}: ${before} -> ${count()} triangles, ${(statSync(`${DIR}/${id}.glb`).size / 1024).toFixed(0)} kB`);
}
