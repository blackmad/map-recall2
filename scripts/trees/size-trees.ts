#!/usr/bin/env tsx
/**
 * Gives every tree of the published inventory the height `h` and, where it was measured, the crown width `w` it is drawn at
 * (metres), from measure-crowns.ts's verdicts and the rules of src/canalRecall/trees/treeSize.ts. The city's own fields stay
 * as they came. Run it again after scripts/import-amsterdam-trees.mjs.
 *
 * The survey is leafless, so its widths are too small. A species' width in leaf over its height was measured in summer
 * panoramas (treeShapeMeasured.ts); that ratio over the survey's median ratio for the species is how much each tree widens.
 *
 *   npx tsx scripts/trees/size-trees.ts [--dry]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { normalizedTreeName, setTreeShaper, treeTypology } from '../../public/canal-drive/da-costa-block/tree-typology.js';
import { heightClassRange, measuredWidthRatio, treeShaper } from '../../src/canalRecall/trees/treeShape.ts';
import { treeSize, type SizedTree, type TreeSize } from '../../src/canalRecall/trees/treeSize.ts';

const ROOT = 'public/data/extracts/amsterdam/municipal-trees', CROWNS = '.cache/tree-crowns', YEAR = 2026;
type Tree = SizedTree & { id: string; species: string; h?: number; w?: number };
const crowns = new Map<string, [number, number | null] | null>();
for (const f of readdirSync(CROWNS)) for (const [id, c] of Object.entries(JSON.parse(readFileSync(`${CROWNS}/${f}`, 'utf8')) as Record<string, [number, number | null] | null>)) crowns.set(id, c);

const index = JSON.parse(readFileSync(`${ROOT}/index.json`, 'utf8')) as { tiles: { key: string; url: string; bytes: number }[]; drawnSize?: unknown };
const tiles = index.tiles.map(e => ({ e, data: JSON.parse(gunzipSync(readFileSync(`${ROOT}/${e.url}`)).toString()) as { trees: Tree[] } }));
const all = tiles.flatMap(t => t.data.trees), unmeasured = all.filter(t => !crowns.has(t.id)).length;
if (unmeasured > all.length * 0.002) throw new Error(`${unmeasured} trees not measured yet: finish measure-crowns.ts`);

const median = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1];
setTreeShaper(treeShaper);
const shapes = new Map<string, { s: string; a: string }>();
const shape = (t: Tree) => {
  const k = `${t.species}|${t.type}`, known = shapes.get(k); if (known) return known;
  const v = { s: normalizedTreeName(t.species), a: (treeTypology({ ...t, position: [0, 0] }) as { archetype: string } | null)?.archetype ?? 'rounded' }; shapes.set(k, v); return v;
};
const seen = new Map<string, number[]>(), push = (k: string, v: number) => { const l = seen.get(k); if (l) l.push(v); else seen.set(k, [v]); };
for (const t of all) {
  const c = crowns.get(t.id); if (!c || c[1] === null || treeSize(t, c, 1, YEAR).from !== 'measured') continue;
  const { s, a } = shape(t); push(s, c[1] / c[0]); push(`/${a}`, c[1] / c[0]); push('*', c[1] / c[0]);
}
/** At least 40 trees make a species' own median. */
const inLeaf = (t: Tree): number => {
  const { s, a } = shape(t), want = measuredWidthRatio(s, a) ?? 0.55, own = seen.get(s), kin = seen.get(`/${a}`);
  return Math.min(2.2, Math.max(1, want / medianOf(own && own.length >= 40 ? s : kin && kin.length >= 40 ? `/${a}` : '*')));
};
const medians = new Map<string, number>(), medianOf = (k: string): number => { let m = medians.get(k); if (m === undefined) medians.set(k, m = median(seen.get(k)!)); return m; };

/** The middle of the heights the city's classes give a species, from 40 trees up. */
const heights = new Map<string, number[]>();
for (const t of all) if (heightClassRange(t.heightClass) && t.height) { const { s } = shape(t), l = heights.get(s); if (l) l.push(t.height); else heights.set(s, [t.height]); }
const usualHeights = new Map([...heights].filter(([, l]) => l.length >= 40).map(([s, l]) => [s, median(l)]));

const from: Record<TreeSize['from'], number> = { measured: 0, class: 0, age: 0, recorded: 0, unseen: 0 }, change: number[] = [];
for (const t of all) {
  const size = treeSize(t, crowns.get(t.id), inLeaf(t), YEAR, usualHeights.get(shape(t).s)); from[size.from]++;
  change.push(Math.abs(size.h - (t.height ?? 9)));
  t.h = size.h; if (size.w === undefined) delete t.w; else t.w = size.w;
}
console.log(all.length, 'trees', from, 'widths', all.filter(t => t.w).length, 'height moved by more than 3 m:', change.filter(d => d > 3).length, 'in leaf x', [...medians.keys()].length, medianOf('*').toFixed(2));
if (!process.argv.includes('--dry')) {
  for (const { e, data } of tiles) { const z = gzipSync(JSON.stringify(data), { level: 9 }); writeFileSync(`${ROOT}/${e.url}`, z); e.bytes = z.length; }
  index.drawnSize = { h: 'Height drawn, metres', w: 'Crown width in leaf, metres, where measured', source: 'AHN 0.5 m DSM and DTM (CC0) through the PDOK WCS; rules in src/canalRecall/trees/treeSize.ts', trees: from };
  writeFileSync(`${ROOT}/index.json`, JSON.stringify(index, null, 2) + '\n');
}
