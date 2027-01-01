// The live site's routing and cache lifetimes. From 13 to 25 December 2026 the site went out with neither: its rules had stood in
// firebase.json and left with the old host, and no check read what the build writes.
//   npm run test:stamps
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

interface Built { headers: Map<string, string[]>; redirects: string[]; site: string[]; models: string[]; modelHeaders: string }
function build(extra: string[] = [], stage = 'publish', limit = 18000): Built {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pages-site-')), src = path.join(dir, 'src'), out = path.join(dir, 'out');
  for (const f of ['index.html', 'ride.html', 'quiz/index.html', 'quiz/assets/a.js', 'js/engine.bundle.js', 'js/engine-h0123456789.bundle.js', 'css/enamel-h0123456789.css', 'models/valley.glb', ...extra]) {
    fs.mkdirSync(path.dirname(path.join(src, f)), { recursive: true });
    fs.writeFileSync(path.join(src, f), 'x');
  }
  const projects = path.join(dir, 'projects.json');
  fs.writeFileSync(projects, JSON.stringify({ stage, limit, projects: [{ name: 'the-models', folder: 'models/' }] }));
  execFileSync(process.execPath, ['scripts/hosting/build-pages-site.mjs', `--src=${src}`, `--out=${out}`, `--projects=${projects}`], { stdio: 'ignore' });
  const headers = new Map<string, string[]>();
  let at = '';
  for (const line of fs.readFileSync(path.join(out, '_headers'), 'utf8').split('\n')) {
    if (!line.trim()) continue;
    if (!line.startsWith(' ')) headers.set(at = line, headers.get(line) ?? []);
    else headers.get(at)!.push(line.trim());
  }
  const redirects = fs.readFileSync(path.join(out, '_redirects'), 'utf8').trim().split('\n');
  const list = (d: string): string[] => (fs.readdirSync(d, { recursive: true }) as string[]).filter(f => f.endsWith('.glb') || f.endsWith('.json')).sort();
  const site = list(out), models = list(`${out}-the-models`), modelHeaders = fs.readFileSync(path.join(`${out}-the-models`, '_headers'), 'utf8');
  fs.rmSync(dir, { recursive: true, force: true });
  return { headers, redirects, site, models, modelHeaders };
}

test('scripts and styles named after their content are kept for a year, plain names are not', () => {
  const { headers } = build();
  for (const p of ['/js/engine-h0123456789.bundle.js', '/css/enamel-h0123456789.css', '/quiz/assets/*']) assert.match(String(headers.get(p)), /max-age=31536000, immutable/, p);
  assert.equal([...headers.keys()].some(k => k === '/js/engine.bundle.js' || k === '/js/*'), false);
});

test('the phone test asks for a browser process of its own, so each of its rides starts with an empty one', () => {
  // A ride has no such header: going from one to the other changes the process. In one process WebKit starts the next ride with the last one's memory.
  const { headers } = build();
  assert.match(String(headers.get('/phone-test')), /Cross-Origin-Opener-Policy: same-origin/);
  assert.equal([...headers].some(([k, v]) => k.startsWith('/ride') && /Opener-Policy/.test(String(v))), false);
});

test('the home page has a process of its own too, so a second ride started there does not begin with the first one in memory', () => {
  // `-allow-popups`: a sign-in window opened from the page can still answer it.
  const { headers } = build();
  for (const p of ['/', '/index.html']) assert.deepEqual(headers.get(p), ['Cross-Origin-Opener-Policy: same-origin-allow-popups'], p);
});

test('models and map data are kept for minutes, and models go out compressed', () => {
  const { headers } = build();
  for (const p of ['/models/*', '/data/*', '/room-kit/*']) assert.match(String(headers.get(p)), /max-age=600/, p);
  assert.match(String(headers.get('/*.glb')), /x-protobuf/);
});

test('/progress and the quiz pages reach the quiz app, and its own files are served as files', () => {
  const { redirects } = build();
  assert.ok(redirects.includes('/progress /quiz/ 200'));
  assert.ok(redirects.indexOf('/quiz/assets/* /quiz/assets/:splat 200') < redirects.indexOf('/quiz/* /quiz/ 200') && redirects.includes('/quiz/assets/* /quiz/assets/:splat 200'));
});

test('never more header rules than the host reads', () => {
  const { headers } = build(Array.from({ length: 140 }, (_, i) => `js/x${i}-h0123456789.js`));
  assert.equal(headers.size, 100);
  assert.ok(headers.has('/*.glb') && headers.has('/models/*'));
});

const MODELS = ['models/covers.json', 'models/chunks/a.glb', 'bike.glb'];
test('the models go to their own project, compressed and open to the site; until the last stage the site keeps them', () => {
  for (const stage of ['publish', 'use']) {
    const b = build(MODELS, stage);
    assert.deepEqual(b.models, ['models/chunks/a.glb', 'models/valley.glb']);
    assert.deepEqual(b.site, ['bike.glb', 'models/chunks/a.glb', 'models/covers.json', 'models/valley.glb']);
    assert.match(b.modelHeaders, /Allow-Origin: \*[^]*\/\*\.glb\n  Content-Type: application\/x-protobuf/);
    assert.equal(b.redirects.some(r => r.includes('the-models')), false);
  }
});

test('in the last stage the site has no model and sends old addresses on, but its own lists stay', () => {
  const b = build(MODELS, 'only');
  assert.deepEqual(b.models, ['models/chunks/a.glb', 'models/valley.glb']);
  assert.deepEqual(b.site, ['bike.glb', 'models/covers.json']);
  const list = b.redirects.indexOf('/models/covers.json /models/covers.json 200'), rest = b.redirects.indexOf('/models/* https://the-models.pages.dev/models/:splat 302');
  assert.ok(list >= 0 && list < rest);
});

test('a project that is too full stops the build', () => { assert.throws(() => build(MODELS, 'only', 1)); });
