/**
 * Registered houses that nobody draws because a model hides the outline they stand in (note 5f6f820c, "is there really an
 * alley here?": Prinsengracht 330). The city tiles hold some neighbours as one merged outline; a model of one of them
 * hides the whole outline, and the others go with it. survey-bag-gaps.ts cannot see these: it counts a pand as drawn when
 * any tile outline covers it, hidden or not.
 *
 * For every standing BAG pand (the survey's cached register, .cache/bag-wfs) that lies in a hidden outline: the share of
 * it under GLBs (triangles above 2.5 m) and under outlines still drawn. Lists the ones under MAX_DRAWN on both, largest
 * first. A report, not a gate: a model may leave out a shed or a rear wing on purpose.
 *
 * Usage: tsx scripts/check-model-gaps.ts [--json=out.json] [model-id ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { allSpecs, buildingsIn, byIdIndex, glbFootprint, indexAround, ROOT } from './lib/placedFootprints';
import { coveredShare, PAND_PREFIX, pandAreaM2, STANDING_STATUSES } from '../src/canalRecall/bagGaps';
import { ringBounds, unionFootprint, type Footprint, type LngLat, type Ring } from '../src/canalRecall/landmarks/osmUnderModels';

const MIN_M2 = 15, MAX_DRAWN = 0.3, IN_HIDDEN = 0.5;
const args = process.argv.slice(2), json = args.find(a => a.startsWith('--json='))?.slice(7), only = args.filter(a => !a.startsWith('--'));
const WFS = path.join(ROOT, '.cache/bag-wfs');

// Every drawn model and what it hides.
const specs = allSpecs().filter(s => (s as { status?: string }).status !== 'held' && s.suppressOsmIds.length);
const hiddenBy = new Map<string, string[]>();
for (const s of specs) for (const id of s.suppressOsmIds) hiddenBy.set(String(id), [...(hiddenBy.get(String(id)) ?? []), s.id]);

// The register, by z16 cell; a pand on a cell border is in several.
type Wfs = { properties: { identificatie: string; status: string; bouwjaar?: number }; geometry: { type: string; coordinates: unknown } };
const ringsOf = (g: Wfs['geometry']): Ring[] => g.type === 'Polygon' ? [(g.coordinates as LngLat[][])[0]] : g.type === 'MultiPolygon' ? (g.coordinates as LngLat[][][]).map(p => p[0]) : [];
const CELL = 0.001, grid = new Map<string, Set<string>>(), pands = new Map<string, { year: number | null; rings: Ring[] }>();
const cellsOf = (rings: readonly Ring[]): string[] => rings.flatMap(r => {
  const b = ringBounds(r), out: string[] = [];
  for (let x = Math.floor(b.w / CELL); x <= Math.floor(b.e / CELL); x++) for (let y = Math.floor(b.s / CELL); y <= Math.floor(b.n / CELL); y++) out.push(`${x},${y}`);
  return out;
});
for (const file of fs.readdirSync(WFS).filter(f => /^16-\d+-\d+\.json\.gz$/.test(f))) for (const f of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(WFS, file))).toString()) as Wfs[]) {
  const id = f.properties.identificatie, rings = ringsOf(f.geometry);
  if (pands.has(id) || !STANDING_STATUSES.has(f.properties.status) || pandAreaM2(rings) < MIN_M2) continue;
  pands.set(id, { year: f.properties.bouwjaar ?? null, rings });
  for (const k of cellsOf(rings)) { const s = grid.get(k); if (s) s.add(id); else grid.set(k, new Set([id])); }
}

const shapes = new Map<string, Promise<Footprint | null>>();
const byId = new Map(specs.map(s => [s.id, s]));
const shape = (id: string) => { if (!shapes.has(id)) shapes.set(id, glbFootprint(byId.get(id)!).catch(() => null)); return shapes.get(id)!; };
const rows: { pand: string; model: string; year: number | null; areaM2: number; drawn: number; at: LngLat; rings: Ring[] }[] = [], done = new Set<string>();
for (const spec of specs) {
  if (only.length && !only.includes(spec.id)) continue;
  if (spec.footprint) indexAround(spec.footprint.centre);
  for (const osm of spec.suppressOsmIds) {
    const outline = byIdIndex.get(String(osm));
    if (!outline) continue;
    for (const id of new Set(cellsOf(outline.rings).flatMap(k => [...(grid.get(k) ?? [])]))) {
      const pand = pands.get(id)!;
      if (done.has(id) || coveredShare(pand.rings, outline.rings) < IN_HIDDEN) continue;
      done.add(id);
      const b = pand.rings.map(ringBounds), box = { w: Math.min(...b.map(q => q.w)), s: Math.min(...b.map(q => q.s)), e: Math.max(...b.map(q => q.e)), n: Math.max(...b.map(q => q.n)) };
      const around = buildingsIn(box), still = around.filter(t => !hiddenBy.has(t.id)).flatMap(t => t.rings);
      const models = [...new Set([spec.id, ...around.flatMap(t => hiddenBy.get(t.id) ?? [])])];
      const shapesHere = (await Promise.all(models.map(shape))).filter((f): f is Footprint => !!f);
      if (!shapesHere.length) continue;
      const drawn = Math.max(coveredShare(pand.rings, unionFootprint(shapesHere)), still.length ? coveredShare(pand.rings, still) : 0);
      if (drawn < MAX_DRAWN) rows.push({ pand: id, model: spec.id, year: pand.year, areaM2: Math.round(pandAreaM2(pand.rings)), drawn: +drawn.toFixed(2), at: pand.rings[0][0], rings: pand.rings });
    }
  }
}
rows.sort((a, b) => b.areaM2 - a.areaM2);
for (const r of rows) console.log(`${r.pand}  ${r.year ?? '?'}  ${r.areaM2} m2, ${Math.round(r.drawn * 100)} % drawn, hidden by ${r.model}${hiddenBy.has(PAND_PREFIX + r.pand) ? ' (by name)' : ''}, ${r.at[1].toFixed(6)},${r.at[0].toFixed(6)}`);
console.log(`${rows.length} registered houses hidden and not drawn, under ${new Set(rows.map(r => r.model)).size} models (${done.size} houses in hidden outlines, ${pands.size} in the register)`);
if (json) fs.writeFileSync(json, JSON.stringify(rows, null, 1));
