/**
 * Lean faces, the entrance and the base per plot (integrator 2026-12-01 on koninginneweg-5-13: plot 2's door is at the
 * street, not on a stoop; plot 1's white-painted base was unread; plots 4-5 enter by a tall door off a short stoop).
 * The strip's cluster grid cannot tell a door from a souterrain light or a stoop from railings (a colour, step-period
 * and texture probe on koninginneweg-5-13 failed all three), so a foot read (scripts/block-face/lean/foot-read.ts, one
 * model call per face, heights on the ruler) names per plot the entrance (`stoop`: a flight to a raised door; `street`:
 * a door whose sill is at the pavement; `low-stoop`: a door off one to four steps; `none`; `unsure`), the door's sill and
 * head, the base finish and top, and the sill of the first full window row over the base.
 *
 * Settlement (existing fields only, a receipt per plot):
 *  - `street` under a raised first floor: the base is a souterrain with a street-level door (`basementDoor` on the door
 *    bay, `basement: windows`, no stoop, the bel-etage door bay `null`), the base `floorM` = min(door head + the kit's
 *    0.45 m headroom, the window row's sill); a design whose plots all read so changes its ground (and converts a drawn
 *    ground storey that is the base), a plot that differs from its design takes a ground variant and its own storeyHeights
 *    (`placement.overrides`);
 *  - a `white` base on a souterrain drops `plinth: low` (the kit's stone over the whole base, in the palette's stone);
 *  - `low-stoop` is read, not drawn: the kit's stoop landing meets the door at the bel-etage floor, and `basementDoor`
 *    stops 0.45 m under the base top (a schema limit, reported).
 * Pure.
 */
import type {FaceDesigns, LeanDesign} from './designs.ts';
import {defaultFactors, shiftStoreys, souterrainWeight} from './souterrain.ts';

export const ENTRANCES = ['stoop', 'street', 'low-stoop', 'none', 'unsure'] as const;
export const BASE_FINISHES = ['white', 'stone', 'brick', 'unsure'] as const;
export interface FootReadPlot {
  n: number; entrance: typeof ENTRANCES[number]; doorSillM: number; doorHeadM: number;
  base: typeof BASE_FINISHES[number]; baseTopM: number; firstRowSillM: number; note: string;
}
export interface FootReadAnswer { plots: FootReadPlot[] }

export const FOOT_READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['plots'],
  properties: {plots: {type: 'array', items: {type: 'object', additionalProperties: false,
    required: ['n', 'entrance', 'doorSillM', 'doorHeadM', 'base', 'baseTopM', 'firstRowSillM', 'note'],
    properties: {n: {type: 'integer'}, entrance: {type: 'string', enum: [...ENTRANCES]}, doorSillM: {type: 'number'}, doorHeadM: {type: 'number'},
      base: {type: 'string', enum: [...BASE_FINISHES]}, baseTopM: {type: 'number'}, firstRowSillM: {type: 'number'}, note: {type: 'string'}}}}},
} as const;

export const FOOT_READ_SYSTEM = `You read the foot of each house front off a rectified Amsterdam street photo with a height ruler drawn on it (metres above the pavement). You never guess colours as numbers and never describe anything else.
Per plot (numbered on the labels):
  entrance: the front door of that plot: stoop (a flight of five or more steps up to a door standing well above the pavement), street (the door's sill is at the pavement, at most a step up), low-stoop (one to four steps up to the door), none (no door on this plot), unsure (hidden by trees, bikes, a van or the crop).
  doorSillM, doorHeadM: the bottom and the top of the door leaf itself, on the ruler, without the fanlight or transom over it (0 when there is no door).
  base: the wall from the pavement up to the first full-height windows: white (painted or plastered white or cream), stone (natural stone), brick (the same brick as the wall above, with or without small basement windows), unsure.
  baseTopM: where that base ends on the ruler (a band, a sill or the change of finish); for a brick base, the floor line under the first full-height windows.
  firstRowSillM: the sill of the first row of full-height windows above the base, on the ruler.
  note: what you saw, short (the steps, the door, railings, what hides it).
Answer only with JSON matching the schema.`;

export function footReadPrompt(a: {street: string; plots: number; images: string[]}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right on the labels over the photo.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
The cyan ruler lines are every 0.25 m, labelled in metres above the pavement at both edges. For every plot give entrance, doorSillM, doorHeadM, base, baseTopM, firstRowSillM and a short note.`;
}

export const ENTRANCE = {
  /** The kit's basement door: bottom 0.15 m, headroom 0.3 m and bottom under the base top (beltFront.ts). */
  baseDoorHeadroomM: 0.45,
  /** A street door is drawn in the base only when the base is at least this tall (a 1.05 m door). */
  minBaseM: 1.5,
  /** A base door's sill at most this over the pavement (one step; the kit draws it at 0.15 m). */
  maxSillM: 0.7,
  /** A base door's leaf ends at most this over the first window row's sill. */
  leafOverRowM: 0.15,
} as const;

type Obj = Record<string, unknown>;
const r2 = (v: number) => +v.toFixed(2);

export interface EntranceSettlement { pandId: string; design: string; mode: 'design' | 'plot' | 'white-base' | 'read-not-drawn' | 'skip'; changes: Obj; receipt: string }

/** The design's body (own: its first front; type: body) and ground variants. */
function parts(d: LeanDesign): {body: Obj; grounds: Record<string, Obj>} | null {
  if (d.design) return {body: d.design.fronts[0] as unknown as Obj, grounds: {main: d.design.fronts[0] as unknown as Obj}};
  if (!d.type) return null;
  if (!d.type.grounds || !Object.keys(d.type.grounds).length) d.type.grounds = {main: {basement: 'none'}} as never;
  return {body: d.type.body as unknown as Obj, grounds: d.type.grounds as unknown as Record<string, Obj>};
}
const note = (d: LeanDesign, receipt: string, tag: string) => {
  const notes = (d.design ? d.design.notes : d.type?.notes) ?? [];
  const next = [...notes.filter(n => !n.startsWith(tag)), receipt];
  if (d.design) d.design.notes = next; else if (d.type) d.type.notes = next;
};

/**
 * Settle every plot's entrance and base from the foot read. `reads` per pandId; `eavesM` per pandId (the compiled wall
 * top the storey weights share). Mutates `fd`.
 */
export function settleEntrances(fd: FaceDesigns, reads: Map<string, FootReadPlot>, eavesM: Map<string, number>, r = ENTRANCE): EntranceSettlement[] {
  const out: EntranceSettlement[] = [];
  for (const d of fd.designs) {
    const p = parts(d);
    if (!p) continue;
    const plots = fd.plots.filter(x => x.design === d.id), mine = plots.map(x => ({plot: x, read: reads.get(x.pandId)}));
    const main = p.grounds.main ?? Object.values(p.grounds)[0];
    if (!main || main.shopfront || main.groundFront) continue;
    const body = p.body, n = body.storeys as number;
    // A door in the base: at the pavement or one step up, its leaf ending under the first window row (156316: 0.35-2.5 m
    // under a 2.75 m sill). A leaf rising past that row is the tall door off a short stoop (163144: 0.65-4.9 m).
    const isStreet = (f?: FootReadPlot) => !!f && (f.entrance === 'street' || f.entrance === 'low-stoop') && f.doorSillM <= r.maxSillM
      && f.doorHeadM - f.doorSillM >= 1.6 && f.doorHeadM <= f.firstRowSillM + r.leafOverRowM;
    const floorOf = (f: FootReadPlot) => r2(Math.min(f.doorHeadM + r.baseDoorHeadroomM, f.firstRowSillM));
    const doorBayOf = (x: typeof plots[number]) => {
      const pb = x.placement?.doorBay, gb = main.doorBay;
      return typeof pb === 'number' ? pb : typeof gb === 'number' ? gb : Math.max(0, (Array.isArray(body.bays) ? (body.bays as number[])[0] : body.bays as number) - 1);
    };
    // The storey weights with a souterrain of `floorM` under the design's upper storeys.
    const uppers = (): number[] => {
      const sh = body.storeyHeights as number[] | undefined, sout = main.souterrain === true && main.basement !== 'none';
      if (Array.isArray(sh) && sh.length === n + 1 && sout) return sh.slice(1);
      if (Array.isArray(sh) && sh.length === n) return sh;
      return defaultFactors(n, !!body.tallGround || !!main.tallGround);
    };
    const weights = (floorM: number, eaves: number, up: number[]) => {
      const w = souterrainWeight(floorM, eaves, up.reduce((a, b) => a + b, 0));
      return [r2(Math.min(6, Math.max(w, 0.4, Math.ceil(Math.max(...up) / 3 * 100) / 100))), ...up];
    };
    const street = mine.filter(m => isStreet(m.read));
    if (street.length && street.length === mine.length) {
      // The whole design enters at the street.
      const f = street.map(m => m.read!).sort((a, b) => floorOf(a) - floorOf(b))[street.length >> 1], floorM = floorOf(f), eaves = eavesM.get(street[0].plot.pandId);
      if (floorM < r.minBaseM || eaves === undefined) { for (const m of street) out.push({pandId: m.plot.pandId, design: d.id, mode: 'skip', changes: {}, receipt: `lean entrance: street door ${f.doorSillM}-${f.doorHeadM} m read; base ${floorM} m under the kit's ${r.minBaseM} m for a basement door: not drawn`}); continue; }
      // A drawn ground storey about as tall as the base is the base (162397: a 2.6 m ground storey under a 2.6 m window sill).
      const drawnGround = Array.isArray(body.storeyHeights) && (body.storeyHeights as number[]).length === n ? (body.storeyHeights as number[]) : null;
      const convert = main.souterrain !== true && n >= 2 && !!drawnGround && Math.abs(drawnGround[0] / drawnGround.reduce((a, b) => a + b, 0) * eaves - floorM) <= 0.6;
      const up = convert ? drawnGround!.slice(1) : uppers();
      const bay = doorBayOf(street[0].plot), shifted: string[] = [];
      if (convert) {
        // A window head on "every storey above the ground" (no list) keeps the old storeys 1.., now 0..
        const wh = body.windowHead as Obj | undefined;
        if (wh && !Array.isArray(wh.storeys) && wh.kind !== 'flat') wh.storeys = Array.from({length: n - 1}, (_, k) => k + 1);
        shifted.push(...shiftStoreys(body));
        body.storeys = n - 1;
      }
      body.storeyHeights = weights(floorM, eaves, up);
      for (const g of Object.values(p.grounds)) { g.basement = 'windows'; g.souterrain = true; g.basementDoor = bay; g.doorBay = null; delete g.stoop; }
      if (f.base === 'white' && body.plinth === 'low') delete body.plinth;
      const changes: Obj = {basement: 'windows', souterrain: true, basementDoor: bay, doorBay: null, storeyHeights: body.storeyHeights, ...(convert ? {storeys: n - 1, shifted} : {})};
      const receipt = `lean entrance (entrance.ts, foot read): every plot's door at the street (${street.map(m => `${m.plot.pandId.slice(-6)} ${m.read!.doorSillM}-${m.read!.doorHeadM} m, first window row sill ${m.read!.firstRowSillM} m, ${m.read!.base} base`).join('; ')}): a souterrain base ${floorM} m with a street door on bay ${changes.basementDoor}, no stoop${convert ? `; the drawn ground storey was the base: storeys ${n} -> ${n - 1}${shifted.length ? ` (${shifted.join(', ')} moved down)` : ''}` : ''}; storeyHeights ${JSON.stringify(body.storeyHeights)}`;
      note(d, receipt, 'lean entrance');
      for (const m of street) out.push({pandId: m.plot.pandId, design: d.id, mode: 'design', changes, receipt});
      continue;
    }
    for (const m of mine) {
      const f = m.read;
      if (!f) continue;
      if (isStreet(f) && main.souterrain === true && main.basement !== 'none') {
        // One plot of a souterrain design enters at the street (156316 beside 159961's stoop): its own ground variant.
        const floorM = floorOf(f), eaves = eavesM.get(m.plot.pandId);
        if (floorM < r.minBaseM || eaves === undefined) { out.push({pandId: m.plot.pandId, design: d.id, mode: 'skip', changes: {}, receipt: `lean entrance: street door read, base ${floorM} m too low for a basement door`}); continue; }
        const name = 'street-door';
        p.grounds[name] = {...Object.fromEntries(Object.entries(main).filter(([k]) => k !== 'stoop' && k !== 'note')), basement: 'windows', souterrain: true, basementDoor: doorBayOf(m.plot), doorBay: null};
        if (d.design) { out.push({pandId: m.plot.pandId, design: d.id, mode: 'skip', changes: {}, receipt: 'lean entrance: an own design has one ground'}); continue; }
        const sh = weights(floorM, eaves, uppers());
        const ov = {...(m.plot.placement?.overrides ?? {}), storeyHeights: sh, ...(f.base === 'white' && body.plinth === 'low' ? {plinth: null} : {})};
        m.plot.placement = {...(m.plot.placement ?? {}), ground: name, doorBay: null, overrides: ov} as never;
        const receipt = `lean entrance (entrance.ts, foot read) ${m.plot.pandId.slice(-6)}: door at the street ${f.doorSillM}-${f.doorHeadM} m (${f.note}); ground variant ${name} (basementDoor ${doorBayOf(m.plot)}, no stoop), its base ${floorM} m: storeyHeights ${JSON.stringify(sh)}`;
        note(d, receipt, `lean entrance (entrance.ts, foot read) ${m.plot.pandId.slice(-6)}`);
        out.push({pandId: m.plot.pandId, design: d.id, mode: 'plot', changes: {ground: name, storeyHeights: sh}, receipt});
      } else if ((f.entrance === 'low-stoop' || f.entrance === 'street') && main.souterrain === true) {
        out.push({pandId: m.plot.pandId, design: d.id, mode: 'read-not-drawn', changes: {},
          receipt: `lean entrance: read, not drawn: ${m.plot.pandId.slice(-6)} enters by a door ${f.doorSillM}-${f.doorHeadM} m off a short stoop (${f.note}); the kit's stoop lands at the bel-etage floor and basementDoor stops 0.45 m under the base top`});
      } else if (f.base === 'white' && main.souterrain === true && body.plinth === 'low') {
        delete body.plinth;
        const receipt = `lean entrance (entrance.ts, foot read): ${m.plot.pandId.slice(-6)} base read white to ${f.baseTopM} m: plinth low dropped (stone over the whole base)`;
        note(d, receipt, 'lean entrance white');
        out.push({pandId: m.plot.pandId, design: d.id, mode: 'white-base', changes: {plinth: null}, receipt});
      }
    }
  }
  return out;
}
