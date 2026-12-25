/**
 * Chain logos as outlines, so a big store can carry its real sign as solid letters on the building (store-sign-kit.ts).
 *
 *   node --import tsx scripts/landmarks/chain-logo-outlines.ts        # writes scripts/landmarks/chain-logo-outlines.json
 *
 * Reads the flat logo drawings the shopfronts already use (data/retail-ground/chain-logos, sources in chain-logo-sources*.json),
 * walks the edge of the wanted ink and simplifies it. Shapes are in logo widths: x 0..1 to the right, y up from the baseline
 * of the ink's box. `rings[0]` of a shape is its outline, the rest are its holes.
 * `WORDS` are plain sans names on the building itself, drawn from an installed font (Inter unless named).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

type Pt = [number, number];
export type LogoShape = {rings: Pt[][]};
export type LogoOutline = {aspect: number; shapes: LogoShape[]};

const DIR = 'data/retail-ground/chain-logos', OUT = path.resolve(import.meta.dirname, 'chain-logo-outlines.json');
/** `ink`: which pixels belong to the sign. Decathlon's drawing carries coloured bars the shop signs do not have. */
const LOGOS: Record<string, {file: string; ink: (r: number, g: number, b: number, x: number, y: number) => boolean}> = {
  decathlon: {file: 'decathlon.png', ink: (r, g, b) => Math.max(r, g, b) < 90},
  mediamarkt: {file: 'mediamarkt.png', ink: () => true},
  'dirk-wordmark': {file: 'dirk-wordmark.png', ink: () => true},
  etos: {file: 'etos.png', ink: () => true},
  kfc: {file: 'kfc.png', ink: () => true},
  jumbo: {file: 'jumbo-wordmark.png', ink: (r, g, b) => Math.min(r, g, b) > 150},
  praxis: {file: 'praxis.png', ink: (r, g) => r > 200 && g > 120}, 'praxis-roof': {file: 'praxis.png', ink: (r, g) => r > 150 && g < 90},
  lidl: {file: 'lidl.png', ink: (r, g, b, x, y) => r < 60 && x > 0.1 && x < 0.9 && y > 0.4 && y < 0.6}, 'lidl-red': {file: 'lidl.png', ink: (r, g) => r > 180 && g < 90},
  hema: {file: 'hema.png', ink: (r, g, b) => Math.min(r, g, b) > 150},
  'albert-heijn': {file: 'ah-wordmark.png', ink: (r, g, b, x) => x > 0.205}, ah: {file: 'albert-heijn.png', ink: r => r > 128}, 'ah-tile': {file: 'albert-heijn.png', ink: () => true},
  cool: {file: 'coolblue.png', ink: (r, g, b, x, y) => b > 128 && y < 0.51}, blue: {file: 'coolblue.png', ink: (r, g, b, x, y) => b > 128 && y > 0.51},
  pearle: {file: 'pearle.png', ink: (r, g, b, x) => x < 0.6}, 'pearle-eye': {file: 'pearle.png', ink: (r, g, b, x) => x > 0.6},
  jysk: {file: 'jysk.png', ink: (r, g, b) => Math.min(r, g, b) > 150},
  kruidvat: {file: 'kruidvat.png', ink: (r, g, b) => Math.min(r, g, b) > 150},
  ekoplaza: {file: 'ekoplaza.png', ink: (r, g, b) => g < 80 && b > 90}, 'ekoplaza-leaf': {file: 'ekoplaza.png', ink: (r, g) => g > r},
};

/** Only for a name with no drawing of its own in `data/retail-ground/chain-logos`: look there first (Albert Heijn stood in plain Inter on eight
 * buildings while its lettering lay there). `stacked`: one letter under the other, for an upright sign. */
const WORDS: Record<string, string | {text: string; font?: string; stacked?: true; italic?: true; /** Lower case drawn as smaller capitals. */ smallCaps?: true; weight?: number}> = {'de-opgang': 'De Opgang', 'dirk-van-den-broek': {text: 'Dirk van den Broek'}, 'praxis-old': {text: 'praxis'}, sanidirect: {text: 'sanidirect'}, 'q-park': {text: 'Q-PARK'}, westergasfabriek: {text: 'WESTERGASFABRIEK'}, warmteservice: {text: 'WARMTESERVICE'}, 'the-nail-spot': {text: 'THE NAIL SPOT'}, 'depot-der': 'DEPOT DER', 'zuidhollandsche-bierbrouwerij': 'ZUIDHOLLANDSCHE BIERBROUWERIJ', 'den-haag': 'DEN HAAG.', coolblue: {text: 'COOLBLUE', weight: 800}, 'cane-and-grain': {text: 'Cane & Grain', font: 'Liberation Serif', smallCaps: true, weight: 400}, 'liquor-store': {text: 'LIQUOR STORE', weight: 500}, kaasland: {text: 'Kaasland', font: 'Liberation Serif'}, fromage: 'FROMAGE', cheese: 'CHEESE', 'belegde-broodjes': 'BELEGDE BROODJES', kase: 'KÄSE', 'lemon-scented-tea': 'Lemon Scented Tea', 'carl-denig': 'CARL DENIG', 'carl-denig-neon': {text: 'Carl Denig', smallCaps: true, weight: 400}, 'since-1912': 'SINCE 1912', 'centrale-vishandel': 'Centrale Vishandel', alexanderhoeve: {text: 'Alexanderhoeve', font: 'Liberation Serif', italic: true}, 'holland-barrett': {text: 'HOLLAND &amp; BARRETT', font: 'Liberation Serif'}, 'componisten-quartier': {text: 'COMPONISTEN QUARTIER', font: 'Liberation Serif'}, treffers: {text: 'Treffers', font: 'Liberation Serif', italic: true}, passage: 'Passage', wework: {text: 'wework', font: 'DejaVu Serif'}, 'snack-corner': 'Snack Corner', 'screaming-beans': 'SCREAMING BEANS', kringloop: 'KRINGLOOP West', 'koffie-bar-prut': 'KOFFIE BAR Prut', marktzicht: 'Café Marktzicht', 'amafitness-aa': 'AA', 'sports-world': 'SPORTS WORLD', 'hotel-abba': 'HOTEL ABBA', 'urban-e-bikes': 'Urban E-bikes', coffeeshop: 'COFFEESHOP', amafitness: 'AMAFITNESS', 'personal-training': 'Personal Training', hyrox: 'HYROX', 'hyrox-official': 'OFFICIAL', 'hyrox-gym': 'GYM', become: {text: 'BECOME', stacked: true}, yoga: {text: 'YOGA', stacked: true}};

const wordSvg = (word: string, font: string, weight: number, stacked: boolean, italic = false, smallCaps = false) => {
  const esc = (t: string) => t.replace(/&/g, '&amp;'), runs = (t: string) => smallCaps ? t.split(/([a-z]+)/).map(q => /^[a-z]/.test(q) ? `<tspan font-size="84">${q.toUpperCase()}</tspan>` : esc(q)).join('') : esc(t);
  const text = (x: number, y: number, t: string, anchor = 'start') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${font}" font-weight="${weight}"${italic ? ' font-style="italic"' : ''} font-size="110">${runs(t)}</text>`;
  return stacked
    ? `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="${word.length * 105 + 40}">${[...word].map((c, i) => text(90, 105 + i * 105, c, 'middle')).join('')}</svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" width="${word.length * 80 + 60}" height="180">${text(20, 125, word)}</svg>`;
};

const area = (r: Pt[]) => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export function inside(p: Pt, r: Pt[]): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}
/** Douglas-Peucker on an open run. */
function simplify(p: Pt[], tol: number): Pt[] {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  let k = 0, d = -1;
  for (let i = 1; i < p.length - 1; i++) {
    const e = l < 1e-9 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l;
    if (e > d) { d = e; k = i; }
  }
  return d <= tol ? [a, b] : [...simplify(p.slice(0, k + 1), tol).slice(0, -1), ...simplify(p.slice(k), tol)];
}
/** Boundary rings of a bitmap, along pixel edges, ink on the left of travel (outer rings and holes run opposite ways). */
export function traceRings(on: (x: number, y: number) => boolean, w: number, h: number): Pt[][] {
  const next = new Map<number, number[]>(), key = (x: number, y: number) => y * (w + 1) + x;
  const edge = (x0: number, y0: number, x1: number, y1: number) => { const k = key(x0, y0); (next.get(k) ?? next.set(k, []).get(k)!).push(key(x1, y1)); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!on(x, y)) continue;
    if (!on(x, y - 1)) edge(x + 1, y, x, y);
    if (!on(x - 1, y)) edge(x, y, x, y + 1);
    if (!on(x, y + 1)) edge(x, y + 1, x + 1, y + 1);
    if (!on(x + 1, y)) edge(x + 1, y + 1, x + 1, y);
  }
  const rings: Pt[][] = [];
  for (const [start, outs] of next) while (outs.length) {
    const ring: Pt[] = []; let k = start;
    do { ring.push([k % (w + 1), Math.floor(k / (w + 1))]); k = next.get(k)!.pop()!; } while (k !== start);
    rings.push(ring);
  }
  return rings;
}

async function outline(key: string): Promise<LogoOutline> {
  const entry = WORDS[key], word = typeof entry === 'string' ? entry : entry?.text, font = (typeof entry === 'object' && entry.font) || 'Inter', weight = typeof entry === 'object' ? entry.weight ?? 700 : 600, stacked = typeof entry === 'object' && entry.stacked, ink = word ? () => true : LOGOS[key].ink;
  const {data, info} = await sharp(word ? Buffer.from(wordSvg(word, font, weight, !!stacked, typeof entry === 'object' && !!entry.italic, typeof entry === 'object' && !!entry.smallCaps)) : path.join(DIR, LOGOS[key].file)).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  const {width: w, height: h} = info;
  const on = (x: number, y: number) => { if (x < 0 || y < 0 || x >= w || y >= h) return false; const i = (y * w + x) * 4; return data[i + 3] > 127 && ink(data[i], data[i + 1], data[i + 2], x / w, y / h); };
  const rings = traceRings(on, w, h).filter(r => Math.abs(area(r)) > 40).map(r => {
    // start at the point furthest from the first, so the simplification never flattens a corner at the seam
    let far = 0; r.forEach((p, i) => { if (Math.hypot(p[0] - r[0][0], p[1] - r[0][1]) > Math.hypot(r[far][0] - r[0][0], r[far][1] - r[0][1])) far = i; });
    return [...simplify(r.slice(0, far + 1), 1.3).slice(0, -1), ...simplify([...r.slice(far), r[0]], 1.3).slice(0, -1)];
  }).filter(r => r.length >= 3);
  const xs = rings.flat().map(p => p[0]), ys = rings.flat().map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = Math.max(...ys), W = x1 - x0;
  const norm = rings.map(r => r.map(p => [+((p[0] - x0) / W).toFixed(4), +((y1 - p[1]) / W).toFixed(4)] as Pt));
  // even nesting depth = ink, odd = hole of the smallest ring around it
  const depth = norm.map((r, i) => norm.filter((q, j) => j !== i && Math.abs(area(q)) > Math.abs(area(r)) && inside([(r[0][0] + r[1][0] + r[2][0]) / 3, (r[0][1] + r[1][1] + r[2][1]) / 3], q)).length);
  const shapes: LogoShape[] = [];
  norm.forEach((r, i) => { if (depth[i] % 2 === 0) shapes.push({rings: [r, ...norm.filter((q, j) => depth[j] === depth[i] + 1 && inside(q[0], r))]}); });
  return {aspect: +((y1 - Math.min(...ys)) / W).toFixed(4), shapes};
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out: Record<string, LogoOutline> = {};
  for (const k of [...Object.keys(LOGOS), ...Object.keys(WORDS)]) { out[k] = await outline(k); console.log(k, 'aspect', out[k].aspect, 'shapes', out[k].shapes.length, 'points', out[k].shapes.flatMap(s => s.rings).flat().length); }
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
}
