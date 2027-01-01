// The daylight a rider sees under every hand-built model, as the game places it (modelBases.json, and the foot its walls run on
// into the ground, modelFoot.ts). check-hovering-models.ts holds it against a list; stage-model-bases.ts gives each model that
// still shows some a longer foot.
import { existsSync, readFileSync } from 'node:fs';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { afterFoot, footFor, hoverOf, modelEdge, ownFoot, quantile, type EdgePlacement, type ModelEdge } from '../../src/canalRecall/landmarks/modelEdge.ts';
import { modelRise, type ModelBase } from '../../src/canalRecall/ownGround/modelBases.ts';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { codeKey, Derived, fileKey } from '../gate/derived.ts';

type V = [number, number];
interface Spec { id: string; modelUrl: string; assetKind?: string; groundAltitudeMetres?: number; surveyed?: EdgePlacement & { anchor: V }; footprint: { centre: V } }
/** They stand on their banks, on piles or on the water, not on the ground under them. */
const NOT_GROUNDED = new Set(['blauwbrug', 'magere-brug', 'dorus-theus-brug', 'bloemenmarkt-stalls']);
/** `hover`: the daylight, m. `gaps`: edge over ground at 5, 50, 95 and 100 % of it. `need`: the foot that closes it; undefined where none is asked for. */
export interface Daylight { id: string; hover: number; foot: number; gaps: number[]; need?: number }

export async function daylightOf(store: GroundStore, fixOf: (id: string) => ModelBase | undefined, only?: string): Promise<{ rows: Daylight[]; summary: string }> {
  const specs = (JSON.parse(readFileSync('src/canalRecall/landmarks/manualCatalogue.json', 'utf8')) as Spec[]).filter(s => !NOT_GROUNDED.has(s.id) && (!only || s.id === only));
  const edges = new Derived<ModelEdge>('model-edge', codeKey({ files: ['src/canalRecall/landmarks/modelEdge.ts', 'scripts/landmarks/material-soup.ts'] }).key), rows: Daylight[] = [];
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
    const fix = fixOf(s.id), set = fix?.foot, foot = set !== undefined ? 0 : ownFoot(edge.lowest), memorial = s.assetKind === 'memorial';
    const floor = edge.points.map(([e, n]) => base + modelRise(fix, e, n) + (s.groundAltitudeMetres ?? 0) - store.surface.ground(x + e, y + n));
    const gaps = edge.points.map(([, , low], i) => floor[i] + (set !== undefined ? afterFoot(low, edge.lowest, set) : low)), hover = hoverOf(gaps, foot, memorial);
    const need = hover > 0 && !memorial ? footFor(floor, edge) : undefined;
    rows.push({ id: s.id, hover, foot, gaps: [0.05, 0.5, 0.95, 1].map(f => quantile(gaps, f)), ...(need !== undefined ? { need } : {}) });
  }
  return { rows, summary: edges.summary() };
}
