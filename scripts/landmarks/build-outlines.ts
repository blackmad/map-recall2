/**
 * Write the outlines of the hand-made buildings per map square: public/canal-drive/landmark-outlines/14-x-y.json,
 * one building a line. The ride's building list goes without them (scripts/lib/lean-catalogue.mjs); outlines.ts reads them.
 *
 *   npm run build:canal-landmark-outlines
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { outlineSquare, OUTLINES_DIR, type Outline } from '../../src/canalRecall/landmarks/outlines';
import { ordinarySpecFor, type Entry } from '../../src/canalRecall/landmarks/ordinaryModels';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
/** To 1e-7 degree, a centimetre. */
const rounded = (v: unknown): unknown => Array.isArray(v) ? v.map(rounded) : Math.round(+(v as number) * 1e7) / 1e7;

export function outlineFiles(): Map<string, string> {
  type Spec = Parameters<typeof outlineSquare>[0];
  const specs: Spec[] = [...read('src/canalRecall/landmarks/manualCatalogue.json') as Spec[],
    ...(read('public/canal-drive/ordinary-buildings-data/catalogue.json').models as Entry[]).map(m => ordinarySpecFor(m) as Spec)];
  const squares = new Map<string, Map<string, Outline>>();
  for (const spec of specs) {
    const o = spec.buildingFootprint, square = outlineSquare(spec);
    if (!o?.type) continue; // twelve entries hold a bare ring in metres, which no pick can use
    if (!square) throw new Error(`${spec.id} has an outline but no place`);
    if (!squares.has(square)) squares.set(square, new Map());
    squares.get(square)!.set(spec.id, { type: o.type, coordinates: rounded(o.coordinates) });
  }
  return new Map([...squares].map(([square, of]) => [`${square}.json`,
    `{\n${[...of].sort(([a], [b]) => a < b ? -1 : 1).map(([id, o]) => `${JSON.stringify(id)}:${JSON.stringify(o)}`).join(',\n')}\n}\n`]));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const dir = path.join(ROOT, 'public/canal-drive', OUTLINES_DIR), files = outlineFiles();
  fs.mkdirSync(dir, { recursive: true });
  for (const old of fs.readdirSync(dir)) if (!files.has(old)) fs.rmSync(path.join(dir, old));
  for (const [name, text] of files) {
    const to = path.join(dir, name);
    if (!fs.existsSync(to) || fs.readFileSync(to, 'utf8') !== text) fs.writeFileSync(to, text);
  }
  console.log(`${files.size} squares, ${([...files.values()].reduce((a, t) => a + t.length, 0) / 1e6).toFixed(2)} MB of outlines`);
}
