/**
 * Living rooms behind the big street windows of homes: a pilot, off by default (David 2026-12-25: "have you thought about
 * domestic interiors, especially for big first floor windows?").
 *
 * The rooms are drawn by the glass itself. The facade shader already knows where on a pane a pixel is and which way the
 * rider looks through it (look/glassReflect.ts `cityGlassView`); here that ray goes on into a furnished room: floor, back
 * wall, a bookcase or pictures, a window on the garden side, a sofa, a table under a hanging lamp, plants on the sill. No
 * triangles, no textures, no worker job and no memory: only arithmetic on the pixels of near, wide, uncovered panes.
 *
 * Every room is invented: its furniture and colours are picked by a hash of the wall it is behind, and nothing is read from
 * a photo of anyone's home. One house is one room, so its windows look into the same furniture from different sides.
 *
 * Flag `?homeRooms=1` (global `__canalRecallHomeRooms`, env HOME_ROOMS). Off: the shader text is as before, byte for byte.
 */
type FlagGlobals = { __canalRecallHomeRooms?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export function homeRoomsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals, q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('homeRooms'); if (v !== null && v !== '') return v !== '0'; }
    if (search === undefined && typeof g.__canalRecallHomeRooms === 'boolean') return g.__canalRecallHomeRooms;
    return search === undefined && g.process?.env?.HOME_ROOMS === '1';
  } catch { return false; }
}
/** Read once per page: the shader text and its cache key have to agree. */
export const HOME_ROOMS = homeRoomsOn();

/**
 * Which panes open: at least `paneM` wide (fading in over `paneFadeM`), and at least `px` pixels wide on screen (fading in
 * over `pxFade`), so far windows keep the plain glass and cost nothing. `reflMin` is what the pane mirrors
 * head on and `reflGain` its rise as it turns away: less than the plain glass (glassReflect.ts), which has nothing to show.
 */
export const HOME_ROOM = { paneM: 0.75, paneFadeM: 0.1, px: 18, pxFade: 26, reflMin: 0.05, reflGain: 1.4, periodM: 4.8, depthM: [3.8, 5.2] } as const;

const f = (v: number) => v.toFixed(4);

/** Globals the chunk's glass block fills in before it calls cityGlassView: metres along the house's wall, half the pane's height. */
export const HOME_ROOM_DECLS = /* glsl */ `
float cityHomeX = 0.0, cityHomeHalfH = 0.0;`;
/** ...from the same derivatives as the pane (cityLook.ts glassViewEmissive): cityMu metres per facade u, cityPV per v. */
export const HOME_ROOM_SET = `
    cityHomeX = vFacUv.x * cityMu; cityHomeHalfH = cityGlassOff.w * length(cityPV);`;

/**
 * `cityHomeRoom(x, y, halfH, ray, house)`: the room's colour (linear) for the pixel x metres along the wall and y metres
 * from the pane's middle, `ray` = (along the wall, up, into the room), `house` the house's hash, `mpp` metres per pixel.
 */
export const HOME_ROOM_GLSL = /* glsl */ `
float homeHash(float a, float b) { return fract(sin(a * 91.17 + b * 47.53) * 43758.5453); }
vec3 homePick(float h, vec3 a, vec3 b, vec3 c, vec3 d) { return h < 0.25 ? a : h < 0.5 ? b : h < 0.75 ? c : d; }
/** Nearest hit of a box (centre c, half size s) before t; shades its top light, its front mid and its sides dark. */
bool homeBox(vec3 ro, vec3 rd, vec3 c, vec3 s, inout float t, out float shade) {
  vec3 inv = 1.0 / rd, m = (c - ro) * inv, k = abs(inv) * s, a = m - k, b = m + k;
  float n = max(max(a.x, a.y), a.z), e = min(min(b.x, b.y), b.z);
  shade = 1.0;
  if (n > e || n < 0.0 || n >= t) return false;
  t = n;
  vec3 p = abs(ro + rd * n - c) / s;
  shade = a.y >= n ? (rd.y < 0.0 ? 1.18 : 0.5) : a.x >= n ? 0.72 : 1.0;
  // A soft darker edge, so cushions and tops read as separate things.
  vec2 q = a.y >= n ? p.xz : a.x >= n ? p.yz : p.xy;
  shade *= 1.0 - 0.22 * smoothstep(0.86, 1.0, max(q.x, q.y));
  return true;
}
vec3 cityHomeRoom(float x, float y, float halfH, vec3 rd, float house, float mpp) {
  float sill = halfH > 0.95 ? 0.42 : 0.72, H = 2.0 * halfH + sill + 0.34;
  float D = mix(${f(HOME_ROOM.depthM[0])}, ${f(HOME_ROOM.depthM[1])}, homeHash(house, 1.0));
  vec3 ro = vec3(x, y + halfH + sill, 0.0);
  rd = vec3(abs(rd.x) < 1e-3 ? 1e-3 : rd.x, abs(rd.y) < 1e-3 ? 1e-3 : rd.y, max(rd.z, 0.08));
  vec3 wall = homePick(homeHash(house, 2.0), vec3(0.82, 0.76, 0.64), vec3(0.52, 0.66, 0.52), vec3(0.80, 0.50, 0.34), vec3(0.36, 0.54, 0.68));
  vec3 cloth = homePick(homeHash(house, 3.0), vec3(0.07, 0.30, 0.34), vec3(0.62, 0.20, 0.08), vec3(0.46, 0.42, 0.35), vec3(0.64, 0.40, 0.06));
  vec3 wood = homePick(homeHash(house, 4.0), vec3(0.42, 0.26, 0.14), vec3(0.54, 0.38, 0.22), vec3(0.30, 0.18, 0.10), vec3(0.60, 0.46, 0.30));
  // Floor, ceiling and back wall.
  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - ro.y) / rd.y : -ro.y / rd.y, t = min(tz, ty);
  vec3 p = ro + rd * t, c;
  float cell = floor(p.x / ${f(HOME_ROOM.periodM)}), u = p.x - cell * ${f(HOME_ROOM.periodM)}, kind = homeHash(house, cell + 9.0);
  float aa = max(mpp, 0.002) * (1.2 + 0.25 * t);
  if (tz <= ty) {
    c = wall * (0.78 + 0.22 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));
    c = mix(vec3(0.80, 0.78, 0.74), c, smoothstep(0.11, 0.11 + aa, p.y));
    // The garden side: a tall white-framed window, brighter than anything else in the room.
    vec2 g = abs(vec2(u - 3.75, p.y - 1.28)) - vec2(0.62, 1.12);
    float gd = max(g.x, g.y);
    if (gd < 0.09) {
      float bar = min(abs(u - 3.75), abs(p.y - 1.75));
      vec3 garden = mix(vec3(0.30, 0.44, 0.20), vec3(0.86, 0.93, 0.98), smoothstep(1.0, 1.9, p.y + 0.22 * sin(u * 7.0 + house * 30.0)));
      c = mix(garden * 1.25, vec3(0.86, 0.85, 0.81), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.03, 0.03 + aa, bar)));
    } else if (kind < 0.55) {
      // A bookcase: shelves of upright spines.
      vec2 b = vec2(u - 0.35, p.y - 0.1);
      float top = min(H - 0.5, 2.3);
      if (b.x > 0.0 && b.x < 2.3 && b.y > 0.0 && b.y < top) {
        vec2 s = vec2(b.x / 0.767, b.y / 0.36), i = floor(s), q = fract(s);
        float book = floor(b.x / 0.052), h = homeHash(book + i.y * 57.0, house), tall = 0.55 + 0.32 * homeHash(book, i.y + 3.0);
        vec3 spine = homePick(homeHash(h, 5.0), vec3(0.56, 0.16, 0.12), vec3(0.14, 0.28, 0.42), vec3(0.74, 0.62, 0.36), vec3(0.74, 0.72, 0.66)) * (0.7 + 0.5 * h);
        c = q.y < tall && homeHash(i.x + 5.0, i.y + house * 9.0) > 0.14 ? spine : wood * 0.32;
        c = mix(c, vec3(0.33, 0.24, 0.17), smoothstep(0.02, 0.10, aa) * 0.7);
        if (q.x < 0.05 || q.x > 0.95 || q.y < 0.08) c = wood * 1.1;
      }
    } else {
      // Two pictures over the sofa, one large, one small.
      vec2 a1 = abs(vec2(u - 1.25, p.y - 1.62)) - vec2(0.52, 0.38), a2 = abs(vec2(u - 2.25, p.y - 1.70)) - vec2(0.24, 0.31);
      float d1 = max(a1.x, a1.y), d2 = max(a2.x, a2.y), d = min(d1, d2);
      if (d < 0.04) {
        float w = sin(u * 5.0 + kind * 40.0) * 0.16 + p.y - 1.6;
        vec3 art = d1 < d2 ? mix(cloth * 1.3, vec3(0.86, 0.74, 0.50), smoothstep(-0.05, 0.05, w)) : mix(vec3(0.82, 0.80, 0.74), vec3(0.70, 0.26, 0.16), smoothstep(0.15, 0.13, length(vec2(u - 2.25, p.y - 1.7))));
        c = mix(art, vec3(0.13, 0.10, 0.08), smoothstep(-aa, 0.0, d));
      }
    }
  } else if (rd.y > 0.0) {
    // Ceiling, with beams in half the houses.
    c = vec3(0.80, 0.78, 0.73);
    if (homeHash(house, 6.0) < 0.5) c = mix(c, wood * 0.9, smoothstep(0.32, 0.32 + aa, abs(fract(p.x / 1.1) - 0.5)));
  } else {
    float board = floor(p.x / 0.16);
    c = wood * (0.86 + 0.28 * homeHash(board, house));
    vec2 r = abs(vec2(u - 1.7, p.z - 2.25)) - vec2(1.35, 0.85);
    if (max(r.x, r.y) < 0.0) c = mix(cloth, vec3(0.74, 0.69, 0.60), max(r.x, r.y) > -0.12 ? 0.25 : 0.72);
  }
  // The furniture of the stretch of wall the ray crosses at the sofa's depth.
  float at = floor((ro.x + rd.x * 2.4 / rd.z) / ${f(HOME_ROOM.periodM)});
  vec3 o = vec3(ro.x - at * ${f(HOME_ROOM.periodM)}, ro.yz);
  float flip = homeHash(house, at + 20.0), sh, glow = 0.0;
  // A sofa along the back, its seat, back, arms and two cushions.
  float sx = 1.7, sd = D - 0.75;
  if (homeBox(o, rd, vec3(sx, 0.27, sd), vec3(1.0, 0.17, 0.42), t, sh)) c = cloth * sh;
  if (homeBox(o, rd, vec3(sx, 0.58, sd + 0.34), vec3(1.0, 0.30, 0.11), t, sh)) c = cloth * 0.92 * sh;
  if (homeBox(o, rd, vec3(sx - 1.06, 0.38, sd), vec3(0.10, 0.27, 0.44), t, sh)) c = cloth * 0.86 * sh;
  if (homeBox(o, rd, vec3(sx + 1.06, 0.38, sd), vec3(0.10, 0.27, 0.44), t, sh)) c = cloth * 0.86 * sh;
  if (homeBox(o, rd, vec3(sx - 0.55 + 0.5 * flip, 0.60, sd + 0.16), vec3(0.21, 0.17, 0.07), t, sh)) c = vec3(0.78, 0.60, 0.26) * sh;
  // A dining table near the window with two chairs, under a hanging lamp.
  float tx = 3.35, tzc = 1.35;
  if (homeBox(o, rd, vec3(tx, 0.74, tzc), vec3(0.72, 0.03, 0.42), t, sh)) c = wood * 1.35 * sh;
  if (homeBox(o, rd, vec3(tx - 0.62, 0.36, tzc), vec3(0.035, 0.36, 0.34), t, sh)) c = wood * 0.8 * sh;
  if (homeBox(o, rd, vec3(tx + 0.62, 0.36, tzc), vec3(0.035, 0.36, 0.34), t, sh)) c = wood * 0.8 * sh;
  if (homeBox(o, rd, vec3(tx - 0.3, 0.66, tzc + 0.62), vec3(0.20, 0.24, 0.025), t, sh)) c = vec3(0.12, 0.11, 0.10) * sh;
  if (homeBox(o, rd, vec3(tx + 0.3, 0.66, tzc + 0.62), vec3(0.20, 0.24, 0.025), t, sh)) c = vec3(0.12, 0.11, 0.10) * sh;
  float tl = tzc / rd.z;
  if (tl < t) {
    vec2 l = (o + rd * tl).xy - vec2(tx, min(H - 0.55, 1.75));
    float dome = max(length(l * vec2(1.0, 1.25)) - 0.23, -l.y - 0.02);
    if (dome < 0.0 && l.y > -0.02) { c = homePick(flip, vec3(0.80, 0.34, 0.10), vec3(0.12, 0.13, 0.13), vec3(0.84, 0.80, 0.70), vec3(0.16, 0.36, 0.32)) * (0.7 + 1.2 * max(l.y, 0.0)); t = tl; }
    else if (abs(l.x) < 0.012 && l.y > 0.0) { c = vec3(0.10); t = tl; }
    else if (length(l + vec2(0.0, 0.03)) < 0.075) { c = vec3(1.25, 1.02, 0.66); t = tl; glow = 1.0; }
  }
  // Lamp light on what stands near the table, daylight fading into the depth.
  vec3 hp = o + rd * t;
  float day = mix(1.0, 0.50, smoothstep(0.0, D, hp.z));
  float lamp = 0.5 / (0.6 + dot(hp - vec3(tx, 1.5, tzc), hp - vec3(tx, 1.5, tzc)));
  c *= glow > 0.5 ? vec3(1.0) : day * vec3(0.66, 0.66, 0.67) + lamp * vec3(0.95, 0.72, 0.42);
  // Plants on the window sill, in front of everything.
  float ts = 0.16 / rd.z, sxp = ro.x + rd.x * ts, pc = floor(sxp / 0.62), ph = homeHash(pc, house + 2.0);
  if (ph < 0.42 && ts < t) {
    vec2 q = vec2(sxp - (pc + 0.5) * 0.62, ro.y + rd.y * ts - sill);
    // Six blades fanned out of the pot.
    float leaf = 1.0, tone = 0.0;
    for (int i = 0; i < 6; i++) {
      float k = (float(i) - 2.5) * 0.36 + 0.3 * (ph - 0.2), l = 0.30 - 0.03 * abs(float(i) - 2.5) + 0.05 * sin(ph * 60.0 + float(i) * 2.3);
      vec2 d = vec2(sin(k), cos(k)), v = q - vec2(0.0, 0.13);
      float m = dot(v, d) / l, w = abs(dot(v, vec2(d.y, -d.x))) - 0.045 * sin(3.14159 * clamp(m, 0.0, 1.0));
      if (m > 0.0 && m < 1.0 && w < leaf) { leaf = w; tone = 0.3 + 0.7 * fract(float(i) * 0.618) * m; }
    }
    if (q.y > 0.0 && q.y < 0.15 && abs(q.x) < 0.065 + 0.15 * q.y) c = homePick(ph / 0.42, vec3(0.56, 0.26, 0.14), vec3(0.72, 0.70, 0.65), vec3(0.16, 0.30, 0.44), vec3(0.60, 0.46, 0.20)) * 0.62;
    else if (leaf < 0.0) c = mix(vec3(0.03, 0.13, 0.04), vec3(0.17, 0.40, 0.09), tone) * 0.85;
  }
  return c;
}`;

/**
 * In cityGlassView, after the plain room and before the coverings: near, wide street panes look into the living room, past
 * a half-lowered blind or drawn-back curtains where the window has them. A net curtain would only grey the room, so a pane
 * that opens takes none. The ribbon windows (muntin 5) are offices'.
 */
export const homeRoomView = (P: { kindsPlain: readonly number[]; kindsMuntin: readonly number[] }): string => /* glsl */ `
  float homeK = ground > 0.5 && (muntin < 4.5 || muntin > 5.5)
    ? smoothstep(${f(HOME_ROOM.paneM)}, ${f(HOME_ROOM.paneM + HOME_ROOM.paneFadeM)}, paneM) * smoothstep(${f(HOME_ROOM.px)}, ${f(HOME_ROOM.px + HOME_ROOM.pxFade)}, px) : 0.0;
  if (homeK > 0.0) {
    roomC = mix(roomC, cityHomeRoom(cityHomeX, qa.y * cityHomeHalfH, cityHomeHalfH, vec3(gvX, gvY, gvZ), house, qa.w), homeK);
    R = mix(R, min(0.92, ${f(HOME_ROOM.reflMin)} + ${f(HOME_ROOM.reflGain)} * pow(1.0 - nv, 5.0)), homeK);
    float homeKind = fract(hash * 5.31);
    vec2 homeNet = muntin > 0.5 ? vec2(${f(P.kindsMuntin[0])}, ${f(P.kindsMuntin[1])}) : vec2(${f(P.kindsPlain[0])}, ${f(P.kindsPlain[1])});
    if (homeK > 0.5 && homeKind >= homeNet.x && homeKind < homeNet.y) s = 1.0;
  }`;
