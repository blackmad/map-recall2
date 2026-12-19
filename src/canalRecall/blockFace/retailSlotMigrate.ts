/**
 * Shopfront -> retail slot migration of a block-face intent (live retail in custom buildings, plan 2026-12-17; driver
 * scripts/block-face/retail-slot-migrate.ts). An ordinary high-street `shopfront` becomes a `retailSlot`: the compile
 * then cuts an open retail bay (buildingRecipe/retailSlot.ts) that the live shop layer fills, instead of baking a pui,
 * fascia and stick-font sign that go stale when the tenant changes.
 *
 * Kept on the slot (the architecture): `residentialDoor`, `shopShare`, `bays`, `storeys`, an arched `head` (since
 * 2026-12-18: the slot keeps the arch as a fanlight over the open bay, retailSlot.ts `retailFanlight`), a rigid canopy
 * (`awning` style rigid, with its glass blocks and wall courses), and the pui paint (`shopfront.colour` -> `paint`). What the
 * tenant owns (sign text and colours, fascia and riser colours, a fabric awning's colour, the name) leaves the intent and
 * is kept as a hint with its strip date (`FaceHint`), so nothing read off a photo is lost.
 *
 * Left baked and proposed as `bespoke` (the landmark safeguard, David 2026-12-17: "be careful not to ruin landmark
 * models by shoving a generic cafe in the bottom"): a measured luxury `display`, a
 * sign whose brand logo is drawn (data/retail-ground/hooft-logos), a front marked `shopfront.bespoke`, and any house with
 * a historic `groundFront`. The migration never sets `bespoke` itself; it lists them.
 *
 * Shopfronts live in four places of a face intent: a house's `design.fronts[]`, a `sameAs` house's `overrides.fronts[]`,
 * a typed house's `type.ground` and its `type.modules[].ground` (the type library itself carries no shopfront).
 */
import type {RetailSlotIntent, ShopfrontIntent} from '../buildingRecipe/intent.ts';
import {signLogoFor} from '../buildingRecipe/signLogos.ts';

export interface FaceHint {
  pandId: string; address?: string; where: string;
  name?: string; sign?: {text: string; textColour?: string; background?: string; mount?: string};
  colour?: string; fasciaColour?: string; stallriserColour?: string;
  awning?: {style: string; colour: string; fasciaColour?: string};
  /** The photo the shop was read from (`groundFloor.photoDate`, else the face's first source date). */
  stripDate?: string;
}
export interface BespokeFront { pandId: string; address?: string; where: string; why: string[] }
export interface MigrateResult {
  intent: any; converted: FaceHint[]; bespoke: BespokeFront[]; changed: boolean;
  /** Each converted shopfront with the slot that replaced it, for the minimal-diff text rewrite (`rewriteShopfrontText`). */
  pairs: {shopfront: Partial<ShopfrontIntent>; retailSlot: RetailSlotIntent}[];
}

/** Why a shopfront stays baked (empty: it migrates). `groundFront`: the house also carries a historic ground front. */
export function bespokeReasons(sf: Partial<ShopfrontIntent>, groundFront: boolean, logo: (text: string) => unknown = signLogoFor): string[] {
  const why: string[] = [];
  if (sf.bespoke) why.push('shopfront.bespoke');
  if (sf.display) why.push('measured luxury display');
  if (sf.sign && typeof sf.sign === 'object' && sf.sign.text && logo(sf.sign.text)) why.push(`brand logo (${sf.sign.text})`);
  if (groundFront) why.push('historic groundFront');
  return why;
}

/** The slot a shopfront becomes: its architecture only. */
export function slotOfShopfront(sf: Partial<ShopfrontIntent>): RetailSlotIntent {
  const aw = sf.awning?.style === 'rigid' ? sf.awning : undefined;
  return {...(sf.colour ? {paint: sf.colour} : {}), ...(aw ? {awning: aw} : {}), ...(sf.residentialDoor ? {residentialDoor: sf.residentialDoor} : {}),
    ...(sf.shopShare !== undefined ? {shopShare: sf.shopShare} : {}), ...(sf.bays ? {bays: sf.bays} : {}), ...(sf.storeys ? {storeys: sf.storeys as 1 | 2} : {}),
    ...(sf.head ? {head: sf.head} : {}), ...(sf.evidence ? {evidence: sf.evidence} : {})};
}

/** What the tenant owned, as a hint. */
export function hintOfShopfront(sf: Partial<ShopfrontIntent>, at: {pandId: string; address?: string; where: string; stripDate?: string}): FaceHint {
  const sign = sf.sign && typeof sf.sign === 'object' ? {text: sf.sign.text, ...(sf.sign.textColour ? {textColour: sf.sign.textColour} : {}), ...(sf.sign.background ? {background: sf.sign.background} : {}), ...(sf.sign.mount ? {mount: sf.sign.mount} : {})} : undefined;
  const aw = sf.awning && sf.awning.style !== 'rigid' && sf.awning.style !== 'none' ? {style: sf.awning.style, colour: sf.awning.colour, ...(sf.awning.fasciaColour ? {fasciaColour: sf.awning.fasciaColour} : {})} : undefined;
  return {...at, ...(sf.name ? {name: sf.name} : {}), ...(sign ? {sign} : {}), ...(sf.colour ? {colour: sf.colour} : {}), ...(sf.fasciaColour ? {fasciaColour: sf.fasciaColour} : {}),
    ...(sf.stallriserColour ? {stallriserColour: sf.stallriserColour} : {}), ...(aw ? {awning: aw} : {})};
}

/** Migrate one face intent (a deep copy; the input is not touched). `logo` looks up a drawn brand logo by sign text. */
export function migrateFaceIntent(input: any, logo: (text: string) => unknown = signLogoFor): MigrateResult {
  const intent = structuredClone(input), converted: FaceHint[] = [], bespoke: BespokeFront[] = [], pairs: MigrateResult['pairs'] = [];
  const faceDate: string | undefined = intent.sources?.find((s: any) => s.capturedAt)?.capturedAt;
  const hasGroundFront = (h: any) => !!(h.design?.fronts?.some((f: any) => f.groundFront) || h.overrides?.fronts?.some((f: any) => f?.groundFront)
    || (h.type?.ground && typeof h.type.ground === 'object' && 'groundFront' in h.type.ground) || h.type?.modules?.some((m: any) => m.ground && typeof m.ground === 'object' && 'groundFront' in m.ground));
  for (const h of intent.houses ?? []) {
    const at = (where: string) => ({pandId: h.pandId, ...(h.address ? {address: h.address} : {}), where, ...(h.groundFloor?.photoDate ?? faceDate ? {stripDate: h.groundFloor?.photoDate ?? faceDate} : {})});
    const gf = hasGroundFront(h);
    // Each holder of a shopfront: the object and the key under which it sits.
    const holders: {obj: any; where: string}[] = [];
    (h.design?.fronts ?? []).forEach((f: any, i: number) => { if (f?.shopfront && typeof f.shopfront === 'object') holders.push({obj: f, where: `design.fronts[${i}]`}); });
    (h.overrides?.fronts ?? []).forEach((f: any, i: number) => { if (f?.shopfront && typeof f.shopfront === 'object') holders.push({obj: f, where: `overrides.fronts[${i}]`}); });
    if (h.type?.ground && typeof h.type.ground === 'object' && h.type.ground.shopfront) holders.push({obj: h.type.ground, where: 'type.ground'});
    (h.type?.modules ?? []).forEach((m: any, i: number) => { if (m.ground && typeof m.ground === 'object' && m.ground.shopfront) holders.push({obj: m.ground, where: `type.modules[${i}].ground`}); });
    for (const {obj, where} of holders) {
      const sf = obj.shopfront as Partial<ShopfrontIntent>;
      const why = bespokeReasons(sf, gf, logo);
      if (why.length) { bespoke.push({pandId: h.pandId, ...(h.address ? {address: h.address} : {}), where, why}); continue; }
      converted.push(hintOfShopfront(sf, at(where)));
      // Key order kept: the slot takes the shopfront's place.
      const out: any = {}, retailSlot = slotOfShopfront(sf);
      pairs.push({shopfront: sf, retailSlot});
      for (const [k, v] of Object.entries(obj)) if (k === 'shopfront') out.retailSlot = retailSlot; else out[k] = v;
      for (const k of Object.keys(obj)) delete obj[k];
      Object.assign(obj, out);
    }
  }
  return {intent, converted, bespoke, changed: converted.length > 0, pairs};
}

/** End (exclusive) of the JSON value that starts at `i` (after whitespace). */
function valueEnd(t: string, i: number): number {
  while (/\s/.test(t[i])) i++;
  if (t[i] === '"') { for (i++; t[i] !== '"'; i++) if (t[i] === '\\') i++; return i + 1; }
  if (t[i] === '{' || t[i] === '[') {
    let depth = 0;
    for (; i < t.length; i++) {
      const c = t[i];
      if (c === '"') { i = valueEnd(t, i) - 1; continue; }
      if (c === '{' || c === '[') depth++;
      else if ((c === '}' || c === ']') && --depth === 0) return i + 1;
    }
    throw Error('unterminated JSON value');
  }
  const m = /^[^,}\]\s]+/.exec(t.slice(i));
  if (!m) throw Error(`no JSON value at ${i}`);
  return i + m[0].length;
}

/** The top-level members of the object text `o`: key -> the value's own text. */
function membersOf(o: string): Map<string, string> {
  const out = new Map<string, string>();
  let i = 1;
  for (;;) {
    while (/[\s,]/.test(o[i])) i++;
    if (o[i] === '}') return out;
    const k0 = i, k1 = valueEnd(o, i), key = JSON.parse(o.slice(k0, k1));
    i = o.indexOf(':', k1) + 1;
    while (/\s/.test(o[i])) i++;
    const v1 = valueEnd(o, i);
    out.set(key, o.slice(i, v1));
    i = v1;
  }
}

/** [start, end) of the value of top-level member `key` in the object text `t`, or undefined. */
function topLevelValue(t: string, key: string): [number, number] | undefined {
  let i = t.indexOf('{');
  if (i < 0) return undefined;
  for (i++;;) {
    while (/[\s,]/.test(t[i])) i++;
    if (i >= t.length || t[i] === '}') return undefined;
    const k1 = valueEnd(t, i), k = JSON.parse(t.slice(i, k1));
    i = t.indexOf(':', k1) + 1;
    while (/\s/.test(t[i])) i++;
    const v1 = valueEnd(t, i);
    if (k === key) return [i, v1];
    i = v1;
  }
}

const canon = (v: unknown): string => JSON.stringify(v, (_k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x);

/**
 * Rewrite a face intent's text with the fewest changed lines: each `"shopfront": {...}` whose value equals a converted
 * shopfront becomes `"retailSlot": {...}`, the slot's values copied as the file wrote them (the shopfront's `colour`
 * text becomes `paint`), in the file's own indentation. The rest of the file is untouched. Throws when a converted
 * shopfront is not found in the text.
 */
export function rewriteShopfrontText(raw: string, pairs: MigrateResult['pairs']): string {
  return rewriteShopfrontObjects(raw, pairs.map(p => ({shopfront: p.shopfront, key: 'retailSlot', value: p.retailSlot, ownKey: {paint: 'colour'}})));
}

/** One shopfront object to replace: the old value, the member key it goes under and its new value. */
export interface ShopfrontEdit {
  shopfront: Partial<ShopfrontIntent>; key: 'shopfront' | 'retailSlot'; value: object;
  /** A new member's text is copied from this old member when their values are equal (`paint` <- `colour`). */
  ownKey?: Record<string, string>;
}

/**
 * The general form of `rewriteShopfrontText` (the bespoke slot, blockFace/bespokeSlot.ts, also edits shopfronts in
 * place): each `"shopfront": {...}` in the houses whose value equals an edit's `shopfront` becomes `"<key>": <value>`,
 * every member whose value is unchanged copied as the file wrote it, in the file's own indentation (a one-line object
 * stays on one line). Throws when an edited shopfront is not found in the text.
 */
export function rewriteShopfrontObjects(raw: string, edits: ShopfrontEdit[]): string {
  const left = edits.map(e => ({key: canon(e.shopfront), edit: e, used: false}));
  let out = '', from = 0;
  // Only the houses hold migrated shopfronts: a face's own `types` library can carry an identical shopfront text,
  // which stays (schuyt-18-34), so the scan starts and ends at the top-level `houses` value.
  const houses = topLevelValue(raw, 'houses');
  const re = /"shopfront"\s*:\s*/g;
  re.lastIndex = houses?.[0] ?? 0;
  for (let m: RegExpExecArray | null; (m = re.exec(raw)) && (!houses || m.index < houses[1]);) {
    const v0 = m.index + m[0].length;
    if (raw[v0] !== '{') continue;
    const v1 = valueEnd(raw, v0), text = raw.slice(v0, v1);
    const hit = left.find(l => !l.used && l.key === canon(JSON.parse(text)));
    if (!hit) continue;
    hit.used = true;
    const members = membersOf(text), multiline = text.includes('\n');
    const lineStart = raw.lastIndexOf('\n', m.index) + 1, base = /^\s*/.exec(raw.slice(lineStart))![0];
    const inner = multiline ? (/\n(\s*)"/.exec(text)?.[1] ?? base + ' ') : '';
    const parts = Object.entries(hit.edit.value).map(([k, v]) => {
      const own = members.get(hit.edit.ownKey?.[k] ?? k);
      return `${JSON.stringify(k)}: ${own !== undefined && canon(JSON.parse(own)) === canon(v) ? own : JSON.stringify(v)}`;
    });
    const body = !parts.length ? '{}' : multiline ? `{\n${parts.map(p => inner + p).join(',\n')}\n${base}}` : `{${parts.join(', ')}}`;
    out += raw.slice(from, m.index) + `${JSON.stringify(hit.edit.key)}: ${body}`;
    from = v1;
    re.lastIndex = v1;
  }
  const missing = left.filter(l => !l.used).length;
  if (missing) throw Error(`${missing} edited shopfront(s) not found in the intent text`);
  return out + raw.slice(from);
}
