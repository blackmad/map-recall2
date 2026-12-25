import type {BuildingTools} from './cultural-builders';
import {geom, planFrame, wall, type Col, type P2} from './modern-front-kit';

/** A deep eave along a line of walls on a (east, north) plan frame, one closed body. Used by willem-de-zwijgerlaan-17 and bos-en-lommerplein-1. */
const {fr, capUp} = planFrame([0, 0], [1, 0], [0, -1]);
export type EaveOpts = {/** how far its edge stands out */ o: number; /** its underside at the wall and at the edge */ soffit: [number, number];
  /** its upper side at the wall and at the edge */ top: [number, number]; /** how far it runs on past the first and last wall */ ends?: [number, number]; edge?: Col; roof?: Col};
export function eave(b: BuildingTools, line: P2[], e: EaveOpts) {
  const n = line.slice(1).map((q, i) => fr(line[i], q)), N = (k: number) => n[k].f.n, ends = e.ends ?? [0, 0], m = line.length - 1, c = e.edge ?? 'stone', roof = e.roof ?? 'pink';
  const run = (i: number): P2 => { const t = n[Math.min(i, m - 1)].f.tangent, d = i === 0 ? -ends[0] : i === m ? ends[1] : 0; return [t[0] * d, -t[1] * d]; };
  const inn = line.map((q, i): P2 => { const r = run(i); return [q[0] + r[0], q[1] + r[1]]; });
  const out = inn.map((q, i): P2 => { const a = N(Math.max(0, i - 1)), z = N(Math.min(m - 1, i)), k = e.o / (1 + a[0] * z[0] + a[1] * z[1]); return [q[0] + (a[0] + z[0]) * k, q[1] - (a[1] + z[1]) * k]; });
  const V = (q: P2, y: number) => [q[0], y, -q[1]], quad = (p: number[][], col: Col) => b.add(geom([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]]), col);
  const [s0, s1] = e.soffit, [t0, t1] = e.top;
  for (let i = 0; i < m; i++) {
    wall(b, fr(out[i], out[i + 1]), s1, t1, c); quad([V(inn[i], s0), V(inn[i + 1], s0), V(out[i + 1], s1), V(out[i], s1)], c); wall(b, fr(inn[i + 1], inn[i]), s0, t0, c);
    if (t0 === t1) capUp(b, [out[i], out[i + 1], inn[i + 1], inn[i]], t1, roof); else quad([V(out[i], t1), V(out[i + 1], t1), V(inn[i + 1], t0), V(inn[i], t0)], roof);
  }
  quad([V(inn[0], s0), V(out[0], s1), V(out[0], t1), V(inn[0], t0)], c); quad([V(out[m], s1), V(inn[m], s0), V(inn[m], t0), V(out[m], t1)], c);
}
