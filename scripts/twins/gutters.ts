/**
 * One gutter along joined houses. Every house used to stand at the height of its own pavement, so on a sloping street the white gutter of a
 * row stepped 5 to 25 cm at each party wall, where in reality it runs on (David, 1 January 2027, Nieuwendammerdijk). Houses that touch, face
 * one way and are equally high now share one level; the slope goes into their foot, as it does in the street. Where the pavement climbs more
 * than that foot can take, the row steps once.
 */
export interface Standing {id: string; /** the ends of its front, in metres */ a: [number, number]; b: [number, number]; /** the height of its pavement */ ground: number; /** how high its gutter is over that */ e: number}
/** Joined when their ends are this near, equally high within `SAME_E`; a door may stand this much over or under its pavement. */
const TOUCH = 0.6, SAME_E = 0.1, SLACK = 0.18, TURN = Math.cos(25 * Math.PI / 180);
const way = ({a, b}: Standing) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
/** Do these two share a party wall, one way and one height? */
export const joined = (p: Standing, q: Standing) => Math.abs(p.e - q.e) <= SAME_E && way(p)[0] * way(q)[0] + way(p)[1] * way(q)[1] > TURN && Math.min(Math.hypot(p.b[0] - q.a[0], p.b[1] - q.a[1]), Math.hypot(p.a[0] - q.b[0], p.a[1] - q.b[1])) < TOUCH;
/** The height each house stands at. */
export function levels(all: Standing[]): Map<string, number> {
  const next = new Map<string, Standing>(), before = new Set<string>(), out = new Map<string, number>();
  const cells = new Map<string, Standing[]>(), cell = (p: [number, number]) => [Math.floor(p[0] / 2), Math.floor(p[1] / 2)];
  for (const s of all) { const k = cell(s.a).join(); cells.set(k, [...cells.get(k) ?? [], s]); }
  for (const s of all) { const [x, y] = cell(s.b), near = [-1, 0, 1].flatMap(i => [-1, 0, 1].flatMap(j => cells.get(`${x + i},${y + j}`) ?? [])).filter(q => q !== s && !before.has(q.id) && Math.hypot(s.b[0] - q.a[0], s.b[1] - q.a[1]) < TOUCH && joined(s, q)); if (near.length) { next.set(s.id, near[0]); before.add(near[0].id); } }
  const settle = (run: Standing[]) => { const eave = run.map(s => s.ground + s.e), level = (Math.min(...eave) + Math.max(...eave)) / 2; for (const s of run) out.set(s.id, run.length > 1 ? level - s.e : s.ground); };
  for (const s of [...all.filter(q => !before.has(q.id)), ...all]) {
    if (out.has(s.id)) continue;
    let run: Standing[] = [];
    for (let q: Standing | undefined = s; q && !out.has(q.id) && !run.includes(q); q = next.get(q.id)) {
      const eave = [...run, q].map(v => v.ground + v.e);
      if (Math.max(...eave) - Math.min(...eave) > 2 * SLACK) { settle(run); run = []; }
      run.push(q);
    }
    settle(run);
  }
  return out;
}
