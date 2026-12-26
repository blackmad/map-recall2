window.ROOMS = {
 "version": "ce47f829",
 "taste": {
  "kind": [
   "Sitting room",
   "TV room",
   "Dining room",
   "Kitchen",
   "Study",
   "Sofa and dining table"
  ],
  "wall": [
   "Cream",
   "Sage",
   "Terracotta",
   "Blue",
   "White",
   "Dark green"
  ],
  "cloth": [
   "Teal",
   "Rust",
   "Oatmeal",
   "Mustard",
   "Navy",
   "Pink"
  ],
  "wood": [
   "Walnut",
   "Oak",
   "Dark",
   "Pale"
  ],
  "lamp": [
   "Dome",
   "Paper globe",
   "Cone",
   "Drum",
   "Bare bulbs"
  ],
  "back": [
   "Bookcase",
   "Pictures"
  ]
 },
 "grandTaste": {
  "kind": [
   "Salon with fireplace",
   "Music room",
   "Grand dining room",
   "Marble kitchen",
   "Library",
   "Designer lounge"
  ],
  "wall": [
   "Ivory",
   "Powder blue",
   "Bottle green",
   "Aubergine",
   "Pink plaster",
   "Ink blue"
  ],
  "cloth": [
   "Emerald",
   "Sapphire",
   "Burgundy",
   "Gold",
   "Blush",
   "Ivory"
  ],
  "wood": [
   "Walnut",
   "Oak",
   "Dark",
   "Pale"
  ],
  "lamp": [
   "Crystal chandelier",
   "Brass chandelier",
   "Gold ring",
   "Glass globes",
   "Silk drum"
  ],
  "back": [
   "Paintings",
   "Bookcase"
  ]
 },
 "grandRoom": {
  "riseM": 0.4,
  "deepM": 0.6,
  "open": 0.75
 },
 "reflMin": "0.0500",
 "reflGain": "1.4000",
 "glsl": "\nstruct HomeTaste { float kind, wall, cloth, wood, lamp, back; };\nfloat homeHash(float a, float b) { return fract(sin(a * 91.17 + b * 47.53) * 43758.5453); }\nuniform sampler2D homeArt;\nuniform float homeArtReady;\nvec3 homePicture(float i, vec2 q, vec2 m, vec2 foot) {\n  vec2 g = foot / m, e = clamp(0.5 * g, vec2(0.001953), vec2(0.25));\n  vec2 uv = clamp(vec2(0.5 + 0.5 * q.x, 0.5 - 0.5 * q.y), e, 1.0 - e), grid = vec2(4.0, 4.0);\n  return textureGrad(homeArt, (vec2(mod(i, grid.x), floor(i / grid.x)) + uv) / grid, vec2(g.x / grid.x, 0.0), vec2(0.0, g.y / grid.y)).rgb * 1.3;\n}\n/** The k-th landscape or portrait picture of a room: different k, different picture. */\nfloat homeLandscape(float seed, float k) { return mod(floor(homeHash(seed, 21.0) * 8.0) + k, 8.0); }\nfloat homePortrait(float seed, float k) { return 8.0 + mod(floor(homeHash(seed, 22.0) * 8.0) + k, 8.0); }\nvec3 homePick(float h, vec3 a, vec3 b, vec3 c, vec3 d) { return h < 0.25 ? a : h < 0.5 ? b : h < 0.75 ? c : d; }\nvec3 homePal(float i, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, vec3 g) { return i < 0.5 ? a : i < 1.5 ? b : i < 2.5 ? c : i < 3.5 ? d : i < 4.5 ? e : g; }\n/** One colour scheme a house; the kind of room and its back wall change along a long front. */\nHomeTaste homeTasteOf(float house, float at) {\n  float k = homeHash(house, at + 9.0);\n  return HomeTaste(k < 0.2400 ? 0.0 : k < 0.4200 ? 1.0 : k < 0.6000 ? 2.0 : k < 0.7400 ? 3.0 : k < 0.8200 ? 4.0 : 5.0,\n    floor(homeHash(house, 2.0) * 6.0), floor(homeHash(house, 3.0) * 6.0), floor(homeHash(house, 4.0) * 4.0), floor(homeHash(house, 5.0) * 5.0), floor(homeHash(house, at + 31.0) * 2.0));\n}\n/** A box (centre b, half size s) of colour k, if it is nearer than t: top light, front mid, sides dark, edges softly darker. */\nbool homeBox(vec3 o, vec3 rd, vec3 b, vec3 s, vec3 k, inout float t, inout vec3 c) {\n  vec3 inv = 1.0 / rd, m = (b - o) * inv, h = abs(inv) * s, lo = m - h, hi = m + h;\n  float n = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z);\n  if (n > e || n < 0.0 || n >= t) return false;\n  t = n;\n  vec3 p = abs(o + rd * n - b) / s;\n  float sh = lo.y >= n ? (rd.y < 0.0 ? 1.18 : 0.5) : lo.x >= n ? 0.72 : 1.0;\n  vec2 q = lo.y >= n ? p.xz : lo.x >= n ? p.yz : p.xy;\n  c = k * sh * (1.0 - 0.22 * smoothstep(0.86, 1.0, max(q.x, q.y)));\n  return true;\n}\n/** A pair of legs at x = lx +- w, h high, on the plane z. */\nvoid homeLegs(vec3 o, vec3 rd, float lx, float z, float w, float h, vec3 k, inout float t, inout vec3 c) {\n  float tp = (z - o.z) / rd.z; vec2 p = (o + rd * tp).xy;\n  if (tp > 0.0 && tp < t && p.y > 0.0 && p.y < h && abs(abs(p.x - lx) - w) < 0.026) { t = tp; c = k; }\n}\n/** A chair: seat, legs and a slatted back on its far (side 1) or near (side -1) edge. */\nvoid homeChair(vec3 o, vec3 rd, float x, float z, float side, vec3 k, inout float t, inout vec3 c) {\n  homeBox(o, rd, vec3(x, 0.45, z), vec3(0.21, 0.025, 0.20), k * 1.15, t, c);\n  float tp = (z + side * 0.2 - o.z) / rd.z; vec2 p = (o + rd * tp).xy; p.x = abs(p.x - x);\n  if (tp > 0.0 && tp < t && p.x < 0.21 && p.y > 0.0 && p.y < 0.90 && (p.x > 0.175 || p.y > 0.80 || (p.y > 0.60 && p.y < 0.68))) { t = tp; c = k * 0.9; }\n  homeLegs(o, rd, x, z - side * 0.18, 0.185, 0.44, k * 0.8, t, c);\n}\n/** A sofa w half wide whose back is on its far (side 1) or near (side -1) edge, with two cushions. */\nvoid homeSofa(vec3 o, vec3 rd, float x, float z, float w, float side, vec3 k, vec3 pillow, inout float t, inout vec3 c) {\n  if (homeBox(o, rd, vec3(x, 0.29, z), vec3(w, 0.16, 0.42), k, t, c) && abs(o.x + rd.x * t - x) < 0.012) c *= 0.55;\n  if (homeBox(o, rd, vec3(x, 0.58, z + side * 0.34), vec3(w, 0.28, 0.11), k * 0.92, t, c) && abs(o.x + rd.x * t - x) < 0.012) c *= 0.55;\n  homeBox(o, rd, vec3(x - w - 0.08, 0.36, z), vec3(0.10, 0.25, 0.44), k * 0.86, t, c);\n  homeBox(o, rd, vec3(x + w + 0.08, 0.36, z), vec3(0.10, 0.25, 0.44), k * 0.86, t, c);\n  if (side > 0.0) {\n    homeBox(o, rd, vec3(x - w + 0.28, 0.61, z + 0.16), vec3(0.20, 0.17, 0.07), pillow, t, c);\n    homeBox(o, rd, vec3(x + w - 0.36, 0.59, z + 0.13), vec3(0.18, 0.15, 0.07), mix(pillow, vec3(0.8), 0.6), t, c);\n  }\n}\n/** A hanging lamp: its flex from the ceiling and one of five shades around y = ly. */\nvoid homeLamp(vec3 o, vec3 rd, vec3 at, float style, vec3 k, float size, inout float t, inout vec3 c, inout float glow) {\n  float tp = (at.z - o.z) / rd.z; if (tp >= t) return;\n  vec2 l = ((o + rd * tp).xy - at.xy) / size, a = vec2(abs(l.x), l.y);\n  vec3 warm = vec3(1.25, 1.02, 0.66);\n  float g = -1.0; vec3 s = k * (0.7 + 1.2 * clamp(l.y, 0.0, 0.3));\n  if (style < 0.5) { if (length(l * vec2(1.0, 1.25)) < 0.23 && l.y > -0.02) g = 0.0; else if (length(l + vec2(0.0, 0.03)) < 0.075) g = 1.0; }\n  else if (style < 1.5) { if (length(l) < 0.27) { g = 1.0; warm = vec3(1.02, 0.93, 0.76) * (0.86 + 0.14 * step(0.18, fract(l.y * 14.0))) * (1.0 - 0.9 * dot(l, l)); } }\n  else if (style < 2.5) { if (l.y > -0.02 && l.y < 0.26 && a.x < 0.24 - 0.80 * l.y) g = 0.0; else if (length(l + vec2(0.0, 0.02)) < 0.06) g = 1.0; }\n  else if (style < 3.5) { if (a.x < 0.27 && abs(l.y) < 0.12) { g = 1.0; warm = mix(vec3(1.05, 0.88, 0.60), k * 1.1, 0.45) * (1.0 - 0.8 * a.x * a.x); } }\n  else { float i = clamp(floor(l.x / 0.17 + 0.5), -1.0, 1.0); vec2 b = l - vec2(i * 0.17, 0.10 * i * i - 0.04); if (length(b) < 0.055) g = 1.0; else if (abs(b.x) < 0.010 && b.y > 0.0) { g = 0.0; s = vec3(0.08); } }\n  if (g < 0.0 && a.x < 0.012 && l.y > 0.0) { g = 0.0; s = vec3(0.08); }\n  if (g >= 0.0) { t = tp; c = g > 0.5 ? warm : s; glow = g; }\n}\n/** A television on the plane of its front, switched on: a pitch, a landscape or the news. */\nvoid homeTv(vec3 o, vec3 rd, vec3 at, vec2 s, float show, inout float t, inout vec3 c, inout float glow) {\n  homeBox(o, rd, at + vec3(0.0, 0.0, 0.03), vec3(s, 0.025), vec3(0.03), t, c);\n  float tp = (at.z - o.z) / rd.z; vec2 p = ((o + rd * tp).xy - at.xy) / (s - 0.018);\n  if (tp >= t || max(abs(p.x), abs(p.y)) > 1.0) return;\n  t = tp; glow = 1.0;\n  if (show < 0.34) { c = vec3(0.13, 0.42, 0.12) * (0.9 + 0.2 * step(0.5, fract(p.x * 3.0 + p.y * 0.6))); if (abs(length(p * vec2(1.7, 1.0)) - 0.42) < 0.03 || abs(p.x) < 0.012) c = vec3(0.8); if (p.y > 0.72) c = vec3(0.40, 0.44, 0.52); }\n  else if (show < 0.67) c = mix(vec3(0.10, 0.26, 0.16), mix(vec3(0.95, 0.62, 0.34), vec3(0.24, 0.42, 0.72), clamp(p.y, 0.0, 1.0)), smoothstep(-0.02, 0.02, p.y + 0.15 - 0.16 * sin(p.x * 3.1 + show * 20.0)));\n  else { c = mix(vec3(0.08, 0.20, 0.46), vec3(0.20, 0.42, 0.72), p.y * 0.5 + 0.5); if (length((p - vec2(-0.25, 0.22)) * vec2(1.6, 1.0)) < 0.26) c = vec3(0.72, 0.48, 0.34); else if (p.y < -0.05 && abs(p.x + 0.25) < 0.34) c = vec3(0.12, 0.12, 0.16); if (p.y < -0.62) c = vec3(0.74, 0.12, 0.10); }\n}\n/** A bookcase 2.3 wide from b = (0, 0) up to top: shelves of upright spines. */\nvoid homeBooks(vec2 b, float top, float seed, vec3 wood, float aa, inout vec3 c) {\n  if (b.x < 0.0 || b.x > 2.3 || b.y < 0.0 || b.y > top) return;\n  vec2 s = vec2(b.x / 0.767, b.y / 0.36), i = floor(s), q = fract(s);\n  float book = floor(b.x / 0.052), h = homeHash(book + i.y * 57.0, seed), tall = 0.55 + 0.32 * homeHash(book, i.y + 3.0);\n  vec3 spine = homePick(homeHash(h, 5.0), vec3(0.56, 0.16, 0.12), vec3(0.14, 0.28, 0.42), vec3(0.74, 0.62, 0.36), vec3(0.74, 0.72, 0.66)) * (0.7 + 0.5 * h);\n  c = q.y < tall && homeHash(i.x + 5.0, i.y + seed * 9.0) > 0.14 ? spine : wood * 0.32;\n  c = mix(c, vec3(0.33, 0.24, 0.17), smoothstep(0.02, 0.10, aa) * 0.7);\n  if (q.x < 0.05 || q.x > 0.95 || q.y < 0.08) c = wood * 1.1;\n}\nvec3 homeRoomDraw(vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp) {\n  vec3 wall = homePal(T.wall, vec3(0.82, 0.76, 0.64), vec3(0.52, 0.66, 0.52), vec3(0.80, 0.50, 0.34), vec3(0.36, 0.54, 0.68), vec3(0.86, 0.85, 0.82), vec3(0.16, 0.32, 0.26));\n  vec3 cloth = homePal(T.cloth, vec3(0.07, 0.30, 0.34), vec3(0.62, 0.20, 0.08), vec3(0.62, 0.56, 0.46), vec3(0.68, 0.43, 0.07), vec3(0.09, 0.15, 0.32), vec3(0.72, 0.36, 0.36));\n  vec3 pillow = homePal(T.cloth, vec3(0.78, 0.60, 0.26), vec3(0.84, 0.76, 0.60), vec3(0.60, 0.24, 0.14), vec3(0.12, 0.28, 0.34), vec3(0.80, 0.42, 0.20), vec3(0.24, 0.36, 0.30));\n  vec3 wood = homePal(T.wood, vec3(0.42, 0.26, 0.14), vec3(0.56, 0.40, 0.23), vec3(0.28, 0.17, 0.10), vec3(0.66, 0.53, 0.37), vec3(0.5), vec3(0.5));\n  vec3 shade = homePal(floor(homeHash(seed, 8.0) * 5.0), vec3(0.80, 0.34, 0.10), vec3(0.12, 0.13, 0.13), vec3(0.84, 0.80, 0.70), vec3(0.16, 0.36, 0.32), vec3(0.76, 0.60, 0.16), vec3(0.5));\n  vec3 dark = vec3(0.12, 0.11, 0.10);\n  bool sofaAtBack = T.kind < 0.5 || T.kind > 4.5, tv = T.kind > 0.5 && T.kind < 1.5, dining = T.kind > 1.5 && T.kind < 2.5, kitchen = T.kind > 2.5 && T.kind < 3.5, study = T.kind > 3.5 && T.kind < 4.5;\n  // Floor, ceiling, side walls and back wall.\n  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - o.y) / rd.y : -o.y / rd.y, tx = ((rd.x > 0.0 ? 5.6000 : -0.8000) - o.x) / rd.x, t = min(min(tz, ty), tx);\n  vec3 p = o + rd * t, c;\n  float u = p.x, aa = max(mpp, 0.002) * (1.2 + 0.25 * t), glow = 0.0;\n  if (tx <= t) {\n    // The side walls, which a passing rider sees most of: the door to the hall in one, books or two pictures on the other.\n    c = wall * (0.66 + 0.16 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));\n    c = mix(vec3(0.66, 0.64, 0.61), c, smoothstep(0.11, 0.11 + aa, p.y));\n    if ((rd.x > 0.0) == (homeHash(seed, 7.0) < 0.5)) {\n      vec2 q = vec2(abs(p.z - 2.6), p.y), a = abs(p.zy - vec2(1.35, 1.62)) - vec2(0.30, 0.40);\n      if (q.x < 0.53 && q.y < 2.13) c = q.x > 0.44 || q.y > 2.04 ? vec3(0.74, 0.72, 0.68) : vec3(0.62, 0.60, 0.56) * (max(abs(q.x - 0.22) - 0.15, abs(abs(q.y - 1.02) - 0.48) - 0.38) < 0.0 && q.x > 0.05 ? 0.86 : 1.0);\n      else if (max(a.x, a.y) < 0.0) c = max(a.x, a.y) > -0.03 ? dark : homeArtReady > 0.5 ? homePicture(homePortrait(seed, 4.0), (p.zy - vec2(1.35, 1.62)) / vec2(0.27, 0.37), vec2(0.54, 0.74), vec2(aa / max(abs(rd.x), 0.05), aa))\n        : mix(cloth * 0.9, pillow, smoothstep(-0.02, 0.02, sin(p.z * 7.0 + seed * 20.0) * 0.12 + p.y - 1.55));\n    } else if (T.back > 0.5 || tv || kitchen) { homeBooks(vec2(p.z - 1.0, p.y - 0.1), min(H - 0.5, 2.0), seed + 0.5, wood, aa, c); c *= 0.8; }\n    else {\n      float k = floor(p.z / 0.95); vec2 b = vec2(fract(p.z / 0.95) * 0.95 - 0.475, p.y - 1.62), a = abs(b) - vec2(0.27, 0.36);\n      if (k > 0.5 && k < 3.5 && max(a.x, a.y) < 0.0) c = max(a.x, a.y) > -0.03 ? dark : max(a.x, a.y) > -0.09 ? vec3(0.66, 0.65, 0.62)\n        : homeArtReady > 0.5 ? homePicture(homePortrait(seed, k), b / vec2(0.18, 0.27), vec2(0.36, 0.54), vec2(aa / max(abs(rd.x), 0.05), aa))\n        : homePick(homeHash(k, seed), cloth, pillow, vec3(0.62, 0.26, 0.14), vec3(0.16, 0.30, 0.42)) * (0.75 + 0.4 * step(0.0, sin(p.z * 6.0 + k) * 0.15 + p.y - 1.6));\n    }\n  } else if (tz <= ty) {\n    c = wall * (0.78 + 0.22 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));\n    c = mix(vec3(0.80, 0.78, 0.74), c, smoothstep(0.11, 0.11 + aa, p.y));\n    // The garden side: a tall white-framed window, over the worktop in a kitchen, brighter than anything else in the room.\n    vec2 g0 = kitchen ? vec2(2.95, 1.58) : vec2(3.75, 1.28), g = abs(vec2(u, p.y) - g0) - (kitchen ? vec2(0.55, 0.48) : vec2(0.62, 1.12));\n    float gd = max(g.x, g.y);\n    if (gd < 0.09) {\n      float bar = min(abs(u - g0.x), kitchen ? 1.0 : abs(p.y - 1.75));\n      vec3 garden = mix(vec3(0.30, 0.44, 0.20), vec3(0.86, 0.93, 0.98), smoothstep(1.0, 1.9, p.y + 0.22 * sin(u * 7.0 + seed * 30.0)));\n      c = mix(garden * 1.25, vec3(0.86, 0.85, 0.81), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.03, 0.03 + aa, bar)));\n    } else if (homeArtReady > 0.5 && !kitchen && max(abs(u - 4.95) - 0.33, abs(p.y - 1.62) - 0.44) < 0.03) {\n      // A picture on the bare stretch past the garden window, whatever hangs or stands on the other side of it.\n      vec2 q = vec2(u - 4.95, p.y - 1.62), a = abs(q) - vec2(0.33, 0.44);\n      c = mix(homePicture(homePortrait(seed, 5.0), q / vec2(0.33, 0.44), vec2(0.66, 0.88), vec2(aa)), dark, smoothstep(-aa, 0.0, max(a.x, a.y)));\n    } else if (kitchen) {\n      // Tiles between the worktop and the cupboards.\n      if (u > 0.2 && u < 4.4 && p.y > 0.9 && p.y < 1.5) { vec2 q = abs(fract(vec2(u / 0.15 + 0.5 * floor(p.y / 0.075), p.y / 0.075)) - 0.5); c = mix(mix(cloth, vec3(0.80), 0.55), vec3(0.62), smoothstep(0.44, 0.5, max(q.x, q.y)) * (1.0 - smoothstep(0.01, 0.05, aa))); }\n    } else if ((T.back < 0.5 && !tv) || study) {\n      homeBooks(vec2(u - 0.35, p.y - 0.1), min(H - 0.5, 2.3), seed, wood, aa, c);\n    } else if (!tv) {\n      // Two pictures, one large, one small.\n      vec2 m1 = homeArtReady > 0.5 ? vec2(0.62, 0.453) : vec2(0.52, 0.38), a1 = abs(vec2(u - 1.25, p.y - 1.62)) - m1, a2 = abs(vec2(u - 2.25, p.y - 1.70)) - vec2(0.24, 0.31);\n      float d1 = max(a1.x, a1.y), d2 = max(a2.x, a2.y), d = min(d1, d2);\n      if (d < 0.04) {\n        float w = sin(u * 5.0 + seed * 40.0) * 0.16 + p.y - 1.6;\n        vec3 art = d1 < d2 ? mix(cloth * 1.3, vec3(0.86, 0.74, 0.50), smoothstep(-0.05, 0.05, w)) : mix(vec3(0.82, 0.80, 0.74), vec3(0.70, 0.26, 0.16), smoothstep(0.15, 0.13, length(vec2(u - 2.25, p.y - 1.7))));\n        if (homeArtReady > 0.5 && d < 0.0) {\n          vec2 f0 = vec2(aa);\n          art = d1 < d2 ? homePicture(homeLandscape(seed, 0.0), vec2(u - 1.25, p.y - 1.62) / m1, 2.0 * m1, f0) : homePicture(homePortrait(seed, 0.0), vec2(u - 2.25, p.y - 1.70) / vec2(0.24, 0.31), vec2(0.48, 0.62), f0);\n        }\n        c = mix(art, dark, smoothstep(-aa, 0.0, d));\n      }\n    }\n  } else if (rd.y > 0.0) {\n    // Ceiling, with beams in half the houses.\n    c = vec3(0.80, 0.78, 0.73);\n    if (homeHash(seed, 6.0) < 0.5) c = mix(c, wood * 0.9, smoothstep(0.32, 0.32 + aa, abs(fract(p.x / 1.1) - 0.5)));\n  } else if (kitchen) {\n    vec2 q = floor(p.xz / 0.45); c = mod(q.x + q.y, 2.0) < 0.5 ? vec3(0.66, 0.63, 0.57) : vec3(0.30, 0.31, 0.31);\n  } else {\n    c = wood * (0.86 + 0.28 * homeHash(floor(p.x / 0.16), seed));\n    vec2 rs = dining ? vec2(1.7, 0.95) : vec2(1.35, 0.85), r = abs(vec2(u - (dining ? 2.2 : study ? 3.2 : 1.7), p.z - (dining ? 1.75 : study ? 1.9 : D - 1.75))) - rs;\n    float e = max(r.x, r.y);\n    if (e < 0.0) c = e > -0.12 ? mix(pillow, vec3(0.74, 0.69, 0.60), 0.35) : mix(cloth, vec3(0.74, 0.69, 0.60), 0.55 + 0.17 * step(0.5, fract(p.z * 3.0)));\n  }\n  // The lamp or lamps hang over (lit.x, lit.z).\n  vec3 lit = vec3(1.7, min(H - 0.55, 1.85), D - 1.7);\n  if (sofaAtBack) {\n    homeSofa(o, rd, 1.7, D - 0.75, 1.0, 1.0, cloth, pillow, t, c);\n    if (T.kind < 0.5) {\n      // Coffee table with a book and a bowl, an armchair by the window, a reading lamp.\n      homeBox(o, rd, vec3(1.7, 0.36, D - 1.85), vec3(0.55, 0.03, 0.30), wood * 1.35, t, c);\n      homeLegs(o, rd, 1.7, D - 2.08, 0.48, 0.34, dark, t, c);\n      homeBox(o, rd, vec3(1.5, 0.41, D - 1.85), vec3(0.14, 0.02, 0.10), pillow, t, c);\n      homeSofa(o, rd, 3.65, D - 1.5, 0.30, 1.0, pillow * 0.9, cloth, t, c);\n    } else {\n      lit = vec3(3.35, min(H - 0.55, 1.75), 1.35);\n      homeBox(o, rd, vec3(3.35, 0.74, 1.35), vec3(0.72, 0.03, 0.42), wood * 1.35, t, c);\n      homeLegs(o, rd, 3.35, 1.0, 0.62, 0.72, wood * 0.8, t, c);\n      homeChair(o, rd, 3.02, 1.95, 1.0, dark, t, c); homeChair(o, rd, 3.68, 1.95, 1.0, dark, t, c);\n    }\n  } else if (tv) {\n    // The television on a low cabinet, watched from a sofa with its back to the street.\n    homeBox(o, rd, vec3(1.7, 0.26, D - 0.24), vec3(1.05, 0.22, 0.22), wood * 1.2, t, c);\n    homeTv(o, rd, vec3(1.7, 1.02, D - 0.22), vec2(0.72, 0.42), homeHash(seed, 12.0), t, c, glow);\n    if (homeBox(o, rd, vec3(0.42, 0.62, D - 0.28), vec3(0.13, 0.16, 0.13), vec3(0.72, 0.70, 0.65), t, c)) glow = 0.0;\n    float t0 = t; homeSofa(o, rd, 1.7, 1.55, 1.0, -1.0, cloth, pillow, t, c);\n    homeBox(o, rd, vec3(3.75, 0.42, D - 1.0), vec3(0.24, 0.02, 0.24), wood * 1.3, t, c); homeLegs(o, rd, 3.75, D - 1.1, 0.18, 0.4, dark, t, c);\n    if (t < t0) glow = 0.0;\n  } else if (dining) {\n    // A long table for six, under the lamps, a sideboard with a vase along the back.\n    lit = vec3(2.2, min(H - 0.55, 1.75), 1.75);\n    homeBox(o, rd, vec3(1.75, 0.42, D - 0.24), vec3(0.95, 0.38, 0.22), wood * 1.1, t, c);\n    homeBox(o, rd, vec3(1.15, 0.94, D - 0.24), vec3(0.09, 0.14, 0.09), pillow, t, c);\n    homeBox(o, rd, vec3(2.2, 0.74, 1.75), vec3(1.15, 0.03, 0.45), wood * 1.4, t, c);\n    homeLegs(o, rd, 2.2, 1.40, 1.05, 0.72, wood * 0.85, t, c); homeLegs(o, rd, 2.2, 2.10, 1.05, 0.72, wood * 0.75, t, c);\n    homeBox(o, rd, vec3(2.05, 0.85, 1.75), vec3(0.07, 0.09, 0.07), cloth, t, c);\n    homeBox(o, rd, vec3(2.55, 0.80, 1.70), vec3(0.15, 0.035, 0.12), vec3(0.78, 0.74, 0.66), t, c);\n    vec3 ck = homeHash(seed, 14.0) < 0.5 ? dark : cloth * 0.9;\n    for (int i = 0; i < 3; i++) { float x = 1.45 + 0.75 * float(i); homeChair(o, rd, x, 2.40, 1.0, ck, t, c); homeChair(o, rd, x + 0.04, 1.08, -1.0, ck, t, c); }\n  } else if (kitchen) {\n    // (The door lines stand 2 cm off the cabinets' ends, where they would flicker over a whole side.)\n    // Cupboards and worktop along the back, an island with stools under the lamps.\n    lit = vec3(2.2, min(H - 0.55, 1.80), 1.75);\n    vec3 door = mix(cloth, vec3(0.80, 0.79, 0.75), homeHash(seed, 15.0) < 0.5 ? 0.12 : 0.88);\n    if (homeBox(o, rd, vec3(2.3, 0.44, D - 0.31), vec3(2.1, 0.44, 0.30), door, t, c)) { vec3 h = o + rd * t; if (fract((h.x - 0.18) / 0.6) < 0.025) c *= 0.55; else if (abs(h.y - 0.74) < 0.012 && abs(fract((h.x - 0.2) / 0.6) - 0.5) < 0.22) c = dark; }\n    homeBox(o, rd, vec3(2.3, 0.90, D - 0.32), vec3(2.12, 0.02, 0.33), wood * 1.4, t, c);\n    if (homeBox(o, rd, vec3(1.55, 1.82, D - 0.18), vec3(0.75, 0.32, 0.17), door, t, c) && fract((o.x + rd.x * t - 0.78) / 0.5) < 0.03) c *= 0.55;\n    if (homeBox(o, rd, vec3(0.45, 1.0, D - 0.34), vec3(0.32, 1.0, 0.33), vec3(0.66, 0.68, 0.69), t, c) && abs(o.y + rd.y * t - 1.25) < 0.012) c *= 0.4;\n    homeBox(o, rd, vec3(1.35, 1.02, D - 0.32), vec3(0.11, 0.09, 0.11), dark, t, c);\n    homeBox(o, rd, vec3(3.9, 1.05, D - 0.28), vec3(0.06, 0.13, 0.06), pillow, t, c);\n    homeBox(o, rd, vec3(2.2, 0.44, 1.85), vec3(0.95, 0.44, 0.32), door * 0.92, t, c);\n    homeBox(o, rd, vec3(2.2, 0.90, 1.80), vec3(1.05, 0.025, 0.42), wood * 1.45, t, c);\n    homeBox(o, rd, vec3(1.75, 0.97, 1.80), vec3(0.17, 0.045, 0.13), pillow, t, c);\n    for (int i = 0; i < 3; i++) { float x = 1.5 + 0.7 * float(i); homeBox(o, rd, vec3(x, 0.66, 1.18), vec3(0.17, 0.025, 0.17), wood * 1.1, t, c); homeLegs(o, rd, x, 1.06, 0.13, 0.64, dark, t, c); }\n  } else {\n    // A desk against the wall with a screen, a chair pulled up to it, and an armchair to read in.\n    lit = vec3(2.2, min(H - 0.55, 1.85), 1.9);\n    homeBox(o, rd, vec3(1.6, 0.73, D - 0.95), vec3(0.85, 0.025, 0.36), wood * 1.4, t, c);\n    homeLegs(o, rd, 1.6, D - 1.25, 0.78, 0.71, dark, t, c);\n    homeTv(o, rd, vec3(1.45, 1.06, D - 0.85), vec2(0.34, 0.20), 0.5, t, c, glow);\n    float t0 = t;\n    homeBox(o, rd, vec3(1.45, 0.80, D - 0.83), vec3(0.04, 0.06, 0.04), dark, t, c);\n    homeBox(o, rd, vec3(2.15, 0.80, D - 0.95), vec3(0.13, 0.05, 0.10), pillow, t, c);\n    homeChair(o, rd, 1.5, D - 1.55, -1.0, dark, t, c);\n    homeSofa(o, rd, 3.6, D - 1.3, 0.32, 1.0, cloth, pillow, t, c);\n    if (t < t0) glow = 0.0;\n  }\n  if (dining || kitchen) {\n    // Two or three lamps in a row over a long table, or one large one.\n    if (T.lamp > 0.5 && T.lamp < 1.5) homeLamp(o, rd, lit, T.lamp, shade, 1.35, t, c, glow);\n    else for (int i = 0; i < 3; i++) homeLamp(o, rd, lit + vec3((float(i) - 1.0) * 0.95, 0.0, 0.0), T.lamp, shade, 0.78, t, c, glow);\n  } else {\n    // A second lamp at the other end, so a window near either side wall has one in view.\n    homeLamp(o, rd, lit, T.lamp, shade, 1.15, t, c, glow);\n    homeLamp(o, rd, vec3(4.8 - lit.x, lit.y, D - 1.5), T.lamp, shade, 0.95, t, c, glow);\n  }\n  // Lamp light on what stands near it, daylight fading into the depth.\n  vec3 hp = o + rd * t, hl = hp - lit + vec3(0.0, 0.2, 0.0);\n  c *= glow > 0.5 ? vec3(1.0) : mix(1.0, 0.50, smoothstep(0.0, D, hp.z)) * vec3(0.66, 0.66, 0.67) + 0.5 / (0.6 + dot(hl, hl)) * vec3(0.95, 0.72, 0.42);\n  return c;\n}\n\nconst vec3 HOME_GOLD = vec3(0.78, 0.55, 0.20);\n/** Wall panels: skirting, a dado with its rail, tall mouldings above it and a cornice under the ceiling. */\nvoid homePanels(vec2 p, float H, vec3 wall, float aa, inout vec3 c) {\n  float k = 1.0 - smoothstep(0.012, 0.05, aa), w = 0.011 + 0.5 * aa;\n  vec2 a = abs(vec2((fract(p.x / 0.8) - 0.5) * 0.8, p.y - 0.55)) - vec2(0.31, 0.23), b = abs(vec2((fract(p.x / 1.6) - 0.5) * 1.6, p.y - 0.5 * (H + 0.72))) - vec2(0.68, 0.5 * H - 0.70);\n  float d = p.y < 0.94 ? max(a.x, a.y) : max(b.x, b.y);\n  if (p.y < 0.94) c *= 0.93;\n  c = mix(c, c * 1.22 + 0.03, k * (1.0 - smoothstep(w, w + aa, abs(d))));\n  c = mix(c, c * 0.72, k * (1.0 - smoothstep(w, w + aa, abs(d + 0.022))));\n  if (abs(p.y - 0.96) < 0.028) c = mix(wall, vec3(0.86), 0.45);\n  if (p.y < 0.17) c = mix(wall, vec3(0.84), 0.7) * (p.y > 0.15 ? 1.1 : 0.95);\n  float t = H - p.y; if (t < 0.20) c = vec3(0.86, 0.84, 0.79) * (t < 0.05 ? 1.0 : t < 0.10 ? 0.82 : t < 0.16 ? 0.96 : 0.74);\n}\n/** Picture i in a gilt frame, m its half size, q from its middle. */\nvoid homeGilt(vec2 q, vec2 m, float i, vec2 foot, vec3 a, vec3 b, inout vec3 c) {\n  vec2 e = abs(q) - m; float d = max(e.x, e.y);\n  if (d > 0.07) { if (d < 0.10 && q.y < 0.0) c *= 0.8; return; }\n  if (d > 0.0) c = HOME_GOLD * (d > 0.05 ? 0.75 : d > 0.02 ? 1.15 : 0.6);\n  else c = homeArtReady > 0.5 ? homePicture(i, q / m, 2.0 * m, foot) : mix(a, b, smoothstep(-0.02, 0.02, q.y + 0.1 * sin(q.x * 6.0 + i)));\n}\nvec3 homeMarble(vec2 p, vec3 k) {\n  float v = abs(sin(p.x * 3.1 + p.y * 4.3 + 1.3 * sin(p.y * 5.0 + p.x * 2.0) + 0.5 * sin(p.x * 13.0)));\n  return k * (0.80 + 0.20 * smoothstep(0.0, 0.16, v));\n}\n/** One of five grand lamps, middle at `at`; brass, crystal and candle light. */\nvoid homeChandelier(vec3 o, vec3 rd, vec3 at, float style, vec3 k, float size, inout float t, inout vec3 c, inout float glow) {\n  float tp = (at.z - o.z) / rd.z; if (tp >= t) return;\n  vec2 l = ((o + rd * tp).xy - at.xy) / size, a = vec2(abs(l.x), l.y);\n  if (a.x > 0.62 || l.y < -0.5) return;\n  vec3 warm = vec3(1.25, 1.06, 0.72), s = HOME_GOLD; float g = -1.0;\n  if (style < 0.5) {\n    // Crystal: three tiers of drops on gilt hoops, a row of candles on the widest.\n    float w = l.y > 0.13 ? 0.20 - 0.5 * (l.y - 0.13) : l.y > -0.08 ? 0.46 - 0.5 * abs(l.y + 0.02) : 0.34 * sqrt(max(0.0, 1.0 - pow((l.y + 0.08) / -0.26, 2.0)));\n    if (a.x < w && l.y > -0.34 && l.y < 0.34) {\n      vec2 q = l / vec2(0.042, 0.055), i = floor(q), f = fract(q) - 0.5; float h = homeHash(i.x + 3.0, i.y + 7.0);\n      g = 1.0; c = c; s = vec3(1.0);\n      warm = mix(vec3(0.62, 0.60, 0.56), vec3(1.30, 1.22, 1.02), h * h * step(length(f), 0.42) + 0.25);\n    }\n    if ((abs(l.y + 0.06) < 0.014 && a.x < 0.46) || (abs(l.y - 0.13) < 0.012 && a.x < 0.21)) { g = 0.0; s = HOME_GOLD * 1.2; }\n    vec2 b = vec2(fract(l.x / 0.15 + 0.5) - 0.5, l.y); b.x *= 0.15;\n    if (a.x < 0.50 && l.y > -0.05 && l.y < 0.17) { if (length(vec2(b.x, (b.y - 0.13) * 0.55)) < 0.020) { g = 1.0; warm = vec3(1.4, 1.2, 0.8); } }\n  } else if (style < 1.5) {\n    // The Dutch brass one: a ball under a turned stem, curved arms with a candle on each.\n    if (length(l + vec2(0.0, 0.22)) < 0.10) { g = 0.0; s = HOME_GOLD * (0.7 + 6.0 * max(0.0, 0.07 - length(l + vec2(0.03, 0.18)))); }\n    else if (a.x < 0.026 + 0.022 * abs(sin(l.y * 24.0)) && l.y > -0.2 && l.y < 0.25) g = 0.0;\n    for (int i = 0; i < 3; i++) {\n      float r = 0.20 + 0.15 * float(i), x = a.x / r, y = -0.10 - 0.12 * sin(3.1416 * min(x, 1.0)) + 0.10 * x * x;\n      if (x < 1.0 && abs(l.y - y) < 0.013) g = 0.0;\n      vec2 q = vec2(a.x - r, l.y);\n      if (abs(q.x) < 0.045 && abs(q.y) < 0.012) g = 0.0;\n      if (abs(q.x) < 0.014 && q.y > 0.0 && q.y < 0.10) { g = 0.0; s = vec3(0.86, 0.82, 0.72); }\n      if (length(vec2(q.x, (q.y - 0.135) * 0.55)) < 0.022) { g = 1.0; warm = vec3(1.45, 1.20, 0.72); }\n    }\n  } else if (style < 2.5) {\n    float d = length(l * vec2(1.0, 4.2) + vec2(0.0, 0.3)) - 0.48;\n    if (abs(d) < 0.055) { g = l.y < -0.07 ? 1.0 : 0.0; s = HOME_GOLD * 1.1; }\n    else if (l.y > -0.07 && abs(a.x - 0.44 * (0.28 - l.y) / 0.35) < 0.006 && l.y < 0.28) g = 0.0;\n  } else if (style < 3.5) {\n    for (int i = 0; i < 5; i++) {\n      float x = (float(i) - 2.0) * 0.19, y = (mod(float(i), 2.0) < 0.5 ? -0.16 : 0.06); vec2 q = l - vec2(x, y); float d = length(q);\n      if (d < 0.105) { g = 1.0; warm = mix(vec3(1.35, 1.15, 0.80), vec3(0.80, 0.70, 0.52), smoothstep(0.02, 0.105, d)); }\n      else if (abs(q.x) < 0.007 && q.y > 0.0 && l.y < 0.28 && g < 0.0) g = 0.0;\n    }\n    if (abs(l.y - 0.28) < 0.014 && a.x < 0.42) g = 0.0;\n  } else {\n    if (a.x < 0.40 && abs(l.y) < 0.15) { g = 1.0; warm = mix(vec3(1.12, 0.94, 0.66), k, 0.30) * (1.0 - 1.4 * a.x * a.x) * (0.93 + 0.07 * step(0.5, fract(l.x * 22.0))); }\n    if (a.x < 0.41 && abs(abs(l.y) - 0.15) < 0.016) { g = 0.0; s = HOME_GOLD; }\n  }\n  if (g < 0.0 && a.x < 0.012 && l.y > 0.2) g = 0.0;\n  if (g >= 0.0) { t = tp; c = g > 0.5 ? warm : s; glow = g; }\n}\n/** An armchair with a round, buttoned back (a circle on a plane) and gilt feet. */\nvoid homeFauteuil(vec3 o, vec3 rd, float x, float z, vec3 k, inout float t, inout vec3 c) {\n  homeBox(o, rd, vec3(x, 0.36, z), vec3(0.32, 0.11, 0.30), k * 1.1, t, c);\n  homeBox(o, rd, vec3(x - 0.36, 0.44, z), vec3(0.06, 0.18, 0.31), k * 0.9, t, c);\n  homeBox(o, rd, vec3(x + 0.36, 0.44, z), vec3(0.06, 0.18, 0.31), k * 0.9, t, c);\n  homeLegs(o, rd, x, z - 0.28, 0.33, 0.26, HOME_GOLD, t, c);\n  float tp = (z + 0.28 - o.z) / rd.z; vec2 p = (o + rd * tp).xy - vec2(x, 0.72); float d = length(p * vec2(1.0, 0.92)) - 0.40;\n  if (tp > 0.0 && tp < t && d < 0.0 && p.y > -0.4) { vec2 b = fract(vec2(p.x + p.y, p.x - p.y) / 0.17) - 0.5; t = tp; c = d > -0.035 ? HOME_GOLD : k * (0.82 + 0.5 * dot(b, b)); }\n}\n/** Flowers in a vase standing on (x, y, z). */\nvoid homeBouquet(vec3 o, vec3 rd, vec3 b, vec3 vase, vec3 k, float size, inout float t, inout vec3 c) {\n  float tp = (b.z - o.z) / rd.z; if (tp <= 0.0 || tp >= t) return;\n  vec2 p = ((o + rd * tp).xy - b.xy) / size; float d = length(p - vec2(0.0, 0.46)) - 0.21;\n  if (p.y > 0.0 && p.y < 0.26 && abs(p.x) < 0.055 + 0.05 * sin(p.y * 11.0)) { t = tp; c = vase * (1.0 - 1.5 * abs(p.x + 0.03)); }\n  else if (d < 0.0) {\n    vec2 q = p / 0.095, i = floor(q), f = fract(q) - 0.5; float h = homeHash(i.x + 9.0, i.y + 4.0);\n    if (d < -0.05 || length(f) < 0.40) { t = tp; c = length(f) < 0.42 && h > 0.25 ? mix(k, vec3(0.92, 0.88, 0.82), step(0.62, h)) * (1.1 - 0.8 * length(f)) : vec3(0.10, 0.24, 0.08); }\n  }\n}\nvec3 homeGrandDraw(vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp) {\n  vec3 wall = homePal(T.wall, vec3(0.84, 0.80, 0.70), vec3(0.56, 0.68, 0.76), vec3(0.10, 0.27, 0.21), vec3(0.30, 0.13, 0.22), vec3(0.82, 0.60, 0.53), vec3(0.10, 0.18, 0.32));\n  vec3 cloth = homePal(T.cloth, vec3(0.03, 0.34, 0.23), vec3(0.07, 0.17, 0.48), vec3(0.42, 0.05, 0.09), vec3(0.74, 0.48, 0.10), vec3(0.80, 0.46, 0.44), vec3(0.80, 0.76, 0.66));\n  vec3 second = homePal(T.cloth, vec3(0.80, 0.56, 0.22), vec3(0.80, 0.72, 0.56), vec3(0.78, 0.60, 0.34), vec3(0.10, 0.28, 0.32), vec3(0.18, 0.34, 0.30), vec3(0.42, 0.10, 0.12));\n  vec3 wood = homePal(T.wood, vec3(0.42, 0.26, 0.14), vec3(0.56, 0.40, 0.23), vec3(0.28, 0.17, 0.10), vec3(0.66, 0.53, 0.37), vec3(0.5), vec3(0.5));\n  vec3 dark = vec3(0.10, 0.09, 0.09), stone = vec3(0.88, 0.86, 0.82), black = vec3(0.045, 0.043, 0.045);\n  if (T.wall > 1.5 && length(wall - cloth) < 0.18) cloth = second;\n  bool salon = T.kind < 0.5, music = T.kind > 0.5 && T.kind < 1.5, dining = T.kind > 1.5 && T.kind < 2.5, kitchen = T.kind > 2.5 && T.kind < 3.5, library = T.kind > 3.5 && T.kind < 4.5, lounge = T.kind > 4.5;\n  if (lounge) wall = mix(wall, vec3(0.86, 0.85, 0.82), 0.75);\n  vec3 lit = vec3(kitchen || dining ? 2.2 : 1.9, min(H - 0.55, 2.22), dining || kitchen ? 1.9 : 0.5 * D);\n  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - o.y) / rd.y : -o.y / rd.y, tx = ((rd.x > 0.0 ? 5.6 : -0.8) - o.x) / rd.x, t = min(min(tz, ty), tx);\n  vec3 p = o + rd * t, c;\n  float aa = max(mpp, 0.002) * (1.2 + 0.25 * t), glow = 0.0;\n  if (tx <= t) {\n    vec2 foot = vec2(aa / max(abs(rd.x), 0.05), aa);\n    c = wall * 0.80;\n    if (!lounge) homePanels(p.zy, H, wall, foot.x, c);\n    if ((rd.x > 0.0) == (homeHash(seed, 7.0) < 0.5)) {\n      // Tall double doors to the next room, white with gilt knobs, a picture on the near side of them.\n      vec2 q = vec2(abs(p.z - 3.0), p.y); float h = min(H - 0.35, 2.55);\n      if (q.x < 0.86 && q.y < h) {\n        vec2 a = abs(vec2(q.x - 0.37, fract(q.y / (0.5 * h)) - 0.5)) - vec2(0.24, 0.38); float d = max(a.x, a.y * 0.5 * h);\n        c = q.x > 0.76 || q.y > h - 0.1 ? vec3(0.84, 0.82, 0.77) : abs(d) < 0.014 ? vec3(0.52, 0.50, 0.46) : q.x < 0.012 ? vec3(0.35) : vec3(0.76, 0.74, 0.69);\n        if (length(q - vec2(0.07, 1.05)) < 0.035) c = HOME_GOLD * 1.3;\n      } else homeGilt(p.zy - vec2(1.35, 1.72), vec2(0.36, 0.48), homePortrait(seed, 4.0), foot, cloth, second, c);\n    } else if (T.back > 0.5 && !lounge) {\n      homeBooks(vec2(p.z - 0.8, p.y - 0.12), H - 0.4, seed + 0.5, mix(wall, vec3(0.8), 0.25), aa, c); homeBooks(vec2(p.z - 3.1, p.y - 0.12), H - 0.4, seed + 0.2, mix(wall, vec3(0.8), 0.25), aa, c); c *= 0.85;\n    } else {\n      // A wall of paintings: large ones low, small ones above.\n      float k = floor((p.z - 0.55) / 1.15); vec2 b = vec2(fract((p.z - 0.55) / 1.15) * 1.15 - 0.575, p.y);\n      if (k > -0.5 && p.z < D - 0.1) { homeGilt(b - vec2(0.0, 1.55), vec2(0.36, 0.46), homePortrait(seed, k), foot, cloth, second, c); if (H > 2.95) homeGilt(b - vec2(0.0, 2.36), vec2(0.32, 0.17), homeLandscape(seed, k + 2.0), foot, second, wall, c); }\n    }\n  } else if (tz <= ty) {\n    c = wall * 0.95;\n    if (!lounge) homePanels(p.xy + vec2(0.7, 0.0), H, wall, aa, c);\n    vec2 f0 = vec2(aa), g0 = vec2(4.05, 1.38);\n    if (library) { homeBooks(vec2(p.x + 0.7, p.y - 0.12), H - 0.32, seed, mix(wood, wall, 0.4), aa, c); homeBooks(vec2(p.x - 1.6, p.y - 0.12), H - 0.32, seed + 0.3, mix(wood, wall, 0.4), aa, c); }\n    else if (dining) homeGilt(p.xy - vec2(1.75, 1.95), vec2(0.86, 0.50), homeLandscape(seed, 0.0), f0, cloth, second, c);\n    else if (music) { homeGilt(p.xy - vec2(0.45, 1.75), vec2(0.40, 0.52), homePortrait(seed, 0.0), f0, cloth, second, c); homeGilt(p.xy - vec2(2.35, 2.02), vec2(0.66, 0.42), homeLandscape(seed, 0.0), f0, second, cloth, c); }\n    else if (lounge) {\n      if (p.x < 0.35 && p.y > 0.1) c = wood * (abs(fract(p.x / 0.07) - 0.5) > 0.34 ? 0.45 : 1.25);\n      homeGilt(p.xy - vec2(1.85, 1.75), vec2(0.98, 0.60), homeLandscape(seed, 0.0), f0, cloth, second, c);\n    } else if (kitchen && p.x > -0.1 && p.x < 3.2 && p.y > 0.9 && p.y < 2.2) c = homeMarble(p.xy, stone);\n    // Tall garden doors under heavy curtains on a gilt rail.\n    vec2 g = abs(p.xy - g0) - vec2(0.66, 1.24); float gd = max(g.x, g.y);\n    if (gd < 0.07) {\n      vec3 garden = mix(vec3(0.24, 0.42, 0.17), vec3(0.88, 0.94, 0.98), smoothstep(1.1, 2.1, p.y + 0.24 * sin(p.x * 6.0 + seed * 30.0)));\n      float bar = min(abs(abs(p.x - g0.x) - 0.33) + 0.012, min(abs(p.x - g0.x) - 0.012, abs(abs(p.y - 1.35) - 0.55)));\n      c = mix(garden * 1.3, vec3(0.88, 0.87, 0.83), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.02, 0.02 + aa, bar)));\n    }\n    float cx = abs(p.x - g0.x);\n    if (p.y < 2.70 && p.y > 0.03 && cx > 0.62 - 0.12 * smoothstep(1.2, 2.7, p.y) && cx < 0.98) c = cloth * (0.95 + 0.35 * sin(cx * 62.0)) * (abs(p.y - 1.05) < 0.03 ? 0.0 : 1.0) + (abs(p.y - 1.05) < 0.03 ? HOME_GOLD : vec3(0.0));\n    if (abs(p.y - 2.70) < 0.03 && cx < 1.08) c = HOME_GOLD;\n  } else if (rd.y > 0.0) {\n    // A stucco ceiling: a border, and a rose above the lamp.\n    c = vec3(0.86, 0.85, 0.81); float r = length(p.xz - lit.xz), e = min(min(p.x + 0.8, 5.6 - p.x), min(p.z, D - p.z));\n    if (!lounge) { if (abs(e - 0.35) < 0.03 || abs(e - 0.45) < 0.012 || e < 0.10) c *= 0.80; if (r < 0.55) c *= 0.84 + 0.16 * step(0.0, cos(atan(p.z - lit.z, p.x - lit.x) * 12.0) * 0.08 + 0.40 - r) - 0.10 * step(r, 0.16); }\n  } else if (kitchen) {\n    // Marble tiles with small dark ones on their corners.\n    vec2 q = fract(p.xz / 0.62) - 0.5; c = abs(q.x) + abs(q.y) > 0.83 ? vec3(0.10, 0.11, 0.12) : homeMarble(p.xz * 1.3, stone * 0.92);\n  } else {\n    // Pointed parquet, and a woven rug with a border.\n    float w = 0.62, q = p.z + abs(fract(p.x / w) - 0.5) * w; c = wood * 1.08 * (0.82 + 0.34 * homeHash(floor(q / 0.085) + 40.0 * floor(p.x / w * 2.0), seed));\n    vec2 rs = vec2(1.75, 1.15), r = abs(p.xz - vec2(lit.x, lit.z + (dining ? 0.0 : 0.15))) - rs; float e = max(r.x, r.y);\n    if (e < 0.0) {\n      vec2 m = abs(fract((p.xz - lit.xz) / 0.42) - 0.5);\n      c = lounge ? vec3(0.80, 0.77, 0.70) * (0.95 + 0.05 * sin(p.x * 50.0)) : e > -0.05 ? second : e > -0.26 ? mix(cloth, dark, 0.35) + (abs(e + 0.15) < 0.035 ? second * 0.5 : vec3(0.0)) : mix(cloth * 0.9 + 0.05, second, step(m.x + m.y, 0.27) * 0.8);\n    }\n  }\n  if (salon) {\n    // The marble chimneypiece with its fire, a gilt mirror over it, two round-backed armchairs and a low table with flowers.\n    vec3 m = homeHash(seed, 16.0) < 0.6 ? stone : vec3(0.20, 0.21, 0.21); vec2 q;\n    if (homeBox(o, rd, vec3(1.9, 0.56, D - 0.14), vec3(0.78, 0.56, 0.14), m, t, c)) {\n      q = (o + rd * t).xy - vec2(1.9, 0.0); c = homeMarble(q * 1.5, c); vec2 a = vec2(abs(q.x), q.y);\n      if (a.x < 0.46 && a.y < 0.80) { float fl = 0.30 + 0.16 * sin(q.x * 17.0 + seed * 9.0) + 0.10 * sin(q.x * 41.0) - 0.9 * q.x * q.x; c = a.x > 0.43 || a.y > 0.77 ? HOME_GOLD : a.y < fl && a.y > 0.06 ? mix(vec3(1.5, 0.95, 0.30), vec3(1.2, 0.34, 0.07), a.y / max(fl, 0.1)) : a.y < 0.10 ? vec3(0.20, 0.09, 0.04) : vec3(0.05, 0.035, 0.03); glow = a.y < fl && a.y > 0.06 && a.x < 0.43 ? 1.0 : 0.0; }\n    }\n    float t0 = t;\n    homeBox(o, rd, vec3(1.9, 1.15, D - 0.17), vec3(0.90, 0.035, 0.18), m * 1.08, t, c);\n    float tp = (D - 0.06 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(1.9, 1.22);\n    float e = q.y > 0.85 ? length(vec2(q.x, q.y - 0.85)) - 0.50 : max(abs(q.x) - 0.50, -q.y);\n    if (tp < t && e < 0.0) { t = tp; c = e > -0.06 ? HOME_GOLD * (e > -0.03 ? 1.15 : 0.7) : mix(vec3(0.42, 0.44, 0.44), vec3(0.80, 0.86, 0.90), smoothstep(0.1, 0.12, abs(q.x + rd.x * 0.3)) * smoothstep(0.25, 0.27, q.y)); }\n    homeBouquet(o, rd, vec3(1.25, 1.18, D - 0.2), vec3(0.20, 0.34, 0.56), second, 0.55, t, c); homeBouquet(o, rd, vec3(2.55, 1.18, D - 0.2), vec3(0.20, 0.34, 0.56), second, 0.55, t, c);\n    homeFauteuil(o, rd, 0.45, D - 1.35, cloth, t, c); homeFauteuil(o, rd, 3.35, D - 1.35, cloth, t, c);\n    homeBox(o, rd, vec3(1.9, 0.40, D - 1.9), vec3(0.55, 0.025, 0.32), stone, t, c); homeLegs(o, rd, 1.9, D - 2.15, 0.50, 0.38, HOME_GOLD, t, c);\n    homeBouquet(o, rd, vec3(1.75, 0.42, D - 1.9), HOME_GOLD, mix(cloth, vec3(0.9, 0.5, 0.4), 0.6), 0.8, t, c);\n    if (t < t0) glow = 0.0;\n  } else if (music) {\n    // A grand piano, its lid up: the curved body on three legs, keys at the left, a stool before them.\n    float z = D - 1.75, tp = (z + 0.30 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(1.15, 1.02);\n    if (tp > 0.0 && tp < t && q.x > 0.0 && q.x < 1.75 && q.y > 0.0) { float top = 0.86 - 0.10 * q.x - 0.62 * smoothstep(0.75, 1.75, q.x); if (q.y < top) { t = tp; c = q.y > top - 0.03 ? HOME_GOLD * 0.7 : black + vec3(0.10, 0.10, 0.11) * smoothstep(0.25, 0.0, abs(q.y - 0.25 - 0.3 * q.x)); } }\n    if (homeBox(o, rd, vec3(1.98, 0.84, z), vec3(0.88, 0.15, 0.55), black * 1.6, t, c)) { vec3 h = o + rd * t; if (h.y > 0.985) c = vec3(0.55, 0.36, 0.12) * (0.7 + 0.5 * step(0.5, fract(h.x * 14.0))); else if (abs(h.y - 0.93) < 0.008) c = HOME_GOLD; }\n    if (homeBox(o, rd, vec3(0.98, 0.77, z), vec3(0.14, 0.05, 0.52), black * 1.6, t, c) && o.y + rd.y * t > 0.815) c = vec3(0.86, 0.84, 0.78) * (fract((o.z + rd.z * t) / 0.075) < 0.3 ? 0.12 : 1.0);\n    homeLegs(o, rd, 1.95, z - 0.45, 0.80, 0.70, black, t, c); homeLegs(o, rd, 1.95, z - 0.42, 0.77, 0.70, black, t, c); homeLegs(o, rd, 2.4, z + 0.4, 0.05, 0.70, black, t, c);\n    homeBox(o, rd, vec3(0.42, 0.50, z), vec3(0.20, 0.06, 0.34), cloth, t, c); homeLegs(o, rd, 0.42, z - 0.3, 0.16, 0.45, HOME_GOLD * 0.8, t, c);\n    homeFauteuil(o, rd, 3.85, D - 2.3, cloth, t, c);\n  } else if (dining) {\n    // A long polished table laid for eight, a high upholstered back at every place, candlesticks and flowers.\n    homeBox(o, rd, vec3(1.75, 0.45, D - 0.24), vec3(1.05, 0.45, 0.22), wood * 0.9, t, c); homeBouquet(o, rd, vec3(0.95, 0.90, D - 0.24), vec3(0.20, 0.34, 0.56), second, 0.7, t, c);\n    homeBox(o, rd, vec3(2.2, 0.75, 1.95), vec3(1.55, 0.03, 0.50), wood * 1.15, t, c); homeLegs(o, rd, 2.2, 1.70, 0.95, 0.72, wood * 0.7, t, c); homeLegs(o, rd, 2.2, 1.70, 0.90, 0.72, wood * 0.6, t, c);\n    for (int i = 0; i < 4; i++) {\n      float x = 1.0 + 0.8 * float(i);\n      homeBox(o, rd, vec3(x, 0.785, 1.62), vec3(0.13, 0.006, 0.12), vec3(0.92), t, c); homeBox(o, rd, vec3(x, 0.785, 2.26), vec3(0.13, 0.006, 0.12), vec3(0.92), t, c);\n      homeBox(o, rd, vec3(x, 0.84, 2.68), vec3(0.22, 0.32, 0.04), cloth, t, c); homeBox(o, rd, vec3(x, 0.46, 2.52), vec3(0.22, 0.05, 0.20), cloth, t, c);\n      homeBox(o, rd, vec3(x, 0.72, 1.12), vec3(0.22, 0.24, 0.04), cloth * 0.85, t, c); homeBox(o, rd, vec3(x, 0.46, 1.28), vec3(0.22, 0.05, 0.20), cloth, t, c); homeLegs(o, rd, x, 1.10, 0.19, 0.46, dark, t, c);\n      if (i != 1) continue;\n      homeBouquet(o, rd, vec3(2.2, 0.78, 1.95), HOME_GOLD, second, 0.75, t, c);\n    }\n    float tp = (1.95 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(2.2, 0.78); q.x = abs(abs(q.x) - 0.75);\n    if (tp > 0.0 && tp < t && q.y > 0.0) { if (length(vec2(q.x, (q.y - 0.47) * 0.5)) < 0.018) { t = tp; c = vec3(1.4, 1.15, 0.7); glow = 1.0; } else if (q.x < (q.y < 0.03 ? 0.06 : 0.012) && q.y < 0.44) { t = tp; c = q.y > 0.24 ? vec3(0.88, 0.85, 0.77) : HOME_GOLD; } }\n  } else if (kitchen) {\n    // Painted cupboards to the ceiling with brass pulls, a range under a brass hood, and a marble island.\n    vec3 door = mix(cloth, wall, 0.25); vec3 h;\n    if (homeBox(o, rd, vec3(1.45, 0.44, D - 0.32), vec3(1.65, 0.44, 0.31), door, t, c)) { h = o + rd * t; if (abs(h.x - 1.5) < 0.45) c = h.y > 0.76 ? HOME_GOLD * 0.7 : abs(h.x - 1.5) < 0.36 && h.y > 0.22 && h.y < 0.64 ? vec3(0.03) : dark; else if (fract((h.x - 0.05) / 0.5) < 0.03) c *= 0.5; else if (abs(h.y - 0.72) < 0.012 && abs(fract((h.x - 0.05) / 0.5) - 0.5) < 0.2) c = HOME_GOLD; }\n    homeBox(o, rd, vec3(1.45, 0.90, D - 0.33), vec3(1.67, 0.02, 0.33), stone, t, c);\n    if (homeBox(o, rd, vec3(-0.45, 1.2, D - 0.33), vec3(0.34, 1.2, 0.33), door, t, c)) { h = o + rd * t; if (abs(h.x + 0.16) < 0.012 && abs(h.y - 1.2) < 0.3) c = HOME_GOLD; }\n    homeBox(o, rd, vec3(0.45, 2.0, D - 0.18), vec3(0.45, 0.42, 0.17), door, t, c); homeBox(o, rd, vec3(2.55, 2.0, D - 0.18), vec3(0.45, 0.42, 0.17), door, t, c);\n    homeBox(o, rd, vec3(1.5, 1.80, D - 0.25), vec3(0.50, 0.12, 0.24), HOME_GOLD, t, c); homeBox(o, rd, vec3(1.5, 2.35, D - 0.2), vec3(0.22, 0.45, 0.18), HOME_GOLD * 0.9, t, c);\n    if (homeBox(o, rd, vec3(2.2, 0.45, 2.05), vec3(1.25, 0.45, 0.42), stone, t, c)) { h = o + rd * t; c = homeMarble(h.xy + h.zz * vec2(0.7, 0.3), c); }\n    if (homeBox(o, rd, vec3(2.2, 0.92, 2.0), vec3(1.32, 0.03, 0.50), stone * 1.05, t, c)) { h = o + rd * t; c = homeMarble(h.xz, c); }\n    homeBouquet(o, rd, vec3(2.9, 0.95, 2.0), second, vec3(0.86, 0.40, 0.36), 0.8, t, c); homeBox(o, rd, vec3(1.45, 1.00, 2.0), vec3(0.18, 0.05, 0.14), HOME_GOLD, t, c);\n    for (int i = 0; i < 3; i++) { float x = 1.4 + 0.8 * float(i); homeBox(o, rd, vec3(x, 0.68, 1.30), vec3(0.19, 0.04, 0.18), cloth * 1.1, t, c); homeBox(o, rd, vec3(x, 0.86, 1.14), vec3(0.19, 0.10, 0.025), cloth, t, c); homeLegs(o, rd, x, 1.14, 0.15, 0.66, HOME_GOLD, t, c); }\n  } else if (library) {\n    // A ladder on the shelves, a leather-topped desk with a green lamp, a globe and a wing chair.\n    float tp = (D - 0.35 - o.z) / rd.z; vec2 q = (o + rd * tp).xy; float lx = abs(q.x - 0.55 - 0.05 * q.y);\n    if (tp > 0.0 && tp < t && q.y < H - 0.5 && q.y > 0.0 && lx < 0.24 && (lx > 0.20 || fract(q.y / 0.30) < 0.11)) { t = tp; c = wood * 1.5; }\n    float z = D - 1.75;\n    if (homeBox(o, rd, vec3(2.0, 0.40, z), vec3(0.80, 0.35, 0.34), wood * 0.9, t, c)) { vec3 h = o + rd * t; vec2 a = abs(vec2(abs(h.x - 2.0) - 0.40, h.y - 0.40)) - vec2(0.31, 0.25); if (abs(max(a.x, a.y)) < 0.012) c = HOME_GOLD * 0.8; }\n    if (homeBox(o, rd, vec3(2.0, 0.77, z), vec3(0.90, 0.025, 0.42), wood * 1.2, t, c) && rd.y < 0.0) { vec3 h = abs(o + rd * t - vec3(2.0, 0.0, z)); if (h.x < 0.72 && h.z < 0.30) c = vec3(0.08, 0.26, 0.16); }\n    homeBox(o, rd, vec3(2.35, 0.82, z), vec3(0.16, 0.03, 0.12), second, t, c); homeBox(o, rd, vec3(2.37, 0.87, z), vec3(0.14, 0.02, 0.10), vec3(0.42, 0.05, 0.09), t, c);\n    tp = (z - o.z) / rd.z; q = (o + rd * tp).xy - vec2(1.5, 0.79);\n    if (tp > 0.0 && tp < t && q.y > 0.0) { if (abs(q.x) < 0.17 && q.y > 0.27 && q.y < 0.38) { t = tp; c = vec3(0.10, 0.62, 0.32) * (0.8 + 2.0 * (0.38 - q.y)); glow = 1.0; } else if (abs(q.x) < (q.y < 0.03 ? 0.09 : 0.013) && q.y < 0.40) { t = tp; c = HOME_GOLD; } }\n    tp = (D - 1.2 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(3.25, 0.95); float r = length(q);\n    if (tp > 0.0 && tp < t) { if (r < 0.27) { t = tp; glow = 0.0; c = mix(vec3(0.16, 0.36, 0.48), vec3(0.72, 0.58, 0.32), step(0.15, sin(q.x * 17.0 + seed * 20.0) * sin(q.y * 14.0 + 1.0))) * (1.15 - 2.2 * dot(q + 0.05, q + 0.05)); } else if (r < 0.30 || (q.y < -0.27 && abs(abs(q.x) - 0.22 * (-0.27 - q.y) / 0.68) < 0.018 && q.y > -0.95)) { t = tp; glow = 0.0; c = HOME_GOLD * 0.8; } }\n    float t0 = t; homeFauteuil(o, rd, 4.35, D - 2.0, vec3(0.46, 0.19, 0.08), t, c); if (t < t0) glow = 0.0;\n  } else {\n    // The designer lounge: a long low sofa, an arc lamp over it, a stone table, a sculpture on its plinth.\n    homeSofa(o, rd, 1.85, D - 0.85, 1.45, 1.0, cloth, second, t, c);\n    homeBox(o, rd, vec3(1.7, 0.22, D - 2.1), vec3(0.42, 0.20, 0.36), homeHash(seed, 17.0) < 0.5 ? stone : dark, t, c); homeBox(o, rd, vec3(2.35, 0.16, D - 2.3), vec3(0.30, 0.14, 0.28), HOME_GOLD, t, c);\n    homeBouquet(o, rd, vec3(1.6, 0.42, D - 2.1), dark, second, 0.75, t, c);\n    homeBox(o, rd, vec3(5.0, 0.45, D - 0.6), vec3(0.20, 0.45, 0.20), vec3(0.88), t, c);\n    float tp = (D - 0.6 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(5.0, 1.18); float r = length(q * vec2(1.0, 0.8));\n    if (tp > 0.0 && tp < t && r < 0.25 && r > 0.11) { t = tp; c = HOME_GOLD * (0.8 + 1.4 * q.y); }\n    homeFauteuil(o, rd, 4.0, D - 1.9, second, t, c);\n    tp = (D - 1.3 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(-0.35, 0.0); vec2 e = (q - vec2(0.0, 1.15)) / vec2(1.25, 0.95);\n    if (tp > 0.0 && tp < t && q.x > -0.06) { if ((q.y > 1.15 && abs(length(e) - 1.0) < 0.017) || (q.y < 1.15 && q.y > 0.0 && abs(q.x) < 0.017) || (q.y < 0.05 && q.y > 0.0 && q.x < 0.2)) { if (q.x < 1.25) { t = tp; c = HOME_GOLD; } }\n      vec2 b = q - vec2(1.25, 1.15); if (length(b) < 0.21 && b.y > -0.02) { t = tp; c = HOME_GOLD * (0.8 + b.y); } else if (length(b + vec2(0.0, 0.02)) < 0.10) { t = tp; c = vec3(1.4, 1.2, 0.85); glow = 1.0; } }\n  }\n  if (kitchen) for (int i = 0; i < 3; i++) homeChandelier(o, rd, vec3(1.4 + 0.8 * float(i), lit.y, 2.0), T.lamp > 1.5 && T.lamp < 2.5 ? 4.0 : T.lamp, second, 0.62, t, c, glow);\n  else homeChandelier(o, rd, lit, T.lamp, second, 1.2, t, c, glow);\n  if (!kitchen && !dining) homeChandelier(o, rd, vec3(4.3, lit.y, lit.z), T.lamp, second, 0.85, t, c, glow);\n  vec3 hp = o + rd * t, hl = hp - lit + vec3(0.0, 0.2, 0.0);\n  c *= glow > 0.5 ? vec3(1.0) : mix(1.0, 0.62, smoothstep(0.0, D, hp.z)) * vec3(0.78, 0.77, 0.75) + 0.60 / (0.6 + dot(hl, hl)) * vec3(0.95, 0.74, 0.46);\n  return c;\n}\n/** Plants on the window sill, in front of everything. */\nvec3 homeSill(vec3 c, vec3 ro, vec3 rd, float sill, float house) {\n  float ts = 0.16 / rd.z, sxp = ro.x + rd.x * ts, pc = floor(sxp / 0.62), ph = homeHash(pc, house + 2.0);\n  if (ph >= 0.30) return c;\n  vec2 q = vec2(sxp - (pc + 0.5) * 0.62, ro.y + rd.y * ts - sill);\n  // Six blades fanned out of the pot.\n  float leaf = 1.0, tone = 0.0;\n  for (int i = 0; i < 6; i++) {\n    float k = (float(i) - 2.5) * 0.36 + 0.3 * (ph - 0.2), l = 0.30 - 0.03 * abs(float(i) - 2.5) + 0.05 * sin(ph * 60.0 + float(i) * 2.3);\n    vec2 d = vec2(sin(k), cos(k)), v = q - vec2(0.0, 0.13);\n    float m = dot(v, d) / l, w = abs(dot(v, vec2(d.y, -d.x))) - 0.045 * sin(3.14159 * clamp(m, 0.0, 1.0));\n    if (m > 0.0 && m < 1.0 && w < leaf) { leaf = w; tone = 0.3 + 0.7 * fract(float(i) * 0.618) * m; }\n  }\n  if (q.y > 0.0 && q.y < 0.15 && abs(q.x) < 0.065 + 0.15 * q.y) return homePick(ph / 0.30, vec3(0.56, 0.26, 0.14), vec3(0.72, 0.70, 0.65), vec3(0.16, 0.30, 0.44), vec3(0.60, 0.46, 0.20)) * 0.62;\n  return leaf < 0.0 ? mix(vec3(0.03, 0.13, 0.04), vec3(0.17, 0.40, 0.09), tone) * 0.85 : c;\n}\nvec3 homeRay(vec3 rd) { return vec3(abs(rd.x) < 1e-3 ? 1e-3 : rd.x, abs(rd.y) < 1e-3 ? 1e-3 : rd.y, max(rd.z, 0.08)); }\nvec3 cityHomeRoom(float x, float y, float halfH, vec3 rd, float house, float mpp, float grand) {\n  float sill = halfH > 0.95 ? 0.42 : 0.72, H = 2.0 * halfH + sill + 0.34, D = mix(3.8000, 5.2000, homeHash(house, 1.0));\n  vec3 ro = vec3(x, y + halfH + sill, 0.0); rd = homeRay(rd);\n  // The room behind this stretch of the front: most houses are one room wide.\n  float at = floor(ro.x / 6.4000);\n  vec3 o = vec3(ro.x - at * 6.4000 - 0.8000, ro.yz), r = rd;\n  // Half the rooms are the other way round.\n  if (homeHash(house, at + 50.0) < 0.5) { o.x = 4.8000 - o.x; r.x = -r.x; }\n  // A grand room is 0.4 m higher and 0.6 m deeper than the ordinary one behind the same window.\n  vec3 c = grand > 0.5 ? homeGrandDraw(o, r, H + 0.4000, D + 0.6000, homeTasteOf(house, at), fract(house + at * 0.37), mpp)\n    : homeRoomDraw(o, r, H, D, homeTasteOf(house, at), fract(house + at * 0.37), mpp);\n  return homeSill(c, ro, rd, sill, house);\n}",
 "art": "materials/home-art/pictures.webp",
 "shops": [
  [
   "shoes",
   "Shoes",
   "shoes"
  ],
  [
   "sports",
   "Sports",
   "sports"
  ],
  [
   "candy",
   "Candy",
   "candy"
  ],
  [
   "cafe",
   "Cafe",
   "cafe"
  ],
  [
   "restaurant",
   "Restaurant",
   "restaurant"
  ],
  [
   "tapas",
   "Tapas",
   "tapas"
  ],
  [
   "pizzeria",
   "Pizzeria",
   "pizzeria"
  ],
  [
   "bistro",
   "Bistro",
   "bistro"
  ],
  [
   "mezze",
   "Mezze",
   "mezze"
  ],
  [
   "wineBar",
   "Wine bar",
   "wineBar"
  ],
  [
   "japanese",
   "Japanese",
   "japanese"
  ],
  [
   "asian",
   "Asian",
   "asian"
  ],
  [
   "indian",
   "Indian",
   "indian"
  ],
  [
   "grill",
   "Grill",
   "grill"
  ],
  [
   "brownBar",
   "Brown bar",
   "brownBar"
  ],
  [
   "cocktailBar",
   "Cocktail bar",
   "cocktailBar"
  ],
  [
   "queerBar",
   "Queer bar",
   "queerBar"
  ],
  [
   "bags",
   "Bags",
   "bags"
  ],
  [
   "secondHand",
   "Second hand",
   "secondHand"
  ],
  [
   "kids",
   "Kids",
   "kids"
  ],
  [
   "lingerie",
   "Lingerie",
   "lingerie"
  ],
  [
   "boutique",
   "Boutique",
   "boutique"
  ],
  [
   "menswear",
   "Menswear",
   "menswear"
  ],
  [
   "womenswear",
   "Womenswear",
   "womenswear"
  ],
  [
   "hairdresser",
   "Hairdresser",
   "hairdresser"
  ],
  [
   "beautySalon",
   "Beauty salon",
   "beautySalon"
  ],
  [
   "office",
   "Office",
   "office"
  ],
  [
   "practice",
   "Practice",
   "practice"
  ],
  [
   "dental",
   "Dental",
   "dental"
  ],
  [
   "hotel",
   "Hotel",
   "hotel"
  ],
  [
   "bakery",
   "Bakery",
   "bakery"
  ],
  [
   "cheeseShop",
   "Cheese shop",
   "cheeseShop"
  ],
  [
   "butcher",
   "Butcher",
   "butcher"
  ],
  [
   "fishmonger",
   "Fishmonger",
   "fishmonger"
  ],
  [
   "pastryShop",
   "Pastry shop",
   "pastryShop"
  ],
  [
   "nutShop",
   "Nut shop",
   "nutShop"
  ],
  [
   "deli",
   "Deli",
   "deli"
  ],
  [
   "teaShop",
   "Tea shop",
   "teaShop"
  ],
  [
   "roastery",
   "Roastery",
   "roastery"
  ],
  [
   "grocery",
   "Grocery",
   "grocery"
  ],
  [
   "albertHeijn",
   "Albert heijn",
   "albertHeijn"
  ],
  [
   "supermarket",
   "Supermarket",
   "supermarket"
  ],
  [
   "discounter",
   "Discounter",
   "discounter"
  ],
  [
   "organicShop",
   "Organic shop",
   "organicShop"
  ],
  [
   "toko",
   "Toko",
   "toko"
  ],
  [
   "warung",
   "Warung",
   "warung"
  ],
  [
   "artSupplies",
   "Art supplies",
   "artSupplies"
  ],
  [
   "yarnShop",
   "Yarn shop",
   "yarnShop"
  ],
  [
   "tanning",
   "Tanning",
   "tanning"
  ],
  [
   "massage",
   "Massage",
   "massage"
  ],
  [
   "coffeeBar",
   "Coffee bar",
   "coffeeBar"
  ],
  [
   "greengrocer",
   "Greengrocer",
   "greengrocer"
  ],
  [
   "appliances",
   "Appliances",
   "appliances"
  ],
  [
   "carpets",
   "Carpets",
   "carpets"
  ],
  [
   "yoga",
   "Yoga",
   "yoga"
  ],
  [
   "ducks",
   "Ducks",
   "ducks"
  ],
  [
   "burgerBar",
   "Burger bar",
   "burgerBar"
  ],
  [
   "turkishBakery",
   "Turkish bakery",
   "turkishBakery"
  ],
  [
   "diy",
   "Diy",
   "diy"
  ],
  [
   "takeaway",
   "Takeaway",
   "takeaway"
  ],
  [
   "doner",
   "Doner",
   "doner"
  ],
  [
   "snackWall",
   "Snack wall",
   "snackWall"
  ],
  [
   "iceCream",
   "Ice cream",
   "iceCream"
  ],
  [
   "wineShop",
   "Wine shop",
   "wineShop"
  ],
  [
   "souvenir",
   "Souvenir",
   "souvenir"
  ],
  [
   "toys",
   "Toys",
   "toys"
  ],
  [
   "books",
   "Books",
   "books"
  ],
  [
   "cards",
   "Cards",
   "cards"
  ],
  [
   "records",
   "Records",
   "records"
  ],
  [
   "guitars",
   "Guitars",
   "guitars"
  ],
  [
   "synths",
   "Synths",
   "synths"
  ],
  [
   "drums",
   "Drums",
   "drums"
  ],
  [
   "violins",
   "Violins",
   "violins"
  ],
  [
   "brass",
   "Brass",
   "brass"
  ],
  [
   "instruments",
   "Instruments",
   "instruments"
  ],
  [
   "pianos",
   "Pianos",
   "pianos"
  ],
  [
   "department",
   "Department",
   "department"
  ],
  [
   "discount",
   "Discount",
   "discount"
  ],
  [
   "housewares",
   "Housewares",
   "housewares"
  ],
  [
   "variety",
   "Variety",
   "variety"
  ],
  [
   "furniture",
   "Furniture",
   "furniture"
  ],
  [
   "bedroom",
   "Bedroom",
   "bedroom"
  ],
  [
   "lighting",
   "Lighting",
   "lighting"
  ],
  [
   "hardware",
   "Hardware",
   "hardware"
  ],
  [
   "laundry",
   "Laundry",
   "laundry"
  ],
  [
   "jeweller",
   "Jeweller",
   "jeweller"
  ],
  [
   "optician",
   "Optician",
   "optician"
  ],
  [
   "phone",
   "Phone",
   "phone"
  ],
  [
   "telecom",
   "Telecom",
   "telecom"
  ],
  [
   "electronics",
   "Electronics",
   "electronics"
  ],
  [
   "gallery",
   "Gallery",
   "gallery"
  ],
  [
   "arcade",
   "Arcade",
   "arcade"
  ],
  [
   "bikes",
   "Bikes",
   "bikes"
  ],
  [
   "garage",
   "Garage",
   "garage"
  ],
  [
   "gym",
   "Gym",
   "gym"
  ],
  [
   "florist",
   "Florist",
   "florist"
  ],
  [
   "petShop",
   "Pet shop",
   "petShop"
  ],
  [
   "pharmacy",
   "Pharmacy",
   "pharmacy"
  ],
  [
   "drugstore",
   "Drugstore",
   "drugstore"
  ],
  [
   "tailor",
   "Tailor",
   "tailor"
  ],
  [
   "tattoo",
   "Tattoo",
   "tattoo"
  ],
  [
   "coffeeshop",
   "Coffeeshop",
   "coffeeshop"
  ],
  [
   "smartshop",
   "Smartshop",
   "smartshop"
  ],
  [
   "tobacco",
   "Tobacco",
   "tobacco"
  ],
  [
   "daycare",
   "Daycare",
   "daycare"
  ]
 ]
};
