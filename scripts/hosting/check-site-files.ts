// Will the site still go up? Cloudflare Pages refuses a deploy of more than 20,000 files, and says so only after a landing
// (2026-12-25: 20,943, and main's new work stayed off the live site). Counts what `public/` puts on the site, less what
// firebase.json keeps off it, plus what the build adds. Many small tiles belong in packs (src/canalRecall/parkedCars/tilePacks.ts).
//   npm run check:site-files
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const LIMIT = 20_000;
/** Files the build makes that are not in public/ (107 on 2026-12-25), with some to spare. */
const BUILT = 150;

interface Target { target: string; ignore?: string[] }
const site = (JSON.parse(readFileSync('firebase.json', 'utf8')) as { hosting: Target[] }).hosting.find(h => h.target === 'canalrecall');
const folders = (site?.ignore ?? []).filter(g => /^[^*]+\/\*\*$/.test(g)).map(g => g.slice(0, -2));
/** Kinds of file in one folder that stay off the site: `building-types/*.glb`. */
const kinds = (site?.ignore ?? []).filter(g => /^[^*]+\/\*\.\w+$/.test(g)).map(g => { const [dir, end] = g.split('*'); return (f: string) => f.startsWith(dir) && f.endsWith(end) && !f.slice(dir.length).includes('/'); });
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', 'public'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0').filter(f => f && existsSync(f));
const served = new Set(files.map(f => f.replace(/^public\/(canal-drive\/)?/, '')).filter(f => !folders.some(d => f.startsWith(d)) && !kinds.some(k => k(f))));
const total = served.size + BUILT, biggest = new Map<string, number>();
for (const f of served) { const k = f.split('/').slice(0, f.startsWith('data/extracts/') ? 4 : 2).join('/'); biggest.set(k, (biggest.get(k) ?? 0) + 1); }
console.log(`site files: about ${total} of ${LIMIT} the host takes (${LIMIT - total} to spare)`);
if (total > LIMIT) {
  console.error(`Too many files: the deploy would be refused. Largest folders:\n${[...biggest].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => `  ${n}  ${k}`).join('\n')}`);
  process.exit(1);
}
