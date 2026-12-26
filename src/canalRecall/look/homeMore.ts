/**
 * More rooms and loose things for the homes (David 2026-12-26, on the first rooms: "these are super fun, feel free to build
 * some more components"). Four more ordinary rooms and four more grand ones, something in the corner on either side of a
 * room, and things on the window sill besides plants. All drawn by the ray of look/homeRooms.ts, most of them as a flat shape
 * standing upright, which at a window's distance reads as the thing itself.
 */

/** Shapes on an upright plane and the things made of them; before the rooms in the shader text. */
export const HOME_THINGS_GLSL = /* glsl */ `
/** The point where the ray crosses the plane z, from (at.x, at.y); false when something nearer hides it. */
bool homeFlat(vec3 o, vec3 rd, vec3 at, float t, out vec2 p, out float tp) { tp = (at.z - o.z) / rd.z; p = (o + rd * tp).xy - at.xy; return tp > 0.0 && tp < t; }
float homeSeg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }
/** A plant in a pot: style 0 a palm, 1 round leaves on stems, 2 upright blades, 3 a cactus. */
void homePlant(vec3 o, vec3 rd, vec3 at, float size, float style, vec3 pot, inout float t, inout vec3 c) {
  vec2 p; float tp; if (!homeFlat(o, rd, at, t, p, tp)) return;
  p /= size; if (abs(p.x) > 0.62 || p.y < 0.0 || p.y > 1.35) return;
  if (p.y < 0.30) { if (abs(p.x) < 0.13 + 0.16 * p.y) { t = tp; c = pot * (p.y > 0.25 ? 1.15 : 1.0 - 1.6 * abs(p.x + 0.05)); } return; }
  vec2 v = p - vec2(0.0, 0.30);
  if (style > 2.5) {
    float d = min(homeSeg(v, vec2(0.0), vec2(0.0, 0.62)) - 0.085, min(min(homeSeg(v, vec2(0.0, 0.22), vec2(0.20, 0.24)), homeSeg(v, vec2(0.20, 0.24), vec2(0.20, 0.46))), min(homeSeg(v, vec2(0.0, 0.32), vec2(-0.19, 0.34)), homeSeg(v, vec2(-0.19, 0.34), vec2(-0.19, 0.52)))) - 0.055);
    if (d < 0.0) { t = tp; c = vec3(0.14, 0.38, 0.17) * (0.75 + 0.5 * step(0.4, fract(p.x * 26.0))); } else if (length(v - vec2(0.0, 0.72)) < 0.04) { t = tp; c = vec3(0.85, 0.30, 0.42); }
    return;
  }
  for (int i = 0; i < 9; i++) {
    float k = (float(i) - 4.0) * (style > 1.5 ? 0.13 : 0.31), l = style > 1.5 ? 0.78 - 0.05 * abs(float(i) - 4.0) + 0.08 * sin(float(i) * 2.4) : 0.86 - 0.07 * abs(float(i) - 4.0) + 0.06 * sin(float(i) * 3.7);
    vec2 d = vec2(sin(k), cos(k)); float m = dot(v, d) / l, h = 0.0; vec2 w = v;
    if (style < 0.5) { w.y += 0.34 * m * m * abs(sin(k)); m = dot(w, d) / l; h = 0.050 * sin(3.1416 * clamp(m, 0.0, 1.0)); }
    else if (style < 1.5) { h = 0.010; vec2 e = v - d * l * 0.92; e = vec2(dot(e, vec2(d.y, -d.x)), dot(e, d)); if (length(e * vec2(1.0, 0.85)) < 0.135 && !(abs(e.x) > 0.05 && fract(e.y * 13.0) < 0.22)) h = 1.0; if (m > 1.2) m = 0.99; }
    else h = 0.045 * sin(3.1416 * clamp(0.25 + 0.75 * m, 0.0, 1.0));
    if (m > 0.0 && (m < 1.0 || h > 0.9) && (h > 0.9 || abs(dot(w, vec2(d.y, -d.x))) < h)) { t = tp; c = mix(vec3(0.05, 0.20, 0.07), vec3(0.24, 0.50, 0.15), clamp(0.25 + 0.6 * fract(float(i) * 0.618) + 0.2 * m, 0.0, 1.0)); }
  }
}
/** A set of plants: 0 the plant room's, with a rack of small ones, 1 the winter garden's, 2 one big plant in the right-hand corner. One loop, because every call written out makes the shader longer to compile. */
void homeGreens(vec3 o, vec3 rd, float D, float set, float seed, vec3 k, vec3 k2, inout float t, inout vec3 c) {
  // (x, metres before the back wall, size, style)
  vec4 A[10] = vec4[10](vec4(-0.15, 0.9, 1.55, 0.0), vec4(2.75, 0.7, 1.35, 1.0), vec4(4.75, 1.3, 1.40, 0.0), vec4(0.75, 1.9, 0.80, 2.0), vec4(3.35, 2.0, 0.72, 3.0), vec4(-0.2, 0.9, 1.85, 0.0), vec4(2.75, 0.8, 1.80, 0.0), vec4(5.0, 1.2, 1.70, 1.0), vec4(0.65, 1.3, 1.05, 1.0), vec4(3.25, 1.7, 0.95, 2.0));
  int n = set < 0.5 ? 11 : set < 1.5 ? 5 : 1;
  for (int i = 0; i < n; i++) {
    float a = float(i), j = a - 5.0; vec4 q; vec3 pot = mod(a, 2.0) < 0.5 ? k : k2; float y = 0.0;
    if (set > 1.5) q = vec4(4.98, 0.6, 1.18, floor(homeHash(seed, 20.0) * 4.0));
    else if (i < 5) q = A[i + (set > 0.5 ? 5 : 0)];
    else { float row = floor(j / 3.0); q = vec4(0.90 + 0.40 * (j - 3.0 * row), 0.28, 0.42 + 0.08 * row, mod(j + 1.0 + row, 4.0)); y = 0.64 + 0.60 * row; }
    if (set < 0.5 && mod(a, 3.0) > 1.5) pot = vec3(0.72, 0.38, 0.24);
    homePlant(o, rd, vec3(q.x, y, D - q.y), q.z, q.w, pot, t, c);
  }
}
/** A Dutch city bike seen from its side, its wheels on at.y. */
void homeBike(vec3 o, vec3 rd, vec3 at, vec3 k, inout float t, inout vec3 c) {
  vec2 p; float tp; if (!homeFlat(o, rd, at, t, p, tp) || abs(p.x) > 0.95 || p.y < 0.0 || p.y > 1.12) return;
  vec2 w = vec2(abs(p.x) - 0.56, p.y - 0.34); float r = length(w), f = min(min(homeSeg(p, vec2(-0.56, 0.34), vec2(-0.08, 0.30)), homeSeg(p, vec2(-0.08, 0.30), vec2(-0.24, 0.86))), min(homeSeg(p, vec2(-0.08, 0.30), vec2(0.36, 0.76)), homeSeg(p, vec2(-0.56, 0.34), vec2(-0.21, 0.74))));
  f = min(f, min(homeSeg(p, vec2(-0.17, 0.60), vec2(0.37, 0.80)), homeSeg(p, vec2(0.34, 0.92), vec2(0.56, 0.34))));
  vec3 s = vec3(-1.0);
  if (abs(r - 0.33) < 0.020) s = vec3(0.06); else if (abs(r - 0.30) < 0.010) s = vec3(0.62);
  else if (r < 0.045) s = vec3(0.55);
  if (abs(r - 0.375) < 0.012 && p.y > 0.34) s = k * 0.8;
  if (f < 0.018) s = k;
  if (min(homeSeg(p, vec2(0.34, 0.92), vec2(0.30, 1.05)), homeSeg(p, vec2(0.30, 1.05), vec2(0.12, 1.02))) < 0.016) s = vec3(0.70);
  if (homeSeg(p, vec2(-0.36, 0.93), vec2(-0.16, 0.92)) < 0.036) s = vec3(0.30, 0.17, 0.09);
  if (abs(p.x - 0.60) < 0.17 && abs(p.y - 0.88) < 0.11) s = vec3(0.55, 0.38, 0.20) * (fract(p.y / 0.055) < 0.18 ? 0.55 : 1.0);
  if (length(p - vec2(-0.08, 0.30)) < 0.065) s = vec3(0.12);
  if (s.x >= 0.0) { t = tp; c = s; }
}
/** What stands in the left-hand corner: 1 a tall clock, 2 a reading lamp, 3 a wood stove, 4 a guitar. */
void homeLeft(vec3 o, vec3 rd, float D, float H, float what, vec3 wood, vec3 k, inout float t, inout vec3 c, inout float glow) {
  if (what < 0.5) return;
  vec2 p; float tp, t0 = t;
  if (what < 1.5) {
    if (homeBox(o, rd, vec3(-0.42, 0.98, D - 0.20), vec3(0.17, 0.98, 0.15), wood * 1.05, t, c) && homeFlat(o, rd, vec3(-0.42, 0.0, D - 0.36), t, p, tp)) {
      vec2 f = p - vec2(0.0, 1.66); float r = length(f);
      if (r < 0.125) { t = tp; c = r > 0.112 ? HOME_GOLD : homeSeg(f, vec2(0.0), vec2(0.045, 0.055)) < 0.010 || homeSeg(f, vec2(0.0), vec2(-0.02, 0.092)) < 0.007 || (r > 0.088 && r < 0.104 && abs(fract(atan(f.y, f.x) / 0.5236 + 0.5) - 0.5) < 0.10) ? vec3(0.06) : vec3(0.90, 0.87, 0.78); }
      else if (abs(p.x) < 0.10 && p.y > 0.50 && p.y < 1.42) { t = tp; c = homeSeg(p, vec2(0.0, 1.42), vec2(0.03, 0.80)) < 0.008 || length(p - vec2(0.03, 0.76)) < 0.055 ? HOME_GOLD * 1.2 : wood * 0.35; }
    }
  } else if (what < 2.5) {
    if (homeFlat(o, rd, vec3(-0.35, 0.0, D - 0.55), t, p, tp)) {
      if (p.y > 1.34 && p.y < 1.68 && abs(p.x) < 0.30 - 0.40 * (p.y - 1.34)) { t = tp; c = mix(vec3(1.20, 0.98, 0.66), k, 0.22); glow = 1.0; return; }
      if ((abs(p.x) < 0.012 && p.y > 0.0 && p.y < 1.36) || (abs(p.x) < 0.15 && p.y > 0.0 && p.y < 0.03)) { t = tp; c = HOME_GOLD * 0.8; }
    }
  } else if (what < 3.5) {
    vec3 iron = vec3(0.075, 0.078, 0.082);
    homeBox(o, rd, vec3(-0.32, 0.5 * H + 0.4, D - 0.42), vec3(0.055, 0.5 * H - 0.4, 0.055), iron * 1.3, t, c);
    homeBox(o, rd, vec3(-0.32, 0.86, D - 0.42), vec3(0.27, 0.02, 0.22), iron * 1.5, t, c);
    if (homeBox(o, rd, vec3(-0.32, 0.52, D - 0.42), vec3(0.25, 0.32, 0.20), iron, t, c)) {
      vec3 h = o + rd * t; vec2 q = h.xy - vec2(-0.32, 0.55);
      if (h.z < D - 0.61 && abs(q.x) < 0.18 && abs(q.y) < 0.20) { float fl = -0.02 + 0.09 * sin(q.x * 33.0 + 1.0) + 0.06 * sin(q.x * 71.0) - 2.6 * q.x * q.x; if (q.y < fl) { c = mix(vec3(1.5, 0.95, 0.30), vec3(1.25, 0.36, 0.07), clamp((q.y + 0.2) / 0.3, 0.0, 1.0)); glow = 1.0; return; } c = vec3(0.10, 0.045, 0.02); }
    }
    homeLegs(o, rd, -0.32, D - 0.58, 0.20, 0.21, iron, t, c);
    // Logs beside it.
    if (homeFlat(o, rd, vec3(0.12, 0.0, D - 0.40), t, p, tp) && abs(p.x) < 0.17 && p.y > 0.0 && p.y < 0.36) { vec2 q = fract(vec2(p.x / 0.113 + 0.5, p.y / 0.12)) - 0.5; t = tp; c = length(q) < 0.46 ? vec3(0.66, 0.48, 0.28) * (length(q) > 0.36 ? 0.45 : 1.0 - 0.25 * step(0.6, fract(length(q) * 9.0))) : vec3(0.10, 0.07, 0.05); }
  } else if (homeFlat(o, rd, vec3(-0.36, 0.05, D - 0.45), t, p, tp)) {
    // Leaning a little, on a stand.
    p = vec2(p.x + 0.10 * p.y, p.y - 0.10 * p.x); vec3 s = vec3(-1.0);
    float b = min(length(p - vec2(0.0, 0.22)) - 0.205, length(p - vec2(0.0, 0.50)) - 0.155);
    if (abs(p.x) < 0.14 && p.y > 0.30 && p.y < 0.42) b = min(b, abs(p.x) - 0.125);
    if (b < 0.0) s = b > -0.018 ? vec3(0.16, 0.08, 0.04) : length(p - vec2(0.0, 0.42)) < 0.055 ? vec3(0.05) : mix(vec3(0.74, 0.42, 0.14), k, 0.25);
    if (abs(p.x) < 0.024 && p.y > 0.46 && p.y < 1.08) s = vec3(0.13, 0.07, 0.04) * (fract(p.y / 0.055) < 0.14 ? 4.0 : 1.0);
    if (abs(p.x) < 0.042 && p.y > 1.05 && p.y < 1.20) s = vec3(0.24, 0.12, 0.06);
    if (abs(p.x) < 0.07 && abs(p.y - 0.17) < 0.016) s = vec3(0.10);
    if (s.x >= 0.0) { t = tp; c = s; }
  }
  if (t < t0) glow = 0.0;
}
/** What stands in the right-hand corner: 1 a dog in its basket, 2 an aquarium, 3 a record player, 4 a big plant. */
void homeRight(vec3 o, vec3 rd, float D, float what, float seed, vec3 wood, vec3 k, inout float t, inout vec3 c, inout float glow) {
  if (what < 0.5) return;
  vec2 p; float tp, t0 = t;
  if (what < 1.5) {
    if (homeFlat(o, rd, vec3(4.95, 0.0, D - 1.05), t, p, tp) && p.y > 0.0) {
      vec3 fur = homePick(homeHash(seed, 19.0), vec3(0.62, 0.36, 0.14), vec3(0.10, 0.09, 0.09), vec3(0.82, 0.76, 0.64), vec3(0.34, 0.20, 0.12)), s = vec3(-1.0);
      vec2 h = p - vec2(-0.20, 0.31);
      if (length((p - vec2(0.08, 0.17)) * vec2(0.62, 1.0)) < 0.17) s = fur;
      if (length(h * vec2(0.85, 1.0)) < 0.115) s = fur * 1.12;
      if (length((h - vec2(-0.11, -0.03)) * vec2(0.8, 1.2)) < 0.062) s = fur * 1.25;
      if (length((h - vec2(0.075, -0.02)) * vec2(1.7, 0.85)) < 0.085) s = fur * 0.6;
      if (length(h - vec2(-0.165, -0.015)) < 0.022 || length(h - vec2(-0.055, 0.03)) < 0.014) s = vec3(0.03);
      if (abs(p.x) < 0.40 - 0.35 * max(0.0, 0.17 - p.y) && p.y < 0.15 + 0.03 * smoothstep(0.25, 0.40, abs(p.x))) s = k * (0.75 + 0.35 * step(0.5, fract(p.x / 0.07 + 0.5 * floor(p.y / 0.045))));
      if (s.x >= 0.0) { t = tp; c = s; }
    }
  } else if (what < 2.5) {
    homeBox(o, rd, vec3(5.05, 0.33, D - 0.32), vec3(0.42, 0.33, 0.20), wood * 0.9, t, c);
    if (homeBox(o, rd, vec3(5.05, 0.90, D - 0.32), vec3(0.38, 0.23, 0.17), vec3(0.10, 0.36, 0.44), t, c)) {
      vec3 h = o + rd * t; p = (h.xy - vec2(5.05, 0.90)) / vec2(0.38, 0.23); glow = 1.0;
      c = p.y > 0.90 ? vec3(0.06) : mix(vec3(0.05, 0.26, 0.36), vec3(0.32, 0.74, 0.80), 0.5 + 0.5 * p.y);
      if (p.y < -0.72 + 0.06 * sin(p.x * 9.0)) c = vec3(0.70, 0.58, 0.36);
      else if (abs(p.x + 0.62 + 0.10 * sin(p.y * 6.0)) < 0.05 || abs(p.x + 0.42 + 0.08 * sin(p.y * 7.0 + 2.0)) < 0.04 || (p.y < 0.1 && abs(p.x - 0.70 + 0.08 * sin(p.y * 8.0)) < 0.05)) c = vec3(0.12, 0.44, 0.16);
      for (int i = 0; i < 4; i++) {
        float a = float(i), dir = mod(a, 2.0) < 0.5 ? 1.0 : -1.0; vec2 q = p - vec2(-0.25 + 0.27 * a, 0.45 - 0.62 * fract(a * 0.618 + seed)); q.x *= dir;
        if (length(q * vec2(1.0, 1.25)) < 0.115 || (q.x < -0.07 && q.x > -0.20 && abs(q.y) < -0.55 * (q.x + 0.06))) c = i == 1 ? vec3(1.0, 0.82, 0.20) : i == 3 ? vec3(0.92, 0.92, 0.88) : vec3(1.05, 0.42, 0.10);
      }
      return;
    }
  } else if (what < 3.5) {
    // Records under it, the lid up, a disc turning.
    if (homeBox(o, rd, vec3(5.05, 0.36, D - 0.30), vec3(0.44, 0.32, 0.22), wood * 1.1, t, c)) { vec3 h = o + rd * t; p = h.xy - vec2(5.05, 0.36); if (h.z < D - 0.51 && abs(p.x) < 0.40 && abs(p.y) < 0.27 && abs(p.x) > 0.015) { float i = floor(p.x / 0.017); c = homePick(homeHash(i, seed), vec3(0.70, 0.20, 0.14), vec3(0.16, 0.34, 0.50), vec3(0.80, 0.64, 0.24), vec3(0.78, 0.75, 0.68)) * (p.y > 0.20 ? 0.12 : 0.8); } }
    homeBox(o, rd, vec3(5.05, 0.73, D - 0.30), vec3(0.24, 0.05, 0.18), vec3(0.16), t, c);
    if (homeFlat(o, rd, vec3(5.05, 0.98, D - 0.20), t, p, tp) && max(abs(p.x) - 0.24, abs(p.y) - 0.19) < 0.0) { float r = length(p); t = tp; c = r < 0.165 ? (r < 0.055 ? k * 1.2 : vec3(0.05) + 0.05 * step(0.5, fract(r * 60.0)) + 0.10 * smoothstep(0.95, 1.0, abs(cos(atan(p.y, p.x) - 0.7)))) : vec3(0.58, 0.62, 0.64); }
  } else homeGreens(o, rd, D, 2.0, seed, k, k, t, c);
  if (t < t0) glow = 0.0;
}
/** Things on the window sill besides plants, q from the middle of their foot: 1 a cat, 2 tulips, 3 little canal houses, 4 a model ship, 5 candles. */
vec3 homeSillThing(vec3 c, vec2 q, float what, float h) {
  if (abs(q.x) > 0.30 || q.y < 0.0 || q.y > 0.48) return c;
  if (what < 1.5) {
    vec3 fur = homePick(h, vec3(0.70, 0.36, 0.10), vec3(0.055, 0.052, 0.055), vec3(0.40, 0.37, 0.33), vec3(0.84, 0.81, 0.75)); vec2 e = vec2(abs(q.x - 0.015), q.y - 0.305);
    bool body = length((q - vec2(0.0, 0.115)) * vec2(1.25, 0.85)) < 0.125 && q.y > 0.0, head = length(e * vec2(0.9, 1.05)) < 0.070, ear = e.x > 0.012 && e.x < 0.064 && e.y > 0.03 && e.y < 0.110 - 1.3 * abs(e.x - 0.043);
    bool tail = abs(length(q - vec2(0.12, 0.075)) - 0.075) < 0.017 && q.x > 0.10;
    if (!(body || head || ear || tail)) return c;
    float stripe = step(0.62, fract(q.y * 21.0 + 1.5 * abs(q.x)));
    vec3 s = fur * (1.0 - 0.28 * stripe * step(0.1, fur.r));
    if (length(e - vec2(0.027, 0.008)) < 0.0125) s = abs(e.x - 0.027) < 0.004 ? vec3(0.02) : vec3(0.62, 0.72, 0.16);
    if (length(e - vec2(0.0, -0.022)) < 0.009) s = vec3(0.72, 0.34, 0.32);
    if (length((q - vec2(0.0, 0.17)) * vec2(1.6, 1.0)) < 0.055 && h > 0.25) s = mix(s, vec3(0.84, 0.81, 0.75), 0.8);
    return s * 0.92;
  }
  if (what < 2.5) {
    vec3 k = homePick(h, vec3(0.82, 0.10, 0.12), vec3(0.95, 0.70, 0.12), vec3(0.86, 0.36, 0.52), vec3(0.46, 0.16, 0.48));
    for (int i = 0; i < 5; i++) {
      float a = (float(i) - 2.0) * 0.23; vec2 top = vec2(sin(a) * 0.30, 0.13 + 0.24 * cos(a) + 0.02 * sin(float(i) * 2.7)), v = q - top;
      if (length(v * vec2(1.25, 0.85)) < 0.034 && !(v.y > 0.018 && abs(abs(v.x) - 0.010) < 0.004)) return k * (0.75 + 9.0 * max(0.0, 0.03 - abs(v.x + 0.008)));
      if (homeSeg(q, vec2(0.0, 0.12), top) < 0.0065) return vec3(0.14, 0.36, 0.12);
    }
    float w = 0.040 + 0.028 * sin(clamp(q.y / 0.15, 0.0, 1.0) * 3.6);
    return q.y < 0.15 && abs(q.x) < w ? (abs(q.y - 0.075) < 0.03 && fract(q.x * 36.0) < 0.45 ? vec3(0.12, 0.24, 0.56) : vec3(0.82, 0.83, 0.82) * (1.0 - 3.0 * abs(q.x + 0.015))) : c;
  }
  if (what < 3.5) {
    float i = floor(q.x / 0.105 + 0.5), x = q.x - i * 0.105, r = homeHash(i + 5.0, h), tall = 0.17 + 0.06 * r, y = q.y;
    if (abs(i) > 2.0 || abs(x) > 0.048) return c;
    float g = r < 0.35 ? 0.055 - floor(abs(x) / 0.012) * 0.014 : r < 0.7 ? 0.075 - 1.5 * abs(x) : abs(x) < 0.022 ? 0.060 : 0.0;
    if (y > tall + g) return c;
    vec3 k = r < 0.2 ? vec3(0.58, 0.20, 0.13) : r < 0.45 ? vec3(0.16, 0.28, 0.55) : r < 0.7 ? vec3(0.80, 0.80, 0.77) : vec3(0.24, 0.36, 0.28);
    vec2 w = vec2(abs(abs(x) - 0.020), fract(y / 0.052) * 0.052 - 0.030);
    if (y < 0.040 && abs(x) < 0.011) return vec3(0.10);
    if (w.x < 0.010 && abs(w.y) < 0.014 && y < tall && y > 0.045) return r > 0.45 && r < 0.7 ? vec3(0.16, 0.28, 0.55) : vec3(1.0, 0.84, 0.50);
    return abs(y - tall) < 0.005 ? vec3(0.86) : k;
  }
  if (what < 4.5) {
    if (abs(q.x) < 0.12 && q.y < 0.020) return vec3(0.30, 0.18, 0.10);
    if (abs(abs(q.x) - 0.07) < 0.006 && q.y < 0.05) return vec3(0.30, 0.18, 0.10);
    if (q.y > 0.045 && q.y < 0.105 + 0.9 * q.x * q.x && abs(q.x - 0.01) < 0.15 + 0.6 * (q.y - 0.07)) return q.y > 0.085 ? HOME_GOLD * 0.8 : vec3(0.36, 0.17, 0.08);
    for (int i = 0; i < 3; i++) {
      float x = q.x - (float(i) - 1.0) * 0.098, top = i == 1 ? 0.42 : 0.36, y = (q.y - 0.12) / (top - 0.14);
      if (q.y > top - 0.012 && q.y < top + 0.022 && x > 0.0 && x < 0.05) return i == 1 ? vec3(0.95, 0.42, 0.06) : vec3(0.16, 0.28, 0.55);
      if (y > 0.0 && y < 1.0 && fract(y * 2.0) > 0.09 && x < 0.018 + 0.028 * sin(3.1416 * fract(y * 2.0)) && x > -0.040 + 0.014 * y) return vec3(0.88, 0.84, 0.74) * (0.85 + 0.15 * sin(3.1416 * fract(y * 2.0)));
      if (abs(x) < 0.0045 && q.y > 0.09 && q.y < top + 0.02) return vec3(0.26, 0.15, 0.08);
    }
    return c;
  }
  float i = clamp(floor(q.x / 0.095 + 0.5), -1.0, 1.0), x = q.x - i * 0.095, top = 0.27 - 0.06 * abs(i) + 0.03 * h;
  if (length(vec2(x, (q.y - top - 0.030) * 0.5)) < 0.0115) return vec3(1.45, 1.12, 0.55);
  if (abs(x) < 0.0115 && q.y < top && q.y > 0.09) return vec3(0.90, 0.86, 0.76);
  return q.y < 0.09 && abs(x) < (q.y < 0.014 ? 0.036 : q.y > 0.078 ? 0.022 : 0.007) ? HOME_GOLD : c;
}`;

/** The furniture of the four rooms past the first six, ordinary and grand; after the parts of look/homeGrand.ts in the shader text. */
export const HOME_MORE_GLSL = /* glsl */ `
/** 6 a playroom, 7 a painter's room, 8 a room full of plants, 9 a bike workshop. */
void homeMoreRoom(vec3 o, vec3 rd, float H, float D, float kind, float seed, vec3 wall, vec3 cloth, vec3 pillow, vec3 wood, inout float t, inout vec3 c) {
  vec2 p; float tp;
  if (kind < 6.5) {
    // Flags on a string, a striped tent, a chest of toys, a tower of blocks, a ball and a small table.
    if (homeFlat(o, rd, vec3(1.3, 2.22, D - 0.06), t, p, tp) && abs(p.x) < 1.75) {
      float sag = 0.10 * p.x * p.x - 0.22, i = floor(p.x / 0.25), x = abs(fract(p.x / 0.25) - 0.5) * 0.25, y = p.y - sag;
      if (abs(y) < 0.008) { t = tp; c = vec3(0.85); } else if (y < 0.0 && y > -0.21 + 2.0 * x) { t = tp; c = homePick(homeHash(i, 3.0), vec3(0.84, 0.26, 0.16), vec3(0.95, 0.72, 0.20), vec3(0.20, 0.50, 0.60), vec3(0.44, 0.62, 0.30)); }
    }
    if (homeFlat(o, rd, vec3(0.65, 0.0, D - 0.75), t, p, tp) && p.y > 0.0 && p.y < 1.75) {
      float w = 0.66 * (1.0 - p.y / 1.58);
      if (abs(p.x) < w) { t = tp; bool open = abs(p.x) < 0.30 * (1.0 - p.y / 1.10); c = open ? cloth * 0.22 : fract(p.y / 0.26) < 0.5 ? vec3(0.88, 0.84, 0.76) : cloth * 1.15; if (open && length((p - vec2(0.02, 0.16)) * vec2(0.8, 1.0)) < 0.13) c = vec3(0.60, 0.38, 0.18); if (open && length(vec2(abs(p.x - 0.02) - 0.07, p.y - 0.30)) < 0.035) c = vec3(0.60, 0.38, 0.18); if (open && length(p - vec2(0.02, 0.26)) < 0.075) c = length(vec2(abs(p.x - 0.02) - 0.028, p.y - 0.28)) < 0.011 ? vec3(0.03) : vec3(0.68, 0.45, 0.22); }
      else if (p.y > 1.40 && abs(abs(p.x) - 0.42 * (p.y - 1.55)) < 0.016 && p.y > 1.55) { t = tp; c = wood * 1.3; }
    }
    if (homeBox(o, rd, vec3(2.25, 0.42, D - 0.24), vec3(0.62, 0.42, 0.22), vec3(0.86, 0.84, 0.79), t, c)) { vec3 h = o + rd * t; vec2 q = vec2((h.x - 1.63) / 0.4133, h.y / 0.42), i = floor(q), f = abs(fract(q) - 0.5); if (h.z < D - 0.45 && max(f.x, f.y) < 0.43) c = homePick(homeHash(i.x + 2.0, i.y + seed), vec3(0.84, 0.30, 0.18), vec3(0.94, 0.70, 0.22), vec3(0.18, 0.46, 0.58), vec3(0.42, 0.60, 0.32)) * (f.y < 0.08 && f.x < 0.14 ? 0.35 : 0.9); }
    for (int i = 0; i < 5; i++) { float a = float(i); homeBox(o, rd, vec3(1.95 + 0.035 * sin(a * 2.3 + seed * 9.0), 0.10 + 0.17 * a, D - 1.65), vec3(0.085), homePick(fract(a * 0.381), vec3(0.90, 0.32, 0.18), vec3(0.98, 0.76, 0.24), vec3(0.20, 0.52, 0.64), vec3(0.48, 0.68, 0.34)), t, c); }
    if (homeFlat(o, rd, vec3(2.75, 0.20, D - 1.9), t, p, tp) && length(p) < 0.20) { t = tp; c = (fract(atan(p.y, p.x + 0.05) / 1.5708) < 0.5 ? vec3(0.90, 0.25, 0.18) : vec3(0.92, 0.89, 0.82)) * (1.1 - 9.0 * dot(p + vec2(0.05, -0.05), p + vec2(0.05, -0.05))); }
    homeBox(o, rd, vec3(3.75, 0.46, D - 1.7), vec3(0.42, 0.02, 0.30), wood * 1.5, t, c); homeLegs(o, rd, 3.75, D - 1.9, 0.36, 0.45, wood * 1.2, t, c);
    homeBox(o, rd, vec3(3.45, 0.24, D - 2.2), vec3(0.14, 0.03, 0.14), cloth * 1.2, t, c); homeBox(o, rd, vec3(4.05, 0.24, D - 2.2), vec3(0.14, 0.03, 0.14), pillow, t, c); homeLegs(o, rd, 3.45, D - 2.32, 0.11, 0.22, wood, t, c); homeLegs(o, rd, 4.05, D - 2.32, 0.11, 0.22, wood, t, c);
  } else if (kind < 7.5) {
    // Two easels with work on them, canvases against the wall, a table of pots and brushes, a stool.
    for (int i = 0; i < 2; i++) {
      float a = float(i); vec3 at = vec3(1.15 + 1.85 * a, 0.0, D - 1.45 - 0.45 * a);
      if (!homeFlat(o, rd, at, t, p, tp) || p.y < 0.0 || p.y > 2.0) continue;
      vec2 m = i == 0 ? vec2(0.52, 0.38) : vec2(0.32, 0.43), q = p - vec2(0.0, 0.78 + m.y); vec2 e = abs(q) - m;
      if (max(e.x, e.y) < 0.0) { t = tp; vec2 foot = vec2(0.004 * tp); bool bare = i == 1 && q.y > 0.12 + 0.05 * sin(q.x * 30.0), rim = max(e.x, e.y) > -0.02; c = bare ? vec3(0.88, 0.86, 0.80) : rim ? vec3(0.86, 0.84, 0.78) : mix(cloth, pillow, step(q.x, q.y)); homeHang(i == 0 ? homeLandscape(seed, 1.0) : homePortrait(seed, 2.0), q / m, 2.0 * m, foot, tp, bare || rim ? 0.0 : 1.0); }
      else if (homeSeg(vec2(abs(p.x), p.y), vec2(0.34, 0.0), vec2(0.06, 1.85)) < 0.020 || (abs(p.y - 0.76) < 0.022 && abs(p.x) < 0.42)) { t = tp; c = wood * 1.35; }
    }
    if (homeFlat(o, rd, vec3(0.05, 0.0, D - 0.20), t, p, tp) && p.y > 0.0) for (int i = 0; i < 3; i++) { vec2 m = vec2(0.24 + 0.05 * float(i), 0.30 + 0.09 * float(i)), q = p - vec2(-0.25 + 0.22 * float(i), m.y), e = abs(q) - m; if (max(e.x, e.y) < 0.0) { t = tp; bool rim = max(e.x, e.y) > -0.012; c = rim ? vec3(0.70, 0.62, 0.48) : i == 0 ? vec3(0.84, 0.81, 0.74) : cloth; homeHang(homePortrait(seed, 3.0 + float(i)), q / m, 2.0 * m, vec2(0.004 * tp), tp, rim || i == 0 ? 0.0 : 1.0); break; } }
    homeBox(o, rd, vec3(2.15, 0.74, D - 0.36), vec3(0.62, 0.03, 0.28), wood * 1.3, t, c); homeLegs(o, rd, 2.15, D - 0.60, 0.55, 0.72, wood, t, c);
    if (homeFlat(o, rd, vec3(2.15, 0.77, D - 0.42), t, p, tp) && p.y > 0.0 && abs(p.x) < 0.55) {
      float i = floor(p.x / 0.17), x = (fract(p.x / 0.17) - 0.5) * 0.17, h = homeHash(i, seed);
      if (abs(x) < 0.055 && p.y < 0.13) { t = tp; c = p.y > 0.095 ? homePick(h, vec3(0.86, 0.22, 0.14), vec3(0.96, 0.74, 0.16), vec3(0.14, 0.36, 0.66), vec3(0.30, 0.56, 0.28)) : vec3(0.74, 0.74, 0.72); }
      else if (h > 0.4 && p.y < 0.32 && p.y > 0.12 && min(abs(x - 0.25 * (p.y - 0.12)), abs(x + 0.18 * (p.y - 0.12))) < 0.007) { t = tp; c = p.y > 0.28 ? vec3(0.22, 0.12, 0.07) : wood * 1.5; }
    }
    homeBox(o, rd, vec3(2.15, 0.56, D - 1.75), vec3(0.17, 0.025, 0.17), wood * 1.2, t, c); homeLegs(o, rd, 2.15, D - 1.88, 0.14, 0.54, wood * 0.8, t, c);
  } else if (kind < 8.5) {
    // Plants on the floor, on a rack and hanging, with one cane chair among them.
    homeGreens(o, rd, D, 0.0, seed, cloth, pillow, t, c);
    homeBox(o, rd, vec3(1.3, 0.62, D - 0.26), vec3(0.62, 0.02, 0.20), wood * 1.4, t, c); homeBox(o, rd, vec3(1.3, 1.22, D - 0.26), vec3(0.62, 0.02, 0.20), wood * 1.4, t, c); homeLegs(o, rd, 1.3, D - 0.44, 0.60, 1.22, wood, t, c);
    for (int i = 0; i < 2; i++) if (homeFlat(o, rd, vec3(0.45 + 3.1 * float(i), H - 0.75, D - 1.2 - 0.4 * float(i)), t, p, tp) && abs(p.x) < 0.30 && p.y > -0.75) {
      if (length(p * vec2(1.0, 1.3)) < 0.15 && p.y < 0.05) { t = tp; c = vec3(0.82, 0.78, 0.70); }
      else if (p.y > 0.0 && abs(abs(p.x) - 0.14 * (1.0 - p.y / 0.75)) < 0.007) { t = tp; c = vec3(0.60, 0.50, 0.36); }
      else { float k = floor(p.x / 0.075 + 0.5), x = p.x - k * 0.075 - 0.012 * sin(p.y * 22.0 + k), l = 0.35 + 0.36 * homeHash(k, seed + float(i)); if (abs(k) < 3.5 && p.y < 0.10 && p.y > -l && abs(x) < 0.030 * abs(sin(p.y * 26.0 + k))) { t = tp; c = mix(vec3(0.08, 0.26, 0.09), vec3(0.32, 0.56, 0.20), homeHash(k, floor(p.y * 8.3))); } }
    }
    homeSeat(1.95, D - 1.5, 0.28, 0.0, vec3(0.72, 0.52, 0.28), cloth);
  } else {
    // A bike on the wall, one on the stand, a bench under a board of tools, wheels.
    homeBike(o, rd, vec3(1.0, 1.40, D - 0.14), cloth * 1.25, t, c);
    homeBike(o, rd, vec3(1.55, 0.06, D - 1.55), pillow, t, c);
    if (homeFlat(o, rd, vec3(1.55, 0.0, D - 1.52), t, p, tp) && p.y > 0.0 && homeSeg(vec2(abs(p.x + 0.56), p.y), vec2(0.17, 0.0), vec2(0.0, 0.38)) < 0.013) { t = tp; c = vec3(0.30); }
    if (homeFlat(o, rd, vec3(2.62, 1.65, D - 0.05), t, p, tp) && abs(p.x) < 0.42 && abs(p.y) < 0.36) {
      vec2 i = floor(p / vec2(0.21, 0.36)), q = p - (i + 0.5) * vec2(0.21, 0.36); float h = homeHash(i.x + 4.0, i.y + 2.0); t = tp; c = vec3(0.70, 0.56, 0.38) * (length(fract(p / 0.07) - 0.5) < 0.12 ? 0.75 : 1.0);
      if (h < 0.35 ? abs(length(q - vec2(0.0, 0.07)) - 0.035) < 0.014 || (abs(q.x) < 0.012 && q.y < 0.05 && q.y > -0.13) : h < 0.7 ? (abs(q.x) < 0.012 && abs(q.y) < 0.12) || (abs(q.x) < 0.055 && abs(q.y - 0.10) < 0.022) : (abs(q.x) < 0.018 && q.y < 0.0 && q.y > -0.12) || (abs(q.x) < 0.007 && q.y > 0.0 && q.y < 0.13)) c = h < 0.7 ? vec3(0.32, 0.33, 0.35) : vec3(0.80, 0.22, 0.12);
    }
    homeBox(o, rd, vec3(2.55, 0.86, D - 0.32), vec3(0.62, 0.035, 0.28), wood * 1.4, t, c); homeLegs(o, rd, 2.55, D - 0.56, 0.55, 0.84, wood * 0.9, t, c); homeBox(o, rd, vec3(2.55, 0.35, D - 0.30), vec3(0.55, 0.02, 0.22), wood, t, c);
    homeBox(o, rd, vec3(2.30, 0.96, D - 0.34), vec3(0.17, 0.065, 0.10), vec3(0.78, 0.20, 0.12), t, c); homeBox(o, rd, vec3(2.75, 0.45, D - 0.32), vec3(0.18, 0.08, 0.13), cloth, t, c);
    for (int i = 0; i < 2; i++) if (homeFlat(o, rd, vec3(4.55 + 0.22 * float(i), 0.34, D - 0.60 - 0.18 * float(i)), t, p, tp)) { float r = length(p), a = atan(p.y, p.x); if (abs(r - 0.315) < 0.024 || r < 0.032 || (r < 0.30 && abs(fract(a / 0.3927 + 0.5) - 0.5) * r < 0.012)) { t = tp; c = r > 0.30 ? vec3(0.06) : vec3(0.66); } }
  }
}
/** 6 a winter garden, 7 a billiard room, 8 a sculpture gallery, 9 a bar with a wall of bottles. */
void homeMoreGrand(vec3 o, vec3 rd, float H, float D, float kind, float seed, float right, vec3 wall, vec3 cloth, vec3 second, vec3 wood, inout float t, inout vec3 c, inout float glow) {
  vec2 p; float tp, t0 = t; vec3 stone = vec3(0.88, 0.86, 0.82), blue = vec3(0.18, 0.32, 0.58);
  if (kind < 6.5) {
    // Palms in glazed tubs round a small fountain, an iron table for two.
    homeGreens(o, rd, D, 1.0, seed, blue, stone, t, c);
    if (homeFlat(o, rd, vec3(1.75, 0.0, D - 1.45), t, p, tp) && p.y > 0.0 && p.y < 1.55) {
      p.x = abs(p.x); vec3 s = vec3(-1.0);
      if (p.y < 0.34 && p.x < 0.62 - 0.10 * step(p.y, 0.27)) s = p.y > 0.27 ? stone : blue * (abs(fract(p.x / 0.14) - 0.5) + abs(fract(p.y / 0.14) - 0.5) < 0.32 ? 2.4 : 1.1);
      else if (p.x < 0.055 + 0.03 * sin(p.y * 14.0) && p.y < 0.98) s = stone * 0.92;
      if (p.y > 0.80 && p.y < 0.93 && p.x < 0.10 + 1.7 * (p.y - 0.80)) s = homeMarble(p * 2.0, stone);
      if (abs(p.x - 0.27 * sqrt(max(0.0, 1.30 - p.y)) * 1.25) < 0.012 + 0.010 * sin(p.y * 60.0) && p.y > 0.34 && p.y < 1.30) s = vec3(0.50, 0.78, 0.95);
      if (s.x >= 0.0) { t = tp; c = s; }
    }
    homeBox(o, rd, vec3(3.95, 0.72, D - 2.2), vec3(0.36, 0.015, 0.30), vec3(0.88), t, c); homeLegs(o, rd, 3.95, D - 2.2, 0.03, 0.71, vec3(0.82), t, c);
    homeSeat(3.42, D - 2.1, 0.0, 2.0, vec3(0.80), vec3(0.0)); homeSeat(4.48, D - 2.1, 0.0, 2.0, vec3(0.80), vec3(0.0)); homeVase(vec3(3.95, 0.735, D - 2.2), blue, second, 0.5);
  } else if (kind < 7.5) {
    // The table on turned legs, balls in play, a cue left on it, a rack of cues on the wall.
    if (homeFlat(o, rd, vec3(0.35, 1.45, D - 0.05), t, p, tp) && abs(p.x) < 0.36 && abs(p.y) < 0.62) { float x = abs(fract((p.x + 0.36) / 0.12) - 0.5) * 0.12; if (abs(abs(p.y) - 0.52) < 0.045) { t = tp; c = wood * 0.9; } else if (x < 0.013) { t = tp; c = p.y < -0.1 ? vec3(0.22, 0.09, 0.05) : vec3(0.78, 0.60, 0.34); } }
    float z = D - 2.0;
    if (homeBox(o, rd, vec3(2.0, 0.80, z), vec3(1.25, 0.085, 0.66), wood * 1.05, t, c)) {
      vec3 h = o + rd * t; vec2 q = h.xz - vec2(2.0, z), e = vec2(1.25, 0.66) - abs(q);
      if (h.y > 0.88 && min(e.x, e.y) > 0.09) {
        c = vec3(0.05, 0.42, 0.24);
        if (homeSeg(q, vec2(-0.75, -0.42), vec2(0.35, -0.24)) < 0.014) c = vec3(0.80, 0.62, 0.36);
      }
      if (h.y > 0.88 && length(vec2(min(e.x, abs(q.x)) - (e.x < abs(q.x) ? 0.07 : 0.0), e.y - 0.07)) < 0.065) c = vec3(0.03);
      if (h.y < 0.88 && abs(h.y - 0.80) < 0.008) c = HOME_GOLD;
    }
    for (int i = 0; i < 7; i++) {
      float a = float(i); vec3 at = i == 0 ? vec3(1.25, 0.915, z - 0.10) : vec3(2.05 + 0.75 * homeHash(a, seed), 0.915, z - 0.36 + 0.72 * homeHash(a + 9.0, seed));
      if (homeFlat(o, rd, at, t, p, tp) && length(p) < 0.036) { t = tp; c = (i == 0 ? vec3(0.95, 0.93, 0.86) : homePal(a - 1.0, vec3(0.95, 0.74, 0.10), vec3(0.12, 0.24, 0.66), vec3(0.82, 0.12, 0.10), vec3(0.40, 0.14, 0.44), vec3(0.95, 0.44, 0.08), vec3(0.05))) * (length(p - vec2(-0.010, 0.013)) < 0.010 ? 2.0 : 1.0); }
    }
    for (int i = 0; i < 2; i++) { float s = float(i) * 2.0 - 1.0; if (homeFlat(o, rd, vec3(2.0, 0.0, z + 0.50 * s), t, p, tp) && p.y > 0.0 && p.y < 0.72 && abs(abs(p.x) - 1.05) < 0.055 + 0.030 * sin(p.y * 15.0)) { t = tp; c = wood * (0.95 - 0.2 * s); } }
    if (right < 0.5) homeSeat(4.15, D - 1.4, 0.0, 4.0, cloth, vec3(0.0));
  } else if (kind < 8.5) {
    // Three works on white plinths: a tulip taller than its plinth, a stack of pebbles, a looped ribbon.
    for (int i = 0; i < 3; i++) {
      float a = float(i), x = 0.35 + 1.35 * a, z = D - 1.15 - 0.75 * mod(a, 2.0), h = i == 1 ? 0.42 : 0.62;
      homeBox(o, rd, vec3(x, h, z), vec3(0.25, h, 0.25), vec3(0.90, 0.89, 0.86), t, c);
      if (!homeFlat(o, rd, vec3(x, 2.0 * h, z), t, p, tp) || p.y < 0.0 || p.y > 1.15 || abs(p.x) > 0.42) continue;
      vec3 s = vec3(-1.0); float sh = 1.15 - 1.3 * length(p - vec2(-0.08, 0.55));
      if (i == 0) {
        vec2 v = p - vec2(0.0, 0.70); float w = 0.19 * sqrt(max(0.0, 1.0 - pow((v.y + 0.02) / 0.23, 2.0)));
        if (abs(p.x) < 0.018 && p.y < 0.55) s = vec3(0.16, 0.46, 0.20);
        if (length((p - vec2(0.13 * sign(p.x), 0.24)) * mat2(0.92, 0.39 * sign(p.x), -0.39 * sign(p.x), 0.92) * vec2(3.2, 1.0)) < 0.23) s = vec3(0.18, 0.52, 0.24);
        if (v.y < 0.23 && v.y > -0.25 && abs(v.x) < max(w, step(0.0, v.y) * 0.19) && v.y < 0.13 + 0.10 * abs(cos(v.x * 16.5))) s = mix(cloth, vec3(0.95, 0.22, 0.20), 0.6) * (abs(abs(v.x) - 0.065) < 0.008 && v.y > -0.05 ? 0.7 : 1.15);
      } else if (i == 1) {
        for (int j = 0; j < 4; j++) { float b = float(j); vec2 v = p - vec2(0.035 * sin(b * 2.6 + seed * 8.0), 0.11 + 0.205 * b - 0.012 * b * b); if (length(v * vec2(0.52 + 0.10 * b, 1.0)) < 0.112 - 0.010 * b) s = homePick(fract(b * 0.31), vec3(0.96, 0.62, 0.18), vec3(0.92, 0.40, 0.44), vec3(0.24, 0.60, 0.66), vec3(0.94, 0.90, 0.82)) * (1.1 - 2.0 * abs(v.y - 0.03)); }
      } else {
        float r = min(abs(length(p - vec2(0.0, 0.27)) - 0.21), min(abs(length((p - vec2(0.05, 0.62)) * vec2(1.0, 1.1)) - 0.17), abs(length(p - vec2(-0.05, 0.90)) - 0.11)));
        if (r < 0.045) s = mix(HOME_GOLD, second, 0.35) * (1.35 - 14.0 * r);
      }
      if (s.x >= 0.0) { t = tp; c = i == 2 ? s : s * max(sh, 0.6); }
    }
    homeBox(o, rd, vec3(3.85, 0.42, D - 2.1), vec3(0.62, 0.05, 0.24), cloth, t, c); homeLegs(o, rd, 3.85, D - 2.3, 0.54, 0.38, HOME_GOLD, t, c);
  } else {
    // Lit shelves of bottles behind a panelled bar with a brass rail, and three stools.
    if (homeFlat(o, rd, vec3(1.55, 1.05, D - 0.10), t, p, tp) && abs(p.x) < 1.30 && p.y > 0.0 && p.y < 1.45) {
      float r = p.y / 0.36, i = floor(p.x / 0.105), row = floor(r), y = fract(r) * 0.36, x = abs(fract(p.x / 0.105) - 0.5) * 0.105, h = homeHash(i + 40.0, row + seed), top = 0.18 + 0.09 * h;
      t = tp; glow = 1.0; c = vec3(1.10, 0.82, 0.46) * (0.62 + 0.5 * y);
      if (y < 0.022 || abs(p.x) > 1.27) { c = wood * 0.6; glow = 0.0; }
      else if (h > 0.10 && y < top && x < (y < top * 0.62 ? 0.034 : y < top * 0.74 ? 0.034 - 0.30 * (y - top * 0.62) : 0.012)) { c = homePick(fract(h * 7.0), vec3(0.10, 0.34, 0.16), vec3(0.62, 0.26, 0.06), vec3(0.34, 0.06, 0.10), vec3(0.62, 0.78, 0.80)) * (x < 0.010 ? 1.3 : 0.9); if (y > 0.06 && y < 0.11) c = vec3(0.92, 0.88, 0.76); if (y > top - 0.02) c = HOME_GOLD; }
    }
    if (homeBox(o, rd, vec3(1.55, 0.52, D - 1.25), vec3(1.35, 0.52, 0.24), mix(cloth, vec3(0.05), 0.25), t, c)) { glow = 0.0; vec3 h = o + rd * t; vec2 a = abs(vec2((fract((h.x - 0.2) / 0.54) - 0.5) * 0.54, h.y - 0.56)) - vec2(0.21, 0.34); if (abs(max(a.x, a.y)) < 0.012) c = HOME_GOLD; }
    float t1 = t; if (homeBox(o, rd, vec3(1.55, 1.07, D - 1.27), vec3(1.45, 0.03, 0.34), stone, t, c)) c = homeMarble((o + rd * t).xz * 1.4, c);
    homeBox(o, rd, vec3(1.55, 0.20, D - 1.58), vec3(1.30, 0.016, 0.016), HOME_GOLD * 1.2, t, c);
    if (homeFlat(o, rd, vec3(0.65, 1.10, D - 1.3), t, p, tp) && p.y > 0.0) for (int i = 0; i < 3; i++) { vec2 q = vec2(abs(p.x - 0.16 * float(i)), p.y); if (q.y < 0.012 ? q.x < 0.036 : q.y < 0.09 ? q.x < 0.005 : q.y < 0.18 && q.x < 0.5 * (q.y - 0.085) + 0.008) { t = tp; c = q.y > 0.13 && q.y < 0.165 ? vec3(0.95, 0.52, 0.20) : vec3(0.80, 0.86, 0.88); } }
    homeVase(vec3(2.55, 1.10, D - 1.3), HOME_GOLD, second, 0.62);
    for (int i = 0; i < 3; i++) { float x = 0.75 + 0.8 * float(i); homeBox(o, rd, vec3(x, 0.74, D - 1.95), vec3(0.19, 0.045, 0.18), second, t, c); homeBox(o, rd, vec3(x, 0.92, D - 2.11), vec3(0.19, 0.09, 0.02), second * 0.92, t, c); homeLegs(o, rd, x, D - 2.08, 0.15, 0.70, HOME_GOLD, t, c); }
    if (right < 0.5) homeSeat(4.2, D - 1.5, 0.0, 4.0, cloth, vec3(0.0));
    if (t < t1) glow = 0.0;
    return;
  }
  if (t < t0) glow = 0.0;
}`;
