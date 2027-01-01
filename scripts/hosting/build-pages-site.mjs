// Cloudflare Pages output for rideamsterdam.nl, derived from the Firebase build.
//   node scripts/hosting/build-pages-site.mjs [--src=dist-canalrecall] [--out=dist-pages]
// Also writes `<out>-<project>/` for each project of src/canalRecall/modelProjects.json: the building models, deployed first.
// Clones the assembled Firebase site (copy-on-write where the filesystem allows), drops
// the files firebase.json's `ignore` keeps off Hosting, and writes `_redirects` and
// `_headers` from pages-rules.json beside this file.
//
// Pages differences handled here:
// - Pages serves `/ride` from `ride.html` by itself and 308s `/ride.html` to `/ride`, so a
//   rewrite onto an `.html` file is written as the extensionless path.
// - Pages 308s `/quiz/index.html` to `/quiz/`, so rewrites onto an index file target the
//   directory instead.
// - Firebase `**` globs become a trailing `*` splat; Pages allows one splat per rule.
// - Pages has no ignore list: ignored files are deleted from the output instead.
// - Cloudflare compresses by Content-Type, and `model/gltf-binary` is not on its list, so models would go out at
//   full size (gzip takes about 60 % off them). They are labelled with a binary type that is on the list; the
//   game's loader reads the bytes and never the type.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const arg = (name, fallback) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const src = arg('src', 'dist-canalrecall');
const out = arg('out', 'dist-pages');
const MAX_FILES = 20000;
const MAX_HEADER_RULES = 100;
const MAX_FILE_BYTES = 25 * 1024 * 1024;

const target = JSON.parse(fs.readFileSync('firebase.json', 'utf8')).hosting.find((h) => h.target === 'canalrecall');
if (!target) throw new Error('firebase.json has no canalrecall hosting target');
// Routing and cache lifetimes: pages-rules.json (firebase.json now only redirects the old host and lists what stays off the site).
const rules = JSON.parse(fs.readFileSync(new URL('./pages-rules.json', import.meta.url), 'utf8'));
if (!fs.existsSync(path.join(src, 'index.html'))) throw new Error(`${src}/index.html missing: run the site build and assemble-canalrecall-site first`);

fs.rmSync(out, { recursive: true, force: true });
// macOS: clonefile; Linux CI: reflink when available, else a plain copy.
const cpArgs = process.platform === 'darwin' ? ['-cR'] : ['-R', '--reflink=auto'];
execFileSync('cp', [...cpArgs, src, out]);

// Firebase ignore globs → RegExp over the output-relative path.
const globToRegExp = (glob) => {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      re += glob[i + 2] === '/' ? '(?:.*/)?' : '.*';
      i += glob[i + 2] === '/' ? 2 : 1;
    } else if (c === '*') re += '[^/]*';
    else re += /[.+?^${}()|[\]\\]/.test(c) ? `\\${c}` : c;
  }
  return new RegExp(`^${re}$`);
};
const ignore = (target.ignore ?? []).map(globToRegExp);
const files = [];
let removed = 0;
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(out, full);
    if (entry.isDirectory()) {
      if (ignore.some((re) => re.test(rel) || re.test(`${rel}/x`))) {
        fs.rmSync(full, { recursive: true, force: true });
        removed++;
      } else walk(full);
    } else if (ignore.some((re) => re.test(rel))) {
      fs.rmSync(full);
      removed++;
    } else files.push(rel);
  }
};
walk(out);

// The models' own projects (src/canalRecall/modelHost.ts): their files go to `<out>-<project>/`, each a deploy of its own.
const { stage, projects, limit: MODEL_LIMIT } = JSON.parse(fs.readFileSync(arg('projects', 'src/canalRecall/modelProjects.json'), 'utf8'));
const held = new Map(projects.map((p) => [p, []]));
for (const rel of files) {
  const posix = rel.split(path.sep).join('/');
  const project = posix.endsWith('.glb') && projects.find((p) => posix.startsWith(p.folder));
  if (project) held.get(project).push(rel);
}
for (const [{ name }, models] of held) {
  const dir = `${out}-${name}`;
  fs.rmSync(dir, { recursive: true, force: true });
  if (models.length > MODEL_LIMIT) throw new Error(`${name} would hold ${models.length} files, more than ${MODEL_LIMIT}: open a further project in modelProjects.json`);
  for (const rel of models) {
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    // A moved file, or a second name for the same bytes: 800 MB are not written twice.
    (stage === 'only' ? fs.renameSync : fs.linkSync)(path.join(out, rel), path.join(dir, rel));
  }
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, '_headers'), '/*\n  Access-Control-Allow-Origin: *\n  X-Robots-Tag: noindex\n  Cache-Control: public, max-age=600\n/*.glb\n  Content-Type: application/x-protobuf\n');
  fs.writeFileSync(path.join(dir, '404.html'), '<!doctype html><title>Not found</title>\n');
  // Says which release the project holds.
  if (fs.existsSync(path.join(out, 'deployment.json'))) fs.copyFileSync(path.join(out, 'deployment.json'), path.join(dir, 'deployment.json'));
  console.log(`${dir}: ${models.length} models`);
}
if (stage === 'only') {
  const moved = new Set([...held.values()].flat());
  files.splice(0, files.length, ...files.filter((rel) => !moved.has(rel)));
}

const splat = (source) => source.replace(/\/\*\*$/, '/*');
const pagesDestination = (destination) =>
  destination.replace(/\/index\.html$/, '/').replace(/^(\/.+)\.html$/, '$1');

const redirects = [];
for (const r of rules.redirects) {
  // Firebase `regex` redirects (e.g. redirecting the legacy .web.app host to rideamsterdam.nl)
  // have no `source` glob and do not belong in Pages' own `_redirects`.
  if (!r.source) continue;
  redirects.push(`${splat(r.source)} ${r.destination} ${r.type ?? 301}`);
}
// A model asked at its old address (a tool page, a page opened before the release) is sent on. Rules come before files, so what
// stays in such a folder is passed through first.
if (stage === 'only') {
  for (const { folder } of projects) for (const rel of files) {
    const p = `/${rel.split(path.sep).join('/')}`;
    if (p.startsWith(`/${folder}`) && !redirects.includes(`${p} ${p} 200`)) redirects.push(`${p} ${p} 200`);
  }
  for (const { name, folder } of projects) redirects.push(`/${folder}* https://${name}.pages.dev/${folder}:splat 302`);
}
for (const r of rules.rewrites) {
  const destination = pagesDestination(r.destination);
  // `/ride` → `ride.html` is Pages' own behaviour; a rule onto itself would loop.
  if (destination === r.source) continue;
  const source = splat(r.source);
  // Pages applies `_redirects` before static files, so a catch-all like `/quiz/*` would
  // also swallow `/quiz/assets/x.js`. Firebase serves existing files first; restore that
  // by passing every real entry of the catch-all's directory through to itself first.
  const dir = source.endsWith('/*') ? source.slice(1, -2) : null;
  if (dir && fs.existsSync(path.join(out, dir))) {
    for (const entry of fs.readdirSync(path.join(out, dir), { withFileTypes: true })) {
      if (entry.name === 'index.html') continue;
      const p = `/${dir}/${entry.name}`;
      redirects.push(entry.isDirectory() ? `${p}/* ${p}/:splat 200` : `${p} ${p} 200`);
    }
  }
  redirects.push(`${source} ${destination} 200`);
}
fs.writeFileSync(path.join(out, '_redirects'), `${redirects.join('\n')}\n`);

// Without a top-level 404.html Pages treats the site as a single-page app and answers every
// missing path with the landing page and a 200; Firebase answers 404, and the game relies on
// that for optional data files.
if (!fs.existsSync(path.join(out, '404.html'))) {
  fs.writeFileSync(path.join(out, '404.html'), '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found · Ride Amsterdam</title><body style="font-family:system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem"><h1>Not found</h1><p>That page is not here. <a href="/">Ride Amsterdam home</a></p></body>\n');
}

// Pages serves `x.html` at `/x` (and `/quiz/index.html` at `/quiz/`), so an `.html` source also
// gets a block for the path the browser actually requests.
const headerSources = (source) => {
  const served = pagesDestination(source);
  return served === source ? [splat(source)] : [source, served];
};
// Firebase also takes `regex` header rules (the immutable hashed script names); `_headers` has no
// regex, so such a rule becomes one block per built file it matches.
const regexSources = (h) => {
  const re = new RegExp(h.regex);
  return files.map((rel) => `/${rel.split(path.sep).join('/')}`).filter((p) => re.test(p));
};
const headerBlocks = rules.headers.flatMap((h) => (h.regex ? regexSources(h) : headerSources(h.source)).map((source) =>
  [source, ...h.headers.map(({ key, value }) => `  ${key}: ${value}`)].join('\n')));
headerBlocks.unshift('/*.glb\n  Content-Type: application/x-protobuf');
// Pages reads 100 rules and drops the rest without failing. Scripts that would not fit keep the host's own rule (ask again every time).
if (headerBlocks.length > MAX_HEADER_RULES) console.warn(`::warning::${headerBlocks.length} header rules; the host takes ${MAX_HEADER_RULES}, the last ${headerBlocks.length - MAX_HEADER_RULES} scripts stay uncached`);
headerBlocks.length = Math.min(headerBlocks.length, MAX_HEADER_RULES);
fs.writeFileSync(path.join(out, '_headers'), `${headerBlocks.join('\n')}\n`);

const tooBig = files.filter((rel) => fs.statSync(path.join(out, rel)).size > MAX_FILE_BYTES);
console.log(`${out}: ${files.length} files (${removed} ignored paths removed), ${redirects.length} redirect rules, ${headerBlocks.length} header rules`);
if (files.length > MAX_FILES) throw new Error(`Pages allows ${MAX_FILES} files per deployment; ${files.length} would be uploaded`);
if (tooBig.length) throw new Error(`Pages caps files at 25 MiB: ${tooBig.join(', ')}`);
