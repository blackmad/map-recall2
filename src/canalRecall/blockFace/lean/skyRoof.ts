/**
 * Lean faces, the roof a cornice front shows (David 2026-12-01 on koninginneweg-5-13: "a tall slate roof" over plots 4-5,
 * whose photo shows sky straight over the cornice). The kit draws a cornice front's roof as the 3DBAG-bounded attic
 * (reconcile.ts: "a cornice front keeps the attic the kit gives it"); 3DBAG's max there is the rear roof 2-2.5 m over the
 * eaves, set back out of sight. The photo decides the roof mass ("roofs from the front, not 3DBAG"): over each plot, the
 * strip band from `fromM` to `toM` over the eaves is read as sky (blue or white), foliage (leaves, bare twigs over sky
 * read as sky or leaf) or roof (dark, unsaturated: slate, tile in shade, zinc); a design whose every crown is a plain
 * cornice or parapet (no gable rise, dormers, mansard or stated roof form) and whose every read plot shows a roof share
 * under `maxRoof` takes `roof.form: flat`, with a receipt, when the front read's note on one of its plots names a flat roof
 * (`FLAT_NOTE`), or on the sky band alone when the caller passes 'sky' (a face where a reviewer named the roof). The sky band alone is not enough: a street-level strip cannot see a pitched roof set back behind a deep
 * cornice (most cornice plots of the 8 first-batch faces read under maxRoof there; the authors drew their attics). Pure.
 */
import type {FaceDesigns} from './designs.ts';

export const SKY_ROOF = {
  /** The band over the eaves (m): over the cornice's own depth, up to where a set-back attic would show. */
  fromM: 0.6, toM: 2.2,
  /** A plot shows no roof when the roof share of its read band is under this, with at least `minRead` of it read. */
  maxRoof: 0.12, minRead: 0.5,
  /** Roof pixels: luma under this and chroma (max - min channel) under `roofChroma`. */
  roofLuma: 110, roofChroma: 28,
} as const;

/** A front-read note that names a flat roof (koninginneweg-5-13 plot 4: "Flat roof with a stucco cornice"). */
export const FLAT_NOTE = /\bflat roof\b|\bplat dak\b/i;

export interface SkyBand { pandId: string; sky: number; leaf: number; roof: number; read: number }

/** Shares of sky, foliage and roof in [eaves + fromM, eaves + toM] over a strip span (row 0 at `topM`). */
export function skyBand(img: {rgb: ArrayLike<number>; width: number; height: number; ppm: number; topM: number}, x0: number, x1: number, eavesM: number, isLeaf: (r: number, g: number, b: number) => boolean, r = SKY_ROOF): Omit<SkyBand, 'pandId'> {
  const y0 = Math.max(0, Math.round((img.topM - eavesM - r.toM) * img.ppm)), y1 = Math.min(img.height, Math.round((img.topM - eavesM - r.fromM) * img.ppm));
  let n = 0, sky = 0, leaf = 0, roof = 0, all = 0;
  for (let y = y0; y < y1; y++) for (let x = Math.max(0, x0); x < Math.min(img.width, x1); x++) {
    all++;
    const i = (y * img.width + x) * 3, R = img.rgb[i], G = img.rgb[i + 1], B = img.rgb[i + 2];
    if (Math.abs(R - 128) <= 2 && Math.abs(G - 128) <= 2 && Math.abs(B - 128) <= 2) continue; // the strip's void grey
    n++;
    const l = 0.2126 * R + 0.7152 * G + 0.0722 * B, c = Math.max(R, G, B) - Math.min(R, G, B);
    if ((B > R + 12 && l > 110) || l > 235) sky++;
    else if (isLeaf(R, G, B) || (R > B + 25 && l > 60)) leaf++; // green, and autumn/bare twigs (warm over blue)
    else if (l < r.roofLuma && c < r.roofChroma) roof++;
  }
  return n ? {sky: +(sky / n).toFixed(2), leaf: +(leaf / n).toFixed(2), roof: +(roof / n).toFixed(2), read: +(n / Math.max(1, all)).toFixed(2)} : {sky: 0, leaf: 0, roof: 0, read: 0};
}

/** 1-based plots whose read band over the cornice shows sky, not roof (no roof share over `maxRoof`, enough read). */
export function skyOverCornice(bands: readonly Omit<SkyBand, 'pandId'>[], r = SKY_ROOF): number[] {
  return bands.map((b, i) => b.read >= r.minRead && b.roof < r.maxRoof && b.sky > b.roof ? i + 1 : 0).filter(n => n > 0);
}

type Obj = Record<string, unknown>;
const GABLED = new Set(['step', 'neck', 'bell', 'point', 'spout', 'shouldered', 'pediment', 'gable', 'dutch', 'clock']);

/** Designs whose crowns are plain cornices or parapets and whose plots show sky over the eaves take a flat roof. Mutates `fd`. */
export function flatRoofFromSky(fd: FaceDesigns, bands: SkyBand[], readNotes: ReadonlyMap<string, string> | 'sky', r = SKY_ROOF): {design: string; receipt: string}[] {
  const out: {design: string; receipt: string}[] = [];
  for (const d of fd.designs) {
    const roof = (d.design ? d.design.roof : d.type?.roof) as Obj | undefined;
    if (!roof || roof.form !== undefined || roof.hip || roof.rise !== undefined || roof.dormerFloor) continue;
    const front = (d.design ? d.design.fronts[0] : d.type?.body) as unknown as Obj;
    const crowns: Obj[] = d.design ? d.design.fronts.map(f => f as unknown as Obj) : Object.values(d.type?.crowns ?? {}).map(c => ({...front, ...(c as Obj)}));
    if (!crowns.every(c => (c.gable === 'cornice' || c.gable === 'flat') && !(Number(c.dormers ?? 0) > 0) && c.roofFront !== 'mansard' && !c.tower && !c.crownAt && !GABLED.has(String(c.gable)))) continue;
    const mine = bands.filter(b => fd.plots.some(p => p.pandId === b.pandId && p.design === d.id)), read = mine.filter(b => b.read >= r.minRead);
    if (!read.length || read.length < mine.length || read.some(b => b.roof >= r.maxRoof)) continue;
    const said = readNotes === 'sky' ? [] : mine.filter(b => FLAT_NOTE.test(readNotes.get(b.pandId) ?? ''));
    if (readNotes !== 'sky' && !said.length) continue;
    roof.form = 'flat';
    if (roof.source === undefined) roof.source = 'front';
    const receipt = `lean sky roof (skyRoof.ts): the strip ${r.fromM}-${r.toM} m over the eaves shows no roof on every plot (${read.map(b => `${b.pandId.slice(-6)} sky ${b.sky} leaf ${b.leaf} roof ${b.roof}`).join('; ')}); ${readNotes === 'sky' ? 'the sky band alone (asked for on this face)' : `front read note on ${said.map(b => b.pandId.slice(-6)).join(', ')}: "${readNotes.get(said[0].pandId)}"`}; roof.form flat on a plain cornice front`;
    const notes = (d.design ? d.design.notes : d.type?.notes) ?? [];
    const next = [...notes.filter(n => !n.startsWith('lean sky roof')), receipt];
    if (d.design) d.design.notes = next; else if (d.type) d.type.notes = next;
    out.push({design: d.id, receipt});
  }
  return out;
}
