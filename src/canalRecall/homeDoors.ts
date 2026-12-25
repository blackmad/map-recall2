// Street doors of the homes over a shop (David 2026-12-22 on the What's New picture of Wax Bar, Van Baerlestraat: "isn't it
// more likely that the shop runs to the edge of the bay? (or [...] if there's residential above, there are small doors to
// access stairs up to them)"). Default on; `?homeDoors=0` (HOME_DOORS=0 in Node) off.
//
// spanDoors.ts gives a door to the houses inside one business's span (159 panden). Every other shop pand drew shop glass,
// house windows or plain brick where the photo has the door to the stairs. Measured on 29 readable shops with homes over
// them (random, newest panorama, docs/home-doors.md): 23 show the homes' door in the shop's own front, 17 one door bay
// and 6 two leaves or two bays; 22 of the 23 stand at an end of the front, under the shop's own board, with the glass
// running up to them. The six without are two blocks of 24 and 28 homes (a shared entrance elsewhere) and four others.
//
// The evidence is BAG, as for spans: homes in use in the pand with an address on the shop's street
// (scripts/retail-ground/home-doors.ts). One door bay per house number those homes have (SISSY-BOY, Ceintuurbaan
// 105-107-109, shows a door per number), at the place a panorama read gives, else at an end of that number's share of
// the front. The extract carries each door's centre on the street line (`homeDoors`: pand -> [lng, lat, leaves?, hex?][]);
// the mesher projects it on the run its front stands on, as it projects spans.
// Off: the decorator stamps no doors, so every front is as it was. Pure: Node build, tests, the browser and the workers.

export const HOME_DOORS_DEFAULT = true;
export function homeDoorsEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]homeDoors=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? HOME_DOORS_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallHomeDoors`. */
export function homeDoorsOn(): boolean {
  const g = globalThis as { __canalRecallHomeDoors?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallHomeDoors === 'boolean') return g.__canalRecallHomeDoors;
  return (cached ??= homeDoorsEnabled(g.location?.search ?? null, g.process?.env?.HOME_DOORS ?? null));
}

/** Metres. `bayM`/`pairM`: the opening for one leaf and for two (photos: 0.75-1.25 with the frame); `postM` the frame
 *  either side, `endPostM` the front's own end post (retailFront.ts FRONT.postM), `stripM` the least shop front worth keeping past a door; `shiftM` how far a door moves to fit; `minGlassM` the shop glass a front keeps in its longest piece; `endM` the pier between a door at the end
 *  of a pand and the party wall; `fillM` a leftover beside a front at most this wide goes to the front (a house window
 *  with its piers needs more); `offM` a door this far off the front's line stands on another wall; `sameM`/`sameStairM` see sameDoors;
 *  `tightBayM`/`tightGlassM` the leaf and the glass of a front too narrow for the usual ones; `besideM` the least window row left beside a door. */
export const HOME_DOOR = { bayM: 0.95, pairM: 1.6, postM: 0.12, endPostM: 0.22, stripM: 0.8, shiftM: 1.8, minGlassM: 1.4, endM: 0.3, fillM: 2.4, offM: 2.5, sameM: 1.15, sameStairM: 2, tightBayM: 0.8, tightGlassM: 1, besideM: 1.1, maxHomes: 12, maxNumbers: 3 } as const;

/** One BAG unit in use, as scripts/retail-ground/home-doors.ts reads it; `t` its address point along the run (0-1). */
export type AddressUnit = { street: string; nr: number; use: string; t?: number };
export type DoorPlan = { t: number; leaves?: 2 };

/**
 * The home doors of a shop pand whose front runs over [0, L] (metres): one per house number of its homes on the shop's
 * `street`. Each number has its share of the front, in the order of the address points (equal shares; BAG points are too
 * coarse for widths). The door goes to the end of the share the homes' own address points lean to where they differ
 * from the shop's, else to the end away from `shopT`, the shop's own point (which end is right on 8 of 12 read fronts,
 * so a read always wins). Empty for no homes, for a block (`maxHomes`, `maxNumbers`; its stairs are shared) or a front too short to keep its glass.
 */
export function planHomeDoors(units: readonly AddressUnit[], street: string, L: number, shopT: number): DoorPlan[] {
  const homes = units.filter(u => /woonfunctie/.test(u.use) && u.street === street);
  if (!homes.length || homes.length > HOME_DOOR.maxHomes) return [];
  const mean = (l: readonly AddressUnit[]) => { const v = l.flatMap(u => u.t === undefined ? [] : [u.t]); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined; };
  let nrs = [...new Set(homes.map(u => u.nr))].map(nr => ({ nr, t: mean(homes.filter(u => u.nr === nr)), shop: mean(units.filter(u => u.nr === nr && !/woonfunctie/.test(u.use))) }))
    .sort((a, b) => (a.t ?? 0.5) - (b.t ?? 0.5) || a.nr - b.nr);
  const anyShop = mean(units.filter(u => u.street === street && !/woonfunctie/.test(u.use)));
  if (nrs.length > HOME_DOOR.maxNumbers) return [];
  // A share must hold its door and its glass; a front with more numbers than room keeps the shares that fit.
  const need = HOME_DOOR.bayM + 2 * HOME_DOOR.postM + HOME_DOOR.minGlassM, room = Math.floor(L / need);
  if (room < 1) return [];
  if (nrs.length > room) nrs = nrs.slice(0, room);
  const half = (HOME_DOOR.bayM / 2 + HOME_DOOR.postM + HOME_DOOR.endM) / L;
  return nrs.map((n, i) => {
    const lo = i / nrs.length, hi = (i + 1) / nrs.length;
    // Of several numbers the first and last keep to the building's own ends (3 of 3 read fronts).
    if (nrs.length > 1 && (i === 0 || i === nrs.length - 1)) return { t: +(i ? hi - half : lo + half).toFixed(4) };
    const from = n.shop ?? anyShop ?? shopT, lean = n.t !== undefined && Math.abs(n.t - from) > 0.1 ? n.t - from : (lo + hi) / 2 - Math.max(lo, Math.min(hi, shopT));
    return { t: +(lean >= 0 ? hi - half : lo + half).toFixed(4) };
  });
}

/**
 * What a photo shows round a home's door that is not a leaf in the front's own plane: `s` steps, `p` an open porch,
 * `a` an arched head. `ps`: the open stairs up to the first floor (every fourth house of the Overtoom's 1900s blocks);
 * `s`: a raised door behind a few steps; `p`: a door at the back of a porch.
 */
export type HomePorch = 's' | 'p' | 'a' | 'ps' | 'sa' | 'pa' | 'psa';
export const HOME_PORCHES: readonly HomePorch[] = ['s', 'p', 'a', 'ps', 'sa', 'pa', 'psa'];
/** How deep the opening is, how many steps stand in it and whether a door closes it; undefined: the plain leaf. */
export function porchForm(porch: HomePorch | undefined): { depthM: number; steps: number; door: boolean; arch: boolean } | undefined {
  if (!porch) return undefined;
  const s = porch.includes('s'), p = porch.includes('p'), arch = porch.includes('a');
  return s && p ? { depthM: 2.2, steps: 9, door: false, arch } : s ? { depthM: 1.15, steps: 4, door: true, arch } : p ? { depthM: 1, steps: 0, door: true, arch } : { depthM: 0.3, steps: 0, door: true, arch };
}

export type HomeDoorAt = { at: [number, number]; leaves?: 2; hex?: string; porch?: HomePorch };
/** A door bay on a front, metres along the run. */
export type HomeBay = { a0: number; a1: number; leaves: 1 | 2; hex?: string; porch?: HomePorch };

/** The shop's own door where a photo shows it (`along` its centre, `w` wide), moved clear of the homes' doors and the
 *  front's end posts; null where no piece of the front holds it. */
export function placeShopDoor(along: number, w: number, s0: number, s1: number, bays: ReadonlyArray<{ a0: number; a1: number }>): [number, number] | null {
  const gap = HOME_DOOR.endPostM, fits = piecesBeside(s0, s1, bays).filter(([a, b]) => b - a >= w + 2 * gap)
    .map(([a, b]) => Math.max(a + gap, Math.min(b - gap - w, along - w / 2)));
  const a0 = fits.sort((p, q) => Math.abs(p + w / 2 - along) - Math.abs(q + w / 2 - along))[0];
  return a0 === undefined || Math.abs(a0 + w / 2 - along) > 1.5 ? null : [a0, a0 + w];
}

/**
 * The mesher's part (threeBuildingMesh.ts retailFrontOn). A front over [s0, s1] of a run [0, L] first takes the narrow
 * leftovers beside it (`fill`: up to HOME_DOOR.fillM to a run end, where no other shop stands), then each door (`along`
 * the run) whose centre lies on it, moved inside its ends (`bays`). A door that would leave no piece of
 * HOME_DOOR.minGlassM, or that touches the one before it, moves up to HOME_DOOR.shiftM; past that it is dropped. A door past the front stands in the wall beside it
 * (`wall`; the arched porch of Van Baerlestraat 57 beside Wax Bar). `whole`: a photo
 * shows the shop over the whole run (SISSY-BOY, 16.8 m, past its trade's cap). `corner`: the end where the front turns the corner;
 * a door does not stand there but at the other end. No doors: a photo shows none, so the front only takes its leftovers.
 */
type LaidDoor = { along: number; leaves?: 2; hex?: string; porch?: HomePorch };
type LayOpts = { fill?: boolean; whole?: boolean; corner?: 'start' | 'end'; beside?: boolean };
type LaidFront = { s0: number; s1: number; bays: HomeBay[]; wall: HomeBay[] };
export function layHomeDoors(L: number, s0: number, s1: number, doors: readonly LaidDoor[], opts: LayOpts = {}): LaidFront {
  if (opts.beside) return besideRow(L, s0, s1, doors);
  const lay = layDoors(L, s0, s1, doors, opts, HOME_DOOR.bayM, HOME_DOOR.minGlassM), n = (l: LaidFront) => l.bays.length + l.wall.length;
  if (n(lay) === doors.length) return lay;
  // Two doors in a front of 4 to 5 m: the photos show leaves of 0.8 m and a pane of one metre between them.
  const tight = layDoors(L, s0, s1, doors, opts, HOME_DOOR.tightBayM, HOME_DOOR.tightGlassM);
  return n(tight) > n(lay) ? tight : lay;
}

/** Homes' doors in a wall that has no shopfront: each at its own place, clear of the wall's ends and of the door before it. */
export function doorsInWall(L: number, doors: readonly LaidDoor[]): HomeBay[] {
  return layHomeDoors(L, -HOME_DOOR.postM, -HOME_DOOR.postM, doors.map(d => ({ ...d, along: Math.max(0, Math.min(L, d.along)) }))).wall;
}

/** A row of red-light windows has no pui to stand a door in: the row gives way and the homes' doors stand in the wall beside it. */
function besideRow(L: number, s0: number, s1: number, doors: readonly LaidDoor[]): LaidFront {
  const { bayM, pairM, postM, besideM } = HOME_DOOR, out: LaidDoor[] = [];
  let a = s0, b = s1;
  for (const d of doors) {
    const w = d.leaves === 2 ? pairM : bayM, need = w / 2 + 2 * postM + 0.02;
    const at = Math.max(postM + w / 2, Math.min(L - postM - w / 2, d.along));
    if (at + need <= a || at - need >= b) { out.push({ ...d, along: at }); continue; }
    const left = at <= (a + b) / 2, a2 = left ? at + need : a, b2 = left ? b : at - need;
    if (b2 - a2 < besideM) continue;
    a = a2; b = b2; out.push({ ...d, along: at });
  }
  return { s0: a, s1: b, bays: [], wall: layDoors(L, a, b, out, {}, bayM, HOME_DOOR.minGlassM).wall };
}

function layDoors(L: number, s0: number, s1: number, doors: readonly LaidDoor[], opts: LayOpts, bayM: number, minGlassM: number): LaidFront {
  const { pairM, postM, endPostM, stripM, shiftM, endM, fillM } = HOME_DOOR;
  if (opts.whole) { s0 = Math.min(s0, endM); s1 = Math.max(s1, L - endM); }
  if (opts.fill) {
    if (s0 > endM && s0 <= fillM) s0 = endM;
    if (L - s1 > endM && L - s1 <= fillM) s1 = L - endM;
  }
  const bays: HomeBay[] = [], wall: HomeBay[] = [], slack = opts.fill ? 0.6 : 0;
  const placed = doors.map(d => opts.corner === 'start' && d.along < 1.8 ? { ...d, along: s1 } : opts.corner === 'end' && d.along > L - 1.8 ? { ...d, along: s0 } : d);
  type Door = (typeof placed)[number];
  const wide = (d: Door) => d.leaves === 2 ? pairM : bayM;
  const bayOf = (d: Door, a0: number): HomeBay => ({ a0, a1: a0 + wide(d), leaves: d.leaves ?? 1, ...(d.hex ? { hex: d.hex } : {}), ...(d.porch ? { porch: d.porch } : {}) });
  const glassM = (at: readonly HomeBay[]) => Math.max(...piecesBeside(s0, s1, at).map(([a, b]) => b - a), 0);
  // In the wall beside the front, nearest its own place: clear of the front's end post, the wall's end and the other doors there.
  const inWall = (d: Door, left: boolean, reach: number): boolean => {
    const w = wide(d), [lo, hi] = left ? [postM, s0 - 2 * postM - w] : [s1 + 2 * postM, L - postM - w];
    if (hi < lo - 1e-6) return false;
    const want = Math.max(lo, Math.min(hi, d.along - w / 2)), clear = (at: number) => at >= lo - 1e-6 && at <= hi + 1e-6 && !wall.some(o => at < o.a1 + 2 * postM - 1e-9 && at + w > o.a0 - 2 * postM + 1e-9);
    const spot = [want, ...wall.flatMap(o => [o.a1 + 2 * postM, o.a0 - 2 * postM - w])].filter(at => clear(at) && Math.abs(at - (d.along - w / 2)) <= reach).sort((x, y) => Math.abs(x - want) - Math.abs(y - want))[0];
    if (spot === undefined) return false;
    wall.push(bayOf(d, spot));
    return true;
  };
  const inFront: Door[] = [], left: Door[] = [];
  for (const d of [...placed].sort((p, q) => p.along - q.along)) {
    const w = wide(d), bay = (a0: number) => bayOf(d, a0);
    if (d.along < s0 - slack || d.along > s1 + slack) {
      // Beside the front: clear of its end post, of the wall's end and of the door before it.
      // Where the wall there is too narrow for it, the front gives way by what the door lacks (Kaldi, Van Woustraat).
      const start = d.along < s0, lack = w - (start ? s0 - 3 * postM : L - s1 - 3 * postM);
      if (lack > 0 && lack < w && !bays.length && s1 - s0 - lack >= minGlassM + 2 * endPostM) { if (start) s0 += lack; else s1 -= lack; }
      inWall(d, start, Infinity);
      continue;
    }
    const min = s0 + endPostM, max = s1 - endPostM - w;
    if (max < min) { left.push(d); continue; }
    inFront.push(d);
    // A strip too narrow for a pane at the front's end goes: the door moves up to the end post.
    let a0 = Math.max(min, Math.min(max, d.along - w / 2));
    if (a0 - min < stripM) a0 = min; else if (max - a0 < stripM) a0 = max;
    // Where it would touch the door before it, or leave the shop no pane, it moves by at most `shiftM`: past that door, or to an end.
    const prev = bays[bays.length - 1], fits = (at: number) => at >= min - 1e-9 && at <= max + 1e-9 && (!prev || at >= prev.a1 + 2 * postM - 1e-9)
      && glassM([...bays, bay(at)]) >= minGlassM;
    const spots = [a0, ...(prev ? [prev.a1 + 2 * postM] : []), min, max].filter(at => fits(at) && Math.abs(at - a0) <= shiftM);
    if (!spots.length) { left.push(d); continue; }
    const next = bay(spots.sort((x, y) => Math.abs(x - a0) - Math.abs(y - a0))[0]);
    bays.push(next);
  }
  // A door the row above had no room for: all the front's doors move together, each past the one before it and the last
  // back inside the end post (two doors read side by side at the right end); else it stands in the wall beside the front.
  if (left.some(d => inFront.includes(d))) {
    const at: number[] = [];
    inFront.forEach((d, i) => at.push(Math.max(s0 + endPostM, d.along - wide(d) / 2, i ? at[i - 1] + wide(inFront[i - 1]) + 2 * postM : 0)));
    for (let i = at.length - 1; i >= 0; i--) at[i] = Math.min(at[i], (i < at.length - 1 ? at[i + 1] - 2 * postM : s1 - endPostM) - wide(inFront[i]));
    const row = inFront.map((d, i) => bayOf(d, at[i]));
    if (at[0] >= s0 + endPostM - 1e-9 && inFront.every((d, i) => Math.abs(at[i] - (d.along - wide(d) / 2)) <= shiftM) && glassM(row) >= minGlassM) {
      bays.splice(0, bays.length, ...row);
      left.splice(0, left.length, ...left.filter(d => !inFront.includes(d)));
    }
  }
  for (const d of left) { const near = d.along <= (s0 + s1) / 2; if (!inWall(d, near, 2 * shiftM)) inWall(d, !near, 2 * shiftM); }
  return { s0, s1, bays, wall };
}

/** The pieces of a front [s0, s1] its shop keeps beside its door bays (each bay with its posts). */
export function piecesBeside(s0: number, s1: number, bays: ReadonlyArray<{ a0: number; a1: number }>): Array<[number, number]> {
  const out: Array<[number, number]> = []; let at = s0;
  for (const b of [...bays].sort((p, q) => p.a0 - q.a0)) { if (b.a0 - at > 1e-3) out.push([at, b.a0]); at = Math.max(at, b.a1); }
  if (s1 - at > 1e-3) out.push([at, s1]);
  return out;
}

/** One read door for `sameDoors`: metres on the ground, `inM` how far it stands inside its own building's front. */
export type ReadDoorAt = { pand: string; x: number; y: number; inM: number; porch?: HomePorch };
/**
 * A door at a party wall shows in the photos of both neighbours, so it is read twice (Klein & Co beside Tulp, Amstelveenseweg:
 * one open stair drawn as two). Two reads of different buildings within `HOME_DOOR.sameM` (`sameStairM` for two open stairs,
 * whose depth hides their middle: 12 of 12 up to 2 m were one, 3 of 6 beyond were two) are one door. It stays with the building it stands
 * deepest in. Returns the indexes to drop.
 */
export function sameDoors(doors: readonly ReadDoorAt[]): number[] {
  const pairs: Array<[number, number, number]> = [], cells = new Map<string, number[]>(), cell = (v: number) => Math.floor(v / 2);
  doors.forEach((d, i) => {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get(`${cell(d.x) + a},${cell(d.y) + b}`) ?? []) {
      const o = doors[j], m = Math.hypot(d.x - o.x, d.y - o.y), stairs = !!d.porch?.startsWith('ps') && !!o.porch?.startsWith('ps');
      if (o.pand !== d.pand && m <= (stairs ? HOME_DOOR.sameStairM : HOME_DOOR.sameM)) pairs.push([m, j, i]);
    }
    const k = `${cell(d.x)},${cell(d.y)}`; cells.set(k, [...cells.get(k) ?? [], i]);
  });
  const drop = new Set<number>(), kept = new Set<number>();
  for (const [, i, j] of pairs.sort((p, q) => p[0] - q[0])) {
    if (drop.has(i) || drop.has(j) || kept.has(i) || kept.has(j)) continue;
    const out = doors[i].inM < doors[j].inM ? i : j;
    drop.add(out); kept.add(out === i ? j : i);
  }
  return [...drop];
}

/** Leaf colours as the 25 doors read show them: near-black most, then varnished wood, white and grey, red, dark green. */
export const HOME_DOOR_HEXES = ['#23252a', '#23252a', '#2a2826', '#2a2826', '#2f3338', '#8a5a34', '#7a4a2c', '#dcd8cd', '#a9aeb0', '#6e2a24', '#2f4636'] as const;
/** Two doors in five carry the shopfront's own paint; the rest keep the house's. */
export function homeDoorHex(seed: string, frameHex: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  h = (h ^ (h >>> 15)) >>> 0;
  return h % 5 < 2 ? frameHex : HOME_DOOR_HEXES[(h >>> 4) % HOME_DOOR_HEXES.length];
}
