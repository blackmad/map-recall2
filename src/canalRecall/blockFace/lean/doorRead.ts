/**
 * Lean faces, the house door (David 2026-12-02 on mieris-14-22: "really fails to capture the ground floor doors": wide
 * double-leaf wooden doors, panelled below and glazed above, under multi-pane fanlights in segmental brick arches; we drew
 * narrow flat brown slabs under a plain transom). The round-20 door audit found the kit's default door on every staged
 * face. The kit now says it (`doorLeaf`, buildingRecipe/intent.ts); this reads it off the strip and settles it.
 *
 * The read: one model call per face over the foot-read ruler crops (scripts/block-face/lean/door-read.ts), per plot the
 * house door's span, leaves, panels, glazed upper share, fanlight panes and the arch over it. The settle (pure): per
 * design front with a plain door (a doorBay, no doorArch, doorRow or doorPairs), what the majority of its read plots
 * agree on, with a receipt; a field the plots disagree on stays the kit's.
 */
import type {FaceDesigns} from './designs.ts';

export const DOOR_READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['plots'],
  properties: {plots: {type: 'array', items: {type: 'object', additionalProperties: false,
    required: ['n', 'door', 'spanM', 'leaves', 'panels', 'glazedUpper', 'fanlightPanes', 'arch', 'pair', 'sharedFanlight', 'evidence', 'note'],
    properties: {n: {type: 'integer'}, door: {type: 'string', enum: ['house-door', 'none', 'unsure']}, spanM: {type: 'number'}, leaves: {type: 'integer'},
      panels: {type: 'boolean'}, glazedUpper: {type: 'number'}, fanlightPanes: {type: 'integer'}, arch: {type: 'boolean'},
      pair: {type: 'boolean'}, sharedFanlight: {type: 'boolean'}, evidence: {type: 'string'}, note: {type: 'string'}}}}},
} as const;

export const DOOR_READ_SYSTEM = `You read the house door of each house front off a rectified Amsterdam street photo with a height ruler drawn on it (metres above the pavement; the photo is to scale, so a horizontal metre is as long as a vertical one). Only the house door: not shop glass, not a garage or carriage door.
Per plot (numbered on the labels):
  door: house-door, none (no house door on this plot), unsure (hidden by trees, bikes, a van or the crop).
  spanM: the door opening's width in metres, frame to frame, measured against the ruler (a single door is about 0.9-1.1 m; a double door 1.5-2.4 m).
  leaves: 1 or 2 leaves.
  panels: true when the leaves show raised or sunk panels.
  glazedUpper: the share of the leaf height that is glass (0 for a solid leaf; 0.3-0.5 for a leaf glazed above).
  fanlightPanes: the panes of the fanlight (transom light) over the door, 0 when none.
  arch: true when a brick or stone arch spans over the door and its fanlight (look for it: a segmental arch of darker or lighter brick, or stone voussoirs, over the fanlight).
  pair: true when two separate house doors stand side by side (each in its own frame, a post or pier between them: two front doors for the upper and lower flats), false for one door, single or double-leafed.
  sharedFanlight: with pair, true when one fanlight spans both doors.
  evidence: what in the photo shows the door kind (e.g. "two narrow doors under one six-pane fanlight in a segmental arch", "double leaf, raised panels below, glass above").
Answer only from what is visible; on unsure give 0 and false.`;

export function doorReadPrompt(a: {street: string; plots: number; images: string[]}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right on the labels over the photo.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
The cyan ruler lines are every 0.25 m. For every plot give door, spanM, leaves, panels, glazedUpper, fanlightPanes, arch, pair, sharedFanlight, evidence and a short note.`;
}

export interface DoorReadPlot { n: number; door: 'house-door' | 'none' | 'unsure'; spanM: number; leaves: number; panels: boolean; glazedUpper: number; fanlightPanes: number; arch: boolean; note: string;
  /** Round B: two house doors side by side, one fanlight over both, and what shows it (absent on reads cached before). */
  pair?: boolean; sharedFanlight?: boolean; evidence?: string }
export interface DoorLeafFields { span?: number; leaves?: 1 | 2; panels?: boolean; glazedUpper?: number; fanlightPanes?: number; arch?: boolean }

export const DOOR_SETTLE = {
  /** Share of a design's read plots that must agree on a field. */
  agree: 0.6,
  /** The span is written when the read median is this far (m) from the kit's door (which has no single default: 0.95..1.4). */
  spanTol: 0.25,
  span: [0.8, 2.6] as const,
  glazed: [0.2, 0.6] as const,
  /** A glazed share under this is a solid leaf. */
  minGlazed: 0.15,
} as const;

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s[s.length >> 1]; };
const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));

/** One design front's door from its plots' reads; `kitSpan` the kit's door width on it (fit.ts doorWidth). */
export function settleDoor(reads: DoorReadPlot[], kitSpan: number, r = DOOR_SETTLE): {fields: DoorLeafFields; receipt: string} | null {
  const doors = reads.filter(p => p.door === 'house-door' && p.spanM > 0);
  if (!doors.length) return null;
  const need = Math.max(1, Math.ceil(r.agree * doors.length)), fields: DoorLeafFields = {}, said: string[] = [];
  const span = r2(clamp(median(doors.map(p => p.spanM)), r.span));
  if (Math.abs(span - kitSpan) >= r.spanTol) { fields.span = span; said.push(`span ${span} m (kit ${r2(kitSpan)})`); }
  const one = doors.filter(p => p.leaves === 1).length, two = doors.filter(p => p.leaves === 2).length;
  if (one >= need) { fields.leaves = 1; said.push('one leaf'); } else if (two >= need) said.push('two leaves (the kit default)');
  if (doors.filter(p => p.panels).length >= need) { fields.panels = true; said.push('panelled'); }
  const glazed = doors.filter(p => p.glazedUpper >= r.minGlazed);
  if (glazed.length >= need) { fields.glazedUpper = r2(clamp(median(glazed.map(p => p.glazedUpper)), r.glazed)); said.push(`glazed above (${fields.glazedUpper})`); }
  const fan = doors.filter(p => p.fanlightPanes >= 2);
  if (fan.length >= need) { fields.fanlightPanes = Math.min(8, Math.round(median(fan.map(p => p.fanlightPanes)))); said.push(`fanlight of ${fields.fanlightPanes} panes`); }
  if (doors.filter(p => p.arch).length >= need) { fields.arch = true; said.push('arch over the door'); }
  return {fields, receipt: `lean door read (doorRead.ts): ${doors.length} door(s) read; ${said.length ? said.join(', ') : 'nothing past the kit door'}`};
}

export interface DoorSettled { design: string; fields: DoorLeafFields | {doorPairs: true; pairTransom?: true}; receipt: string }

/**
 * Write the settled door into each design with a plain door (mutates `fd`): an own design's front 0, a type's body.
 * `kitSpanOf(design)` the kit's door width on its first plot.
 */
export function settleDoorLeaves(fd: FaceDesigns, reads: ReadonlyMap<string, DoorReadPlot>, kitSpanOf: (design: string) => number): DoorSettled[] {
  const out: DoorSettled[] = [];
  for (const d of fd.designs) {
    const fr = (d.design ? d.design.fronts[0] : d.type?.body) as Record<string, any> | undefined;
    if (!fr || fr.doorBay === null || fr.doorBay === undefined || fr.doorArch || fr.doorRow || fr.doorPairs || fr.groundFront || fr.shopfront?.residentialDoor) continue;
    const rs = fd.plots.filter(p => p.design === d.id).map(p => reads.get(p.pandId)).filter((x): x is DoorReadPlot => !!x);
    const notes = d.design ? (d.design.notes ??= []) : (d.type!.notes ??= []);
    const doors = rs.filter(p => p.door === 'house-door');
    const need = Math.max(1, Math.ceil(DOOR_SETTLE.agree * doors.length));
    // Round B: two house doors side by side (doorPairs; the Frederik Hendrikbuurt and Bellamybuurt rows), when the design
    // states no door of its own; one fanlight over both is pairTransom.
    if (!fr.doorLeaf && !fr.doorReveal && doors.length && doors.filter(p => p.pair).length >= need) {
      const shared = doors.filter(p => p.pair && p.sharedFanlight).length >= need;
      fr.doorPairs = true;
      if (shared) fr.pairTransom = true;
      const ev = doors.find(p => p.pair && p.evidence)?.evidence;
      const receipt = `lean door read (doorRead.ts): ${doors.filter(p => p.pair).length} of ${doors.length} door(s) read as two house doors side by side${shared ? ' under one fanlight' : ''}: doorPairs${shared ? ', pairTransom' : ''}${ev ? ` ("${ev}")` : ''}`;
      notes.splice(0, notes.length, ...notes.filter(n => !n.startsWith('lean door read')), receipt);
      out.push({design: d.id, fields: {doorPairs: true, ...(shared ? {pairTransom: true as const} : {})}, receipt});
      continue;
    }
    if (fr.doorLeaf) {
      // Round B (authors never set doorLeaf.arch): an author's doorLeaf keeps what it states; fields it leaves out take the read.
      const s = settleDoor(rs, kitSpanOf(d.id));
      if (!s) continue;
      const add = Object.fromEntries(Object.entries(s.fields).filter(([k]) => k !== 'span' && fr.doorLeaf[k] === undefined && (!fr.doorReveal || k === 'fanlightPanes')));
      if (!Object.keys(add).length) continue;
      Object.assign(fr.doorLeaf, add);
      const receipt = `lean door read (doorRead.ts): the author's doorLeaf kept; unstated ${Object.keys(add).join(', ')} from the read (${s.receipt.replace(/^lean door read \(doorRead.ts\): /, '')})`;
      notes.splice(0, notes.length, ...notes.filter(n => !n.startsWith('lean door read')), receipt);
      out.push({design: d.id, fields: add as DoorLeafFields, receipt});
      continue;
    }
    const s = settleDoor(rs, kitSpanOf(d.id));
    if (!s || !Object.keys(s.fields).length) continue;
    // A door reveal takes only the span and the fanlight (the reveal builds its own leaf).
    const fields: DoorLeafFields = fr.doorReveal ? Object.fromEntries(Object.entries(s.fields).filter(([k]) => k === 'span' || k === 'fanlightPanes')) : s.fields;
    if (!Object.keys(fields).length) continue;
    fr.doorLeaf = fields;
    notes.splice(0, notes.length, ...notes.filter(n => !n.startsWith('lean door read')), s.receipt);
    out.push({design: d.id, fields, receipt: s.receipt});
  }
  return out;
}
