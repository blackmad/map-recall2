// The panorama-picker guard (lane r25-e). node --import tsx --test scripts/panoramas/check-picker.test.ts
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { check, loadAllow, scanSource } from './check-picker.ts';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

test('the repository: no file outside the shared picker lists panoramas or sorts captures unless allow-listed', () => {
  const r = check(ROOT, loadAllow(ROOT));
  assert.deepEqual(r.violations.map(v => `${v.file}:${v.line} ${v.rule}`), []);
  assert.deepEqual(r.stale, []);
});

test('flags list queries, API-chosen thumbnails, endpoint bases and date sorts', () => {
  const rules = (src: string) => scanSource('x.ts', src).map(f => f.rule);
  assert.deepEqual(rules("const u = `https://api.data.amsterdam.nl/panorama/panoramas/?near=${a},${b}&radius=30`;"), ['api']);
  assert.deepEqual(rules("fetch(`https://api.data.amsterdam.nl/panorama/thumbnail/?lat=${a}&lon=${b}&radius=25`)"), ['api']);
  assert.deepEqual(rules("const API = 'https://api.data.amsterdam.nl/panorama/panoramas/';"), ['api']);
  assert.deepEqual(rules("const panos = list;\npanos.sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)));"), ['sort']);
  assert.deepEqual(rules("const panos = r;\nranked.sort((a, b) => cost(a) - cost(b) || b.missionYear - a.missionYear);"), ['sort']);
  assert.deepEqual(rules("pano = 1\nallp.sort(key=lambda p:p['timestamp'],reverse=True)"), ['sort']);
});

test('does not flag a chosen capture, comments, unrelated sorts or the shared helpers', () => {
  const rules = (src: string) => scanSource('x.ts', src).map(f => f.rule);
  assert.deepEqual(rules("url: `https://api.data.amsterdam.nl/panorama/panoramas/${c.panoId}/`"), []);
  assert.deepEqual(rules("const t = `https://api.data.amsterdam.nl/panorama/thumbnail/${id}/?width=900&heading=${h}`;"), []);
  assert.deepEqual(rules(" *   https://api.data.amsterdam.nl/panorama/panoramas/?near=<lng,lat>&radius=<m>"), []);
  assert.deepEqual(rules("entries.sort((a, b) => b.timestamp - a.timestamp); // a feature cache"), []);
  assert.deepEqual(rules("const panos = orderRecencyFirst(list, { year: c => captureYear(c), quality: (a, b) => a.d - b.d });\npanos.sort((a, b) => a.d - b.d);"), []);
});

test('a stale allow-list entry fails', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pano-picker-'));
  fs.mkdirSync(path.join(dir, 'scripts'));
  fs.writeFileSync(path.join(dir, 'scripts', 'clean.ts'), "import { listPanosNear } from './panoramas/pick.ts';\n");
  fs.writeFileSync(path.join(dir, 'scripts', 'raw.ts'), "const u = 'https://api.data.amsterdam.nl/panorama/panoramas/?near=1,2';\n");
  const r = check(dir, { 'scripts/clean.ts': { rules: ['api'], why: 'was raw' }, 'scripts/gone.ts': { rules: ['api'], why: 'deleted' } });
  assert.deepEqual(r.violations.map(v => v.file), ['scripts/raw.ts']);
  assert.equal(r.stale.length, 2);
  fs.rmSync(dir, { recursive: true, force: true });
});
