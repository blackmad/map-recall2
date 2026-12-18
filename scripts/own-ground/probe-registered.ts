// Probe one registered record's drawing (lane viaduct-draw-20261217): the carried verdict of every road way near its
// rings, and the registered deck profiles placed in its cells (their run, deck span and top along the way).
//   node --import tsx scripts/own-ground/probe-registered.ts <record id> [--drafts=data/crossings/viaducts-auto.json]
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { CROSSINGS, insideRing, runtimeOf, type CrossingFile, type CrossingRuntime } from '../../src/canalRecall/ownGround/crossings.ts';
import { carriedStretches, registeredRoadDecks } from '../../src/canalRecall/ownGround/registeredDecks.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';
import { buildCell, type BuiltCell, type GroundLayer } from '../../src/canalRecall/ownGround/groundCell.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';

/** Every triangle of the drawn layers under (x, y). */
function hitsIn(cells: readonly BuiltCell[], x: number, y: number): { layer: GroundLayer; z: number }[] {
  const out: { layer: GroundLayer; z: number }[] = [];
  for (const cell of cells) for (const [layer, m] of Object.entries(cell.layers) as [GroundLayer, { positions: Float32Array; indices: Uint32Array }][]) {
    if (!m || layer === 'deckBody' || layer === 'paint') continue;
    const pos = m.positions, idx = m.indices;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      if (x < Math.min(pos[a], pos[b], pos[c]) || x > Math.max(pos[a], pos[b], pos[c]) || y < Math.min(pos[a + 1], pos[b + 1], pos[c + 1]) || y > Math.max(pos[a + 1], pos[b + 1], pos[c + 1])) continue;
      const det = (pos[b + 1] - pos[c + 1]) * (pos[a] - pos[c]) + (pos[c] - pos[b]) * (pos[a + 1] - pos[c + 1]); if (Math.abs(det) < 1e-12) continue;
      const u = ((pos[b + 1] - pos[c + 1]) * (x - pos[c]) + (pos[c] - pos[b]) * (y - pos[c + 1])) / det, v = ((pos[c + 1] - pos[a + 1]) * (x - pos[c]) + (pos[a] - pos[c]) * (y - pos[c + 1])) / det;
      if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      out.push({ layer, z: u * pos[a + 2] + v * pos[b + 2] + (1 - u - v) * pos[c + 2] });
    }
  }
  return out;
}

const ROOT = 'public/data/extracts/amsterdam';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const id = process.argv[2];
const drafts = arg('drafts');
if (drafts) {
  const f = JSON.parse(readFileSync(drafts, 'utf8')) as CrossingFile, have = new Set(CROSSINGS.map(r => r.id));
  (CROSSINGS as CrossingRuntime[]).push(...runtimeOf(f.records.filter(r => (process.argv.includes("--all") ? !r.reviewed && !r.review : r.id === id) && !have.has(r.id)).map(r => ({ ...r, review: { by: 'auto' as const, checks: ['draft'], at: 'draft' } }))).records);
}
const r = CROSSINGS.find(q => q.id === id);
if (!r) throw new Error(`${id}: not in the register`);
const store = new GroundStore(read, { parks: true, roads: true, rails: true, dryWayDecks: 'registered' });
await store.init();
const S = store.surface, datum = store.relief.sceneDatumNAP;
const rings = r.plan.decks.map(d => d.ring.map(p => toLocal(p[0], p[1])) as Vec2[]);
const keys = [...new Set(rings.flat().map(p => store.cellAt(p[0], p[1])))].filter(k => store.covers(k));
const built: BuiltCell[] = [];
for (const k of keys) built.push(buildCell(await store.cellInput(k, 0)));
const idx = new RoadIndex([null, ...await Promise.all(keys.flatMap(k => GroundStore.neighbours(k)).filter(k => store.covers(k)).map(k => store.roadCell(k)))]);
const regDecks = registeredRoadDecks(CROSSINGS, p => toLocal(p[0], p[1]), datum);
const f = (v: number) => v.toFixed(2);
console.log(`${id}: street ${r.heights.streetUnder} deckTop ${r.heights.deckTop} grades ${JSON.stringify(r.heights.gradeSides?.map(g => g.z))} datum ${datum}`);
const inR = (x: number, y: number) => rings.some(q => insideRing(q, x, y));
const around = [...new Set(keys.flatMap(k => GroundStore.neighbours(k)))].filter(k => store.covers(k));
const seen = new Set<number>();
for (const k of around) for (const w of (await store.osmCell(k))?.ways ?? []) {
  if (!w.tags.highway || seen.has(w.id)) continue;
  seen.add(w.id);
  const p = w.g.map(g => toLocal(g[0], g[1])) as Vec2[];
  const bridge = !!w.tags.bridge && w.tags.bridge !== 'no', tunnel = !!w.tags.tunnel && w.tags.tunnel !== 'no', layer = Number.parseFloat(w.tags.layer ?? '0');
  const vs = carriedStretches({ id: w.id, points: p, bridge, tunnel, layer: Number.isFinite(layer) ? layer : 0 }, regDecks, S.relief).filter(v => v.record === id);
  if (!vs.length) continue;
  console.log(`  way ${w.id} ${w.tags.highway}${w.tags.name ? ` "${w.tags.name}"` : ''}${bridge ? ' bridge' : ''}${w.tags.layer ? ` layer=${w.tags.layer}` : ''}: ${vs.map(v => `${v.carried ? 'CARRIED' : 'not'} ${v.why} run ${v.run?.map(f).join('-')}${v.approachZ !== undefined ? ` approach ${f(v.approachZ)}` : ''}`).join(' | ')}`);
}
{
  // What claims the ring's points (measured decks, flat footprints): registeredDeckProfile drops a way with a claimed station.
  const claimed = (store as unknown as { claimedBy(k: string[], soft?: boolean): (x: number, y: number) => boolean }).claimedBy(around);
  let n = 0, c = 0;
  for (const q of rings) { const xs = q.map(p => p[0]), ys = q.map(p => p[1]); for (let x = Math.min(...xs); x <= Math.max(...xs); x += 1) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 1) if (insideRing(q, x, y)) { n++; if (claimed(x, y)) c++; } }
  console.log(`  claimed: ${c} of ${n} ring samples`);
  for (const d of S.decks) { const b = d.profile.bbox; if (rings.some(q => q.some(p => p[0] >= b[0] - 30 && p[0] <= b[2] + 30 && p[1] >= b[1] - 30 && p[1] <= b[3] + 30))) console.log(`  near: deck ${d.profile.id} ${d.profile.family} registered=${d.profile.registered ?? '-'} water=${JSON.stringify(d.profile.water)}`); }
}
for (const d of S.decks) {
  const pr = d.profile;
  const touches = pr.x.some((x, i) => inR(x, pr.y[i]));
  if (!touches) continue;
  const n = pr.x.length, z = (i: number) => S.height(pr.x[i], pr.y[i]);
  const rows: string[] = [];
  for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 24))) rows.push(`${f(pr.s[i])}:${inR(pr.x[i], pr.y[i]) ? '*' : ''}${f(z(i))}/${f(S.streetHeight(pr.x[i], pr.y[i]))}/${f(S.relief(pr.x[i], pr.y[i]))}`);
  if (process.argv.includes('--hits')) for (let i = 0; i < n; i += Math.max(1, Math.round(2 / ((pr.s[n - 1] / n) || 1)))) {
    const hs = hitsIn(built, pr.x[i], pr.y[i]);
    console.log(`     s ${f(pr.s[i])}${inR(pr.x[i], pr.y[i]) ? ' in' : '   '} h ${f(S.height(pr.x[i], pr.y[i]))} survey ${idx.onDeck(pr.x[i], pr.y[i]) ? 'deck' : ''}${idx.onGround(pr.x[i], pr.y[i]) ? '+ground' : ''}: ${hs.map(q => `${q.layer} ${f(q.z)}`).join(', ')}`);
  }
  console.log(`  deck ${pr.id} ${pr.family ?? ''} registered=${pr.registered ?? '-'} deck ${pr.deck.map(f).join('-')} wayEnds ${JSON.stringify(pr.wayEnds?.map(q => q.map(f)))} under ${JSON.stringify(pr.under?.map(q => q.map(f)))} carry ${pr.underCarry ? 'yes' : 'no'} len ${f(pr.s[n - 1])}\n     s:height/street/relief ${rows.join(' ')}`);
}
