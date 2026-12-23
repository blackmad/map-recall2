// The bollards of read-posts.ts that post-model.py is sure of, as the game's extract street-posts-v1 (lane street-realism,
// 2026-12-23):
//
//   npx tsx scripts/street-life/build-street-posts.ts [--out dir]
//
// The game's kerb is some decimetres off the real one, so a post that would stand in the carriageway or on a cycle path
// steps back over the nearest edge; one further in than STEP_BACK_M (a post that closes a street) is left out: the bike would
// ride through it.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { encodePosts } from '../../src/canalRecall/streetPosts/extract.ts';
import { stepOut } from '../../src/canalRecall/streetPosts/stepOut.ts';

type P2 = readonly [number, number];
const o = process.argv.indexOf('--out'), OUT = o > 0 ? process.argv[o + 1] : 'artifacts/street-life/staging/street-posts-v1';
const READ = 'artifacts/street-life/posts', ROADS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL = 1000;
const SURE = 60, STEP_BACK_M = 0.7, CLEAR_M = 0.15, APART_M = 0.8;
const roads = new Map<string, { rings: P2[][]; box: number[] }[]>();
/** What is ridden on, with its box. */
function riddenIn(key: string): { rings: P2[][]; box: number[] }[] {
  let l = roads.get(key); if (l) return l;
  const f = `${ROADS}/${key}.json.gz`;
  l = (existsSync(f) ? decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString())).surfaces : []).filter(s => s?.rings[0]?.length && (s.c === 'carriage' || s.c === 'cycle')).map(s => { const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]); return { rings: s.rings as unknown as P2[][], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
  roads.set(key, l); return l;
}
const near = (x: number, y: number) => [...new Set([-2, 2].flatMap(u => [-2, 2].map(v => `${Math.floor((x + u) / CELL)}_${Math.floor((y + v) / CELL)}`)))].flatMap(riddenIn).filter(({ box: b }) => x > b[0] - 2 && x < b[2] + 2 && y > b[1] - 2 && y < b[3] + 2).map(r => r.rings);
const count = { finds: 0, sure: 0, stepped: 0, inTheWay: 0, twice: 0, kept: 0 }, kept: P2[] = [], bins = new Map<string, P2[]>();
for (const f of readdirSync(READ).filter(n => n.endsWith('.sure.json')).sort()) {
  const places = JSON.parse(readFileSync(`${READ}/${f.replace('.sure', '')}`, 'utf8')).places as number[][], sure = JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as number[];
  for (const i of sure.map((_, k) => k).sort((a, b) => sure[b] - sure[a])) {
    count.finds++; if (sure[i] < SURE) continue; count.sure++;
    const at: P2 = [places[i][0], places[i][1]], to = stepOut(at, near(at[0], at[1]), STEP_BACK_M, CLEAR_M);
    if (!to) { count.inTheWay++; continue; }
    if (to !== at) count.stepped++;
    const u = Math.floor(to[0] / 2), v = Math.floor(to[1] / 2); let free = true;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (bins.get(`${u + a},${v + b}`)?.some(q => Math.hypot(q[0] - to[0], q[1] - to[1]) < APART_M)) free = false;
    if (!free) { count.twice++; continue; }
    bins.set(`${u},${v}`, [...bins.get(`${u},${v}`) ?? [], to]); kept.push(to); count.kept++;
  }
}
if (existsSync(OUT)) rmSync(OUT, { recursive: true });
mkdirSync(OUT, { recursive: true });
const tiles = encodePosts(kept); let bytes = 0;
for (const [k, t] of tiles) { const s = JSON.stringify(t); bytes += s.length; writeFileSync(`${OUT}/${k}.json`, s); }
writeFileSync(`${OUT}/index.json`, `${JSON.stringify({ version: 1, tiles: [...tiles.keys()].sort(), attribution: 'Read from panorama images © Gemeente Amsterdam' })}\n`);
console.log(count, { tiles: tiles.size, KB: Math.round(bytes / 1024) });
