/**
 * Amsterdam's extract carries 1944 named local food venues. They earn their
 * place as block-level orientation cues — "the corner with the pancake house"
 * is how a rider actually navigates — but drawn all at once they bury the
 * driving corridor under a restaurant directory, and a label the rider cannot
 * connect to anything is worse than no label.
 *
 * MapLibre already drops labels that collide, so the map never showed all of
 * them; it showed an arbitrary subset, dense wherever the data happened to be
 * dense. Thinning to the best cue per patch of ground makes the survivors
 * deliberate instead, and keeps them spread out enough to orient by.
 */

export interface OrientationPoi {
  id: string;
  name: string;
  kind: string;
  /** [latitude, longitude], as stored in the extract. */
  center: [number, number];
  orientationScore?: number;
}

/**
 * Roughly one cue per couple of blocks. Measured against the Grimburgwal
 * viewport that prompted this: 78 named venues compete for that screen, of
 * which MapLibre drew a dozen or so at random. At 260 m, eight candidates
 * remain and every one of them is the best cue on its patch of ground.
 */
export const DEFAULT_CELL_METRES = 260;

const METRES_PER_DEGREE_LAT = 111320;

export interface ThinOptions {
  /** Only these kinds are thinned; anything else passes through untouched. */
  kinds?: string[];
  cellMetres?: number;
}

export interface BasemapStyleLayer {
  id?: string;
  type?: string;
  'source-layer'?: string;
}

/**
 * OpenFreeMap's Liberty style already contains ranked OSM POIs with icons and
 * collision-aware labels. The game used to hide those along with road names.
 * Identify them by their source layer instead of Liberty's current `poi_r*`
 * ids so a harmless upstream style rename does not blank the cues again.
 */
export function basemapOrientationPoiLayerIds(
  layers: readonly BasemapStyleLayer[],
): string[] {
  return layers
    .filter(layer => layer.id
      && layer.type === 'symbol'
      && layer['source-layer'] === 'poi')
    .map(layer => layer.id as string);
}

/**
 * Keep the strongest cue in each cell of ground, dropping the rest.
 *
 * Ties break on id rather than input order so the same extract always yields
 * the same map — a label that moved between sessions would read as a bug.
 */
export function thinOrientationPois<T extends OrientationPoi>(
  pois: readonly T[],
  options: ThinOptions = {},
): T[] {
  const kinds = new Set(options.kinds ?? ['local-food']);
  const cellMetres = options.cellMetres ?? DEFAULT_CELL_METRES;
  if (!(cellMetres > 0)) return pois.slice();

  const passthrough: T[] = [];
  const contested: T[] = [];
  for (const poi of pois) {
    if (poi && kinds.has(poi.kind) && Array.isArray(poi.center)) contested.push(poi);
    else if (poi) passthrough.push(poi);
  }
  if (!contested.length) return passthrough;

  // A degree of longitude shortens towards the poles, so the cell grid is
  // squared up against the latitude the venues actually sit at. Amsterdam is
  // small enough that one reference latitude covers the whole extract.
  const referenceLat = contested.reduce((sum, poi) => sum + poi.center[0], 0) / contested.length;
  const metresPerDegreeLng = METRES_PER_DEGREE_LAT * Math.cos(referenceLat * Math.PI / 180);

  const best = new Map<string, T>();
  for (const poi of contested) {
    const row = Math.floor((poi.center[0] * METRES_PER_DEGREE_LAT) / cellMetres);
    const column = Math.floor((poi.center[1] * metresPerDegreeLng) / cellMetres);
    const key = `${row},${column}`;
    const held = best.get(key);
    if (!held) { best.set(key, poi); continue; }
    const heldScore = held.orientationScore ?? 0;
    const score = poi.orientationScore ?? 0;
    if (score > heldScore || (score === heldScore && poi.id < held.id)) best.set(key, poi);
  }

  return passthrough.concat([...best.values()]);
}

// ---------------------------------------------------------------------------
// Answer spoilers.
//
// Orientation cues must never name the thing the game is about to ask. A tram
// stop called "Nassaukade" on the corner of Nassaukade, a café called "De
// Prinsengracht", or a memorial labelled "Majoor Bosshardt" beside the
// Majoor Bosshardtbrug each pre-teach the answer (review 2026-09-26). Match on
// word n-grams, so containment costs a few Set lookups per label, and on
// Dutch-suffix stems, so the bare person/place a bridge or street is named
// after counts as its name.
// ---------------------------------------------------------------------------

const SPOILER_MIN_LENGTH = 5;
const SPOILER_MAX_WORDS = 5;
/** Longest first, so "dwarsstraat" strips before "straat". */
const DUTCH_NAME_SUFFIXES = [
  'dwarsstraat', 'burgwal', 'gracht', 'straat', 'kanaal', 'sloot', 'steeg',
  'plein', 'kade', 'brug', 'laan', 'dijk', 'weg', 'pad', 'hof',
];

export interface SpoilerIndex {
  /** Normalised quiz-eligible names, plus their suffix stems. */
  names: Set<string>;
  /** Lower-cased raw names, for the basemap's exact-match filter, which can
   *  only `downcase` (not strip punctuation or accents). */
  lowerRaw: Set<string>;
  /** Normalised full names only (no stems), for compound prefixes: a word
   *  that starts with one ("keizersgrachtkerk") names it. */
  full?: Set<string>;
}

export function normaliseSpoilerName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Every quiz-eligible name, and the stem left when a Dutch street/water/bridge
 *  suffix comes off the end ("majoor bosshardtbrug" → "majoor bosshardt"). */
export function buildSpoilerIndex(names: Iterable<string>): SpoilerIndex {
  const index = new Set<string>();
  const lowerRaw = new Set<string>();
  const full = new Set<string>();
  for (const raw of names) {
    if (!raw) continue;
    const name = normaliseSpoilerName(raw);
    if (name.length >= SPOILER_MIN_LENGTH) lowerRaw.add(raw.trim().toLowerCase());
    if (name.length < SPOILER_MIN_LENGTH) continue;
    index.add(name);
    full.add(name);
    for (const suffix of DUTCH_NAME_SUFFIXES) {
      if (!name.endsWith(suffix)) continue;
      const stem = name.slice(0, -suffix.length).trim();
      if (stem.length >= SPOILER_MIN_LENGTH) index.add(stem);
      break;
    }
  }
  return { names: index, lowerRaw, full };
}

/** True when any run of 1–5 consecutive words in the label is a quiz name or
 *  its stem, or a word is a Dutch compound that starts with a full quiz name:
 *  "Keizersgrachtkerk" on the Keizersgracht said the answer while the n-grams
 *  passed it (spoiler audit 2026-10-22). Stems are not prefix-matched, or
 *  "Herenhuis" would count for the Herengracht. */
/** Answers per index and label: the engine's label layer asks for every POI on every rebuild (#129 4x profile: the
 *  name normalisation was ~140 ms of the load's label rebuilds). An index is built whole and never edited in place;
 *  a new one (vector-map.js on a spoiler change) starts a new memo. */
const spoilsMemo = new WeakMap<SpoilerIndex, Map<string, boolean>>();
export function poiNameSpoils(label: string | null | undefined, index: SpoilerIndex | null): boolean {
  if (!label || !index || index.names.size === 0) return false;
  let memo = spoilsMemo.get(index);
  if (!memo) spoilsMemo.set(index, memo = new Map());
  let spoils = memo.get(label);
  if (spoils === undefined) memo.set(label, spoils = labelSpoils(label, index));
  return spoils;
}
/** A label's words and its 1–5 word runs, which do not depend on the index: a new index (names learned while
 *  loading) asks again about the same POIs. */
const labelGrams = new Map<string, { words: string[]; grams: string[] }>();
/** The lengths of an index's full names: a word's prefix can only match a name of one of these lengths. */
const fullLengths = new WeakMap<Set<string>, number[]>();
function labelSpoils(label: string, index: SpoilerIndex): boolean {
  let held = labelGrams.get(label);
  if (!held) {
    const words = normaliseSpoilerName(label).split(' ').filter(Boolean), grams: string[] = [];
    for (let size = 1; size <= Math.min(SPOILER_MAX_WORDS, words.length); size++)
      for (let start = 0; start + size <= words.length; start++) grams.push(words.slice(start, start + size).join(' '));
    labelGrams.set(label, held = { words, grams });
  }
  for (const gram of held.grams) if (index.names.has(gram)) return true;
  if (index.full && index.full.size) {
    let lengths = fullLengths.get(index.full);
    if (!lengths) fullLengths.set(index.full, lengths = [...new Set([...index.full].map(n => n.length))].filter(n => n >= SPOILER_MIN_LENGTH).sort((a, b) => a - b));
    for (const word of held.words) {
      for (const n of lengths) { if (n >= word.length) break; if (index.full.has(word.slice(0, n))) return true; }
    }
  }
  return false;
}

/** A MapLibre filter that keeps a basemap POI layer's own filter and drops any
 *  feature whose name is exactly a quiz name. The basemap is vector tiles, so
 *  containment is left to exact match; stops are named exactly after streets. */
export function basemapSpoilerFilter(original: unknown, index: SpoilerIndex): unknown {
  const exclude = [
    '!',
    ['in',
      ['downcase', ['to-string', ['coalesce', ['get', 'name:latin'], ['get', 'name'], '']]],
      ['literal', [...new Set([...index.names, ...index.lowerRaw])]]],
  ];
  return original ? ['all', original, exclude] : exclude;
}

/**
 * A destination label with any quiz name inside it hidden. Destinations are
 * landmarks, and Dutch compounds them onto the street or water they stand on:
 * riding to "Keizersgrachtkerk" along the Keizersgracht tells you the answer
 * (review 2026-09-26). Word n-grams miss a compound, so this matches each name
 * wherever a word *starts* with it, and replaces the span with an ellipsis:
 * "Keizersgrachtkerk" → "…kerk", which still says what you are riding to.
 * Returns `fallback` when nothing of the label would be left.
 */
export function maskSpoiledName(
  label: string,
  names: Iterable<string>,
  fallback = 'your destination',
): string {
  if (!label) return label;
  // Normalised characters, each pointing back at its index in `label`.
  const chars: string[] = [];
  const origin: number[] = [];
  for (let i = 0; i < label.length; i++) {
    const base = normaliseSpoilerName(label[i]);
    if (base) { chars.push(base); origin.push(i); }
    else if (chars.length && chars[chars.length - 1] !== ' ') { chars.push(' '); origin.push(i); }
  }
  const text = chars.join('');
  const spans: Array<[number, number]> = [];
  for (const raw of new Set(names)) {
    const name = raw ? normaliseSpoilerName(raw) : '';
    if (name.length < SPOILER_MIN_LENGTH) continue;
    for (let at = text.indexOf(name); at !== -1; at = text.indexOf(name, at + 1)) {
      if (at > 0 && text[at - 1] !== ' ') continue;
      spans.push([origin[at], origin[at + name.length - 1] + 1]);
    }
  }
  if (!spans.length) return label;
  spans.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
  let out = '';
  let cursor = 0;
  for (const [start, end] of spans) {
    if (end <= cursor) continue;
    out += label.slice(cursor, Math.max(cursor, start)) + '…';
    cursor = end;
  }
  out += label.slice(cursor);
  return /[\p{L}\p{N}]/u.test(out) ? out : fallback;
}

/**
 * Whether a street label on the ride's map would spell out the name being
 * asked. The map keeps the names the rider has learned (other streets may
 * show: Prinsengracht stays written while Spiegelgracht is asked, teaser
 * 2026-10-22), but never the asked one, in any form: the same name with other
 * case or punctuation, a compound that starts with it ("Keizersgrachtbrug",
 * "Nieuwe Prinsengracht"), a label whose words are the asked name's stem
 * ("Majoor Bosshardt" for the Majoor Bosshardtbrug), or a bridge whose
 * printed official name says it while its raw way name does not.
 * `printed` is what the label would show; `raw` is the way's own name.
 */
export function mapLabelSpoils(raw: string, printed: string | null | undefined, asked: string | null | undefined): boolean {
  if (!asked || !raw) return false;
  const index = buildSpoilerIndex([asked]);
  if (!index.names.size) return normaliseSpoilerName(raw) === normaliseSpoilerName(asked);
  for (const text of printed && printed !== raw ? [raw, printed] : [raw]) {
    if (poiNameSpoils(text, index)) return true;
    if (maskSpoiledName(text, [asked], '') !== text) return true;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Landmark labels on the buildings.
//
// A symbol is drawn at its point on the ground, so under a pitched camera the
// landmark names sat on the pavement at the foot of the facades (user report
// 2026-09-29, "move the map POI labels up onto the buildings"). MapLibre has
// no per-symbol height, so the dot and label are lifted in screen space by
// what a nominal roofline would rise at this zoom and pitch. Exact at the
// view centre; nearer the camera it sits a little low, towards the horizon a
// little high, which still reads as "on the building".
// ---------------------------------------------------------------------------

/** A four-storey canal house, the common roofline of the centre. */
export const POI_ROOF_HEIGHT_METRES = 12;
const EARTH_CIRCUMFERENCE_METRES = 40_075_016.686;
const TILE_SIZE = 512;

/** Screen pixels a vertical `heightMetres` spans at `zoom` and `pitchDegrees`. */
export function roofLiftPixels(zoom: number, pitchDegrees: number, latitude: number, heightMetres = POI_ROOF_HEIGHT_METRES): number {
  const metresPerPixel = EARTH_CIRCUMFERENCE_METRES * Math.cos(latitude * Math.PI / 180) / (TILE_SIZE * 2 ** zoom);
  return heightMetres / metresPerPixel * Math.sin(Math.max(0, pitchDegrees) * Math.PI / 180);
}

/** A `*-translate` paint value (viewport anchor) lifting by the roofline:
 *  exponential in zoom, like the ground scale itself. */
export function roofLiftTranslate(pitchDegrees: number, latitude: number, heightMetres = POI_ROOF_HEIGHT_METRES): unknown[] {
  const lift = (zoom: number) => ['literal', [0, -roofLiftPixels(zoom, pitchDegrees, latitude, heightMetres)]];
  return ['interpolate', ['exponential', 2], ['zoom'], 14, lift(14), 22, lift(22)];
}

// The cycle-track layer is drawn by the same map adapter, so it shares this bundle.
export * from './cycleTracks';
export * from './ownPois';
// POI label overlay (lane 2026-10-13): ships in this bundle so vector-map.js
// can mount it without a new build script.
export { mountLabelOverlay, REPLACED_LAYER_IDS } from './labels/labelOverlay';
export * as Labels from './labels/labelPlan';
