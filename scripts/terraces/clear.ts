// Takes the terrace units out of the way of doors (doors.ts) and off the steps, landings and decks of the placed models
// (src/canalRecall/terraces/clearModels.ts). A set slides to the nearest clear place inside its own permit; it goes only when
// there is none. Run after build.ts / build-fallback.ts, and again when models or fronts near a terrace change:
//   npm run terraces:doors && npm run terraces:clear        # -- [--check] [--list]; --check writes nothing and holds the counts of in-the-way.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { distToPolygonEdge, inPolygon, toLocal, type Polygon, type TerracesExtract, type UnitRow, type Vec2 } from '../../src/canalRecall/terraces/extract.ts';
import { deckOf, movedClear, onTriangles, standsOnModel, unitPoints } from '../../src/canalRecall/terraces/clearModels.ts';
import { blocksDoor, judgeInTheWay, type Door } from '../../src/canalRecall/terraces/doors.ts';
import { UNIT_SIZE } from '../../src/canalRecall/terraces/kit.ts';
import { PUBLISHED, STAGING, SurveyProbe } from './build.ts';
import { DOORS_FILE } from './doorsFile.ts';
import { lowParts, placedNear, readPlaced } from './placed.ts';

/** How far past its permit a set may stand when a model's deck lies beside it: models and permits differ by this much (m). */
const DECK_SPARE_M = 1.2;
const CELL = 10;

class Grid<T> {
  private cells = new Map<string, T[]>();
  add(x0: number, y0: number, x1: number, y1: number, v: T) { for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) { const k = `${i},${j}`; (this.cells.get(k) ?? this.cells.set(k, []).get(k)!).push(v); } }
  at(p: Vec2): T[] { return this.cells.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[1] / CELL)}`) ?? []; }
}

export interface ClearTerracesOptions {
  check?: boolean;
  list?: boolean;
  precomputed?: { doors: readonly Door[]; lowTriangles: readonly number[][] };
}

export async function clearTerraces(options: ClearTerracesOptions = {}): Promise<{ door: number; step: number }> {
  const check = options.check ?? process.argv.includes('--check');
  const list = options.list ?? process.argv.includes('--list');
  if (!options.precomputed && !existsSync(DOORS_FILE)) throw new Error(`${DOORS_FILE} is missing: run npm run terraces:doors first`);

  const doors = new Grid<Door>(), low = new Grid<number[]>(), probe = new SurveyProbe();
  const doorRows = options.precomputed ? options.precomputed.doors : (JSON.parse(readFileSync(DOORS_FILE, 'utf8')) as Door[]);
  for (const d of doorRows) { const r = (d.stepsM ?? 0) + 4; doors.add(d.x - r, d.y - r, d.x + r, d.y + r, d); }

  const files = [PUBLISHED, STAGING].flatMap(d => ['index.json', 'fallback.json'].map(f => `${d}/${f}`)).filter(existsSync);
  if (options.precomputed) {
    for (const t of options.precomputed.lowTriangles) low.add(Math.min(t[0], t[2], t[4]), Math.min(t[1], t[3], t[5]), Math.max(t[0], t[2], t[4]), Math.max(t[1], t[3], t[5]), t);
  } else {
    const anchors = files.filter(f => f.startsWith(PUBLISHED)).flatMap(f => (JSON.parse(readFileSync(f, 'utf8')) as TerracesExtract).terraces.filter(t => t.units.length).map(t => toLocal(t.lng, t.lat)));
    for (const s of placedNear(anchors)) { const doc = await readPlaced(s); if (doc) for (const t of lowParts(s, doc)) low.add(Math.min(t[0], t[2], t[4]), Math.min(t[1], t[3], t[5]), Math.max(t[0], t[2], t[4]), Math.max(t[1], t[3], t[5]), t); }
  }

  const found = { door: 0, step: 0 };
  for (const path of files) {
    const before = readFileSync(path, 'utf8'), extract = JSON.parse(before) as TerracesExtract, lines: string[] = [], n = { units: 0, door: 0, step: 0, moved: 0, lifted: 0, gone: 0, terraces: 0, emptied: 0 };
    for (const t of extract.terraces) {
      n.units += t.units.length;
      const at = toLocal(t.lng, t.lat), polys = (t.poly ?? []).map(p => p.map(r => r.map(([x, y]) => [x / 10, y / 10] as Vec2))) as Polygon[];
      const world = (r: UnitRow) => unitPoints(r, extract.models[r[0]]).map(p => [at[0] + p[0] / 10, at[1] + p[1] / 10] as Vec2);
      const doorOf = (r: UnitRow) => { const pts = world(r); return doors.at(pts[0]).find(d => blocksDoor(pts, d)); };
      // On a deck with all its points and drawn at that height (the row's seventh number) it stands where it belongs.
      const deck = (r: UnitRow) => { const pts = world(r); return deckOf(pts, low.at(pts[0])); };
      const onStep = (r: UnitRow) => !(r[6] && r[6] === deck(r)) && (!!r[6] || standsOnModel(r, extract.models[r[0]], p => { const q: Vec2 = [at[0] + p[0] / 10, at[1] + p[1] / 10]; return onTriangles(q, low.at(q)); }));
      const isParasol = (r: UnitRow) => extract.models[r[0]] === 'parasol', key = (r: UnitRow) => `${r[1]},${r[2]}`;
      // A parasol goes where its set goes: it stands on the same spot.
      const sets = new Set(t.units.filter(r => !isParasol(r)).map(key)), bad = new Map<UnitRow, Vec2>();
      // A whole set on a deck is lifted onto it, its parasol with it.
      const lifted = new Map<string, number>();
      if (!check) for (const r of t.units) if (!isParasol(r) && onStep(r) && !doorOf(r) && deck(r)) lifted.set(key(r), deck(r));
      if (lifted.size) { t.units = t.units.map(r => lifted.has(key(r)) ? [r[0], r[1], r[2], r[3], r[4] ?? 0, r[5] ?? 0, lifted.get(key(r))!] as UnitRow : r); n.lifted += lifted.size; }
      for (const r of t.units) {
        if (isParasol(r) && sets.has(key(r))) continue;
        const d = doorOf(r), a = r[3] * Math.PI / 180;
        if (d) { n.door++; bad.set(r, [-d.ny, d.nx]); } else if (onStep(r)) { n.step++; bad.set(r, [Math.cos(a), Math.sin(a)]); }
      }
      if (!bad.size) continue;
      probe.ensure(at);
      const kept = t.units.filter(r => !isParasol(r) && !bad.has(r)), to = new Map<string, UnitRow | null>();
      for (const [r, along] of bad) {
        const size = UNIT_SIZE[extract.models[r[0]] as keyof typeof UNIT_SIZE], apart = Math.min(size?.pitchX ?? 1.2, size?.pitchY ?? 1.2) * 9;
        const clearWithin = (spareM: number, ground: (q: UnitRow, pts: Vec2[]) => boolean) => (q: UnitRow) => {
          const pts = unitPoints(q, extract.models[q[0]]).map(p => [p[0] / 10, p[1] / 10] as Vec2);
          return pts.every(p => !polys.length || polys.some(poly => inPolygon(p, poly) || distToPolygonEdge(p, poly) <= spareM)) && kept.every(o => Math.hypot(o[1] - q[1], o[2] - q[2]) >= apart) && ground(q, pts) && !doorOf(q);
        };
        let next = !isParasol(r) ? movedClear(r, along, clearWithin(0.1, (q, pts) => pts.every(p => { const k = probe.probe([at[0] + p[0], at[1] + p[1]]); return k !== 'road' && k !== 'water' && (k === 'parking') === !!r[5]; }) && !onStep(q))) : null;
        // A permit on a raised square, half over the model's steps: the set goes up onto the square, a little past its permit.
        if (!next && !isParasol(r) && onStep(r)) {
          next = movedClear(r, along, clearWithin(DECK_SPARE_M, q => deck(q) > 0));
          if (next) { next = [next[0], next[1], next[2], next[3], next[4] ?? 0, next[5] ?? 0, deck(next)]; n.lifted++; }
        }
        if (next) { n.moved++; kept.push(next); } else n.gone++;
        to.set(key(r), next);
      }
      n.terraces++;
      const units = t.units.flatMap(r => { const next = to.get(key(r)); if (next === undefined || (!bad.has(r) && !isParasol(r))) return [r]; if (!next) return []; const q = [...r] as UnitRow; q[1] = next[1]; q[2] = next[2]; if (next[6]) { q[4] ??= 0; q[5] ??= 0; q[6] = next[6]; } return [q]; });
      if (!units.length) n.emptied++;
      lines.push(`  ${t.units.length} -> ${units.length}, ${bad.size} in the way: ${t.name} ${t.lat},${t.lng}`);
      t.units = units;
    }
    if (path.startsWith(PUBLISHED)) { found.door += n.door; found.step += n.step; }
    console.log(`${path}: ${JSON.stringify(n)}`);
    if (list) console.log(lines.join('\n'));
    if (!check && n.terraces + n.lifted) writeFileSync(path, JSON.stringify(extract) + (before.endsWith('\n') ? '\n' : ''));
  }
  if (check) {
    // Judged on what the game loads; the pins may only fall (check-doors.ts is the gate's entry).
    const pins = JSON.parse(readFileSync('scripts/terraces/in-the-way.json', 'utf8')) as typeof found, verdict = judgeInTheWay(found, pins);
    console.log(`${found.door} terrace pieces before a door (at most ${pins.door}), ${found.step} in a model's steps (at most ${pins.step})`);
    for (const line of verdict) console.error(line);
    if (verdict.length) process.exitCode = 1;
  }
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await clearTerraces();
}
