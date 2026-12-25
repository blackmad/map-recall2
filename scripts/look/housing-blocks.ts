/**
 * The housing complexes of 1945-2004 and the windows read off their photos, to src/canalRecall/look/housing-blocks.json.
 *
 *   node --import tsx scripts/look/housing-blocks.ts --readings=r.txt --sheets=artifacts/industrial-fronts/late-
 *   node --import tsx scripts/look/housing-blocks.ts --publish
 *
 * List the complexes to photograph with scripts/look/postwar-walls.ts --list=720 --from=1985 --to=2004, photograph them
 * with scripts/industrial/front-photos.ts. Readings: per line `<shard>/<sheet>` and per cell a wall code and a window code
 * (look/housingBlocks.ts), `-` where it does not show. Only the window is kept here, per photographed building, in
 * scripts/look/late-window-readings.json; the wall colours come from postwar-walls.ts.
 */
import fs from 'node:fs';
import { packIds } from '../../src/canalRecall/look/packedIds.ts';
import { isLateWindow, squareOf } from '../../src/canalRecall/look/housingBlocks.ts';
import { complexes, homes, readByRow } from './complexes.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const READINGS = 'scripts/look/late-window-readings.json', OUT = 'src/canalRecall/look/housing-blocks.json';
/** As in postwar-walls.ts. */
const SAME = { m: 45, heightM: 2.5 };

const readings: Record<string, string> = fs.existsSync(READINGS) ? JSON.parse(fs.readFileSync(READINGS, 'utf8')) : {};
if (arg('readings')) {
  for (const line of fs.readFileSync(arg('readings')!, 'utf8').split('\n').filter(l => l.trim())) {
    const [sheet, ...cells] = line.trim().split(/\s+/), [shard, n] = sheet.split('/');
    const pands = fs.readFileSync(`${arg('sheets')}${shard}/sheets/${n}.txt`, 'utf8').trim().split('\n');
    if (cells.length !== pands.length) throw new Error(`${sheet}: ${cells.length} cells for ${pands.length} buildings`);
    cells.forEach((cell, i) => {
      if (cell[1] === '-') return;
      if (!isLateWindow(cell[1])) throw new Error(`${sheet} cell ${i + 1}: ${cell[1]} is not a window`);
      readings[pands[i]] = cell[1];
    });
  }
  fs.writeFileSync(READINGS, `${JSON.stringify(Object.fromEntries(Object.entries(readings).sort(([a], [b]) => a.localeCompare(b))))}\n`);
  console.log(`${Object.keys(readings).length} complexes read`);
}
if (process.argv.includes('--publish')) {
  // A year of building is one complex, so the two periods never share one.
  const groups = complexes(homes(1945, 2004), SAME), windows = new Map<string, string[]>();
  for (const c of groups) for (const [id, code] of readByRow(c, id => readings[id])) { const list = windows.get(code); if (list) list.push(id); else windows.set(code, [id]); }
  // The squares each complex stands in, joined per year. A house counts for every square a corner of it stands in: the
  // game places it by its first corner, and a house cut by a passage by the corners of its pieces.
  const root = new Map<string, string>(), find = (k: string): string => { let r = k; while (root.get(r) !== r) r = root.get(r)!; root.set(k, r); return r; };
  for (const c of groups) {
    let first: string | null = null;
    for (const h of c) for (const [lng, lat] of h.ring) {
      const k = `${h.year}|${squareOf(lng, lat)}`;
      if (!root.has(k)) root.set(k, k);
      if (first === null) first = find(k);
      else { const a = find(first), b = find(k); if (a !== b) { const n = (s: string) => Number(s.split('|')[1]), [low, high] = n(a) < n(b) ? [a, b] : [b, a]; root.set(high, low); first = low; } }
    }
  }
  const years = new Map<string, [number, number][]>();
  for (const k of root.keys()) { const [year, own] = k.split('|'), to = Number(find(k).split('|')[1]); if (to !== Number(own)) years.set(year, [...years.get(year) ?? [], [Number(own), to]]); }
  const squares = Object.fromEntries([...years].sort().map(([year, list]) => {
    let last = 0;
    return [year, list.sort((a, b) => a[0] - b[0]).map(([own, to]) => { const d = own - last; last = own; return `${d.toString(36)}>${(own - to).toString(36)}`; }).join(' ')];
  }));
  fs.writeFileSync(OUT, `${JSON.stringify({ squares, windows: Object.fromEntries([...windows].sort().map(([k, v]) => [k, packIds(v)])) })}\n`);
  console.log(`${[...years.values()].reduce((s, l) => s + l.length, 0)} joined squares; windows read: ${[...windows].map(([k, v]) => `${k} ${v.length}`).join(', ')}`);
}
