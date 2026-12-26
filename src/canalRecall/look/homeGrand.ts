/**
 * Grand living rooms for the costly neighbourhoods (David 2026-12-25: "we should also have some fancy ones for the fancy
 * neighborhoods"): panelled walls and a stucco ceiling, a chandelier, pointed parquet, gilt frames, and a salon with a marble
 * fireplace, a music room, a dining room, a marble kitchen, a library or a designer lounge. As invented as the ordinary
 * rooms (look/homeRooms.ts), drawn by the same ray with the same parts, for the homes that look/grandHomes.ts picks.
 */

/** Names for the preview page, in the order of the shader's numbers: as many of each as HOME_TASTE has. */
export const GRAND_TASTE = {
  kind: ['Salon with fireplace', 'Music room', 'Grand dining room', 'Marble kitchen', 'Library', 'Designer lounge', 'Winter garden', 'Billiard room', 'Sculpture gallery', 'Bar'],
  wall: ['Ivory', 'Powder blue', 'Bottle green', 'Aubergine', 'Pink plaster', 'Ink blue'],
  cloth: ['Emerald', 'Sapphire', 'Burgundy', 'Gold', 'Blush', 'Ivory'],
  wood: ['Walnut', 'Oak', 'Dark', 'Pale'],
  lamp: ['Crystal chandelier', 'Brass chandelier', 'Gold ring', 'Glass globes', 'Silk drum'],
  back: ['Paintings', 'Bookcase'],
  left: ['Nothing', 'Tall clock', 'Reading lamp', 'Wood stove', 'Guitar'],
  right: ['Nothing', 'Dog in its basket', 'Aquarium', 'Record player', 'Big plant'],
} as const;

export const HOME_GOLD_GLSL = /* glsl */ `
const vec3 HOME_GOLD = vec3(0.78, 0.55, 0.20);`;
/** The parts of a grand room, which the rooms of look/homeMore.ts use too. */
export const HOME_GRAND_PARTS_GLSL = /* glsl */ `
/** Wall panels: skirting, a dado with its rail, tall mouldings above it and a cornice under the ceiling. */
void homePanels(vec2 p, float H, vec3 wall, float aa, inout vec3 c) {
  float k = 1.0 - smoothstep(0.012, 0.05, aa), w = 0.011 + 0.5 * aa;
  vec2 a = abs(vec2((fract(p.x / 0.8) - 0.5) * 0.8, p.y - 0.55)) - vec2(0.31, 0.23), b = abs(vec2((fract(p.x / 1.6) - 0.5) * 1.6, p.y - 0.5 * (H + 0.72))) - vec2(0.68, 0.5 * H - 0.70);
  float d = p.y < 0.94 ? max(a.x, a.y) : max(b.x, b.y);
  if (p.y < 0.94) c *= 0.93;
  c = mix(c, c * 1.22 + 0.03, k * (1.0 - smoothstep(w, w + aa, abs(d))));
  c = mix(c, c * 0.72, k * (1.0 - smoothstep(w, w + aa, abs(d + 0.022))));
  if (abs(p.y - 0.96) < 0.028) c = mix(wall, vec3(0.86), 0.45);
  if (p.y < 0.17) c = mix(wall, vec3(0.84), 0.7) * (p.y > 0.15 ? 1.1 : 0.95);
  float t = H - p.y; if (t < 0.20) c = vec3(0.86, 0.84, 0.79) * (t < 0.05 ? 1.0 : t < 0.10 ? 0.82 : t < 0.16 ? 0.96 : 0.74);
}
/** Picture i in a gilt frame, m its half size, q from its middle. */
void homeGilt(vec2 q, vec2 m, float i, vec2 foot, vec3 a, vec3 b, inout vec3 c) {
  vec2 e = abs(q) - m; float d = max(e.x, e.y);
  if (d > 0.07) { if (d < 0.10 && q.y < 0.0) c *= 0.8; return; }
  if (d > 0.0) c = HOME_GOLD * (d > 0.05 ? 0.75 : d > 0.02 ? 1.15 : 0.6);
  else c = homeArtReady > 0.5 ? homePicture(i, q / m, 2.0 * m, foot) : mix(a, b, smoothstep(-0.02, 0.02, q.y + 0.1 * sin(q.x * 6.0 + i)));
}
vec3 homeMarble(vec2 p, vec3 k) {
  float v = abs(sin(p.x * 3.1 + p.y * 4.3 + 1.3 * sin(p.y * 5.0 + p.x * 2.0) + 0.5 * sin(p.x * 13.0)));
  return k * (0.80 + 0.20 * smoothstep(0.0, 0.16, v));
}
/** One of five grand lamps, middle at \`at\`; brass, crystal and candle light. */
void homeChandelier(vec3 o, vec3 rd, vec3 at, float style, vec3 k, float size, inout float t, inout vec3 c, inout float glow) {
  float tp = (at.z - o.z) / rd.z; if (tp >= t) return;
  vec2 l = ((o + rd * tp).xy - at.xy) / size, a = vec2(abs(l.x), l.y);
  if (a.x > 0.62 || l.y < -0.5) return;
  vec3 warm = vec3(1.25, 1.06, 0.72), s = HOME_GOLD; float g = -1.0;
  if (style < 0.5) {
    // Crystal: three tiers of drops on gilt hoops, a row of candles on the widest.
    float w = l.y > 0.13 ? 0.20 - 0.5 * (l.y - 0.13) : l.y > -0.08 ? 0.46 - 0.5 * abs(l.y + 0.02) : 0.34 * sqrt(max(0.0, 1.0 - pow((l.y + 0.08) / -0.26, 2.0)));
    if (a.x < w && l.y > -0.34 && l.y < 0.34) {
      vec2 q = l / vec2(0.042, 0.055), i = floor(q), f = fract(q) - 0.5; float h = homeHash(i.x + 3.0, i.y + 7.0);
      g = 1.0; c = c; s = vec3(1.0);
      warm = mix(vec3(0.62, 0.60, 0.56), vec3(1.30, 1.22, 1.02), h * h * step(length(f), 0.42) + 0.25);
    }
    if ((abs(l.y + 0.06) < 0.014 && a.x < 0.46) || (abs(l.y - 0.13) < 0.012 && a.x < 0.21)) { g = 0.0; s = HOME_GOLD * 1.2; }
    vec2 b = vec2(fract(l.x / 0.15 + 0.5) - 0.5, l.y); b.x *= 0.15;
    if (a.x < 0.50 && l.y > -0.05 && l.y < 0.17) { if (length(vec2(b.x, (b.y - 0.13) * 0.55)) < 0.020) { g = 1.0; warm = vec3(1.4, 1.2, 0.8); } }
  } else if (style < 1.5) {
    // The Dutch brass one: a ball under a turned stem, curved arms with a candle on each.
    if (length(l + vec2(0.0, 0.22)) < 0.10) { g = 0.0; s = HOME_GOLD * (0.7 + 6.0 * max(0.0, 0.07 - length(l + vec2(0.03, 0.18)))); }
    else if (a.x < 0.026 + 0.022 * abs(sin(l.y * 24.0)) && l.y > -0.2 && l.y < 0.25) g = 0.0;
    for (int i = 0; i < 3; i++) {
      float r = 0.20 + 0.15 * float(i), x = a.x / r, y = -0.10 - 0.12 * sin(3.1416 * min(x, 1.0)) + 0.10 * x * x;
      if (x < 1.0 && abs(l.y - y) < 0.013) g = 0.0;
      vec2 q = vec2(a.x - r, l.y);
      if (abs(q.x) < 0.045 && abs(q.y) < 0.012) g = 0.0;
      if (abs(q.x) < 0.014 && q.y > 0.0 && q.y < 0.10) { g = 0.0; s = vec3(0.86, 0.82, 0.72); }
      if (length(vec2(q.x, (q.y - 0.135) * 0.55)) < 0.022) { g = 1.0; warm = vec3(1.45, 1.20, 0.72); }
    }
  } else if (style < 2.5) {
    float d = length(l * vec2(1.0, 4.2) + vec2(0.0, 0.3)) - 0.48;
    if (abs(d) < 0.055) { g = l.y < -0.07 ? 1.0 : 0.0; s = HOME_GOLD * 1.1; }
    else if (l.y > -0.07 && abs(a.x - 0.44 * (0.28 - l.y) / 0.35) < 0.006 && l.y < 0.28) g = 0.0;
  } else if (style < 3.5) {
    for (int i = 0; i < 5; i++) {
      float x = (float(i) - 2.0) * 0.19, y = (mod(float(i), 2.0) < 0.5 ? -0.16 : 0.06); vec2 q = l - vec2(x, y); float d = length(q);
      if (d < 0.105) { g = 1.0; warm = mix(vec3(1.35, 1.15, 0.80), vec3(0.80, 0.70, 0.52), smoothstep(0.02, 0.105, d)); }
      else if (abs(q.x) < 0.007 && q.y > 0.0 && l.y < 0.28 && g < 0.0) g = 0.0;
    }
    if (abs(l.y - 0.28) < 0.014 && a.x < 0.42) g = 0.0;
  } else {
    if (a.x < 0.40 && abs(l.y) < 0.15) { g = 1.0; warm = mix(vec3(1.12, 0.94, 0.66), k, 0.30) * (1.0 - 1.4 * a.x * a.x) * (0.93 + 0.07 * step(0.5, fract(l.x * 22.0))); }
    if (a.x < 0.41 && abs(abs(l.y) - 0.15) < 0.016) { g = 0.0; s = HOME_GOLD; }
  }
  if (g < 0.0 && a.x < 0.012 && l.y > 0.2) g = 0.0;
  if (g >= 0.0) { t = tp; c = g > 0.5 ? warm : s; glow = g; }
}
/** An armchair with a round, buttoned back (a circle on a plane) and gilt feet. */
void homeFauteuil(vec3 o, vec3 rd, float x, float z, vec3 k, inout float t, inout vec3 c) {
  homeBox(o, rd, vec3(x, 0.36, z), vec3(0.32, 0.11, 0.30), k * 1.1, t, c);
  homeBox(o, rd, vec3(x - 0.36, 0.44, z), vec3(0.06, 0.18, 0.31), k * 0.9, t, c);
  homeBox(o, rd, vec3(x + 0.36, 0.44, z), vec3(0.06, 0.18, 0.31), k * 0.9, t, c);
  homeLegs(o, rd, x, z - 0.28, 0.33, 0.26, HOME_GOLD, t, c);
  float tp = (z + 0.28 - o.z) / rd.z; vec2 p = (o + rd * tp).xy - vec2(x, 0.72); float d = length(p * vec2(1.0, 0.92)) - 0.40;
  if (tp > 0.0 && tp < t && d < 0.0 && p.y > -0.4) { vec2 b = fract(vec2(p.x + p.y, p.x - p.y) / 0.17) - 0.5; t = tp; c = d > -0.035 ? HOME_GOLD : k * (0.82 + 0.5 * dot(b, b)); }
}
/** Flowers in a vase standing on (x, y, z). */
void homeBouquet(vec3 o, vec3 rd, vec3 b, vec3 vase, vec3 k, float size, inout float t, inout vec3 c) {
  float tp = (b.z - o.z) / rd.z; if (tp <= 0.0 || tp >= t) return;
  vec2 p = ((o + rd * tp).xy - b.xy) / size; float d = length(p - vec2(0.0, 0.46)) - 0.21;
  if (p.y > 0.0 && p.y < 0.26 && abs(p.x) < 0.055 + 0.05 * sin(p.y * 11.0)) { t = tp; c = vase * (1.0 - 1.5 * abs(p.x + 0.03)); }
  else if (d < 0.0) {
    vec2 q = p / 0.095, i = floor(q), f = fract(q) - 0.5; float h = homeHash(i.x + 9.0, i.y + 4.0);
    if (d < -0.05 || length(f) < 0.40) { t = tp; c = length(f) < 0.42 && h > 0.25 ? mix(k, vec3(0.92, 0.88, 0.82), step(0.62, h)) * (1.1 - 0.8 * length(f)) : vec3(0.10, 0.24, 0.08); }
  }
}`;
/** `homeGrandDraw`: the grand twin of homeRoomDraw, same arguments. It follows the shared parts in the shader text. */
export const HOME_GRAND_GLSL = /* glsl */ `
vec3 homeGrandDraw(vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp) {
  vec3 wall = homePal(T.wall, vec3(0.84, 0.80, 0.70), vec3(0.56, 0.68, 0.76), vec3(0.10, 0.27, 0.21), vec3(0.30, 0.13, 0.22), vec3(0.82, 0.60, 0.53), vec3(0.10, 0.18, 0.32));
  vec3 cloth = homePal(T.cloth, vec3(0.03, 0.34, 0.23), vec3(0.07, 0.17, 0.48), vec3(0.42, 0.05, 0.09), vec3(0.74, 0.48, 0.10), vec3(0.80, 0.46, 0.44), vec3(0.80, 0.76, 0.66));
  vec3 second = homePal(T.cloth, vec3(0.80, 0.56, 0.22), vec3(0.80, 0.72, 0.56), vec3(0.78, 0.60, 0.34), vec3(0.10, 0.28, 0.32), vec3(0.18, 0.34, 0.30), vec3(0.42, 0.10, 0.12));
  vec3 wood = homePal(T.wood, vec3(0.42, 0.26, 0.14), vec3(0.56, 0.40, 0.23), vec3(0.28, 0.17, 0.10), vec3(0.66, 0.53, 0.37), vec3(0.5), vec3(0.5));
  vec3 dark = vec3(0.10, 0.09, 0.09), stone = vec3(0.88, 0.86, 0.82), black = vec3(0.045, 0.043, 0.045);
  if (T.wall > 1.5 && length(wall - cloth) < 0.18) cloth = second;
  bool salon = T.kind < 0.5, music = T.kind > 0.5 && T.kind < 1.5, dining = T.kind > 1.5 && T.kind < 2.5, kitchen = T.kind > 2.5 && T.kind < 3.5, library = T.kind > 3.5 && T.kind < 4.5, lounge = T.kind > 4.5 && T.kind < 5.5, winter = T.kind > 5.5 && T.kind < 6.5, gallery = T.kind > 7.5 && T.kind < 8.5;
  if (lounge || gallery) wall = mix(wall, vec3(0.86, 0.85, 0.82), 0.75);
  vec3 lit = vec3(kitchen || dining ? 2.2 : 1.9, min(H - 0.55, 2.22), dining || kitchen ? 1.9 : 0.5 * D);
  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - o.y) / rd.y : -o.y / rd.y, tx = ((rd.x > 0.0 ? 5.6 : -0.8) - o.x) / rd.x, t = min(min(tz, ty), tx);
  vec3 p = o + rd * t, c;
  float aa = max(mpp, 0.002) * (1.2 + 0.25 * t), glow = 0.0;
  if (tx <= t) {
    vec2 foot = vec2(aa / max(abs(rd.x), 0.05), aa);
    c = wall * 0.80;
    if (!lounge) homePanels(p.zy, H, wall, foot.x, c);
    if ((rd.x > 0.0) == (homeHash(seed, 7.0) < 0.5)) {
      // Tall double doors to the next room, white with gilt knobs, a picture on the near side of them.
      vec2 q = vec2(abs(p.z - 3.0), p.y); float h = min(H - 0.35, 2.55);
      if (q.x < 0.86 && q.y < h) {
        vec2 a = abs(vec2(q.x - 0.37, fract(q.y / (0.5 * h)) - 0.5)) - vec2(0.24, 0.38); float d = max(a.x, a.y * 0.5 * h);
        c = q.x > 0.76 || q.y > h - 0.1 ? vec3(0.84, 0.82, 0.77) : abs(d) < 0.014 ? vec3(0.52, 0.50, 0.46) : q.x < 0.012 ? vec3(0.35) : vec3(0.76, 0.74, 0.69);
        if (length(q - vec2(0.07, 1.05)) < 0.035) c = HOME_GOLD * 1.3;
      } else homeGilt(p.zy - vec2(1.35, 1.72), vec2(0.36, 0.48), homePortrait(seed, 4.0), foot, cloth, second, c);
    } else if (T.back > 0.5 && !lounge) {
      homeBooks(vec2(p.z - 0.8, p.y - 0.12), H - 0.4, seed + 0.5, mix(wall, vec3(0.8), 0.25), aa, c); homeBooks(vec2(p.z - 3.1, p.y - 0.12), H - 0.4, seed + 0.2, mix(wall, vec3(0.8), 0.25), aa, c); c *= 0.85;
    } else {
      // A wall of paintings: large ones low, small ones above.
      float k = floor((p.z - 0.55) / 1.15); vec2 b = vec2(fract((p.z - 0.55) / 1.15) * 1.15 - 0.575, p.y);
      if (k > -0.5 && p.z < D - 0.1) { homeGilt(b - vec2(0.0, 1.55), vec2(0.36, 0.46), homePortrait(seed, k), foot, cloth, second, c); if (H > 2.95) homeGilt(b - vec2(0.0, 2.36), vec2(0.32, 0.17), homeLandscape(seed, k + 2.0), foot, second, wall, c); }
    }
  } else if (tz <= ty) {
    c = wall * 0.95;
    if (!lounge) homePanels(p.xy + vec2(0.7, 0.0), H, wall, aa, c);
    vec2 f0 = vec2(aa), g0 = vec2(4.05, 1.38);
    if (library) { homeBooks(vec2(p.x + 0.7, p.y - 0.12), H - 0.32, seed, mix(wood, wall, 0.4), aa, c); homeBooks(vec2(p.x - 1.6, p.y - 0.12), H - 0.32, seed + 0.3, mix(wood, wall, 0.4), aa, c); }
    else if (dining) homeGilt(p.xy - vec2(1.75, 1.95), vec2(0.86, 0.50), homeLandscape(seed, 0.0), f0, cloth, second, c);
    else if (music) { homeGilt(p.xy - vec2(0.45, 1.75), vec2(0.40, 0.52), homePortrait(seed, 0.0), f0, cloth, second, c); homeGilt(p.xy - vec2(2.35, 2.02), vec2(0.66, 0.42), homeLandscape(seed, 0.0), f0, second, cloth, c); }
    else if (lounge) {
      if (p.x < 0.35 && p.y > 0.1) c = wood * (abs(fract(p.x / 0.07) - 0.5) > 0.34 ? 0.45 : 1.25);
      homeGilt(p.xy - vec2(1.85, 1.75), vec2(0.98, 0.60), homeLandscape(seed, 0.0), f0, cloth, second, c);
    } else if (kitchen && p.x > -0.1 && p.x < 3.2 && p.y > 0.9 && p.y < 2.2) c = homeMarble(p.xy, stone);
    else if (gallery) homeGilt(p.xy - vec2(1.75, 1.75), vec2(0.98, 0.60), homeLandscape(seed, 0.0), f0, cloth, second, c);
    else if (winter) {
      // Tall glazing with the garden behind it.
      vec2 q = vec2(abs(fract((p.x + 0.65) / 0.62) - 0.5) * 0.62, p.y);
      if (p.x > -0.65 && p.x < 3.07 && p.y > 0.42 && p.y < H - 0.28) c = q.x > 0.285 || abs(fract(p.y / 0.62) - 0.5) > 0.475 ? vec3(0.86, 0.87, 0.84) : mix(vec3(0.24, 0.42, 0.17), vec3(0.88, 0.94, 0.98), smoothstep(1.0, 2.3, p.y + 0.30 * sin(p.x * 5.0 + seed * 30.0) + 0.10 * sin(p.x * 17.0))) * 1.25;
    }
    // Tall garden doors under heavy curtains on a gilt rail.
    vec2 g = abs(p.xy - g0) - vec2(0.66, 1.24); float gd = max(g.x, g.y);
    if (gd < 0.07) {
      vec3 garden = mix(vec3(0.24, 0.42, 0.17), vec3(0.88, 0.94, 0.98), smoothstep(1.1, 2.1, p.y + 0.24 * sin(p.x * 6.0 + seed * 30.0)));
      float bar = min(abs(abs(p.x - g0.x) - 0.33) + 0.012, min(abs(p.x - g0.x) - 0.012, abs(abs(p.y - 1.35) - 0.55)));
      c = mix(garden * 1.3, vec3(0.88, 0.87, 0.83), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.02, 0.02 + aa, bar)));
    }
    float cx = abs(p.x - g0.x);
    if (p.y < 2.70 && p.y > 0.03 && cx > 0.62 - 0.12 * smoothstep(1.2, 2.7, p.y) && cx < 0.98) c = cloth * (0.95 + 0.35 * sin(cx * 62.0)) * (abs(p.y - 1.05) < 0.03 ? 0.0 : 1.0) + (abs(p.y - 1.05) < 0.03 ? HOME_GOLD : vec3(0.0));
    if (abs(p.y - 2.70) < 0.03 && cx < 1.08) c = HOME_GOLD;
  } else if (rd.y > 0.0) {
    // A stucco ceiling: a border, and a rose above the lamp.
    c = vec3(0.86, 0.85, 0.81); float r = length(p.xz - lit.xz), e = min(min(p.x + 0.8, 5.6 - p.x), min(p.z, D - p.z));
    if (!lounge) { if (abs(e - 0.35) < 0.03 || abs(e - 0.45) < 0.012 || e < 0.10) c *= 0.80; if (r < 0.55) c *= 0.84 + 0.16 * step(0.0, cos(atan(p.z - lit.z, p.x - lit.x) * 12.0) * 0.08 + 0.40 - r) - 0.10 * step(r, 0.16); }
  } else if (kitchen || winter) {
    // Marble tiles with small dark ones on their corners.
    vec2 q = fract(p.xz / 0.62) - 0.5; c = abs(q.x) + abs(q.y) > 0.83 ? vec3(0.10, 0.11, 0.12) : homeMarble(p.xz * 1.3, stone * 0.92);
  } else {
    // Pointed parquet, and a woven rug with a border.
    float w = 0.62, q = p.z + abs(fract(p.x / w) - 0.5) * w; c = wood * 1.08 * (0.82 + 0.34 * homeHash(floor(q / 0.085) + 40.0 * floor(p.x / w * 2.0), seed));
    vec2 rs = vec2(1.75, 1.15), r = abs(p.xz - vec2(lit.x, lit.z + (dining ? 0.0 : 0.15))) - rs; float e = max(r.x, r.y);
    if (e < 0.0) {
      vec2 m = abs(fract((p.xz - lit.xz) / 0.42) - 0.5);
      c = lounge ? vec3(0.80, 0.77, 0.70) * (0.95 + 0.05 * sin(p.x * 50.0)) : e > -0.05 ? second : e > -0.26 ? mix(cloth, dark, 0.35) + (abs(e + 0.15) < 0.035 ? second * 0.5 : vec3(0.0)) : mix(cloth * 0.9 + 0.05, second, step(m.x + m.y, 0.27) * 0.8);
    }
  }
  if (salon) {
    // The marble chimneypiece with its fire, a gilt mirror over it, two round-backed armchairs and a low table with flowers.
    vec3 m = homeHash(seed, 16.0) < 0.6 ? stone : vec3(0.20, 0.21, 0.21); vec2 q;
    if (homeBox(o, rd, vec3(1.9, 0.56, D - 0.14), vec3(0.78, 0.56, 0.14), m, t, c)) {
      q = (o + rd * t).xy - vec2(1.9, 0.0); c = homeMarble(q * 1.5, c); vec2 a = vec2(abs(q.x), q.y);
      if (a.x < 0.46 && a.y < 0.80) { float fl = 0.30 + 0.16 * sin(q.x * 17.0 + seed * 9.0) + 0.10 * sin(q.x * 41.0) - 0.9 * q.x * q.x; c = a.x > 0.43 || a.y > 0.77 ? HOME_GOLD : a.y < fl && a.y > 0.06 ? mix(vec3(1.5, 0.95, 0.30), vec3(1.2, 0.34, 0.07), a.y / max(fl, 0.1)) : a.y < 0.10 ? vec3(0.20, 0.09, 0.04) : vec3(0.05, 0.035, 0.03); glow = a.y < fl && a.y > 0.06 && a.x < 0.43 ? 1.0 : 0.0; }
    }
    float t0 = t;
    homeBox(o, rd, vec3(1.9, 1.15, D - 0.17), vec3(0.90, 0.035, 0.18), m * 1.08, t, c);
    float tp = (D - 0.06 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(1.9, 1.22);
    float e = q.y > 0.85 ? length(vec2(q.x, q.y - 0.85)) - 0.50 : max(abs(q.x) - 0.50, -q.y);
    if (tp < t && e < 0.0) { t = tp; c = e > -0.06 ? HOME_GOLD * (e > -0.03 ? 1.15 : 0.7) : mix(vec3(0.42, 0.44, 0.44), vec3(0.80, 0.86, 0.90), smoothstep(0.1, 0.12, abs(q.x + rd.x * 0.3)) * smoothstep(0.25, 0.27, q.y)); }
    homeBouquet(o, rd, vec3(1.25, 1.18, D - 0.2), vec3(0.20, 0.34, 0.56), second, 0.55, t, c); homeBouquet(o, rd, vec3(2.55, 1.18, D - 0.2), vec3(0.20, 0.34, 0.56), second, 0.55, t, c);
    homeFauteuil(o, rd, 0.45, D - 1.35, cloth, t, c); homeFauteuil(o, rd, 3.35, D - 1.35, cloth, t, c);
    homeBox(o, rd, vec3(1.9, 0.40, D - 1.9), vec3(0.55, 0.025, 0.32), stone, t, c); homeLegs(o, rd, 1.9, D - 2.15, 0.50, 0.38, HOME_GOLD, t, c);
    homeBouquet(o, rd, vec3(1.75, 0.42, D - 1.9), HOME_GOLD, mix(cloth, vec3(0.9, 0.5, 0.4), 0.6), 0.8, t, c);
    if (t < t0) glow = 0.0;
  } else if (music) {
    // A grand piano, its lid up: the curved body on three legs, keys at the left, a stool before them.
    float z = D - 1.75, tp = (z + 0.30 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(1.15, 1.02);
    if (tp > 0.0 && tp < t && q.x > 0.0 && q.x < 1.75 && q.y > 0.0) { float top = 0.86 - 0.10 * q.x - 0.62 * smoothstep(0.75, 1.75, q.x); if (q.y < top) { t = tp; c = q.y > top - 0.03 ? HOME_GOLD * 0.7 : black + vec3(0.10, 0.10, 0.11) * smoothstep(0.25, 0.0, abs(q.y - 0.25 - 0.3 * q.x)); } }
    if (homeBox(o, rd, vec3(1.98, 0.84, z), vec3(0.88, 0.15, 0.55), black * 1.6, t, c)) { vec3 h = o + rd * t; if (h.y > 0.985) c = vec3(0.55, 0.36, 0.12) * (0.7 + 0.5 * step(0.5, fract(h.x * 14.0))); else if (abs(h.y - 0.93) < 0.008) c = HOME_GOLD; }
    if (homeBox(o, rd, vec3(0.98, 0.77, z), vec3(0.14, 0.05, 0.52), black * 1.6, t, c) && o.y + rd.y * t > 0.815) c = vec3(0.86, 0.84, 0.78) * (fract((o.z + rd.z * t) / 0.075) < 0.3 ? 0.12 : 1.0);
    homeLegs(o, rd, 1.95, z - 0.45, 0.80, 0.70, black, t, c); homeLegs(o, rd, 1.95, z - 0.42, 0.77, 0.70, black, t, c); homeLegs(o, rd, 2.4, z + 0.4, 0.05, 0.70, black, t, c);
    homeBox(o, rd, vec3(0.42, 0.50, z), vec3(0.20, 0.06, 0.34), cloth, t, c); homeLegs(o, rd, 0.42, z - 0.3, 0.16, 0.45, HOME_GOLD * 0.8, t, c);
    homeFauteuil(o, rd, 3.85, D - 2.3, cloth, t, c);
  } else if (dining) {
    // A long polished table laid for eight, a high upholstered back at every place, candlesticks and flowers.
    homeBox(o, rd, vec3(1.75, 0.45, D - 0.24), vec3(1.05, 0.45, 0.22), wood * 0.9, t, c); homeBouquet(o, rd, vec3(0.95, 0.90, D - 0.24), vec3(0.20, 0.34, 0.56), second, 0.7, t, c);
    homeBox(o, rd, vec3(2.2, 0.75, 1.95), vec3(1.55, 0.03, 0.50), wood * 1.15, t, c); homeLegs(o, rd, 2.2, 1.70, 0.95, 0.72, wood * 0.7, t, c); homeLegs(o, rd, 2.2, 1.70, 0.90, 0.72, wood * 0.6, t, c);
    for (int i = 0; i < 4; i++) {
      float x = 1.0 + 0.8 * float(i);
      homeBox(o, rd, vec3(x, 0.785, 1.62), vec3(0.13, 0.006, 0.12), vec3(0.92), t, c); homeBox(o, rd, vec3(x, 0.785, 2.26), vec3(0.13, 0.006, 0.12), vec3(0.92), t, c);
      homeBox(o, rd, vec3(x, 0.84, 2.68), vec3(0.22, 0.32, 0.04), cloth, t, c); homeBox(o, rd, vec3(x, 0.46, 2.52), vec3(0.22, 0.05, 0.20), cloth, t, c);
      homeBox(o, rd, vec3(x, 0.72, 1.12), vec3(0.22, 0.24, 0.04), cloth * 0.85, t, c); homeBox(o, rd, vec3(x, 0.46, 1.28), vec3(0.22, 0.05, 0.20), cloth, t, c); homeLegs(o, rd, x, 1.10, 0.19, 0.46, dark, t, c);
      if (i != 1) continue;
      homeBouquet(o, rd, vec3(2.2, 0.78, 1.95), HOME_GOLD, second, 0.75, t, c);
    }
    float tp = (1.95 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(2.2, 0.78); q.x = abs(abs(q.x) - 0.75);
    if (tp > 0.0 && tp < t && q.y > 0.0) { if (length(vec2(q.x, (q.y - 0.47) * 0.5)) < 0.018) { t = tp; c = vec3(1.4, 1.15, 0.7); glow = 1.0; } else if (q.x < (q.y < 0.03 ? 0.06 : 0.012) && q.y < 0.44) { t = tp; c = q.y > 0.24 ? vec3(0.88, 0.85, 0.77) : HOME_GOLD; } }
  } else if (kitchen) {
    // Painted cupboards to the ceiling with brass pulls, a range under a brass hood, and a marble island.
    vec3 door = mix(cloth, wall, 0.25); vec3 h;
    if (homeBox(o, rd, vec3(1.45, 0.44, D - 0.32), vec3(1.65, 0.44, 0.31), door, t, c)) { h = o + rd * t; if (abs(h.x - 1.5) < 0.45) c = h.y > 0.76 ? HOME_GOLD * 0.7 : abs(h.x - 1.5) < 0.36 && h.y > 0.22 && h.y < 0.64 ? vec3(0.03) : dark; else if (fract((h.x - 0.05) / 0.5) < 0.03) c *= 0.5; else if (abs(h.y - 0.72) < 0.012 && abs(fract((h.x - 0.05) / 0.5) - 0.5) < 0.2) c = HOME_GOLD; }
    homeBox(o, rd, vec3(1.45, 0.90, D - 0.33), vec3(1.67, 0.02, 0.33), stone, t, c);
    if (homeBox(o, rd, vec3(-0.45, 1.2, D - 0.33), vec3(0.34, 1.2, 0.33), door, t, c)) { h = o + rd * t; if (abs(h.x + 0.16) < 0.012 && abs(h.y - 1.2) < 0.3) c = HOME_GOLD; }
    homeBox(o, rd, vec3(0.45, 2.0, D - 0.18), vec3(0.45, 0.42, 0.17), door, t, c); homeBox(o, rd, vec3(2.55, 2.0, D - 0.18), vec3(0.45, 0.42, 0.17), door, t, c);
    homeBox(o, rd, vec3(1.5, 1.80, D - 0.25), vec3(0.50, 0.12, 0.24), HOME_GOLD, t, c); homeBox(o, rd, vec3(1.5, 2.35, D - 0.2), vec3(0.22, 0.45, 0.18), HOME_GOLD * 0.9, t, c);
    if (homeBox(o, rd, vec3(2.2, 0.45, 2.05), vec3(1.25, 0.45, 0.42), stone, t, c)) { h = o + rd * t; c = homeMarble(h.xy + h.zz * vec2(0.7, 0.3), c); }
    if (homeBox(o, rd, vec3(2.2, 0.92, 2.0), vec3(1.32, 0.03, 0.50), stone * 1.05, t, c)) { h = o + rd * t; c = homeMarble(h.xz, c); }
    homeBouquet(o, rd, vec3(2.9, 0.95, 2.0), second, vec3(0.86, 0.40, 0.36), 0.8, t, c); homeBox(o, rd, vec3(1.45, 1.00, 2.0), vec3(0.18, 0.05, 0.14), HOME_GOLD, t, c);
    for (int i = 0; i < 3; i++) { float x = 1.4 + 0.8 * float(i); homeBox(o, rd, vec3(x, 0.68, 1.30), vec3(0.19, 0.04, 0.18), cloth * 1.1, t, c); homeBox(o, rd, vec3(x, 0.86, 1.14), vec3(0.19, 0.10, 0.025), cloth, t, c); homeLegs(o, rd, x, 1.14, 0.15, 0.66, HOME_GOLD, t, c); }
  } else if (library) {
    // A ladder on the shelves, a leather-topped desk with a green lamp, a globe and a wing chair.
    float tp = (D - 0.35 - o.z) / rd.z; vec2 q = (o + rd * tp).xy; float lx = abs(q.x - 0.55 - 0.05 * q.y);
    if (tp > 0.0 && tp < t && q.y < H - 0.5 && q.y > 0.0 && lx < 0.24 && (lx > 0.20 || fract(q.y / 0.30) < 0.11)) { t = tp; c = wood * 1.5; }
    float z = D - 1.75;
    if (homeBox(o, rd, vec3(2.0, 0.40, z), vec3(0.80, 0.35, 0.34), wood * 0.9, t, c)) { vec3 h = o + rd * t; vec2 a = abs(vec2(abs(h.x - 2.0) - 0.40, h.y - 0.40)) - vec2(0.31, 0.25); if (abs(max(a.x, a.y)) < 0.012) c = HOME_GOLD * 0.8; }
    if (homeBox(o, rd, vec3(2.0, 0.77, z), vec3(0.90, 0.025, 0.42), wood * 1.2, t, c) && rd.y < 0.0) { vec3 h = abs(o + rd * t - vec3(2.0, 0.0, z)); if (h.x < 0.72 && h.z < 0.30) c = vec3(0.08, 0.26, 0.16); }
    homeBox(o, rd, vec3(2.35, 0.82, z), vec3(0.16, 0.03, 0.12), second, t, c); homeBox(o, rd, vec3(2.37, 0.87, z), vec3(0.14, 0.02, 0.10), vec3(0.42, 0.05, 0.09), t, c);
    tp = (z - o.z) / rd.z; q = (o + rd * tp).xy - vec2(1.5, 0.79);
    if (tp > 0.0 && tp < t && q.y > 0.0) { if (abs(q.x) < 0.17 && q.y > 0.27 && q.y < 0.38) { t = tp; c = vec3(0.10, 0.62, 0.32) * (0.8 + 2.0 * (0.38 - q.y)); glow = 1.0; } else if (abs(q.x) < (q.y < 0.03 ? 0.09 : 0.013) && q.y < 0.40) { t = tp; c = HOME_GOLD; } }
    tp = (D - 1.2 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(3.25, 0.95); float r = length(q);
    if (tp > 0.0 && tp < t) { if (r < 0.27) { t = tp; glow = 0.0; c = mix(vec3(0.16, 0.36, 0.48), vec3(0.72, 0.58, 0.32), step(0.15, sin(q.x * 17.0 + seed * 20.0) * sin(q.y * 14.0 + 1.0))) * (1.15 - 2.2 * dot(q + 0.05, q + 0.05)); } else if (r < 0.30 || (q.y < -0.27 && abs(abs(q.x) - 0.22 * (-0.27 - q.y) / 0.68) < 0.018 && q.y > -0.95)) { t = tp; glow = 0.0; c = HOME_GOLD * 0.8; } }
    float t0 = t; homeFauteuil(o, rd, 4.35, D - 2.0, vec3(0.46, 0.19, 0.08), t, c); if (t < t0) glow = 0.0;
  } else if (!lounge) {
    homeMoreGrand(o, rd, H, D, T.kind, seed, T.right, wall, cloth, second, wood, t, c, glow);
  } else {
    // The designer lounge: a long low sofa, an arc lamp over it, a stone table, a sculpture on its plinth.
    homeSofa(o, rd, 1.85, D - 0.85, 1.45, 1.0, cloth, second, t, c);
    homeBox(o, rd, vec3(1.7, 0.22, D - 2.1), vec3(0.42, 0.20, 0.36), homeHash(seed, 17.0) < 0.5 ? stone : dark, t, c); homeBox(o, rd, vec3(2.35, 0.16, D - 2.3), vec3(0.30, 0.14, 0.28), HOME_GOLD, t, c);
    homeBouquet(o, rd, vec3(1.6, 0.42, D - 2.1), dark, second, 0.75, t, c);
    homeBox(o, rd, vec3(5.0, 0.45, D - 0.6), vec3(0.20, 0.45, 0.20), vec3(0.88), t, c);
    float tp = (D - 0.6 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(5.0, 1.18); float r = length(q * vec2(1.0, 0.8));
    if (tp > 0.0 && tp < t && r < 0.25 && r > 0.11) { t = tp; c = HOME_GOLD * (0.8 + 1.4 * q.y); }
    homeFauteuil(o, rd, 4.0, D - 1.9, second, t, c);
    tp = (D - 1.3 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(-0.35, 0.0); vec2 e = (q - vec2(0.0, 1.15)) / vec2(1.25, 0.95);
    if (tp > 0.0 && tp < t && q.x > -0.06) { if ((q.y > 1.15 && abs(length(e) - 1.0) < 0.017) || (q.y < 1.15 && q.y > 0.0 && abs(q.x) < 0.017) || (q.y < 0.05 && q.y > 0.0 && q.x < 0.2)) { if (q.x < 1.25) { t = tp; c = HOME_GOLD; } }
      vec2 b = q - vec2(1.25, 1.15); if (length(b) < 0.21 && b.y > -0.02) { t = tp; c = HOME_GOLD * (0.8 + b.y); } else if (length(b + vec2(0.0, 0.02)) < 0.10) { t = tp; c = vec3(1.4, 1.2, 0.85); glow = 1.0; } }
  }
  if (kitchen) for (int i = 0; i < 3; i++) homeChandelier(o, rd, vec3(1.4 + 0.8 * float(i), lit.y, 2.0), T.lamp > 1.5 && T.lamp < 2.5 ? 4.0 : T.lamp, second, 0.62, t, c, glow);
  else homeChandelier(o, rd, lit, T.lamp, second, 1.2, t, c, glow);
  if (!kitchen && !dining) homeChandelier(o, rd, vec3(4.3, lit.y, lit.z), T.lamp, second, 0.85, t, c, glow);
  // The corners, where the room's own furniture leaves them free.
  if (!kitchen && !lounge && !library && !winter) homeLeft(o, rd, D, H, T.left, wood, cloth, t, c, glow);
  if (!lounge && !winter) homeRight(o, rd, D, T.right, seed, wood, cloth, t, c, glow);
  vec3 hp = o + rd * t, hl = hp - lit + vec3(0.0, 0.2, 0.0);
  c *= glow > 0.5 ? vec3(1.0) : mix(1.0, 0.62, smoothstep(0.0, D, hp.z)) * vec3(0.78, 0.77, 0.75) + 0.60 / (0.6 + dot(hl, hl)) * vec3(0.95, 0.74, 0.46);
  return c;
}`;
