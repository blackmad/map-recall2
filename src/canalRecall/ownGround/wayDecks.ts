// Decks for OSM bridge ways the elevation extract does not carry (user 2026-10-16, "bridge missing entirely here":
// the Jan Evertsenstraat over the Erasmusgracht beside the Erasmuspark, OSM way 323258135). The extract's bridges come
// from the municipal outlines (measured profiles and flat footprints); where neither covers a bridge way, the way's
// bands draped on the relief, which runs down to the canal bed between the quays, and sank under the water: the
// street stopped at the quay wall and resumed on the far bank. Pure, DOM-free.
//
// A bridge way that crosses at least WAY_DECK_MIN_WATER_M of water, away from every measured deck and flat footprint,
// becomes a measured-deck profile on its own centreline: stations every WAY_DECK_STEP_M, a flat crown (h 0, so
// GroundSurface.addDeck lays the deck on the chord between the approach ends: a flush street bridge), the deck span the
// water run plus ABUTMENT_M onto each bank, the approaches reaching APPROACH_M past it (extended straight where the
// way ends over the water). The surface, the street bands, the kit (girder or footbridge by width), the deck top and
// the water mask then treat it as any measured deck.

import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { forgetLocateIndex, type Vec2 } from './surface.js';
import type { OpeningDeck } from './water.js';

export const WAY_DECK_STEP_M = 0.5, WAY_DECK_MIN_WATER_M = 2, ABUTMENT_M = 1, APPROACH_M = 6;
/** A wet station this close to a measured deck or a flat footprint belongs to that bridge (no second deck beside it). */
export const WAY_DECK_CLEAR_M = 4;
/** The water run's chord over its length at least this (a crossing, not a path along or round the water). */
export const WAY_DECK_STRAIGHT = 0.85;

/**
 * A hole in the relief at a way deck's end (user 2026-10-16, the Jan Evertsenstraat over the Erasmusgracht: the bridge
 * spans the canal and the Rembrandtpark underpass beside it, OSM path 122525654, with stair wells beyond; the elevation
 * model is interpolated under the whole structure, 1.9 m under the west bank for 25 m past the water). Where the relief
 * at one approach lies more than HOLE_M under the other bank's and climbs back within HOLE_MAX_M along the way, the deck
 * runs on to where it does: the street stays on its deck over the underpass instead of sloping down into it. A slope
 * that never comes back (a dike down to a polder) keeps the deck as it was, and so does a way that ends within
 * HOLE_MIN_M of the water or a bank that is not low HOLE_MIN_M past it (the hole lies under the bridge way itself). Its station ranges past the water are the
 * profile's `under`: the edge has a drop outside it, so the parapet runs on over them.
 */
export const HOLE_M = 0.6, HOLE_MAX_M = 30, HOLE_MIN_M = 3;
/**
 * The bank past a hole is the top of its climb (lane fb-bridges 2026-11-13, "I thought we fixed this?????", 07ec0473:
 * the Ringweg-West slip OSM 7382983 at the Lelylaan spans the Slotervaart and a cycle underpass; its north bank lies
 * 2.7 m over the south one, the DTM climbs from the underpass at 30-50 % for 6 m, and the deck stopped where the relief
 * first came within HOLE_M of the low bank, half-way up that climb: it dived 2.3 m to its end and climbed back, a
 * slanted slab with the street torn round it). From the first bank station the deck runs on while the relief still
 * climbs faster than HOLE_CLIMB_GRADE, at most HOLE_MAX_M past the hole. `climb: false` is the before.
 */
export const HOLE_CLIMB_GRADE = 0.15;
/**
 * The bank's climb at either end (lane f1b-jagged 2026-11-14; user "these roads should probably figure out 'I don't dip
 * down'", the Ringweg-West slip OSM 7382983 over the Slotervaart at the Lelylaan): the elevation model is interpolated
 * under a bridge's abutments, so past the water the relief often climbs back to the road's level over an embankment's
 * worth of metres. The deck stopped one ABUTMENT_M onto that slope and its straight line ran from there, so the street
 * came down the embankment into the crossing (7382983: from +3.3 m to -1.8 m over 15 m, then up again on the deck). From
 * each abutment (past a hole, its bank) the deck runs on while the relief still climbs away from the water faster than
 * BANK_CLIMB_GRADE (4 %; 7382983's slope starts at 9 %), at most BANK_CLIMB_MAX_M: the crossing holds the grade between the
 * two bank tops. A climb shorter than HOLE_MIN_M (a quay wall's step) is ignored; an approach ramping up to a humped
 * bridge falls away from the water and is left alone. `bank: false` (`?bankClimb=0`) is the before.
 */
export const BANK_CLIMB_MAX_M = 30, BANK_CLIMB_GRADE = 0.04;
/** The bank climb moves a deck's ends only where its riding surface without it dips more than this under the bank tops' line (scripts/own-ground/crossing-dip.ts's tolerance). */
export const BANK_DIP_MIN_M = 0.3;

/**
 * How far the riding surface of the deck without its bank climb dips under the straight line between the bank tops
 * (stations c0 - 1 and c1 + 1, as crossing-dip.ts measures): the deck lies on the chord between the ground at its approach
 * ends over [min(first - ABUTMENT, lo), max(last + ABUTMENT, hi)] and the relief elsewhere, never under the relief.
 */
function bankDip(at: (k: number) => Vec2, ground: (x: number, y: number) => number, a: number, b: number, first: number, last: number, lo: number, hi: number, reach: number, len: number, c0: number, c1: number): number {
  const abut = Math.round(ABUTMENT_M / WAY_DECK_STEP_M), kA = Math.max(0, a - reach), kB = Math.min(len - 1, b + reach);
  const dA = Math.min(first - abut, lo), dB = Math.max(last + abut, hi), gA = ground(...at(kA)), gB = ground(...at(kB));
  const tA = c0 - 1, tB = c1 + 1, zA = ground(...at(tA)), zB = ground(...at(tB));
  let dip = 0;
  for (let k = tA + 1; k < tB; k++) {
    const g = ground(...at(k)), ride = k >= dA && k <= dB ? Math.max(g, gA + (gB - gA) * (k - kA) / ((kB - kA) || 1)) : g;
    dip = Math.max(dip, zA + (zB - zA) * (k - tA) / (tB - tA) - ride);
  }
  return dip;
}
/**
 * Holes from the way's own end nodes (lane dips-deck-ends 2026-11-14; TODO "crossings still dipping > 1 m after
 * bankClimb"): OSM puts a bridge way's end nodes on its abutments, and on a viaduct the elevation model is filtered for
 * tens of metres under the structure, a gentle sag the bank climb (a 4 % grade) never starts up. Haarlemmer Houttuinen
 * (OSM 7376117) runs 98 m on the viaduct beside the railway, 3.3 m and 4.4 m at its ends and -0.1 m beside the water
 * for 50 m; the Amsterdamse Baan links (424283770 / 424283771) fly 150 m over the polder at -3 to -6 m. Where the relief
 * under the straight line between the way's end nodes lies more than WAY_END_DIP_M under it on the dry stretch past an
 * abutment, the deck runs on to that end node (at most WAY_END_MAX_M past the water). The stretch is the deck's own road
 * on the structure (DeckProfile.wayEnds), lifted whole; a street crossing under it (OSM, not a bridge) opens a hole
 * window of WAY_END_WINDOW_M either side of its crossing (`under`, groundStore.ts), where it drapes. Marking the whole
 * stretch a hole range (the first cut) sank the deck's own road wherever the survey drew it at ground level: the
 * hole-junction probe went from 8 decks / 64 vertices to 34 / 719.
 *
 * A way whose water a flat register footprint claims (no measured deck there) gets a deck too when its riding surface,
 * the relief, dips that far under the line over the water or past it (BRU0095 under Haarlemmer Houttuinen, BRU0360
 * the Kabouterbrug, Schinkelhavenstraat 38282903): `overFlat`, the footprint keeps drawing the bridge (kit, top) on the
 * lifted surface, the way deck only lifts it, at the footprint's width. `ends: false` (`?wayEnds=0`) is the before.
 */
/**
 * A foot or cycle bridge no measured deck carries: its flat footprint is held level from this dip on (the Geert
 * Geertsenbrug, feedback 9f353ddb: its thin deck hung 0.9 m into the canal's hollow between its banks).
 */
export const LIGHT_DIP_M = 0.25;
/** Its lift reaches this far past the footprint's sides: the path running on to it is often the wider one, and tore where the lift stopped. */
export const LIGHT_SIDE_M = 1.2;
export const LIGHT_HIGHWAY: ReadonlySet<string> = new Set(['footway', 'cycleway', 'path', 'pedestrian']);
export const WAY_END_DIP_M = 1, WAY_END_MAX_M = 160, WAY_END_WINDOW_M = 10;
/** The hole windows (`under`) for a deck's way-end stretches: WAY_END_WINDOW_M either side of each crossing station, within the stretch, merged. */
export function wayEndWindows(stretches: readonly [number, number][], crossS: readonly number[]): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of stretches) for (const c of [...crossS].filter(v => v >= a && v <= b).sort((u, v) => u - v)) {
    const w: [number, number] = [Math.max(a, c - WAY_END_WINDOW_M), Math.min(b, c + WAY_END_WINDOW_M)], last = out[out.length - 1];
    if (last && w[0] <= last[1]) last[1] = Math.max(last[1], w[1]); else out.push(w);
  }
  return out;
}
/**
 * The `under` stretches on a deck's bank climbs (`banks`): the high stretches `passes` (passesUnder) on each bank a street
 * crosses (`crossS`: stations along the centre line and both edges). A stretch runs over the water from bank to bank, so
 * a street under one end marked the far bank too, where the ground-level survey is the deck's own carriageway coming down.
 * `sunk`: a stretch whose ground a street's floor let down is open as well.
 */
export function bankPasses(passes: readonly [number, number][], banks: readonly [number, number][], crossS: readonly number[], sunk?: (lo: number, hi: number) => boolean): [number, number][] {
  return passes.flatMap(([a, b]) => banks.map(([ba, bb]): [number, number] => [Math.max(a, ba), Math.min(b, bb)])).filter(([lo, hi]) => hi > lo && (crossS.some(s => s >= lo && s <= hi) || !!sunk?.(lo, hi)));
}

/** An overFlat deck's sides reach out to its flat footprint's outline, at most this past its half-width (groundStore.ts). */
export const OVER_FLAT_REACH_M = 30;

/**
 * Hole and bank climbs (wayDeckProfile): `true`/`false` the hole climb alone (the build before bankClimb). `ends`: holes
 * from the way's end nodes (WAY_END_DIP_M); `hard`: the claim without the flat footprints (a flat-only claim may take an
 * `overFlat` deck).
 */
export type WayDeckClimb = boolean | { hole: boolean; bank: boolean; ends?: boolean; hard?: (x: number, y: number) => boolean; /** Skip the crossing-dip gate (a bundle member dips: groupWayDecks). */ endsForce?: boolean; /** The dip that counts, metres (default WAY_END_DIP_M). */ dip?: number };

/** Highway kinds that get a deck (not steps, not a platform or proposed way). */
export const wayDeckHighway = (h: string | undefined): boolean => !!h && !/^(steps|platform|proposed|construction|corridor|elevator)$/.test(h);

/**
 * The profile for one bridge way, or null when it crosses less than WAY_DECK_MIN_WATER_M of water or any wet station
 * is `claimed` (another bridge is there). `points` in scene metres, `halfWidth` the way's drawn half-width.
 */
/** Audits only: why a bridge way got no deck (probe-way-decks --why). */
export const wayDeckWhy: { fn: ((id: string, reason: string) => void) | null } = { fn: null };

/** The bank climb's station ranges (DeckProfile.banks): from each bank top to where the deck would have ended without it. */
function bankRanges(b0: number, b1: number, d0: number, d1: number, sMin: number, sMax: number, core: [number, number]): { banks?: [number, number][]; core?: [number, number] } {
  const out: [number, number][] = [];
  if (b0 !== Infinity && b0 < core[0]) out.push([Math.max(sMin, b0), d0]);
  if (b1 !== -Infinity && b1 > core[1]) out.push([d1, Math.min(sMax, b1)]);
  return out.length ? { banks: out, core } : {};
}

/**
 * How far a crossing's riding surface dips under the straight line between its bank tops (as
 * scripts/own-ground/crossing-dip.ts measures it on the built surface), with deck `p` laid on the chord between its
 * approach ends and the relief elsewhere; null deck: the relief alone. Water runs of 2-60 m, samples every metre.
 */
export function crossingDipOn(points: readonly Vec2[], wet: (x: number, y: number) => boolean, ground: (x: number, y: number) => number, p: DeckProfile | null): number {
  const line: Vec2[] = [];
  for (let i = 0; i + 1 < points.length; i++) { const [ax, ay] = points[i], [bx, by] = points[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay))); for (let j = i ? 1 : 0; j <= n; j++) line.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n]); }
  const n = p ? p.s.length - 1 : 0, z0 = p ? ground(p.x[0], p.y[0]) : 0, z1 = p ? ground(p.x[n], p.y[n]) : 0, reach = p ? Math.max(...p.halfWidth, ...(p.sides ?? [])) : 0;
  const ride = (x: number, y: number): number => {
    const g = ground(x, y);
    if (!p) return g;
    let best = Infinity, at = 0;
    for (let i = 0; i <= n; i++) { const d = Math.hypot(p.x[i] - x, p.y[i] - y); if (d < best) { best = d; at = i; } }
    if (best > reach || p.s[at] < p.deck[0] || p.s[at] > p.deck[1]) return g;
    return Math.max(g, z0 + (z1 - z0) * p.s[at] / (p.s[n] || 1));
  };
  const wa = line.map(([x, y]) => wet(x, y)), g = (k: number) => ground(...line[k]), z = (k: number) => ride(...line[k]);
  let worst = 0;
  for (let i = 0; i < line.length; i++) {
    if (!wa[i]) continue;
    let j = i; while (j + 1 < line.length && wa[j + 1]) j++;
    let a = i - 1, b = j + 1;
    while (a - 1 >= 0 && i - a < BANK_CLIMB_MAX_M && g(a - 1) - g(a) > BANK_CLIMB_GRADE) a--;
    while (b + 1 < line.length && b - j < BANK_CLIMB_MAX_M && g(b + 1) - g(b) > BANK_CLIMB_GRADE) b++;
    a--; b++;
    if (j - i + 1 >= 2 && j - i + 1 <= 60 && a >= 0 && b < line.length) {
      const za = z(a), zb = z(b);
      for (let k = a + 1; k < b; k++) worst = Math.max(worst, za + (zb - za) * (k - a) / (b - a) - z(k));
    }
    i = j;
  }
  return worst;
}

/**
 * A light lifting deck as wide as the survey's footprint under it plus LIGHT_SIDE_M, measured across the line at every station (the
 * map's line often lies beside the bridge): the bank beside the path stays on its own relief.
 */
export function fitLightDeck(p: DeckProfile, inFlat: (x: number, y: number) => boolean): void {
  const n = p.x.length, L: number[] = [], R: number[] = [];
  for (let i = 1; i + 1 < n; i++) {
    const dx = p.x[i + 1] - p.x[i - 1], dy = p.y[i + 1] - p.y[i - 1], l = Math.hypot(dx, dy) || 1, hit: number[] = [];
    for (let t = -5; t <= 5; t += 0.25) if (inFlat(p.x[i] - dy / l * t, p.y[i] + dx / l * t)) hit.push(t);
    if (hit.length) { L.push(hit[hit.length - 1]); R.push(-hit[0]); }
  }
  if (!L.length) return;
  const mid = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1], l = Math.max(0.5, mid(L) + LIGHT_SIDE_M), r = Math.max(0.5, mid(R) + LIGHT_SIDE_M);
  p.halfWidth.fill(Math.min(l, r));
  setDeckSides(p, [l, r]);
}

/** How far past a light bridge's own ends its bank tops are looked for, metres. */
export const LIGHT_BANK_M = 8;
/**
 * A short bridge way's line run on, straight, to the top of the bank at both ends: past the survey's water (which reaches the ends of
 * many footbridges) and up the slope the elevation model draws down to it. Null: no bank within LIGHT_BANK_M.
 */
export function toBankTops(points: readonly Vec2[], wet: (x: number, y: number) => boolean, ground: (x: number, y: number) => number): Vec2[] | null {
  const out = [...points];
  for (const end of [0, 1] as const) {
    const b = end ? out[out.length - 1] : out[0], a = end ? out[out.length - 2] : out[1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const at = (d: number): Vec2 => [b[0] + (b[0] - a[0]) / l * d, b[1] + (b[1] - a[1]) / l * d];
    let d = 0;
    while (d < LIGHT_BANK_M && wet(...at(d))) d += 0.5;
    if (d >= LIGHT_BANK_M) return null;
    // Two dry samples at least: the crossing is measured between dry stations.
    d += 2;
    while (d < LIGHT_BANK_M && ground(...at(d + 0.5)) - ground(...at(d)) > BANK_CLIMB_GRADE * 0.5) d += 0.5;
    if (end) out.push(at(d)); else out.unshift(at(d));
  }
  return out;
}

/**
 * wayDeckProfile, with the way-end gate (WAY_END_DIP_M): way-end stretches and overFlat decks only where the crossing's
 * riding surface without them dips more than WAY_END_DIP_M under its bank tops (crossingDipOn); everywhere else the
 * deck is the one without `ends`, byte for byte (the first, ungated cut changed 150 decks city-wide and sank road at 28
 * deck ends where 8 sank before).
 */
export function wayDeckProfile(id: string, name: string, points: readonly Vec2[], halfWidth: number, wet: (x: number, y: number) => boolean, claimed: (x: number, y: number) => boolean, ground?: (x: number, y: number) => number, openEnds = false, climbs: WayDeckClimb = true): DeckProfile | null {
  const c = typeof climbs === 'object' ? climbs : null;
  if (!c?.ends || !ground || c.endsForce) return wayDeckProfileRaw(id, name, points, halfWidth, wet, claimed, ground, openEnds, climbs);
  const base = wayDeckProfileRaw(id, name, points, halfWidth, wet, claimed, ground, openEnds, { ...c, ends: false });
  const dip = crossingDipOn(points, wet, ground, base);
  if (dip <= WAY_END_DIP_M) {
    // A light bridge on a flat footprint alone (LIGHT_DIP_M): only ever a deck that lifts the footprint's surface.
    if (base || c.dip === undefined) return base;
    const line = toBankTops(points, wet, ground);
    if (!line || crossingDipOn(line, wet, ground, null) <= c.dip) return base;
    const lift = wayDeckProfileRaw(id, name, line, halfWidth, wet, claimed, ground, openEnds, climbs);
    if (!lift?.overFlat || !lift.water) return base;
    // On the bank its sides run out at the bank climb's grade: over the 0.75 m beside a deck the lawn tore from the quay's coping.
    return { ...lift, light: true, banks: [[lift.deck[0], lift.water[0] + ABUTMENT_M], [lift.water[1] - ABUTMENT_M, lift.deck[1]]] };
  }
  return wayDeckProfileRaw(id, name, points, halfWidth, wet, claimed, ground, openEnds, climbs) ?? base;
}

function wayDeckProfileRaw(id: string, name: string, points: readonly Vec2[], halfWidth: number, wet: (x: number, y: number) => boolean, claimed: (x: number, y: number) => boolean, ground?: (x: number, y: number) => number, openEnds = false, climbs: WayDeckClimb = true): DeckProfile | null {
  const climb = typeof climbs === 'boolean' ? climbs : climbs.hole, bankClimb = typeof climbs === 'object' && climbs.bank;
  const ends = typeof climbs === 'object' && !!climbs.ends && !!ground, hard = typeof climbs === 'object' ? climbs.hard : undefined;
  const endDip = (typeof climbs === 'object' ? climbs.dip : undefined) ?? WAY_END_DIP_M;
  const no = (reason: string): null => { wayDeckWhy.fn?.(id, reason); return null; };
  if (points.length < 2) return no('fewer than 2 points');
  // A coarse pass first (every 2 m): most bridge ways in a cell cross no water the extract leaves undecked.
  let any = false;
  for (let i = 0; i + 1 < points.length && !any; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
    for (let j = 0; j <= n && !any; j++) any = wet(ax + (bx - ax) * j / n, ay + (by - ay) * j / n);
  }
  if (!any) return no('no water on the coarse pass');
  // Resample the polyline every WAY_DECK_STEP_M.
  const pts: Vec2[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / WAY_DECK_STEP_M));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) pts.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n]);
  }
  // Extend straight past an end still over the water (the way stops on the quay line, or short of it).
  const extend = (end: 0 | 1) => {
    const a = end === 0 ? pts[1] : pts[pts.length - 2], b = end === 0 ? pts[0] : pts[pts.length - 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u: Vec2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out: Vec2[] = [];
    for (let d = WAY_DECK_STEP_M; d <= APPROACH_M + 1e-6; d += WAY_DECK_STEP_M) out.push([b[0] + u[0] * d, b[1] + u[1] * d]);
    return out;
  };
  const APPROACH_STATIONS = extend(0).length;
  let all = [...extend(0).reverse(), ...pts, ...extend(1)];
  const wetAt = all.map(p => wet(p[0], p[1]));
  let first = wetAt.indexOf(true), last = wetAt.lastIndexOf(true);
  if (first < 0) return no('no water');
  // The water run: first to last wet station (a pier or island between counts as the span).
  if ((last - first) * WAY_DECK_STEP_M < WAY_DECK_MIN_WATER_M) return no(`water run ${((last - first) * WAY_DECK_STEP_M).toFixed(1)} m`);
  // Both ends must reach land within the approaches (a way along a quay or a pontoon is not a crossing).
  // `openEnds` (dryWayDeck): a structure over land may run on past the way (a bus station deck's busways).
  if (!openEnds && (wetAt[0] || wetAt[all.length - 1])) return no(`an end over water (${+wetAt[0]}, ${+wetAt[all.length - 1]})`);
  // A crossing runs straight over the water: a boardwalk curving round a pond (the Westerpark ring, OSM 47460645) is not one.
  if (Math.hypot(all[last][0] - all[first][0], all[last][1] - all[first][1]) < WAY_DECK_STRAIGHT * (last - first) * WAY_DECK_STEP_M) return no('not straight over the water');
  // WAY_END_DIP_M: a claim by a flat footprint alone may still take an overFlat deck (decided below, from the relief).
  let overFlat = false;
  for (let k = first; k <= last; k++) {
    if (!claimed(all[k][0], all[k][1])) continue;
    if (ends && hard && !hard(all[k][0], all[k][1])) { overFlat = true; continue; }
    return no(`claimed at station ${k - first} of ${last - first}`);
  }
  const claimedNow = overFlat ? hard! : claimed;
  // A hole in the relief past either end of the water (HOLE_M): the deck runs on to the bank beyond it.
  const reach = Math.round((ABUTMENT_M + APPROACH_M) / WAY_DECK_STEP_M), maxK = Math.round(HOLE_MAX_M / WAY_DECK_STEP_M);
  let lo = first, hi = last, bank0 = Infinity, bank1 = -Infinity, end0 = false, end1 = false;
  if (ground) {
    const step = (from: Vec2, back: Vec2, k: number): Vec2 => { const l = Math.hypot(from[0] - back[0], from[1] - back[1]) || 1; return [from[0] + (from[0] - back[0]) / l * k * WAY_DECK_STEP_M, from[1] + (from[1] - back[1]) / l * k * WAY_DECK_STEP_M]; };
    // Station k of the line, extended straight past either end.
    const at = (k: number): Vec2 => (k < 0 ? step(all[0], all[1], -k) : k >= all.length ? step(all[all.length - 1], all[all.length - 2], k - all.length + 1) : all[k]);
    const g0 = ground(...at(first - reach)), g1 = ground(...at(last + reach));
    const bank = (from: number, dir: 1 | -1, level: number): number | null => {
      for (let j = 1; j <= maxK; j++) {
        if (ground(...at(from + dir * j)) < level - HOLE_M) continue;
        // HOLE_CLIMB_GRADE: on to the top of the climb.
        if (climb) while (j < 2 * maxK && ground(...at(from + dir * (j + 1))) - ground(...at(from + dir * j)) > HOLE_CLIMB_GRADE * WAY_DECK_STEP_M) j++;
        return from + dir * j;
      }
      return null;
    };
    // The bridge way itself runs on over the hole: at least HOLE_MIN_M past the water, low there (not a bank sloping
    // away from a quay at the water's edge).
    const w0 = APPROACH_STATIONS, w1 = APPROACH_STATIONS + pts.length - 1, m = Math.round(HOLE_MIN_M / WAY_DECK_STEP_M);
    // WAY_END_DIP_M: the relief under the line between the way's end nodes, HOLE_MIN_M past the water (over the water too when
    // only a flat footprint is there: nothing else lifts it). Each side runs on to its end node where it dips.
    const abutK = Math.round(ABUTMENT_M / WAY_DECK_STEP_M), maxEnd = Math.round(WAY_END_MAX_M / WAY_DECK_STEP_M);
    if (ends && !wetAt[w0] && !wetAt[w1] && w1 > w0) {
      const z0 = ground(...all[w0]), z1 = ground(...all[w1]), dipAt = (k: number) => z0 + (z1 - z0) * (k - w0) / (w1 - w0) - ground(...all[k]);
      let d0 = 0, d1 = 0, dw = 0;
      for (let k = w0 + 1; k < w1; k++) {
        // Past HOLE_MIN_M from the water (a quay wall's slope down to the water is no hole).
        if (k < first - m) d0 = Math.max(d0, dipAt(k));
        else if (k > last + m) d1 = Math.max(d1, dipAt(k));
        else if (overFlat) dw = Math.max(dw, dipAt(k));
      }
      end0 = d0 > endDip && first - w0 <= maxEnd;
      end1 = d1 > endDip && w1 - last <= maxEnd;
      // A dip only over the water under a flat footprint: the deck spans the water (and its abutments) as any way deck.
      if (overFlat && !end0 && !end1 && dw <= endDip) return no('claimed by a flat footprint, no dip under the way\'s ends');
      for (let k = end0 ? w0 : first; k <= (end1 ? w1 : last); k++) if (claimedNow(...all[k])) return no(`claimed at way-end station ${k - w0}`);
    } else if (overFlat) return no('claimed by a flat footprint');
    const holeAt = (k: number, level: number) => ground(...at(k)) < level - HOLE_M;
    const e1 = end1 ? null : g1 < g0 - HOLE_M && w1 >= last + m && holeAt(last + m, g0) ? bank(last + m, 1, g0) : null;
    const e0 = end0 ? null : g0 < g1 - HOLE_M && w0 <= first - m && holeAt(first - m, g1) ? bank(first - m, -1, g1) : null;
    let claimedHole = false;
    for (let k = e0 ?? first; k <= (e1 ?? last) && !claimedHole; k++) if ((k < first || k > last) && claimedNow(...at(k))) claimedHole = true;
    if (end0 || end1) {
      // The way's end node is the bank: the line rebuilt with room for the approaches past it.
      const s0 = end0 ? w0 : claimedHole ? first : e0 ?? first, s1 = end1 ? w1 : claimedHole ? last : e1 ?? last;
      const k0 = Math.min(0, s0 - reach), k1 = Math.max(all.length - 1, s1 + reach), line: Vec2[] = [];
      for (let k = k0; k <= k1; k++) line.push(at(k));
      all = line; first -= k0; last -= k0;
      lo = end0 ? w0 - k0 : !claimedHole && e0 !== null ? e0 - k0 - abutK : first;
      hi = end1 ? w1 - k0 : !claimedHole && e1 !== null ? e1 - k0 + abutK : last;
    } else if (!claimedHole && (e0 !== null || e1 !== null)) {
      // Rebuild the line with room for the approaches past the hole.
      const k0 = Math.min(0, (e0 ?? first) - reach), k1 = Math.max(all.length - 1, (e1 ?? last) + reach), line: Vec2[] = [];
      for (let k = k0; k <= k1; k++) line.push(at(k));
      all = line; first -= k0; last -= k0;
      lo = e0 !== null ? e0 - k0 - Math.round(ABUTMENT_M / WAY_DECK_STEP_M) : first; hi = e1 !== null ? e1 - k0 + Math.round(ABUTMENT_M / WAY_DECK_STEP_M) : last;
    }
    if (bankClimb) {
      // BANK_CLIMB_MAX_M: on from each abutment while the relief climbs away from the water.
      const maxC = Math.round(BANK_CLIMB_MAX_M / WAY_DECK_STEP_M);
      const out = (from: number, dir: 1 | -1): number => {
        let j = 0;
        while (j < maxC && ground(...at(from + dir * (j + 1))) - ground(...at(from + dir * j)) > BANK_CLIMB_GRADE * WAY_DECK_STEP_M && !claimedNow(...at(from + dir * (j + 1)))) j++;
        return from + dir * j;
      };
      // From the first dry station past the water (or the bank past a hole).
      const f0 = lo < first ? lo : first - 1, f1 = hi > last ? hi : last + 1, minC = Math.round(HOLE_MIN_M / WAY_DECK_STEP_M);
      // A climb shorter than HOLE_MIN_M (a quay wall's step) leaves the abutment where it is.
      let c0 = out(f0, -1), c1 = out(f1, 1);
      if (f0 - c0 < minC) c0 = f0;
      if (c1 - f1 < minC) c1 = f1;
      // BANK_DIP_MIN_M: only a crossing that dips under the line between its bank tops moves its ends (byte-identical
      // elsewhere; Ringweg-Noord's bundle 7376770 holds its level and its median parapet).
      if ((c0 < f0 || c1 > f1) && bankDip(at, ground, Math.min(first, lo), Math.max(last, hi), first, last, lo, hi, reach, all.length, c0, c1) <= BANK_DIP_MIN_M) { c0 = f0; c1 = f1; }
      if (c0 < f0 || c1 > f1) {
        const k0 = Math.min(0, c0 - reach), k1 = Math.max(all.length - 1, c1 + reach), line: Vec2[] = [];
        for (let k = k0; k <= k1; k++) line.push(at(k));
        all = line; first -= k0; last -= k0; lo -= k0; hi -= k0;
        if (c0 < f0) bank0 = c0 - k0;
        if (c1 > f1) bank1 = c1 - k0;
      }
    }
  }
  // Approaches: APPROACH_M past the abutments (or the underpass) on each side.
  const k0 = Math.max(0, Math.min(first, lo, bank0) - reach), k1 = Math.min(all.length - 1, Math.max(last, hi, bank1) + reach);
  // A way-end stretch (WAY_END_DIP_M) is the deck's own road on the structure, not a hole: it keeps the lift
  // (DeckProfile.wayEnds), and only the streets crossing under it open hole windows (groundStore.ts wayEndWindows).
  const runs: [number, number][] = [...(lo < first && !end0 ? [[lo, first] as [number, number]] : []), ...(hi > last && !end1 ? [[last, hi] as [number, number]] : [])];
  const endRuns: [number, number][] = [...(lo < first && end0 ? [[lo, first] as [number, number]] : []), ...(hi > last && end1 ? [[last, hi] as [number, number]] : [])];
  all = all.slice(k0, k1 + 1);
  const n = all.length, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x[i] = all[i][0]; y[i] = all[i][1]; s[i] = i === 0 ? 0 : s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]); hw[i] = halfWidth;
    bx0 = Math.min(bx0, x[i] - halfWidth); by0 = Math.min(by0, y[i] - halfWidth); bx1 = Math.max(bx1, x[i] + halfWidth); by1 = Math.max(by1, y[i] + halfWidth);
  }
  const w0 = s[first - k0], w1 = s[last - k0], u0 = lo < first ? s[lo - k0] : Infinity, u1 = hi > last ? s[hi - k0] : -Infinity;
  // bankClimb: the deck reaches the bank tops (an ABUTMENT_M past them, as at the water).
  const b0 = bank0 !== Infinity ? s[Math.max(0, bank0 - k0 - Math.round(ABUTMENT_M / WAY_DECK_STEP_M))] : Infinity, b1 = bank1 !== -Infinity ? s[Math.min(n - 1, bank1 - k0 + Math.round(ABUTMENT_M / WAY_DECK_STEP_M))] : -Infinity;
  return {
    id, name, family: 'way-deck', x, y, s, h, halfWidth: hw, water: [w0, w1],
    deck: [Math.max(0, Math.min(w0 - ABUTMENT_M, u0, b0)), Math.min(s[n - 1], Math.max(w1 + ABUTMENT_M, u1, b1))], bbox: [bx0, by0, bx1, by1],
    ...(overFlat ? { overFlat: true } : {}),
    ...(runs.length ? { under: runs.map(([a, b]): [number, number] => [s[a - k0], s[b - k0]]) } : {}),
    ...(endRuns.length ? { wayEnds: endRuns.map(([a, b]): [number, number] => [s[a - k0], s[b - k0]]) } : {}),
    // To the water (or the hole): the embankment's side runs on to the quay, no notch at the old abutment.
    ...(bankRanges(b0, b1, Math.min(w0, u0), Math.max(w1, u1), s[0], s[n - 1], [Math.max(0, Math.min(w0 - ABUTMENT_M, u0)), Math.min(s[n - 1], Math.max(w1 + ABUTMENT_M, u1))])),
  };
}

/** One bridge way for wayDeckGroups: id, name, centreline, drawn half-width. */
export interface WayDeckInput { id: number; name: string; points: Vec2[]; halfWidth: number; /** A foot or cycle bridge: its flat footprint is lifted from LIGHT_DIP_M on. */ light?: boolean }

/**
 * A bridge mapped as consecutive ways (the Satellietbaan over the Gaasp, OSM 24343390 + 1252138995; the Zuiderzeeweg's
 * pieces): each piece alone ends over the water and gets no deck (both ends must reach land). Pieces that meet end to
 * end (within CHAIN_JOIN_M) and run on within CHAIN_TURN of straight join into one line, the first piece's id and name,
 * the widest half-width. Returns the joined ways and, per joined way, the ids it took in.
 */
export const CHAIN_JOIN_M = 1, CHAIN_TURN = Math.cos(Math.PI / 6);
/**
 * `indexed` (lane load-stretch 2026-12-01; `?loadSlice=0` turns it off): the same joins in the same order, but each pass
 * tests only the pieces with an end in the 3x3 grid cells (CHAIN_JOIN_M) around a piece's end, and copies no reversed
 * line per test. The plain scan tests every ordered pair, copies `b` reversed for each and restarts after every join:
 * cubic, 23 ms for 75 pieces and 97 ms for 150 on the desktop. That was the `waydecks-chains` ground slice (20-92 ms at
 * David's pose in the harness, up to 53 ms in his own load stretch).
 */
export function joinChains(ways: readonly WayDeckInput[], indexed = false): { ways: WayDeckInput[]; members: Map<number, number[]> } {
  if (indexed) return joinChainsIndexed(ways);
  const out = ways.map(w => ({ ...w, points: [...w.points] })), members = new Map(out.map(w => [w.id, [w.id]]));
  const dir = (a: Vec2, b: Vec2): Vec2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (let joined = true; joined;) {
    joined = false;
    outer: for (let i = 0; i < out.length; i++) for (let j = 0; j < out.length; j++) {
      if (i === j) continue;
      const a = out[i].points, b = out[j].points;
      // a's end meets b's start or end: b (reversed if needed) continues a.
      for (const rev of [false, true]) {
        const bb = rev ? [...b].reverse() : b, e = a[a.length - 1], s0 = bb[0];
        if (Math.hypot(e[0] - s0[0], e[1] - s0[1]) > CHAIN_JOIN_M) continue;
        const u = dir(a[a.length - 2], e), v = dir(s0, bb[1]);
        if (u[0] * v[0] + u[1] * v[1] < CHAIN_TURN) continue;
        out[i] = { ...out[i], name: out[i].name || out[j].name, points: [...a, ...bb.slice(1)], halfWidth: Math.max(out[i].halfWidth, out[j].halfWidth) };
        members.set(out[i].id, [...members.get(out[i].id)!, ...members.get(out[j].id)!]);
        members.delete(out[j].id);
        out.splice(j, 1);
        joined = true;
        break outer;
      }
    }
  }
  return { ways: out, members };
}

/**
 * joinChains' indexed form: identical output. The plain scan joins the first (i, j, reversed) in scan order, then starts
 * over. After a join at a's index m only the pairs (i < m, m, reversed) are new (the joined line's end moved; nothing
 * else did), so the scan goes on from m after testing those, with an end grid giving each piece's near pieces.
 */
function joinChainsIndexed(ways: readonly WayDeckInput[]): { ways: WayDeckInput[]; members: Map<number, number[]> } {
  const out = ways.map(w => ({ ...w, points: [...w.points] })), members = new Map(out.map(w => [w.id, [w.id]]));
  const dir = (a: Vec2, b: Vec2): Vec2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  type W = (typeof out)[number];
  // Every piece by the grid cells (CHAIN_JOIN_M) of its two ends: a piece with an end within CHAIN_JOIN_M of a point has an end in its 3x3.
  const grid = new Map<string, Set<W>>();
  const cellKey = (p: Vec2) => `${Math.floor(p[0] / CHAIN_JOIN_M)},${Math.floor(p[1] / CHAIN_JOIN_M)}`;
  const put = (p: Vec2, w: W) => { const k = cellKey(p); let l = grid.get(k); if (!l) grid.set(k, l = new Set()); l.add(w); };
  const drop = (p: Vec2, w: W) => { grid.get(cellKey(p))?.delete(w); };
  for (const w of out) { put(w.points[0], w); put(w.points[w.points.length - 1], w); }
  const near = (p: Vec2): number[] => {
    const gx = Math.floor(p[0] / CHAIN_JOIN_M), gy = Math.floor(p[1] / CHAIN_JOIN_M), found = new Set<W>();
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const w of grid.get(`${gx + dx},${gy + dy}`) ?? []) found.add(w);
    return [...found].map(w => out.indexOf(w)).sort((x, y) => x - y);
  };
  // The plain scan's test of (i, j, rev).
  const joins = (i: number, j: number, rev: boolean): boolean => {
    const a = out[i].points, b = out[j].points, n = b.length, e = a[a.length - 1];
    const s0 = rev ? b[n - 1] : b[0], s1 = rev ? b[n - 2] : b[1];
    if (Math.hypot(e[0] - s0[0], e[1] - s0[1]) > CHAIN_JOIN_M) return false;
    const u = dir(a[a.length - 2], e), v = dir(s0, s1);
    return u[0] * v[0] + u[1] * v[1] >= CHAIN_TURN;
  };
  // Join b (j, reversed if `rev`) onto a (i); returns a's index after the splice.
  const join = (i: number, j: number, rev: boolean): number => {
    const wa = out[i], wb = out[j], b = wb.points;
    drop(wa.points[wa.points.length - 1], wa); drop(wb.points[0], wb); drop(b[b.length - 1], wb);
    const bb = rev ? [...b].reverse() : b;
    const w = { ...wa, name: wa.name || wb.name, points: [...wa.points, ...bb.slice(1)], halfWidth: Math.max(wa.halfWidth, wb.halfWidth) };
    drop(wa.points[0], wa); out[i] = w; put(w.points[0], w); put(w.points[w.points.length - 1], w);
    members.set(w.id, [...members.get(w.id)!, ...members.get(wb.id)!]);
    members.delete(wb.id);
    out.splice(j, 1);
    return j < i ? i - 1 : i;
  };
  let from = 0, moved = -1;
  for (;;) {
    let done = false;
    // The new pairs first: an earlier piece continued by the joined line, reversed.
    if (moved >= 0) {
      const m = moved, b = out[m].points;
      for (const i of near(b[b.length - 1])) {
        if (i >= m) break;
        if (joins(i, m, true)) { moved = from = join(i, m, true); done = true; break; }
      }
    }
    if (done) continue;
    for (let i = from; i < out.length && !done; i++) {
      const a = out[i].points;
      for (const j of near(a[a.length - 1])) {
        if (i === j) continue;
        const rev = joins(i, j, false) ? false : joins(i, j, true) ? true : null;
        if (rev === null) continue;
        moved = from = join(i, j, rev); done = true; break;
      }
    }
    if (!done) break;
  }
  return { ways: out, members };
}

/** The polyline shifted `d` metres to its left (each point along the mean normal of its segments). */
export function offsetLine(points: readonly Vec2[], d: number): Vec2[] {
  return points.map((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d] as Vec2;
  });
}

/**
 * One deck per crossing (the Jan Evertsenstraat: a carriageway and two cycle paths mapped as three parallel bridge
 * ways): ways whose water runs lie within WAY_DECK_GROUP_M of each other and run within ~37° of parallel share one deck
 * on the widest way's centreline, shifted and widened to cover all of them (a deck per way drew parapets between the
 * carriageway and its cycle paths, and water between them). Returns the profiles and every way id they cover.
 */
export const WAY_DECK_GROUP_M = 25;
export function wayDeckGroups(ways: readonly WayDeckInput[], wet: (x: number, y: number) => boolean, claimed: (x: number, y: number) => boolean, ground?: (x: number, y: number) => number, climb: WayDeckClimb = true): { profiles: DeckProfile[]; covered: number[] } {
  return groupWayDecks(ways.map(w => wayDeckCrossing(w, wet, claimed, ground, climb)), wet, ground, climb);
}

/** One way's deck profile for wayDeckGroups (null: it crosses no water, or a measured deck carries it). */
export function wayDeckCrossing(w: WayDeckInput, wet: (x: number, y: number) => boolean, claimed: (x: number, y: number) => boolean, ground?: (x: number, y: number) => number, climb: WayDeckClimb = true): { w: WayDeckInput; p: DeckProfile | null } {
  return { w, p: wayDeckProfile(`OSM${w.id}`, w.name, w.points, w.halfWidth, wet, claimed, ground, false, w.light && typeof climb === 'object' && climb.ends ? { ...climb, dip: LIGHT_DIP_M } : climb) };
}

/**
 * wayDeckGroups from the ways' profiles (wayDeckCrossing, in the ways' order): the page makes them one task each
 * (groundStore placeWayDecks, #129) and groups them here.
 */
export function groupWayDecks(crossings: readonly { w: WayDeckInput; p: DeckProfile | null }[], wet: (x: number, y: number) => boolean, ground?: (x: number, y: number) => number, climb: WayDeckClimb = true): { profiles: DeckProfile[]; covered: number[] } {
  const crossing = crossings.filter(c => !!c.p) as { w: WayDeckInput; p: DeckProfile }[];
  const mid = (p: DeckProfile): Vec2 => { const s = (p.water![0] + p.water![1]) / 2; const i = Math.max(0, p.s.findIndex(v => v >= s)); return [p.x[i], p.y[i]]; };
  const dir = (p: DeckProfile): Vec2 => { const n = p.x.length - 1, l = Math.hypot(p.x[n] - p.x[0], p.y[n] - p.y[0]) || 1; return [(p.x[n] - p.x[0]) / l, (p.y[n] - p.y[0]) / l]; };
  const used = new Set<number>(), profiles: DeckProfile[] = [], covered: number[] = [];
  // Widest first: it carries the group.
  const order = [...crossing].sort((a, b) => b.w.halfWidth - a.w.halfWidth);
  for (const main of order) {
    if (used.has(main.w.id)) continue;
    const m = mid(main.p), u = dir(main.p), nrm: Vec2 = [-u[1], u[0]];
    let left = main.w.halfWidth, right = main.w.halfWidth;
    const members: WayDeckInput[] = [main.w];
    for (const o of order) {
      if (used.has(o.w.id) || o === main) continue;
      const c = mid(o.p), v = dir(o.p);
      if (Math.hypot(c[0] - m[0], c[1] - m[1]) > WAY_DECK_GROUP_M || Math.abs(u[0] * v[0] + u[1] * v[1]) < 0.8) continue;
      const lat = (c[0] - m[0]) * nrm[0] + (c[1] - m[1]) * nrm[1];
      left = Math.max(left, lat + o.w.halfWidth); right = Math.max(right, -lat + o.w.halfWidth);
      used.add(o.w.id); covered.push(o.w.id); members.push(o.w);
    }
    used.add(main.w.id); covered.push(main.w.id);
    const shift = (left - right) / 2, half = (left + right) / 2;
    // A bundle (a dual carriageway and its paths, one deck) climbs its banks as one deck (lane crossing-grade 2026-11-14:
    // Ringweg-West 7382981 beside the slip 7382983 at the Lelylaan); past the water the kit keeps to the bridge itself
    // (DeckProfile.core) and the widths to the bridge's stations (roadEdgeSides), so the median keeps its parapets off.
    let p = shift === 0 && half === main.w.halfWidth ? main.p : wayDeckProfile(`OSM${main.w.id}`, main.w.name, offsetLine(main.w.points, shift), half, wet, () => false, ground, false, climb) ?? main.p;
    // WAY_END_DIP_M: a member of the bundle whose crossing still dips on the bundle's deck (the Amsterdamse Baan 424283770
    // on 424283771's deck) runs the bundle's deck on to the main way's ends.
    if (typeof climb === 'object' && climb.ends && ground && !climb.endsForce && members.some(m => crossingDipOn(m.points, wet, ground, p) > WAY_END_DIP_M))
      p = wayDeckProfile(`OSM${main.w.id}`, main.w.name, offsetLine(main.w.points, shift), half, wet, () => false, ground, false, { ...climb, endsForce: true }) ?? p;
    // A bundle over a flat footprint's sag still only lifts the surface (WAY_END_DIP_M): the footprint draws the bridge.
    if (main.p.overFlat) p.overFlat = true;
    profiles.push(p);
  }
  return { profiles, covered };
}


/**
 * A way deck's sides from the road surfaces it carries (coordinator 2026-10-16, the motorway viaducts OSM 7382983 and
 * 7041280: the PDOK orthophoto puts the railings at the outer edges of each carriageway, ours ran down the middle lanes
 * at the OSM way's drawn half-width, check:bridge-railings insideM; the Jan Evertsenstraat's ran along its cycle
 * paths, the railing stands past the footways). Over the deck span, each side walks out in ROAD_EDGE_STEP_M steps
 * through the roads-v1 polygons (`onRoad`) from the way's half-width when that lies on one, else from the road line
 * when that does (a tram bed or verge between them, without a polygon, ends the walk there), until it leaves them; the
 * side's width is the median of those edges over ROAD_EDGE_MIN_STATIONS stations at least, at most halfWidth +
 * ROAD_EDGE_REACH_MAX_M. `undefined` when no side lies more than ROAD_EDGE_WIDER_M past the half-width (no road
 * surfaces there, or the way's width already reaches their edge): the deck keeps its offset.
 */
export const ROAD_EDGE_STEP_M = 0.25, ROAD_EDGE_MIN_STATIONS = 3, ROAD_EDGE_REACH_MAX_M = 12, ROAD_EDGE_WIDER_M = 0.3;
export function roadEdgeSides(p: DeckProfile, onRoad: (x: number, y: number) => boolean): [number, number] | undefined {
  // Over the bridge itself (DeckProfile.core): a bank climb's embankment, where a bundle's carriageways part, sets no width.
  const edges: [number[], number[]] = [[], []], [d0, d1] = p.core ?? p.deck;
  for (let i = 0; i < p.s.length; i++) {
    if (p.s[i] < d0 || p.s[i] > d1) continue;
    const a = Math.max(0, i - 1), b = Math.min(p.s.length - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const hw = p.halfWidth[i], max = hw + ROAD_EDGE_REACH_MAX_M;
    for (const side of [0, 1] as const) {
      const sg = side === 0 ? 1 : -1, on = (t: number) => onRoad(p.x[i] + nx * sg * t, p.y[i] + ny * sg * t);
      let t = on(hw) ? hw : on(0) ? 0 : -1;
      if (t < 0) continue;
      while (t + ROAD_EDGE_STEP_M <= max && on(t + ROAD_EDGE_STEP_M)) t += ROAD_EDGE_STEP_M;
      if (t + ROAD_EDGE_STEP_M <= max) edges[side].push(t + ROAD_EDGE_STEP_M / 2);
    }
  }
  const hw = Math.max(...p.halfWidth), med = (v: number[]) => { const s = [...v].sort((x, y) => x - y); return s[s.length >> 1]; };
  const sides = edges.map(v => (v.length >= ROAD_EDGE_MIN_STATIONS ? Math.max(hw, med(v)) : hw)) as [number, number];
  return sides.some(w => w > hw + ROAD_EDGE_WIDER_M) ? sides : undefined;
}

/**
 * Water under OSM bridge ways whose water polygon stops at the bridge (user 2026-10-31, "why missing road": the
 * Kinkerbrug, Postjesweg over the Kostverlorenvaart, OSM 743740428, and the Beltbrug, Jan van Galenstraat, OSM 27316608
 * + 467803028). The OpenFreeMap water ends at both deck edges and no register outline carries the bridge, so the way
 * crossed no water, got no way deck, and the survey's deck-level road polygons (h 1) had nothing to lie on: the
 * carriageway stopped at both abutments over a patch of bare land. The footbridge openings rule (water.ts
 * openUnderFootbridges) opens that strip for every bridge way no measured deck or flat footprint claims, with no width
 * cap (the OSM bridge tag, not the width, says it is a bridge and not a dam) and WAY_OPENING_REACH_M beside the edges;
 * the way deck then finds its water as on any other crossing.
 */
export const WAY_OPENING_REACH_M = 8;
/** Bridge ways side by side on one crossing join a bundle while the gap between their bands is at most this. */
export const BUNDLE_GAP_M = 8;
/** At most this far apart (midpoints) and within ~37° of parallel, as wayDeckGroups. */
export const BUNDLE_MID_M = WAY_DECK_GROUP_M;

/**
 * The bridge ways of one crossing as one line covering all of them (the Beltbrug: two carriageways and two cycle paths
 * mapped as four ways, each too narrow for the water beside the bridge's far edge to lie within reach). Ways within
 * BUNDLE_MID_M of each other, within ~37° of parallel and with at most BUNDLE_GAP_M between neighbouring bands join;
 * the line is the widest way's, shifted to the bundle's middle, with the bundle's half-width. A lone way is returned
 * as it is.
 */
export function bridgeWayBundles(ways: readonly WayDeckInput[]): WayDeckInput[] {
  const len = (pts: readonly Vec2[]) => pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
  const mid = (pts: readonly Vec2[]): Vec2 => {
    const half = len(pts) / 2;
    for (let i = 1, a = 0; i < pts.length; i++) {
      const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      if (a + l >= half) { const t = l ? (half - a) / l : 0; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t]; }
      a += l;
    }
    return pts[0] as Vec2;
  };
  const dir = (pts: readonly Vec2[]): Vec2 => { const n = pts.length - 1, l = Math.hypot(pts[n][0] - pts[0][0], pts[n][1] - pts[0][1]) || 1; return [(pts[n][0] - pts[0][0]) / l, (pts[n][1] - pts[0][1]) / l]; };
  const order = ways.filter(w => w.points.length >= 2).sort((a, b) => b.halfWidth - a.halfWidth || a.id - b.id);
  const used = new Set<number>(), out: WayDeckInput[] = [];
  for (const main of order) {
    if (used.has(main.id)) continue;
    used.add(main.id);
    const m = mid(main.points), u = dir(main.points), nrm: Vec2 = [-u[1], u[0]];
    // Candidates by their lateral offset; a band joins when it reaches within BUNDLE_GAP_M of the bundle's edge.
    const cands = order.filter(o => !used.has(o.id)).map(o => {
      const c = mid(o.points), v = dir(o.points);
      return { o, c, ok: Math.hypot(c[0] - m[0], c[1] - m[1]) <= BUNDLE_MID_M && Math.abs(u[0] * v[0] + u[1] * v[1]) >= 0.8, lat: (c[0] - m[0]) * nrm[0] + (c[1] - m[1]) * nrm[1] };
    }).filter(c => c.ok);
    let left = main.halfWidth, right = main.halfWidth, grew = true;
    while (grew) {
      grew = false;
      for (const c of cands) {
        if (used.has(c.o.id)) continue;
        const lo = c.lat - c.o.halfWidth, hi = c.lat + c.o.halfWidth;
        if (lo > left + BUNDLE_GAP_M || hi < -right - BUNDLE_GAP_M) continue;
        left = Math.max(left, hi); right = Math.max(right, -lo); used.add(c.o.id); grew = true;
      }
    }
    if (left === main.halfWidth && right === main.halfWidth) { out.push(main); continue; }
    out.push({ ...main, points: offsetLine(main.points, (left - right) / 2), halfWidth: (left + right) / 2 });
  }
  return out;
}

/**
 * The opening stops this far past the way's ends. OSM puts a bridge way's end nodes on the abutments, and along the
 * axis there is no water to stop at (the cut covers the whole crossing): run on further and a skewed crossing's quays
 * have water on both sides too (the Beltbrug opened 27 m of quay for a 12 m way, and its way deck then ended over water).
 */
export const WAY_OPENING_PAST_M = 0.5;

/**
 * One bridge way as the openings rule reads a deck (water.ts OpeningDeck): stations every WAY_DECK_STEP_M along it,
 * extended straight WAY_OPENING_PAST_M past each end, the whole line its span.
 */
export function wayOpeningDeck(w: WayDeckInput): OpeningDeck {
  const pts: Vec2[] = [];
  for (let i = 0; i + 1 < w.points.length; i++) {
    const [ax, ay] = w.points[i], [bx, by] = w.points[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / WAY_DECK_STEP_M));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) pts.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n]);
  }
  const ext = (b: Vec2, a: Vec2): Vec2[] => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, out: Vec2[] = [];
    for (let d = WAY_DECK_STEP_M; d <= WAY_OPENING_PAST_M + 1e-6; d += WAY_DECK_STEP_M) out.push([b[0] + (b[0] - a[0]) / l * d, b[1] + (b[1] - a[1]) / l * d]);
    return out;
  };
  const all = pts.length >= 2 ? [...ext(pts[0], pts[1]).reverse(), ...pts, ...ext(pts[pts.length - 1], pts[pts.length - 2])] : pts;
  const n = all.length, x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), hw = new Float64Array(n).fill(w.halfWidth);
  for (let i = 0; i < n; i++) { x[i] = all[i][0]; y[i] = all[i][1]; s[i] = i ? s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]) : 0; }
  return { id: `OSM${w.id}`, x, y, s, halfWidth: hw, deck: [0, n ? s[n - 1] : 0] };
}

/**
 * Cap a way deck's sides at the water found beside an opened bridge's edges (`cap`: left, right of the axis, from
 * water.ts openUnderFootbridges `sides`), when the roads survey gives no deck-level outline (deckEdgeSides). Sides
 * (roadEdgeSides) that lie inside stay; the bbox is left as it was (it only bounds lookups).
 */
export function capDeckSides(p: DeckProfile, cap: readonly [number, number]): void {
  const hw = Math.max(...p.halfWidth), [l, r] = p.sides ?? [hw, hw];
  if (l <= cap[0] && r <= cap[1]) return;
  setDeckSides(p, [Math.min(l, cap[0]), Math.min(r, cap[1])]);
}

/**
 * A deck over water opened under its way: its sides from the survey's deck-level polygons (h ≥ 1, `onDeckPoly`), which
 * outline the bridge itself. The road edges (roadEdgeSides) walk on along the quay's pavements, and the water found
 * beside the opening can lie past the bridge where the source water was cut wider than the deck (the De Clercqstraat:
 * 12.8 m to the south over a 3 m pavement). Per station over the deck span, each side walks out from the axis in
 * ROAD_EDGE_STEP_M steps, across gaps of at most DECK_EDGE_GAP_M between polygons, to the last deck-level point;
 * the median over ROAD_EDGE_MIN_STATIONS stations at least, else undefined for that side.
 */
export const DECK_EDGE_GAP_M = 1.5;
export function deckEdgeSides(p: DeckProfile, onDeckPoly: (x: number, y: number) => boolean, reach: number): [number | undefined, number | undefined] {
  // Over the bridge itself (DeckProfile.core): a bank climb's embankment, where a bundle's carriageways part, sets no width.
  const edges: [number[], number[]] = [[], []], [d0, d1] = p.core ?? p.deck;
  for (let i = 0; i < p.s.length; i++) {
    if (p.s[i] < d0 || p.s[i] > d1) continue;
    const a = Math.max(0, i - 1), b = Math.min(p.s.length - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (const side of [0, 1] as const) {
      const sg = side === 0 ? 1 : -1;
      let last = -1;
      for (let t = 0; t <= reach && t - Math.max(0, last) <= DECK_EDGE_GAP_M; t += ROAD_EDGE_STEP_M) if (onDeckPoly(p.x[i] + nx * sg * t, p.y[i] + ny * sg * t)) last = t;
      if (last >= 0) edges[side].push(last + ROAD_EDGE_STEP_M / 2);
    }
  }
  const med = (v: number[]) => { const q = [...v].sort((x, y) => x - y); return q[q.length >> 1]; };
  return edges.map(v => (v.length >= ROAD_EDGE_MIN_STATIONS ? med(v) : undefined)) as [number | undefined, number | undefined];
}

/**
 * A way deck re-centred on its outline (deckEdgeSides, or the water beside an opening): `sides` left and right of
 * the current axis. The axis shifts by (left - right) / 2 and the half-width becomes (left + right) / 2, with no
 * `sides`: the deck surface, its weight and the water mask read the half-width (GroundSurface.locate), so narrowing
 * a side through `sides` alone would leave the half-width standing over the water. The bbox follows.
 */
export function setDeckSides(p: DeckProfile, sides: readonly [number, number]): void {
  const shift = (sides[0] - sides[1]) / 2, half = (sides[0] + sides[1]) / 2, n = p.x.length;
  const pts = offsetLine(Array.from({ length: n }, (_, i) => [p.x[i], p.y[i]] as Vec2), shift);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < n; i++) {
    p.x[i] = pts[i][0]; p.y[i] = pts[i][1]; p.halfWidth[i] = half;
    bx0 = Math.min(bx0, p.x[i] - half); by0 = Math.min(by0, p.y[i] - half); bx1 = Math.max(bx1, p.x[i] + half); by1 = Math.max(by1, p.y[i] + half);
  }
  delete p.sides;
  p.bbox = [bx0, by0, bx1, by1];
  forgetLocateIndex(p);
}

/**
 * A deck for a bridge way over land (bridgeGaps step 3, issue #178; integrator 2026-11-01): the road survey puts a
 * deck-level polygon (h ≥ 1) under the way and nothing at road level on the ground under it (`dry`: the condition that
 * keeps a bridge from being painted over the street beneath a viaduct). The way deck spans the dry run, its ends may
 * stay on the structure (a bus station deck), it carries no water (`water` null: no piers or arches from water spans)
 * and lies on the chord between its approach ends (h 0), as the canal way decks do.
 */
export function dryWayDeckProfile(w: WayDeckInput, dry: (x: number, y: number) => boolean, claimed: (x: number, y: number) => boolean): DeckProfile | null {
  const p = wayDeckProfile(`OSM${w.id}`, w.name, w.points, w.halfWidth, dry, claimed, undefined, true);
  if (!p) return null;
  p.water = null;
  p.family = DRY_WAY_DECK;
  return p;
}
/** A dry way deck this far (m) over the relief at its peak stands in the air: a street or track can pass under it (a ramp near the ground is its own road). */
export const PASS_CLEAR_M = 1.8;
/** Once a stretch reaches PASS_CLEAR_M, it extends outward while the deck stays at least this far over the relief, avoiding 2 m vertical cliffs at abutments or mid-span AHN dips. */
export const PASS_EXTEND_M = 0.4;
/** Registered decks only (`dryWayDecks: 'registered'`): decks whose stretch stops where it is no longer PASS_CLEAR_M over the relief.
 *  There the Carrascoplein record's own slope raises the ground under its two paths to 0.4 to 1.8 m below them, and the street was
 *  drawn on along 60 m of that (check:viaducts, 2026-12-20). Without the records they stand clear nearly end to end, and run on. */
export const PASS_NO_EXTEND: ReadonlySet<string> = new Set(['OSM282727041', 'OSM444753000']);
/** A deck's centre line and its two edges, as lines of the same stations (the crossings are looked for along all three). */
export function deckLines(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'edges'>): Pick<DeckProfile, 'x' | 'y' | 's'>[] {
  const n = p.s.length;
  return [0, 1, -1].map(f => {
    const x = new Float64Array(n), y = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.max(0, i - 1), m = Math.min(n - 1, i + 1), dx = p.x[m] - p.x[k], dy = p.y[m] - p.y[k], l = Math.hypot(dx, dy) || 1;
      const w = f > 0 ? (p.edges ? p.edges.left[i] : p.halfWidth[i]) : f < 0 ? (p.edges ? p.edges.right[i] : p.halfWidth[i]) : 0;
      x[i] = p.x[i] - dy / l * f * w; y[i] = p.y[i] + dx / l * f * w;
    }
    return { x, y, s: p.s };
  });
}
/**
 * The stretches of a dry way deck that stand clear of the ground with a street or railway beneath (DeckProfile.under;
 * station RAI, the Europaboulevard under the A10, Ringweg-West/Oost, Sloterdijk, Hasseltweg). `below`: the survey has a
 * ground polygon under the deck's own polygon at a point, asked across the deck's width (using widened `edges` when
 * available): where deck and street cross at a slant the street lies under the edge before the centre line reaches it
 * (Ringweg-West 221205617: the cycle path there stayed on the deck, a hole below). A candidate stretch runs on as far as
 * the deck stays PASS_EXTEND_M over `ground` (extending to a joined void end when `voidJoinZ` is set), and counts when
 * its peak clearance reaches PASS_CLEAR_M and one of `crossings` lies in it (the stations where a mapped ground-level
 * street or track crosses the deck, bridgeGaps.ts holeCrossStations): a ramp near the ground stays its own road.
 */
export function passesUnder(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'h' | 'halfWidth' | 'deck' | 'voidEnds' | 'voidJoinZ' | 'edges'>, ground: (x: number, y: number) => number, below: (x: number, y: number) => boolean, crossings: readonly number[], extend = PASS_EXTEND_M): [number, number][] {
  const n = p.s.length - 1, len = p.s[n] - p.s[0], v = p.voidEnds;
  if (!(len > 0)) return [];
  // The ends the surface lays the deck between (matching GroundSurface.addDeck for voidEnds / voidJoinZ).
  const joinV = p.voidJoinZ !== undefined && v && v[0] !== v[1] ? (v[0] ? 0 : 1) : null;
  let z0 = ground(p.x[0], p.y[0]), z1 = ground(p.x[n], p.y[n]);
  if (joinV !== null) { if (joinV === 0) z0 = p.voidJoinZ!; else z1 = p.voidJoinZ!; }
  else if (v && v[0] !== v[1]) { if (v[0]) z0 = z1; else z1 = z0; }
  const d0 = joinV === 0 ? p.s[0] : p.deck[0], d1 = joinV === 1 ? p.s[n] : p.deck[1];
  const out: [number, number][] = [];
  let a = -1, street = false, peak = -Infinity;
  const close = (i: number) => {
    if (a >= 0 && street && peak >= PASS_CLEAR_M && p.s[i] > p.s[a] && crossings.some(s => s >= p.s[a] && s <= p.s[i])) out.push([p.s[a], p.s[i]]);
    a = -1; street = false; peak = -Infinity;
  };
  for (let i = 0; i <= n; i++) {
    const z = z0 + (z1 - z0) * (p.s[i] - p.s[0]) / len + p.h[i];
    const clear = z - ground(p.x[i], p.y[i]);
    if (p.s[i] < d0 || p.s[i] > d1 || !(clear >= extend)) { close(i - 1); continue; }
    if (a < 0) a = i;
    if (clear > peak) peak = clear;
    if (street) continue;
    const k = Math.max(0, i - 1), m = Math.min(n, i + 1), dx = p.x[m] - p.x[k], dy = p.y[m] - p.y[k], l = Math.hypot(dx, dy) || 1;
    const lw = p.edges ? p.edges.left[i] : p.halfWidth[i], rw = p.edges ? p.edges.right[i] : p.halfWidth[i];
    street = [0, -0.45 * rw, 0.45 * lw, -0.9 * rw, 0.9 * lw].some(t => below(p.x[i] - dy / l * t, p.y[i] + dx / l * t));
  }
  close(n);
  return out;
}
/**
 * A dry way deck's core half-width (lane bridge-gaps-2, 2026-11-09, issue #178): the OSM way's drawn half-width can
 * reach past the survey's deck polygon (Ringweg-Zuid 7381715: 10.1 m, the deck polygon ends near 5 m, a ground-level
 * road beyond it), and a deck never draws narrower than its half-width, so it covered ground-level road with bare deck
 * (step 3 made Ringweg-Zuid 150 -> 328 m2). A dry deck keeps only this core; the survey's deck polygon (surveyDeckEdges,
 * which stops at ground-level road) sets each side's width.
 */
export const DRY_CORE_HALF_M = 1.5;
/** Narrow a dry way deck's half-width to DRY_CORE_HALF_M (no-op when already narrower); the bbox shrinks with it. */
export function narrowDryDeck(p: DeckProfile, core = DRY_CORE_HALF_M): void {
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < p.x.length; i++) {
    p.halfWidth[i] = Math.min(p.halfWidth[i], core);
    bx0 = Math.min(bx0, p.x[i] - p.halfWidth[i]); by0 = Math.min(by0, p.y[i] - p.halfWidth[i]); bx1 = Math.max(bx1, p.x[i] + p.halfWidth[i]); by1 = Math.max(by1, p.y[i] + p.halfWidth[i]);
  }
  p.bbox = [bx0, by0, bx1, by1];
  delete p.sides;
}
/**
 * narrowDryDeck for a registered deck, per station (2026-12-22): its own width is the way's drawn one, which at the
 * Ringweg-Zuid slip (7381715) laid a 1-2 m strip of bare deck past the survey's edge, over the street. Where the survey
 * has the deck under the road line the station keeps the core and surveyDeckEdges sets the sides; an approach (ground-
 * level survey) keeps its width, which is what lifts the road there. The bridge under it is still built for the road's whole
 * width (roadHalfWidth): from the core it came out as a 3 m footbridge, whose finer
 * railings used up its triangles and left it without an underside (Hoogoorddreef 457960793).
 */
export function narrowOnSurvey(p: Pick<DeckProfile, 'x' | 'y' | 'halfWidth' | 'roadHalfWidth'>, onDeckPoly: (x: number, y: number) => boolean, core = DRY_CORE_HALF_M): void {
  p.roadHalfWidth = Float64Array.from(p.halfWidth);
  for (let i = 0; i < p.x.length; i++) if (p.halfWidth[i] > core && onDeckPoly(p.x[i], p.y[i])) p.halfWidth[i] = core;
}
/** A dry way deck's family: no kit body or parapets (the survey draws its surface; the structure under it is not modelled, polish 2026-11-02: the pieces' parapets read as hairlines at the bus station). */
export const DRY_WAY_DECK = 'dry-way-deck';
const squareKey = (x: number, y: number): number => (Math.floor(x) + 32768) * 65536 + Math.floor(y) + 32768;
/** The road at a dry deck's end: this far before the deck and this far on it, metres. */
const DRY_END_BEFORE_M = 3, DRY_END_ON_M = 15;
/** How far on it for a square: its end only (at 15 m the slope beside Ringweg-Noord 940-5321 came through the deck's edge). */
const DRY_END_SQUARE_M = 8;
/**
 * Is a point on the road at the end of one of these decks? There the measured relief is a guess (the survey has no ground
 * under the abutment) and the deck's end climbs up to 25 cm in 2.5 m: what follows it closely gets a sill across the road
 * (roadSurfaces.ts DRAPE_CALM_EDGE_M). Not beside the deck: on the embankment's side the long triangles cut the slope and
 * came through the deck's edge (Ringweg-Noord, 15 to 113 m² on one viaduct, 2026-12-24). `onM`: this far on the deck.
 * Null without decks.
 */
export function nearDryDecks(decks: readonly { profile: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth' | 'deck'> }[], onM = DRY_END_ON_M): ((x: number, y: number) => boolean) | null {
  if (!decks.length) return null;
  const near = new Set<number>(), key = squareKey;
  for (const { profile: p } of decks) for (const e of [0, 1] as const) {
    // The last station on the deck at this end, and the one behind it: the way out over the road.
    let at = -1;
    for (let k = 0; k < p.s.length; k++) if (e ? p.s[k] <= p.deck[1] : at < 0 && p.s[k] >= p.deck[0]) at = k;
    if (at < 0) continue;
    const back = e ? Math.max(0, at - 1) : Math.min(p.s.length - 1, at + 1), dx = p.x[at] - p.x[back], dy = p.y[at] - p.y[back], l = Math.hypot(dx, dy);
    if (!(l > 1e-6)) continue;
    for (let a = -onM; a <= DRY_END_BEFORE_M; a += 0.5) for (let b = -p.halfWidth[at]; b <= p.halfWidth[at]; b += 0.5) near.add(key(p.x[at] + (dx * a - dy * b) / l, p.y[at] + (dy * a + dx * b) / l));
  }
  return (x, y) => near.has(key(x, y));
}
/** On one of these decks or this far beside it: the pavement there has its edge on the deck (at 2 m Henk Sneevlietweg north kept a 9 cm step). */
const DRY_WALK_BESIDE_M = 3;
/** Is a point on one of these decks or just beside it, anywhere along it (1 m squares)? With the road just before its ends. Null without decks. */
export function onDryDecks(decks: Parameters<typeof nearDryDecks>[0]): ((x: number, y: number) => boolean) | null {
  if (!decks.length) return null;
  const on = new Set<number>();
  for (const { profile: p } of decks) for (let i = 1; i < p.s.length; i++) {
    if (p.s[i] < p.deck[0] - DRY_END_BEFORE_M || p.s[i - 1] > p.deck[1] + DRY_END_BEFORE_M) continue;
    const dx = p.x[i] - p.x[i - 1], dy = p.y[i] - p.y[i - 1], l = Math.hypot(dx, dy);
    if (!(l > 1e-6)) continue;
    const half = Math.max(p.halfWidth[i - 1], p.halfWidth[i]) + DRY_WALK_BESIDE_M;
    for (let a = 0; a <= l; a += 0.5) for (let b = -half; b <= half; b += 0.5) on.add(squareKey(p.x[i - 1] + (dx * a - dy * b) / l, p.y[i - 1] + (dy * a + dx * b) / l));
  }
  return (x, y) => on.has(squareKey(x, y));
}
/**
 * Where the ground is cut less fine at dry decks: the roads at a deck's end, the pavements along the whole deck, the squares close to
 * its end. A pavement of the street below that runs in under a deck takes the deck's height at its edge and dives from
 * there: cut finer, that edge stood 8 to 10 cm out of the road above (the footbridge OSM31738550 22 m from its end,
 * Hoogoorddreef 3562-6365 6 m, 2026-12-24).
 */
export function calmZones(decks: Parameters<typeof nearDryDecks>[0]): CalmZones | null {
  const road = nearDryDecks(decks), walk = onDryDecks(decks), square = nearDryDecks(decks, DRY_END_SQUARE_M);
  return road && walk && square ? { road, walk, square } : null;
}
export interface CalmZones { road: (x: number, y: number) => boolean; walk: (x: number, y: number) => boolean; square: (x: number, y: number) => boolean }
/** A way deck of either kind (over water, or dry). */
export const isWayDeckFamily = (f: string): boolean => f === 'way-deck' || f === DRY_WAY_DECK;

/**
 * Does a bridge way cross a railway track at grade under it (lane rails-uncover 2026-11-10, feedback bd03c59a "this all
 * looks very broken height / rails": the Radarweg bridge over the rail trench west of Sloterdijk, OSM 489140283 and
 * its three neighbours, drew no deck, so the street ran down the trench walls to the tracks and tore). Bridgeing a
 * track is what the bridge is for, so such a way gets the dry way deck (bridgeGaps step 3) even while step 3 is off for
 * the rest of the city (the bus station slivers, the IJtunnel trench). `tracks`: the non-bridge rail ways' polylines.
 * A way along a track (an angle under RAIL_CROSS_MIN_DEG) is not crossing it.
 */
export const RAIL_CROSS_MIN_DEG = 20;
/** A deck station within its half-width plus this of a track passes over it (trackHoldStation). */
export const TRACK_HOLD_REACH_M = 2;
/** The hold runs this far past the last track toward the void end (the bed's shoulder and the clearance's edge). */
export const TRACK_HOLD_MARGIN_M = 4;

/**
 * DeckProfile.voidHold: the station, on the void end's side, past the last station that passes over a track (within
 * its half-width plus TRACK_HOLD_REACH_M of one), plus TRACK_HOLD_MARGIN_M, clamped to the profile. Null when no
 * station passes over a track.
 */
export function trackHoldStation(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'halfWidth'>, tracks: readonly (readonly Vec2[])[], voidAtStart: boolean): number | null {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < p.x.length; i++) {
    const x = p.x[i], y = p.y[i], r = p.halfWidth[i] + TRACK_HOLD_REACH_M;
    let over = false;
    for (const t of tracks) {
      for (let j = 0; j + 1 < t.length && !over; j++) {
        const [ax, ay] = t[j], [bx, by] = t[j + 1];
        if (Math.min(ax, bx) > x + r || Math.max(ax, bx) < x - r || Math.min(ay, by) > y + r || Math.max(ay, by) < y - r) continue;
        const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1e-12, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
        over = Math.hypot(ax + dx * u - x, ay + dy * u - y) <= r;
      }
      if (over) break;
    }
    if (over) { lo = Math.min(lo, p.s[i]); hi = Math.max(hi, p.s[i]); }
  }
  if (lo > hi) return null;
  const s0 = p.s[0], s1 = p.s[p.s.length - 1];
  return voidAtStart ? Math.max(s0, lo - TRACK_HOLD_MARGIN_M) : Math.min(s1, hi + TRACK_HOLD_MARGIN_M);
}

/** Two void ends this close meet (joinVoidEnds). */
export const VOID_JOIN_M = 3;

/**
 * DeckProfile.voidJoinZ: void ends (DeckProfile.voidEnds) within VOID_JOIN_M of one another form a group; each member
 * takes the highest solid-end level in its group (`ground` at the members' other ends). Returns the decks joined.
 */
export function joinVoidEnds(decks: readonly DeckProfile[], ground: (x: number, y: number) => number): number {
  const ends = decks.filter(p => p.voidEnds && p.voidEnds[0] !== p.voidEnds[1]).map(p => {
    const n = p.x.length - 1, v = p.voidEnds![0] ? 0 : n, o = v === 0 ? n : 0;
    return { p, at: [p.x[v], p.y[v]] as Vec2, solid: ground(p.x[o], p.y[o]) };
  });
  const group = ends.map((_, i) => i), root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  for (let i = 0; i < ends.length; i++) for (let j = i + 1; j < ends.length; j++)
    if (Math.hypot(ends[i].at[0] - ends[j].at[0], ends[i].at[1] - ends[j].at[1]) <= VOID_JOIN_M) group[root(i)] = root(j);
  const size = new Map<number, number>(), top = new Map<number, number>();
  for (let i = 0; i < ends.length; i++) { const r = root(i); size.set(r, (size.get(r) ?? 0) + 1); top.set(r, Math.max(top.get(r) ?? -Infinity, ends[i].solid)); }
  let joined = 0;
  for (let i = 0; i < ends.length; i++) { const r = root(i); if (size.get(r)! > 1) { ends[i].p.voidJoinZ = top.get(r)!; joined++; } }
  return joined;
}

export function crossesTrack(points: readonly Vec2[], tracks: readonly (readonly Vec2[])[]): boolean {
  const minSin = Math.sin(RAIL_CROSS_MIN_DEG * Math.PI / 180);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (const [x, y] of points) { bx0 = Math.min(bx0, x); by0 = Math.min(by0, y); bx1 = Math.max(bx1, x); by1 = Math.max(by1, y); }
  for (const t of tracks) for (let j = 0; j + 1 < t.length; j++) {
    // By index: every road near a railway asks this of every piece of track, a few hundred thousand pairs a cell.
    const cx = t[j][0], cy = t[j][1], dx = t[j + 1][0], dy = t[j + 1][1];
    if (Math.max(cx, dx) < bx0 || Math.min(cx, dx) > bx1 || Math.max(cy, dy) < by0 || Math.min(cy, dy) > by1) continue;
    for (let i = 0; i + 1 < points.length; i++) {
      const ax = points[i][0], ay = points[i][1], ex = points[i + 1][0], ey = points[i + 1][1];
      const ux = ex - ax, uy = ey - ay, vx = dx - cx, vy = dy - cy, den = ux * vy - uy * vx;
      const lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      if (!lu || !lv || Math.abs(den) < minSin * lu * lv) continue;
      const s = ((cx - ax) * vy - (cy - ay) * vx) / den, r = ((cx - ax) * uy - (cy - ay) * ux) / den;
      if (s >= 0 && s <= 1 && r >= 0 && r <= 1) return true;
    }
  }
  return false;
}

/**
 * A rail deck's span runs on over the relief's holes at its ends (lane rails-uncover): the elevation model is
 * interpolated under the Radarweg abutments, 0.8-1.7 m under the road for a few metres past the survey's deck polygon,
 * so the street dipped into a pothole at each end of the bridge. From each span end outward, while the ground lies more
 * than RAIL_DECK_HOLE_M under the chord the deck lies on (the profile's first to last station), the span takes the
 * station. Mutates `p.deck`; returns the metres added.
 */
export const RAIL_DECK_HOLE_M = 0.3;
export function runOverEndHoles(p: DeckProfile, ground: (x: number, y: number) => number): number {
  const n = p.s.length - 1, len = p.s[n] - p.s[0];
  if (!(len > 0)) return 0;
  const z0 = ground(p.x[0], p.y[0]), z1 = ground(p.x[n], p.y[n]), chord = (i: number) => z0 + (z1 - z0) * (p.s[i] - p.s[0]) / len;
  const low = (i: number) => ground(p.x[i], p.y[i]) < chord(i) - RAIL_DECK_HOLE_M;
  const before = p.deck[1] - p.deck[0];
  let i0 = p.s.findIndex(s => s >= p.deck[0]);
  while (i0 > 1 && low(i0 - 1)) i0--;
  let i1 = n - [...p.s].reverse().findIndex(s => s <= p.deck[1]);
  while (i1 < n - 1 && low(i1 + 1)) i1++;
  p.deck = [Math.min(p.deck[0], p.s[i0]), Math.max(p.deck[1], p.s[i1])];
  return p.deck[1] - p.deck[0] - before;
}
