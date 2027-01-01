/** Every record that describes a shipped GLB, brought up to date after resolve-models.ts rewrote the file: manifest or catalogue row, and version. */
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {refreshModelDates} from './model-dates';

const ROOT = path.resolve(import.meta.dirname, '../..'), at = (file: string) => path.join(ROOT, file);
const MANIFEST = 'public/canal-drive/models/signature-landmarks.json', VERSIONS = 'src/canalRecall/landmarks/modelAssetVersions.json', CATALOGUE = 'public/canal-drive/ordinary-buildings-data/catalogue.json';

export interface Rewritten {id: string; file: string; triangles: number}
interface Entry {id?: string; modelUrl: string; triangles: number; bytes: number; hash?: string; sha256?: string}

/** The rows with the new size, triangle count and hashes; nothing else in them changes. */
export function describe<T extends Entry>(entry: T, bytes: Uint8Array, triangles: number): T {
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  return {...entry, triangles, bytes: bytes.length, ...(entry.hash !== undefined ? {hash: sha256} : {}), ...(entry.sha256 !== undefined ? {sha256} : {})};
}

export function updateRecords(rewritten: Rewritten[]): void {
  const read = (file: string) => { const text = fs.readFileSync(at(file), 'utf8'), json = JSON.parse(text); return {json, indent: [2, 1, 0].find(n => `${JSON.stringify(json, null, n)}\n` === text) ?? 2}; };
  const manifest = read(MANIFEST), versions = read(VERSIONS), catalogue = read(CATALOGUE);
  for (const {file, triangles} of rewritten) {
    const bytes = fs.readFileSync(file), name = path.basename(file);
    if (file.includes('ordinary-buildings')) {
      const rows: Entry[] = catalogue.json.models;
      rows.forEach((m, i) => { if (m.modelUrl.split('?')[0].endsWith(`/ordinary-buildings/${name}`)) rows[i] = describe(m, bytes, triangles); });
      continue;
    }
    const id = name.replace(/\.glb$/, '');
    if (manifest.json.models[id]) manifest.json.models[id] = describe(manifest.json.models[id], bytes, triangles);
    if (versions.json[id]) versions.json[id] = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
  }
  for (const [file, {json, indent}] of [[MANIFEST, manifest], [VERSIONS, versions], [CATALOGUE, catalogue]] as const) fs.writeFileSync(at(file), `${JSON.stringify(json, null, indent)}\n`);
  if (rewritten.some(r => !r.file.includes('ordinary-buildings'))) refreshModelDates(path.dirname(at(MANIFEST)));
}
