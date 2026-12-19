// Does a bridge's plain grey top cover the paving? (2026-12-19, David at the Westerdok drawbridge: "I still see it in 'after'".)
//   node --import tsx scripts/own-ground/check-deck-tops.ts [--city] [--compare] [--cells=<key>,<key>] [--list=<n>]
// Without --city or --cells: the six places of the blind review (PINNED), each with at most MAX_M2 within NEAR_M.
// Over every cell with a bridge: samples 0.5 m apart on the near ring; one counts where the grey top (deckTop) is the
// highest surface and a street layer lies within DEPTH_M under it. The ground audit ranks a deck's top over the roads, so
// it never saw this. --compare: also the tops as they were (groundCell.ts coveredTops false), from the same cell input.
import { readFileSync, existsSync } from 'node:fs'; import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts'; import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
const ROOT = 'public/data/extracts/amsterdam/', STREET = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'square', 'parking'], RES = 0.5, DEPTH_M = 0.1, SPOT_M2 = 1;
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1], compare = process.argv.includes('--compare'), city = process.argv.includes('--city');
/** The Westerdok drawbridge David flagged, IJburglaan, Distelweg, Jan Schaeferbrug, Piet Heinkade, Weesperzijde. */
const PINNED: [number, number][] = [[4.890116, 52.388302], [4.975712, 52.365732], [4.906739, 52.391949], [4.921929, 52.376769], [4.91119, 52.377485], [4.905947, 52.359127]], NEAR_M = 12, MAX_M2 = 12;
const read = async (p: string) => { const b = readFileSync(ROOT + p); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store: any = new GroundStore(read, { parks: true, roads: true, rails: true }); await store.init();
const only = arg('cells')?.split(',') ?? (city ? undefined : PINNED.map(p => store.cellAt(...toLocal(p[0], p[1]))));
const keys = [...new Set<string>([...store.fallbackByCell.keys(), ...store.measuredByCell.keys()])].sort().filter(k => !only || only.includes(k));
interface Count { total: number; cells: number; spots: { m2: number; x: number; y: number }[]; under: Record<string, number> }
const count = (): Count => ({ total: 0, cells: 0, spots: [], under: {} }), now = count(), was = count();
const raster = (m: any, [x0, y0]: number[], nx: number, ny: number): Float32Array => { const z = new Float32Array(nx * ny).fill(-Infinity); if (!m?.indices) return z; const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ax = P[a], ay = P[a + 1], bx = P[b], by = P[b + 1], cx = P[c], cy = P[c + 1], det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(det) < 1e-9) continue;
    for (let j = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / RES)); j <= Math.min(ny - 1, Math.floor((Math.max(ay, by, cy) - y0) / RES)); j++) for (let i = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / RES)); i <= Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / RES)); i++) {
      const x = x0 + i * RES, y = y0 + j * RES, u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / det, v = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / det; if (u < 0 || v < 0 || u + v > 1) continue;
      const h = P[a + 2] + (P[b + 2] - P[a + 2]) * u + (P[c + 2] - P[a + 2]) * v; if (h > z[j * nx + i]) z[j * nx + i] = h; } } return z; };
/** Adds what one built cell shows to `into`. */
const measure = (c: any, into: Count) => {
  const top = c.layers.deckTop; if (!top?.indices?.length) return; into.cells++; const r = c.rect, nx = Math.ceil((r[2] - r[0]) / RES), ny = Math.ceil((r[3] - r[1]) / RES), T = raster(top, r, nx, ny), S = STREET.map(l => [l, raster(c.layers[l], r, nx, ny)] as const), hit = new Uint8Array(nx * ny);
  for (let i = 0; i < T.length; i++) { if (T[i] === -Infinity) continue; let best = -Infinity, l = ''; for (const [n, s] of S) if (s[i] > best) { best = s[i]; l = n; } if (T[i] > best && T[i] - best < DEPTH_M) { hit[i] = 1; into.under[l] = (into.under[l] ?? 0) + RES * RES; into.total += RES * RES; } }
  for (let i = 0; i < hit.length; i++) if (hit[i]) { const q = [i]; hit[i] = 0; let n = 0, sx = 0, sy = 0; while (q.length) { const p = q.pop()!, px = p % nx, py = (p - px) / nx; n++; sx += px; sy += py; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const ux = px + dx, uy = py + dy, w = uy * nx + ux; if (ux >= 0 && uy >= 0 && ux < nx && uy < ny && hit[w]) { hit[w] = 0; q.push(w); } } } if (n * RES * RES >= SPOT_M2) into.spots.push({ m2: n * RES * RES, x: r[0] + sx / n * RES, y: r[1] + sy / n * RES }); }
};
let done = 0;
for (const k of keys) {
  const input = await store.cellInput(k, 0).catch((e: Error) => { if (existsSync(`${ROOT}roads-v1/cells/${k}.json.gz`)) throw e; return null; });
  if (++done % 20 === 0) console.error(`${done}/${keys.length} cells, ${was.total.toFixed(0)} m² before, ${now.total.toFixed(0)} m² now`);
  if (!input) continue;
  input.piers = []; // a jetty's landing lies on the quay by design, and shares the layer
  const c = buildCell(input); measure(c, now);
  if (compare) measure(buildCell({ ...input, coveredTops: false }), was);
}
for (const [label, n] of (compare ? [['before', was], ['now', now]] : [['now', now]]) as [string, Count][]) {
  n.spots.sort((a, b) => b.m2 - a.m2); for (const s of n.spots.slice(0, Number(arg('list') ?? 20))) console.log(`  ${label} ${s.m2.toFixed(1)} m²  ${fromLocal(s.x, s.y).map(v => v.toFixed(6)).join(',')}`);
  console.log(`deck tops ${label}: ${n.total.toFixed(0)} m² of paving under a grey top at ${n.spots.length} spots, ${n.cells} cells; ${JSON.stringify(n.under)}`);
}
if (!city && !arg('cells')) {
  let bad = 0;
  for (const p of PINNED) { const [x, y] = toLocal(p[0], p[1]), m2 = now.spots.filter(s => Math.hypot(s.x - x, s.y - y) < NEAR_M).reduce((a, s) => a + s.m2, 0); if (m2 > MAX_M2) bad++; console.log(`${m2 > MAX_M2 ? 'FAIL' : 'ok  '} ${p}: ${m2.toFixed(1)} m² within ${NEAR_M} m`); }
  if (bad) process.exit(1);
}
