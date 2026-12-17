// Hash built ground cells (the worker's path: GroundStore.cellInput + buildCell, production defaults) so a change that
// must be byte-identical by default can prove it (lane viaduct-decks-20261217: `?dryWayDecks=registered` off by default).
// Each cell's layers are hashed (positions, normals, uvs, colours, indices) and the cell's whole content too (the
// groundDeterminism.test.ts walk, stats left out).
//
//   npx tsx scripts/own-ground/hash-cells.ts --out before.json                 # the cells under every crossing record + the block
//   npx tsx scripts/own-ground/hash-cells.ts --cells=-1_1,0_0 --out a.json
//   npx tsx scripts/own-ground/hash-cells.ts --opts '{"dryWayDecks":"registered"}' --out reg.json
//   npx tsx scripts/own-ground/hash-cells.ts --compare before.json after.json  # cells and layers that differ
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell, type BuiltCell, type PackedMesh } from '../../src/canalRecall/ownGround/groundCell.ts';
import { CROSSINGS } from '../../src/canalRecall/ownGround/crossings.ts';

const ROOT = 'public/data/extracts/amsterdam';
const args = process.argv.slice(2);
const flag = (k: string) => { const a = args.find(x => x.startsWith(`--${k}=`)); if (a) return a.slice(k.length + 3); const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const read = async (p: string) => { const b = readFileSync(join(ROOT, p)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

type Sigs = Record<string, Record<string, string>>;

function meshHash(m: PackedMesh): string {
  const h = createHash('sha256');
  for (const a of [m.positions, m.normals, m.uvs, m.colors, m.indices]) if (a) { h.update(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); h.update('|'); }
  return h.digest('hex').slice(0, 16);
}
function wholeHash(c: BuiltCell): string {
  const h = createHash('sha256');
  const walk = (v: unknown): void => {
    if (v == null) return;
    if (ArrayBuffer.isView(v)) { h.update(new Uint8Array(v.buffer, v.byteOffset, v.byteLength)); return; }
    if (Array.isArray(v)) { v.forEach(walk); return; }
    if (typeof v === 'object') { for (const k of Object.keys(v).sort()) { if (k === 'stats') continue; h.update(k); walk((v as Record<string, unknown>)[k]); } return; }
    h.update(String(v));
  };
  walk(c);
  return h.digest('hex').slice(0, 16);
}

async function main(): Promise<void> {
  if (args[0] === '--compare') {
    const a = JSON.parse(readFileSync(args[1], 'utf8')) as Sigs, b = JSON.parse(readFileSync(args[2], 'utf8')) as Sigs;
    let same = 0;
    const diff: string[] = [];
    for (const k of Object.keys(a)) {
      if (!b[k]) { diff.push(`${k}: missing in ${args[2]}`); continue; }
      const layers = [...new Set([...Object.keys(a[k]), ...Object.keys(b[k])])].filter(l => a[k][l] !== b[k][l]);
      if (layers.length) diff.push(`${k}: ${layers.join(', ')}`); else same++;
    }
    console.log(JSON.stringify({ cells: Object.keys(a).length, identical: same, differ: diff }, null, 2));
    process.exit(diff.length ? 1 : 0);
  }
  const opts = flag('opts') ? JSON.parse(flag('opts')!) as Record<string, unknown> : {};
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, ...opts });
  await store.init();
  const keys = flag('cells')?.split(',') ?? [...new Set(['-1_1', '0_0', ...CROSSINGS.map(r => store.cellAt(...toLocal(r.at[0], r.at[1])))])].sort();
  const out: Sigs = {};
  for (const key of keys) {
    if (!store.covers(key)) continue;
    const t0 = performance.now();
    const cell = buildCell(await store.cellInput(key, 0));
    const sig: Record<string, string> = { '(cell)': wholeHash(cell) };
    for (const l of Object.keys(cell.layers).sort()) { const m = cell.layers[l as keyof typeof cell.layers]; if (m) sig[l] = meshHash(m); }
    out[key] = sig;
    console.log(`${key}: ${sig['(cell)']} (${Math.round(performance.now() - t0)} ms)`);
  }
  writeFileSync(flag('out') ?? 'artifacts/ground-audit/cell-hashes.json', JSON.stringify(out, null, 1) + '\n');
}

main().catch(e => { console.error(e); process.exit(1); });
