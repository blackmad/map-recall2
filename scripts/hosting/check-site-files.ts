// Will the site still go up? Cloudflare Pages refuses a deploy of more than 20,000 files, and says so only after a landing
// (2026-12-25: 20,943, and main's new work stayed off the live site). Counts what `public/` puts on the site, less what
// firebase.json keeps off it, plus what the build adds. Many small tiles belong in packs (src/canalRecall/parkedCars/tilePacks.ts).
//   npm run check:site-files
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { projectOf, type ModelProject, type ModelStage } from '../../src/canalRecall/modelHost.js';

const HOST_LIMIT = 20_000;
/** Files the build makes that are not in public/ (107 on 2026-12-25), with some to spare. */
const BUILT = 150;

interface Target { target: string; ignore?: string[] }
const site = (JSON.parse(readFileSync('firebase.json', 'utf8')) as { hosting: Target[] }).hosting.find(h => h.target === 'canalrecall');
const folders = (site?.ignore ?? []).filter(g => /^[^*]+\/\*\*$/.test(g)).map(g => g.slice(0, -2));
/** Kinds of file in one folder that stay off the site: `building-types/*.glb`. */
const kinds = (site?.ignore ?? []).filter(g => /^[^*]+\/\*\.\w+$/.test(g)).map(g => { const [dir, end] = g.split('*'); return (f: string) => f.startsWith(dir) && f.endsWith(end) && !f.slice(dir.length).includes('/'); });
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'public'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(f => f && existsSync(f));
const served = new Set(files.map(f => f.replace(/^public\/(canal-drive\/)?/, '')).filter(f => !folders.some(d => f.startsWith(d)) && !kinds.some(k => k(f))));
// The models' own projects (modelHost.ts). They stop at `limit`, before the host does; the site does so once it no longer holds them too.
const { stage, limit, projects } = JSON.parse(readFileSync('src/canalRecall/modelProjects.json', 'utf8')) as { stage: ModelStage; limit: number; projects: ModelProject[] };
const inProject = new Map<string, number>();
for (const f of [...served]) {
  const name = projectOf(f, projects)?.name;
  if (!name) continue;
  inProject.set(name, (inProject.get(name) ?? 0) + 1);
  if (stage === 'only') served.delete(f);
}
let full = false;
for (const [name, n] of inProject) {
  console.log(`${name}: ${n} models of the ${limit} we allow (the host takes ${HOST_LIMIT})`);
  if (n > limit) { full = true; console.error(`${name} is full: open a further project in src/canalRecall/modelProjects.json`); }
}
const LIMIT = stage === 'only' ? limit : HOST_LIMIT;
const total = served.size + BUILT, biggest = new Map<string, number>();
for (const f of served) { const k = f.split('/').slice(0, f.startsWith('data/extracts/') ? 4 : 2).join('/'); biggest.set(k, (biggest.get(k) ?? 0) + 1); }
console.log(`site files: about ${total} of ${LIMIT} ${LIMIT === HOST_LIMIT ? 'the host takes' : 'we allow'} (${LIMIT - total} to spare)`);
if (total > LIMIT) {
  console.error(`Too many files: the deploy would be refused. Largest folders:\n${[...biggest].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `  ${n}  ${k}`).join('\n')}`);
  process.exit(1);
}
if (full) process.exit(1);
