// Per-boat facts read off the PDOK 8 cm orthophoto, written into the houseboat extract:
//   form        'ark' | 'barge' | 'hullbox', for every boat a person labelled on the photo
//   stale       true where the outline holds open water or a small open boat (not drawn)
//   cabinShare  roofed share of the length (hullbox cabin; barge cabins + wheelhouse)
//   roofHex     the drawn colour of the measured roof class (roofClass.ts)
//   roofShape   an ark's roof, 'flat' or 'gable', where it was read (rect-labels.json)
// Labels: labels.json (sample + ring sets, take precedence), city-labels.json (the
// blind city pass) and rect-labels.json (ships mapped as rectangles, 2026-12-17: every
// outline >= 20 m and >= 3.5 x as long as wide with no form; it fills only what the two
// earlier passes left unseen). Boats nobody labelled keep the footprint classifier; a ship hull
// nobody could see (trees, shadow) keeps the hash split between barge and hullbox.
//   levels      storeys measured on the AHN4 DSM (storey-levels.json, storeys.ts), marked
//               levelsFrom: 'ahn', on every boat OSM gives no building:levels and the photo
//               pass did not find stale; OSM's tag wins where both exist.
//   npx tsx scripts/houseboat-kinds/enrich.ts            -> tmp/houseboats/houseboats.json + report
//   npx tsx scripts/houseboat-kinds/enrich.ts --publish  -> also public/data/extracts/amsterdam/houseboats.json
//   npx tsx scripts/houseboat-kinds/enrich.ts --check    -> fail if the published labels drifted
import fs from 'node:fs';
import { classifyHouseboatHull, houseboatFrame, houseboatReceipt, type Houseboat, type HouseboatKind } from '../../src/canalRecall/houseboats.ts';
import type { PixelStats } from './pixels.ts';
import { ROOF_CLASS_HEX, roofClass } from './roofClass.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/houseboats.json', STAGING = 'tmp/houseboats/houseboats.json';
const PIXELS = 'artifacts/houseboat-kinds/pixels.json';
type Extract = { version: number; source: string; attribution: string; bbox: string; fetched: string; photo?: string; boats: Houseboat[] };
const extract: Extract = JSON.parse(fs.readFileSync(PUBLISHED, 'utf8'));
const { boats: sample }: { boats: Record<string, { label: string; note?: string }> } = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/labels.json', 'utf8'));
const { boats: city }: { boats: Record<string, string> } = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/city-labels.json', 'utf8'));
const { boats: rect }: { boats: Record<string, string> } = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/rect-labels.json', 'utf8'));
const { boats: storeys }: { boats: Record<string, number> } = JSON.parse(fs.readFileSync('scripts/houseboat-kinds/storey-levels.json', 'utf8'));
/** A boat with its storeys measured (G7): `levels` came from AHN, not OSM. */
type Measured = Houseboat & { levelsFrom?: 'ahn' };
/** The measured levels a boat takes: none where OSM tags them or the berth is empty. */
const measuredLevels = (b: Houseboat, stale: boolean | undefined) => (!stale && !b.levels && storeys[b.id]) || undefined;

type Fact = { form?: HouseboatKind; stale?: true; cabinShare?: number; roofShape?: 'flat' | 'gable' };
/** A city/rect code: a | ag | b<d> | h<d> | e | s | u. */
function codeFact(c: string | undefined): Fact | null {
  if (!c || c === 'u') return null;
  if (c === 'e' || c === 's') return { stale: true };
  if (c === 'a') return { form: 'ark' };
  if (c === 'ag') return { form: 'ark', roofShape: 'gable' };
  return { form: c[0] === 'b' ? 'barge' : 'hullbox', cabinShare: Number(c[1]) / 10 };
}
/** What the labels say about one boat, or null when nobody saw it. */
export function labelledFact(id: string): Fact | null {
  const s = sample[id];
  if (s) {
    if (s.label !== 'none') return { form: s.label as HouseboatKind };
    // A `none` in the sample set is stale only when the note says the berth is empty or holds a small boat.
    return /berth empty|small|tiny/.test(s.note ?? '') && !/offset/.test(s.note ?? '') ? { stale: true } : null;
  }
  const fact = codeFact(city[id]);
  if (fact) return fact;
  // The rectangle pass read the roof too: a plain `a` there is a flat roof seen.
  const r = rect[id];
  return r === 'a' ? { form: 'ark', roofShape: 'flat' } : codeFact(r);
}

// Measured levels go with their marker; OSM's levels stay.
const strip = ({ form, stale, cabinShare, roofHex, roofShape, levelsFrom, ...rest }: Measured): Houseboat => (levelsFrom ? (({ levels, ...r }) => r)(rest) : rest);
if (process.argv.includes('--check')) {
  // Labels and published facts agree (colours come from the photo cache and are not rechecked).
  const wrong = (extract.boats as Measured[]).filter(b => { const f = labelledFact(b.id) ?? {}; const m = measuredLevels(strip(b), f.stale); return b.form !== f.form || b.stale !== f.stale || b.cabinShare !== f.cabinShare || b.roofShape !== f.roofShape || (b.levelsFrom ? b.levels : undefined) !== m; });
  if (wrong.length) { console.error(`${PUBLISHED}: ${wrong.length} boats disagree with the labels (first ${wrong[0].id}); run scripts/houseboat-kinds/enrich.ts --publish`); process.exit(1); }
  console.log(`${PUBLISHED}: photo facts in sync with labels (${extract.boats.filter(b => b.form || b.stale).length} boats)`);
  process.exit(0);
}

// The pixel cache (pixels.ts) is a local artifact; without it, a boat keeps the roof colour
// already published (it was measured), and only a boat now hidden or unseen loses it.
const pixels: Record<string, PixelStats> = fs.existsSync(PIXELS) ? JSON.parse(fs.readFileSync(PIXELS, 'utf8')) : {};
if (!fs.existsSync(PIXELS)) console.log(`${PIXELS} absent: published roof colours kept`);
const before = new Map(extract.boats.map(b => [b.id, b]));
const out: Houseboat[] = [];
const tally: Record<string, number> = {};
const bump = (k: string) => { tally[k] = (tally[k] ?? 0) + 1; };
for (const boat of extract.boats) {
  const base = strip(boat), fact = labelledFact(boat.id), px = pixels[boat.id];
  const next: Measured = { ...base, ...(fact ?? {}) };
  const levels = measuredLevels(base, fact?.stale);
  if (levels) { next.levels = levels; next.levelsFrom = 'ahn'; }
  // No colour where the labeller saw trees or shadow over the outline instead of a roof.
  const unseen = city[boat.id] === 'u' || (sample[boat.id]?.label === 'none' && !fact) || (!fact && rect[boat.id] === 'u');
  if (!fact?.stale && !unseen && px) next.roofHex = ROOF_CLASS_HEX[roofClass(px.core ?? px.inner)];
  else if (!fact?.stale && !unseen && !px && boat.roofHex) next.roofHex = boat.roofHex;
  out.push(next);
  const f = houseboatFrame(boat);
  const hull = f ? classifyHouseboatHull(f.local, f.length, f.width) : 'ark';
  bump(fact?.stale ? 'stale' : fact?.form ? `photo:${fact.form}` : hull === 'ark' ? 'footprint:ark' : 'hash:ship');
}
const text = JSON.stringify({ ...extract, photo: 'form, stale, cabinShare, roofShape and roofHex read off the PDOK 8 cm orthophoto (Actueel_orthoHR, CC BY 4.0), 2026-10-16 and 2026-12-17; levels with levelsFrom ahn measured on the AHN4 0.5 m DSM (CC0), 2026-12-18; scripts/houseboat-kinds/enrich.ts', boats: out });
fs.mkdirSync('tmp/houseboats', { recursive: true });
fs.writeFileSync(STAGING, text);

// Report: coverage, what changes in the drawn kind, size.
const drawn = (b: Houseboat) => { const f = houseboatFrame(b); if (!f) return 'none'; const r = houseboatReceipt(b, f); return r.hull === 'synthetic' ? `${r.draw}(synthetic hull)` : r.draw; };
const changes: Record<string, number> = {};
for (const b of out) { const was = drawn(before.get(b.id)!), now = drawn(b); if (was !== now) changes[`${was}->${now}`] = (changes[`${was}->${now}`] ?? 0) + 1; }
const kinds = out.reduce((m, b) => { const k = drawn(b); m[k] = (m[k] ?? 0) + 1; return m; }, {} as Record<string, number>);
const labelled = (tally['photo:ark'] ?? 0) + (tally['photo:barge'] ?? 0) + (tally['photo:hullbox'] ?? 0) + (tally.stale ?? 0);
console.log('sources', tally);
console.log(`photo-labelled ${labelled}/${out.length} (${(100 * labelled / out.length).toFixed(1)} %), hash fallback ${tally['hash:ship'] ?? 0}, roofHex ${out.filter(b => b.roofHex).length}`);
console.log('drawn', kinds, 'changes', changes);
// The rectangle candidates (>= 20 m, >= 3.5 x as long as wide, no form before this pass): what they draw now.
const candidates = extract.boats.filter(b => { const f = houseboatFrame(b); return f && !b.form && !b.stale && f.length >= 20 && f.length / f.width >= 3.5; });
const outById = new Map(out.map(b => [b.id, b]));
const candNow = candidates.reduce((m, b) => { const k = drawn(outById.get(b.id)!); m[k] = (m[k] ?? 0) + 1; return m; }, {} as Record<string, number>);
console.log(`rectangle candidates (published extract): ${candidates.length}, drawn now`, candNow);
{
  const m = (out as Measured[]).filter(b => b.levelsFrom === 'ahn'), was = (extract.boats as Measured[]).filter(b => b.levelsFrom === 'ahn').length;
  const byLevel = m.reduce((a, b) => { a[b.levels!] = (a[b.levels!] ?? 0) + 1; return a; }, {} as Record<number, number>);
  const arks2 = m.filter(b => b.levels! > 1 && drawn(b) === 'ark').length;
  console.log(`levels measured on ${m.length} boats (was ${was}): ${JSON.stringify(byLevel)}; ${arks2} drawn arks gain an upper storey; OSM-tagged ${out.filter(b => b.levels && !(b as Measured).levelsFrom).length}`);
}
console.log(`roofShape read on ${out.filter(b => b.roofShape).length} arks (${out.filter(b => b.roofShape === 'gable').length} gable)`);
console.log(`${(Buffer.byteLength(text) / 1024).toFixed(0)} KB (was ${(fs.statSync(PUBLISHED).size / 1024).toFixed(0)} KB) -> ${STAGING}`);
if (process.argv.includes('--publish')) { fs.writeFileSync(PUBLISHED, text); console.log(`published -> ${PUBLISHED}`); }
