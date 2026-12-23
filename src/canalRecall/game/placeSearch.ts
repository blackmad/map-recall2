// Jump-to-place search (Cmd/Ctrl-K, 2026-12-12): the decision half. Builds one
// list of named places from what the game already holds (landmarks, the
// click-POI businesses, the neighbourhood boundaries, the street-art points,
// every named street and canal) and ranks them against a typed query. No DOM;
// the palette is placeJump.ts.
//
// Streets and canals (feedback 8cdb8afb "why doesn't cmd-k find Vijzelgracht")
// are searchable only when no quiz ride is under way (`namesAllowed`): the
// palette must not become a way to look up the name a quiz ride is asking for.
// Artworks (feedback 82fa59f3, the Erotica sculpture on the Jan Tooropstraat)
// are places like landmarks and match on their title and artist too.

import { tradeTerms } from './tradeTerms';

export type PlaceKind = 'area' | 'landmark' | 'street' | 'water' | 'art' | 'business' | 'building';

export interface SearchPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  kind: PlaceKind;
  /** Second line in the list: "a furniture shop · Haarlemmerstraat 12", "neighbourhood". */
  detail: string;
  /** Other names that find it, ranked below its own name: an artwork's title and artist. */
  aliases?: string[];
  /** Words for its trade (tradeTerms.ts): "guitar" lists the guitar shops, after every place so named. */
  trade?: string;
  /** Where it is, as written ("Warmoesstraat 141"): shown and searchable outside a quiz ride only, and the street a jump stands on. */
  address?: string;
  /** Compass bearing (degrees) out of its front, when known: the side a jump stands on (jumpStand.ts). */
  facing?: number;
}

interface Indexed extends SearchPlace { norm: string; squash: string; aliasNorms: string[]; words: number[]; aliasWords: number[]; tradeWords: readonly number[] }
export interface PlaceIndex {
  places: Indexed[];
  /** Every distinct word of a name or an alias, once; places point into it. */
  vocab: string[];
  /** Letters each word holds (bit per letter or digit), to skip most typo comparisons. */
  masks: Int32Array;
  /** Per word, the places (positions in `places`) that use it in a name or an alias. */
  users: number[][];
}

/** Lower case, accents off, punctuation to spaces: "H’ART Museum" ~ "hart museum", "Café 't Smalle" ~ "cafe t smalle". */
export function normalizeName(text: string): string {
  // Most names hold no accent, and taking them apart to look is most of the work.
  const plain = /[^\x00-\x7f]/.test(text) ? text.normalize('NFD').replace(/[̀-ͯ]/g, '') : text;
  return plain.toLowerCase().replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const KIND_ORDER: Record<PlaceKind, number> = { area: 0, landmark: 1, street: 2, water: 2, art: 3, business: 4, building: 5 };

/** Two entries of one name this close are one place. A landmark's own shop or second pin can stand further off. */
const SAME_SPOT_M = 50, LANDMARK_SPOT_M = 150;

export function metersApart(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = (a.lat - b.lat) * 111_320;
  const dLng = (a.lng - b.lng) * 111_320 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

/** A bit per letter a-z, and one per digit pair 0/1 … 8/9. */
function letterMask(word: string): number {
  let mask = 0;
  for (let i = 0; i < word.length; i++) {
    const c = word.charCodeAt(i);
    mask |= 1 << (c >= 97 ? c - 97 : 26 + ((c - 48) >> 1));
  }
  return mask;
}

/** Whether `next` is the place `held` already is (same name, same spot). Rows of one design share a name, not an address. */
function samePlace(held: Indexed, next: SearchPlace): boolean {
  const landmark = held.kind === 'landmark' || next.kind === 'landmark';
  if (metersApart(held, next) >= (landmark ? LANDMARK_SPOT_M : SAME_SPOT_M)) return false;
  // A street, a canal and an area of one name are three answers, not one.
  const line = (kind: PlaceKind) => kind === 'street' || kind === 'water' || kind === 'area';
  if (line(held.kind) || line(next.kind)) return held.kind === next.kind;
  // Two modelled buildings of one design ("Van Epen block") at two addresses.
  if (landmark || held.kind === 'building') return held.kind !== next.kind || !held.address || !next.address || held.address === next.address;
  return held.kind === next.kind;
}

/**
 * One entry per place: the first source to name a place keeps it (landmarks before shops), and a later source of the
 * same name at the same spot only adds what the first did not know (its address, its front, its other names).
 */
export function buildPlaceIndex(places: readonly SearchPlace[]): PlaceIndex {
  const byName = new Map<string, Indexed[]>();
  const wordIds = new Map<string, number>();
  const vocab: string[] = [];
  const idsOf = (norm: string): number[] => norm.split(' ').map(word => {
    let id = wordIds.get(word);
    if (id === undefined) { id = vocab.length; vocab.push(word); wordIds.set(word, id); }
    return id;
  });
  const aliasIds = (texts: readonly string[]): number[] => [...new Set(texts.flatMap(text => { const n = normalizeName(text); return n ? idsOf(n) : []; }))];
  // A few hundred distinct trades serve all the shops.
  const trades = new Map<string, number[]>();
  const tradeIds = (trade: string | undefined): number[] => (trade ? trades.get(trade) ?? trades.set(trade, aliasIds([trade])).get(trade)! : []);
  const out: Indexed[] = [];
  for (const place of places) {
    if (!place.name || !Number.isFinite(place.lat) || !Number.isFinite(place.lng)) continue;
    const norm = normalizeName(place.name);
    if (!norm) continue;
    const others = [...(place.aliases ?? []), ...(place.address ? [place.address] : [])];
    const same = byName.get(norm);
    const held = same?.find(other => samePlace(other, place));
    if (held) {
      if (place.aliases) held.aliasNorms.push(...place.aliases.map(normalizeName));
      if (others.length) held.aliasWords = [...new Set([...held.aliasWords, ...aliasIds(others)])];
      held.address ??= place.address;
      if (place.trade && !held.tradeWords.length) held.tradeWords = tradeIds(place.trade);
      // The shop's row knows its own front; a landmark's pin is the middle of the building.
      if (held.facing === undefined && place.facing !== undefined) { held.facing = place.facing; held.lat = place.lat; held.lng = place.lng; }
      continue;
    }
    const entry: Indexed = { ...place, norm, squash: norm.replaceAll(' ', ''), aliasNorms: (place.aliases ?? []).map(normalizeName), words: idsOf(norm), aliasWords: others.length ? aliasIds(others) : [], tradeWords: tradeIds(place.trade) };
    if (same) same.push(entry); else byName.set(norm, [entry]);
    out.push(entry);
  }
  const users: number[][] = vocab.map(() => []);
  out.forEach((place, i) => { for (const word of new Set([...place.words, ...place.aliasWords, ...place.tradeWords])) users[word].push(i); });
  return { places: out, vocab, masks: Int32Array.from(vocab, letterMask), users };
}

/** Typos forgiven in a typed word of this length. */
export const typosAllowed = (length: number): number => (length >= 8 ? 2 : length >= 4 ? 1 : 0);

/**
 * Edits (a wrong, missing or extra letter, or two swapped) from `token` to the nearest beginning of `word`, or `max + 1`
 * when more than `max`: "condomeria" is 1 from "condomerie", and "rijksmusuem" 1 from "rijksmuseum", also half typed.
 */
export function prefixTypos(token: string, word: string, max: number): number {
  const n = token.length, m = Math.min(word.length, n + max);
  if (m < n - max) return max + 1;
  let before: number[] = [], prev = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= m; j++) {
      const same = token[i - 1] === word[j - 1];
      let d = Math.min(prev[j - 1] + (same ? 0 : 1), prev[j] + 1, row[j - 1] + 1);
      if (i > 1 && j > 1 && token[i - 1] === word[j - 2] && token[i - 2] === word[j - 1]) d = Math.min(d, before[j - 2] + 1);
      row.push(d);
      if (d < low) low = d;
    }
    if (low > max) return max + 1;
    before = prev; prev = row;
  }
  return Math.min(max + 1, ...prev);
}

const NONE = 255;
/** Score a typo adds to a word: any spelling-true match, on the name or an alias, stays above any corrected one. */
const TYPO = 20;
/** Score of a word that is only the place's trade: after every name and address, before any corrected spelling. */
const TRADE = 10;
/** "the plug" is De Plug's name in English: an article a name lacks costs little beside a word that fits. */
const ARTICLES = new Set(['the', 'de', 'het', 'een', 'a', 't']), OTHER_ARTICLE = 4;

/** Per vocabulary word, how well `token` matches it: 2 its beginning, 3 inside a compound, TYPO+ with typos, NONE not at all. */
function wordScores(index: PlaceIndex, token: string, typos: boolean): Uint8Array {
  const { vocab, masks } = index;
  const scores = new Uint8Array(vocab.length).fill(NONE);
  const max = typos ? typosAllowed(token.length) : 0, mask = letterMask(token);
  for (let i = 0; i < vocab.length; i++) {
    const word = vocab[i];
    // A letter the word lacks costs an edit, so a word lacking more than `max` of them cannot match.
    let missing = mask & ~masks[i], lacks = 0;
    while (missing && lacks <= max) { missing &= missing - 1; lacks++; }
    if (lacks > max) continue;
    if (word.startsWith(token)) scores[i] = 2;
    else if (token.length >= 3 && word.includes(token)) scores[i] = 3; // Dutch compounds: "kerk" finds "Westerkerk"
    else if (max) {
      const d = prefixTypos(token, word, max);
      if (d <= max) scores[i] = TYPO * d + Math.min(9, Math.abs(word.length - token.length));
    }
  }
  return scores;
}

type Scored = { place: Indexed; score: number };

/** Every place all of whose query words match one of its own. */
function scoreByWord(index: PlaceIndex, norm: string, tokens: readonly string[], typos: boolean, skip: ReadonlySet<Indexed>): Scored[] {
  const table = tokens.map(token => wordScores(index, token, typos));
  // Only places using a word the longest query word matches can match at all.
  const longest = tokens.reduce((best, token, t) => (token.length > tokens[best].length ? t : best), 0);
  const candidates = new Set<number>();
  table[longest].forEach((score, word) => { if (score !== NONE) for (const i of index.users[word]) candidates.add(i); });
  const out: Scored[] = [];
  for (const i of candidates) {
    const place = index.places[i];
    if (skip.has(place)) continue;
    let score = 0;
    for (let t = 0; t < tokens.length && score !== Infinity; t++) {
      const scores = table[t];
      let best = NONE;
      for (const w of place.words) if (scores[w] < best) best = scores[w];
      if (best === 2 && place.norm.startsWith(tokens[t])) best = 1;
      // An artwork's title or artist, a shop's address: "de vries" finds Erotica.
      if (best > 3) for (const w of place.aliasWords) if (scores[w] !== 3 && scores[w] + 2 < best) best = scores[w] + 2;
      if (best > TRADE) for (const w of place.tradeWords) if (scores[w] !== 3 && scores[w] !== NONE) best = Math.min(best, scores[w] + TRADE - 2);
      if (best > OTHER_ARTICLE && tokens.length > 1 && ARTICLES.has(tokens[t])) best = OTHER_ARTICLE;
      score = best === NONE ? Infinity : score + best;
    }
    if (score === Infinity) continue;
    if (place.norm === norm) score = -1;
    // A landmark's other whole name ("Centraal Station" for Central Station) is as good as its own.
    else if (place.aliasNorms.includes(norm)) score = place.kind === 'landmark' ? -1 : 0;
    else if (tokens.length > 1 && place.norm.startsWith(norm)) score = 0.5;
    out.push({ place, score });
  }
  return out;
}

/** Spacing is not a typo: "albertheijn", "mc donalds", "hm" for H&M. */
function scoreBySpacing(index: PlaceIndex, squash: string, skip: ReadonlySet<Indexed>): Scored[] {
  const out: Scored[] = [];
  for (const place of index.places) {
    if (!place.squash.startsWith(squash) || skip.has(place)) continue;
    if (place.squash === squash) out.push({ place, score: 0 });
    else if (squash.length >= 4) out.push({ place, score: 3 });
  }
  return out;
}

/** Branches of one name listed before other names get their turn, unless the whole name was typed. */
const BRANCHES_FIRST = 3;

/** Words people add or leave out of a name ("Café 't Smalle" is mapped as 't Smalle): dropped when the whole query finds nothing. */
const LOOSE_WORDS = new Set('cafe eetcafe bar restaurant hotel shop store winkel coffeeshop bakkerij bakery slagerij museum amsterdam de het een the t'.split(' '));

/** The best `limit` places for a query; every word must match, small typos only where too few match as typed. Empty query → nothing. */
export function searchPlaces(index: PlaceIndex, query: string, limit = 8, near?: { lat: number; lng: number } | null, typos = true): SearchPlace[] {
  const norm = normalizeName(query);
  if (!norm) return [];
  const tokens = norm.split(' ');
  const scored = scoreByWord(index, norm, tokens, false, new Set());
  const found = () => new Set(scored.map(s => s.place));
  if (scored.length < limit) scored.push(...scoreBySpacing(index, tokens.join(''), found()));
  if (typos && scored.length < limit && tokens.some(token => typosAllowed(token.length))) {
    // The nearest spelling only: a place two letters off is noise beside one that is one letter off.
    const corrected = scoreByWord(index, norm, tokens, true, found());
    const best = Math.floor(corrected.reduce((low, hit) => Math.min(low, hit.score), Infinity) / TYPO);
    scored.push(...corrected.filter(hit => Math.floor(hit.score / TYPO) === best));
  }
  if (!scored.length) {
    const core = tokens.filter(token => !LOOSE_WORDS.has(token));
    return core.length && core.length < tokens.length ? searchPlaces(index, core.join(' '), limit, near, typos) : [];
  }
  const gap = new Map(near ? scored.map(s => [s.place, metersApart(near, s.place)]) : []);
  scored.sort((a, b) => a.score - b.score
    || KIND_ORDER[a.place.kind] - KIND_ORDER[b.place.kind]
    // The same name at many sites (a chain's shops, a long street's pieces): the nearest to the rider first.
    || (near ? gap.get(a.place)! - gap.get(b.place)! : 0)
    || a.place.name.length - b.place.name.length
    || a.place.name.localeCompare(b.place.name));
  const listed = new Map<string, number>(), first: Scored[] = [], rest: Scored[] = [];
  for (const hit of scored) {
    const count = listed.get(hit.place.norm) ?? 0;
    listed.set(hit.place.norm, count + 1);
    if (hit.score <= 0 || count < BRANCHES_FIRST) first.push(hit); else rest.push(hit);
    if (first.length === limit) break;
  }
  return [...first, ...rest].slice(0, limit).map(({ place: { norm: _n, squash: _s, aliasNorms: _o, words: _w, aliasWords: _a, tradeWords: _t, trade: _r, ...shown } }) => shown);
}

/** Centre of a polygon given as rings of [lat, lng] (outer ring first): area-weighted, mean of points if degenerate. */
export function ringCentroid(ring: ReadonlyArray<readonly [number, number] | readonly number[]>): { lat: number; lng: number } | null {
  if (!ring.length) return null;
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [y0, x0] = ring[j], [y1, x1] = ring[i];
    const f = x0 * y1 - x1 * y0;
    a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
  }
  if (Math.abs(a) < 1e-12) {
    const lat = ring.reduce((s, p) => s + p[0], 0) / ring.length;
    const lng = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    return { lat, lng };
  }
  return { lat: cy / (3 * a), lng: cx / (3 * a) };
}

/** Kinds of boundary worth jumping to; the municipality and anything larger are not places. */
const AREA_KINDS = new Set(['neighbourhood', 'neighborhood', 'quarter', 'suburb', 'district', 'borough', 'island']);

export interface BoundaryRecord { id: number | string; name?: string; kind?: string; geometry?: number[][][][] }
export interface RoutePoiLike { id: string | number; name?: string; lat: number; lng: number; aliases?: readonly string[] }
/** click-poi-info.json row: [osmId, name, lng, lat, category, description, address, website, …]. */
export type ClickPoiRowLike = readonly [string, string, number, number, string, string, string, ...unknown[]];

/** A street-art point (street-art.json): name, position, kind, artist, year, title. */
export interface ArtPointLike { id?: string; name: string; lat: number; lng: number; k?: string; a?: string; y?: string; t?: string }

/** A named line in [lat, lng]: a routing way, a canal centreline. */
export interface NamedLine {
  name?: string;
  path?: ReadonlyArray<readonly [number, number]>;
  paths?: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  /** A feature with no line (a lock, a basin given as a point) stands here. */
  center?: readonly [number, number];
}

/** Same-name lines further apart than this are different places (two Kerkstraats). */
export const SAME_NAME_CLUSTER_M = 1200;

/**
 * One entry per named street or canal, per place it is: the ways of one name
 * are clustered (a way joins a cluster when its middle lies within
 * SAME_NAME_CLUSTER_M of the cluster's), and the entry stands at the middle of
 * the cluster's longest way, so a jump lands on the street itself.
 */
export function namedLinePlaces(lines: readonly NamedLine[], kind: 'street' | 'water'): SearchPlace[] {
  type Cluster = { name: string; at: { lat: number; lng: number }; best: { lat: number; lng: number }; bestM: number };
  const byName = new Map<string, Cluster[]>();
  for (const line of lines) {
    const name = line.name?.trim();
    if (!name) continue;
    const lines = line.paths ?? (line.path ? [line.path] : []);
    for (const path of lines.length ? lines : line.center ? [[line.center]] : []) {
      if (!path.length) continue;
      let length = 0;
      const legs: number[] = [];
      for (let i = 1; i < path.length; i++) {
        const m = metersApart({ lat: path[i - 1][0], lng: path[i - 1][1] }, { lat: path[i][0], lng: path[i][1] });
        legs.push(m); length += m;
      }
      // The point halfway along the way.
      let mid = { lat: path[0][0], lng: path[0][1] };
      for (let i = 0, walked = 0; i < legs.length; i++) {
        if (walked + legs[i] >= length / 2) {
          const t = legs[i] ? (length / 2 - walked) / legs[i] : 0;
          mid = { lat: path[i][0] + (path[i + 1][0] - path[i][0]) * t, lng: path[i][1] + (path[i + 1][1] - path[i][1]) * t };
          break;
        }
        walked += legs[i];
      }
      const clusters = byName.get(name) ?? byName.set(name, []).get(name)!;
      const home = clusters.find(c => metersApart(c.at, mid) < SAME_NAME_CLUSTER_M);
      if (!home) clusters.push({ name, at: mid, best: mid, bestM: length });
      else if (length > home.bestM) { home.best = mid; home.bestM = length; }
    }
  }
  const out: SearchPlace[] = [];
  for (const [name, clusters] of byName) {
    clusters.forEach((c, i) => out.push({
      id: `${kind}:${normalizeName(name)}:${i}`, name, lat: c.best.lat, lng: c.best.lng, kind,
      detail: kind === 'water' ? 'water' : 'street',
    }));
  }
  return out;
}

/**
 * Whether street and canal names may be listed: not while a quiz ride is
 * under way (racing or paused, not Free Ride), when a listed name could answer
 * the question. Game states as game.js `GameState`: RACING 4, PAUSED 6.
 */
export function namesAllowed(game: { freeRide?: unknown; state?: unknown }): boolean {
  if (game.freeRide) return true;
  return game.state !== 4 && game.state !== 6;
}

export function placesFromSources(input: {
  landmarks?: readonly RoutePoiLike[];
  businesses?: readonly ClickPoiRowLike[];
  boundaries?: readonly BoundaryRecord[];
  art?: readonly ArtPointLike[];
  /** Named streets (`namedLinePlaces(…, 'street')`), only when `namesAllowed`. */
  streets?: readonly SearchPlace[];
  /** Named canals and water (`namedLinePlaces(…, 'water')`), only when `namesAllowed`. */
  water?: readonly SearchPlace[];
  /** Every business lettered on a front (searchCatalogue.ts `shopPlaces`), before the named businesses: it knows its front. */
  shops?: readonly SearchPlace[];
  /** Modelled buildings, parks and squares (searchCatalogue.ts `cataloguePlaces`). */
  buildings?: readonly SearchPlace[];
  /** False on a quiz ride (`namesAllowed`): no address is shown or matched, since its street may be the answer. */
  addresses?: boolean;
}): SearchPlace[] {
  const out: SearchPlace[] = [];
  const push = (place: SearchPlace) => {
    if (input.addresses === false && place.address) { const { address: _hidden, ...rest } = place; out.push(rest); } else out.push(place);
  };
  for (const b of input.boundaries ?? []) {
    if (!b.name || !AREA_KINDS.has(String(b.kind)) || !b.geometry?.length) continue;
    // The largest polygon's outer ring.
    const outer = [...b.geometry].sort((p, q) => (q[0]?.length ?? 0) - (p[0]?.length ?? 0))[0]?.[0];
    const c = outer ? ringCentroid(outer as unknown as number[][]) : null;
    if (c) out.push({ id: `area:${b.id}`, name: b.name, lat: c.lat, lng: c.lng, kind: 'area', detail: String(b.kind) });
  }
  for (const poi of input.landmarks ?? []) {
    if (poi.name) out.push({ id: `lm:${poi.id}`, name: poi.name, lat: poi.lat, lng: poi.lng, kind: 'landmark', detail: 'landmark', ...(poi.aliases?.length ? { aliases: [...poi.aliases] } : {}) });
  }
  for (const place of input.buildings ?? []) push(place);
  for (const place of input.shops ?? []) push(place);
  // The street-art list knows an artwork's maker and year, so the bare map pin of the same work gives way to it.
  const art = new Map<string, ArtPointLike[]>();
  for (const point of input.art ?? []) if (point.name) { const key = normalizeName(point.name); art.set(key, [...art.get(key) ?? [], point]); }
  for (const row of input.businesses ?? []) {
    const [osmId, name, lng, lat, , description, address] = row;
    if (!name) continue;
    if (/\bartwork$/.test(description ?? '') && art.get(normalizeName(name))?.some(point => metersApart(point, { lat, lng }) < SAME_SPOT_M)) continue;
    push({ id: `poi:${osmId}`, name, lat, lng, kind: 'business', detail: description, trade: tradeTerms(description, '', name), ...(address ? { address } : {}) });
  }
  for (const point of input.art ?? []) {
    if (!point.name || !Number.isFinite(point.lat) || !Number.isFinite(point.lng)) continue;
    const by = [point.a, point.y].filter(Boolean).join(', ');
    out.push({
      id: `art:${point.id ?? `${point.lat},${point.lng}`}`, name: point.name, lat: point.lat, lng: point.lng, kind: 'art',
      detail: [point.k || 'artwork', by].filter(Boolean).join(' · '),
      aliases: [point.t, point.a].filter((x): x is string => !!x),
    });
  }
  out.push(...(input.streets ?? []), ...(input.water ?? []));
  return out;
}
