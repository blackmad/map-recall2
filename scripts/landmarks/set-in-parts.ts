/**
 * Builder adapter for the window set-in pass (src/canalRecall/landmarks/windowSetIn.ts): runs it on a manual landmark's parts
 * (build-manual-landmarks.ts, after snapOpenings) for the opted-in ids in SET_IN_IDS. Moved glass and bars are written back into
 * their parts, cut wall triangles are dropped from theirs, and the new wall pieces and reveal strips are appended as new parts of
 * the same palette colour. Ids not in SET_IN_IDS never reach this file, so their export is byte-identical.
 */
import * as T from 'three';
import {setInWindows, type SetInOptions, type SetInReport} from '../../src/canalRecall/landmarks/windowSetIn';

/**
 * Opted-in ids and their per-id options (over SET_IN_DEFAULTS). Batch 1 (2026-12-05, lane window-setin-20261205): central
 * fronts whose before/after pair at a close oblique pose read clearly better (artifacts/window-setin-20261205/batch1-sheet.png).
 * Every id here passed the gates guard (setInPartsGated) with no gate count raised.
 */
export const SET_IN_IDS = new Map<string, Partial<SetInOptions>>([
  ['allard-pierson', {}], ['oost-indisch-huis', {}], ['scheltema', {}],
  ['madame-tussauds', {}], ['de-dolphijn', {}], ['hemp-gallery', {}],
  ['sofitel-the-grand-1926', {}], ['trippenhuis', {}], ['hash-marihuana-hemp-museum', {}], ['ons-lieve-heer-op-solder', {}],
  ['cromhouthuizen', {}], ['roode-leeuw-damrak', {}], ['hotel-arena', {}],
  // lane custom-models-20261211: the canted bays' facet windows (canted-bay-kit timberWindow) are proud of their facets
  ['overtoom-1982-hollandsche-manege', {}],
  // lane reported-issues custom models 2026-12-17 (check:window-stickers): new or rebuilt fronts with flush glass
  ['dijkman-muziek', {}], ['dominicuskerk', {}], ['olvg-west', {}], ['soundgarden', {}],
  // houseboat one-offs 2026-12-17: deckhouse windows sat flush on their walls (de-ceuvel: the gate guard abandons the pass, baselined instead)
  ['pollux', {}], ['bunkerstation-slurink', {}],
  // low-poly upgrade 2026-12-17: houseboat cabin windows were stickers on the cabin walls (check:window-stickers 0.67-1.0);
  // the pass sets 17/18, 4/4 and 6/6 in. Bags and Purses: 2 of its 20 canal-front panes (the rest are shaped or blocked).
  ['houseboat-najade', {}], ['houseboat-doris', {}], ['houseboat-angeline', {}], ['houseboat-mondrian-bilderdijk', {}], ['houseboat-martini', {}], ['museum-of-bags-and-purses', {}],
  // Rozengracht 133 (Roothaan house, PESCA) 2026-12-20: set facade and oriel windows into brick reveals
  ['rozengracht-133', {}],
  // Esso on the Marnixstraat 2026-12-22: the two shop windows on the garage side
  ['esso-marnixstraat', {}],
]);
/**
 * The reveal style: strips in the wall's own material (2026-12-05). A dark lining cost the same (identical triangles, bytes within
 * +-0.1 KB on six models) and read a little more as a recess, but 'dark' is opening material to the audits: the lining joined the
 * glass assemblies and failed the openings gate as glass outside its wall (amsterdam-dungeon outside 1 -> 5, brakke-grond 18 -> 24).
 */
export const SET_IN_DEFAULTS: Partial<SetInOptions> = {style: 'wall'};
/**
 * Set-in ids whose lod1/lod2 are simplified from the model without the pass (exported to lod1-sources/<id>.glb): the reveal is not
 * read at lod distance, and the cut walls' hole edges held the simplifier up (lod2 2-6x the triangles). Per id the smaller lod1+lod2
 * of the two sources (2026-12-05): flat for all but roode-leeuw-damrak, which simplifies smaller from the cut model.
 */
export const SET_IN_FLAT_LOD1_IDS = new Set<string>([
  'allard-pierson', 'oost-indisch-huis', 'scheltema', 'madame-tussauds',
  'de-dolphijn', 'hemp-gallery', 'sofitel-the-grand-1926', 'trippenhuis',
  'hash-marihuana-hemp-museum', 'ons-lieve-heer-op-solder', 'cromhouthuizen', 'hotel-arena',
]);
// Trial runs: SET_IN_TRY=<id,...> opts more ids in with the defaults (SET_IN_STYLE=dark for the dark lining) and the flat lod1 source, without editing the lists.
for (const id of process.env.SET_IN_TRY?.split(',').filter(Boolean) ?? []) if (!SET_IN_IDS.has(id)) { SET_IN_IDS.set(id, process.env.SET_IN_STYLE === 'dark' ? {style: 'dark'} : {}); SET_IN_FLAT_LOD1_IDS.add(id); }

export interface SetInPart<C extends string> {g: T.BufferGeometry; c: C; hex?: string; unlit?: boolean}

/** The gates' reading of an exported model (set-in-gate.ts): per-key counts and offender positions. */
export type GateReading = {counts: Record<string, number>; offenders: {kind: string; at: [number, number, number]}[]};

function soupOf<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, withDark: boolean) {
  const positions: number[] = [], indices: number[] = [], triMaterial: number[] = [], names: string[] = [];
  const spans: {part: SetInPart<C>; from: number}[] = [];
  for (const part of parts) {
    if (part.g.index) part.g = part.g.toNonIndexed();
    const name = part.hex ? 'decal' : part.c;
    let m = names.indexOf(name);
    if (m < 0) { m = names.length; names.push(name); }
    const attr = part.g.getAttribute('position'), base = positions.length / 3;
    spans.push({part, from: base / 3});
    for (let i = 0; i < attr.count * 3; i++) positions.push(attr.array[i]);
    for (let t = 0; t < attr.count / 3; t++) { indices.push(base + t * 3, base + t * 3 + 1, base + t * 3 + 2); triMaterial.push(m); }
  }
  // decals (graphics, letters) take part only as obstacles: unlit material, so neither wall, glass nor frame
  const materials = names.map(name => ({name, rgb: [128, 128, 128] as [number, number, number], ...(name === 'decal' ? {unlit: true} : {slot: slotOf(name as C), materialSlot: slotOf(name as C)})}));
  let dark = names.indexOf('dark');
  if (withDark && dark < 0) { dark = names.length; names.push('dark'); materials.push({name: 'dark', rgb: [128, 128, 128], slot: slotOf('dark' as C), materialSlot: slotOf('dark' as C)}); }
  return {soup: {positions, indices, triMaterial, materials}, spans, names, dark};
}

/**
 * The export's position quantisation step (build-manual-landmarks' meshopt, 14 bits signed over the mesh's largest half extent):
 * gltf-transform quantize maps (v - centre) / halfExtent to round(x * 8191).
 */
export function quantisationStep(positions: ArrayLike<number>, bits = 14): number {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) { const k = i % 3; lo[k] = Math.min(lo[k], positions[i]); hi[k] = Math.max(hi[k], positions[i]); }
  return Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2 / (2 ** (bits - 1) - 1);
}

/** One pass over `parts` in place. */
function applyOnce<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, options: Partial<SetInOptions>): SetInReport {
  const {soup, spans, names, dark} = soupOf(parts, slotOf, options.style === 'dark');
  const {positions} = soup;
  const {report, removed, added} = setInWindows(soup, {grid: quantisationStep(positions), ...options, darkMaterial: dark >= 0 ? dark : undefined});
  if (!report.setIn) return report;
  for (const {part, from} of spans) {
    const attr = part.g.getAttribute('position'), nt = attr.count / 3;
    let moved = false;
    for (let i = 0; i < attr.count * 3; i++) if (attr.array[i] !== positions[from * 9 + i]) { (attr.array as Float32Array)[i] = positions[from * 9 + i]; moved = true; }
    if (moved) attr.needsUpdate = true;
    const keep: number[] = [];
    for (let t = 0; t < nt; t++) if (!removed.has(from + t)) keep.push(t);
    if (keep.length < nt) {
      const ng = new T.BufferGeometry();
      for (const name of Object.keys(part.g.attributes)) {
        const a = part.g.getAttribute(name), arr: number[] = [];
        for (const t of keep) for (let k = 0; k < 3; k++) for (let c = 0; c < a.itemSize; c++) arr.push(a.array[(t * 3 + k) * a.itemSize + c]);
        ng.setAttribute(name, new T.Float32BufferAttribute(arr, a.itemSize));
      }
      part.g = ng;
    }
    if (moved || keep.length < nt) { part.g.computeBoundingBox(); part.g.computeBoundingSphere(); }
  }
  for (const [m, list] of added) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(list, 3));
    g.computeVertexNormals(); // non-indexed: flat, as the planar walls they replace
    parts.push({g, c: names[m] as C});
  }
  return report;
}

/** Runs the pass on `parts` in place. `slotOf(name)` is the material slot the export will tag the palette colour with. */
export function setInParts<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, perId: Partial<SetInOptions> = {}): SetInReport {
  return applyOnce(parts, slotOf, {...SET_IN_DEFAULTS, ...perId});
}

const GATE_ROUNDS = 8;
/**
 * The pass held to the gates: `gate(parts)` measures parts as exported (the builder writes a scratch GLB and reads it with
 * set-in-gate.ts: openings gate, geometry-audit regressions, glbQuality fails; an in-memory soup reads differently, decals and
 * quantisation included). The result may
 * not raise any gate count over the model without the pass: the opening at a new offender is excluded (its neighbours too when that
 * changes nothing) and the pass re-run from the original parts, at most eight rounds, after which the pass is abandoned and `parts` are left as they were.
 */
export async function setInPartsGated<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, perId: Partial<SetInOptions>,
  gate: (parts: SetInPart<C>[]) => Promise<GateReading>): Promise<SetInReport & {gateRounds: number; gateAbandoned?: string}> {
  const options = {...SET_IN_DEFAULTS, ...perId};
  const original = parts.map(p => ({...p, g: p.g.clone()}));
  const before = await gate(original);
  const exclude: [number, number, number][] = [...(options.exclude ?? [])];
  let abandonedFor = '';
  let excludeGrow = 0.2, lastSetIn = -1;
  for (let round = 1; round <= GATE_ROUNDS; round++) {
    let trial = original.map(p => ({...p, g: p.g.clone()}));
    let report = applyOnce(trial, slotOf, {...options, exclude, excludeGrow});
    if (report.setIn === lastSetIn && excludeGrow < 0.6) {
      excludeGrow = 0.6;
      trial = original.map(p => ({...p, g: p.g.clone()}));
      report = applyOnce(trial, slotOf, {...options, exclude, excludeGrow});
    }
    lastSetIn = report.setIn;
    const after = report.setIn ? await gate(trial) : before;
    const worse = Object.keys(after.counts).filter(k => after.counts[k] > (before.counts[k] ?? 0));
    if (!worse.length) { parts.splice(0, parts.length, ...trial); return {...report, gateRounds: round}; }
    abandonedFor = worse.map(k => `${k} ${before.counts[k] ?? 0} -> ${after.counts[k]}`).join(', ');
    const fresh = after.offenders.filter(o => worse.includes(o.kind) && !before.offenders.some(b => b.kind === o.kind && Math.hypot(b.at[0] - o.at[0], b.at[1] - o.at[1], b.at[2] - o.at[2]) < 0.5));
    // no new offender: one already there grew (a z-fight patch spreading); leave every opening by an offender of that kind alone.
    // A count with no positioned offender at all (a glbQuality finding) cannot be traced to an opening: give up on the model.
    const blame = fresh.length ? fresh : after.offenders.filter(o => worse.includes(o.kind));
    if (!blame.length) break;
    exclude.push(...blame.map(o => o.at));
  }
  parts.splice(0, parts.length, ...original);
  return {...applyOnce([], slotOf, options), gateRounds: GATE_ROUNDS, gateAbandoned: abandonedFor};
}
