/**
 * Lean faces, souterrain and stoop from the strip's window rows (openingRows.ts; David 2026-12-01 on koninginneweg-5-13:
 * four rows of windows per house, a half-height souterrain at the foot under a raised ground floor reached by a stone
 * stoop, drawn as three full storeys over a 1 m plinth with the doors at the street).
 *
 * The vocabulary already says all of it (buildingRecipe/intent.ts): `souterrain: true` with a basement makes the basement
 * a storey of its own (fit.ts: its lights 0.3-0.88 of it, the door on the bel-etage over it), `storeyHeights` with one
 * entry more than `storeys` weights the souterrain first, `basement: stoop-and-windows` draws the stoop up to the door and
 * `stoop.steps` its risers. `settleSouterrain` writes them per design where the design's plots read a souterrain by
 * consensus, with a receipt in the design's notes. Two cases, told apart by the model's own storeys (facade-compare):
 *
 *  - `add`: the drawn ground storey is the bel-etage (its top over the strip's bel-etage windows): the souterrain goes
 *    under it, weighted to the strip's floor line (koninginneweg-5-13 d3: a 0.9 m plinth under a 4.1 m ground storey);
 *  - `convert`: the drawn ground storey IS the souterrain (its top under the strip's bel-etage sill + `convertM`): the
 *    author counted it as a storey (d2: a 2.2 m ground storey of short windows with the door at the street). It becomes
 *    the souterrain: one storey fewer, the authored ground weight rescaled to the floor line, every storey-indexed field
 *    moved down one storey (`shiftStoreys`).
 *
 * The basement: `stoop-and-windows` where the ground has a door of its own (not `basementDoor`), else `windows`. A design
 * with a ground variant carrying a shopfront or ground front gets nothing (receipt). Pure: mutates `fd`.
 */
import type {FaceDesigns} from './designs.ts';
import {OPENING_ROWS, type DesignRows} from './openingRows.ts';
import type {CheckResult} from './selfCheck.ts';

export const SOUTERRAIN = {
  /** `convert` when the drawn ground storey ends under the strip's bel-etage sill plus this (m). */
  convertM: 0.6,
  /** Stoop risers: the souterrain height over this rise, 2..16 (stoop.ts STOOP.riseM). */
  riseM: 0.18,
  /** The check: the drawn souterrain within this of the strip's floor line (m). */
  checkM: 0.6,
  /** The kit's default storey factors (fit.ts layoutFront): ground 1.1 (1.32 with tallGround), uppers 0.96^k. */
  groundFactor: 1.1, tallGroundFactor: 1.32, upperDecay: 0.96,
} as const;

const r2 = (v: number) => +v.toFixed(2);
const paleWallRatio = OPENING_ROWS.paleWallRatio;
type Obj = Record<string, unknown>;

/** Per design, what the model draws today (facade-compare / report, median over the design's plots). */
export interface DrawnGround { /** Top of the drawn ground storey (basement + ground) over the street. */ groundTopM: number; /** Wall top where full storeys end (the compiled eaves). */ eavesM: number }

export interface SouterrainSettlement { design: string; mode: 'add' | 'convert' | 'skip'; changes: Obj; receipt: string }

/** Storey-indexed list fields (0-based storey numbers) the `convert` case moves down one storey. */
const STOREY_LISTS = ['archedStoreys', 'surroundStoreys', 'bandStoreys', 'courseStoreys', 'blankStoreys', 'glazedStoreys'];
/** Records keyed by storey index ("last" stays). */
const STOREY_RECORDS = ['storeyWindows', 'storeyBays', 'storeyAxes', 'storeyBayWidths', 'storeyWindowWidths', 'storeyPairs'];
/** Per-storey arrays, ground first: the ground entry is dropped. */
const PER_STOREY = ['windowHeights', 'headLines', 'bays'];

const shiftList = (v: unknown[]) => v.every(x => typeof x === 'number') ? (v as number[]).filter(s => s > 0).map(s => s - 1) : v;
const plain = (v: unknown): v is Obj => !!v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype;
const rekey = (v: Obj) => Object.fromEntries(Object.entries(v).filter(([s]) => s === 'last' || +s > 0).map(([s, x]) => [s === 'last' ? s : String(+s - 1), x]));

/**
 * Move a front's storey-indexed fields down one storey (storey 1 becomes the ground): the known per-storey fields, and
 * any component carrying a `storeys` list (windowHead, balconies, bayWindows, wall anchors, ...) with the storey lists and
 * records inside it. A component whose only storey was the old ground goes. Returns the keys it changed.
 */
export function shiftStoreys(f: Obj): string[] {
  const changed: string[] = [];
  for (const [k, v] of Object.entries(f)) {
    if (STOREY_LISTS.includes(k) && Array.isArray(v)) { f[k] = shiftList(v); changed.push(k); }
    else if (STOREY_RECORDS.includes(k) && plain(v)) { f[k] = rekey(v); changed.push(k); }
    else if (PER_STOREY.includes(k) && Array.isArray(v)) { f[k] = v.slice(1); changed.push(k); }
    else if (plain(v) && Array.isArray(v.storeys)) {
      let s = shiftList(v.storeys) as number[];
      // A single-bay erker may not stand on the ground storey (intent.ts: storeys 1..; only a multi-bay timber oriel
      // may): the old bel-etage storey of a converted front drops out of it (162397's corner bay, read, not drawn).
      if (k === 'bayWindows' && !(v.oriel && v.bays !== undefined)) s = s.filter(x => x > 0);
      changed.push(k);
      if (!s.length) { delete f[k]; continue; }
      v.storeys = s;
      for (const [kk, vv] of Object.entries(v)) {
        if (/Storeys$/.test(kk) && Array.isArray(vv)) v[kk] = shiftList(vv);
        else if (/^storey[A-Z]/.test(kk) && plain(vv)) v[kk] = rekey(vv);
      }
    }
  }
  return changed;
}

/** The kit's default storey factors for `n` storeys (fit.ts), so a souterrain weight can lead them. */
export const defaultFactors = (n: number, tallGround = false) => [tallGround ? SOUTERRAIN.tallGroundFactor : SOUTERRAIN.groundFactor, ...Array.from({length: n - 1}, (_, k) => r2(SOUTERRAIN.upperDecay ** k))];

/** The souterrain weight that makes the kit draw it `floorM` high under a wall of `eavesM` whose storeys weigh `sum`. */
export const souterrainWeight = (floorM: number, eavesM: number, sum: number) => r2(floorM * sum / Math.max(1, eavesM - floorM));
/** The kit's storeyHeights bounds (intent.ts: each 0.4..6, the tallest at most 3x the lowest): the weight is kept inside. */
const boundWeight = (w: number, rest: number[]) => r2(Math.min(6, Math.max(w, 0.4, Math.ceil(Math.max(...rest) / 3 * 100) / 100)));

/**
 * Settle every design whose plots read a souterrain. `rows` per design (openingRows.ts designRows); `drawn` per design
 * the model's ground top and eaves; `stripBelSillM` per design the median bel-etage sill the strip read.
 */
export function settleSouterrain(fd: FaceDesigns, rows: Map<string, DesignRows>, drawn: Map<string, DrawnGround>, stripBelSillM: Map<string, number>): SouterrainSettlement[] {
  const out: SouterrainSettlement[] = [];
  for (const d of fd.designs) {
    const dr = rows.get(d.id), g = drawn.get(d.id), bel = stripBelSillM.get(d.id);
    if (!dr?.souterrain || !g || bel === undefined) continue;
    const s = dr.souterrain;
    // The body holding storeys and storeyHeights; the ground variants (own design: its first front).
    const body = (d.design ? d.design.fronts[0] : d.type?.body) as unknown as Obj | undefined;
    if (!body) continue;
    if (d.type && !Object.keys(d.type.grounds ?? {}).length) d.type.grounds = {main: {basement: 'none'}} as never;
    const grounds: Obj[] = d.design ? [body] : Object.values(d.type!.grounds!) as Obj[];
    const note = (receipt: string) => {
      const notes = (d.design ? d.design.notes : d.type?.notes) ?? [];
      const next = [...notes.filter(n => !n.startsWith('lean souterrain')), receipt];
      if (d.design) d.design.notes = next; else if (d.type) d.type.notes = next;
    };
    const readM = `strip rows: souterrain lights ${s.sillM}-${s.headM} m, bel-etage sill ${bel} m, floor line ${s.floorM} m (${dr.souterrainPlots} of ${dr.voters} voting plots, ${dr.read} read)`;
    if (grounds.some(x => x.shopfront || x.groundFront)) {
      const receipt = `lean souterrain: read, not drawn: ${readM}; a ground variant carries a shopfront or ground front, which stands on the street`;
      note(receipt); out.push({design: d.id, mode: 'skip', changes: {}, receipt});
      continue;
    }
    if (grounds.every(x => x.souterrain === true && x.basement !== 'none')) continue;
    const n = body.storeys as number, convert = g.groundTopM <= bel + SOUTERRAIN.convertM && n >= 2;
    const changes: Obj = {};
    const shifted: string[] = [];
    let heights: number[];
    if (convert) {
      // The authored ground storey is the souterrain: one storey fewer; its weight rescaled to the floor line. A window
      // head on "every storey above the ground" (no list) keeps the old storey 1, now the ground.
      const old = Array.isArray(body.storeyHeights) && body.storeyHeights.length === n ? (body.storeyHeights as number[]) : defaultFactors(n, !!body.tallGround);
      const wh = body.windowHead as Obj | undefined;
      if (wh && !Array.isArray(wh.storeys) && wh.kind !== 'flat') wh.storeys = Array.from({length: n - 1}, (_, k) => k + 1);
      for (const f of [body, ...grounds.filter(x => x !== body)]) shifted.push(...shiftStoreys(f));
      body.storeys = n - 1;
      changes.storeys = n - 1;
      const rest = old.slice(1);
      heights = [boundWeight(souterrainWeight(s.floorM, g.eavesM, rest.reduce((a, b) => a + b, 0)), rest), ...rest];
    } else {
      const old = Array.isArray(body.storeyHeights) && body.storeyHeights.length === n ? (body.storeyHeights as number[])
        : Array.isArray(body.storeyHeights) && body.storeyHeights.length === n + 1 ? (body.storeyHeights as number[]).slice(1)
        : defaultFactors(n, grounds.some(x => x.tallGround) || !!body.tallGround);
      heights = [boundWeight(souterrainWeight(s.floorM, g.eavesM, old.reduce((a, b) => a + b, 0)), old), ...old];
    }
    body.storeyHeights = heights;
    changes.storeyHeights = heights;
    // A brick souterrain wall (the strip's souterrain wall about as dark as the upper wall) stands on a low stone foot.
    const brick = s.wallRatio !== undefined && s.wallRatio < paleWallRatio;
    if (brick && body.plinth !== 'low') { body.plinth = 'low'; changes.plinth = 'low'; }
    const steps = Math.max(2, Math.min(16, Math.round(s.floorM / SOUTERRAIN.riseM)));
    const basements: string[] = [];
    for (const x of grounds) {
      const door = x.basementDoor === undefined;
      x.souterrain = true;
      x.basement = door ? 'stoop-and-windows' : 'windows';
      if (door) x.stoop = {...((x.stoop as Obj | undefined) ?? {}), steps};
      else delete x.stoop;
      basements.push(x.basement as string);
    }
    changes.souterrain = true;
    changes.basement = [...new Set(basements)].join(' | ');
    if (basements.includes('stoop-and-windows')) changes.stoop = {steps};
    const receipt = `lean souterrain (openingRows.ts, souterrain.ts ${convert ? 'convert' : 'add'}): ${readM}; drawn ground top ${g.groundTopM} m, eaves ${g.eavesM} m. `
      + (convert ? `The drawn ground storey was the souterrain: storeys ${n} -> ${n - 1}${shifted.length ? `, storey fields moved down (${[...new Set(shifted)].join(', ')})` : ''}; ` : 'A souterrain under the drawn ground storey; ')
      + `storeyHeights ${JSON.stringify(heights)} (souterrain first, weighted to the ${s.floorM} m floor line), basement ${changes.basement}${changes.plinth ? `, plinth low (souterrain wall ${s.wallRatio} x the upper wall's luma: brick)` : s.wallRatio !== undefined ? `, stone plinth kept (souterrain wall ${s.wallRatio} x the upper wall's luma)` : ''}${changes.stoop ? `, stoop ${steps} risers (${r2(s.floorM / steps)} m)` : ''}`;
    note(receipt);
    out.push({design: d.id, mode: convert ? 'convert' : 'add', changes, receipt});
  }
  return out;
}

/** Per plot, the souterrain the model draws: its front's `souterrain` with a basement, and the compiled basement height. */
export interface DrawnSouterrain { pandId: string; design: string; souterrain: boolean; basementM: number | null;
  /** The plot's base carries a street door (`basementDoor`, entrance.ts): its height is the foot read's door, not the row floor. */
  baseDoor?: boolean }

/**
 * The self-check: a design whose plots read a souterrain by consensus must draw one on every plot, its height within
 * `checkM` of the strip's floor line (a plot whose base carries a street door is held to its door, entrance.ts, and only
 * needs a souterrain). A design with no consensus (or none read) is not gated.
 */
export function souterrainCheck(rows: DesignRows[], drawn: DrawnSouterrain[]): CheckResult[] {
  return rows.map(dr => {
    const mine = drawn.filter(x => x.design === dr.design);
    if (!dr.souterrain) return {id: 'souterrain', design: dr.design, pass: true, detail: `souterrain: ${dr.souterrain === false ? `none read (${dr.voters} voting plots)` : `no consensus (${dr.souterrainPlots} of ${dr.voters} voting plots, ${dr.read} read)`}; not gated`};
    const s = dr.souterrain, bad = mine.filter(x => !x.souterrain || x.basementM === null || (!x.baseDoor && Math.abs(x.basementM - s.floorM) > SOUTERRAIN.checkM));
    return {id: 'souterrain', design: dr.design, pass: !bad.length, pands: bad.map(x => x.pandId),
      detail: `souterrain: strip ${s.sillM}-${s.headM} m lights, floor ${s.floorM} m (${dr.souterrainPlots} of ${dr.voters} voting plots); drawn ${mine.map(x => `${x.pandId.slice(-6)} ${x.souterrain ? `souterrain ${x.basementM} m${x.baseDoor ? ' (street door base)' : ''}` : x.basementM !== null ? `plinth ${x.basementM} m` : 'none'}`).join(', ')}`};
  });
}
