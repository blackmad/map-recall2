/**
 * The kit vocabulary the lean face pipeline shows a model instead of the 2,652-line recipe schema (faces-and-smoothness
 * plan, Phase 1). Built from two things, so it cannot drift from the code:
 *   - the validator's own enum checks in `buildingRecipe/intent.ts` (`oneOf(f.x, ENUM, \`${at}.x\`)` and the literal-list
 *     variants), which give the allowed values of a field path;
 *   - the house designs the lanes actually wrote (lane-authored `faces/<face>/intent.json`), which give the field paths in
 *     use, how often, and the observed range or values for the fields the validator checks some other way.
 * Pure: the caller passes the validator source text and the designs. `kitDigestText` renders it as compact lines.
 */

export interface EnumSpec { /** Path suffix the validator names, e.g. `.balconies.style` or `palette.wallMaterial`. */ suffix: string; values: string[]; source: string }

export interface DigestField {
  /** Normalised path, array indices as `[]`: `fronts[].balconies.style`. */
  path: string;
  /** Designs (houses) that set it. */
  used: number;
  kind: 'enum' | 'number' | 'integer' | 'boolean' | 'colour' | 'text' | 'string' | 'list' | 'object' | 'mixed';
  values?: string[];
  min?: number;
  max?: number;
  enumSource?: string;
  /** Round B: a schema field no lane design uses, shown with its schema type (SURFACED_FIELDS). */
  surfaced?: string;
}

export interface KitDigest { designs: number; fields: DigestField[]; enums: EnumSpec[] }

/** Enum constants (`export const NAME = [...] as const`) in the validator source. */
export function enumConstants(src: string): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const m of src.matchAll(/export const ([A-Z][A-Z0-9_]*)\s*=\s*\[([^\]]*)\]\s*as const/g)) {
    const vals = [...m[2].matchAll(/'([^']*)'/g)].map(v => v[1]);
    if (vals.length) out.set(m[1], vals);
  }
  return out;
}

/** The validator's enum checks: `oneOf(expr, NAME | ['a','b'], \`${at}.path\` | 'path')`. */
export function validatorEnums(src: string): EnumSpec[] {
  const consts = enumConstants(src), out: EnumSpec[] = [], seen = new Set<string>();
  for (const m of src.matchAll(/oneOf\(\s*[^,]+,\s*([A-Z][A-Z0-9_]*|\[[^\]]*\]),\s*(`[^`]*`|'[^']*')\s*\)/g)) {
    const list = m[1].startsWith('[') ? [...m[1].matchAll(/'([^']*)'/g)].map(v => v[1]) : consts.get(m[1]);
    if (!list?.length) continue;
    const suffix = m[2].slice(1, -1).replace(/^\$\{[^}]+\}/, '');
    const key = `${suffix}=${list.join('|')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({suffix, values: [...list], source: m[1].startsWith('[') ? 'literal' : m[1]});
  }
  return out;
}

const HEX = /^#[0-9a-f]{6}$/i;
/** Free-text fields that say where in the photo a value came from; the model writes them, the renderer ignores them. */
const TEXT_KEYS = new Set(['evidence', 'note', 'why', 'source', 'reason']);

function walk(v: unknown, path: string, visit: (path: string, v: unknown) => void) {
  if (Array.isArray(v)) {
    visit(path, v);
    if (v.some(x => x && typeof x === 'object')) for (const x of v) walk(x, `${path}[]`, visit);
    return;
  }
  if (v && typeof v === 'object') {
    if (path) visit(path, v);
    for (const [k, x] of Object.entries(v)) { const key = /^\d+$/.test(k) ? '<n>' : k; walk(x, path ? `${path}.${key}` : key, visit); }
    return;
  }
  visit(path, v);
}

function enumFor(path: string, enums: EnumSpec[]): EnumSpec | undefined {
  const p = path.replace(/\[\]/g, '');
  // A palette slot is a colour unless the enum names the palette itself (`palette.wallMaterial`): the bare `.cornice`
  // enum (none|simple|...) used to label `palette.cornice`, and models wrote "simple" into a colour.
  const inPalette = /(^|\.)palette\.[^.]+$/.test(p);
  return enums.filter(e => !(inPalette && !e.suffix.includes('palette'))).filter(e => (e.suffix.startsWith('.') ? p.endsWith(e.suffix) || `.${p}`.endsWith(e.suffix) : p === e.suffix || p.endsWith(`.${e.suffix}`)))
    .sort((a, b) => b.suffix.length - a.suffix.length)[0];
}

/**
 * Round B (Fable critique 2026-12-02 item 2: `doorPairs`/`doorSurround`/`plinth` exist in the schema but are missing from
 * the digest, so no author ever used them): schema fields the kit draws that no lane-authored design has used yet. The
 * table lists only fields some design uses, so these were invisible; they are shown with their schema type and marked
 * unused. `kitDigest.test.ts` checks each path is a member of the recipe intent and that every other FrontIntent member
 * is either in the table, surfaced here, or named in NOT_FOR_AUTHORS with the reason.
 */
export const SURFACED_FIELDS: readonly {path: string; type: string}[] = [
  // The ground storey (David on mieris-14-22 and the Frederik Hendrikbuurt rows).
  {path: 'fronts[].doorLeaf.span', type: 'number 0.8..2.6 (m, the door opening)'},
  {path: 'fronts[].doorLeaf.leaves', type: 'integer 1..2'},
  {path: 'fronts[].doorLeaf.panels', type: 'boolean'},
  {path: 'fronts[].doorLeaf.glazedUpper', type: 'number 0.2..0.6 (glazed share of the leaf)'},
  {path: 'fronts[].doorLeaf.fanlightPanes', type: 'integer 1..8'},
  {path: 'fronts[].doorLeaf.arch', type: 'boolean (a segmental brick arch over door and fanlight)'},
  {path: 'fronts[].doorPairs', type: 'boolean (two house doors side by side in every door bay; not with doorArch or doorLeaf)'},
  {path: 'fronts[].pairTransom', type: 'boolean (with doorPairs: one transom light over both doors)'},
  {path: 'fronts[].doorSurround.pilaster', type: 'number 0.08..0.5 (m)'},
  {path: 'fronts[].doorSurround.cap', type: 'number 0.1..0.8 (m)'},
  {path: 'fronts[].wideGround.from', type: 'integer (axis)'},
  {path: 'fronts[].wideGround.to', type: 'integer (axis, > from)'},
  {path: 'fronts[].plinth', type: 'one of full|low (with a basement)'},
  {path: 'fronts[].shutters', type: 'one of none|ground|all'},
  {path: 'fronts[].basementBars', type: 'boolean'},
  // Windows.
  {path: 'fronts[].windowFrames.frame', type: 'number 0.04..0.18 (m)'},
  {path: 'fronts[].glassTone.colour', type: 'hex colour (the panes as the photo shows them; never the wall colour)'},
  {path: 'fronts[].glassTone.evidence', type: 'free text: what in the photo shows it'},
  {path: 'fronts[].axisHeads.<n>.kind', type: 'one of round|segmental|flat'},
  {path: 'fronts[].axisHeads.<n>.storeys', type: 'list'},
  {path: 'fronts[].storeyWindowWidths.<n>', type: 'number (m)'},
  {path: 'fronts[].axisSizes.<n>.height', type: 'number 0.15..0.9 (share of the storey)'},
  {path: 'fronts[].axisSizes.<n>.width', type: 'number 0.3..2.5 (m)'},
  {path: 'fronts[].axisSizes.<n>.head', type: 'number 0.4..0.98 (head line, share of the storey)'},
  {path: 'fronts[].axisSizes.<n>.storeys', type: 'list'},
  {path: 'fronts[].mullionWidth', type: 'number 0.02..0.3 (m)'},
  {path: 'fronts[].windowSills', type: 'one of consoles'},
  {path: 'fronts[].stairLight.axis', type: 'integer'},
  {path: 'fronts[].stairLight.breadth', type: 'number 0.12..1.2 (m)'},
  {path: 'fronts[].stairLight.from', type: 'list [storey, share]'},
  {path: 'fronts[].stairLight.to', type: 'list [storey, share]'},
  // Walls and crowns.
  {path: 'fronts[].quoins', type: 'one of none|stone'},
  {path: 'fronts[].jambBlocks.count', type: 'integer'},
  {path: 'fronts[].jambBlocks.rise', type: 'number (m)'},
  {path: 'fronts[].jambBlocks.reach', type: 'number (m)'},
  {path: 'fronts[].pierBlocks.long', type: 'number (m)'},
  {path: 'fronts[].pierBlocks.short', type: 'number (m)'},
  {path: 'fronts[].pierBlocks.rise', type: 'number (m)'},
  {path: 'fronts[].tilePanels.storeys', type: 'list'},
  {path: 'fronts[].tilePanels.colour', type: 'hex colour (measured)'},
  {path: 'fronts[].crownGroups[].from', type: 'integer (axis)'},
  {path: 'fronts[].crownGroups[].to', type: 'integer (axis)'},
  {path: 'fronts[].crownStepCap', type: 'one of point|flat'},
  {path: 'fronts[].atticLight.light', type: 'number 0.4..1.6 (m)'},
  {path: 'fronts[].atticLight.sill', type: 'number -0.5..2 (m)'},
  {path: 'fronts[].dormerLights', type: 'integer 1..8'},
  {path: 'palette.sash', type: 'hex colour (glazing bars, when they differ from the frame)'},
];

/**
 * FrontIntent members authors are not shown, each with the reason (kitDigest.test.ts fails on any other hidden member).
 * Code-set: a settle or the compiler writes them. Other districts: the kit draws them for building types the ring faces
 * do not have; surface them when a face needs one.
 */
export const NOT_FOR_AUTHORS: Readonly<Record<string, string>> = {
  crownHalf: 'code-set (crownHalves.ts settles a gable over a party wall)', eavesHeight: 'code-set (the measured eaves, continuity)', leanDegrees: 'canal-belt fronts built op vlucht; no ring face leans',
  repeat: 'whole-building modules, not a face plot', piers: 'margin piers; the settle cannot size them (windowSize.ts)', crownStepPointRise: 'glossary (STEPPED POINTED GABLE)', crownStepNeck: 'glossary (STEPPED POINTED GABLE)',
  storeyRibbons: '1930s ribbon windows (Rivierenbuurt); no ring face', extraDoorBays: 'Landlust slot blocks', doorRow: 'Landlust slot blocks', stoop: 'code-set (foot read, entrance.ts)',
  basementDoor: 'canal-belt souterrain door (entrance.ts sets it)', stoopRails: 'canal-belt stoops (entrance.ts)', atticWindowWidth: 'canal-belt neck window; atticLight says it on faces',
  loggia: 'Transvaalbuurt 1922 loggias; no ring face', friezeVents: 'canal-belt attic lights', corbelTable: 'Duivelseiland corbel tables; no ring face', eavesOverhang: 'Plan Zuid flat-roof overhangs; no ring face',
  dormerParty: 'Treslong half dormers', dormerHoist: 'De Pijp shop rows', dormerCap: 'hoist caps (canal belt)',
  retailSlot: 'code-set (scripts/block-face/retail-slot-migrate.ts opens a shopfront to the live retail layer)',
  panes: 'code-set (the pane counts read on each house photo, scripts/look pane counts, PR 824)',
};

/** The member names of an exported interface in the validator source (one level). */
export function interfaceMembers(src: string, name: string): string[] {
  const lines = src.split('\n'), start = lines.findIndex(l => l.startsWith(`export interface ${name} `)), out: string[] = [];
  if (start < 0) return out;
  let depth = 0;
  for (let i = start; i < lines.length; i++) {
    const l = lines[i];
    if (depth === 1) { const m = /^ {2}([a-zA-Z]+)\??:/.exec(l); if (m) out.push(m[1]); }
    for (const c of l.replace(/\/\*.*?\*\//g, '').replace(/'[^']*'/g, '').replace(/`[^`]*`/g, '')) { if (c === '{') depth++; if (c === '}') depth--; }
    if (i > start && depth === 0) break;
  }
  return out;
}

export function buildKitDigest(designs: object[], validatorSrc: string): KitDigest {
  const enums = validatorEnums(validatorSrc);
  const acc = new Map<string, {used: Set<number>; vals: unknown[]}>();
  designs.forEach((d, i) => walk(d, '', (path, v) => {
    if (!path) return;
    const a = acc.get(path) ?? {used: new Set(), vals: []};
    a.used.add(i); a.vals.push(v); acc.set(path, a);
  }));
  const fields: DigestField[] = [];
  for (const [path, {used, vals}] of [...acc].sort((a, b) => a[0].localeCompare(b[0]))) {
    const f: DigestField = {path, used: used.size, kind: 'mixed'};
    const last = path.split('.').pop()!.replace(/\[\]$/, '');
    const e = enumFor(path, enums);
    const prim = vals.filter(v => v === null || typeof v !== 'object');
    if (e && vals.every(v => typeof v === 'string' || v === null)) { f.kind = 'enum'; f.values = e.values; f.enumSource = e.source; }
    else if (vals.every(v => Array.isArray(v))) f.kind = 'list';
    else if (vals.every(v => v && typeof v === 'object')) f.kind = 'object';
    else if (TEXT_KEYS.has(last) && vals.every(v => typeof v === 'string')) f.kind = 'text';
    else if (vals.every(v => typeof v === 'boolean')) f.kind = 'boolean';
    else if (vals.every(v => typeof v === 'string' && HEX.test(v))) f.kind = 'colour';
    else if (vals.every(v => typeof v === 'number')) {
      const n = vals as number[];
      f.kind = n.every(Number.isInteger) ? 'integer' : 'number';
      f.min = Math.min(...n); f.max = Math.max(...n);
    } else if (prim.length === vals.length) {
      if (prim.every(v => typeof v === 'string')) f.kind = 'string';
      f.values = [...new Set(prim.map(v => JSON.stringify(v)))].sort().slice(0, 12);
    }
    fields.push(f);
  }
  // Round B: the schema fields no lane design uses yet, with their schema type (SURFACED_FIELDS).
  for (const x of SURFACED_FIELDS) if (!fields.some(f => f.path === x.path)) fields.push({path: x.path, used: 0, kind: 'string', surfaced: x.type});
  fields.sort((a, b) => a.path.localeCompare(b.path));
  return {designs: designs.length, fields, enums};
}

/** Compact text for a prompt: one line per field path, leaves only (objects are implied by their children). */
export function kitDigestText(d: KitDigest, minUsed = 1): string {
  const lines = [`Kit vocabulary: the fields lane-authored designs use (${d.designs} houses). path: type [allowed values] (houses using it)`];
  for (const f of d.fields) {
    if (f.surfaced) { lines.push(`${f.path}: ${f.surfaced} (unused so far; the kit draws it)`); continue; }
    if (f.used < minUsed || f.kind === 'object') continue;
    let t: string = f.kind;
    if (f.kind === 'enum') t = `one of ${f.values!.join('|')}`;
    else if (f.kind === 'integer' || f.kind === 'number') t = `${f.kind} ${f.min}..${f.max}`;
    else if (f.kind === 'colour') t = 'hex colour (measured by code where the pipeline gives one; never invent a wall hex)';
    else if (f.kind === 'text') t = 'free text: what in the photo shows it';
    else if (f.values) t = `${f.kind}: seen ${f.values.join(', ')}`;
    lines.push(`${f.path}: ${t} (${f.used})`);
  }
  return [...lines, '', ...KIT_GLOSSARY].join('\n');
}

/**
 * What the geometry numbers mean (round 2): the field list gives ranges only, and authors read `crownRise` as metres
 * (4.5 m necks on ruysch-307-393) and never saw `shouldered`, which no lane design used yet. Hand-kept, short; each line
 * names the intent.ts field it explains.
 */
export const KIT_GLOSSARY = [
  'SHOPS (2026-12-18): an ordinary shop ground storey is a retailSlot (paint, residentialDoor, shopShare, bays, storeys, head round|segmental for arched shop openings, a rigid canopy): the live layer draws the tenant. Never write a business name, sign text or fabric awning: the compile refuses the face (baked-tenant). A shopfront only for a designer brand logo flagship or a measured display, with no name.',
  'WHAT THE CROWN AND BALCONY NUMBERS MEAN:',
  'crownRise: crown top over the eaves in UPPER-STOREY heights (0.5 = half a storey, about 1.6 m; 1.0 = one storey). Read it off the photo: the gable top over the cornice line divided by the top storey height.',
  'crownAt {from, to}: the share of the front width the gable covers, from the viewer\'s left; beside it the front ends at the eaves and its cornice runs there.',
  'gable kinds: step | neck (narrow plumb neck on shoulders) | raised-neck | bell (curved flanks into a narrow top) | spout | point (triangle) | shouldered (plumb sides `shouldered.shoulder` m over the eaves, then rakes up `shouldered.rise` m to a flat top `shouldered.flatTop` m wide, straight, `shouldered.curve: "convex"`, or `shouldered.steps` 1-6 treads a side to the point (a plumb brick block with a stepped crest; `gableOrnament.stepPinnacles` puts a tip on each tread, or "shoulders" a curled claw on each shoulder only; `crestFill` wall|shade draws claws, tips and finial in brick): a broad broken-pitch gable front; crownRise unused) | cornice | flat.',
  'neck and bell shape: crownNeckWidth = neck width as a share of the crown width (default 0.5 neck, 0.46 bell); crownShoulderRise = where the flank meets the neck as a share of the rise (default 0.45 neck, 0.55 bell); crownShoulder = flank curve concave|ogee|straight|convex; crownCap = top shape.',
  'a small curved gable over one axis, standing on the cornice (a dormer gable): gable bell or neck with crownAt over that axis and crownRise about 0.4-0.7, cornice kept.',
  'DORMERS OVER A LOW ROOF: a stated low roof (roof.rise, no dormerFloor) does not host a tall dormer. A white trim dormer (dormerStyle flat or plain, no dormerBody) may rise at most 0.3 m over that roof\'s top, else the kit refuses the face (dormers-hosted): size it to the photo (dormerSize.rise), give it a body (dormerBody brick, stone, zinc or timber), or state roof.dormerFloor only where the photo shows the roof that high.',
  'ERKER (a storey-high bay window over one or more axes, projecting from the front on storeys 1-3): bayWindows {bays: {from, to} (axis indices), storeys: [consecutive], cap: flat | hip | none, finish: "painted" for a white timber erker, plan: canted (default: a flat front with angled sides) | segmental (a bow: the front curves in one shallow arc) | round (half-round, the glass turning the corners, sides leaving the wall square)}. Read the plan on the photo: curved glass or a curved lid is segmental or round, never canted.',
  'PLUMB-SIDED GABLE BLOCK (round 11, Oud-Zuid/Oud-West 1890s rows: a gable block with plumb brick sides over one or two axes, scroll ears at its foot, a triangular or stepped top, an attic window in it): gable neck, crownAt the block with its ears, crownNeckWidth 0.75-0.8, crownShoulderRise 0.2, crownCap pediment (segmental or rounded for a curved top), crownRise the top over the cornice (usually 0.6-1.1: these blocks rise less than a storey and a half, and code caps any crown at 1.25 x its crownAt span + 0.6 m), crownAt as wide as the block with its ears (1-2 window bays). Never point or step for it: those taper from the cornice and draw a spike over a third of the front.',
  'ONE GABLE ON THE PARTY WALL (mieris-32-50 plots 5-6, round 20): a gable whose apex stands over the party wall between two plots is drawn as two halves that meet at the apex: the left plot crownHalf "left" with crownAt {"from": f, "to": 1}, the right plot crownHalf "right" with crownAt {"from": 0, "to": t}, the same gable kind, rise and cap on both (a crown field; on a type, one crown variant per half). Never a whole gable on each plot: two spikes side by side.',
  'GABLE BLOCK OR TOWER: a narrow gable block over one axis with an arched or round-topped window and curved or stepped shoulders is the PLUMB-SIDED GABLE BLOCK (gable neck, crownCap rounded or segmental, atticShape arched), never a tower. A tower is a brick turret as wide at its top as at its foot under a pyramid, flat or stepped cap; a gable block narrows, curves or steps to its top.',
  'a broad roof front over the whole width whose flanks slope or curve in from the cornice to a short flat top, with a dormer or window in it (late-19th c.): gable shouldered (shoulder 0.2-0.5, rise to the top, flatTop the top width, curve "convex" when the flanks bulge) with its lights as attic windows, and that plot eaves: "row"; a plain mansard (roofFront mansard) only when its outline is a rectangle.',
  'dormers: dormerStyle plain|pediment|pointed|box|flat|arched; dormerSize {sill, rise, setback} in metres.',
  'balconies.style: every balcony draws a French window, its opening down to the storey floor; guard (a rail across a window that reaches the floor; projecting: true adds a thin slab; a low rail over a sash on a sill is no balcony: leave it out and say it in schemaLimits) | timber-bracketed (white timber platform on carved brackets) | stone-console (stone slab on two stone consoles; iron rail) | iron-bracketed (thin iron floor on dark iron brackets under an iron rail: the projecting wrought-iron balconies of 1890-1910 rows) | slab-hood. rail (iron|turned) only with timber-bracketed, stone-console or iron-bracketed.',
  'groundFront {kind: wall|pui|arcade, bays: [door|glazed-door|window|shutter|panel|blank, ...]}: a ground storey of separate openings (offices, a closed shop); not with shopfront; basement none.',
  'roof.source: code sets front (the roof the street front implies); leave it out.',
  'roof.rise: the roof face you SEE over the cornice, in top-storey heights; a dormer standing on a low roof is not a rise. Leave it out when the photo shows only a sliver of roof behind the cornice.',
  'WHITE (round 4): each white element has its own field; set the ones the photo shows and only those. Window frames, sashes and transom bars: palette.frame (white or cream when they read white). Their WIDTH: windowFrames {frame: m} draws the frame of every storey window that wide inside the opening (0.04-0.18 m; default 0.07), and the plain sash bars with it; painted timber sashes that read as a broad white border round the glass at street distance (late-19th-c. rows, most ring houses): frame 0.11-0.14 with palette.frame white or cream; leave it out for slim dark or modern frames. A toplight\'s transom bar inside the window: windows casement-toplight / casement-transom. White stone bands or block bands running through the wall at transom height (Oud-Zuid 1900s): bands painted, bandLines [transom], bandTransomAt = the band\'s height share of the window from the sill, bandHeights.transom = its height in m, in palette.stone. String courses at sill or floor lines: bands storey|lintel|both with palette.band (a white or cream hex when they read white; a brick hex when they are brick). Sills and lintels: windowSurround sill|stone-lintel|keystone|full-frame with palette.stone. Cornice: code measures its paint on the strip against the white frames and overwrites palette.cornice; a dark cornice is never drawn white.',
  'HOUSE DOOR: doorLeaf {span m, leaves 1|2, panels, glazedUpper share, fanlightPanes, arch} says the door as the photo shows it: a wide double door (1.5-2.4 m), panelled leaves glazed above, a fanlight of several panes, a brick arch over door and fanlight. Without it the kit draws a narrow plain two-leaf slab under a one-pane transom.',
  'GLASS TONE: where the panes read pale in the photo (net curtains, white blinds, sky reflections across most windows of a front), glassTone {colour: the panes as the photo shows them, evidence: what makes them pale}. Absent = the stock dark glass; never for a few odd windows.',
  'WINDOW HEADS: windowHead.kind flat = rectangular head (a plain lintel or keystone, NO arch); relieving = square head under a brick segmental arch (tympanum dark|band); segmental/round = the window itself is arched. Draw an arch only where the photo shows one, on the storeys it shows (windowHead.storeys). Look for them: a relieving arch over every window of a storey is easy to miss at strip size. archRing.colour is the ring as the photo shows it: band (palette.band = the ring brick, darker red or orange) or stone (light voussoirs); wall draws the ring in the wall brick itself and cannot be seen, so use it only when the photo ring cannot be told from the wall. A crown variant may set its own windowHead and windowSurround when its houses differ below the gable (e.g. the gabled houses of a row have flat heads with keystones: crowns.<name>.windowHead {kind: flat}, windowSurround keystone).',
  'WIDE WINDOWS (David 2026-12-01: wide multi-light windows drawn as pairs of narrow tall ones): a wide window split into lights by mullions is ONE window in ONE bay. Narrow side lights flanking a wide light: windows casement-sidelights-toplight; three equal lights: casement-triple; two casement pairs under one top light: casement-toplight-double. A front of narrow windows with one wide multi-light axis: the wide kind on that axis only (axisWindows {"<axis>": kind}). Lights that stand apart, each in its own white frame, with a pier of stone or brick between them (Oud-Zuid around 1900): add windowFrames {frame: 0.12-0.18}; the mullions of the casement kinds take the frame width. Give it its width with windowShare (or that bay\'s bayFill); never draw its lights as bays of their own (no 0.5-0.8 m slit bays between wide ones), and count bays by the piers of wall between windows.',
  'STEPPED POINTED GABLE: gable step with crownStepCap "point": the steps climb to a neck that ends in a pointed apex (crownStepPointRise = the point\'s share of the gable rise, default 0.35; crownStepNeck = the neck width share, default 0.4; crownSteps per side). Use it for a stepped gable with a pointed top; bell is a curved flank, never steps.',
  'CORNICE KINDS: simple = a moulded cornice; bracketed = on brackets or consoles; heavy = a deep projecting cornice; frieze = a TALL (1.6 m) PAINTED attic frieze under the cornice, only when that band is plastered or painted. A brick frieze (brick dentils, brick panels) under the cornice is wall: use bracketed or simple, never frieze.',
  'DORMER STYLES: flat = a flat-topped dormer with a cornice lid (often white with pilasters); pediment = a triangular pediment over it; pointed = a steep pointed roof. Pick by the dormer\'s top outline.',
  // Likeness fields (face-kit lane, lennepkade-1-17 2026-12-01): each existed, the first batch's authors never reached for them.
  'LIKENESS (late-19th c. rows, lennepkade-1-17): the parts that carry the feel of a front, each with its own field.',
  'DEEP CORNICE: the bare cornice kinds draw a 0.35-0.6 m strip. A cream cornice band 1-1.5 m deep is entablature (a front field, with cornice bracketed|heavy kept), e.g. {"rise": 1.3, "cap": 0.35, "frieze": "trim", "architrave": 0.12, "consoles": 7, "dentils": {"pitch": 0.22, "block": 0.1, "rise": 0.14}}; frieze "wall" = brick between the consoles. rise = the band\'s height in m read on the photo. A plain projecting cream band up to 1 m deep (no frieze under it) is the cap itself: cap up to 1.0, rise at least cap + 0.1.',
  'CONSOLE CORNICE (a deep projecting corona on scrolled consoles): cornice heavy with an entablature that names consoles draws console blocks under a 0.6 m corona; cornice bracketed keeps the flat band.',
  'STRIPED FRONT (red brick and cream stone courses): bands painted with bandLines [sill, transom, head] and bandHeights {sill, head, transom} 0.15-0.25 m, in palette.stone; cream blocks bonded into every window jamb: jambBlocks {count, rise, reach}; white blocks on the piers at the head line only: pierBlocks {long, short, rise}. Cream (not white) stone or stucco dressings: palette.stoneMaterial painted with palette.stone the measured cream.',
  // Structure the unaided authors missed although the kit draws it (face-r4 round 5: bilderdijkkade-52-58, heije-41-53).
  'SEVERAL GABLES ON ONE FRONT (twin gables on one building): crownGroups [{"from": 0, "to": 1}, {"from": 2, "to": 3}] (bay axes, inclusive), each group one crown of the front\'s gable type with the eaves line between; never one broad gable spanning both. A flat-topped block between gabled plots is gable flat (cornice line, sky above), not a pitched gable.',
  'BAY RHYTHM: unequal window axes (wide-narrow-narrow-wide; a wide window beside a pair of narrow ones) are bayWidths weights, one per bay, counted by the brick piers between windows; equal bays only when the photo shows equal piers.',
  'DARK BASE STOREY (stone, tile or dark brick under a lighter wall, 1980s-2000s infill and 1920s blocks): paintedStoreys {"storeys": [0], "colour": "#3b3a38"} in the measured base colour; groundFront colour paints only light grounds.',
  'ARCHED GATEWAY: an arched entrance on the ground up to 2.6 m wide is doorArch {span, apex} on its doorBay (apex at least span / 2 + 1.2). A wider carriage arch the kit cannot draw goes in schemaLimits; never draw a gable or a tower for it.',
  'ARCHED ENTRANCE OVER A STOOP: on the ground, basement stoop-and-windows, doorArch {span, apex} and doorReveal {form portiek, deep}; not with a groundFront.',
  'STRIPED GROUND STOREY (cream or white courses across the ground storey\'s brick every few courses, 1920s-30s blocks): brickStripes [{"rise": [0.25, top of the ground storey minus 0.15], "pitch": 0.25-0.45, "stripe": 0.08-0.12}] on the front (rise in METRES over the street), palette.band the stripe colour; a ground storey in a brighter brick than the storeys over it adds paintedStoreys {storeys: [0], colour} in that brick. Describe stripes only when drawn.',
  'PAINTED GROUND STOREY (cream stucco under brick): groundFront kind wall with colour (e.g. cream-painted) paints the ground storey; without groundFront: paintedStoreys {storeys: [0], colour}.',
  'GABLE FINISH: a plastered gable is renderedGable {"bargeboard": 0.15 (m, 0.08-0.4), "colour": "#e8dfc4"} (a crown field: on a crown variant). Stone stripes across a brick gable are brickStripes (a front/body field, not a crown field: patch the plot) [{"rise": [14.2, 19.5], "pitch": 0.9, "stripe": 0.3}], rise in METRES over the street from about the eaves to the gable top, with palette.band the stripe colour; stripes over the eaves are clipped to the gable outline.',
  'STONE DORMER (a cream aedicule round a small window, pilasters and a pediment): dormerStyle pediment, dormerBody stone, dormerWindow {"light": 0.8, "apron": 0.35, "tall": 1.1} (window width, apron under it, window height, m), dormerSize.rise the body height (about 2 m).',
  'ROOF OVER DORMERS: when the photo shows sky beside the dormers just over the cornice (no slate face), the roof is low and out of sight: roof.pitchDeg 25-35 with roof.rise 0.3 and no dormerFloor; the dormers then stand proud against the sky as in the photo.',
  // Round B (Fable critique 2026-12-02): fields the kit draws that no author had used, because the table never showed them.
  'GROUND STOREY (round B): say the doors and the base as the photo shows them. One house door: doorLeaf {span, leaves 1|2, panels, glazedUpper, fanlightPanes, arch: true when a brick or stone arch spans door and fanlight}. Two house doors side by side in one door bay (each its own frame, a pier or post between): doorPairs true (not with doorLeaf or doorArch), pairTransom true when one fanlight spans both. The ground windows of two or more axes as one wide casement beside the door: wideGround {from, to} (axes, the door outside them). Painted pilasters and a cap round the door: doorSurround {pilaster, cap} (m). A stone base under a basement: plinth full (stone over the whole basement) | low (0.45 m stone, brick above).',
  'STAIR WINDOW (round B: heije-40-56, bellamy-127-141, hasebroek-105-115): a row house whose door axis carries one small window on every upper storey beside tall ones is axisSizes {"<axis>": {height: share of the storey, width: m, storeys}}: the small window hangs from the storey head line (head to move it); the other axes keep the front\'s size. Never draw it as a third tall window.',
  'MULLIONS (round B): mullionWidth = the posts between the lights of a multi-light window (casement kinds, two-light, cross) in metres as the photo shows them: broad white timber posts 0.1-0.15, slim metal 0.03. Never on sashes. With windowFrames on the light-pier kinds the mullions already take the frame width; mullionWidth wins.',
  'WHAT IS NOT THE BUILDING (round B): scaffold, sheeting, hoardings, boarded or blinded windows, lit shop interiors at night and graffitied roller shutters are transient. Draw the building behind them in its plain period default (the series value, else a cornice at the row line, the row\'s wall family, plain tall windows), say the state in schemaLimits as "read, not drawn", and never draw the wrap, the boards or the shutter as architecture.',
  'HIDDEN ROOF (round B): only a plot whose frontRead says roof "not seen" (a tree crown or the photo\'s top hides everything over the cornice) draws the cornice only (no gable, no dormers, no roof rise), said in schemaLimits; never copy a neighbour\'s roof, never invent one. A roof face you cannot see is no hidden roof: dormers, dormer boxes, gables and roof edges seen over the cornice are drawn as seen, whatever hides the slope.',
];

/**
 * A shorter digest for the calls that patch an existing description (face round 7 budget, 2026-12-02): the revise pass
 * and the validator repair sent all 24.9k characters of the digest again (about 6.5k tokens, counted twice on an image
 * call: written to the prompt cache and read back after the Read turn). Keeps the header line, the field lines whose
 * path names one of `names` (any segment, `[]` dropped: `balconies` keeps `fronts[].balconies.style`), and the prose
 * after the field table (the meanings and rules), whole. Pure.
 */
export function compactDigest(digest: string, names: Iterable<string>): string {
  const keep = new Set(names), lines = digest.split('\n'), blank = lines.indexOf('');
  const table = blank < 0 ? lines : lines.slice(0, blank), prose = blank < 0 ? [] : lines.slice(blank);
  const kept = table.slice(1).filter(l => { const path = l.split(':')[0]; return path.split('.').some(seg => keep.has(seg.replace(/\[\]$/, ''))); });
  return [table[0], ...kept, ...prose].join('\n');
}

/** Every object key in a JSON value (the field names a description uses). */
export function keysOf(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) for (const x of v) keysOf(x, out);
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { out.add(k); keysOf(x, out); }
  return out;
}
