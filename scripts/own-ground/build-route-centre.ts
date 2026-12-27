// Where the drawn route line has to step aside to lie in the middle of the surveyed street (src/canalRecall/routing/routeCentre.ts).
//
//   npx tsx scripts/own-ground/build-route-centre.ts [--check] [--street Quellijnstraat]
//
// Reads the routing streets and roads-v1; writes public/data/extracts/amsterdam/route-centre-v1. Run it after a new road
// extract. --check writes nothing and fails when more than STALE_MAX squares differ from what the survey says now. --street prints one street.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { fillRings, rasterOf } from '../../src/canalRecall/ownGround/groundSurvey.ts';
import { decodeRoadCell, type RoadCell, type RoadClass } from '../../src/canalRecall/ownGround/roadCells.ts';
import { ALONG_M, CENTRE_CELL_M as CELL_M, centreCell, encodeSteps, lackOfRoom, ROUTE_CENTRE_EXTRACT, sideSteps, type CentreStep, type Vec2 } from '../../src/canalRecall/routing/routeCentre.ts';

const ROOT = 'public/data/extracts/amsterdam', ROADS = `${ROOT}/roads-v1/cells-v3`, OUT = `${ROOT}/${ROUTE_CENTRE_EXTRACT}`;
/** Squares that may lag behind the survey: a road repair elsewhere moves a line by centimetres. */
const STALE_MAX = 10;
const PAD_M = 10, RES_M = 0.25;
const STREET: ReadonlySet<RoadClass> = new Set<RoadClass>(['carriage', 'driveway', 'pedestrian', 'square']);
/** Not ridden, or drawn as no street of their own. */
const LEFT_OUT = /^(motorway|trunk|busway|footway|steps|corridor)/;
const street = process.argv.includes('--street') ? process.argv[process.argv.indexOf('--street') + 1] : null, check = process.argv.includes('--check');

interface Way { name: string; highway: string; path: [number, number][] }
interface Sample { p: Vec2; u: Vec2; cycle: boolean; name: string; lack?: Float32Array }
/** The samples of each street, in order: how far the line steps aside depends on what comes before and after. */
const ways: Sample[][] = [];
const cells = new Map<string, Sample[]>();
for (const w of JSON.parse(readFileSync(`${ROOT}/streets-routing.json`, 'utf8')) as Way[]) {
  if (LEFT_OUT.test(w.highway) || (street && w.name !== street)) continue;
  const line = w.path.map(([lat, lng]) => toLocal(lng, lat));
  const own: Sample[] = []; ways.push(own);
  let next = ALONG_M / 2;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Vec2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (; next < l; next += ALONG_M) {
      const p: Vec2 = [a[0] + u[0] * next, a[1] + u[1] * next], key = centreCell(p), s: Sample = { p, u, cycle: w.highway === 'cycleway', name: w.name }, q = cells.get(key);
      own.push(s);
      if (q) q.push(s); else cells.set(key, [s]);
    }
    next -= l;
  }
}
const have = new Set(readdirSync(ROADS).map(f => f.split('.')[0])), made = new Map<string, CentreStep[]>(), by = new Map<string, number>();
let samples = 0;
for (const key of [...cells.keys()].sort()) {
  if (!have.has(key)) continue;
  const [i, j] = key.split('_').map(Number), r = rasterOf([i * CELL_M - PAD_M, j * CELL_M - PAD_M, (i + 1) * CELL_M + PAD_M, (j + 1) * CELL_M + PAD_M], RES_M);
  const car = new Uint8Array(r.w * r.h), bike = new Uint8Array(r.w * r.h);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const f = `${ROADS}/${i + a}_${j + b}.json.gz`;
    if (!existsSync(f)) continue;
    for (const s of decodeRoadCell(JSON.parse(gunzipSync(readFileSync(f)).toString()) as RoadCell).surfaces) {
      const c = STREET.has(s.c), y = c || s.c === 'cycle';
      if (y) fillRings(r, s.rings, k => { bike[k] = 1; if (c) car[k] = 1; });
    }
  }
  for (const s of cells.get(key)!) {
    const on = s.cycle ? bike : car;
    s.lack = lackOfRoom((x, y) => { const a = Math.floor((x - r.x0) / RES_M), b = Math.floor((y - r.y0) / RES_M); return a >= 0 && b >= 0 && a < r.w && b < r.h && on[b * r.w + a] === 1; }, s.p, s.u);
    samples++;
  }
}
let turns = 0;
for (const way of ways) {
  const known = way.filter(s => s.lack), aside = sideSteps(known.map(s => s.lack!));
  known.forEach((s, i) => {
    const d = aside[i];
    if (i && Math.abs(d - aside[i - 1]) > 1.5) turns++;
    if (street) { const [lng, lat] = fromLocal(...s.p); console.log(lat.toFixed(6), lng.toFixed(6), d); }
    if (!d) return;
    const key = centreCell(s.p), l = made.get(key), step: CentreStep = { at: s.p, by: [-s.u[1] * d, s.u[0] * d] };
    if (l) l.push(step); else made.set(key, [step]);
    by.set(s.name, (by.get(s.name) ?? 0) + ALONG_M);
  });
}
const all = [...made.values()].flat(), size = all.map(s => Math.hypot(...s.by));
console.log(JSON.stringify({ samples, steps: all.length, km: Math.round(all.length * ALONG_M / 100) / 10, over1m: size.filter(d => d > 1).length, over3m: size.filter(d => d > 3).length, turns, cells: made.size }));
if (!street) {
  console.log([...by].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([n, m]) => `${n || '(no name)'} ${m} m`).join(', '));
  const files = new Map([...made].map(([key, steps]) => [`${key}.json.gz`, JSON.stringify(encodeSteps(steps))])), index = JSON.stringify({ version: 1, cells: [...made.keys()] });
  const old = new Map(existsSync(`${OUT}/cells`) ? readdirSync(`${OUT}/cells`).map(f => [f, gunzipSync(readFileSync(`${OUT}/cells/${f}`)).toString()]) : []);
  const stale = [...new Set([...files.keys(), ...old.keys()])].filter(f => files.get(f) !== old.get(f));
  if (!check) {
    mkdirSync(`${OUT}/cells`, { recursive: true });
    for (const f of stale) { const text = files.get(f); if (text === undefined) rmSync(`${OUT}/cells/${f}`); else writeFileSync(`${OUT}/cells/${f}`, gzipSync(text, { level: 9 })); }
    writeFileSync(`${OUT}/index.json`, index);
  } else if (stale.length > STALE_MAX) { console.error(`route centre: ${stale.length} squares differ from what the survey says. Run: npx tsx scripts/own-ground/build-route-centre.ts`); process.exitCode = 1; }
}
