/**
 * Builder adapter for the window set-in pass (src/canalRecall/landmarks/windowSetIn.ts): runs it on a manual landmark's parts
 * (build-manual-landmarks.ts, after snapOpenings) for the opted-in ids in SET_IN_IDS. Moved glass and bars are written back into
 * their parts, cut wall triangles are dropped from theirs, and the new wall pieces and reveal strips are appended as new parts of
 * the same palette colour. Ids not in SET_IN_IDS never reach this file, so their export is byte-identical.
 */
import * as T from 'three';
import {setInWindows, type SetInOptions, type SetInReport} from '../../src/canalRecall/landmarks/windowSetIn';

/** The options of the pass, and the bits a model's positions are exported with (the build's meshopt step; 14 unless said). */
export type SetInPartsOptions = Partial<SetInOptions> & {positionBits?: number; /** Leave a wall alone when less than this share of its openings goes in. */ evenShare?: number};

/**
 * Opted-in ids and their per-id options (over SET_IN_DEFAULTS). Batch 1 (2026-12-05, lane window-setin-20261205): central
 * fronts whose before/after pair at a close oblique pose read clearly better (artifacts/window-setin-20261205/batch1-sheet.png).
 * Every id here passed the gates guard (setInPartsGated) with no gate count raised.
 */
export const SET_IN_IDS = new Map<string, SetInPartsOptions>([
  ['oost-indisch-huis', {}], ['scheltema', {}],
  ['madame-tussauds', {}], ['de-dolphijn', {}], ['hemp-gallery', {}],
  ['sofitel-the-grand-1926', {}], ['trippenhuis', {}], ['hash-marihuana-hemp-museum', {}], ['ons-lieve-heer-op-solder', {}],
  ['cromhouthuizen', {}], ['roode-leeuw-damrak', {}], ['hotel-arena', {}],
  // lane custom-models-20261211: the canted bays' facet windows (canted-bay-kit timberWindow) are proud of their facets
  ['overtoom-1982-hollandsche-manege', {}],
  // lane reported-issues custom models 2026-12-17 (check:window-stickers): new or rebuilt fronts with flush glass
  ['dijkman-muziek', {}], ['olvg-west', {}], ['soundgarden', {}],
  // houseboat one-offs 2026-12-17: deckhouse windows sat flush on their walls (de-ceuvel: the gate guard abandons the pass, baselined instead)
  ['pollux', {}], ['bunkerstation-slurink', {}],
  // low-poly upgrade 2026-12-17: houseboat cabin windows were stickers on the cabin walls (check:window-stickers 0.67-1.0);
  // the pass sets 17/18, 4/4 and 6/6 in. Bags and Purses: 2 of its 20 canal-front panes (the rest are shaped or blocked).
  ['houseboat-najade', {}], ['houseboat-doris', {}], ['houseboat-angeline', {}], ['houseboat-mondrian-bilderdijk', {}], ['houseboat-martini', {}], ['museum-of-bags-and-purses', {}],
  // Rozengracht 133 (Roothaan house, PESCA) 2026-12-20: set facade and oriel windows into brick reveals
  ['rozengracht-133', {}],
  // Esso on the Marnixstraat 2026-12-22: the two shop windows on the garage side
  ['esso-marnixstraat', {}],
  // landmarks from street photos 2026-12-22: Foam's 59 windows, the Carrousel casino's side windows, Sameplace, and 19 of art'otel's 64
  // two houses of the Haarlemmerdijk 2026-12-23: the windows of the storeys behind the roof terraces and in the wall over the passage
  ['haarlemmerdijk-145', {}], ['haarlemmerdijk-164-168', {}],
  ['foam', {}], ['carrousel-casino', {}], ['sameplace', {}], ['lloyd-prins-hendrikkade-33', {}],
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
  'oost-indisch-huis', 'scheltema', 'madame-tussauds',
  'de-dolphijn', 'hemp-gallery', 'sofitel-the-grand-1926', 'trippenhuis',
  'hash-marihuana-hemp-museum', 'ons-lieve-heer-op-solder', 'cromhouthuizen', 'hotel-arena',
]);
/**
 * Ids set in from 2026-12-22 on, with the bits their positions are exported at (16 where the gates agree, else 15 or 14): flat lod1
 * source. At 14 bits a corner of a 100 m model moves up to 6 mm: the pieces of a cut wall no longer lie in its plane, light shows
 * between them, and a sliver read a few degrees off sends the audits' wall planes astray (Klapmutsenveem 30: cutting any 100
 * windows "moved" a bay elsewhere past its wall).
 */
export const SET_IN_BITS = new Map<string, number>([
  // 2026-12-22: windows added from photos the same day (`<id>-wall-windows.json`) and the Nieuwe Kerk's new street fronts
  ['abn-amro-hoofdkantoor', 16], ['beest-boulders', 16], ['breitner-tower', 16], ['epen-roelof-hartstraat', 16], ['haarlemmerpoort', 16],
  ['harmoniehof-staal', 16], ['huize-lydia', 16], ['klapmutsenveem-30', 16], ['meervaart', 16], ['molenwerf-2-10', 16],
  ['nieuwe-kerk', 16], ['peters-amstelveenseweg', 16], ['stuyt-hilligaert-noord', 16], ['symphony', 16], ['vorkink-burenstraat', 16],
  ['vorkink-doormanstraat', 16],
  ['concertgebouw', 15], ['industrieele-groote-club', 15],
  ['de-bijenkorf', 14], ['oba-staatsliedenbuurt', 14], ['prins-hendrikkade-176', 14], ['sint-nicolaas', 14], ['social-history', 14],
  ['tropenmuseum', 14],
]);
/**
 * The second batch (2026-12-23), same meaning; these also use the later parts of the step: the cut wall laid out as one sheet
 * (`relay`), raised stone at a window (`raised`), and no wall where under two thirds of the windows go in (`evenShare`). The first batch keeps the clipping it was looked at with.
 */
const SET_IN_BITS_2 = new Map<string, number>([
  ['amsterdam-pipe-museum', 16], ['amsterdam-tulip-museum', 16], ['andaz-prinsengracht', 16], ['astoria', 16], ['banks-mansion', 16],
  ['blok0-ij4you', 16], ['brouwerij-het-ij', 16], ['bungehuis', 16], ['canals-museum', 16], ['cavia', 16], ['centrale-markthal', 16],
  ['cromhouthuizen', 16], ['dageraad', 16], ['damrak-37', 16], ['de-bloem', 16], ['de-burcht', 16], ['de-ceuvel', 16],
  ['de-coenen-coenenstraat', 16], ['de-dolphijn', 16], ['de-rede', 16], ['diamant-museum', 16], ['fire-station-weesp', 16],
  ['haarlemmermeerstation', 16], ['henrick-de-keijser-buurtgebouw', 16], ['herengracht-475', 16], ['het-nieuwe-huis', 16], ['hirschgebouw', 16],
  ['holland-casino-amsterdam', 16], ['hollandsche-manege', 16], ['hotel-notting-hill', 16], ['hotel-v-frederiksplein', 16], ['houseboat-botel', 16],
  ['houseboat-gewoonboot', 16], ['houseboat-haddock', 16], ['houseboat-kapitein-anna', 16], ['houseboat-lightship', 16],
  ['houseboat-prins-van-oranje', 16], ['houseboat-svalbard', 16], ['houseboat-veronica', 16], ['huis-met-de-hoofden', 16],
  ['huis-met-de-kabouters', 16], ['huize-frankendael', 16], ['jeruzalemkerk', 16], ['kadijksplein-17-18', 16], ['kattenkabinet', 16],
  ['koetshuis-keizersgracht-607', 16], ['koningskerk', 16], ['kraanspoor', 16], ['krijtberg', 16], ['leidsestraat-1', 16],
  ['lekstraat-synagoge', 16], ['levend-paardenmuseum', 16], ['ljg-synagoge', 16], ['maison-de-vries-leidseplein', 16],
  ['mercatorplein-noordtoren', 16], ['metis-montessori-lyceum', 16], ['midwest', 16], ['moulin-rouge-amsterdam', 16], ['museum-amsterdam-noord', 16],
  ['museum-geelvinck-hinlopen', 16], ['museum-van-loon', 16], ['muziekschool-jacob-van-campen', 16], ['occii', 16], ['odeon-singel', 16],
  ['oostenburgergracht-15', 16], ['ot301', 16], ['overtoom-197', 16], ['petrus-en-paulus-kerk', 16], ['petruskerk', 16], ['pianola-museum', 16],
  ['prinsengracht-808', 16], ['rioolgemaal-zeeburgerdijk', 16], ['sarphatistraat-47', 16], ['scheepvaartmuseum', 16], ['sea-palace', 16],
  ['sluyswacht', 16], ['sphinx-hotel', 16], ['sportcity-haarlemmer-houttuinen', 16], ['telegraaf-gebouw', 16], ['tolhuis-paviljoen', 16],
  ['treehouse-ndsm', 16], ['victoriabad', 16], ['vijzelbank', 16], ['vondelkerk', 16], ['vrijburg', 16], ['w139', 16],
  ['waldorf-astoria-herengracht', 16], ['welgelegen', 16], ['willem-de-zwijgerlaan-350', 16], ['wolkenkrabber', 16], ['yab-yum-singel', 16],
  ['zonnehuis', 16],
  ['dutch-resistance-museum', 15], ['park-centraal-stadhouderskade', 15],
  ['aron-schuster-synagoge', 14], ['fire-station-dirk', 14], ['mediamatic', 14], ['metz-keizersgracht-455', 14], ['niod', 14],
  ['school-marnixstraat-2', 14], ['squash-city', 14], ['stationsplein-paviljoens', 14], ['the-other-side', 14], ['toekomstmuziek', 14],
  ['utrechtsestraat-9-17', 14],
]);
/** What a model of these lists needs besides its bits. */
const SET_IN_EXTRA: Record<string, Partial<SetInOptions>> = {
  // the doors stand 0.4 m in front of the wall, under shop glass that hangs on it: set in, the glass above loses its wall
  'beest-boulders': {leaveBelow: 4},
  // at its 500 KB and 40,000 triangles: the small lights under the eaves, 22 m up and more, stay on the wall
  'klapmutsenveem-30': {leaveAbove: 21.7, dropHidden: true},
};
// Trial runs: SET_IN_TRY=<id,...> opts more ids in as SET_IN_BITS_2 does (SET_IN_TRY_BITS=15 for other bits), without editing the list.
for (const id of process.env.SET_IN_TRY?.split(',').filter(Boolean) ?? []) if (!SET_IN_BITS.has(id)) SET_IN_BITS_2.set(id, Number(process.env.SET_IN_TRY_BITS ?? 16));
for (const [id, positionBits] of SET_IN_BITS_2) { SET_IN_BITS.set(id, positionBits); SET_IN_EXTRA[id] = {relay: true, raised: true, evenShare: 2 / 3, ...SET_IN_EXTRA[id]}; }
for (const [id, positionBits] of SET_IN_BITS) { SET_IN_IDS.set(id, {positionBits, ...SET_IN_EXTRA[id]}); SET_IN_FLAT_LOD1_IDS.add(id); }

export interface SetInPart<C extends string> {g: T.BufferGeometry; c: C; hex?: string; unlit?: boolean}

/** The gates' reading of an exported model (set-in-gate.ts): per-key counts and offender positions. */
export type GateReading = {counts: Record<string, number>; offenders: {kind: string; at: [number, number, number]}[]; /** Over the openings gate's allowance for the model. */ over?: string[]};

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
function applyOnce<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, options: SetInPartsOptions): SetInReport {
  const {soup, spans, names, dark} = soupOf(parts, slotOf, options.style === 'dark');
  const {positions} = soup;
  const {report, removed, added} = setInWindows(soup, {grid: quantisationStep(positions, options.positionBits), ...options, darkMaterial: dark >= 0 ? dark : undefined});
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
export function setInParts<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, perId: SetInPartsOptions = {}): SetInReport {
  return applyOnce(parts, slotOf, {...SET_IN_DEFAULTS, ...perId});
}

/** Rounds that leave out whatever stands by a new offender, then readings spent on finding the openings behind what is left. */
const GATE_ROUNDS = 3, GATE_READINGS = 60;
type Vec = [number, number, number];
/**
 * The pass held to the gates: `gate(parts)` measures parts as exported (the builder writes a scratch GLB and reads it with
 * set-in-gate.ts: openings gate, geometry-audit regressions, glbQuality fails; an in-memory soup reads differently, decals and
 * quantisation included). The result may not raise any gate count over the model without the pass. First the opening at each new
 * offender is left as it was. An offender often stands away from its cause (a cut wall reads differently for a bay beside it), so
 * what then remains is traced: openings are taken from the nearest to the offender outward, and halving finds the first one the
 * counts cannot do without leaving alone, one at a time. Past GATE_READINGS the pass is abandoned and `parts` are left as they were.
 */
export async function setInPartsGated<C extends string>(parts: SetInPart<C>[], slotOf: (name: C) => string, perId: SetInPartsOptions,
  gate: (parts: SetInPart<C>[]) => Promise<GateReading>): Promise<Omit<SetInReport, 'openingsAt' | 'fronts'> & {gateReadings: number; gateAbandoned?: string}> {
  const options = {...SET_IN_DEFAULTS, ...perId};
  const original = parts.map(p => ({...p, g: p.g.clone()}));
  const before = await gate(original);
  const give = (why: string, gateReadings: number) => { const {openingsAt, fronts, ...none} = applyOnce([], slotOf, options); void openingsAt; void fronts; return {...none, gateReadings, gateAbandoned: why}; };
  // at these bits the model fails the openings gate as it is: other bits (SET_IN_BITS) before any window
  if (before.over?.length) return give(`without the pass: ${before.over.join(', ')}`, 1);
  const exclude: Vec[] = [...(options.exclude ?? [])], leave: Vec[] = [...(options.leave ?? [])];
  let readings = 1;
  const run = async (extra: Vec[] = []) => {
    const trial = original.map(p => ({...p, g: p.g.clone()}));
    const report = applyOnce(trial, slotOf, {...options, exclude, excludeGrow: 0.2, leave: [...leave, ...extra]});
    if (report.setIn) readings++;
    const after = report.setIn ? await gate(trial) : before;
    const worse = Object.keys(after.counts).filter(k => after.counts[k] > (before.counts[k] ?? 0) + 1e-9);
    const all = after.offenders.filter(o => worse.includes(o.kind));
    const fresh = all.filter(o => !before.offenders.some(b => b.kind === o.kind && Math.hypot(b.at[0] - o.at[0], b.at[1] - o.at[1], b.at[2] - o.at[2]) < 0.5));
    // no new offender: one already there grew (a z-fight patch spreading), or the count has no position (a glbQuality finding)
    const blame = (fresh.length ? fresh : all).map(o => o.at), why = worse.map(k => `${k} ${before.counts[k] ?? 0} -> ${after.counts[k]}`).join(', ');
    if (process.env.SET_IN_DEBUG) console.log(`set-in reading ${readings}: ${report.setIn}/${report.openings}, ${leave.length}+${extra.length} left; ${why}`);
    return {trial, report, worse, blame, why};
  };
  const done = (r: Awaited<ReturnType<typeof run>>) => {
    parts.splice(0, parts.length, ...r.trial);
    const {openingsAt, fronts, ...report} = r.report;
    void openingsAt; void fronts;
    return {...report, gateReadings: readings};
  };
  let last = await run();
  for (let round = 0; round < GATE_ROUNDS && last.worse.length && last.blame.length; round++) {
    const was = last.report.setIn;
    exclude.push(...last.blame);
    last = await run();
    if (last.report.setIn === was) break;
  }
  // a wall where only some windows went in looks worse than one left alone (Ketelhuis: one arch of six)
  const uneven = () => options.evenShare ? last.report.fronts.filter(w => w.set.length && w.set.length < options.evenShare! * w.openings).flatMap(w => w.set) : [];
  for (let some = uneven(); some.length; some = uneven()) { leave.push(...some); last = await run(); }
  while (last.worse.length && readings < GATE_READINGS) {
    const near = (p: Vec) => Math.min(...last.blame.map(b => Math.hypot(b[0] - p[0], b[1] - p[1], b[2] - p[2])));
    const order = last.report.openingsAt.map(p => ({p, d: last.blame.length ? near(p) : 0})).sort((a, b) => a.d - b.d).map(e => e.p);
    // leaving the first `hi` alone passes (all of them is the model as it was), the first `lo` does not
    let lo = 0, hi = order.length, step = 1;
    while (hi - lo > 1 && readings < GATE_READINGS) {
      const mid = hi === order.length ? Math.min(lo + step, (lo + hi) >> 1) : (lo + hi) >> 1;
      if ((await run(order.slice(0, mid))).worse.length) lo = mid; else hi = mid;
      step *= 2;
    }
    leave.push(order[hi - 1]);
    last = await run();
    for (let some = uneven(); some.length; some = uneven()) { leave.push(...some); last = await run(); }
  }
  if (!last.worse.length) return done(last);
  parts.splice(0, parts.length, ...original);
  return give(last.why, readings);
}
