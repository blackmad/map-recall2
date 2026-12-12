/**
 * Centrum look (lane centrum-generic-20261211, David 2026-12-11: "better per-buurt generic buildings"): every undescribed
 * pre-1915 street-front pand in the ten Centrum wijken drawn as its own house-rows front, so a block of narrow canal houses
 * no longer reads as one slab with one window grid.
 *
 * Two sources, in this order:
 *   1. the held centrum and belt looks (data/buurt-generators/{belt,jordaan,nieuwmarkt-lastage,de-weteringschans}: per-pand
 *      records from the D1 reads and donors, 14/15 blind against today in November), kept as staged;
 *   2. for every other pand, a front from its own measured facts (BAG width and year, 3DBAG eaves and ridge, the register's
 *      gable, year and finish, a measured wall sample) with whatever is unstated taken from the wijk x period prior measured on
 *      those same held looks (crown family, cornice and dress, glazing, white frames, wall family, storey pitch). A prior is
 *      chosen once per series (a run of one design: buurtGenerator/rows.ts), never per field per pand, and every field it
 *      sets is labelled `period-default` with the prior and its sample size.
 *
 * Each pand keeps its own front: its own width (the BAG plot), its own top from 3DBAG, its own crown, a party wall at
 * every plot line (each record is one pand). Pure: no fs, no DOM.
 *
 * Two kit uses close what drew the slab (diagnosis 2026-12-11, Prins Hendrikkade 176, pand 0363100012181611):
 *  - the roof behind: a cornice front with no roof storey draws a flat lid at its top (rowFront.ts), so a block of
 *    cornice fronts reads as one flat box from above. Every look front under a 3DBAG crown (ridge over eaves >= ROOF_MIN_RISE_M)
 *    states a `pitched` roof storey at that rise (the hipped roof on the fitted box, roofMesh rowRoof);
 *  - a wide old pand (BAG merged several houses: 27 m at Prins Hendrikkade 176, one flat box, one window grid) with no
 *    register statement is split into sub-fronts at the series' house width, each with its own wall and crown, parted by
 *    party-wall breaks (the kit's `subFronts`, drawn by threeBuildingMesh since lane 2's HD22/24).
 */
import type { RowFrontRecord, RowSeriesDraw, RowCrownFamily } from '../houseLine/rowFront.ts';
import { beltBays, frontTopM, hash32 } from '../beltLook/donors.ts';
import { JUDGED_PALETTE, brickFromSample, lchOf, variedTone, type JudgedFamily } from '../houseSpec/judgedColour.ts';
import { ROW_SASH } from '../houseLine/rowSeries.ts';
import type { CentrumWijk } from './census.ts';

export const LOOK_ID = 'centrum-look';
export const LOOK_REF = 'centrum look (lane centrum-generic-20261211, src/canalRecall/centrumLook)';
/** The held looks the priors are measured on. */
export const HELD_LOOKS = ['belt', 'jordaan', 'nieuwmarkt-lastage', 'de-weteringschans'] as const;
export type HeldLook = (typeof HELD_LOOKS)[number];
/** Which held looks a wijk's prior pools (its own first; wijken without a look take their nearest neighbours in kind). */
export const WIJK_PRIOR: Readonly<Record<CentrumWijk, readonly HeldLook[]>> = {
  AA: ['jordaan', 'belt'], AB: ['jordaan'], AC: ['belt'], AD: ['nieuwmarkt-lastage', 'belt'], AE: ['nieuwmarkt-lastage', 'belt'],
  AF: ['nieuwmarkt-lastage'], AG: ['belt'], AH: ['de-weteringschans'], AJ: ['de-weteringschans', 'nieuwmarkt-lastage'], AK: ['nieuwmarkt-lastage', 'jordaan'],
};
/** The look's limits: pands built after MAX_YEAR, fronts wider than MAX_FRONT_M or with eaves outside EAVES_M stay generic. */
/** maxYear 1850 (integrator 2026-12-11, round 46): window design and wall tone of generic 1860-1914 and post-war houses
 *  belong to the depth/row-colour lane (look/c19Windows.ts, look/wallFamilies.ts); this look draws the pre-1851 houses. */
export const LIMITS = { maxYear: 1850, maxFrontM: 20, minFrontM: 2.2, eavesM: [5, 30] as const, narrowM: 8.5, gableMinRiseM: 2, gableMaxRiseM: 6.5, gableBeforeYear: 1800 } as const;
/** A roof storey is stated when 3DBAG's ridge stands this far over its eaves (m); its rise is clamped to ROOF_RISE_M. */
export const ROOF_MIN_RISE_M = 1.5;
export const ROOF_RISE_M = [1.5, 7] as const;
/** Wide old pands split into houses: built up to SPLIT.maxYear (or undated), front SPLIT.minM..maxM, no register
 *  statement; houses of the series' median narrow front (else SPLIT.houseM), 2..maxN of them. */
export const SPLIT = { maxYear: 1850, minM: 11, maxM: 45, houseM: 6.4, maxN: 7 } as const;
/** The 3DBAG roof storey for a front: pitched at the measured rise, or none when 3DBAG shows no crown. */
export function roofStoreyFor(eavesM: number | null, ridgeM: number | null, roofSlot?: string | null): { storey: NonNullable<RowSeriesDraw['roofStorey']>; why: string } {
  const rise = eavesM !== null && ridgeM !== null ? ridgeM - eavesM : 0;
  if (!(rise >= ROOF_MIN_RISE_M)) return { storey: { kind: 'none', riseM: 0, dormers: [] }, why: `no 3DBAG crown over the eaves (${rise.toFixed(1)} m): no roof storey` };
  const riseM = +Math.min(ROOF_RISE_M[1], Math.max(ROOF_RISE_M[0], rise)).toFixed(2), material = roofSlot === 'slate' ? 'slate' as const : 'tile' as const;
  return { storey: { kind: 'pitched', riseM, material, dormers: [] }, why: `3DBAG ridge ${ridgeM} m over eaves ${eavesM} m: a pitched roof storey of ${riseM} m (${roofSlot === 'slate' ? 'slate, the roof-facts slot' : 'tile, the period default'})` };
}
/** A hex lightened or darkened by `f` (0.93 = 7 % darker), per channel. */
export function shadeHex(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16), c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(v * f))));
  return '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
}
/** The houses of a split pand (fractions `fr`). BAG merges a row of houses into one pand; the houses in it differ, as
 *  their neighbours on the street do (Prins Hendrikkade 176, David's 2026-12-11 shot: a 27 m slab where the street has
 *  four fronts). None is stated, so each takes a period default by its own seed:
 *  - its wall: a tone of the pand's wall (a HOUSE_TONES step, not its neighbour's), or one in five (never the first)
 *    a painted front from HOUSE_PAINTS;
 *  - its cornice line: the pand's line `topM`, or stepped down by HOUSE_DROPS_M (the first house and the tallest stay at
 *    `topM`, so the pand's height is 3DBAG's); a lower front steps down to its line (rowRaisedFronts). Under a pitched
 *    roof storey (`roofed`) every house keeps `topM`: the roof stands on the series line.
 *  No gable: none is stated for a house inside a pand. Party-wall breaks part the houses. */
export const HOUSE_PAINTS = ['#e8e2d4', '#d6cfbf', '#33383a', '#5d625e'] as const;
export const HOUSE_DROPS_M = [0, 0, 0.8, 1.5, 2.2] as const;
export const HOUSE_TONES = [0.78, 0.9, 1.12, 1.26] as const;
export function houseSubFronts(fr: readonly number[], f: { pandId: string; topM: number; wallHex: string; roofed?: boolean }): NonNullable<RowFrontRecord['subFronts']> {
  const n = fr.length - 1;
  let prevTone = -1;
  return fr.slice(1).map((a1, i) => {
    const u = (k: string) => unit(`${f.pandId}:house:${i}:${k}`);
    const painted = i > 0 && u('painted') < 0.2;
    // A brick house's tone is a step of HOUSE_TONES, never its left neighbour's (two alike would read as one front).
    let tone = Math.floor(u('tone') * HOUSE_TONES.length);
    if (tone === prevTone) tone = (tone + 1) % HOUSE_TONES.length;
    prevTone = i === 0 || painted ? -1 : tone;
    const wallHex = i === 0 ? f.wallHex : painted ? HOUSE_PAINTS[Math.floor(u('paint') * HOUSE_PAINTS.length)] : shadeHex(f.wallHex, HOUSE_TONES[tone]);
    const drop = i === 0 || n < 2 || f.roofed ? 0 : HOUSE_DROPS_M[Math.floor(u('drop') * HOUSE_DROPS_M.length)];
    const line = +Math.max(f.topM - drop, f.topM * 0.75).toFixed(2);
    return { a0: +fr[i].toFixed(4), a1: +a1.toFixed(4), wallHex, eavesM: line, topM: line };
  });
}
/** A wide pand's houses on whole bays: n houses of about `houseM`, B bays of about BAY_M shared out (2 or more each, the
 *  extra bays to houses by the pand's id), fractions at bay lines so the pand's even window grid never crosses a party
 *  wall. Returns the fractions and the bay count. */
export const BAY_M = 2.4;
export function splitHouses(pandId: string, widthM: number, houseM: number): { fr: number[]; bays: number; houseBays: number[] } {
  const n = Math.max(2, Math.min(SPLIT.maxN, Math.round(widthM / houseM)));
  const B = Math.max(2 * n, Math.round(widthM / BAY_M));
  const houseBays = Array.from({ length: n }, () => Math.floor(B / n));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => unit(`${pandId}:bay:${a}`) - unit(`${pandId}:bay:${b}`));
  const extra = B - houseBays.reduce((x, y) => x + y, 0);
  for (let k = 0; k < extra; k++) houseBays[order[k % n]]++;
  let acc = 0;
  const fr = [0, ...houseBays.map(b => +((acc += b) / B).toFixed(4))];
  fr[n] = 1;
  return { fr, bays: B, houseBays };
}
export type Period = 'p1600' | 'p1700' | 'p1800' | 'p1860' | 'all';
export const periodOfYear = (y: number | null): Period => (y === null || y >= 1860 ? (y === null ? 'p1700' : 'p1860') : y < 1700 ? 'p1600' : y < 1800 ? 'p1700' : 'p1800');

/** One held-look record, flattened for the priors (the script joins the pand's BAG facts). */
export interface PriorSample {
  look: HeldLook; year: number | null; crown: RowCrownFamily; gableable: boolean; narrow: boolean;
  cornice?: string; corniceDress?: RowSeriesDraw['corniceDress']; glazing?: string; whiteFrames?: boolean; wallFamily?: JudgedFamily;
  /** eaves / storeys (m). */
  pitchM?: number;
}
type Dist<T extends string> = Array<[T, number]>;
export interface Prior {
  n: number;
  /** Share of gableable narrow fronts that the looks draw gabled. */
  gableShare: number; gableN: number;
  gables: Dist<RowCrownFamily>;
  cornice: Dist<string>; corniceDress: Array<[string, number]>;
  glazing: Dist<string>; whiteFrames: number; walls: Dist<JudgedFamily>; pitchM: number;
}
export type Priors = Map<string, Prior>;
const priorKey = (look: string, p: Period) => `${look}|${p}`;

function dist<T extends string>(xs: readonly (T | undefined)[]): Dist<T> {
  const c = new Map<T, number>();
  for (const x of xs) if (x) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
const median = (xs: number[]) => { const v = [...xs].sort((a, b) => a - b), m = v.length >> 1; return v.length ? (v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2) : NaN; };

/** Priors per held look x period (and `all` per look), measured on the held looks' own records. */
export function buildPriors(samples: readonly PriorSample[]): Priors {
  const out: Priors = new Map();
  const groups = new Map<string, PriorSample[]>();
  for (const s of samples) for (const k of [priorKey(s.look, periodOfYear(s.year)), priorKey(s.look, 'all' as Period)]) (groups.get(k) ?? groups.set(k, []).get(k)!).push(s);
  for (const [k, g] of groups) {
    const able = g.filter(s => s.gableable && s.narrow), gabled = able.filter(s => s.crown !== 'cornice' && s.crown !== 'raised-cornice-dormer');
    const corn = g.filter(s => s.crown === 'cornice');
    out.set(k, {
      n: g.length, gableN: able.length, gableShare: able.length ? gabled.length / able.length : 0,
      gables: dist(g.filter(s => s.crown !== 'cornice' && s.crown !== 'raised-cornice-dormer').map(s => s.crown)),
      cornice: dist(corn.map(s => s.cornice ?? 'none')),
      corniceDress: dist(corn.map(s => (s.corniceDress ? JSON.stringify(s.corniceDress) : 'none'))),
      glazing: dist(g.map(s => s.glazing)), whiteFrames: g.length ? g.filter(s => s.whiteFrames).length / g.length : 0.8,
      walls: dist(g.map(s => s.wallFamily)), pitchM: median(g.flatMap(s => (s.pitchM && s.pitchM > 2.4 && s.pitchM < 5.5 ? [s.pitchM] : []))) || 3.6,
    });
  }
  return out;
}
/** The pooled prior of a wijk and period: its looks' period priors added, falling back to the looks' all-period priors under MIN_N. */
export const MIN_N = 25;
export function priorFor(priors: Priors, wijk: CentrumWijk, period: Period): { prior: Prior; ref: string } | null {
  const looks = WIJK_PRIOR[wijk];
  for (const p of [period, 'all' as Period]) {
    const parts = looks.flatMap(l => { const x = priors.get(priorKey(l, p)); return x ? [[l, x] as const] : []; });
    const n = parts.reduce((s, [, x]) => s + x.n, 0);
    if (n < MIN_N && p !== 'all') continue;
    if (!parts.length) continue;
    return { prior: parts.length === 1 ? parts[0][1] : pool(parts.map(([, x]) => x)), ref: `${parts.map(([l]) => l).join('+')} ${p === 'all' ? 'all periods' : p.slice(1) + 's'} (n=${n})` };
  }
  return null;
}
function addDist<T extends string>(ds: readonly Dist<T>[]): Dist<T> {
  const c = new Map<T, number>();
  for (const d of ds) for (const [k, v] of d) c.set(k, (c.get(k) ?? 0) + v);
  return [...c.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
function pool(ps: readonly Prior[]): Prior {
  const n = ps.reduce((s, p) => s + p.n, 0), gn = ps.reduce((s, p) => s + p.gableN, 0);
  return {
    n, gableN: gn, gableShare: gn ? ps.reduce((s, p) => s + p.gableShare * p.gableN, 0) / gn : 0,
    gables: addDist(ps.map(p => p.gables)), cornice: addDist(ps.map(p => p.cornice)), corniceDress: addDist(ps.map(p => p.corniceDress as Dist<string>)),
    glazing: addDist(ps.map(p => p.glazing)), whiteFrames: ps.reduce((s, p) => s + p.whiteFrames * p.n, 0) / n, walls: addDist(ps.map(p => p.walls)),
    pitchM: ps.reduce((s, p) => s + p.pitchM * p.n, 0) / n,
  };
}
/** A deterministic pick from a distribution by a seed string (weights as measured). */
export function pick<T extends string>(d: Dist<T>, seed: string): T | undefined {
  const total = d.reduce((s, [, w]) => s + w, 0);
  if (!total) return undefined;
  let u = unit(seed) * total;
  for (const [k, w] of d) { if (u < w) return k; u -= w; }
  return d[d.length - 1][0];
}
/** FNV-1a mixed by murmur3's finaliser: FNV alone leaves the high bits of near-identical seeds together. */
export function unit(seed: string): number {
  let h = hash32(seed);
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return (h >>> 0) / 0x100000000;
}

/** A pand the look may draw, with its own facts. */
export interface CentrumTarget {
  pandId: string; wijk: CentrumWijk; buurt: string;
  /** BAG year, or the register's facade year when it states one. */
  year: number | null;
  eavesM: number | null; ridgeM: number | null; heightM: number | null; roofCode: number | null; roofSlot?: string | null;
  front: { street: string; lengthM: number };
  /** The street row (buurtGenerator/rows.ts) and the series (one design) it belongs to. */
  row: string; series: string;
  /** What the register states: a gable (roofMesh shape or crown family), the wall material, a hoist. */
  register?: { gable?: string; wallMaterial?: string; hoist?: boolean };
  /** A measured wall sample (look/wall-families.json): hex. */
  wallSample?: string;
  /** The ground storey is a shop (the shopfronts decorator stamped one). */
  shop?: boolean;
  /** The wall the default path draws for this pand today (look/wallFamilies.ts wallFamilyFor: the run's measured wall,
   *  the pand's own reading, else the run's brick draw), read, not decided, by the look (stage.ts). */
  defaultWall?: { hex: string; family: string; painted: boolean; source: string };
}
/** Register gable words (roofMesh GableShape / spec gable) -> row crown family. */
export const REGISTER_FAMILY: Readonly<Record<string, RowCrownFamily>> = {
  step: 'step', neck: 'neck', raisedNeck: 'neck', 'raised-neck': 'neck', bell: 'bell', clock: 'bell', spout: 'spout', plain: 'point', point: 'point',
  cornice: 'cornice', flat: 'cornice',
};
const PAINT: ReadonlySet<JudgedFamily> = new Set(['painted-white', 'cream-render', 'pale-grey-stucco', 'painted-dark', 'painted-black', 'grey-stone', 'sandstone'] as JudgedFamily[]);
/** Gable rises the looks draw (m), capped by the 3DBAG crown. */
export const FAMILY_RISE: Readonly<Record<string, number>> = { neck: 3.2, bell: 2.8, step: 4.0, point: 3.5, spout: 3.0 };

export interface GenerateResult { records: RowFrontRecord[]; skipped: Array<{ pandId: string; reason: string }> }

/**
 * Fronts for the targets. Targets are grouped by series; a series' design (glazing, frames, cornice, wall family, gable
 * family) is one choice from its prior, keyed on the series id, and each member then takes its own measured height,
 * width, bays and crown rise.
 */
export function generateCentrumLook(targets: readonly CentrumTarget[], priors: Priors): GenerateResult {
  const records: RowFrontRecord[] = [], skipped: GenerateResult['skipped'] = [];
  const bySeries = new Map<string, CentrumTarget[]>();
  for (const t of targets) (bySeries.get(t.series) ?? bySeries.set(t.series, []).get(t.series)!).push(t);
  for (const [sid, members] of [...bySeries.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    const years = members.map(m => m.year).filter((y): y is number => y !== null).sort((a, b) => a - b);
    const year = years.length ? years[years.length >> 1] : null;
    const period = periodOfYear(year);
    const pr = priorFor(priors, members[0].wijk, period);
    if (!pr) { for (const m of members) skipped.push({ pandId: m.pandId, reason: 'no prior' }); continue; }
    const { prior, ref } = pr;
    const def = (what: string) => `period-default: ${LOOK_REF}: ${what} from the ${ref} prior of the held looks`;
    // The series' one design.
    const glazingKind = pick(prior.glazing, `${sid}:glazing`) ?? 'tall-upper';
    const whiteFrames = unit(`${sid}:frames`) < prior.whiteFrames;
    const corniceKind = (pick(prior.cornice, `${sid}:cornice`) ?? 'simple') as RowSeriesDraw['cornice'];
    const dressPick = pick(prior.corniceDress as Dist<string>, `${sid}:dress`);
    const corniceDress = dressPick && dressPick !== 'none' ? JSON.parse(dressPick) as RowSeriesDraw['corniceDress'] : undefined;
    const sample = members.map(m => m.wallSample).find(s => !!s && /^#[0-9a-f]{6}$/i.test(s));
    const registerPaint = members.some(m => /stucco|plaster|paint/i.test(m.register?.wallMaterial ?? ''));
    let wallFamily: JudgedFamily, wallWhy: string;
    // The wall first from the street itself: the members' default-path walls (their runs' measured walls or run draws),
    // so a look front never turns a red-brown run yellow (blind A/B round 1, Nieuwe Prinsengracht). The family below
    // then only names the finish; each member draws its own default hex.
    const walled = members.filter(m => m.defaultWall);
    const seriesWallHex = walled.length ? walled[0].defaultWall!.hex : null;
    const paintedRun = walled.length > 0 && walled.filter(m => m.defaultWall!.painted).length * 2 > walled.length;
    if (walled.length * 2 >= members.length && walled.length) { wallFamily = paintedRun ? 'painted-white' : 'brown-brick'; wallWhy = `the street's own wall: the default path's run wall per member (look/wallFamilies.ts wallFamilyFor, ${walled[0].defaultWall!.source})`; }
    else if (sample) { wallFamily = brickFromSample(lchOf(sample)); wallWhy = `the series' measured wall sample ${sample} (look/wall-families.json)`; }
    else if (registerPaint) {
      const paints = prior.walls.filter(([f]) => PAINT.has(f));
      wallFamily = pick(paints.length ? paints : [['painted-white', 1]] as Dist<JudgedFamily>, `${sid}:wall`)!; wallWhy = def(`the register's painted/stucco finish, the paint family`);
    } else { wallFamily = pick(prior.walls, `${sid}:wall`) ?? 'brown-brick'; wallWhy = def('the wall family'); }
    const material: 'brick' | 'painted-brick' | 'stucco' = walled.length * 2 >= members.length && walled.length ? (paintedRun ? 'painted-brick' : 'brick') : PAINT.has(wallFamily) ? (/stucco|render/.test(wallFamily) ? 'stucco' : 'painted-brick') : 'brick';
    // The series' house width: its narrow members' median front, else the period default.
    const narrowW = members.map(m => m.front.lengthM).filter(w => w >= 3 && w < LIMITS.narrowM);
    const houseM = narrowW.length >= 2 ? median(narrowW) : SPLIT.houseM;
    for (const t of members) {
      const w = t.front.lengthM;
      if (t.year !== null && t.year > LIMITS.maxYear) { skipped.push({ pandId: t.pandId, reason: `built ${t.year}` }); continue; }
      const splits = !t.register?.gable && (t.year === null || t.year <= SPLIT.maxYear) && w >= SPLIT.minM && w <= SPLIT.maxM;
      if (!(w >= LIMITS.minFrontM && (w <= LIMITS.maxFrontM || splits))) { skipped.push({ pandId: t.pandId, reason: `front ${w.toFixed(1)} m` }); continue; }
      const top = frontTopM(t.eavesM, t.heightM, t.ridgeM);
      if (top === null || top < LIMITS.eavesM[0] || top > LIMITS.eavesM[1]) { skipped.push({ pandId: t.pandId, reason: `front top ${top}` }); continue; }
      const rise = t.eavesM !== null && t.ridgeM !== null ? t.ridgeM - t.eavesM : 0;
      const able = rise >= LIMITS.gableMinRiseM && t.roofCode !== 1 && t.roofCode !== 2;
      const narrow = w < LIMITS.narrowM;
      const reg = t.register?.gable ? REGISTER_FAMILY[t.register.gable] : undefined;
      let family: RowCrownFamily = 'cornice', crownWhy: string;
      if (reg && reg !== 'cornice' && able) { family = reg; crownWhy = `the register's ${t.register!.gable} gable, 3DBAG crown ${rise.toFixed(1)} m`; }
      else if (reg) { crownWhy = reg === 'cornice' ? `the register's cornice` : `the register's ${t.register!.gable} gable held: no 3DBAG crown (${rise.toFixed(1)} m)`; }
      else crownWhy = `no gable stated (a gable is drawn only where the register states its kind): a cornice front`;
      const gabled = family !== 'cornice';
      // Heights in the pand's own datum: a gable's foot under its apex at the ridge; a cornice at the front top.
      const riseM = gabled ? +Math.min(Math.max(rise, LIMITS.gableMinRiseM), FAMILY_RISE[family] ?? 3.2, LIMITS.gableMaxRiseM).toFixed(2) : 0;
      const topM = gabled ? +Math.min(t.ridgeM ?? top, top + riseM).toFixed(2) : +top.toFixed(2);
      const eavesM = gabled ? +(topM - riseM).toFixed(2) : topM;
      const storeys = Math.max(2, Math.min(7, Math.round(eavesM / prior.pitchM)));
      // A wide old pand: houses of the series' width on whole bays (houseSubFronts: each its own wall and line, no gable),
      // parted by party-wall breaks; the pand keeps its 3DBAG roof.
      const sp = splits && !gabled ? splitHouses(t.pandId, w, houseM) : null;
      const memberWall = t.defaultWall?.hex ?? seriesWallHex ?? variedTone(wallFamily, t.pandId);
      const roof = roofStoreyFor(eavesM, t.ridgeM, t.roofSlot);
      const subFronts = sp ? houseSubFronts(sp.fr, { pandId: t.pandId, topM: top, wallHex: memberWall, roofed: roof.storey.kind === 'pitched' }) : undefined;
      const bays = sp ? sp.bays : beltBays(w);
      // A gabled front's roof rises from the gable's foot to its apex (the saddle behind the gable).
      if (gabled && roof.storey.kind === 'pitched') roof.storey.riseM = +(topM - eavesM).toFixed(2);
      const doorSide = (['left', 'right', 'left', 'right', 'centre'] as const)[Math.floor(unit(`${t.pandId}:door`) * (bays >= 3 ? 5 : 4))];
      const series: RowSeriesDraw = {
        id: `${LOOK_ID}-${sid}`, omitExtras: ['wall-anchors'], cornice: gabled ? 'none' : corniceKind,
        ...(gabled || !corniceDress ? {} : { corniceDress }),
        roofStorey: roof.storey,
        door: { side: doorSide, index: doorSide === 'left' ? 0 : doorSide === 'right' ? bays - 1 : bays >> 1, bays },
        shop: !!t.shop,
        glazing: { kind: glazingKind, frameM: 0.09, barM: 0.035 },
        look: { bays, year, heightM: eavesM, seed: `${LOOK_ID}-${sid}:${glazingKind}`, whiteFrames, ...(ROW_SASH[glazingKind] ? { sash: ROW_SASH[glazingKind] } : {}) },
      };
      const crown: RowFrontRecord['crown'] = gabled
        ? { family, riseM, ...(family === 'neck' || family === 'bell' ? { atticWindows: 1 } : {}), ...(t.register?.hoist ? { hoist: true } : {}), dress: 'belt' }
        : { family: 'cornice' };
      records.push({
        pandId: t.pandId, topM, eavesM, crown, storeys, bays, confidence: 0.3,
        sources: {
          record: `${LOOK_ID} ${t.buurt} ${t.front.street} series ${sid}`,
          eaves: gabled ? `3DBAG ridge ${t.ridgeM} m, the gable's foot ${riseM} m under it` : `3DBAG front top ${top.toFixed(2)} m (beltLook frontTopM)`,
          crown: crownWhy, storeys: def(`storeys at the measured pitch ${prior.pitchM.toFixed(2)} m`), bays: `the plot width ${w.toFixed(2)} m (beltLook beltBays)`,
          design: def('glazing, white frames, cornice and dress'), wall: t.defaultWall ? `the default path's wall ${t.defaultWall.hex} (${t.defaultWall.family}, ${t.defaultWall.source}; look/wallFamilies.ts wallFamilyFor)` : `judged ${wallFamily} (${wallWhy})`, roof: roof.why,
          ...(subFronts ? { subFronts: def(`${subFronts.length} houses of the series' house width ${houseM.toFixed(1)} m on a ${w.toFixed(1)} m pand with no register statement (BAG merges houses); each house's wall family and crown`) } : {}),
        },
        ...(subFronts ? { subFronts } : {}),
        series, wall: { hex: memberWall, source: 'judged', finish: material }, spanM: +w.toFixed(2),
      } as RowFrontRecord);
    }
  }
  return { records, skipped };
}
export const JUDGED = JUDGED_PALETTE;
