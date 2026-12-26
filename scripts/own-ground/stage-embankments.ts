// Plans src/canalRecall/ownGround/embankments.json: where the survey slopes down before a bridge over dry land and the embankment does not.
//   node --import tsx scripts/own-ground/stage-embankments.ts --at=<lng,lat>;<lng,lat>;... [--write]
//   --write replaces the planned strips; those laid by hand (id `hand…`) stay as they are.
//   … --stack [--jobs=10]: behind every end of the measured decks (stackDecks.ts), into stackDeckRamps.json; what embankments.json has stays there.
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { RoadIndex } from '../../src/canalRecall/ownGround/roadSurfaces.ts';
import type { RoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { BANK_MAX_M, withHandStrips, type Embankment } from '../../src/canalRecall/ownGround/embankment.ts';
import { fork } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { STACK_DECKS } from '../../src/canalRecall/ownGround/stackDecks.ts';

type V = [number, number];
interface Way { id: number; tags: Record<string, string>; g: V[] }
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
/** Stations along the road behind (m), how far back it looks, the rise that counts, the steepest "level", the widest strip each side, how far round a place it looks for bridge ends. */
const STEP_M = 2.5, BACK_M = 60, RISE_M = 0.8, LEVEL_GRADE = 0.05, SIDE_MAX_M = process.argv.includes('--stack') ? 16 : 9, NEAR_M = process.argv.includes('--stack') ? 6 : 45;
/** The bank stays this far from the middle of a road or path that runs below the strip. */
const CLEAR_M = 2.5;
/** A road or path with a point this near the strip's middle joins it: on the embankment, not below it. A strip narrower than MIN_WIDE_M in all is left out (it would stand as a ridge). */
const JOIN_M = 3, MIN_WIDE_M = 3;
/** The next bridge keeps this much; a strip starts this far behind a path that passes in front of it. */
const BRIDGE_CLEAR_M = 1.5, FRONT_M = 4;
/** `--stack`: beside the next carriageway's bridge a strip keeps its own road's half-width: two bridges side by side each took the other's ramp. */
const BRIDGE_ROOM_M = process.argv.includes('--stack') ? 5.5 : 0;
/** How far in front of and behind the mapped end of the bridge the surveyed deck's edge is looked for. */
const EDGE_M = [4, 9] as const, UNDER_DECK_M = 0.8, DECK_EDGE_M = 0.3, TIGHT_M = 0.9;
/** A further bridge up to this long and with no deck of its own in the game is passed on the way back (the survey climbs to the embankment under it), unless something runs below. */
const SHORT_BRIDGE_M = 30;
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const isBridge = (w: Way) => !!w.tags.bridge && w.tags.bridge !== 'no', kind = (w: Way) => /^(cycleway|footway|path|pedestrian|busway)$/.test(w.tags.highway) ? 'slow' : 'road';

/** Every end of a measured deck's way, a few processes at once. */
async function stack(): Promise<void> {
  const store = new GroundStore(read, {}); await store.init();
  const ids = new Set(STACK_DECKS.decks.map(d => Number(d.id.split('-')[0]))), at = new Map<string, V>(), seen = new Set<number>();
  for (const k of store.osmCells) for (const w of (await store.osmCell(k))?.ways ?? []) if (ids.has(w.id) && !seen.has(w.id)) { seen.add(w.id); for (const p of [w.g[0], w.g[w.g.length - 1]] as V[]) at.set(p.map(v => v.toFixed(5)).join(), p); }
  const cell = (p: V) => store.cellAt(...(toLocal(p[0], p[1]) as V)), list = [...at.values()].sort((a, b) => cell(a) < cell(b) ? -1 : cell(a) > cell(b) ? 1 : a[0] - b[0]), jobs = Number(arg('jobs') ?? 10), size = Math.ceil(list.length / jobs);
  const have = new Set((JSON.parse(readFileSync('src/canalRecall/ownGround/embankments.json', 'utf8')) as Embankment[]).map(s => s.id)), out = new Map<string, Embankment>();
  await Promise.all(Array.from({ length: jobs }, (_, i) => list.slice(i * size, (i + 1) * size)).filter(l => l.length).map(l => new Promise<void>((ok, no) => {
    const c = fork(fileURLToPath(import.meta.url), ['--stack', `--at=${l.map(p => p.join(',')).join(';')}`], { execArgv: ['--max-old-space-size=5000', '--import', 'tsx'], stdio: ['ignore', 'pipe', 'inherit', 'ipc'] });
    c.stdout!.on('data', d => { if (process.argv.includes('--why')) process.stdout.write(d as Buffer); });
    c.on('message', m => { for (const s of m as Embankment[]) if (!have.has(s.id)) out.set(s.id, s); }); c.on('exit', code => (code ? no(new Error(`exit ${code}`)) : ok()));
  })));
  writeFileSync('src/canalRecall/ownGround/stackDeckRamps.json', `[\n${[...out.values()].sort((a, b) => a.id < b.id ? -1 : 1).map(s => JSON.stringify(s)).join(',\n')}\n]\n`);
  console.log(`${list.length} ends, ${out.size} ramps`);
}

async function main(): Promise<void> {
  if (process.argv.includes('--stack') && !arg('at')) return stack();
  const store = new GroundStore(read, { parks: true, roads: true, rails: true, embankments: false, ...(process.argv.includes('--stack') ? {} : { stackDecks: false }) });
  await store.init();
  const relief = (x: number, y: number) => store.surface.relief(x, y), datum = JSON.parse(new TextDecoder().decode(await read('own-ground-v1/manifest.json').catch(() => new TextEncoder().encode('{}')))).sceneDatumNAP ?? (store as unknown as { relief: { sceneDatumNAP: number } }).relief.sceneDatumNAP;
  // Twice: the roads that get a strip of their own are known after the first pass, and are no roads below another's.
  let out = new Map<string, Embankment>(); const own = new Set<number>(), say = new Set<string>();
  for (const pass of [1, 2]) { if (pass === 2) { out = new Map(); say.clear(); }
  for (const at of arg('at')!.split(';').map(s => s.split(',').map(Number) as V)) {
    const [cx, cy] = toLocal(at[0], at[1]), cell = store.cellAt(cx, cy); await store.cellInput(cell, 0);
    const ways = new Map<number, Way>();
    for (const k of new Set([cell, ...GroundStore.neighbours(cell)])) { const o = await read(`own-ground-osm-v1/cells/${k}.json.gz`).then(b => JSON.parse(new TextDecoder().decode(b)) as { ways: Way[] }).catch(() => null); for (const w of o?.ways ?? []) if (w.tags.highway) ways.set(w.id, w); }
    // The bridges the game draws a deck for: never passed, they are bridges of their own.
    const decked = new Set(store.surface.decks.map(d => Number(/^OSM(\d+)(?:-\d+)?$/.exec(d.profile.id)?.[1] ?? 0)));
    const index = await RoadIndex.paced([null, ...await Promise.all(GroundStore.neighbours(cell).map(k => (store as unknown as { roadCell(k: string): Promise<RoadCell | null> }).roadCell(k)))], [cx - 130, cy - 130, cx + 130, cy + 130], async () => {}, false);
    const tracks = (await Promise.all(GroundStore.neighbours(cell).map(k => (store as unknown as { railCell(k: string): Promise<{ bridge?: boolean; points: V[] }[]> }).railCell(k).catch(() => [])))).flat().filter(t => !t.bridge).map(t => t.points);
    const local = (w: Way) => w.g.map(p => toLocal(p[0], p[1]) as V), all = [...ways.values()].map(w => ({ w, p: local(w) }));
    const next = (p: V, u: V, like: Way, used: Set<number>) => { let best: { c: number; w: Way; r: V[] } | null = null; for (const q of all) { if (used.has(q.w.id) || (isBridge(q.w) && (decked.has(q.w.id) || q.p.slice(1).reduce((s, b, i) => s + Math.hypot(b[0] - q.p[i][0], b[1] - q.p[i][1]), 0) > SHORT_BRIDGE_M)) || kind(q.w) !== kind(like)) continue; for (const r of [q.p, [...q.p].reverse()]) { if (Math.hypot(r[0][0] - p[0], r[0][1] - p[1]) > 1) continue; const d: V = [r[1][0] - r[0][0], r[1][1] - r[0][1]], c = (d[0] * u[0] + d[1] * u[1]) / (Math.hypot(...d) || 1); if (c > 0.8 && (!best || c > best.c)) best = { c, w: q.w, r }; } } return best; };
    for (const { w, p } of all) {
      if (!isBridge(w) || w.tags.highway === 'construction') continue;
      for (const r of [p, [...p].reverse()]) {
        const node = r[0]; if (Math.hypot(node[0] - cx, node[1] - cy) > NEAR_M) continue;
        // Another bridge goes on from here: no embankment between the two.
        if (process.argv.includes('--stack') && all.some(q => q.w !== w && isBridge(q.w) && decked.has(q.w.id) && [q.p[0], q.p[q.p.length - 1]].some(e => Math.hypot(e[0] - node[0], e[1] - node[1]) < 0.5))) continue;
        // The road behind the bridge, over as many ways as it takes.
        const line: V[] = [node], used = new Set([w.id]); let u: V = [node[0] - r[1][0], node[1] - r[1][1]], ul = Math.hypot(...u) || 1, len = 0; u = [u[0] / ul, u[1] / ul];
        while (len < BACK_M) { const n = next(line[line.length - 1], u, w, used); if (!n) break; used.add(n.w.id); for (let i = 1; i < n.r.length; i++) { const a = n.r[i - 1], b = n.r[i]; len += Math.hypot(b[0] - a[0], b[1] - a[1]); line.push(b); } const a = n.r[n.r.length - 2], b = n.r[n.r.length - 1]; ul = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; u = [(b[0] - a[0]) / ul, (b[1] - a[1]) / ul]; }
        const st: V[] = []; for (let i = 0, left = 0; i + 1 < line.length && st.length * STEP_M <= BACK_M; i++) { const a = line[i], b = line[i + 1], m = Math.hypot(b[0] - a[0], b[1] - a[1]); while (left <= m && st.length * STEP_M <= BACK_M) { st.push([a[0] + (b[0] - a[0]) * left / m, a[1] + (b[1] - a[1]) * left / m]); left += STEP_M; } left -= m; }
        const z = st.map(q => relief(q[0], q[1])), run = 4;
        let j = -1; for (let i = 1; i + run < z.length; i++) if (Math.abs(z[i + run] - z[i]) <= LEVEL_GRADE * run * STEP_M && Math.abs(z[i + 1] - z[i]) <= LEVEL_GRADE * STEP_M * 1.5 && z[i] >= Math.max(...z.slice(0, i)) - 0.1) { j = i; break; }
        const name = `${w.id}@${fromLocal(node[0], node[1]).map(v => v.toFixed(5)).join(',')}`;
        if (j < 0 || z[j] - Math.min(z[0], z[1], z[2]) < RISE_M) { if (Math.max(...z, -99) - (z[2] ?? 99) > RISE_M) say.add(`no level found  ${name} ${w.tags.highway} ${w.tags.name ?? ''}: ${z.map(v => v.toFixed(1)).join(' ')}`); continue; }
        const g = Math.max(-LEVEL_GRADE, Math.min(LEVEL_GRADE, (z[j + run] - z[j]) / (run * STEP_M))), a = st[j], b = st[j - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        // The level width where the survey is level; `l` is the left of the line from the bridge back.
        const n: V = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], side = (f: 1 | -1) => { let d = 0; while (d < SIDE_MAX_M && Math.abs(relief(a[0] + n[0] * f * (d + 1), a[1] + n[1] * f * (d + 1)) - z[j]) < 0.5) d++; return d; };
        // Another road or track through the strip that is no part of this road: the strip stops short of it.
        const cross = [...all.filter(q => q.w !== w && !used.has(q.w.id) && !isBridge(q.w)), ...tracks.map(p => ({ p }))].some(q => q.p.some((e, i) => i > 0 && st.slice(0, j).some((s, k) => k > 0 && (() => { const o = st[k - 1], d = (s[0] - o[0]) * (e[1] - q.p[i - 1][1]) - (s[1] - o[1]) * (e[0] - q.p[i - 1][0]); if (Math.abs(d) < 1e-9) return false; const t = ((q.p[i - 1][0] - o[0]) * (e[1] - q.p[i - 1][1]) - (q.p[i - 1][1] - o[1]) * (e[0] - q.p[i - 1][0])) / d, v = ((q.p[i - 1][0] - o[0]) * (s[1] - o[1]) - (q.p[i - 1][1] - o[1]) * (s[0] - o[0])) / d; return t > 0.01 && t < 0.99 && v > 0 && v < 1; })())));
        const walk = (p: readonly V[], visit: (x: number, y: number) => void) => { for (let i = 1; i < p.length; i++) { const [ax, ay] = p[i - 1], [bx, by] = p[i], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let k = 0; k <= m; k++) visit(ax + (bx - ax) * k / m, ay + (by - ay) * k / m); } };
        /** How far beside the strip (on side `f`) a point over 1 m below it lies; Infinity when it is not beside it. */
        const beside = (x: number, y: number, f: 1 | -1, slack: number) => { let near = Infinity; for (let s = 1; s <= j; s++) { const o = st[s - 1], e = st[s], dl = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1, t = ((x - o[0]) * (e[0] - o[0]) + (y - o[1]) * (e[1] - o[1])) / dl; if (t < -slack || t > dl + slack) continue; const d = ((e[0] - o[0]) * (y - o[1]) - (e[1] - o[1]) * (x - o[0])) / dl * f; if (d > 0 && d < near && relief(x, y) < z[j] - g * (j - s) * STEP_M - 1) near = d; } return near; };
        // A road or path below, beside the strip: the level part and its bank stop short of it. `f`: 1 = left, as `side`.
        // A street's pavement that passes right in front of the bridge's end lies before the strip, which starts FRONT_M behind it (`back` below), and is
        // no path beside it: it left the Johan van Hasseltweg over the Wingerdweg (52.390606, 4.915985) without a strip, and so without its deck.
        const lineU: V = [(st[1][0] - st[0][0]) / STEP_M, (st[1][1] - st[0][1]) / STEP_M], ahead = (x: number, y: number) => (x - node[0]) * lineU[0] + (y - node[1]) * lineU[1];
        const front = (q: { p: readonly V[] }) => { let t0 = -Infinity; walk(q.p, (x, y) => { const t = ahead(x, y), d = Math.abs(lineU[0] * (y - node[1]) - lineU[1] * (x - node[0])); if (t <= 1 && t > -FRONT_M && d < MIN_WIDE_M) t0 = Math.max(t0, t); }); return t0 + FRONT_M - CLEAR_M; };
        const room = (f: 1 | -1) => {
          let near = Infinity;
          // The next road's bridge: where it leaves the embankment first (a bridge at a slant), this strip must not stand under it.
          for (const q of all) { if (q.w === w || used.has(q.w.id) || !isBridge(q.w)) continue; const e0 = q.p[0], e1 = q.p[q.p.length - 1]; walk(q.p, (x, y) => { if (Math.min(Math.hypot(x - e0[0], y - e0[1]), Math.hypot(x - e1[0], y - e1[1])) < 0.5) return; const d = Math.max(beside(x, y, f, 0), BRIDGE_ROOM_M); if (d + CLEAR_M - BRIDGE_CLEAR_M < near) near = d + CLEAR_M - BRIDGE_CLEAR_M; }); }
          for (const q of all) { if (q.w === w || used.has(q.w.id) || own.has(q.w.id) || isBridge(q.w)) continue; if (q.p.some(e => st.slice(0, j + 1).some(s => Math.hypot(e[0] - s[0], e[1] - s[1]) < JOIN_M))) continue; const past = front(q); walk(q.p, (x, y) => { if (ahead(x, y) < past) return; const d = beside(x, y, f, CLEAR_M); if (d < near) near = d; }); }
          return near - CLEAR_M;
        };
        const wide = (f: 1 | -1) => { const s = side(f), free = room(f), l = Math.max(0, Math.min(s, free)); return [Number(l.toFixed(1)), Number(Math.max(0, Math.min(BANK_MAX_M, free - l)).toFixed(1))]; }, [sl, bl] = wide(1), [sr, br] = wide(-1);
        // A path just in front of the bridge's end (where the street passes): the strip starts FRONT_M behind it. The deck's own end lies 6 m back.
        const u0: V = [(st[1][0] - st[0][0]) / STEP_M, (st[1][1] - st[0][1]) / STEP_M]; let back = -Infinity;
        for (const q of all) { if (q.w === w || used.has(q.w.id) || own.has(q.w.id) || isBridge(q.w)) continue; walk(q.p, (x, y) => { const dx = x - node[0], dy = y - node[1], t = dx * u0[0] + dy * u0[1], d = u0[0] * dy - u0[1] * dx; if (t <= 1 && t > -FRONT_M && d < sl + 2 && d > -sr - 2 && relief(x, y) < z[j] - g * j * STEP_M - 1) back = Math.max(back, t + FRONT_M); }); }
        // The edge of the surveyed deck across the strip, as a line: the ground is raised right up to it and not under it.
        const edge: V[] = []; for (let d = -sr; d <= sl + 1e-6; d += 1) { let e = NaN; for (let a = -EDGE_M[0]; a <= EDGE_M[1]; a += 0.25) if (index.onDeck(node[0] + u0[0] * a - u0[1] * d, node[1] + u0[1] * a + u0[0] * d)) e = a + 0.25; if (Number.isFinite(e) && e < EDGE_M[1]) edge.push([d, e]); }
        let f0 = 0, k = 0;
        if (edge.length >= 3) { const md = edge.reduce((s, q) => s + q[0], 0) / edge.length, me = edge.reduce((s, q) => s + q[1], 0) / edge.length, v = edge.reduce((s, q) => s + (q[0] - md) ** 2, 0); k = Math.max(-1, Math.min(1, edge.reduce((s, q) => s + (q[0] - md) * (q[1] - me), 0) / (v || 1))); f0 = me - k * md; }
        // It starts UNDER_DECK_M inside the deck (the road's triangles reach the edge at full height), never further back than the bridge's end unless a path passes in front (FRONT_M behind it: Carrascoplein footpath 437363914).
        const start = edge.length >= 3 ? Math.max(back, Math.min(0, f0 - UNDER_DECK_M)) : Math.max(back, 0);
        const strip: Embankment = { id: `w${name}`, pts: st.slice(0, j + 1).map(q => fromLocal(q[0], q[1]).map(v => Number(v.toFixed(6))) as V), nap: z.slice(0, j + 1).map((_, i) => Number((z[j] - g * (j - i) * STEP_M + datum).toFixed(2))), l: sl, r: sr, ...(bl < BANK_MAX_M ? { bl } : {}), ...(br < BANK_MAX_M ? { br } : {}), f: [Number(start.toFixed(2)), Number(k.toFixed(3))], ...(edge.length >= 3 ? { e: [Number(f0.toFixed(2)), Number(k.toFixed(3))] as [number, number] } : {}) };
        const thin = sl + sr < MIN_WIDE_M;
        say.add(`${thin ? 'TOO NARROW, left out' : cross ? 'CROSSED, left out' : 'strip'}  ${name} ${w.tags.highway} ${w.tags.name ?? ''}: ${(j * STEP_M).toFixed(1)} m back, up to ${(strip.nap[0] - datum - z[0]).toFixed(1)} m, sides ${strip.l} ${strip.r} bank ${bl} ${br} from ${start.toFixed(1)} m, deck to ${f0.toFixed(1)} m slant ${k.toFixed(2)} (${edge.length}) | ${z.slice(0, j + run + 1).map(v => v.toFixed(1)).join(' ')}`);
        if (!cross && !(thin && pass === 2)) { out.set(strip.id, strip); for (const id of used) own.add(id); }
      }
    }
  }
  }
  for (const s of say) console.log(s);
  const list = [...out.values()].sort((a, b) => a.id < b.id ? -1 : 1);
  const FILE = 'src/canalRecall/ownGround/embankments.json';
  if (process.argv.includes('--write')) writeFileSync(FILE, `[\n${withHandStrips(list, JSON.parse(readFileSync(FILE, 'utf8')) as Embankment[]).map(s => JSON.stringify(s)).join(',\n')}\n]\n`);
  console.log(`${list.length} strips`);
  if (process.send) process.send(list, () => process.exit(0));
}
void main();
