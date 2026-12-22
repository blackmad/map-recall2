/**
 * Lane C (depth round, 2026-12-11) step 1: which `c19` bay presets the game draws, how often, and what each one paints.
 *
 *   node --import tsx scripts/look/c19-window-census.ts [--pands=<file with one pand id per line>] [--tiles=x/y,...]
 *       [--years=1860-1914] [--json=<out>]
 *
 * For every feature of the named tiles (the game chain's styled rows, scripts/world/pipeline.ts, as house:preview
 * loads them), `meshBuildingFor(..., 'photo')` as the game builds it, its upper layer mapped back to (archetype,
 * style). Counted per c19 style index, split by route: generic (no HouseSpec reads, no row record, no design unit),
 * spec (a HouseSpec read stamped), row (a row record), design. `--pands` restricts the count to those pands.
 * The per-preset geometry comes from the painter's own `bayWindowGeometry` and `windowAt`'s literal frame/trim sizes
 * (look/c19Windows.ts `presetGeometry`). With C19_WINDOWS=1 the same is counted under the lane's flag.
 *
 * `--hash=<out.json>`: every pand of the tiles, any year: a sha256 over `meshBuildingFor`'s output (the mesher's whole
 * input: layers, openings, walls) plus the cell key (bayTextures.ts `variantKey`) of every bay layer it uses, so a change
 * of a shared cell's pixels shows on every pand that draws it; with its route (row, design, kit, spec, generic).
 * `--compare=a.json,b.json` prints, per route, how many pands differ.
 */
import '../world/useBrowserMath.ts';
import fs from 'node:fs';
import { PreviewSession } from '../house-preview/preview.ts';
import { meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { createHash } from 'node:crypto';
import { BAY_ENTRIES, bayPreset, bayVariant } from '../../src/canalRecall/bayLook.ts';
import { variantKey } from '../../src/canalRecall/bayTextures.ts';
import { presetGeometry } from '../../src/canalRecall/look/c19Windows.ts';

const argv = process.argv.slice(2);
const opt = (k: string) => argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [y0, y1] = (opt('years') ?? '1860-1914').split('-').map(Number);
// `--archetype=modern,school` counts other archetypes' presets (pass 2: the post-1945 windows); default c19.
const archetypes = new Set((opt('archetype') ?? 'c19').split(','));
const cmp = opt('compare');
if (cmp) {
  const [a, b] = cmp.split(',').map(f => JSON.parse(fs.readFileSync(f, 'utf8')) as Record<string, { route: string; hash: string }>);
  const by = new Map<string, { n: number; differ: number }>();
  for (const [id, r] of Object.entries(a)) { if (!b[id]) continue; const t = by.get(r.route) ?? { n: 0, differ: 0 }; t.n++; if (b[id].hash !== r.hash) t.differ++; by.set(r.route, t); }
  for (const [route, t] of by) console.log(`${route}: ${t.n} pands, ${t.differ} differ`);
  process.exit(0);
}
const pandFilter = opt('pands') ? new Set(fs.readFileSync(opt('pands')!, 'utf8').split(/\s+/).filter(Boolean)) : null;
const session = new PreviewSession('photo');
const tiles = new Set((opt('tiles') ?? '').split(',').filter(Boolean));
if (pandFilter) for (const id of pandFilter) { try { tiles.add(session.tileOf(id)); } catch { /* an OSM-only building (w…, r…): pass its tile with --tiles */ } }

type Route = 'generic' | 'spec' | 'row' | 'design';
const counts = new Map<string, Record<Route, number>>();
const decades = new Map<string, Map<number, number>>();
let total = 0, skipped = 0;
const hashOut = opt('hash'), hashes: Record<string, { route: string; hash: string }> = {};
const ordered = (v: unknown): unknown => Array.isArray(v) ? v.map(ordered) : v && typeof v === 'object' && !ArrayBuffer.isView(v) ? Object.fromEntries(Object.keys(v as object).sort().map(k => [k, ordered((v as Record<string, unknown>)[k])])) : ArrayBuffer.isView(v) ? Array.from(v as unknown as ArrayLike<number>) : v;
const short = (id: unknown) => String(id).replace(/^NL\.IMBAG\.Pand\./, '');
for (const tile of tiles) {
  for (const r of await session.rows(tile)) {
    const f = r.styled, p = f.properties as Record<string, unknown>, id = short(p.id);
    if (pandFilter && !pandFilter.has(id)) continue;
    if (hashOut) {
      const b = meshBuildingFor(f as never, 'photo');
      const route = p.rowFront ? 'row' : p.designUnit ? 'design' : p.kitWall || p.frontCarrier || p.largeTier ? 'kit' : p.specRecipe || p.houseSpec ? 'spec' : 'generic';
      const layers = b?.layers ? [b.layers.upper, b.layers.ground, b.layers.door, b.plainLayer].filter((l): l is number => typeof l === 'number') : [];
      const cells = layers.map(l => BAY_ENTRIES[l] ? variantKey(bayVariant(BAY_ENTRIES[l]), 'photo') : `layer ${l}`);
      hashes[id] = { route, hash: createHash('sha256').update(JSON.stringify(ordered(b))).update(cells.join('\n')).digest('hex').slice(0, 16) };
      continue;
    }
    const year = Number(p.constructionYear);
    if (!pandFilter && !(year >= y0 && year <= y1)) continue;
    const b = meshBuildingFor(f as never, 'photo');
    if (!b?.layers) { skipped++; continue; }
    const e = BAY_ENTRIES[b.layers.upper];
    if (!e || !archetypes.has(e.archetype)) { skipped++; continue; }
    const route: Route = p.designUnit ? 'design' : typeof p.rowFront === 'string' ? 'row' : p.specRecipe ? 'spec' : 'generic';
    const key = `${e.archetype}:${e.style}${e.smallPanes ? ':small' : ''}`;
    const c = counts.get(key) ?? { generic: 0, spec: 0, row: 0, design: 0 };
    c[route]++; counts.set(key, c); total++;
    const d = decades.get(key) ?? new Map<number, number>(); const dec = Math.floor(year / 10) * 10; d.set(dec, (d.get(dec) ?? 0) + 1); decades.set(key, d);
  }
}
if (hashOut) { fs.writeFileSync(hashOut, JSON.stringify(hashes)); console.log(`hashed ${Object.keys(hashes).length} pands -> ${hashOut}`); process.exit(0); }
const out = [...counts.entries()].sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true })).map(([key, c]) => {
  const [arch, st, small] = key.split(':'), v = { ...bayPreset(arch as never, Number(st)), ...(small ? { sash: 'six-over-six' as const } : {}) };
  return { style: key, ...c, share: +((c.generic + c.spec + c.row + c.design) / total).toFixed(3), ...presetGeometry(v), family: v.family ?? 'masonry', frameTone: v.frameTone ?? 'light', decades: Object.fromEntries([...decades.get(key)!].sort(([a], [b]) => a - b)) };
});
console.log(`pands counted (${[...archetypes].join(',')}): ${total} (skipped, other archetype or no mesh: ${skipped}); tiles: ${[...tiles].join(' ')}`);
console.log('style generic spec row design share | occ(bay) h(storey) panes frame_cm frame_tone family surround(bay) pale lintel sash | decades');
for (const o of out) console.log([o.style, o.generic, o.spec, o.row, o.design, o.share, '|', o.occupancy.toFixed(2), o.heightShare.toFixed(2), o.panes, o.frameCm, o.frameTone, o.family, o.surroundShare.toFixed(3), o.pale, o.lintel, o.sash, '|', Object.entries(o.decades).map(([d, n]) => `${d}:${n}`).join(' ')].join(' '));
if (opt('json')) fs.writeFileSync(opt('json')!, JSON.stringify({ total, skipped, tiles: [...tiles], styles: out }, null, 1));
