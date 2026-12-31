/**
 * The game reads every manual landmark's spec (suppressOsmIds, materialOverrides) from the minified
 * public/canal-drive/js/signature-placement.bundle.js (`npm run build:canal-signature-landmarks`), not from manualModels.ts.
 * A stale bundle hides the wrong buildings: on 2026-10-16 Centraal's 13 east-wing ways were in manualModels.ts and in
 * covers.json but not in the bundle, so the OSM parts under the new east wing drew their terracotta roofs through it.
 * This check fails when any model's suppression ids or override colours are missing from the bundle.
 *
 *   node --import tsx scripts/landmarks/check-signature-bundle.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MANUAL_LANDMARKS} from '../../src/canalRecall/landmarks/manualModels';

const BUNDLE = 'public/canal-drive/js/signature-placement.bundle.js';
const text = fs.readFileSync(BUNDLE, 'utf8');
const lowerText = text.toLowerCase();
// Pre-index quoted tokens, digit runs and hex colours in one linear scan so present entries answer in O(1),
// keeping exact .includes() fallbacks on misses so every unusual id or colour format behaves identically.
const quotedTokens = new Set<string>();
for (const match of text.matchAll(/"[^"\\\r\n]+"/g)) quotedTokens.add(match[0]);
const digitRuns = new Set<string>();
for (const match of text.matchAll(/\d{4,}/g)) digitRuns.add(match[0]);
const hexTokens = new Set<string>();
for (const match of lowerText.matchAll(/#[0-9a-f]{3,8}/g)) hexTokens.add(match[0]);

const hasNeedle = (id: string): boolean => {
  if (id.startsWith('NL.IMBAG.')) {
    const num = id.split('.').pop()!;
    return digitRuns.has(num) || text.includes(num);
  }
  const quoted = `"${id}"`;
  return quotedTokens.has(quoted) || text.includes(quoted);
};
const hasColour = (hex: string): boolean => {
  const lower = hex.toLowerCase();
  return hexTokens.has(lower) || lowerText.includes(lower);
};

const stale: string[] = [];
for (const spec of MANUAL_LANDMARKS) {
  // BAG ids are often assembled from their number in the source (`NL.IMBAG.Pand.${n}`): look for the number then.
  const ids = spec.suppressOsmIds.filter(id => !hasNeedle(id));
  const hexes = Object.values(spec.materialOverrides ?? {}).filter(hex => typeof hex === 'string' && !hasColour(hex));
  if (ids.length || hexes.length) stale.push(`${spec.id}: ${ids.length ? `suppressOsmIds ${ids.slice(0, 6).join(', ')}${ids.length > 6 ? ` (+${ids.length - 6})` : ''}` : ''}${ids.length && hexes.length ? '; ' : ''}${hexes.length ? `materialOverrides ${hexes.slice(0, 4).join(', ')}` : ''}`);
}
assert.deepEqual(stale, [], `${BUNDLE} is older than manualModels.ts; run npm run build:canal-signature-landmarks:\n${stale.join('\n')}`);
console.log(`${BUNDLE}: ${MANUAL_LANDMARKS.length} manual landmark specs present (suppression ids and override colours).`);

// A merge that kept both sides of a generated bundle leaves git's markers in it, and the browser then fails to parse
// the whole file (signature-landmarks.bundle.js on main, 2026-12-17: 44 conflict blocks from an integrate merge).
// Generated bundles are rebuilt on a conflict, never hand-merged.
const JS_DIR = 'public/canal-drive/js';
// Use globSync('*.js') rather than readdirSync so gitignored *.js.map source maps do not alter the gate's directory hash.
const conflicted = fs.globSync('*.js', { cwd: JS_DIR })
  .sort()
  .filter(name => {
    const body = fs.readFileSync(`${JS_DIR}/${name}`, 'utf8');
    return (body.includes('<<<<<<< ') || body.includes('>>>>>>> ')) && /^(<<<<<<< |>>>>>>> )/m.test(body);
  });
assert.deepEqual(conflicted, [], `merge-conflict markers in generated bundles; rebuild them (npm run build:canal-3d etc.): ${conflicted.join(', ')}`);
console.log(`${JS_DIR}: no merge-conflict markers in any bundle.`);
