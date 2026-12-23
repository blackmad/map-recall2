import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { judge, placesOf } from './known.ts';
import { parseArgs, parsePose, poseOfNote, posesFromJson } from './options.ts';
import { findHoles, holesNote, rowBelowHorizon } from './holes.ts';
import { horizontalFov } from './photo.ts';
import { randomPoses } from './random.ts';
import { changedShare } from './ride.ts';
import { changedFiles, fileAt, resolveRef, serveSite } from './site.ts';

const none = (): unknown => { throw new Error('no file expected'); };

test('--at takes the live link order, an optional name, and turns the heading into 0..360', () => {
  assert.deepEqual(parsePose('dam:52.373,4.893,-90'), { name: 'dam', lat: 52.373, lng: 4.893, heading: 270 });
  assert.equal(parsePose('52.373,4.893,90').name, '52.37300_4.89300_90');
  assert.throws(() => parsePose('4.893,52.373,90'), /latitude comes first/);
  assert.throws(() => parsePose('52.373,4.893'), /expected lat,lng,heading/);
  assert.throws(() => parsePose('52.373,4.893,'), /expected lat,lng,heading/);
});

test('defaults: both devices, the bike, no before; --before alone means where the branch left main', () => {
  const o = parseArgs(['--at', '52.373,4.893,90'], none);
  assert.deepEqual([o.devices, o.boat, o.before, o.cam], [['desktop', 'phone'], false, null, 'fps']);
  assert.equal(parseArgs(['--before', '--at', '52.373,4.893,90'], none).before, 'auto');
  assert.equal(parseArgs(['--at', '52.373,4.893,90', '--before', 'main~2'], none).before, 'main~2');
  assert.throws(() => parseArgs([], none), /nothing to shoot/);
  assert.throws(() => parseArgs(['--at', '52.373,4.893,90', '--wat'], none), /unknown option/);
});

test('a ride A, B, A keeps three pictures; the random rides\' own pose files read as they are', () => {
  const o = parseArgs(['--at', 'a:52.37,4.89,0', '--at', 'b:52.38,4.89,0', '--at', 'a:52.37,4.89,0'], none);
  assert.deepEqual(o.poses.map(p => p.name), ['a', 'b', 'a-2']);
  assert.deepEqual(posesFromJson([{ n: '01-Dam', lat: 52.37, lng: 4.89, bearing: 45 }]), [{ name: '01-Dam', lat: 52.37, lng: 4.89, heading: 45 }]);
});

test('a note\'s pose: the rider stood off the camera centre, looking along the player angle', () => {
  const p = poseOfNote('abc', { mapCenter: { lat: 52.37, lng: 4.89 }, camera: { x: 100, y: 100 }, player: { x: 130, y: 70, angle: 0 }, world: { pitch: 80 } });
  assert.equal(p.heading, 90); // game angle 0 is east
  assert.equal(p.cam, 'fps');
  assert.ok(Math.abs((p.lat - 52.37) * 111_320 - 10) < 0.01); // 30 px up at 3 px a metre is 10 m north
  assert.ok(p.lng > 4.89);
});

test('two shots agree only when nearly every pixel does', () => {
  const a = new Uint8Array(1000).fill(100), b = a.slice();
  assert.equal(changedShare(a, b), 0);
  b.fill(200, 0, 50);
  assert.equal(changedShare(a, b), 0.05);
  assert.equal(changedShare(a, new Uint8Array(10)), 1);
  assert.ok(Math.abs(horizontalFov(65, 1440, 900) - 91.1) < 0.2);
});

test('the before site serves the old bytes of changed files, 404 for new ones, and the rest from disk', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'frame-site-'));
  const git = (...args: string[]): void => { execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: root, stdio: 'ignore' }); };
  const write = (rel: string, text: string): void => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
  try {
    git('init');
    write('public/a.js', 'old'); write('public/same.json', '{}'); write('public/gone.js', 'gone');
    git('add', '.'); git('commit', '-m', 'one', '--no-verify');
    write('public/a.js', 'new'); write('public/new.js', 'new'); fs.rmSync(path.join(root, 'public/gone.js'));
    const sha = resolveRef(root, 'HEAD'), changed = changedFiles(root, sha, ['public']);
    assert.deepEqual(changed, ['public/a.js', 'public/gone.js', 'public/new.js']);
    const site = await serveSite(root, new Map(changed.map(f => [f, fileAt(root, sha, f)])));
    try {
      const get = async (p: string): Promise<string> => { const r = await fetch(site.url + p); const text = await r.text(); return r.ok ? text : String(r.status); };
      assert.deepEqual(await Promise.all(['/a.js?v=2', '/same.json', '/gone.js', '/new.js', '/..%2f..%2fetc/passwd'].map(get)), ['old', '{}', 'gone', '404', '404']);
    } finally { site.close(); }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('sky below the horizon is a hole; sky above it, a speck and pink walls are not', () => {
  const w = 400, h = 300, rgb = new Uint8Array(w * h * 3).fill(120);
  const fill = (x0: number, y0: number, x1: number, y1: number, c: number[]): void => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) rgb.set(c, (y * w + x) * 3); };
  const mark = [255, 0, 255];
  fill(0, 0, w, 140, mark);
  assert.equal(findHoles(rgb, w, h, 150).count, 0);
  fill(10, 200, 12, 202, mark); // 4 pixels, under the 6 that count here
  fill(300, 200, 340, 240, [230, 90, 200]);
  assert.equal(holesNote(findHoles(rgb, w, h, 150)), null);
  for (let k = 0; k < 60; k++) fill(100 + k, 180 + k, 102 + k, 181 + k, mark); // a thin slanting gap is one piece
  const found = findHoles(rgb, w, h, 150);
  assert.equal(found.count, 1);
  assert.deepEqual([found.biggest!.x, found.biggest!.y], [0.25, 0.6]);
  assert.match(holesNote(found)!, /1 place, 0.10 % .* 25 % from the left, 60 % from the top/);
});

test('the row where holes start follows the camera: level looks at the middle, looking down raises it', () => {
  assert.equal(rowBelowHorizon(900, 90, 60, 0), 450);
  assert.ok(rowBelowHorizon(900, 90, 60) > 450);
  assert.ok(rowBelowHorizon(900, 80, 60) < 450);
  assert.equal(rowBelowHorizon(900, 20, 60), 0);
});

test('a random ride: one street a grid cell, no bridges, the same places for the same seed', () => {
  const street = (lat: number, lng: number, extra = {}) => ({ name: 'Straat', highway: 'residential', path: [[lat, lng], [lat + 0.0005, lng]] as [number, number][], ...extra });
  const ways = [52.355, 52.365, 52.375].flatMap(lat => Array.from({ length: 30 }, (_, i) => street(lat, 4.897 + i * 1e-5)));
  const bridges = Array.from({ length: 30 }, () => street(52.385, 4.897, { bridge: true }));
  const ride = randomPoses([...ways, ...bridges], 10, 7);
  assert.equal(ride.length, 3);
  assert.equal(new Set(ride.map(p => Math.floor(p.lat * 100))).size, 3);
  assert.ok(ride.every(p => p.lat < 52.38 && p.heading === 0));
  assert.deepEqual(randomPoses(ways, 10, 7), randomPoses(ways, 10, 7));
  assert.deepEqual([parseArgs(['--random', '5', '--seed', '9'], none).out, parseArgs(['--known', 'k.json'], none).out], ['artifacts/frames/random-9', 'artifacts/frames/see-through']);
});

test('a see-through place may only get better, and a mended one stays mended', () => {
  const known = { dyke: { at: [52.38, 5.0, 63] as [number, number, number], pct: 2.8 }, park: { at: [52.32, 4.96, 0] as [number, number, number], pct: 0 } };
  assert.deepEqual(placesOf(known).map(p => [p.name, p.heading]), [['dyke', 63], ['park', 0]]);
  assert.deepEqual(judge(known, { dyke: 2.44, park: 0.01 }).fails, []);
  assert.match(judge(known, { dyke: 3.84, park: 0 }).fails.join(), /^dyke: 3.84, was 2.8$/);
  assert.match(judge(known, { dyke: 2.8, park: 0.3 }).fails.join(), /^park: 0.3, was 0$/);
  const better = judge(known, { dyke: 0, park: 0 });
  assert.match(better.fails.join(), /^dyke: better/);
  assert.deepEqual(better.next.dyke, { at: [52.38, 5.0, 63], pct: 0 });
  assert.equal(judge(known, { dyke: 0, park: 0.3 }).next.park.pct, 0);
});
