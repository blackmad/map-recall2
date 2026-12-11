/** Lane bare-walls: the MeshBuilding the preview/world chain (scripts/world/pipeline.ts) gives a pand, minus geometry.
 *   node --import tsx scripts/bare-walls/trace-mesh.ts <pandId,...> */
import { PreviewSession } from '../house-preview/preview.ts';
import { meshBuildingFor } from '../../src/canalRecall/threeBuildingFeatures.ts';
const session = new PreviewSession('photo');
for (const id of (process.argv[2] ?? '').split(',').filter(Boolean)) {
  const rows = await session.rows(session.tileOf(id));
  const row = rows.find(r => String(r.raw.properties?.id ?? '').endsWith(id));
  if (!row) { console.log(id, 'no row'); continue; }
  const b = meshBuildingFor(row.styled as never, 'photo') as Record<string, unknown> | null;
  const { polygons, ...rest } = b ?? {};
  void polygons;
  const p = row.styled.properties as Record<string, unknown>;
  console.log(JSON.stringify({ id, props: Object.fromEntries(Object.entries(p).filter(([k]) => !/Colour|Source|colour/.test(k))), mesh: rest }).slice(0, 2500));
}
