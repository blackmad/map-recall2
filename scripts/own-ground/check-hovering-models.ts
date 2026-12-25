// Hand-built models that stand over the ground (David, 2026-12-25, the National Monument on the Dam: "floating"). For every
// model this lays its foot on the game's own ground, as the game places it (modelBases.json, and the 0.6 m its walls run on
// into the ground, modelFoot.ts), and measures the daylight left under it. A monument that stands on the wrong height all
// round counts too, because its steps then start on a plinth that is not there.
//   npm run check:hovering-models                       every model against check-hovering-models.known.json
//   npm run check:hovering-models -- --only=id          one model, with its numbers
//   npm run check:hovering-models -- --update           lowers the known list to what is measured; it never grows
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { afterFoot, hoverOf, modelEdge, ownFoot, quantile, type EdgePlacement, type ModelEdge } from '../../src/canalRecall/landmarks/modelEdge.ts';
import { modelBaseOf, modelRise } from '../../src/canalRecall/ownGround/modelBases.ts';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { ratchet } from '../lib/ratchet.ts';
import { codeKey, Derived, fileKey } from '../gate/derived.ts';

type V = [number, number];
interface Spec { id: string; modelUrl: string; assetKind?: string; groundAltitudeMetres?: number; surveyed?: EdgePlacement & { anchor: V }; footprint: { centre: V } }
const KNOWN = 'scripts/own-ground/check-hovering-models.known.json', SLACK_M = 0.1;
/** They stand on their banks, on piles or on the water, not on the ground under them. */
const NOT_GROUNDED = new Set(['blauwbrug', 'magere-brug', 'dorus-theus-brug', 'bloemenmarkt-stalls']);
const args = process.argv.slice(2), only = args.find(a => a.startsWith('--only='))?.slice(7), update = args.includes('--update');
const specs = (JSON.parse(readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as Spec[]).filter(s => !NOT_GROUNDED.has(s.id) && (!only || s.id === only));
if (!specs.length) { console.error(`no model ${only}`); process.exit(1); }

const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const edges = new Derived<ModelEdge>('model-edge', codeKey({ files: ['src/canalRecall/landmarks/modelEdge.ts', 'scripts/landmarks/material-soup.ts'] }).key);
const now: Record<string, number> = {};
let measured = 0;
for (const s of specs) {
  const file = `public/canal-drive/${s.modelUrl.replace('./', '')}`;
  if (!existsSync(file)) continue;
  const place = { northOffsetDegrees: s.surveyed?.northOffsetDegrees, mirror: s.surveyed?.mirror, horizontalBasis: s.surveyed?.horizontalBasis };
  const edge = await edges.through(() => [fileKey(file), place], async () => { const soup = await loadMaterialSoup(file); return modelEdge(soup.positions, soup.indices, place); }, s.id);
  if (!edge.points.length) continue;
  const [x, y] = toLocal(...(s.surveyed?.anchor ?? s.footprint.centre)), box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [e, n] of [[0, 0] as const, ...edge.points]) { box[0] = Math.min(box[0], x + e); box[1] = Math.min(box[1], y + n); box[2] = Math.max(box[2], x + e); box[3] = Math.max(box[3], y + n); }
  await store.ensureRelief([box[0] - 20, box[1] - 20, box[2] + 20, box[3] + 20]);
  let base = Infinity;
  for (const dx of [-3, 0, 3]) for (const dy of [-3, 0, 3]) base = Math.min(base, store.surface.ground(x + dx, y + dy));
  const fix = modelBaseOf(s.id), foot = fix?.foot !== undefined ? 0 : ownFoot(edge.lowest);
  const gaps = edge.points.map(([e, n, low]) => base + modelRise(fix, e, n) + (s.groundAltitudeMetres ?? 0) + (fix?.foot !== undefined ? afterFoot(low, edge.lowest, fix.foot) : low) - store.surface.ground(x + e, y + n));
  const hover = hoverOf(gaps, foot, s.assetKind === 'memorial');
  measured++;
  if (hover > 0) now[s.id] = hover;
  if (only) console.log(`${s.id}: over the ground ${[0.05, 0.5, 0.95, 1].map(f => quantile(gaps, f).toFixed(2)).join(' / ')} m (5 %, half, 95 %, most of its edge), foot ${foot} m, hovers ${hover} m`);
}
if (only) process.exit(0);
const known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as { note: string; models: Record<string, number> } : null;
const { fails, next } = ratchet(known?.models ?? null, now, SLACK_M);
if (update || !known) {
  const note = known?.note ?? 'Models with daylight under their walls (check-hovering-models.ts), metres. Buildings only: most stand between a street and a lower yard or quay. The list may only shrink; no monument belongs in it.';
  const rows = Object.entries(next).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, m]) => `  ${JSON.stringify(id)}: ${m}`);
  writeFileSync(KNOWN, `{\n "note": ${JSON.stringify(note)},\n "models": {\n${rows.join(',\n')}\n }\n}\n`);
}
for (const f of fails) if (!(update && f.kind === 'fixed')) { console.error(`FAIL ${f.key}: hovers ${f.why}`); process.exitCode = 1; }
console.log(`hovering models: ${Object.keys(now).length} of ${measured}, worst ${Math.max(0, ...Object.values(now)).toFixed(1)} m (${edges.summary()})`);
