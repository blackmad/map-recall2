// What a rider sees of a cell before its full ground is built: the roads-first stand-in (roadsFirst.ts) over the overview,
// whose flat land and water lie 12 m below z = 0 at street zoom (engine/overviewLayer.ts OVERVIEW_STREET_Z).
// David, 2026-12-23: "look at all that blue water poking through the ground" (Prins Hendrikkade, while loading).
//
//   npm run check:loading-ground                 every cell, 4 processes, against check-loading-ground.known.json
//   … -- --cells=0_0,-1_0   … -- --update        writes the counts that fell (all of them, when there is no list yet)
//
// Per cell, on points 5 m apart, in m2:
//   wetLand   dry land where water shows: the stand-in draws water there, or nothing, and the line of sight of a camera
//             looking 45 degrees down (the mean of eight directions) goes on to the overview's water;
//   dryWater  water with the stand-in's land over it. Points within 3 m of a shore are left out of both.
// `ms` is the time to build the stand-in. It may not pass MAX_BUILD_MS: a phone has one ground worker for everything.
import { fork } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { FAR_COLOURS } from '../../src/canalRecall/ownGround/farRing.ts';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildRoadsStandIn } from '../../src/canalRecall/ownGround/roadsFirst.ts';
import { bandedInPolygon } from '../../src/canalRecall/ownGround/water.ts';

const ROOT = 'public/data/extracts/amsterdam', KNOWN = fileURLToPath(new URL('./check-loading-ground.known.json', import.meta.url));
const STEP = 5, SHORE_M = 3, OVERVIEW_Z = -12, MAX_BUILD_MS = 400;
interface Count { wetLand: number; dryWater: number; ms: number; triangles: number }
type Known = { note: string; cells: Record<string, { wetLand: number; dryWater: number }> };
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), has = (n: string) => process.argv.includes(`--${n}`);

const read = async (path: string): Promise<Uint8Array> => { const b = readFileSync(join(ROOT, path)); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

async function measure(store: GroundStore, key: string): Promise<Count | null> {
  const input = await store.standInInput(key);
  if (!input) return null;
  const t0 = performance.now(), built = buildRoadsStandIn(input), ms = Math.round(performance.now() - t0);
  const [x0, y0, x1, y1] = input.rect, w = Math.floor((x1 - x0) / STEP), h = Math.floor((y1 - y0) / STEP);
  const top = new Float32Array(w * h).fill(-Infinity), kind = new Uint8Array(w * h); // 0 nothing, 1 water, 2 land or green, 3 a street or rail
  const same = (a: ArrayLike<number>, i: number, c: readonly number[]) => Math.abs(a[i] - c[0]) + Math.abs(a[i + 1] - c[1]) + Math.abs(a[i + 2] - c[2]) < 1e-3;
  for (const { mesh: { positions: p, indices: t, colors: c } } of built.parts) for (let i = 0; i < t.length; i += 3) {
    const [a, b, d] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], area = (p[b] - p[a]) * (p[d + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[d] - p[a]);
    if (Math.abs(area) < 1e-6) continue;
    const k = !c ? 3 : same(c, a, FAR_COLOURS.water) ? 1 : same(c, a, FAR_COLOURS.land) || same(c, a, FAR_COLOURS.park) || same(c, a, FAR_COLOURS.wood) ? 2 : 3;
    const xs = [p[a], p[b], p[d]], ys = [p[a + 1], p[b + 1], p[d + 1]];
    for (let j = Math.max(0, Math.ceil((Math.min(...ys) - y0) / STEP - 0.5)); j < h && y0 + (j + 0.5) * STEP <= Math.max(...ys); j++)
      for (let n = Math.max(0, Math.ceil((Math.min(...xs) - x0) / STEP - 0.5)); n < w && x0 + (n + 0.5) * STEP <= Math.max(...xs); n++) {
        const x = x0 + (n + 0.5) * STEP, y = y0 + (j + 0.5) * STEP;
        const u = ((x - p[a]) * (p[d + 1] - p[a + 1]) - (y - p[a + 1]) * (p[d] - p[a])) / area, v = ((p[b] - p[a]) * (y - p[a + 1]) - (p[b + 1] - p[a + 1]) * (x - p[a])) / area;
        if (u < -1e-9 || v < -1e-9 || u + v > 1 + 1e-9) continue;
        const z = p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[d + 2] - p[a + 2]);
        if (z > top[j * w + n]) { top[j * w + n] = z; kind[j * w + n] = k; }
      }
  }
  const tests = (input.cells[0].water?.polygons ?? []).map(q => bandedInPolygon(q)), wet = (x: number, y: number) => tests.some(f => f(x, y));
  const ring = Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)] as const);
  let wetLand = 0, dryWater = 0;
  if (tests.length) for (let j = 0; j < h; j++) for (let n = 0; n < w; n++) {
    const x = x0 + (n + 0.5) * STEP, y = y0 + (j + 0.5) * STEP, k = kind[j * w + n], inWater = wet(x, y);
    if (k === 3 || (inWater ? k !== 2 : k === 2) || ring.some(([c, s]) => wet(x + c * SHORE_M, y + s * SHORE_M) !== inWater)) continue;
    if (inWater) dryWater += STEP * STEP;
    else if (k === 1) wetLand += STEP * STEP;
    else { const off = input.ground!(x, y) - OVERVIEW_Z; wetLand += STEP * STEP * ring.filter(([c, s]) => wet(x + c * off, y + s * off)).length / 8; }
  }
  return { wetLand: Math.round(wetLand), dryWater: Math.round(dryWater), ms, triangles: built.stats.triangles };
}

if (process.send) {
  const store = new GroundStore(read, { parks: true, roads: true, rails: true }), ready = store.init();
  process.on('message', (key: string) => { if (!key) process.exit(0); void ready.then(() => measure(store, key)).then(c => process.send!([key, c]), e => { console.error(key, e); process.exit(1); }); });
} else {
  const cells = arg('cells')?.split(',') ?? (JSON.parse(readFileSync(`${ROOT}/roads-v1/cells.json`, 'utf8')) as { cells: string[] }).cells, queue = [...cells], counts: Record<string, Count> = {};
  await Promise.all(Array.from({ length: Math.min(Number(arg('jobs') ?? 4), queue.length) }, () => new Promise<void>((done, fail) => {
    const child = fork(fileURLToPath(import.meta.url), [], { execArgv: ['--import', 'tsx'] }), next = () => { child.send(queue.shift() ?? ''); };
    child.on('message', (m: [string, Count | null]) => { if (m[1]) counts[m[0]] = m[1]; next(); });
    child.on('exit', code => (code ? fail(new Error('a cell could not be measured')) : done())); next();
  })));
  const all = Object.values(counts), sum = (f: (c: Count) => number) => all.reduce((s, c) => s + f(c), 0), times = all.map(c => c.ms).sort((a, b) => a - b);
  console.log(`${all.length} cells: ${sum(c => c.wetLand)} m2 of land shows water in ${all.filter(c => c.wetLand).length} cells, ${sum(c => c.dryWater)} m2 of water under land | build ms median ${times[times.length >> 1]}, 95 % ${times[Math.floor(times.length * 0.95)]}, most ${times[times.length - 1]} | ${Math.round(sum(c => c.triangles) / all.length)} triangles a cell`);
  if (cells.length < 12) console.log(counts);
  const known: Known = existsSync(KNOWN) ? JSON.parse(readFileSync(KNOWN, 'utf8')) as Known : { note: 'Per cell, m2: land where water shows while the full ground is still being built, and water with land over it (check-loading-ground.ts). May only fall.', cells: {} };
  const worse: string[] = [];
  for (const [key, c] of Object.entries(counts)) for (const what of ['wetLand', 'dryWater'] as const) {
    const cap = known.cells[key]?.[what] ?? (Object.keys(known.cells).length ? 0 : Infinity);
    if (c[what] > cap) worse.push(`${key}: ${what} ${c[what]} m2, was ${cap}`);
  }
  if (times[Math.floor(times.length * 0.95)] > MAX_BUILD_MS) worse.push(`a stand-in takes ${times[Math.floor(times.length * 0.95)]} ms to build (95 %), at most ${MAX_BUILD_MS}`);
  if (has('update')) {
    for (const [key, c] of Object.entries(counts)) { const k = known.cells[key] ?? c; known.cells[key] = { wetLand: Math.min(k.wetLand, c.wetLand), dryWater: Math.min(k.dryWater, c.dryWater) }; }
    writeFileSync(KNOWN, `${JSON.stringify({ note: known.note }, null, 1).replace(/\n}$/, '')},\n "cells": {\n${Object.entries(known.cells).filter(([, c]) => c.wetLand || c.dryWater).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, c]) => `  "${k}": ${JSON.stringify(c)}`).join(',\n')}\n }\n}\n`);
  }
  if (worse.length) { console.error(`check:loading-ground FAILED\n${worse.join('\n')}`); process.exit(1); }
}
