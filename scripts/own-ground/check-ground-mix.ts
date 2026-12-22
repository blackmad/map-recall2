// One ground (lane banks-one-ground-20261222): David, 2026-12-22 "the continuity of road colorings, grass, light grey etc is still
// weird at embankments". Two measures a ride sees, on cells built as the worker builds them:
//   poke   m2 where a lower surface comes up through the one that lies over it (ground-mix.ts): the pale and dark shards in the grass
//   pale   m2 of pale pavement on a bank the survey marks as a slope and the air photo shows as green or weathered stone
// Default: the places people rode past or reported, within 60 m, each at most its recorded value, and the pin live without the fix.
//   npm run check:ground-mix                          # the places (about 7 minutes)
//   npm run check:ground-mix -- --city [--shard=0/8]  # every cell against ground-mix-known.json; may only fall (half an hour in 8 shards)
//   … --write                                         # record lower values (never higher ones; --raise=<id> for one, with the reason in HISTORY.md)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { FACED_LAYERS, facingAt } from '../../src/canalRecall/ownGround/levels/slopePaving.ts';
import type { BankFacing } from '../../src/canalRecall/ownGround/bankFacings.ts';
import { empty, measure } from './ground-mix.ts';

const ROOT = 'public/data/extracts/amsterdam', KNOWN = 'scripts/own-ground/ground-mix-known.json', REACH_M = 60;
/** Room over a recorded value: the raster's own noise. */
const SLACK_M2 = 5;
const OFF = { groundSettle: false, bankFacing: false };
/** `[id, lng, lat]`: the A10 at the Sneevlietweg (David's aerial), the places from the December rides, and the blind review's draws that had a fault. */
const PLACES: readonly [string, number, number][] = [
  ['a10-sneevlietweg', 4.841, 52.3458], ['a10-jachthavenweg', 4.8408, 52.34695], ['spoorpad', 5.02859, 52.32013], ['uitdammerdijk', 5.01833, 52.38554],
  ['oostzanerdijk', 4.87382, 52.4253], ['willinklaan', 4.80246, 52.37123], ['vechtstroomlaan', 5.05425, 52.3208], ['kanaalpad', 5.01844, 52.32545],
  ['provincialeweg', 5.01964, 52.30274], ['spyridon-louisweg', 4.9185, 52.40208], ['westerhoofd', 4.86203, 52.41102], ['westhavenweg', 4.82292, 52.41557],
  ['ijdoornlaan', 4.933162, 52.402565], ['santoriniweg', 4.793749, 52.418164], ['meibergdreef', 4.955582, 52.296607], ['akersluis', 4.793733, 52.34375],
  ['hornweg', 4.800544, 52.414654], ['ookmeerweg', 4.783396, 52.361704],
  // David's older notes on shards and paving over a bank: 1bf42726, 66ca4509, 01e0bffd, c972cefb.
  ['barentszstraat', 4.88115, 52.38683], ['warmoesstraat', 4.8965, 52.37421], ['prinsengracht', 4.888, 52.36272], ['park-entrance', 4.85227, 52.37365],
];
interface Value { poke: number; pale: number }
interface Known { places: Record<string, Value>; cells: Record<string, Value> }
const args = process.argv.slice(2), flag = (k: string) => args.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const known: Known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as Known : { places: {}, cells: {} };
const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

/** Pale paving's m2 on banks shown otherwise, by the faces' middles inside `within`. */
function paleOnBanks(cell: BuiltCell, banks: readonly BankFacing[], within: (x: number, y: number) => boolean): number {
  let m2 = 0;
  if (banks.length) for (const layer of FACED_LAYERS) {
    const m = (cell.layers as Record<string, { positions: ArrayLike<number>; indices: ArrayLike<number> } | undefined>)[layer]; if (!m) continue;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], x = (p[a] + p[b] + p[c]) / 3, y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3;
      if (!within(x, y)) continue;
      const f = facingAt(banks, x, y);
      if (f && (f.tone ?? 'stone') !== 'pale') m2 += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2;
    }
  }
  return m2;
}
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
async function value(key: string, at: readonly number[] | null, off = false): Promise<Value> {
  const input = await store.cellInput(key, 0), cell = buildCell(off ? { ...input, trials: OFF } : input), row = empty();
  const within = (x: number, y: number) => !at || Math.hypot(x - at[0], y - at[1]) <= REACH_M;
  measure(cell, (x, y) => (within(x, y) ? [row] : []));
  return { poke: Math.round(row.poke), pale: Math.round(paleOnBanks(cell, input.bankFacings ?? [], within)) };
}
let failed = 0, fixed = 0;
const check = (ok: boolean, text: string) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`); };
/** `raise`: a value with no record yet, or one named with --raise, is recorded as it is. */
const judge = (table: Record<string, Value>, id: string, v: Value) => {
  const was = table[id];
  if (args.includes('--write') && (!was || flag('raise') === id)) { table[id] = v; return; }
  check(!!was && v.poke <= was.poke + SLACK_M2 && v.pale <= was.pale + SLACK_M2, `${id}: ${v.poke} m2 comes through its cover (<= ${was?.poke ?? 'not recorded'}), ${v.pale} m2 pale on a green or stone bank (<= ${was?.pale ?? 'not recorded'})`);
  if (was && (v.poke < was.poke - SLACK_M2 || v.pale < was.pale - SLACK_M2)) { fixed++; if (args.includes('--write')) table[id] = { poke: Math.min(v.poke, was.poke), pale: Math.min(v.pale, was.pale) }; }
};
if (args.includes('--city')) {
  const [i, n] = (flag('shard') ?? '0/1').split('/').map(Number);
  const cells = (JSON.parse(readFileSync(`${ROOT}/own-ground-osm-v1/cells.json`, 'utf8')) as { cells: string[] }).cells.filter((_, k) => k % n === i);
  for (const key of cells) judge(known.cells, key, await value(key, null));
} else {
  const only = flag('only');
  let before = 0, after = 0;
  for (const [id, lng, lat] of PLACES) {
    if (only && only !== id) continue;
    const at = toLocal(lng, lat), key = store.cellAt(at[0], at[1]), v = await value(key, at), off = await value(key, at, true);
    judge(known.places, id, v);
    before += off.poke + off.pale; after += v.poke + v.pale;
    console.log(`     ${id}: without the fix ${off.poke} and ${off.pale} m2`);
  }
  if (!only) check(before >= 4 * after && before > 500, `all places: ${after} m2, without groundSettle and bankFacing ${before} m2 (>= 4 times as much, the pin is live)`);
}
if (args.includes('--write')) writeFileSync(KNOWN, `{\n${(['places', 'cells'] as const).map(t => ` "${t}": {\n${Object.entries(known[t]).map(([k, v]) => `  "${k}": {"poke": ${v.poke}, "pale": ${v.pale}}`).join(',\n')}\n }`).join(',\n')}\n}\n`);
if (fixed) console.log(`${fixed} lower than recorded${args.includes('--write') ? ', recorded' : ': run with --write'}`);
if (failed) { console.log(`${failed} failed`); process.exitCode = 1; }
