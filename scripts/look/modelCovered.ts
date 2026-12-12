/**
 * Lane E (2026-12-12): which pands the game does not draw on the generic route, because a model hides the generic
 * mesh. A census that meshes every pand with `meshBuildingFor` builds the generic mesh as the game would, but the game
 * draws these pands as a model instead (round 10: three of four flag poses showed 0 % change because every flip in view
 * was a building-type instance, Dichtersbuurt FE01 `fe-db-row__black-door`).
 *
 * Covered: coverage-v1 model tiers (coverage/footprints.ts RENDER_MODES codes 0-4: bespoke, block-face chunk, large
 * recipe, hand-built ordinary GLB, building type), every building-types/instances.json pand and its `alsoSuppress`,
 * and every `suppress` of ordinary-buildings-data/chunks.json. Landmark kits (code 5) draw on the extrusion and
 * described houses (6) take the generic route, so both count as drawn; per-house recipe GLBs (7) are retired.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '../..');
const short = (id: string) => id.replace(/^NL\.IMBAG\.Pand\./, '');
/** RENDER_MODES codes that hide the generic mesh (coverage/footprints.ts). */
export const MODEL_CODES = new Set([0, 1, 2, 3, 4]);

/** The covered pand ids (short 16-digit form). */
export function modelCoveredIds(root = ROOT): Set<string> {
  const out = new Set<string>();
  const cov = path.join(root, 'public/data/extracts/amsterdam/coverage-v1/pands/14');
  if (fs.existsSync(cov)) for (const x of fs.readdirSync(cov)) for (const f of fs.readdirSync(path.join(cov, x))) {
    if (!f.endsWith('.json.gz')) continue;
    const t = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(cov, x, f))).toString('utf8')).t as Record<string, number>;
    for (const [id, code] of Object.entries(t)) if (MODEL_CODES.has(code)) out.add(short(id));
  }
  const inst = path.join(root, 'public/canal-drive/building-types/instances.json');
  if (fs.existsSync(inst)) for (const i of JSON.parse(fs.readFileSync(inst, 'utf8')) as { pand: string; alsoSuppress?: string[] }[]) {
    out.add(short(i.pand)); for (const a of i.alsoSuppress ?? []) out.add(short(a));
  }
  const chunks = path.join(root, 'public/canal-drive/ordinary-buildings-data/chunks.json');
  if (fs.existsSync(chunks)) for (const c of (JSON.parse(fs.readFileSync(chunks, 'utf8')).chunks ?? []) as { suppress?: string[] }[]) for (const s of c.suppress ?? []) out.add(short(s));
  return out;
}
