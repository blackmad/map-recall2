/**
 * Job B fault 1 (kerb-shadows), branch mistral/investigations, 2026-12-23.
 *
 * Citywide count of stretches >= 0.5 m along a published kerb run where the default build draws NO kerb shadow
 * (the soft dark edge where the cycle path meets the kerb, roadSurfaces.ts:1142). Method: build every roads-v1
 * cell with the game's own harness (GroundStore + buildCell, the audit-deck-ends.ts pattern), take the kerb
 * layer's shadow vertices (vertex tint != white; drape.ts:14 defaults to [1,1,1], the shadow ramp at
 * roadSurfaces.ts:1142 tints them), reconstruct the drawn shadow segments from the triangle graph, and sample
 * every published kerb run (cells-v3) every 0.5 m against that coverage.
 *
 *   node --import tsx scripts/investigations/kerb-shadow-gaps.ts [--cells=-4_0,-5_0] [--json=out.json] [--limit=N]
 *
 * Classes:
 *   within-run gap   a run with some shadow coverage but an uncovered stretch >= 0.5 m (runtime cuts:
 *                    withoutJumps drape.ts:101, the both-low split roadSurfaces.ts:1079-1083, cover decks
 *                    :1103-1106, runsOutside deckCarry.ts:147-171 — not attributed further here).
 *   no-shadow run    a run with zero shadow coverage (drawKerb early returns roadSurfaces.ts:1090-1111,
 *                    unsided kerbs :1120-1124 — not attributed further here).
 *   endpoint gap     two run ends facing each other across >= 0.5 m, collinear within 20 degrees (run
 *                    chaining stops, build-bgt-roads.ts:219-270; cell-box midpoint cuts :246).
 *   stub dropped     a v2 run < KERB_MIN_M = 1.5 m (roadSlivers.ts:25) with no v3 coverage (dissolve
 *                    roadSlivers.ts:351-352) — counted from the cell files, not the mesh.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildCell } from '../../src/canalRecall/ownGround/groundCell.ts';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';
import { kerbShadowTint } from '../../src/canalRecall/ownGround/roadSurfaces.ts';

const ROOT = 'public/data/extracts/amsterdam';
const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const read = async (path: string) => { const f = join(ROOT, path); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

type V = [number, number];
const segLen = (a: V, b: V) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const runLen = (l: V[]) => { let s = 0; for (let i = 1; i < l.length; i++) s += segLen(l[i - 1], l[i]); return s; };
const runMid = (l: V[]): V => {
  const half = runLen(l) / 2; let s = 0;
  for (let i = 1; i < l.length; i++) { const d = segLen(l[i - 1], l[i]); if (s + d >= half && d > 0) { const t = (half - s) / d; return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t]; } s += d; }
  return l[l.length - 1];
};
const inDir = (l: V[], atStart: boolean): V => {
  const a = atStart ? l[0] : l[l.length - 1], b = atStart ? l[1] : l[l.length - 2];
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
  return [dx / d, dy / d];
};
/** Distance from point p to segment ab. */
const ptSeg = (p: V, a: V, b: V) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
};

const TINT = kerbShadowTint();
const isTint = (c: number[], i: number) => Math.abs(c[i] - TINT[0]) < 0.02 && Math.abs(c[i + 1] - TINT[1]) < 0.02 && Math.abs(c[i + 2] - TINT[2]) < 0.02;

async function main(): Promise<void> {
  const store = new GroundStore(read, { roads: true });
  await store.init();
  const all = [...store.roadCells].sort();
  const keys = flag('cells')?.split(',') ?? all;
  const limit = flag('limit') ? +flag('limit')! : keys.length;
  const use = keys.slice(0, limit);
  const readCell = (dir: string, key: string) => JSON.parse(gunzipSync(readFileSync(join(ROOT, 'roads-v1', dir, `${key}.json.gz`))).toString());

  interface Gap { key: string; kind: string; len: number; lng: number; lat: number }
  const gaps: Gap[] = [];
  const noShadow: Gap[] = [];
  const add = (arr: Gap[], key: string, kind: string, len: number, m: V) => {
    const [lng, lat] = fromLocal(m[0], m[1]);
    arr.push({ key, kind, len: +len.toFixed(2), lng: +lng.toFixed(6), lat: +lat.toFixed(6) });
  };

  let built = 0, runs = 0, runM = 0;
  for (const key of use) {
    if (!store.covers(key)) continue;
    // --- shadow coverage from the built mesh
    const input = await store.cellInput(key, 0);
    const cell = buildCell(input);
    built++;
    const kerb = cell.layers.kerb as unknown as { positions: ArrayLike<number>; colors?: ArrayLike<number>; indices: ArrayLike<number> } | undefined;
    const segs: Array<[V, V]> = [];
    if (kerb?.colors) {
      const pos = kerb.positions, col = kerb.colors, idx = kerb.indices;
      const dark = new Set<number>();
      for (let v = 0; v < pos.length / 3; v++) if (isTint(col as number[], v * 3)) dark.add(v);
      const seen = new Set<string>();
      for (let t = 0; t < idx.length; t += 3) {
        const tri = [idx[t], idx[t + 1], idx[t + 2]];
        for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
          const u = tri[a], w = tri[b];
          if (!dark.has(u) || !dark.has(w)) continue;
          const k = u < w ? `${u}_${w}` : `${w}_${u}`;
          if (seen.has(k)) continue;
          seen.add(k);
          segs.push([[pos[u * 3], pos[u * 3 + 1]], [pos[w * 3], pos[w * 3 + 1]]]);
        }
      }
    }
    // spatial hash of shadow segments (2 m buckets)
    const B = 2, grid = new Map<string, Array<[V, V]>>();
    const bkey = (x: number, y: number) => `${Math.floor(x / B)}_${Math.floor(y / B)}`;
    for (const s of segs) {
      const x0 = Math.min(s[0][0], s[1][0]), x1 = Math.max(s[0][0], s[1][0]), y0 = Math.min(s[0][1], s[1][1]), y1 = Math.max(s[0][1], s[1][1]);
      for (let gx = Math.floor(x0 / B); gx <= Math.floor(x1 / B); gx++) for (let gy = Math.floor(y0 / B); gy <= Math.floor(y1 / B); gy++) {
        const k = `${gx}_${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(s);
      }
    }
    const covered = (p: V) => {
      const gx = Math.floor(p[0] / B), gy = Math.floor(p[1] / B);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const bucket = grid.get(`${gx + i}_${gy + j}`);
        if (bucket) for (const s of bucket) if (ptSeg(p, s[0], s[1]) <= 0.6) return true;
      }
      return false;
    };
    // --- sample the published runs (cells-v3) against the coverage
    const v3 = decodeRoadCell(readCell('cells-v3', key));
    for (const l of v3.kerbs) {
      runs++; const L = runLen(l); runM += L;
      if (L < 0.5) continue;
      const n = Math.max(2, Math.ceil(L / 0.5));
      const cov: boolean[] = [];
      for (let i = 0; i <= n; i++) {
        const s = (i / n) * L;
        let acc = 0;
        for (let k = 1; k < l.length; k++) {
          const d = segLen(l[k - 1], l[k]);
          if (acc + d >= s) { const t = d === 0 ? 0 : (s - acc) / d; cov.push(covered([l[k - 1][0] + (l[k][0] - l[k - 1][0]) * t, l[k - 1][1] + (l[k][1] - l[k - 1][1]) * t])); break; }
          acc += d;
        }
        if (cov.length <= i) cov.push(covered(l[l.length - 1]));
      }
      const anyCov = cov.some(Boolean);
      if (!anyCov) { if (L >= 0.5) add(noShadow, key, 'no-shadow-run', L, runMid(l)); continue; }
      // maximal uncovered stretches
      let start = -1;
      for (let i = 0; i <= n; i++) {
        if (!cov[i] && start < 0) start = i;
        if ((cov[i] || i === n) && start >= 0) {
          const gapM = ((i - start) / n) * L;
          if (gapM >= 0.5) {
            // midpoint of the gap stretch
            const sMid = ((start + i) / 2 / n) * L;
            let acc = 0; let m: V = l[0];
            for (let k = 1; k < l.length; k++) { const d = segLen(l[k - 1], l[k]); if (acc + d >= sMid) { const t = d === 0 ? 0 : (sMid - acc) / d; m = [l[k - 1][0] + (l[k][0] - l[k - 1][0]) * t, l[k - 1][1] + (l[k][1] - l[k - 1][1]) * t]; break; } acc += d; }
            add(gaps, key, 'within-run', gapM, m);
          }
          start = -1;
        }
      }
    }
    // --- endpoint gaps from the run data (chaining stops)
    const ends: Array<{ p: V; d: V; run: number }> = [];
    v3.kerbs.forEach((l, i) => { if (l.length >= 2) ends.push({ p: l[0], d: inDir(l, true), run: i }, { p: l[l.length - 1], d: inDir(l, false), run: i }); });
    const COS20 = Math.cos((20 * Math.PI) / 180);
    for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++) {
      const a = ends[i], b = ends[j];
      if (a.run === b.run) continue;
      const dx = b.p[0] - a.p[0], dy = b.p[1] - a.p[1], gap = Math.hypot(dx, dy);
      if (gap < 0.5 || gap > 3) continue;
      const ux = dx / gap, uy = dy / gap;
      if (a.d[0] * ux + a.d[1] * uy < COS20) continue;
      if (b.d[0] * -ux + b.d[1] * -uy < COS20) continue;
      add(gaps, key, 'endpoint', gap, [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2]);
    }
    // --- stub drops: v2 runs < 1.5 m with no v3 coverage (sample-based)
    if (existsSync(join(ROOT, 'roads-v1', 'cells', `${key}.json.gz`))) {
      const v2 = decodeRoadCell(readCell('cells', key));
      const v3segs: Array<[V, V]> = [];
      for (const l of v3.kerbs) for (let k = 1; k < l.length; k++) v3segs.push([l[k - 1], l[k]]);
      for (const l of v2.kerbs) {
        const L = runLen(l);
        if (L >= 1.5 || L < 0.5) continue;
        const n = Math.max(2, Math.ceil(L / 0.5));
        let uncovered = 0;
        for (let i = 0; i <= n; i++) {
          const s = (i / n) * L;
          let acc = 0; let p: V = l[0];
          for (let k = 1; k < l.length; k++) { const d = segLen(l[k - 1], l[k]); if (acc + d >= s) { const t = d === 0 ? 0 : (s - acc) / d; p = [l[k - 1][0] + (l[k][0] - l[k - 1][0]) * t, l[k - 1][1] + (l[k][1] - l[k - 1][1]) * t]; break; } acc += d; }
          let near = false;
          for (const sg of v3segs) if (ptSeg(p, sg[0], sg[1]) <= 0.3) { near = true; break; }
          if (!near) uncovered++;
        }
        if (uncovered > n / 2) add(gaps, key, 'stub-dropped', L, runMid(l));
      }
    }
    if (built % 25 === 0) console.error(`  ${built}/${use.length} cells, ${gaps.length} gaps, ${noShadow.length} no-shadow runs`);
  }

  const byKind = (arr: Gap[]) => arr.reduce((m, g) => ((m[g.kind] = (m[g.kind] ?? 0) + 1), m), {} as Record<string, number>);
  const over05 = gaps.filter(g => g.len >= 0.5);
  const top = [...over05].sort((a, b) => b.len - a.len).slice(0, 20);
  const [vx0, vy0] = toLocal(4.828, 52.372), [vx1, vy1] = toLocal(4.875, 52.378);
  const inVlugt = (g: Gap) => { const [x, y] = toLocal(g.lng, g.lat); return x >= vx0 && x <= vx1 && y >= vy0 && y <= vy1; };
  const out = {
    rule: 'scripts/investigations/kerb-shadow-gaps.ts: GroundStore+buildCell mesh coverage vs published cells-v3 runs',
    date: '2026-12-23', cellsBuilt: built, runsSampled: runs, runMetres: +runM.toFixed(0),
    gapsOver05m: over05.length, byKind: byKind(over05),
    noShadowRuns: noShadow.length, noShadowMetres: +noShadow.reduce((s, g) => s + g.len, 0).toFixed(0),
    worst20: top,
    noShadowWorst10: [...noShadow].sort((a, b) => b.len - a.len).slice(0, 10),
    vlugtlaan: { gaps: [...gaps, ...noShadow].filter(inVlugt).length, list: [...gaps, ...noShadow].filter(inVlugt).sort((a, b) => b.len - a.len).slice(0, 20) },
  };
  console.log(JSON.stringify({ ...out, worst20: undefined, noShadowWorst10: undefined, vlugtlaan: { ...out.vlugtlaan, list: undefined } }, null, 1));
  console.log('worst 20 gaps:'); for (const g of top) console.log(`  ${g.len} m ${g.kind} ${g.lng},${g.lat} (${g.key})`);
  console.log('De Vlugtlaan window:'); for (const g of out.vlugtlaan.list) console.log(`  ${g.len} m ${g.kind} ${g.lng},${g.lat} (${g.key})`);
  if (flag('json')) writeFileSync(flag('json')!, JSON.stringify(out, null, 1));
}
await main();
