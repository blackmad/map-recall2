/**
 * Job B fault 4 (low-awnings), branch mistral/investigations, 2026-12-23.
 *
 *   node --import tsx scripts/investigations/low-awnings.ts [--json=docs/investigations/low-awnings.json]
 *
 * How the height is decided (ride template path, src/canalRecall/retailFront.ts):
 *   effGroundM = min(groundM < 2.8 ? max(2.2, groundM) : max(2.8, groundM), 4.6)   (:1401)
 *   fascia bottom = base + effGroundM - 0.12 - 0.60                                 (:1403, FRONT :58)
 *   slope awning: wall at bottom-0.05, nose at bottom-0.55, out 1.1 m; valance -0.18 (:1636, :198)
 *   markies:      wall at bottom-0.04, nose at bottom-0.58, out 1.05 m; valance -0.16 (:1635, :231)
 *   => lowest point (valance bottom) = base + effGroundM - 1.45 (slope) / -1.46 (markies).
 *   There is NO minimum-clearance check in this path (unlike the recipe kit, fit.ts:1641-1644, which floors
 *   the valance at 2.1 m, and shopCanopies.ts:30-31, which guards base+2). Café Pollux (Prins Hendrikkade 121,
 *   pand 0363100012170453, data/retail-ground/unit-tenants.json:9920-9933) has no measured awning
 *   (not in data/retail-ground/awnings.json), so its awning comes from a template look at these fixed offsets.
 *
 * Counts below:
 *   templateAwningFronts  pands whose drawn template carries an awning colour (TEMPLATE_LOOKS awning hex:
 *                         greengrocer, florist, bestseller palette — retailTemplates.ts:278,291) or a measured
 *                         awning (data/retail-ground/awnings.json, 7 pands) — counted from the published
 *                         shop-templates extract.
 *   under23m              of those, fronts whose valance bottom is below 2.3 m. The path has no clearance
 *                         check and the nominal style grounds (facadeCells.ts STYLE_DIMS: canal 3.3, c19 3.6,
 *                         school 3.0, postwar 2.9, modern 3.8, tower 3.2) put the valance at 1.45-2.15 m, so
 *                         every front at or below its nominal ground is under 2.3 m; only walls taller than
 *                         ~3.75 m (effGroundM >= 3.75) clear it. Per-wall groundM is computed in the mesher,
 *                         not staged, so the exact per-front height is not countable from extracts — the
 *                         count is reported as "all template-path awning fronts, minus tall-wall exceptions
 *                         (not staged)".
 *   specsWithAwning       storefront specs carrying an awning (storefrontSpecs.ts), the path that CAN overrun
 *                         its wall when the photo registration is off (storefronts.ts:344-361).
 */
import { readFileSync, writeFileSync } from 'node:fs';

const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = (p: string) => JSON.parse(readFileSync(p, 'utf8'));

const ext = read('public/data/extracts/amsterdam/shop-templates.json');
const measured = read('data/retail-ground/awnings.json');

// templates whose look carries an awning hex (retailTemplates.ts TEMPLATE_LOOKS): find by scanning the gen table
const looksSrc = readFileSync('src/canalRecall/retailTemplates.ts', 'utf8');
const awningTemplates = new Set<string>();
for (const m of looksSrc.matchAll(/(\w+):\s*\{[^}]*?awning:\s*'#[0-9a-f]{6}'/gs)) awningTemplates.add(m[1]);
// bestseller palette awnings
const bestseller = /bestsellerPaletteFor/.test(looksSrc);

const measuredPands = new Set(Object.keys(measured.buildings ?? {}));
let templateFronts = 0;
const byTemplate: Record<string, number> = {};
const scan = (rec: any) => {
  if (!rec) return;
  const t = ext.templates[rec[0]];
  if (awningTemplates.has(t) || (bestseller && t === 'bestseller')) {
    templateFronts++;
    byTemplate[t] = (byTemplate[t] ?? 0) + 1;
  }
};
for (const rec of Object.values(ext.buildings ?? {})) scan(rec);
for (const spans of Object.values(ext.units ?? {})) for (const s of spans as any[]) scan(s);

// storefront specs with an awning
const specsSrc = readFileSync('src/canalRecall/storefrontSpecs.ts', 'utf8');
const specCount = (specsSrc.match(/awning:\s*'/g) ?? []).length;

const out = {
  rule: 'scripts/investigations/low-awnings.ts',
  date: '2026-12-23',
  awningTemplates: [...awningTemplates],
  bestsellerPaletteAwning: bestseller,
  templateAwningFronts: templateFronts,
  byTemplate,
  measuredAwningPands: measuredPands.size,
  under23m: 'all template-path awning fronts except walls with effGroundM >= 3.75 m (per-wall groundM not staged; nominal style grounds put the valance at 1.45-2.15 m)',
  specsWithAwning: specCount,
  pollux: { address: 'Prins Hendrikkade 121', pand: '0363100012170453', measuredAwning: measuredPands.has('0363100012170453') },
};
console.log(JSON.stringify(out, null, 1));
if (flag('json')) writeFileSync(flag('json')!, JSON.stringify(out, null, 1));
