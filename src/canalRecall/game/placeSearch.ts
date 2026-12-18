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

export type PlaceKind = 'area' | 'landmark' | 'street' | 'water' | 'art' | 'business';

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
}

interface Indexed extends SearchPlace { norm: string; words: string[]; aliasWords: string[] }
export interface PlaceIndex { places: Indexed[] }

/** Lower case, accents off, punctuation to spaces: "H’ART Museum" ~ "hart museum", "Café 't Smalle" ~ "cafe t smalle". */
export function normalizeName(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[’'`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

const KIND_ORDER: Record<PlaceKind, number> = { area: 0, landmark: 1, street: 2, water: 2, art: 3, business: 4 };

/** Kinds that keep one entry per distinct location (> SAME_SPOT_M apart) instead of one per name. */
const MULTI_SITE: ReadonlySet<PlaceKind> = new Set(['business', 'street', 'water', 'art']);

const SAME_SPOT_M = 50;

function metersApart(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const dLat = (a.lat - b.lat) * 111_320;
  const dLng = (a.lng - b.lng) * 111_320 * Math.cos(a.lat * Math.PI / 180);
  return Math.hypot(dLat, dLng);
}

/** One entry per area/landmark name; businesses keep distinct locations (> 50 m apart). */
export function buildPlaceIndex(places: readonly SearchPlace[]): PlaceIndex {
  const seen = new Set<string>();
  const businessesByName = new Map<string, Indexed[]>();
  const out: Indexed[] = [];
  for (const place of places) {
    if (!place.name || !Number.isFinite(place.lat) || !Number.isFinite(place.lng)) continue;
    const norm = normalizeName(place.name);
    if (!norm) continue;
    const key = `${place.kind}:${norm}`;
    const aliasWords = [...new Set((place.aliases ?? []).flatMap(alias => normalizeName(alias).split(' ')).filter(Boolean))];
    if (MULTI_SITE.has(place.kind)) {
      // A business or artwork that shares a landmark's name (the museum's shop row) is the landmark.
      if (place.kind !== 'street' && place.kind !== 'water' && seen.has(`landmark:${norm}`)) continue;
      const existing = businessesByName.get(key);
      if (existing?.some(other => metersApart(other, place) < SAME_SPOT_M)) continue;
      const entry: Indexed = { ...place, norm, words: norm.split(' '), aliasWords };
      if (existing) existing.push(entry);
      else businessesByName.set(key, [entry]);
      out.push(entry);
      continue;
    }
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...place, norm, words: norm.split(' '), aliasWords });
  }
  return { places: out };
}

/** How well one query token matches a place: 0 best, Infinity no match. */
function tokenScore(token: string, place: Indexed): number {
  if (place.norm === token) return 0;
  if (place.norm.startsWith(token)) return 1;
  if (place.words.some(word => word.startsWith(token))) return 2;
  // Dutch compounds: "gracht" finds "Herengracht…", "kerk" finds "Westerkerk".
  if (token.length >= 3 && place.norm.includes(token)) return 3;
  // An artwork's title or artist: "de vries" finds Erotica.
  if (place.aliasWords.some(word => word.startsWith(token))) return 4;
  return Infinity;
}

/** The best `limit` places for a query; every token must match. Empty query → nothing. */
export function searchPlaces(index: PlaceIndex, query: string, limit = 8, near?: { lat: number; lng: number } | null): SearchPlace[] {
  const norm = normalizeName(query);
  if (!norm) return [];
  const tokens = norm.split(' ');
  const scored: { place: Indexed; score: number }[] = [];
  for (const place of index.places) {
    let score = 0;
    for (const token of tokens) {
      const s = tokenScore(token, place);
      if (s === Infinity) { score = Infinity; break; }
      score += s;
    }
    if (place.norm === norm) score = -1;
    if (score !== Infinity) scored.push({ place, score });
  }
  scored.sort((a, b) => a.score - b.score
    || KIND_ORDER[a.place.kind] - KIND_ORDER[b.place.kind]
    // The same name at many sites (a chain's shops, a long street's pieces): the nearest to the rider first.
    || (near ? metersApart(near, a.place) - metersApart(near, b.place) : 0)
    || a.place.name.length - b.place.name.length
    || a.place.name.localeCompare(b.place.name));
  return scored.slice(0, limit).map(({ place: { norm: _n, words: _w, aliasWords: _a, ...rest } }) => rest);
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

/** shop-templates.json as Cmd-K reads it: rows [template index, lng, lat, word ('@<chain>' or a sign), ...], and the
 *  per-unit rows of split fronts [template index, lng0, lat0, lng1, lat1, word]. */
export interface ShopTemplateLike {
  templates: readonly string[];
  buildings: Readonly<Record<string, readonly unknown[]>>;
  units?: Readonly<Record<string, ReadonlyArray<readonly unknown[]>>>;
}

/** Chains drawn as their own template (retailTemplates.ts CHAIN_TEMPLATES) and the name a rider types for each. */
export const TEMPLATE_CHAIN_NAMES: Readonly<Record<string, string>> = {
  ah: 'Albert Heijn', jumbo: 'Jumbo', dirk: 'Dirk', etos: 'Etos', hema: 'HEMA', action: 'Action', febo: 'FEBO',
  stach: 'Stach', sla: 'SLA', bruna: 'Bruna', gallgall: 'Gall & Gall', mcdonalds: "McDonald's", kruidvat: 'Kruidvat',
};

/**
 * Every chain shop the game draws a front for (feedback 2026-12-18, David: "blokker still not in cmd-k?"). The
 * click-POI businesses only hold OSM shop types the label catalogue ranks (poiCatalog.ts RULES), so housewares,
 * chemists and variety stores (Blokker, Kruidvat, Etos, Action) were missing. The shop extract names each chain front
 * by its template or its '@<chain>' word; `chainName` turns a '@' key into the chain's name (retailChains.ts).
 */
export function chainShopPlaces(extract: ShopTemplateLike, chainName: (key: string) => string | undefined): SearchPlace[] {
  const out: SearchPlace[] = [];
  const add = (pand: string, k: number, t: unknown, lng: unknown, lat: unknown, word: unknown) => {
    const template = typeof t === 'number' ? extract.templates[t] : undefined;
    const w = typeof word === 'string' ? word : '';
    const name = w.startsWith('@') ? chainName(w.slice(1)) : !w && template ? TEMPLATE_CHAIN_NAMES[template] : undefined;
    if (!name || typeof lng !== 'number' || typeof lat !== 'number') return;
    out.push({ id: `shop:${pand}:${k}`, name, lat, lng, kind: 'business', detail: 'chain shop' });
  };
  for (const [pand, row] of Object.entries(extract.buildings)) add(pand, 0, row[0], row[1], row[2], row[3]);
  for (const [pand, units] of Object.entries(extract.units ?? {})) {
    units.forEach((u, i) => add(pand, i + 1, u[0], typeof u[1] === 'number' && typeof u[3] === 'number' ? (u[1] + u[3]) / 2 : undefined,
      typeof u[2] === 'number' && typeof u[4] === 'number' ? (u[2] + u[4]) / 2 : undefined, u[5]));
  }
  return out;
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
  /** Chain shops (`chainShopPlaces`), after the named businesses so an OSM entry with an address wins its spot. */
  shops?: readonly SearchPlace[];
}): SearchPlace[] {
  const out: SearchPlace[] = [];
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
  for (const row of input.businesses ?? []) {
    const [osmId, name, lng, lat, , description, address] = row;
    if (!name) continue;
    out.push({ id: `poi:${osmId}`, name, lat, lng, kind: 'business', detail: [description, address].filter(Boolean).join(' · ') });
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
  out.push(...(input.shops ?? []));
  out.push(...(input.streets ?? []), ...(input.water ?? []));
  return out;
}
