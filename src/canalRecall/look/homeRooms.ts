/**
 * Living rooms behind the big street windows of homes (David 2026-12-25: "have you thought about domestic
 * interiors, especially for big first floor windows?"; "Hanging light fixtures inside. Dining tables. Couches. TVs.").
 * Rooms are shuffled and judged on a page of their own: scripts/home-rooms/build.ts.
 *
 * The rooms are drawn by the glass itself. The facade shader already knows where on a pane a pixel is and which way the
 * rider looks through it (look/glassReflect.ts `cityGlassView`); here that ray goes on into a furnished room: a sitting
 * room, TV room, dining room, kitchen or study, with a window on the garden side and plants on the sill. No
 * triangles and no worker job: only arithmetic on the pixels of near, wide, uncovered panes, and one small sheet of
 * pictures for the walls (look/homeArt.ts).
 *
 * Every room is invented: its furniture and colours are picked by a hash of the wall it is behind, and nothing is read from
 * a photo of anyone's home. One house is one room, so its windows look into the same furniture from different sides.
 *
 * On by default; `?homeRooms=0` (global `__canalRecallHomeRooms`, env HOME_ROOMS=0) leaves the shader text as it was before.
 */
import { HOME_ART_GLSL } from './homeArt.ts';
import { TIME, type TimeLook } from './timeOfDay.ts';
import { HOME_GOLD_GLSL, HOME_GRAND_GLSL, HOME_GRAND_PARTS_GLSL } from './homeGrand.ts';
import { HOME_MORE_GLSL, HOME_THINGS_GLSL } from './homeMore.ts';

type FlagGlobals = { __canalRecallHomeRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export function homeRoomsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals, q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('homeRooms'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallHomeRooms === 'boolean') return g.__canalRecallHomeRooms;
    return !(search === undefined && g.process?.env?.HOME_ROOMS === '0');
  } catch { return true; }
}
/** Read once per page, so one page never holds both shader texts under one program key. */
export const HOME_ROOMS = homeRoomsOn();

/**
 * Which panes open: at least `paneM` wide (fading in over `paneFadeM`), and at least `px` pixels wide on screen (fading in
 * over `pxFade`), so far windows keep the plain glass and cost nothing. `shut` of the houses keep their street blinds down.
 * `light` holds the room under the daylight of the wall it is behind. `reflMin` is what the pane mirrors
 * head on and `reflGain` its rise as it turns away: less than the plain glass (glassReflect.ts), which has nothing to show.
 */
export const HOME_ROOM = { paneM: 0.75, paneFadeM: 0.1, px: 18, pxFade: 26, reflMin: 0.05, reflGain: 1.4, roomM: 6.4, sideM: 0.8, depthM: [3.8, 5.2], shut: 0.14, light: 0.72 } as const;

/** What a grand room (look/homeGrand.ts) adds to the ordinary one, in metres, and the share of those houses that leave their panes uncovered: the rooms bring curtains of their own on the garden side. */
export const GRAND_ROOM = { riseM: 0.4, deepM: 0.6, open: 0.75 } as const;

const f = (v: number) => v.toFixed(4);

/**
 * Buildings nobody lives in (offices, schools, halls) say so in the low two bits of their walls' accent colour, which
 * nothing else reads: at most 3 / 255 a channel, no new vertex data, and the compiled cells stay as they are. One accent
 * in 64 carries the mark by chance; such a home keeps its plain glass.
 */
export const NO_HOME_MARK = [1, 2, 3] as const;
export const markNoHome = (rgb: readonly [number, number, number]): [number, number, number] =>
  rgb.map((v, i) => (Math.max(0, Math.min(255, Math.round(v))) & ~3) + NO_HOME_MARK[i]) as [number, number, number];
export const marksNoHome = (rgb: readonly number[]): boolean => NO_HOME_MARK.every((m, i) => (Math.round(rgb[i]) & 3) === m);
/** A home with a grand room (look/homeGrand.ts, chosen by look/grandHomes.ts) carries another mark in the same bits. */
export const GRAND_MARK = [2, 3, 1] as const;
export const markGrand = (rgb: readonly [number, number, number]): [number, number, number] =>
  rgb.map((v, i) => (Math.max(0, Math.min(255, Math.round(v))) & ~3) + GRAND_MARK[i]) as [number, number, number];
export const marksGrand = (rgb: readonly number[]): boolean => GRAND_MARK.every((m, i) => (Math.round(rgb[i]) & 3) === m);

/** Globals the chunk's glass block fills in before it calls cityGlassView: metres along the house's wall, half the pane's height. */
export const HOME_ROOM_DECLS = /* glsl */ `
float cityHomeX = 0.0, cityHomeHalfH = 0.0, cityNoHome = 0.0, cityGrand = 0.0;`;
/** ...from the same derivatives as the pane (cityLook.ts glassViewEmissive): cityMu metres per facade u, cityPV per v. */
export const HOME_ROOM_SET = `
    cityHomeX = vFacUv.x * cityMu; cityHomeHalfH = cityGlassOff.w * length(cityPV);
    vec3 cityMark = mod(floor(vAccent * 255.0 + 0.5), 4.0);
    cityNoHome = distance(cityMark, vec3(${NO_HOME_MARK.map(v => `${v}.0`).join(', ')})) < 0.5 ? 1.0 : 0.0;
    cityGrand = distance(cityMark, vec3(${GRAND_MARK.map(v => `${v}.0`).join(', ')})) < 0.5 ? 1.0 : 0.0;`;

/** What a room can be: names for the preview page (scripts/home-rooms), in the order of the shader's numbers. */
export const HOME_TASTE = {
  kind: ['Sitting room', 'TV room', 'Dining room', 'Kitchen', 'Study', 'Sofa and dining table', 'Playroom', 'Painter\'s room', 'Room full of plants', 'Bike workshop'],
  wall: ['Cream', 'Sage', 'Terracotta', 'Blue', 'White', 'Dark green'],
  cloth: ['Teal', 'Rust', 'Oatmeal', 'Mustard', 'Navy', 'Pink'],
  wood: ['Walnut', 'Oak', 'Dark', 'Pale'],
  lamp: ['Dome', 'Paper globe', 'Cone', 'Drum', 'Bare bulbs'],
  back: ['Bookcase', 'Pictures'],
  left: ['Nothing', 'Tall clock', 'Reading lamp', 'Wood stove', 'Guitar'],
  right: ['Nothing', 'Dog in its basket', 'Aquarium', 'Record player', 'Big plant'],
} as const;
/** Homes per hundred with each kind of room at the street, in the order of HOME_TASTE.kind: a guess, not a count. */
export const HOME_KIND_SHARE = [20, 15, 16, 12, 7, 14, 5, 3, 5, 3] as const;
/** What can stand on the sill, in the order of the shader's numbers (look/homeMore.ts homeSillThing); plants come from HOME_ROOM_GLSL itself. */
export const HOME_SILL = ['Plants', 'Cat', 'Tulips', 'Little canal houses', 'Model ship', 'Candles'] as const;
const kindSteps = HOME_KIND_SHARE.reduce<number[]>((a, v) => [...a, (a.at(-1) ?? 0) + v / 100], []).slice(0, -1);

/**
 * `cityHomeRoom(x, y, halfH, ray, house, mpp)`: the room's colour (linear) for the pixel x metres along the wall and y
 * metres from the pane's middle, `ray` = (along the wall, up, into the room), `house` the house's hash, `mpp` metres per
 * pixel. `homeTasteOf` picks the room from the hash; `homeDraw` draws a picked room, for the preview page too.
 */
export const HOME_ROOM_GLSL = /* glsl */ `
struct HomeTaste { float kind, wall, cloth, wood, lamp, back, left, right; };
float homeHash(float a, float b) { return fract(sin(a * 91.17 + b * 47.53) * 43758.5453); }${HOME_ART_GLSL}
vec3 homePick(float h, vec3 a, vec3 b, vec3 c, vec3 d) { return h < 0.25 ? a : h < 0.5 ? b : h < 0.75 ? c : d; }
vec3 homePal(float i, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, vec3 g) { return i < 0.5 ? a : i < 1.5 ? b : i < 2.5 ? c : i < 3.5 ? d : i < 4.5 ? e : g; }
/** One colour scheme a house; the kind of room and its back wall change along a long front. */
HomeTaste homeTasteOf(float house, float at) {
  float k = homeHash(house, at + 9.0);
  return HomeTaste(${kindSteps.map((v, i) => `k < ${f(v)} ? ${i}.0 : `).join('')}${kindSteps.length}.0,
    floor(homeHash(house, 2.0) * 6.0), floor(homeHash(house, 3.0) * 6.0), floor(homeHash(house, 4.0) * 4.0), floor(homeHash(house, 5.0) * 5.0), floor(homeHash(house, at + 31.0) * 2.0),
    floor(homeHash(house, at + 61.0) * 5.0), floor(homeHash(house, at + 71.0) * 5.0));
}
// Every call below is written out again by the graphics card's compiler, so what a hit needs only once (the edges of a box,
// a painting, a chair) is noted here and done once, by homeDraw.
vec3 homeInv, homeHitB, homeHitS; float homeHitT;
/** A box (centre b, half size s) of colour k, if it is nearer than t. homeEdge shades it. */
bool homeBox(vec3 o, vec3 rd, vec3 b, vec3 s, vec3 k, inout float t, inout vec3 c) {
  vec3 m = (b - o) * homeInv, h = abs(homeInv) * s, lo = m - h, hi = m + h;
  float n = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z);
  if (n > e || n < 0.0 || n >= t) return false;
  t = homeHitT = n; homeHitB = b; homeHitS = s; c = k;
  return true;
}
/** The box that is seen: top light, front mid, sides dark, edges softly darker. */
float homeEdge(vec3 o, vec3 rd, float t) {
  vec3 lo = (homeHitB - o) * homeInv - abs(homeInv) * homeHitS, p = abs(o + rd * t - homeHitB) / homeHitS;
  bool top = lo.y >= max(lo.x, lo.z), side = !top && lo.x >= lo.z;
  vec2 q = top ? p.xz : side ? p.yz : p.xy;
  return (top ? (rd.y < 0.0 ? 1.18 : 0.5) : side ? 0.72 : 1.0) * (1.0 - 0.22 * smoothstep(0.86, 1.0, max(q.x, q.y)));
}
/** The painting on the spot that is seen: number, point and half size, footprint, how much of it shows. */
vec2 homePicQ, homePicM, homePicF; float homePicI, homePicT, homePicW;
void homeHang(float i, vec2 q, vec2 m, vec2 foot, float t, float w) { homePicI = i; homePicQ = q; homePicM = m; homePicF = foot; homePicT = t; homePicW = w; }
/** Seats and flowers of a room, drawn in one loop: (x, z, half width, sort), sort 0 a sofa, 1 one with its back to the street, 2 a chair, 3 one with its back to the street, 4 a round-backed armchair. */
int homeSeats, homeVases; vec4 homeSeatAt[6], homeVaseAt[4]; vec3 homeSeatK[6], homeSeatL[6], homeVaseK[4], homeVaseL[4];
void homeSeat(float x, float z, float w, float sort, vec3 k, vec3 l) { homeSeatAt[homeSeats] = vec4(x, z, w, sort); homeSeatK[homeSeats] = k; homeSeatL[homeSeats++] = l; }
void homeVase(vec3 at, vec3 vase, vec3 k, float size) { homeVaseAt[homeVases] = vec4(at, size); homeVaseK[homeVases] = vase; homeVaseL[homeVases++] = k; }
/** A pair of legs at x = lx +- w, h high, on the plane z. */
void homeLegs(vec3 o, vec3 rd, float lx, float z, float w, float h, vec3 k, inout float t, inout vec3 c) {
  float tp = (z - o.z) / rd.z; vec2 p = (o + rd * tp).xy;
  if (tp > 0.0 && tp < t && p.y > 0.0 && p.y < h && abs(abs(p.x - lx) - w) < 0.026) { t = tp; c = k; }
}
/** A chair: seat, legs and a slatted back on its far (side 1) or near (side -1) edge. */
void homeChair(vec3 o, vec3 rd, float x, float z, float side, vec3 k, inout float t, inout vec3 c) {
  homeBox(o, rd, vec3(x, 0.45, z), vec3(0.21, 0.025, 0.20), k * 1.15, t, c);
  float tp = (z + side * 0.2 - o.z) / rd.z; vec2 p = (o + rd * tp).xy; p.x = abs(p.x - x);
  if (tp > 0.0 && tp < t && p.x < 0.21 && p.y > 0.0 && p.y < 0.90 && (p.x > 0.175 || p.y > 0.80 || (p.y > 0.60 && p.y < 0.68))) { t = tp; c = k * 0.9; }
  homeLegs(o, rd, x, z - side * 0.18, 0.185, 0.44, k * 0.8, t, c);
}
/** A sofa w half wide whose back is on its far (side 1) or near (side -1) edge, with two cushions. */
void homeSofa(vec3 o, vec3 rd, float x, float z, float w, float side, vec3 k, vec3 pillow, inout float t, inout vec3 c) {
  if (homeBox(o, rd, vec3(x, 0.29, z), vec3(w, 0.16, 0.42), k, t, c) && abs(o.x + rd.x * t - x) < 0.012) c *= 0.55;
  if (homeBox(o, rd, vec3(x, 0.58, z + side * 0.34), vec3(w, 0.28, 0.11), k * 0.92, t, c) && abs(o.x + rd.x * t - x) < 0.012) c *= 0.55;
  homeBox(o, rd, vec3(x - w - 0.08, 0.36, z), vec3(0.10, 0.25, 0.44), k * 0.86, t, c);
  homeBox(o, rd, vec3(x + w + 0.08, 0.36, z), vec3(0.10, 0.25, 0.44), k * 0.86, t, c);
  if (side > 0.0) {
    homeBox(o, rd, vec3(x - w + 0.28, 0.61, z + 0.16), vec3(0.20, 0.17, 0.07), pillow, t, c);
    homeBox(o, rd, vec3(x + w - 0.36, 0.59, z + 0.13), vec3(0.18, 0.15, 0.07), mix(pillow, vec3(0.8), 0.6), t, c);
  }
}
/** A hanging lamp: its flex from the ceiling and one of five shades around y = ly. */
void homeLamp(vec3 o, vec3 rd, vec3 at, float style, vec3 k, float size, inout float t, inout vec3 c, inout float glow) {
  float tp = (at.z - o.z) / rd.z; if (tp >= t) return;
  vec2 l = ((o + rd * tp).xy - at.xy) / size, a = vec2(abs(l.x), l.y);
  vec3 warm = vec3(1.25, 1.02, 0.66);
  float g = -1.0; vec3 s = k * (0.7 + 1.2 * clamp(l.y, 0.0, 0.3));
  if (style < 0.5) { if (length(l * vec2(1.0, 1.25)) < 0.23 && l.y > -0.02) g = 0.0; else if (length(l + vec2(0.0, 0.03)) < 0.075) g = 1.0; }
  else if (style < 1.5) { if (length(l) < 0.27) { g = 1.0; warm = vec3(1.02, 0.93, 0.76) * (0.86 + 0.14 * step(0.18, fract(l.y * 14.0))) * (1.0 - 0.9 * dot(l, l)); } }
  else if (style < 2.5) { if (l.y > -0.02 && l.y < 0.26 && a.x < 0.24 - 0.80 * l.y) g = 0.0; else if (length(l + vec2(0.0, 0.02)) < 0.06) g = 1.0; }
  else if (style < 3.5) { if (a.x < 0.27 && abs(l.y) < 0.12) { g = 1.0; warm = mix(vec3(1.05, 0.88, 0.60), k * 1.1, 0.45) * (1.0 - 0.8 * a.x * a.x); } }
  else { float i = clamp(floor(l.x / 0.17 + 0.5), -1.0, 1.0); vec2 b = l - vec2(i * 0.17, 0.10 * i * i - 0.04); if (length(b) < 0.055) g = 1.0; else if (abs(b.x) < 0.010 && b.y > 0.0) { g = 0.0; s = vec3(0.08); } }
  if (g < 0.0 && a.x < 0.012 && l.y > 0.0) { g = 0.0; s = vec3(0.08); }
  if (g >= 0.0) { t = tp; c = g > 0.5 ? warm : s; glow = g; }
}
/** A television on the plane of its front, switched on: a pitch, a landscape or the news. */
void homeTv(vec3 o, vec3 rd, vec3 at, vec2 s, float show, inout float t, inout vec3 c, inout float glow) {
  homeBox(o, rd, at + vec3(0.0, 0.0, 0.03), vec3(s, 0.025), vec3(0.03), t, c);
  float tp = (at.z - o.z) / rd.z; vec2 p = ((o + rd * tp).xy - at.xy) / (s - 0.018);
  if (tp >= t || max(abs(p.x), abs(p.y)) > 1.0) return;
  t = tp; glow = 1.0;
  if (show < 0.34) { c = vec3(0.13, 0.42, 0.12) * (0.9 + 0.2 * step(0.5, fract(p.x * 3.0 + p.y * 0.6))); if (abs(length(p * vec2(1.7, 1.0)) - 0.42) < 0.03 || abs(p.x) < 0.012) c = vec3(0.8); if (p.y > 0.72) c = vec3(0.40, 0.44, 0.52); }
  else if (show < 0.67) c = mix(vec3(0.10, 0.26, 0.16), mix(vec3(0.95, 0.62, 0.34), vec3(0.24, 0.42, 0.72), clamp(p.y, 0.0, 1.0)), smoothstep(-0.02, 0.02, p.y + 0.15 - 0.16 * sin(p.x * 3.1 + show * 20.0)));
  else { c = mix(vec3(0.08, 0.20, 0.46), vec3(0.20, 0.42, 0.72), p.y * 0.5 + 0.5); if (length((p - vec2(-0.25, 0.22)) * vec2(1.6, 1.0)) < 0.26) c = vec3(0.72, 0.48, 0.34); else if (p.y < -0.05 && abs(p.x + 0.25) < 0.34) c = vec3(0.12, 0.12, 0.16); if (p.y < -0.62) c = vec3(0.74, 0.12, 0.10); }
}
/** A bookcase 2.3 wide from b = (0, 0) up to top: shelves of upright spines. */
void homeBooks(vec2 b, float top, float seed, vec3 wood, float aa, inout vec3 c) {
  if (b.x < 0.0 || b.x > 2.3 || b.y < 0.0 || b.y > top) return;
  vec2 s = vec2(b.x / 0.767, b.y / 0.36), i = floor(s), q = fract(s);
  float book = floor(b.x / 0.052), h = homeHash(book + i.y * 57.0, seed), tall = 0.55 + 0.32 * homeHash(book, i.y + 3.0);
  vec3 spine = homePick(homeHash(h, 5.0), vec3(0.56, 0.16, 0.12), vec3(0.14, 0.28, 0.42), vec3(0.74, 0.62, 0.36), vec3(0.74, 0.72, 0.66)) * (0.7 + 0.5 * h);
  c = q.y < tall && homeHash(i.x + 5.0, i.y + seed * 9.0) > 0.14 ? spine : wood * 0.32;
  c = mix(c, vec3(0.33, 0.24, 0.17), smoothstep(0.02, 0.10, aa) * 0.7);
  if (q.x < 0.05 || q.x > 0.95 || q.y < 0.08) c = wood * 1.1;
}
${HOME_GOLD_GLSL}${HOME_THINGS_GLSL}${HOME_GRAND_PARTS_GLSL}${HOME_MORE_GLSL}
void homeRoomDraw(vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp, inout float t, inout vec3 c, inout float glow, out vec3 wood, out vec3 cloth, out vec3 lit) {
  vec3 wall = homePal(T.wall, vec3(0.82, 0.76, 0.64), vec3(0.52, 0.66, 0.52), vec3(0.80, 0.50, 0.34), vec3(0.36, 0.54, 0.68), vec3(0.86, 0.85, 0.82), vec3(0.16, 0.32, 0.26));
  cloth = homePal(T.cloth, vec3(0.07, 0.30, 0.34), vec3(0.62, 0.20, 0.08), vec3(0.62, 0.56, 0.46), vec3(0.68, 0.43, 0.07), vec3(0.09, 0.15, 0.32), vec3(0.72, 0.36, 0.36));
  vec3 pillow = homePal(T.cloth, vec3(0.78, 0.60, 0.26), vec3(0.84, 0.76, 0.60), vec3(0.60, 0.24, 0.14), vec3(0.12, 0.28, 0.34), vec3(0.80, 0.42, 0.20), vec3(0.24, 0.36, 0.30));
  wood = homePal(T.wood, vec3(0.42, 0.26, 0.14), vec3(0.56, 0.40, 0.23), vec3(0.28, 0.17, 0.10), vec3(0.66, 0.53, 0.37), vec3(0.5), vec3(0.5));
  vec3 shade = homePal(floor(homeHash(seed, 8.0) * 5.0), vec3(0.80, 0.34, 0.10), vec3(0.12, 0.13, 0.13), vec3(0.84, 0.80, 0.70), vec3(0.16, 0.36, 0.32), vec3(0.76, 0.60, 0.16), vec3(0.5));
  vec3 dark = vec3(0.12, 0.11, 0.10);
  bool sofaAtBack = T.kind < 0.5 || (T.kind > 4.5 && T.kind < 5.5), tv = T.kind > 0.5 && T.kind < 1.5, dining = T.kind > 1.5 && T.kind < 2.5, kitchen = T.kind > 2.5 && T.kind < 3.5, study = T.kind > 3.5 && T.kind < 4.5;
  // Floor, ceiling, side walls and back wall.
  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - o.y) / rd.y : -o.y / rd.y, tx = ((rd.x > 0.0 ? ${f(HOME_ROOM.roomM - HOME_ROOM.sideM)} : ${f(-HOME_ROOM.sideM)}) - o.x) / rd.x; t = min(min(tz, ty), tx);
  vec3 p = o + rd * t; vec2 bk = vec2(-1.0); bool side = tx <= t;
  float u = p.x, aa = max(mpp, 0.002) * (1.2 + 0.25 * t), seed1 = seed;
  if (side) {
    // The side walls, which a passing rider sees most of: the door to the hall in one, books or two pictures on the other.
    c = wall * (0.66 + 0.16 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));
    c = mix(vec3(0.66, 0.64, 0.61), c, smoothstep(0.11, 0.11 + aa, p.y));
    if ((rd.x > 0.0) == (homeHash(seed, 7.0) < 0.5)) {
      vec2 q = vec2(abs(p.z - 2.6), p.y), a = abs(p.zy - vec2(1.35, 1.62)) - vec2(0.30, 0.40);
      if (q.x < 0.53 && q.y < 2.13) c = q.x > 0.44 || q.y > 2.04 ? vec3(0.74, 0.72, 0.68) : vec3(0.62, 0.60, 0.56) * (max(abs(q.x - 0.22) - 0.15, abs(abs(q.y - 1.02) - 0.48) - 0.38) < 0.0 && q.x > 0.05 ? 0.86 : 1.0);
      else if (max(a.x, a.y) < 0.0) {
        c = max(a.x, a.y) > -0.03 ? dark : mix(cloth * 0.9, pillow, smoothstep(-0.02, 0.02, sin(p.z * 7.0 + seed * 20.0) * 0.12 + p.y - 1.55));
        homeHang(homePortrait(seed, 4.0), (p.zy - vec2(1.35, 1.62)) / vec2(0.27, 0.37), vec2(0.54, 0.74), vec2(aa / max(abs(rd.x), 0.05), aa), t, step(max(a.x, a.y), -0.03));
      }
    } else if (T.back > 0.5 || tv || kitchen) { bk = vec2(p.z - 1.0, p.y - 0.1); seed1 += 0.5; }
    else {
      float k = floor(p.z / 0.95); vec2 b = vec2(fract(p.z / 0.95) * 0.95 - 0.475, p.y - 1.62), a = abs(b) - vec2(0.27, 0.36);
      if (k > 0.5 && k < 3.5 && max(a.x, a.y) < 0.0) { homeHang(homePortrait(seed, k), b / vec2(0.18, 0.27), vec2(0.36, 0.54), vec2(aa / max(abs(rd.x), 0.05), aa), t, step(max(a.x, a.y), -0.09)); c = max(a.x, a.y) > -0.03 ? dark : max(a.x, a.y) > -0.09 ? vec3(0.66, 0.65, 0.62)
        : homePick(homeHash(k, seed), cloth, pillow, vec3(0.62, 0.26, 0.14), vec3(0.16, 0.30, 0.42)) * (0.75 + 0.4 * step(0.0, sin(p.z * 6.0 + k) * 0.15 + p.y - 1.6)); }
    }
  } else if (tz <= ty) {
    c = wall * (0.78 + 0.22 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));
    c = mix(vec3(0.80, 0.78, 0.74), c, smoothstep(0.11, 0.11 + aa, p.y));
    // The garden side: a tall white-framed window, over the worktop in a kitchen, brighter than anything else in the room.
    vec2 g0 = kitchen ? vec2(2.95, 1.58) : vec2(3.75, 1.28), g = abs(vec2(u, p.y) - g0) - (kitchen ? vec2(0.55, 0.48) : vec2(0.62, 1.12));
    float gd = max(g.x, g.y);
    if (gd < 0.09) {
      float bar = min(abs(u - g0.x), kitchen ? 1.0 : abs(p.y - 1.75));
      vec3 garden = mix(vec3(0.30, 0.44, 0.20), vec3(0.86, 0.93, 0.98), smoothstep(1.0, 1.9, p.y + 0.22 * sin(u * 7.0 + seed * 30.0)));
      c = mix(garden * ${TIME ? f(1.25 * TIME.ambient * TIME.ambient) : '1.25'}, vec3(0.86, 0.85, 0.81), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.03, 0.03 + aa, bar)));
    } else if (homeArtReady > 0.5 && !kitchen && max(abs(u - 4.95) - 0.33, abs(p.y - 1.62) - 0.44) < 0.03) {
      // A picture on the bare stretch past the garden window, whatever hangs or stands on the other side of it.
      vec2 q = vec2(u - 4.95, p.y - 1.62), a = abs(q) - vec2(0.33, 0.44);
      c = dark; homeHang(homePortrait(seed, 5.0), q / vec2(0.33, 0.44), vec2(0.66, 0.88), vec2(aa), t, 1.0 - smoothstep(-aa, 0.0, max(a.x, a.y)));
    } else if (kitchen) {
      // Tiles between the worktop and the cupboards.
      if (u > 0.2 && u < 4.4 && p.y > 0.9 && p.y < 1.5) { vec2 q = abs(fract(vec2(u / 0.15 + 0.5 * floor(p.y / 0.075), p.y / 0.075)) - 0.5); c = mix(mix(cloth, vec3(0.80), 0.55), vec3(0.62), smoothstep(0.44, 0.5, max(q.x, q.y)) * (1.0 - smoothstep(0.01, 0.05, aa))); }
    } else if ((T.back < 0.5 && !tv && T.kind < 5.5) || study) {
      bk = vec2(u - 0.35, p.y - 0.1);
    } else if (!tv && T.kind < 7.5) {
      // Two pictures, one large, one small.
      vec2 m1 = homeArtReady > 0.5 ? vec2(0.62, 0.453) : vec2(0.52, 0.38), a1 = abs(vec2(u - 1.25, p.y - 1.62)) - m1, a2 = abs(vec2(u - 2.25, p.y - 1.70)) - vec2(0.24, 0.31);
      float d1 = max(a1.x, a1.y), d2 = max(a2.x, a2.y), d = min(d1, d2);
      if (d < 0.04) {
        float w = sin(u * 5.0 + seed * 40.0) * 0.16 + p.y - 1.6;
        vec3 art = d1 < d2 ? mix(cloth * 1.3, vec3(0.86, 0.74, 0.50), smoothstep(-0.05, 0.05, w)) : mix(vec3(0.82, 0.80, 0.74), vec3(0.70, 0.26, 0.16), smoothstep(0.15, 0.13, length(vec2(u - 2.25, p.y - 1.7))));
        if (homeArtReady > 0.5 && d < 0.0) {
          bool big = d1 < d2; vec2 m = big ? m1 : vec2(0.24, 0.31); art = dark;
          homeHang(big ? homeLandscape(seed, 0.0) : homePortrait(seed, 0.0), (big ? vec2(u - 1.25, p.y - 1.62) : vec2(u - 2.25, p.y - 1.70)) / m, 2.0 * m, vec2(aa), t, 1.0 - smoothstep(-aa, 0.0, d));
        }
        c = mix(art, dark, smoothstep(-aa, 0.0, d));
      }
    }
  } else if (rd.y > 0.0) {
    // Ceiling, with beams in half the houses.
    c = vec3(0.80, 0.78, 0.73);
    if (homeHash(seed, 6.0) < 0.5) c = mix(c, wood * 0.9, smoothstep(0.32, 0.32 + aa, abs(fract(p.x / 1.1) - 0.5)));
  } else if (kitchen) {
    vec2 q = floor(p.xz / 0.45); c = mod(q.x + q.y, 2.0) < 0.5 ? vec3(0.66, 0.63, 0.57) : vec3(0.30, 0.31, 0.31);
  } else {
    c = wood * (0.86 + 0.28 * homeHash(floor(p.x / 0.16), seed));
    vec2 rs = dining ? vec2(1.7, 0.95) : vec2(1.35, 0.85), r = abs(vec2(u - (dining ? 2.2 : study ? 3.2 : 1.7), p.z - (dining ? 1.75 : study ? 1.9 : D - 1.75))) - rs;
    float e = max(r.x, r.y);
    if (e < 0.0) c = e > -0.12 ? mix(pillow, vec3(0.74, 0.69, 0.60), 0.35) : mix(cloth, vec3(0.74, 0.69, 0.60), 0.55 + 0.17 * step(0.5, fract(p.z * 3.0)));
  }
  if (bk.x > -0.5) { homeBooks(bk, min(H - 0.5, side ? 2.0 : 2.3), seed1, wood, aa, c); if (side) c *= 0.8; }
  // The lamp or lamps hang over (lit.x, lit.z).
  lit = vec3(1.7, min(H - 0.55, 1.85), D - 1.7);
  if (sofaAtBack) {
    homeSeat(1.7, D - 0.75, 1.0, 0.0, cloth, pillow);
    if (T.kind < 0.5) {
      // Coffee table with a book and a bowl, an armchair by the window, a reading lamp.
      homeBox(o, rd, vec3(1.7, 0.36, D - 1.85), vec3(0.55, 0.03, 0.30), wood * 1.35, t, c);
      homeLegs(o, rd, 1.7, D - 2.08, 0.48, 0.34, dark, t, c);
      homeBox(o, rd, vec3(1.5, 0.41, D - 1.85), vec3(0.14, 0.02, 0.10), pillow, t, c);
      homeSeat(3.65, D - 1.5, 0.30, 0.0, pillow * 0.9, cloth);
    } else {
      lit = vec3(3.35, min(H - 0.55, 1.75), 1.35);
      homeBox(o, rd, vec3(3.35, 0.74, 1.35), vec3(0.72, 0.03, 0.42), wood * 1.35, t, c);
      homeLegs(o, rd, 3.35, 1.0, 0.62, 0.72, wood * 0.8, t, c);
      homeSeat(3.02, 1.95, 0.0, 2.0, dark, vec3(0.0)); homeSeat(3.68, 1.95, 0.0, 2.0, dark, vec3(0.0));
    }
  } else if (tv) {
    // The television on a low cabinet, watched from a sofa with its back to the street.
    homeBox(o, rd, vec3(1.7, 0.26, D - 0.24), vec3(1.05, 0.22, 0.22), wood * 1.2, t, c);
    homeTv(o, rd, vec3(1.7, 1.02, D - 0.22), vec2(0.72, 0.42), homeHash(seed, 12.0), t, c, glow);
    if (homeBox(o, rd, vec3(0.42, 0.62, D - 0.28), vec3(0.13, 0.16, 0.13), vec3(0.72, 0.70, 0.65), t, c)) glow = 0.0;
    float t0 = t; homeSeat(1.7, 1.55, 1.0, 1.0, cloth, pillow);
    homeBox(o, rd, vec3(3.75, 0.42, D - 1.0), vec3(0.24, 0.02, 0.24), wood * 1.3, t, c); homeLegs(o, rd, 3.75, D - 1.1, 0.18, 0.4, dark, t, c);
    if (t < t0) glow = 0.0;
  } else if (dining) {
    // A long table for six, under the lamps, a sideboard with a vase along the back.
    lit = vec3(2.2, min(H - 0.55, 1.75), 1.75);
    homeBox(o, rd, vec3(1.75, 0.42, D - 0.24), vec3(0.95, 0.38, 0.22), wood * 1.1, t, c);
    homeBox(o, rd, vec3(1.15, 0.94, D - 0.24), vec3(0.09, 0.14, 0.09), pillow, t, c);
    homeBox(o, rd, vec3(2.2, 0.74, 1.75), vec3(1.15, 0.03, 0.45), wood * 1.4, t, c);
    homeLegs(o, rd, 2.2, 1.40, 1.05, 0.72, wood * 0.85, t, c); homeLegs(o, rd, 2.2, 2.10, 1.05, 0.72, wood * 0.75, t, c);
    homeBox(o, rd, vec3(2.05, 0.85, 1.75), vec3(0.07, 0.09, 0.07), cloth, t, c);
    homeBox(o, rd, vec3(2.55, 0.80, 1.70), vec3(0.15, 0.035, 0.12), vec3(0.78, 0.74, 0.66), t, c);
    vec3 ck = homeHash(seed, 14.0) < 0.5 ? dark : cloth * 0.9;
    for (int i = 0; i < 3; i++) { float x = 1.45 + 0.75 * float(i); homeSeat(x, 2.40, 0.0, 2.0, ck, vec3(0.0)); homeSeat(x + 0.04, 1.08, 0.0, 3.0, ck, vec3(0.0)); }
  } else if (kitchen) {
    // (The door lines stand 2 cm off the cabinets' ends, where they would flicker over a whole side.)
    // Cupboards and worktop along the back, an island with stools under the lamps.
    lit = vec3(2.2, min(H - 0.55, 1.80), 1.75);
    vec3 door = mix(cloth, vec3(0.80, 0.79, 0.75), homeHash(seed, 15.0) < 0.5 ? 0.12 : 0.88);
    if (homeBox(o, rd, vec3(2.3, 0.44, D - 0.31), vec3(2.1, 0.44, 0.30), door, t, c)) { vec3 h = o + rd * t; if (fract((h.x - 0.18) / 0.6) < 0.025) c *= 0.55; else if (abs(h.y - 0.74) < 0.012 && abs(fract((h.x - 0.2) / 0.6) - 0.5) < 0.22) c = dark; }
    homeBox(o, rd, vec3(2.3, 0.90, D - 0.32), vec3(2.12, 0.02, 0.33), wood * 1.4, t, c);
    if (homeBox(o, rd, vec3(1.55, 1.82, D - 0.18), vec3(0.75, 0.32, 0.17), door, t, c) && fract((o.x + rd.x * t - 0.78) / 0.5) < 0.03) c *= 0.55;
    if (homeBox(o, rd, vec3(0.45, 1.0, D - 0.34), vec3(0.32, 1.0, 0.33), vec3(0.66, 0.68, 0.69), t, c) && abs(o.y + rd.y * t - 1.25) < 0.012) c *= 0.4;
    homeBox(o, rd, vec3(1.35, 1.02, D - 0.32), vec3(0.11, 0.09, 0.11), dark, t, c);
    homeBox(o, rd, vec3(3.9, 1.05, D - 0.28), vec3(0.06, 0.13, 0.06), pillow, t, c);
    homeBox(o, rd, vec3(2.2, 0.44, 1.85), vec3(0.95, 0.44, 0.32), door * 0.92, t, c);
    homeBox(o, rd, vec3(2.2, 0.90, 1.80), vec3(1.05, 0.025, 0.42), wood * 1.45, t, c);
    homeBox(o, rd, vec3(1.75, 0.97, 1.80), vec3(0.17, 0.045, 0.13), pillow, t, c);
    for (int i = 0; i < 3; i++) { float x = 1.5 + 0.7 * float(i); homeBox(o, rd, vec3(x, 0.66, 1.18), vec3(0.17, 0.025, 0.17), wood * 1.1, t, c); homeLegs(o, rd, x, 1.06, 0.13, 0.64, dark, t, c); }
  } else if (T.kind > 5.5) {
    homeMoreRoom(o, rd, H, D, T.kind, seed, wall, cloth, pillow, wood, t, c);
  } else {
    // A desk against the wall with a screen, a chair pulled up to it, and an armchair to read in.
    lit = vec3(2.2, min(H - 0.55, 1.85), 1.9);
    homeBox(o, rd, vec3(1.6, 0.73, D - 0.95), vec3(0.85, 0.025, 0.36), wood * 1.4, t, c);
    homeLegs(o, rd, 1.6, D - 1.25, 0.78, 0.71, dark, t, c);
    homeTv(o, rd, vec3(1.45, 1.06, D - 0.85), vec2(0.34, 0.20), 0.5, t, c, glow);
    float t0 = t;
    homeBox(o, rd, vec3(1.45, 0.80, D - 0.83), vec3(0.04, 0.06, 0.04), dark, t, c);
    homeBox(o, rd, vec3(2.15, 0.80, D - 0.95), vec3(0.13, 0.05, 0.10), pillow, t, c);
    homeSeat(1.5, D - 1.55, 0.0, 3.0, dark, vec3(0.0));
    homeSeat(3.6, D - 1.3, 0.32, 0.0, cloth, pillow);
    if (t < t0) glow = 0.0;
  }
  // Two or three lamps in a row over a long table, or one large one; elsewhere a second one at the other end, so a window near either side wall has one in view.
  bool row = dining || kitchen, one = row && T.lamp > 0.5 && T.lamp < 1.5; int n = one ? 1 : row ? 3 : 2;
  for (int i = 0; i < n; i++) homeLamp(o, rd, one || (!row && i == 0) ? lit : row ? lit + vec3((float(i) - 1.0) * 0.95, 0.0, 0.0) : vec3(4.8 - lit.x, lit.y, D - 1.5), T.lamp, shade, one ? 1.35 : row ? 0.78 : i == 0 ? 1.15 : 0.95, t, c, glow);
}
${HOME_GRAND_GLSL}
/** The room T as the ray sees it: walls and furniture by homeRoomDraw or homeGrandDraw, then what both have in common. */
vec3 homeDraw(float grand, vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp) {
  float t, glow = 0.0; vec3 c = vec3(0.0), wood, cloth, lit;
  homeInv = 1.0 / rd; homeHitT = homePicT = -1.0; homePicW = 0.0; homeSeats = homeVases = 0;
  if (grand > 0.5) homeGrandDraw(o, rd, H, D, T, seed, mpp, t, c, glow, wood, cloth, lit);
  else homeRoomDraw(o, rd, H, D, T, seed, mpp, t, c, glow, wood, cloth, lit);
  float t0 = t;
  for (int i = 0; i < homeSeats; i++) {
    vec4 q = homeSeatAt[i]; vec3 k = homeSeatK[i];
    if (q.w < 1.5) homeSofa(o, rd, q.x, q.y, q.z, q.w < 0.5 ? 1.0 : -1.0, k, homeSeatL[i], t, c);
    else if (q.w < 3.5) homeChair(o, rd, q.x, q.y, q.w < 2.5 ? 1.0 : -1.0, k, t, c);
    else homeFauteuil(o, rd, q.x, q.y, k, t, c);
  }
  for (int i = 0; i < homeVases; i++) homeBouquet(o, rd, homeVaseAt[i].xyz, homeVaseK[i], homeVaseL[i], homeVaseAt[i].w, t, c);
  if (t < t0) glow = 0.0;
  homeLeft(o, rd, D, H, T.left, wood, cloth, t, c, glow);
  homeRight(o, rd, D, T.right, seed, wood, cloth, t, c, glow);
  if (t == homeHitT) c *= homeEdge(o, rd, t);
  if (t == homePicT && homeArtReady > 0.5) c = mix(c, homePicture(homePicI, homePicQ, homePicM, homePicF), homePicW);
  // Lamp light on what stands near it, daylight fading into the depth.
  vec3 hp = o + rd * t, hl = hp - lit + vec3(0.0, 0.2, 0.0); bool g = grand > 0.5;
  c *= glow > 0.5 ? vec3(1.0) : mix(1.0, g ? 0.62 : 0.50, smoothstep(0.0, D, hp.z)) * (g ? vec3(0.78, 0.77, 0.75) : vec3(0.66, 0.66, 0.67)) + (g ? 0.60 : 0.5) / (0.6 + dot(hl, hl)) * (g ? vec3(0.95, 0.74, 0.46) : vec3(0.95, 0.72, 0.42));
  return c;
}
/** Plants on the window sill, in front of everything. */
vec3 homeSill(vec3 c, vec3 ro, vec3 rd, float sill, float house, float pick) {
  float ts = 0.16 / rd.z, sxp = ro.x + rd.x * ts, pc = floor(sxp / 0.62), ph = homeHash(pc, house + 2.0);
  vec2 q = vec2(sxp - (pc + 0.5) * 0.62, ro.y + rd.y * ts - sill);
  // Pick puts one thing on the middle stretch (the preview page); in the game (-1) about one stretch in seven has something else than a plant.
  if (pick > 0.5) { if (pc == 3.0) return homeSillThing(c, q, pick, homeHash(pc, house + 5.0)); }
  else if (pick < -0.5 && ph >= 0.30 && ph < 0.44) return homeSillThing(c, q, 1.0 + floor(homeHash(pc, house + 4.0) * 5.0), homeHash(pc, house + 5.0));
  if (ph >= 0.30) return c;
  // Six blades fanned out of the pot.
  float leaf = 1.0, tone = 0.0;
  for (int i = 0; i < 6; i++) {
    float k = (float(i) - 2.5) * 0.36 + 0.3 * (ph - 0.2), l = 0.30 - 0.03 * abs(float(i) - 2.5) + 0.05 * sin(ph * 60.0 + float(i) * 2.3);
    vec2 d = vec2(sin(k), cos(k)), v = q - vec2(0.0, 0.13);
    float m = dot(v, d) / l, w = abs(dot(v, vec2(d.y, -d.x))) - 0.045 * sin(3.14159 * clamp(m, 0.0, 1.0));
    if (m > 0.0 && m < 1.0 && w < leaf) { leaf = w; tone = 0.3 + 0.7 * fract(float(i) * 0.618) * m; }
  }
  if (q.y > 0.0 && q.y < 0.15 && abs(q.x) < 0.065 + 0.15 * q.y) return homePick(ph / 0.30, vec3(0.56, 0.26, 0.14), vec3(0.72, 0.70, 0.65), vec3(0.16, 0.30, 0.44), vec3(0.60, 0.46, 0.20)) * 0.62;
  return leaf < 0.0 ? mix(vec3(0.03, 0.13, 0.04), vec3(0.17, 0.40, 0.09), tone) * 0.85 : c;
}
vec3 homeRay(vec3 rd) { return vec3(abs(rd.x) < 1e-3 ? 1e-3 : rd.x, abs(rd.y) < 1e-3 ? 1e-3 : rd.y, max(rd.z, 0.08)); }
vec3 cityHomeRoom(float x, float y, float halfH, vec3 rd, float house, float mpp, float grand) {
  float sill = halfH > 0.95 ? 0.42 : 0.72, H = 2.0 * halfH + sill + 0.34, D = mix(${f(HOME_ROOM.depthM[0])}, ${f(HOME_ROOM.depthM[1])}, homeHash(house, 1.0));
  vec3 ro = vec3(x, y + halfH + sill, 0.0); rd = homeRay(rd);
  // The room behind this stretch of the front: most houses are one room wide.
  float at = floor(ro.x / ${f(HOME_ROOM.roomM)});
  vec3 o = vec3(ro.x - at * ${f(HOME_ROOM.roomM)} - ${f(HOME_ROOM.sideM)}, ro.yz), r = rd;
  // Half the rooms are the other way round.
  if (homeHash(house, at + 50.0) < 0.5) { o.x = ${f(HOME_ROOM.roomM - 2 * HOME_ROOM.sideM)} - o.x; r.x = -r.x; }
  // A grand room is ${GRAND_ROOM.riseM} m higher and ${GRAND_ROOM.deepM} m deeper than the ordinary one behind the same window.
  bool g = grand > 0.5;
  vec3 c = homeDraw(grand, o, r, g ? H + ${f(GRAND_ROOM.riseM)} : H, g ? D + ${f(GRAND_ROOM.deepM)} : D, homeTasteOf(house, at), fract(house + at * 0.37), mpp);
  return homeSill(c, ro, rd, sill, house, -1.0);
}`;

/**
 * In cityGlassView, after the plain room and before the coverings: near, wide street panes look into the living room, past
 * a half-lowered blind or drawn-back curtains where the window has them. A net curtain would only grey the room, so a pane
 * that opens takes none. The ribbon windows (muntin 5) are offices'.
 */
export const homeRoomView = (P: { kindsPlain: readonly number[]; kindsMuntin: readonly number[] }, time: TimeLook | null = null): string => /* glsl */ `
  float homeK = ground > 0.5 && cityNoHome < 0.5 && (muntin < 4.5 || muntin > 5.5)
    ? smoothstep(${f(HOME_ROOM.paneM)}, ${f(HOME_ROOM.paneM + HOME_ROOM.paneFadeM)}, paneM) * smoothstep(${f(HOME_ROOM.px)}, ${f(HOME_ROOM.px + HOME_ROOM.pxFade)}, px) : 0.0;
  if (homeK > 0.0) {
    float homeY = qa.y * cityHomeHalfH;
    vec3 homeC = homeHash(house, 40.0) < ${f(HOME_ROOM.shut)}
      ? vec3(0.60, 0.57, 0.51) * (1.0 - 0.10 * (1.0 - smoothstep(0.1, 0.2, fract(homeY / 0.05))) * (1.0 - smoothstep(0.008, 0.025, qa.w)))
      : cityHomeRoom(cityHomeX, homeY, cityHomeHalfH, vec3(gvX, gvY, gvZ), house, qa.w, cityGrand);
    roomC = mix(roomC, homeC * ${f(HOME_ROOM.light)}${time ? ` * mix(vec3(${f(time.ambient)}), vec3(${time.room.map(f).join(', ')}), cityLampOn)` : ''}, homeK);
    R = mix(R, min(0.92, ${f(HOME_ROOM.reflMin)} + ${f(HOME_ROOM.reflGain)} * pow(1.0 - nv, 5.0)), homeK);
    float homeKind = fract(hash * 5.31);
    vec2 homeNet = muntin > 0.5 ? vec2(${f(P.kindsMuntin[0])}, ${f(P.kindsMuntin[1])}) : vec2(${f(P.kindsPlain[0])}, ${f(P.kindsPlain[1])});
    if (homeK > 0.5 && homeKind >= homeNet.x && homeKind < homeNet.y) s = 1.0;
    if (homeK > 0.5 && cityGrand > 0.5 && homeHash(house, 41.0) < ${f(GRAND_ROOM.open)}) s = 1.0;
  }`;

/** A blind in front of an open room is rolled up into the top quarter of the pane, clear of the lamps. */
export const HOME_BLIND_UP = /* glsl */ `
#ifndef CITY_SLOT
      hem = mix(hem, max(hem, 0.45 + 0.4 * e), homeK);
#endif`;
