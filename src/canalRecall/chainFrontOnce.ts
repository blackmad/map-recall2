// One front per supermarket (lane chain-fronts-specs-20261212; David's notes 4bbb6778 "why isn't this using our AH
// logo/wordmark?" and 4d040a66, white bars round the AH logo). Default on; `?chainFrontOnce=0` (CHAIN_FRONT_ONCE=0 in
// Node) off, byte-identical to before.
//
// Two fronts drew one store. The old chain fascia (threeBuildingMesh.ts chainFrontTris: a 0.7 m board, a 1 m white logo
// panel with a square mark and blocky "AH" letters, from shopfronts.json `chains`) hung off the model-front `if`, so it
// drew on every pand with `shopChain` whether or not the retail template front (retailFront.ts, the chain's real logo
// cell) drew there too: 221 of the 245 chain pands drew both. Of the other 24, 17 have the store's retail front on a
// piece of the same pand (`passage:<id>:n`, `part:<id>:n`) or on a neighbour within CHAIN_SIBLING_M, so the old fascia
// doubled it there; 7 have no retail row at all and only ever drew the old fascia.
// With the flag:
//   - the mesher draws the old fascia only on a pand that has no retail front;
//   - the decorator drops `shopChain` from a pand whose store's retail front is on a sibling (`drop`), and stamps a
//     retail template row (the chain's own template, or its type's template under '@<key>') on a pand with none (`move`).
// Pure: Node build, tests, the browser and the mesh workers.

export const CHAIN_FRONT_ONCE_DEFAULT = true;
export function chainFrontOnceEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]chainFrontOnce=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? CHAIN_FRONT_ONCE_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallChainFrontOnce`. */
export function chainFrontOnceOn(): boolean {
  const g = globalThis as { __canalRecallChainFrontOnce?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallChainFrontOnce === 'boolean') return g.__canalRecallChainFrontOnce;
  return (cached ??= chainFrontOnceEnabled(g.location?.search ?? null, g.process?.env?.CHAIN_FRONT_ONCE ?? null));
}

/** A same-chain retail row this close to the old chain point (m) is the same store's front on another feature. */
export const CHAIN_SIBLING_M = 45;
/** Old chain keys (shopfronts.ts SUPERMARKET_CHAINS) whose retail chain key (retailChains.gen.ts) is spelled otherwise. */
export const CHAIN_KEY_ALIAS: Readonly<Record<string, string>> = { spar: 'spar-city' };

/** A template row's chain: its template name when that is a chain template (ah, jumbo, dirk), else its '@<key>' word. */
export function rowIsChain(key: string, template: string, word: string | undefined): boolean {
  if (template === key) return true;
  if (!word?.startsWith('@')) return false;
  const k = word.slice(1);
  return k === key || k === CHAIN_KEY_ALIAS[key] || k.startsWith(`${key}-`);
}

/** The retail template row a chain pand with none takes: [template, lng, lat, word, nearest]; null when no template fits. */
export function chainTemplateRow(key: string, lng: number, lat: number, templates: readonly string[], chains: Readonly<Record<string, { template: string }>>): [string, number, number, string, 1] | null {
  if (templates.includes(key)) return [key, lng, lat, '', 1];
  const k = chains[key] ? key : CHAIN_KEY_ALIAS[key];
  const row = k ? chains[k] : undefined;
  return row && templates.includes(row.template) ? [row.template, lng, lat, `@${k}`, 1] : null;
}

export type ChainFate = { fate: 'keep' } | { fate: 'drop'; by: string } | { fate: 'move'; row: [string, number, number, string, 1] };
type Row = readonly [number, number, number, ...unknown[]];

/**
 * What the old chain front on pand `id` (chain `key` at [lng, lat]) becomes when the pand has no retail row of its own.
 * `rows` are the template extract's rows (pand -> [template index, lng, lat, word?, ...]); `names` its template names;
 * `valid` the templates the mesher draws (retailTemplates.ts RETAIL_TEMPLATES); `chains` the retail chain table.
 */
export function legacyChainFate(id: string, key: string, lng: number, lat: number, rows: Readonly<Record<string, Row>>, names: readonly string[], valid: readonly string[], chains: Readonly<Record<string, { template: string }>>): ChainFate {
  const kx = 111_320 * Math.cos(lat * Math.PI / 180), ky = 110_540;
  // A piece of the pand itself (an OSM passage or part cut from it) with any row is the newer read of this ground floor.
  const piece = Object.keys(rows).find(b => b.startsWith('passage:') || b.startsWith('part:') ? b.split(':')[1] === id : false);
  if (piece) return { fate: 'drop', by: piece };
  let near: string | null = null, nearD = Infinity;
  for (const [b, r] of Object.entries(rows)) {
    if (b === id || !rowIsChain(key, names[r[0]] ?? '', typeof r[3] === 'string' ? r[3] : undefined)) continue;
    const d = Math.hypot((r[1] - lng) * kx, (r[2] - lat) * ky);
    if (d < nearD) { nearD = d; near = b; }
  }
  if (near && nearD <= CHAIN_SIBLING_M) return { fate: 'drop', by: near };
  const row = chainTemplateRow(key, lng, lat, valid, chains);
  return row ? { fate: 'move', row } : { fate: 'keep' };
}

// Chain units (batch 2, note 1fcd668d: the HEMA at Haarlemmerplein 10 drew no board). A pand holding several businesses
// lists them as units (template extract `units`), but with `?shopHost` held off nothing drew a unit other than the pand's
// own row, and the units carry no '@key' word, so a chain unit (CHAIN_TEMPLATES: ah, hema, etos, febo, ...) never got its
// board or logo. Default on; `?chainUnits=0` (CHAIN_UNITS=0) off, byte-identical to before. With the flag the decorator
// stamps the units on a pand that holds a chain unit besides its own row, the features give each chain unit its logo,
// and the mesher draws each chain unit's template front over exactly its own stretch, the pand's own front over its own.
export const CHAIN_UNITS_DEFAULT = true;
export function chainUnitsEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]chainUnits=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? CHAIN_UNITS_DEFAULT : v === '1';
}
let cachedUnits: boolean | undefined;
/** The flag for this page, worker or process; a test sets `__canalRecallChainUnits`. */
export function chainUnitsOn(): boolean {
  const g = globalThis as { __canalRecallChainUnits?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallChainUnits === 'boolean') return g.__canalRecallChainUnits;
  return (cachedUnits ??= chainUnitsEnabled(g.location?.search ?? null, g.process?.env?.CHAIN_UNITS ?? null));
}
/** A unit shorter than this (m) is not drawn on its own. */
export const CHAIN_UNIT_MIN_M = 2;
/**
 * The units a pand's front draws beside its own: chain-template units (`chainTemplates`) and units marked `beside` (an FSQ
 * add's own unit, lane fsq-units-20261212) other than the pand's own row
 * (the first unit with the row's template and word, else its template). Empty when there are none. With `every` (`shopHost`,
 * default on; David 2026-12-17 "we should have multiple fronts on a building") every other unit is beside.
 */
export function chainUnitsBeside<U extends { template: string; word?: string; beside?: boolean; chain?: { word: string } }>(units: readonly U[], own: { template: string; word?: string; chain?: { word: string } }, chainTemplates: readonly string[], every = false): { own: U | undefined; beside: U[] } {
  const mine = units.find(u => u.template === own.template && (u.word ?? '') === (own.word ?? '')) ?? units.find(u => u.template === own.template && !!u.chain && u.chain.word === own.chain?.word) ?? units.find(u => u.template === own.template);
  return { own: mine, beside: units.filter(u => u !== mine && (every || chainTemplates.includes(u.template) || u.beside === true)) };
}
