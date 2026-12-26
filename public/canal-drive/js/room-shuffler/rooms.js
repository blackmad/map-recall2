window.ROOMS = {
 "version": "085be2b7",
 "taste": {
  "kind": [
   "Sitting room",
   "TV room",
   "Dining room",
   "Kitchen",
   "Study",
   "Sofa and dining table",
   "Playroom",
   "Painter's room",
   "Room full of plants",
   "Bike workshop"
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
  ],
  "left": [
   "Nothing",
   "Tall clock",
   "Reading lamp",
   "Wood stove",
   "Guitar"
  ],
  "right": [
   "Nothing",
   "Dog in its basket",
   "Aquarium",
   "Record player",
   "Big plant"
  ]
 },
 "grandTaste": {
  "kind": [
   "Salon with fireplace",
   "Music room",
   "Grand dining room",
   "Marble kitchen",
   "Library",
   "Designer lounge",
   "Winter garden",
   "Billiard room",
   "Sculpture gallery",
   "Bar"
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
  ],
  "left": [
   "Nothing",
   "Tall clock",
   "Reading lamp",
   "Wood stove",
   "Guitar"
  ],
  "right": [
   "Nothing",
   "Dog in its basket",
   "Aquarium",
   "Record player",
   "Big plant"
  ]
 },
 "sill": [
  "Plants",
  "Cat",
  "Tulips",
  "Little canal houses",
  "Model ship",
  "Candles"
 ],
 "grandRoom": {
  "riseM": 0.4,
  "deepM": 0.6,
  "open": 0.75
 },
 "reflMin": "0.0500",
 "reflGain": "1.4000",
 "glsl": "\nstruct HomeTaste { float kind, wall, cloth, wood, lamp, back, left, right; };\nfloat homeHash(float a, float b) { return fract(sin(a * 91.17 + b * 47.53) * 43758.5453); }\nuniform sampler2D homeArt;\nuniform float homeArtReady;\nvec3 homePicture(float i, vec2 q, vec2 m, vec2 foot) {\n  vec2 g = foot / m, e = clamp(0.5 * g, vec2(0.001953), vec2(0.25));\n  vec2 uv = clamp(vec2(0.5 + 0.5 * q.x, 0.5 - 0.5 * q.y), e, 1.0 - e), grid = vec2(4.0, 4.0);\n  return textureGrad(homeArt, (vec2(mod(i, grid.x), floor(i / grid.x)) + uv) / grid, vec2(g.x / grid.x, 0.0), vec2(0.0, g.y / grid.y)).rgb * 1.3;\n}\n/** The k-th landscape or portrait picture of a room: different k, different picture. */\nfloat homeLandscape(float seed, float k) { return mod(floor(homeHash(seed, 21.0) * 8.0) + k, 8.0); }\nfloat homePortrait(float seed, float k) { return 8.0 + mod(floor(homeHash(seed, 22.0) * 8.0) + k, 8.0); }\nvec3 homePick(float h, vec3 a, vec3 b, vec3 c, vec3 d) { return h < 0.25 ? a : h < 0.5 ? b : h < 0.75 ? c : d; }\nvec3 homePal(float i, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e, vec3 g) { return i < 0.5 ? a : i < 1.5 ? b : i < 2.5 ? c : i < 3.5 ? d : i < 4.5 ? e : g; }\n/** One colour scheme a house; the kind of room and its back wall change along a long front. */\nHomeTaste homeTasteOf(float house, float at) {\n  float k = homeHash(house, at + 9.0);\n  return HomeTaste(k < 0.2000 ? 0.0 : k < 0.3500 ? 1.0 : k < 0.5100 ? 2.0 : k < 0.6300 ? 3.0 : k < 0.7000 ? 4.0 : k < 0.8400 ? 5.0 : k < 0.8900 ? 6.0 : k < 0.9200 ? 7.0 : k < 0.9700 ? 8.0 : 9.0,\n    floor(homeHash(house, 2.0) * 6.0), floor(homeHash(house, 3.0) * 6.0), floor(homeHash(house, 4.0) * 4.0), floor(homeHash(house, 5.0) * 5.0), floor(homeHash(house, at + 31.0) * 2.0),\n    floor(homeHash(house, at + 61.0) * 5.0), floor(homeHash(house, at + 71.0) * 5.0));\n}\n// Every call below is written out again by the graphics card's compiler, so what a hit needs only once (the edges of a box,\n// a painting, a chair) is noted here and done once, by homeDraw.\nvec3 homeInv, homeHitB, homeHitS; float homeHitT;\n/** A box (centre b, half size s) of colour k, if it is nearer than t. homeEdge shades it. */\nbool homeBox(vec3 o, vec3 rd, vec3 b, vec3 s, vec3 k, inout float t, inout vec3 c) {\n  vec3 m = (b - o) * homeInv, h = abs(homeInv) * s, lo = m - h, hi = m + h;\n  float n = max(max(lo.x, lo.y), lo.z), e = min(min(hi.x, hi.y), hi.z);\n  if (n > e || n < 0.0 || n >= t) return false;\n  t = homeHitT = n; homeHitB = b; homeHitS = s; c = k;\n  return true;\n}\n/** The box that is seen: top light, front mid, sides dark, edges softly darker. */\nfloat homeEdge(vec3 o, vec3 rd, float t) {\n  vec3 lo = (homeHitB - o) * homeInv - abs(homeInv) * homeHitS, p = abs(o + rd * t - homeHitB) / homeHitS;\n  bool top = lo.y >= max(lo.x, lo.z), side = !top && lo.x >= lo.z;\n  vec2 q = top ? p.xz : side ? p.yz : p.xy;\n  return (top ? (rd.y < 0.0 ? 1.18 : 0.5) : side ? 0.72 : 1.0) * (1.0 - 0.22 * smoothstep(0.86, 1.0, max(q.x, q.y)));\n}\n/** The painting on the spot that is seen: number, point and half size, footprint, how much of it shows. */\nvec2 homePicQ, homePicM, homePicF; float homePicI, homePicT, homePicW;\nvoid homeHang(float i, vec2 q, vec2 m, vec2 foot, float t, float w) { homePicI = i; homePicQ = q; homePicM = m; homePicF = foot; homePicT = t; homePicW = w; }\n/** Seats and flowers of a room, drawn in one loop: (x, z, half width, sort), sort 0 a sofa, 1 one with its back to the street, 2 a chair, 3 one with its back to the street, 4 a round-backed armchair. */\nint homeSeats, homeVases; vec4 homeSeatAt[6], homeVaseAt[4]; vec3 homeSeatK[6], homeSeatL[6], homeVaseK[4], homeVaseL[4];\nvoid homeSeat(float x, float z, float w, float sort, vec3 k, vec3 l) { homeSeatAt[homeSeats] = vec4(x, z, w, sort); homeSeatK[homeSeats] = k; homeSeatL[homeSeats++] = l; }\nvoid homeVase(vec3 at, vec3 vase, vec3 k, float size) { homeVaseAt[homeVases] = vec4(at, size); homeVaseK[homeVases] = vase; homeVaseL[homeVases++] = k; }\n/** A pair of legs at x = lx +- w, h high, on the plane z. */\nvoid homeLegs(vec3 o, vec3 rd, float lx, float z, float w, float h, vec3 k, inout float t, inout vec3 c) {\n  float tp = (z - o.z) / rd.z; vec2 p = (o + rd * tp).xy;\n  if (tp > 0.0 && tp < t && p.y > 0.0 && p.y < h && abs(abs(p.x - lx) - w) < 0.026) { t = tp; c = k; }\n}\n/** A chair: seat, legs and a slatted back on its far (side 1) or near (side -1) edge. */\nvoid homeChair(vec3 o, vec3 rd, float x, float z, float side, vec3 k, inout float t, inout vec3 c) {\n  homeBox(o, rd, vec3(x, 0.45, z), vec3(0.21, 0.025, 0.20), k * 1.15, t, c);\n  float tp = (z + side * 0.2 - o.z) / rd.z; vec2 p = (o + rd * tp).xy; p.x = abs(p.x - x);\n  if (tp > 0.0 && tp < t && p.x < 0.21 && p.y > 0.0 && p.y < 0.90 && (p.x > 0.175 || p.y > 0.80 || (p.y > 0.60 && p.y < 0.68))) { t = tp; c = k * 0.9; }\n  homeLegs(o, rd, x, z - side * 0.18, 0.185, 0.44, k * 0.8, t, c);\n}\n/** A sofa w half wide whose back is on its far (side 1) or near (side -1) edge, with two cushions. */\nvoid homeSofa(vec3 o, vec3 rd, float x, float z, float w, float side, vec3 k, vec3 pillow, inout float t, inout vec3 c) {\n  if (homeBox(o, rd, vec3(x, 0.29, z), vec3(w, 0.16, 0.42), k, t, c) && abs(o.x + rd.x * t - x) < 0.012) c *= 0.55;\n  if (homeBox(o, rd, vec3(x, 0.58, z + side * 0.34), vec3(w, 0.28, 0.11), k * 0.92, t, c) && abs(o.x + rd.x * t - x) < 0.012) c *= 0.55;\n  homeBox(o, rd, vec3(x - w - 0.08, 0.36, z), vec3(0.10, 0.25, 0.44), k * 0.86, t, c);\n  homeBox(o, rd, vec3(x + w + 0.08, 0.36, z), vec3(0.10, 0.25, 0.44), k * 0.86, t, c);\n  if (side > 0.0) {\n    homeBox(o, rd, vec3(x - w + 0.28, 0.61, z + 0.16), vec3(0.20, 0.17, 0.07), pillow, t, c);\n    homeBox(o, rd, vec3(x + w - 0.36, 0.59, z + 0.13), vec3(0.18, 0.15, 0.07), mix(pillow, vec3(0.8), 0.6), t, c);\n  }\n}\n/** A hanging lamp: its flex from the ceiling and one of five shades around y = ly. */\nvoid homeLamp(vec3 o, vec3 rd, vec3 at, float style, vec3 k, float size, inout float t, inout vec3 c, inout float glow) {\n  float tp = (at.z - o.z) / rd.z; if (tp >= t) return;\n  vec2 l = ((o + rd * tp).xy - at.xy) / size, a = vec2(abs(l.x), l.y);\n  vec3 warm = vec3(1.25, 1.02, 0.66);\n  float g = -1.0; vec3 s = k * (0.7 + 1.2 * clamp(l.y, 0.0, 0.3));\n  if (style < 0.5) { if (length(l * vec2(1.0, 1.25)) < 0.23 && l.y > -0.02) g = 0.0; else if (length(l + vec2(0.0, 0.03)) < 0.075) g = 1.0; }\n  else if (style < 1.5) { if (length(l) < 0.27) { g = 1.0; warm = vec3(1.02, 0.93, 0.76) * (0.86 + 0.14 * step(0.18, fract(l.y * 14.0))) * (1.0 - 0.9 * dot(l, l)); } }\n  else if (style < 2.5) { if (l.y > -0.02 && l.y < 0.26 && a.x < 0.24 - 0.80 * l.y) g = 0.0; else if (length(l + vec2(0.0, 0.02)) < 0.06) g = 1.0; }\n  else if (style < 3.5) { if (a.x < 0.27 && abs(l.y) < 0.12) { g = 1.0; warm = mix(vec3(1.05, 0.88, 0.60), k * 1.1, 0.45) * (1.0 - 0.8 * a.x * a.x); } }\n  else { float i = clamp(floor(l.x / 0.17 + 0.5), -1.0, 1.0); vec2 b = l - vec2(i * 0.17, 0.10 * i * i - 0.04); if (length(b) < 0.055) g = 1.0; else if (abs(b.x) < 0.010 && b.y > 0.0) { g = 0.0; s = vec3(0.08); } }\n  if (g < 0.0 && a.x < 0.012 && l.y > 0.0) { g = 0.0; s = vec3(0.08); }\n  if (g >= 0.0) { t = tp; c = g > 0.5 ? warm : s; glow = g; }\n}\n/** A television on the plane of its front, switched on: a pitch, a landscape or the news. */\nvoid homeTv(vec3 o, vec3 rd, vec3 at, vec2 s, float show, inout float t, inout vec3 c, inout float glow) {\n  homeBox(o, rd, at + vec3(0.0, 0.0, 0.03), vec3(s, 0.025), vec3(0.03), t, c);\n  float tp = (at.z - o.z) / rd.z; vec2 p = ((o + rd * tp).xy - at.xy) / (s - 0.018);\n  if (tp >= t || max(abs(p.x), abs(p.y)) > 1.0) return;\n  t = tp; glow = 1.0;\n  if (show < 0.34) { c = vec3(0.13, 0.42, 0.12) * (0.9 + 0.2 * step(0.5, fract(p.x * 3.0 + p.y * 0.6))); if (abs(length(p * vec2(1.7, 1.0)) - 0.42) < 0.03 || abs(p.x) < 0.012) c = vec3(0.8); if (p.y > 0.72) c = vec3(0.40, 0.44, 0.52); }\n  else if (show < 0.67) c = mix(vec3(0.10, 0.26, 0.16), mix(vec3(0.95, 0.62, 0.34), vec3(0.24, 0.42, 0.72), clamp(p.y, 0.0, 1.0)), smoothstep(-0.02, 0.02, p.y + 0.15 - 0.16 * sin(p.x * 3.1 + show * 20.0)));\n  else { c = mix(vec3(0.08, 0.20, 0.46), vec3(0.20, 0.42, 0.72), p.y * 0.5 + 0.5); if (length((p - vec2(-0.25, 0.22)) * vec2(1.6, 1.0)) < 0.26) c = vec3(0.72, 0.48, 0.34); else if (p.y < -0.05 && abs(p.x + 0.25) < 0.34) c = vec3(0.12, 0.12, 0.16); if (p.y < -0.62) c = vec3(0.74, 0.12, 0.10); }\n}\n/** A bookcase 2.3 wide from b = (0, 0) up to top: shelves of upright spines. */\nvoid homeBooks(vec2 b, float top, float seed, vec3 wood, float aa, inout vec3 c) {\n  if (b.x < 0.0 || b.x > 2.3 || b.y < 0.0 || b.y > top) return;\n  vec2 s = vec2(b.x / 0.767, b.y / 0.36), i = floor(s), q = fract(s);\n  float book = floor(b.x / 0.052), h = homeHash(book + i.y * 57.0, seed), tall = 0.55 + 0.32 * homeHash(book, i.y + 3.0);\n  vec3 spine = homePick(homeHash(h, 5.0), vec3(0.56, 0.16, 0.12), vec3(0.14, 0.28, 0.42), vec3(0.74, 0.62, 0.36), vec3(0.74, 0.72, 0.66)) * (0.7 + 0.5 * h);\n  c = q.y < tall && homeHash(i.x + 5.0, i.y + seed * 9.0) > 0.14 ? spine : wood * 0.32;\n  c = mix(c, vec3(0.33, 0.24, 0.17), smoothstep(0.02, 0.10, aa) * 0.7);\n  if (q.x < 0.05 || q.x > 0.95 || q.y < 0.08) c = wood * 1.1;\n}\n\nconst vec3 HOME_GOLD = vec3(0.78, 0.55, 0.20);\n/** The point where the ray crosses the plane z, from (at.x, at.y); false when something nearer hides it. */\nbool homeFlat(vec3 o, vec3 rd, vec3 at, float t, out vec2 p, out float tp) { tp = (at.z - o.z) / rd.z; p = (o + rd * tp).xy - at.xy; return tp > 0.0 && tp < t; }\nfloat homeSeg(vec2 p, vec2 a, vec2 b) { vec2 d = b - a; return length(p - a - d * clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0)); }\n/** A plant in a pot: style 0 a palm, 1 round leaves on stems, 2 upright blades, 3 a cactus. */\nvoid homePlant(vec3 o, vec3 rd, vec3 at, float size, float style, vec3 pot, inout float t, inout vec3 c) {\n  vec2 p; float tp; if (!homeFlat(o, rd, at, t, p, tp)) return;\n  p /= size; if (abs(p.x) > 0.62 || p.y < 0.0 || p.y > 1.35) return;\n  if (p.y < 0.30) { if (abs(p.x) < 0.13 + 0.16 * p.y) { t = tp; c = pot * (p.y > 0.25 ? 1.15 : 1.0 - 1.6 * abs(p.x + 0.05)); } return; }\n  vec2 v = p - vec2(0.0, 0.30);\n  if (style > 2.5) {\n    float d = min(homeSeg(v, vec2(0.0), vec2(0.0, 0.62)) - 0.085, min(min(homeSeg(v, vec2(0.0, 0.22), vec2(0.20, 0.24)), homeSeg(v, vec2(0.20, 0.24), vec2(0.20, 0.46))), min(homeSeg(v, vec2(0.0, 0.32), vec2(-0.19, 0.34)), homeSeg(v, vec2(-0.19, 0.34), vec2(-0.19, 0.52)))) - 0.055);\n    if (d < 0.0) { t = tp; c = vec3(0.14, 0.38, 0.17) * (0.75 + 0.5 * step(0.4, fract(p.x * 26.0))); } else if (length(v - vec2(0.0, 0.72)) < 0.04) { t = tp; c = vec3(0.85, 0.30, 0.42); }\n    return;\n  }\n  for (int i = 0; i < 9; i++) {\n    float k = (float(i) - 4.0) * (style > 1.5 ? 0.13 : 0.31), l = style > 1.5 ? 0.78 - 0.05 * abs(float(i) - 4.0) + 0.08 * sin(float(i) * 2.4) : 0.86 - 0.07 * abs(float(i) - 4.0) + 0.06 * sin(float(i) * 3.7);\n    vec2 d = vec2(sin(k), cos(k)); float m = dot(v, d) / l, h = 0.0; vec2 w = v;\n    if (style < 0.5) { w.y += 0.34 * m * m * abs(sin(k)); m = dot(w, d) / l; h = 0.050 * sin(3.1416 * clamp(m, 0.0, 1.0)); }\n    else if (style < 1.5) { h = 0.010; vec2 e = v - d * l * 0.92; e = vec2(dot(e, vec2(d.y, -d.x)), dot(e, d)); if (length(e * vec2(1.0, 0.85)) < 0.135 && !(abs(e.x) > 0.05 && fract(e.y * 13.0) < 0.22)) h = 1.0; if (m > 1.2) m = 0.99; }\n    else h = 0.045 * sin(3.1416 * clamp(0.25 + 0.75 * m, 0.0, 1.0));\n    if (m > 0.0 && (m < 1.0 || h > 0.9) && (h > 0.9 || abs(dot(w, vec2(d.y, -d.x))) < h)) { t = tp; c = mix(vec3(0.05, 0.20, 0.07), vec3(0.24, 0.50, 0.15), clamp(0.25 + 0.6 * fract(float(i) * 0.618) + 0.2 * m, 0.0, 1.0)); }\n  }\n}\n/** A set of plants: 0 the plant room's, with a rack of small ones, 1 the winter garden's, 2 one big plant in the right-hand corner. One loop, because every call written out makes the shader longer to compile. */\nvoid homeGreens(vec3 o, vec3 rd, float D, float set, float seed, vec3 k, vec3 k2, inout float t, inout vec3 c) {\n  // (x, metres before the back wall, size, style)\n  vec4 A[10] = vec4[10](vec4(-0.15, 0.9, 1.55, 0.0), vec4(2.75, 0.7, 1.35, 1.0), vec4(4.75, 1.3, 1.40, 0.0), vec4(0.75, 1.9, 0.80, 2.0), vec4(3.35, 2.0, 0.72, 3.0), vec4(-0.2, 0.9, 1.85, 0.0), vec4(2.75, 0.8, 1.80, 0.0), vec4(5.0, 1.2, 1.70, 1.0), vec4(0.65, 1.3, 1.05, 1.0), vec4(3.25, 1.7, 0.95, 2.0));\n  int n = set < 0.5 ? 11 : set < 1.5 ? 5 : 1;\n  for (int i = 0; i < n; i++) {\n    float a = float(i), j = a - 5.0; vec4 q; vec3 pot = mod(a, 2.0) < 0.5 ? k : k2; float y = 0.0;\n    if (set > 1.5) q = vec4(4.98, 0.6, 1.18, floor(homeHash(seed, 20.0) * 4.0));\n    else if (i < 5) q = A[i + (set > 0.5 ? 5 : 0)];\n    else { float row = floor(j / 3.0); q = vec4(0.90 + 0.40 * (j - 3.0 * row), 0.28, 0.42 + 0.08 * row, mod(j + 1.0 + row, 4.0)); y = 0.64 + 0.60 * row; }\n    if (set < 0.5 && mod(a, 3.0) > 1.5) pot = vec3(0.72, 0.38, 0.24);\n    homePlant(o, rd, vec3(q.x, y, D - q.y), q.z, q.w, pot, t, c);\n  }\n}\n/** A Dutch city bike seen from its side, its wheels on at.y. */\nvoid homeBike(vec3 o, vec3 rd, vec3 at, vec3 k, inout float t, inout vec3 c) {\n  vec2 p; float tp; if (!homeFlat(o, rd, at, t, p, tp) || abs(p.x) > 0.95 || p.y < 0.0 || p.y > 1.12) return;\n  vec2 w = vec2(abs(p.x) - 0.56, p.y - 0.34); float r = length(w), f = min(min(homeSeg(p, vec2(-0.56, 0.34), vec2(-0.08, 0.30)), homeSeg(p, vec2(-0.08, 0.30), vec2(-0.24, 0.86))), min(homeSeg(p, vec2(-0.08, 0.30), vec2(0.36, 0.76)), homeSeg(p, vec2(-0.56, 0.34), vec2(-0.21, 0.74))));\n  f = min(f, min(homeSeg(p, vec2(-0.17, 0.60), vec2(0.37, 0.80)), homeSeg(p, vec2(0.34, 0.92), vec2(0.56, 0.34))));\n  vec3 s = vec3(-1.0);\n  if (abs(r - 0.33) < 0.020) s = vec3(0.06); else if (abs(r - 0.30) < 0.010) s = vec3(0.62);\n  else if (r < 0.045) s = vec3(0.55);\n  if (abs(r - 0.375) < 0.012 && p.y > 0.34) s = k * 0.8;\n  if (f < 0.018) s = k;\n  if (min(homeSeg(p, vec2(0.34, 0.92), vec2(0.30, 1.05)), homeSeg(p, vec2(0.30, 1.05), vec2(0.12, 1.02))) < 0.016) s = vec3(0.70);\n  if (homeSeg(p, vec2(-0.36, 0.93), vec2(-0.16, 0.92)) < 0.036) s = vec3(0.30, 0.17, 0.09);\n  if (abs(p.x - 0.60) < 0.17 && abs(p.y - 0.88) < 0.11) s = vec3(0.55, 0.38, 0.20) * (fract(p.y / 0.055) < 0.18 ? 0.55 : 1.0);\n  if (length(p - vec2(-0.08, 0.30)) < 0.065) s = vec3(0.12);\n  if (s.x >= 0.0) { t = tp; c = s; }\n}\n/** What stands in the left-hand corner: 1 a tall clock, 2 a reading lamp, 3 a wood stove, 4 a guitar. */\nvoid homeLeft(vec3 o, vec3 rd, float D, float H, float what, vec3 wood, vec3 k, inout float t, inout vec3 c, inout float glow) {\n  if (what < 0.5) return;\n  vec2 p; float tp, t0 = t;\n  if (what < 1.5) {\n    if (homeBox(o, rd, vec3(-0.42, 0.98, D - 0.20), vec3(0.17, 0.98, 0.15), wood * 1.05, t, c) && homeFlat(o, rd, vec3(-0.42, 0.0, D - 0.36), t, p, tp)) {\n      vec2 f = p - vec2(0.0, 1.66); float r = length(f);\n      if (r < 0.125) { t = tp; c = r > 0.112 ? HOME_GOLD : homeSeg(f, vec2(0.0), vec2(0.045, 0.055)) < 0.010 || homeSeg(f, vec2(0.0), vec2(-0.02, 0.092)) < 0.007 || (r > 0.088 && r < 0.104 && abs(fract(atan(f.y, f.x) / 0.5236 + 0.5) - 0.5) < 0.10) ? vec3(0.06) : vec3(0.90, 0.87, 0.78); }\n      else if (abs(p.x) < 0.10 && p.y > 0.50 && p.y < 1.42) { t = tp; c = homeSeg(p, vec2(0.0, 1.42), vec2(0.03, 0.80)) < 0.008 || length(p - vec2(0.03, 0.76)) < 0.055 ? HOME_GOLD * 1.2 : wood * 0.35; }\n    }\n  } else if (what < 2.5) {\n    if (homeFlat(o, rd, vec3(-0.35, 0.0, D - 0.55), t, p, tp)) {\n      if (p.y > 1.34 && p.y < 1.68 && abs(p.x) < 0.30 - 0.40 * (p.y - 1.34)) { t = tp; c = mix(vec3(1.20, 0.98, 0.66), k, 0.22); glow = 1.0; return; }\n      if ((abs(p.x) < 0.012 && p.y > 0.0 && p.y < 1.36) || (abs(p.x) < 0.15 && p.y > 0.0 && p.y < 0.03)) { t = tp; c = HOME_GOLD * 0.8; }\n    }\n  } else if (what < 3.5) {\n    vec3 iron = vec3(0.075, 0.078, 0.082);\n    homeBox(o, rd, vec3(-0.32, 0.5 * H + 0.4, D - 0.42), vec3(0.055, 0.5 * H - 0.4, 0.055), iron * 1.3, t, c);\n    homeBox(o, rd, vec3(-0.32, 0.86, D - 0.42), vec3(0.27, 0.02, 0.22), iron * 1.5, t, c);\n    if (homeBox(o, rd, vec3(-0.32, 0.52, D - 0.42), vec3(0.25, 0.32, 0.20), iron, t, c)) {\n      vec3 h = o + rd * t; vec2 q = h.xy - vec2(-0.32, 0.55);\n      if (h.z < D - 0.61 && abs(q.x) < 0.18 && abs(q.y) < 0.20) { float fl = -0.02 + 0.09 * sin(q.x * 33.0 + 1.0) + 0.06 * sin(q.x * 71.0) - 2.6 * q.x * q.x; if (q.y < fl) { c = mix(vec3(1.5, 0.95, 0.30), vec3(1.25, 0.36, 0.07), clamp((q.y + 0.2) / 0.3, 0.0, 1.0)); glow = 1.0; return; } c = vec3(0.10, 0.045, 0.02); }\n    }\n    homeLegs(o, rd, -0.32, D - 0.58, 0.20, 0.21, iron, t, c);\n    // Logs beside it.\n    if (homeFlat(o, rd, vec3(0.12, 0.0, D - 0.40), t, p, tp) && abs(p.x) < 0.17 && p.y > 0.0 && p.y < 0.36) { vec2 q = fract(vec2(p.x / 0.113 + 0.5, p.y / 0.12)) - 0.5; t = tp; c = length(q) < 0.46 ? vec3(0.66, 0.48, 0.28) * (length(q) > 0.36 ? 0.45 : 1.0 - 0.25 * step(0.6, fract(length(q) * 9.0))) : vec3(0.10, 0.07, 0.05); }\n  } else if (homeFlat(o, rd, vec3(-0.36, 0.05, D - 0.45), t, p, tp)) {\n    // Leaning a little, on a stand.\n    p = vec2(p.x + 0.10 * p.y, p.y - 0.10 * p.x); vec3 s = vec3(-1.0);\n    float b = min(length(p - vec2(0.0, 0.22)) - 0.205, length(p - vec2(0.0, 0.50)) - 0.155);\n    if (abs(p.x) < 0.14 && p.y > 0.30 && p.y < 0.42) b = min(b, abs(p.x) - 0.125);\n    if (b < 0.0) s = b > -0.018 ? vec3(0.16, 0.08, 0.04) : length(p - vec2(0.0, 0.42)) < 0.055 ? vec3(0.05) : mix(vec3(0.74, 0.42, 0.14), k, 0.25);\n    if (abs(p.x) < 0.024 && p.y > 0.46 && p.y < 1.08) s = vec3(0.13, 0.07, 0.04) * (fract(p.y / 0.055) < 0.14 ? 4.0 : 1.0);\n    if (abs(p.x) < 0.042 && p.y > 1.05 && p.y < 1.20) s = vec3(0.24, 0.12, 0.06);\n    if (abs(p.x) < 0.07 && abs(p.y - 0.17) < 0.016) s = vec3(0.10);\n    if (s.x >= 0.0) { t = tp; c = s; }\n  }\n  if (t < t0) glow = 0.0;\n}\n/** What stands in the right-hand corner: 1 a dog in its basket, 2 an aquarium, 3 a record player, 4 a big plant. */\nvoid homeRight(vec3 o, vec3 rd, float D, float what, float seed, vec3 wood, vec3 k, inout float t, inout vec3 c, inout float glow) {\n  if (what < 0.5) return;\n  vec2 p; float tp, t0 = t;\n  if (what < 1.5) {\n    if (homeFlat(o, rd, vec3(4.95, 0.0, D - 1.05), t, p, tp) && p.y > 0.0) {\n      vec3 fur = homePick(homeHash(seed, 19.0), vec3(0.62, 0.36, 0.14), vec3(0.10, 0.09, 0.09), vec3(0.82, 0.76, 0.64), vec3(0.34, 0.20, 0.12)), s = vec3(-1.0);\n      vec2 h = p - vec2(-0.20, 0.31);\n      if (length((p - vec2(0.08, 0.17)) * vec2(0.62, 1.0)) < 0.17) s = fur;\n      if (length(h * vec2(0.85, 1.0)) < 0.115) s = fur * 1.12;\n      if (length((h - vec2(-0.11, -0.03)) * vec2(0.8, 1.2)) < 0.062) s = fur * 1.25;\n      if (length((h - vec2(0.075, -0.02)) * vec2(1.7, 0.85)) < 0.085) s = fur * 0.6;\n      if (length(h - vec2(-0.165, -0.015)) < 0.022 || length(h - vec2(-0.055, 0.03)) < 0.014) s = vec3(0.03);\n      if (abs(p.x) < 0.40 - 0.35 * max(0.0, 0.17 - p.y) && p.y < 0.15 + 0.03 * smoothstep(0.25, 0.40, abs(p.x))) s = k * (0.75 + 0.35 * step(0.5, fract(p.x / 0.07 + 0.5 * floor(p.y / 0.045))));\n      if (s.x >= 0.0) { t = tp; c = s; }\n    }\n  } else if (what < 2.5) {\n    homeBox(o, rd, vec3(5.05, 0.33, D - 0.32), vec3(0.42, 0.33, 0.20), wood * 0.9, t, c);\n    if (homeBox(o, rd, vec3(5.05, 0.90, D - 0.32), vec3(0.38, 0.23, 0.17), vec3(0.10, 0.36, 0.44), t, c)) {\n      vec3 h = o + rd * t; p = (h.xy - vec2(5.05, 0.90)) / vec2(0.38, 0.23); glow = 1.0;\n      c = p.y > 0.90 ? vec3(0.06) : mix(vec3(0.05, 0.26, 0.36), vec3(0.32, 0.74, 0.80), 0.5 + 0.5 * p.y);\n      if (p.y < -0.72 + 0.06 * sin(p.x * 9.0)) c = vec3(0.70, 0.58, 0.36);\n      else if (abs(p.x + 0.62 + 0.10 * sin(p.y * 6.0)) < 0.05 || abs(p.x + 0.42 + 0.08 * sin(p.y * 7.0 + 2.0)) < 0.04 || (p.y < 0.1 && abs(p.x - 0.70 + 0.08 * sin(p.y * 8.0)) < 0.05)) c = vec3(0.12, 0.44, 0.16);\n      for (int i = 0; i < 4; i++) {\n        float a = float(i), dir = mod(a, 2.0) < 0.5 ? 1.0 : -1.0; vec2 q = p - vec2(-0.25 + 0.27 * a, 0.45 - 0.62 * fract(a * 0.618 + seed)); q.x *= dir;\n        if (length(q * vec2(1.0, 1.25)) < 0.115 || (q.x < -0.07 && q.x > -0.20 && abs(q.y) < -0.55 * (q.x + 0.06))) c = i == 1 ? vec3(1.0, 0.82, 0.20) : i == 3 ? vec3(0.92, 0.92, 0.88) : vec3(1.05, 0.42, 0.10);\n      }\n      return;\n    }\n  } else if (what < 3.5) {\n    // Records under it, the lid up, a disc turning.\n    if (homeBox(o, rd, vec3(5.05, 0.36, D - 0.30), vec3(0.44, 0.32, 0.22), wood * 1.1, t, c)) { vec3 h = o + rd * t; p = h.xy - vec2(5.05, 0.36); if (h.z < D - 0.51 && abs(p.x) < 0.40 && abs(p.y) < 0.27 && abs(p.x) > 0.015) { float i = floor(p.x / 0.017); c = homePick(homeHash(i, seed), vec3(0.70, 0.20, 0.14), vec3(0.16, 0.34, 0.50), vec3(0.80, 0.64, 0.24), vec3(0.78, 0.75, 0.68)) * (p.y > 0.20 ? 0.12 : 0.8); } }\n    homeBox(o, rd, vec3(5.05, 0.73, D - 0.30), vec3(0.24, 0.05, 0.18), vec3(0.16), t, c);\n    if (homeFlat(o, rd, vec3(5.05, 0.98, D - 0.20), t, p, tp) && max(abs(p.x) - 0.24, abs(p.y) - 0.19) < 0.0) { float r = length(p); t = tp; c = r < 0.165 ? (r < 0.055 ? k * 1.2 : vec3(0.05) + 0.05 * step(0.5, fract(r * 60.0)) + 0.10 * smoothstep(0.95, 1.0, abs(cos(atan(p.y, p.x) - 0.7)))) : vec3(0.58, 0.62, 0.64); }\n  } else homeGreens(o, rd, D, 2.0, seed, k, k, t, c);\n  if (t < t0) glow = 0.0;\n}\n/** Things on the window sill besides plants, q from the middle of their foot: 1 a cat, 2 tulips, 3 little canal houses, 4 a model ship, 5 candles. */\nvec3 homeSillThing(vec3 c, vec2 q, float what, float h) {\n  if (abs(q.x) > 0.30 || q.y < 0.0 || q.y > 0.48) return c;\n  if (what < 1.5) {\n    vec3 fur = homePick(h, vec3(0.70, 0.36, 0.10), vec3(0.055, 0.052, 0.055), vec3(0.40, 0.37, 0.33), vec3(0.84, 0.81, 0.75)); vec2 e = vec2(abs(q.x - 0.015), q.y - 0.305);\n    bool body = length((q - vec2(0.0, 0.115)) * vec2(1.25, 0.85)) < 0.125 && q.y > 0.0, head = length(e * vec2(0.9, 1.05)) < 0.070, ear = e.x > 0.012 && e.x < 0.064 && e.y > 0.03 && e.y < 0.110 - 1.3 * abs(e.x - 0.043);\n    bool tail = abs(length(q - vec2(0.12, 0.075)) - 0.075) < 0.017 && q.x > 0.10;\n    if (!(body || head || ear || tail)) return c;\n    float stripe = step(0.62, fract(q.y * 21.0 + 1.5 * abs(q.x)));\n    vec3 s = fur * (1.0 - 0.28 * stripe * step(0.1, fur.r));\n    if (length(e - vec2(0.027, 0.008)) < 0.0125) s = abs(e.x - 0.027) < 0.004 ? vec3(0.02) : vec3(0.62, 0.72, 0.16);\n    if (length(e - vec2(0.0, -0.022)) < 0.009) s = vec3(0.72, 0.34, 0.32);\n    if (length((q - vec2(0.0, 0.17)) * vec2(1.6, 1.0)) < 0.055 && h > 0.25) s = mix(s, vec3(0.84, 0.81, 0.75), 0.8);\n    return s * 0.92;\n  }\n  if (what < 2.5) {\n    vec3 k = homePick(h, vec3(0.82, 0.10, 0.12), vec3(0.95, 0.70, 0.12), vec3(0.86, 0.36, 0.52), vec3(0.46, 0.16, 0.48));\n    for (int i = 0; i < 5; i++) {\n      float a = (float(i) - 2.0) * 0.23; vec2 top = vec2(sin(a) * 0.30, 0.13 + 0.24 * cos(a) + 0.02 * sin(float(i) * 2.7)), v = q - top;\n      if (length(v * vec2(1.25, 0.85)) < 0.034 && !(v.y > 0.018 && abs(abs(v.x) - 0.010) < 0.004)) return k * (0.75 + 9.0 * max(0.0, 0.03 - abs(v.x + 0.008)));\n      if (homeSeg(q, vec2(0.0, 0.12), top) < 0.0065) return vec3(0.14, 0.36, 0.12);\n    }\n    float w = 0.040 + 0.028 * sin(clamp(q.y / 0.15, 0.0, 1.0) * 3.6);\n    return q.y < 0.15 && abs(q.x) < w ? (abs(q.y - 0.075) < 0.03 && fract(q.x * 36.0) < 0.45 ? vec3(0.12, 0.24, 0.56) : vec3(0.82, 0.83, 0.82) * (1.0 - 3.0 * abs(q.x + 0.015))) : c;\n  }\n  if (what < 3.5) {\n    float i = floor(q.x / 0.105 + 0.5), x = q.x - i * 0.105, r = homeHash(i + 5.0, h), tall = 0.17 + 0.06 * r, y = q.y;\n    if (abs(i) > 2.0 || abs(x) > 0.048) return c;\n    float g = r < 0.35 ? 0.055 - floor(abs(x) / 0.012) * 0.014 : r < 0.7 ? 0.075 - 1.5 * abs(x) : abs(x) < 0.022 ? 0.060 : 0.0;\n    if (y > tall + g) return c;\n    vec3 k = r < 0.2 ? vec3(0.58, 0.20, 0.13) : r < 0.45 ? vec3(0.16, 0.28, 0.55) : r < 0.7 ? vec3(0.80, 0.80, 0.77) : vec3(0.24, 0.36, 0.28);\n    vec2 w = vec2(abs(abs(x) - 0.020), fract(y / 0.052) * 0.052 - 0.030);\n    if (y < 0.040 && abs(x) < 0.011) return vec3(0.10);\n    if (w.x < 0.010 && abs(w.y) < 0.014 && y < tall && y > 0.045) return r > 0.45 && r < 0.7 ? vec3(0.16, 0.28, 0.55) : vec3(1.0, 0.84, 0.50);\n    return abs(y - tall) < 0.005 ? vec3(0.86) : k;\n  }\n  if (what < 4.5) {\n    if (abs(q.x) < 0.12 && q.y < 0.020) return vec3(0.30, 0.18, 0.10);\n    if (abs(abs(q.x) - 0.07) < 0.006 && q.y < 0.05) return vec3(0.30, 0.18, 0.10);\n    if (q.y > 0.045 && q.y < 0.105 + 0.9 * q.x * q.x && abs(q.x - 0.01) < 0.15 + 0.6 * (q.y - 0.07)) return q.y > 0.085 ? HOME_GOLD * 0.8 : vec3(0.36, 0.17, 0.08);\n    for (int i = 0; i < 3; i++) {\n      float x = q.x - (float(i) - 1.0) * 0.098, top = i == 1 ? 0.42 : 0.36, y = (q.y - 0.12) / (top - 0.14);\n      if (q.y > top - 0.012 && q.y < top + 0.022 && x > 0.0 && x < 0.05) return i == 1 ? vec3(0.95, 0.42, 0.06) : vec3(0.16, 0.28, 0.55);\n      if (y > 0.0 && y < 1.0 && fract(y * 2.0) > 0.09 && x < 0.018 + 0.028 * sin(3.1416 * fract(y * 2.0)) && x > -0.040 + 0.014 * y) return vec3(0.88, 0.84, 0.74) * (0.85 + 0.15 * sin(3.1416 * fract(y * 2.0)));\n      if (abs(x) < 0.0045 && q.y > 0.09 && q.y < top + 0.02) return vec3(0.26, 0.15, 0.08);\n    }\n    return c;\n  }\n  float i = clamp(floor(q.x / 0.095 + 0.5), -1.0, 1.0), x = q.x - i * 0.095, top = 0.27 - 0.06 * abs(i) + 0.03 * h;\n  if (length(vec2(x, (q.y - top - 0.030) * 0.5)) < 0.0115) return vec3(1.45, 1.12, 0.55);\n  if (abs(x) < 0.0115 && q.y < top && q.y > 0.09) return vec3(0.90, 0.86, 0.76);\n  return q.y < 0.09 && abs(x) < (q.y < 0.014 ? 0.036 : q.y > 0.078 ? 0.022 : 0.007) ? HOME_GOLD : c;\n}\n/** Wall panels: skirting, a dado with its rail, tall mouldings above it and a cornice under the ceiling. */\nvoid homePanels(vec2 p, float H, vec3 wall, float aa, inout vec3 c) {\n  float k = 1.0 - smoothstep(0.012, 0.05, aa), w = 0.011 + 0.5 * aa;\n  vec2 a = abs(vec2((fract(p.x / 0.8) - 0.5) * 0.8, p.y - 0.55)) - vec2(0.31, 0.23), b = abs(vec2((fract(p.x / 1.6) - 0.5) * 1.6, p.y - 0.5 * (H + 0.72))) - vec2(0.68, 0.5 * H - 0.70);\n  float d = p.y < 0.94 ? max(a.x, a.y) : max(b.x, b.y);\n  if (p.y < 0.94) c *= 0.93;\n  c = mix(c, c * 1.22 + 0.03, k * (1.0 - smoothstep(w, w + aa, abs(d))));\n  c = mix(c, c * 0.72, k * (1.0 - smoothstep(w, w + aa, abs(d + 0.022))));\n  if (abs(p.y - 0.96) < 0.028) c = mix(wall, vec3(0.86), 0.45);\n  if (p.y < 0.17) c = mix(wall, vec3(0.84), 0.7) * (p.y > 0.15 ? 1.1 : 0.95);\n  float t = H - p.y; if (t < 0.20) c = vec3(0.86, 0.84, 0.79) * (t < 0.05 ? 1.0 : t < 0.10 ? 0.82 : t < 0.16 ? 0.96 : 0.74);\n}\n/** Picture i in a gilt frame, m its half size, q from its middle. */\nvoid homeGilt(vec2 q, vec2 m, float i, vec2 foot, float t, vec3 a, vec3 b, inout vec3 c) {\n  vec2 e = abs(q) - m; float d = max(e.x, e.y);\n  if (d > 0.07) { if (d < 0.10 && q.y < 0.0) c *= 0.8; return; }\n  if (d > 0.0) c = HOME_GOLD * (d > 0.05 ? 0.75 : d > 0.02 ? 1.15 : 0.6);\n  else { homeHang(i, q / m, 2.0 * m, foot, t, 1.0); c = mix(a, b, smoothstep(-0.02, 0.02, q.y + 0.1 * sin(q.x * 6.0 + i))); }\n}\nvec3 homeMarble(vec2 p, vec3 k) {\n  float v = abs(sin(p.x * 3.1 + p.y * 4.3 + 1.3 * sin(p.y * 5.0 + p.x * 2.0) + 0.5 * sin(p.x * 13.0)));\n  return k * (0.80 + 0.20 * smoothstep(0.0, 0.16, v));\n}\n/** One of five grand lamps, middle at `at`; brass, crystal and candle light. */\nvoid homeChandelier(vec3 o, vec3 rd, vec3 at, float style, vec3 k, float size, inout float t, inout vec3 c, inout float glow) {\n  float tp = (at.z - o.z) / rd.z; if (tp >= t) return;\n  vec2 l = ((o + rd * tp).xy - at.xy) / size, a = vec2(abs(l.x), l.y);\n  if (a.x > 0.62 || l.y < -0.5) return;\n  vec3 warm = vec3(1.25, 1.06, 0.72), s = HOME_GOLD; float g = -1.0;\n  if (style < 0.5) {\n    // Crystal: three tiers of drops on gilt hoops, a row of candles on the widest.\n    float w = l.y > 0.13 ? 0.20 - 0.5 * (l.y - 0.13) : l.y > -0.08 ? 0.46 - 0.5 * abs(l.y + 0.02) : 0.34 * sqrt(max(0.0, 1.0 - pow((l.y + 0.08) / -0.26, 2.0)));\n    if (a.x < w && l.y > -0.34 && l.y < 0.34) {\n      vec2 q = l / vec2(0.042, 0.055), i = floor(q), f = fract(q) - 0.5; float h = homeHash(i.x + 3.0, i.y + 7.0);\n      g = 1.0; c = c; s = vec3(1.0);\n      warm = mix(vec3(0.62, 0.60, 0.56), vec3(1.30, 1.22, 1.02), h * h * step(length(f), 0.42) + 0.25);\n    }\n    if ((abs(l.y + 0.06) < 0.014 && a.x < 0.46) || (abs(l.y - 0.13) < 0.012 && a.x < 0.21)) { g = 0.0; s = HOME_GOLD * 1.2; }\n    vec2 b = vec2(fract(l.x / 0.15 + 0.5) - 0.5, l.y); b.x *= 0.15;\n    if (a.x < 0.50 && l.y > -0.05 && l.y < 0.17) { if (length(vec2(b.x, (b.y - 0.13) * 0.55)) < 0.020) { g = 1.0; warm = vec3(1.4, 1.2, 0.8); } }\n  } else if (style < 1.5) {\n    // The Dutch brass one: a ball under a turned stem, curved arms with a candle on each.\n    if (length(l + vec2(0.0, 0.22)) < 0.10) { g = 0.0; s = HOME_GOLD * (0.7 + 6.0 * max(0.0, 0.07 - length(l + vec2(0.03, 0.18)))); }\n    else if (a.x < 0.026 + 0.022 * abs(sin(l.y * 24.0)) && l.y > -0.2 && l.y < 0.25) g = 0.0;\n    for (int i = 0; i < 3; i++) {\n      float r = 0.20 + 0.15 * float(i), x = a.x / r, y = -0.10 - 0.12 * sin(3.1416 * min(x, 1.0)) + 0.10 * x * x;\n      if (x < 1.0 && abs(l.y - y) < 0.013) g = 0.0;\n      vec2 q = vec2(a.x - r, l.y);\n      if (abs(q.x) < 0.045 && abs(q.y) < 0.012) g = 0.0;\n      if (abs(q.x) < 0.014 && q.y > 0.0 && q.y < 0.10) { g = 0.0; s = vec3(0.86, 0.82, 0.72); }\n      if (length(vec2(q.x, (q.y - 0.135) * 0.55)) < 0.022) { g = 1.0; warm = vec3(1.45, 1.20, 0.72); }\n    }\n  } else if (style < 2.5) {\n    float d = length(l * vec2(1.0, 4.2) + vec2(0.0, 0.3)) - 0.48;\n    if (abs(d) < 0.055) { g = l.y < -0.07 ? 1.0 : 0.0; s = HOME_GOLD * 1.1; }\n    else if (l.y > -0.07 && abs(a.x - 0.44 * (0.28 - l.y) / 0.35) < 0.006 && l.y < 0.28) g = 0.0;\n  } else if (style < 3.5) {\n    for (int i = 0; i < 5; i++) {\n      float x = (float(i) - 2.0) * 0.19, y = (mod(float(i), 2.0) < 0.5 ? -0.16 : 0.06); vec2 q = l - vec2(x, y); float d = length(q);\n      if (d < 0.105) { g = 1.0; warm = mix(vec3(1.35, 1.15, 0.80), vec3(0.80, 0.70, 0.52), smoothstep(0.02, 0.105, d)); }\n      else if (abs(q.x) < 0.007 && q.y > 0.0 && l.y < 0.28 && g < 0.0) g = 0.0;\n    }\n    if (abs(l.y - 0.28) < 0.014 && a.x < 0.42) g = 0.0;\n  } else {\n    if (a.x < 0.40 && abs(l.y) < 0.15) { g = 1.0; warm = mix(vec3(1.12, 0.94, 0.66), k, 0.30) * (1.0 - 1.4 * a.x * a.x) * (0.93 + 0.07 * step(0.5, fract(l.x * 22.0))); }\n    if (a.x < 0.41 && abs(abs(l.y) - 0.15) < 0.016) { g = 0.0; s = HOME_GOLD; }\n  }\n  if (g < 0.0 && a.x < 0.012 && l.y > 0.2) g = 0.0;\n  if (g >= 0.0) { t = tp; c = g > 0.5 ? warm : s; glow = g; }\n}\n/** An armchair with a round, buttoned back (a circle on a plane) and gilt feet. */\nvoid homeFauteuil(vec3 o, vec3 rd, float x, float z, vec3 k, inout float t, inout vec3 c) {\n  homeBox(o, rd, vec3(x, 0.36, z), vec3(0.32, 0.11, 0.30), k * 1.1, t, c);\n  homeBox(o, rd, vec3(x - 0.36, 0.44, z), vec3(0.06, 0.18, 0.31), k * 0.9, t, c);\n  homeBox(o, rd, vec3(x + 0.36, 0.44, z), vec3(0.06, 0.18, 0.31), k * 0.9, t, c);\n  homeLegs(o, rd, x, z - 0.28, 0.33, 0.26, HOME_GOLD, t, c);\n  float tp = (z + 0.28 - o.z) / rd.z; vec2 p = (o + rd * tp).xy - vec2(x, 0.72); float d = length(p * vec2(1.0, 0.92)) - 0.40;\n  if (tp > 0.0 && tp < t && d < 0.0 && p.y > -0.4) { vec2 b = fract(vec2(p.x + p.y, p.x - p.y) / 0.17) - 0.5; t = tp; c = d > -0.035 ? HOME_GOLD : k * (0.82 + 0.5 * dot(b, b)); }\n}\n/** Flowers in a vase standing on (x, y, z). */\nvoid homeBouquet(vec3 o, vec3 rd, vec3 b, vec3 vase, vec3 k, float size, inout float t, inout vec3 c) {\n  float tp = (b.z - o.z) / rd.z; if (tp <= 0.0 || tp >= t) return;\n  vec2 p = ((o + rd * tp).xy - b.xy) / size; float d = length(p - vec2(0.0, 0.46)) - 0.21;\n  if (p.y > 0.0 && p.y < 0.26 && abs(p.x) < 0.055 + 0.05 * sin(p.y * 11.0)) { t = tp; c = vase * (1.0 - 1.5 * abs(p.x + 0.03)); }\n  else if (d < 0.0) {\n    vec2 q = p / 0.095, i = floor(q), f = fract(q) - 0.5; float h = homeHash(i.x + 9.0, i.y + 4.0);\n    if (d < -0.05 || length(f) < 0.40) { t = tp; c = length(f) < 0.42 && h > 0.25 ? mix(k, vec3(0.92, 0.88, 0.82), step(0.62, h)) * (1.1 - 0.8 * length(f)) : vec3(0.10, 0.24, 0.08); }\n  }\n}\n/** 6 a playroom, 7 a painter's room, 8 a room full of plants, 9 a bike workshop. */\nvoid homeMoreRoom(vec3 o, vec3 rd, float H, float D, float kind, float seed, vec3 wall, vec3 cloth, vec3 pillow, vec3 wood, inout float t, inout vec3 c) {\n  vec2 p; float tp;\n  if (kind < 6.5) {\n    // Flags on a string, a striped tent, a chest of toys, a tower of blocks, a ball and a small table.\n    if (homeFlat(o, rd, vec3(1.3, 2.22, D - 0.06), t, p, tp) && abs(p.x) < 1.75) {\n      float sag = 0.10 * p.x * p.x - 0.22, i = floor(p.x / 0.25), x = abs(fract(p.x / 0.25) - 0.5) * 0.25, y = p.y - sag;\n      if (abs(y) < 0.008) { t = tp; c = vec3(0.85); } else if (y < 0.0 && y > -0.21 + 2.0 * x) { t = tp; c = homePick(homeHash(i, 3.0), vec3(0.84, 0.26, 0.16), vec3(0.95, 0.72, 0.20), vec3(0.20, 0.50, 0.60), vec3(0.44, 0.62, 0.30)); }\n    }\n    if (homeFlat(o, rd, vec3(0.65, 0.0, D - 0.75), t, p, tp) && p.y > 0.0 && p.y < 1.75) {\n      float w = 0.66 * (1.0 - p.y / 1.58);\n      if (abs(p.x) < w) { t = tp; bool open = abs(p.x) < 0.30 * (1.0 - p.y / 1.10); c = open ? cloth * 0.22 : fract(p.y / 0.26) < 0.5 ? vec3(0.88, 0.84, 0.76) : cloth * 1.15; if (open && length((p - vec2(0.02, 0.16)) * vec2(0.8, 1.0)) < 0.13) c = vec3(0.60, 0.38, 0.18); if (open && length(vec2(abs(p.x - 0.02) - 0.07, p.y - 0.30)) < 0.035) c = vec3(0.60, 0.38, 0.18); if (open && length(p - vec2(0.02, 0.26)) < 0.075) c = length(vec2(abs(p.x - 0.02) - 0.028, p.y - 0.28)) < 0.011 ? vec3(0.03) : vec3(0.68, 0.45, 0.22); }\n      else if (p.y > 1.40 && abs(abs(p.x) - 0.42 * (p.y - 1.55)) < 0.016 && p.y > 1.55) { t = tp; c = wood * 1.3; }\n    }\n    if (homeBox(o, rd, vec3(2.25, 0.42, D - 0.24), vec3(0.62, 0.42, 0.22), vec3(0.86, 0.84, 0.79), t, c)) { vec3 h = o + rd * t; vec2 q = vec2((h.x - 1.63) / 0.4133, h.y / 0.42), i = floor(q), f = abs(fract(q) - 0.5); if (h.z < D - 0.45 && max(f.x, f.y) < 0.43) c = homePick(homeHash(i.x + 2.0, i.y + seed), vec3(0.84, 0.30, 0.18), vec3(0.94, 0.70, 0.22), vec3(0.18, 0.46, 0.58), vec3(0.42, 0.60, 0.32)) * (f.y < 0.08 && f.x < 0.14 ? 0.35 : 0.9); }\n    for (int i = 0; i < 5; i++) { float a = float(i); homeBox(o, rd, vec3(1.95 + 0.035 * sin(a * 2.3 + seed * 9.0), 0.10 + 0.17 * a, D - 1.65), vec3(0.085), homePick(fract(a * 0.381), vec3(0.90, 0.32, 0.18), vec3(0.98, 0.76, 0.24), vec3(0.20, 0.52, 0.64), vec3(0.48, 0.68, 0.34)), t, c); }\n    if (homeFlat(o, rd, vec3(2.75, 0.20, D - 1.9), t, p, tp) && length(p) < 0.20) { t = tp; c = (fract(atan(p.y, p.x + 0.05) / 1.5708) < 0.5 ? vec3(0.90, 0.25, 0.18) : vec3(0.92, 0.89, 0.82)) * (1.1 - 9.0 * dot(p + vec2(0.05, -0.05), p + vec2(0.05, -0.05))); }\n    homeBox(o, rd, vec3(3.75, 0.46, D - 1.7), vec3(0.42, 0.02, 0.30), wood * 1.5, t, c); homeLegs(o, rd, 3.75, D - 1.9, 0.36, 0.45, wood * 1.2, t, c);\n    homeBox(o, rd, vec3(3.45, 0.24, D - 2.2), vec3(0.14, 0.03, 0.14), cloth * 1.2, t, c); homeBox(o, rd, vec3(4.05, 0.24, D - 2.2), vec3(0.14, 0.03, 0.14), pillow, t, c); homeLegs(o, rd, 3.45, D - 2.32, 0.11, 0.22, wood, t, c); homeLegs(o, rd, 4.05, D - 2.32, 0.11, 0.22, wood, t, c);\n  } else if (kind < 7.5) {\n    // Two easels with work on them, canvases against the wall, a table of pots and brushes, a stool.\n    for (int i = 0; i < 2; i++) {\n      float a = float(i); vec3 at = vec3(1.15 + 1.85 * a, 0.0, D - 1.45 - 0.45 * a);\n      if (!homeFlat(o, rd, at, t, p, tp) || p.y < 0.0 || p.y > 2.0) continue;\n      vec2 m = i == 0 ? vec2(0.52, 0.38) : vec2(0.32, 0.43), q = p - vec2(0.0, 0.78 + m.y); vec2 e = abs(q) - m;\n      if (max(e.x, e.y) < 0.0) { t = tp; vec2 foot = vec2(0.004 * tp); bool bare = i == 1 && q.y > 0.12 + 0.05 * sin(q.x * 30.0), rim = max(e.x, e.y) > -0.02; c = bare ? vec3(0.88, 0.86, 0.80) : rim ? vec3(0.86, 0.84, 0.78) : mix(cloth, pillow, step(q.x, q.y)); homeHang(i == 0 ? homeLandscape(seed, 1.0) : homePortrait(seed, 2.0), q / m, 2.0 * m, foot, tp, bare || rim ? 0.0 : 1.0); }\n      else if (homeSeg(vec2(abs(p.x), p.y), vec2(0.34, 0.0), vec2(0.06, 1.85)) < 0.020 || (abs(p.y - 0.76) < 0.022 && abs(p.x) < 0.42)) { t = tp; c = wood * 1.35; }\n    }\n    if (homeFlat(o, rd, vec3(0.05, 0.0, D - 0.20), t, p, tp) && p.y > 0.0) for (int i = 0; i < 3; i++) { vec2 m = vec2(0.24 + 0.05 * float(i), 0.30 + 0.09 * float(i)), q = p - vec2(-0.25 + 0.22 * float(i), m.y), e = abs(q) - m; if (max(e.x, e.y) < 0.0) { t = tp; bool rim = max(e.x, e.y) > -0.012; c = rim ? vec3(0.70, 0.62, 0.48) : i == 0 ? vec3(0.84, 0.81, 0.74) : cloth; homeHang(homePortrait(seed, 3.0 + float(i)), q / m, 2.0 * m, vec2(0.004 * tp), tp, rim || i == 0 ? 0.0 : 1.0); break; } }\n    homeBox(o, rd, vec3(2.15, 0.74, D - 0.36), vec3(0.62, 0.03, 0.28), wood * 1.3, t, c); homeLegs(o, rd, 2.15, D - 0.60, 0.55, 0.72, wood, t, c);\n    if (homeFlat(o, rd, vec3(2.15, 0.77, D - 0.42), t, p, tp) && p.y > 0.0 && abs(p.x) < 0.55) {\n      float i = floor(p.x / 0.17), x = (fract(p.x / 0.17) - 0.5) * 0.17, h = homeHash(i, seed);\n      if (abs(x) < 0.055 && p.y < 0.13) { t = tp; c = p.y > 0.095 ? homePick(h, vec3(0.86, 0.22, 0.14), vec3(0.96, 0.74, 0.16), vec3(0.14, 0.36, 0.66), vec3(0.30, 0.56, 0.28)) : vec3(0.74, 0.74, 0.72); }\n      else if (h > 0.4 && p.y < 0.32 && p.y > 0.12 && min(abs(x - 0.25 * (p.y - 0.12)), abs(x + 0.18 * (p.y - 0.12))) < 0.007) { t = tp; c = p.y > 0.28 ? vec3(0.22, 0.12, 0.07) : wood * 1.5; }\n    }\n    homeBox(o, rd, vec3(2.15, 0.56, D - 1.75), vec3(0.17, 0.025, 0.17), wood * 1.2, t, c); homeLegs(o, rd, 2.15, D - 1.88, 0.14, 0.54, wood * 0.8, t, c);\n  } else if (kind < 8.5) {\n    // Plants on the floor, on a rack and hanging, with one cane chair among them.\n    homeGreens(o, rd, D, 0.0, seed, cloth, pillow, t, c);\n    homeBox(o, rd, vec3(1.3, 0.62, D - 0.26), vec3(0.62, 0.02, 0.20), wood * 1.4, t, c); homeBox(o, rd, vec3(1.3, 1.22, D - 0.26), vec3(0.62, 0.02, 0.20), wood * 1.4, t, c); homeLegs(o, rd, 1.3, D - 0.44, 0.60, 1.22, wood, t, c);\n    for (int i = 0; i < 2; i++) if (homeFlat(o, rd, vec3(0.45 + 3.1 * float(i), H - 0.75, D - 1.2 - 0.4 * float(i)), t, p, tp) && abs(p.x) < 0.30 && p.y > -0.75) {\n      if (length(p * vec2(1.0, 1.3)) < 0.15 && p.y < 0.05) { t = tp; c = vec3(0.82, 0.78, 0.70); }\n      else if (p.y > 0.0 && abs(abs(p.x) - 0.14 * (1.0 - p.y / 0.75)) < 0.007) { t = tp; c = vec3(0.60, 0.50, 0.36); }\n      else { float k = floor(p.x / 0.075 + 0.5), x = p.x - k * 0.075 - 0.012 * sin(p.y * 22.0 + k), l = 0.35 + 0.36 * homeHash(k, seed + float(i)); if (abs(k) < 3.5 && p.y < 0.10 && p.y > -l && abs(x) < 0.030 * abs(sin(p.y * 26.0 + k))) { t = tp; c = mix(vec3(0.08, 0.26, 0.09), vec3(0.32, 0.56, 0.20), homeHash(k, floor(p.y * 8.3))); } }\n    }\n    homeSeat(1.95, D - 1.5, 0.28, 0.0, vec3(0.72, 0.52, 0.28), cloth);\n  } else {\n    // A bike on the wall, one on the stand, a bench under a board of tools, wheels.\n    homeBike(o, rd, vec3(1.0, 1.40, D - 0.14), cloth * 1.25, t, c);\n    homeBike(o, rd, vec3(1.55, 0.06, D - 1.55), pillow, t, c);\n    if (homeFlat(o, rd, vec3(1.55, 0.0, D - 1.52), t, p, tp) && p.y > 0.0 && homeSeg(vec2(abs(p.x + 0.56), p.y), vec2(0.17, 0.0), vec2(0.0, 0.38)) < 0.013) { t = tp; c = vec3(0.30); }\n    if (homeFlat(o, rd, vec3(2.62, 1.65, D - 0.05), t, p, tp) && abs(p.x) < 0.42 && abs(p.y) < 0.36) {\n      vec2 i = floor(p / vec2(0.21, 0.36)), q = p - (i + 0.5) * vec2(0.21, 0.36); float h = homeHash(i.x + 4.0, i.y + 2.0); t = tp; c = vec3(0.70, 0.56, 0.38) * (length(fract(p / 0.07) - 0.5) < 0.12 ? 0.75 : 1.0);\n      if (h < 0.35 ? abs(length(q - vec2(0.0, 0.07)) - 0.035) < 0.014 || (abs(q.x) < 0.012 && q.y < 0.05 && q.y > -0.13) : h < 0.7 ? (abs(q.x) < 0.012 && abs(q.y) < 0.12) || (abs(q.x) < 0.055 && abs(q.y - 0.10) < 0.022) : (abs(q.x) < 0.018 && q.y < 0.0 && q.y > -0.12) || (abs(q.x) < 0.007 && q.y > 0.0 && q.y < 0.13)) c = h < 0.7 ? vec3(0.32, 0.33, 0.35) : vec3(0.80, 0.22, 0.12);\n    }\n    homeBox(o, rd, vec3(2.55, 0.86, D - 0.32), vec3(0.62, 0.035, 0.28), wood * 1.4, t, c); homeLegs(o, rd, 2.55, D - 0.56, 0.55, 0.84, wood * 0.9, t, c); homeBox(o, rd, vec3(2.55, 0.35, D - 0.30), vec3(0.55, 0.02, 0.22), wood, t, c);\n    homeBox(o, rd, vec3(2.30, 0.96, D - 0.34), vec3(0.17, 0.065, 0.10), vec3(0.78, 0.20, 0.12), t, c); homeBox(o, rd, vec3(2.75, 0.45, D - 0.32), vec3(0.18, 0.08, 0.13), cloth, t, c);\n    for (int i = 0; i < 2; i++) if (homeFlat(o, rd, vec3(4.55 + 0.22 * float(i), 0.34, D - 0.60 - 0.18 * float(i)), t, p, tp)) { float r = length(p), a = atan(p.y, p.x); if (abs(r - 0.315) < 0.024 || r < 0.032 || (r < 0.30 && abs(fract(a / 0.3927 + 0.5) - 0.5) * r < 0.012)) { t = tp; c = r > 0.30 ? vec3(0.06) : vec3(0.66); } }\n  }\n}\n/** 6 a winter garden, 7 a billiard room, 8 a sculpture gallery, 9 a bar with a wall of bottles. */\nvoid homeMoreGrand(vec3 o, vec3 rd, float H, float D, float kind, float seed, float right, vec3 wall, vec3 cloth, vec3 second, vec3 wood, inout float t, inout vec3 c, inout float glow) {\n  vec2 p; float tp, t0 = t; vec3 stone = vec3(0.88, 0.86, 0.82), blue = vec3(0.18, 0.32, 0.58);\n  if (kind < 6.5) {\n    // Palms in glazed tubs round a small fountain, an iron table for two.\n    homeGreens(o, rd, D, 1.0, seed, blue, stone, t, c);\n    if (homeFlat(o, rd, vec3(1.75, 0.0, D - 1.45), t, p, tp) && p.y > 0.0 && p.y < 1.55) {\n      p.x = abs(p.x); vec3 s = vec3(-1.0);\n      if (p.y < 0.34 && p.x < 0.62 - 0.10 * step(p.y, 0.27)) s = p.y > 0.27 ? stone : blue * (abs(fract(p.x / 0.14) - 0.5) + abs(fract(p.y / 0.14) - 0.5) < 0.32 ? 2.4 : 1.1);\n      else if (p.x < 0.055 + 0.03 * sin(p.y * 14.0) && p.y < 0.98) s = stone * 0.92;\n      if (p.y > 0.80 && p.y < 0.93 && p.x < 0.10 + 1.7 * (p.y - 0.80)) s = homeMarble(p * 2.0, stone);\n      if (abs(p.x - 0.27 * sqrt(max(0.0, 1.30 - p.y)) * 1.25) < 0.012 + 0.010 * sin(p.y * 60.0) && p.y > 0.34 && p.y < 1.30) s = vec3(0.50, 0.78, 0.95);\n      if (s.x >= 0.0) { t = tp; c = s; }\n    }\n    homeBox(o, rd, vec3(3.95, 0.72, D - 2.2), vec3(0.36, 0.015, 0.30), vec3(0.88), t, c); homeLegs(o, rd, 3.95, D - 2.2, 0.03, 0.71, vec3(0.82), t, c);\n    homeSeat(3.42, D - 2.1, 0.0, 2.0, vec3(0.80), vec3(0.0)); homeSeat(4.48, D - 2.1, 0.0, 2.0, vec3(0.80), vec3(0.0)); homeVase(vec3(3.95, 0.735, D - 2.2), blue, second, 0.5);\n  } else if (kind < 7.5) {\n    // The table on turned legs, balls in play, a cue left on it, a rack of cues on the wall.\n    if (homeFlat(o, rd, vec3(0.35, 1.45, D - 0.05), t, p, tp) && abs(p.x) < 0.36 && abs(p.y) < 0.62) { float x = abs(fract((p.x + 0.36) / 0.12) - 0.5) * 0.12; if (abs(abs(p.y) - 0.52) < 0.045) { t = tp; c = wood * 0.9; } else if (x < 0.013) { t = tp; c = p.y < -0.1 ? vec3(0.22, 0.09, 0.05) : vec3(0.78, 0.60, 0.34); } }\n    float z = D - 2.0;\n    if (homeBox(o, rd, vec3(2.0, 0.80, z), vec3(1.25, 0.085, 0.66), wood * 1.05, t, c)) {\n      vec3 h = o + rd * t; vec2 q = h.xz - vec2(2.0, z), e = vec2(1.25, 0.66) - abs(q);\n      if (h.y > 0.88 && min(e.x, e.y) > 0.09) {\n        c = vec3(0.05, 0.42, 0.24);\n        if (homeSeg(q, vec2(-0.75, -0.42), vec2(0.35, -0.24)) < 0.014) c = vec3(0.80, 0.62, 0.36);\n      }\n      if (h.y > 0.88 && length(vec2(min(e.x, abs(q.x)) - (e.x < abs(q.x) ? 0.07 : 0.0), e.y - 0.07)) < 0.065) c = vec3(0.03);\n      if (h.y < 0.88 && abs(h.y - 0.80) < 0.008) c = HOME_GOLD;\n    }\n    for (int i = 0; i < 7; i++) {\n      float a = float(i); vec3 at = i == 0 ? vec3(1.25, 0.915, z - 0.10) : vec3(2.05 + 0.75 * homeHash(a, seed), 0.915, z - 0.36 + 0.72 * homeHash(a + 9.0, seed));\n      if (homeFlat(o, rd, at, t, p, tp) && length(p) < 0.036) { t = tp; c = (i == 0 ? vec3(0.95, 0.93, 0.86) : homePal(a - 1.0, vec3(0.95, 0.74, 0.10), vec3(0.12, 0.24, 0.66), vec3(0.82, 0.12, 0.10), vec3(0.40, 0.14, 0.44), vec3(0.95, 0.44, 0.08), vec3(0.05))) * (length(p - vec2(-0.010, 0.013)) < 0.010 ? 2.0 : 1.0); }\n    }\n    for (int i = 0; i < 2; i++) { float s = float(i) * 2.0 - 1.0; if (homeFlat(o, rd, vec3(2.0, 0.0, z + 0.50 * s), t, p, tp) && p.y > 0.0 && p.y < 0.72 && abs(abs(p.x) - 1.05) < 0.055 + 0.030 * sin(p.y * 15.0)) { t = tp; c = wood * (0.95 - 0.2 * s); } }\n    if (right < 0.5) homeSeat(4.15, D - 1.4, 0.0, 4.0, cloth, vec3(0.0));\n  } else if (kind < 8.5) {\n    // Three works on white plinths: a tulip taller than its plinth, a stack of pebbles, a looped ribbon.\n    for (int i = 0; i < 3; i++) {\n      float a = float(i), x = 0.35 + 1.35 * a, z = D - 1.15 - 0.75 * mod(a, 2.0), h = i == 1 ? 0.42 : 0.62;\n      homeBox(o, rd, vec3(x, h, z), vec3(0.25, h, 0.25), vec3(0.90, 0.89, 0.86), t, c);\n      if (!homeFlat(o, rd, vec3(x, 2.0 * h, z), t, p, tp) || p.y < 0.0 || p.y > 1.15 || abs(p.x) > 0.42) continue;\n      vec3 s = vec3(-1.0); float sh = 1.15 - 1.3 * length(p - vec2(-0.08, 0.55));\n      if (i == 0) {\n        vec2 v = p - vec2(0.0, 0.70); float w = 0.19 * sqrt(max(0.0, 1.0 - pow((v.y + 0.02) / 0.23, 2.0)));\n        if (abs(p.x) < 0.018 && p.y < 0.55) s = vec3(0.16, 0.46, 0.20);\n        if (length((p - vec2(0.13 * sign(p.x), 0.24)) * mat2(0.92, 0.39 * sign(p.x), -0.39 * sign(p.x), 0.92) * vec2(3.2, 1.0)) < 0.23) s = vec3(0.18, 0.52, 0.24);\n        if (v.y < 0.23 && v.y > -0.25 && abs(v.x) < max(w, step(0.0, v.y) * 0.19) && v.y < 0.13 + 0.10 * abs(cos(v.x * 16.5))) s = mix(cloth, vec3(0.95, 0.22, 0.20), 0.6) * (abs(abs(v.x) - 0.065) < 0.008 && v.y > -0.05 ? 0.7 : 1.15);\n      } else if (i == 1) {\n        for (int j = 0; j < 4; j++) { float b = float(j); vec2 v = p - vec2(0.035 * sin(b * 2.6 + seed * 8.0), 0.11 + 0.205 * b - 0.012 * b * b); if (length(v * vec2(0.52 + 0.10 * b, 1.0)) < 0.112 - 0.010 * b) s = homePick(fract(b * 0.31), vec3(0.96, 0.62, 0.18), vec3(0.92, 0.40, 0.44), vec3(0.24, 0.60, 0.66), vec3(0.94, 0.90, 0.82)) * (1.1 - 2.0 * abs(v.y - 0.03)); }\n      } else {\n        float r = min(abs(length(p - vec2(0.0, 0.27)) - 0.21), min(abs(length((p - vec2(0.05, 0.62)) * vec2(1.0, 1.1)) - 0.17), abs(length(p - vec2(-0.05, 0.90)) - 0.11)));\n        if (r < 0.045) s = mix(HOME_GOLD, second, 0.35) * (1.35 - 14.0 * r);\n      }\n      if (s.x >= 0.0) { t = tp; c = i == 2 ? s : s * max(sh, 0.6); }\n    }\n    homeBox(o, rd, vec3(3.85, 0.42, D - 2.1), vec3(0.62, 0.05, 0.24), cloth, t, c); homeLegs(o, rd, 3.85, D - 2.3, 0.54, 0.38, HOME_GOLD, t, c);\n  } else {\n    // Lit shelves of bottles behind a panelled bar with a brass rail, and three stools.\n    if (homeFlat(o, rd, vec3(1.55, 1.05, D - 0.10), t, p, tp) && abs(p.x) < 1.30 && p.y > 0.0 && p.y < 1.45) {\n      float r = p.y / 0.36, i = floor(p.x / 0.105), row = floor(r), y = fract(r) * 0.36, x = abs(fract(p.x / 0.105) - 0.5) * 0.105, h = homeHash(i + 40.0, row + seed), top = 0.18 + 0.09 * h;\n      t = tp; glow = 1.0; c = vec3(1.10, 0.82, 0.46) * (0.62 + 0.5 * y);\n      if (y < 0.022 || abs(p.x) > 1.27) { c = wood * 0.6; glow = 0.0; }\n      else if (h > 0.10 && y < top && x < (y < top * 0.62 ? 0.034 : y < top * 0.74 ? 0.034 - 0.30 * (y - top * 0.62) : 0.012)) { c = homePick(fract(h * 7.0), vec3(0.10, 0.34, 0.16), vec3(0.62, 0.26, 0.06), vec3(0.34, 0.06, 0.10), vec3(0.62, 0.78, 0.80)) * (x < 0.010 ? 1.3 : 0.9); if (y > 0.06 && y < 0.11) c = vec3(0.92, 0.88, 0.76); if (y > top - 0.02) c = HOME_GOLD; }\n    }\n    if (homeBox(o, rd, vec3(1.55, 0.52, D - 1.25), vec3(1.35, 0.52, 0.24), mix(cloth, vec3(0.05), 0.25), t, c)) { glow = 0.0; vec3 h = o + rd * t; vec2 a = abs(vec2((fract((h.x - 0.2) / 0.54) - 0.5) * 0.54, h.y - 0.56)) - vec2(0.21, 0.34); if (abs(max(a.x, a.y)) < 0.012) c = HOME_GOLD; }\n    float t1 = t; if (homeBox(o, rd, vec3(1.55, 1.07, D - 1.27), vec3(1.45, 0.03, 0.34), stone, t, c)) c = homeMarble((o + rd * t).xz * 1.4, c);\n    homeBox(o, rd, vec3(1.55, 0.20, D - 1.58), vec3(1.30, 0.016, 0.016), HOME_GOLD * 1.2, t, c);\n    if (homeFlat(o, rd, vec3(0.65, 1.10, D - 1.3), t, p, tp) && p.y > 0.0) for (int i = 0; i < 3; i++) { vec2 q = vec2(abs(p.x - 0.16 * float(i)), p.y); if (q.y < 0.012 ? q.x < 0.036 : q.y < 0.09 ? q.x < 0.005 : q.y < 0.18 && q.x < 0.5 * (q.y - 0.085) + 0.008) { t = tp; c = q.y > 0.13 && q.y < 0.165 ? vec3(0.95, 0.52, 0.20) : vec3(0.80, 0.86, 0.88); } }\n    homeVase(vec3(2.55, 1.10, D - 1.3), HOME_GOLD, second, 0.62);\n    for (int i = 0; i < 3; i++) { float x = 0.75 + 0.8 * float(i); homeBox(o, rd, vec3(x, 0.74, D - 1.95), vec3(0.19, 0.045, 0.18), second, t, c); homeBox(o, rd, vec3(x, 0.92, D - 2.11), vec3(0.19, 0.09, 0.02), second * 0.92, t, c); homeLegs(o, rd, x, D - 2.08, 0.15, 0.70, HOME_GOLD, t, c); }\n    if (right < 0.5) homeSeat(4.2, D - 1.5, 0.0, 4.0, cloth, vec3(0.0));\n    if (t < t1) glow = 0.0;\n    return;\n  }\n  if (t < t0) glow = 0.0;\n}\nvoid homeRoomDraw(vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp, inout float t, inout vec3 c, inout float glow, out vec3 wood, out vec3 cloth, out vec3 lit) {\n  vec3 wall = homePal(T.wall, vec3(0.82, 0.76, 0.64), vec3(0.52, 0.66, 0.52), vec3(0.80, 0.50, 0.34), vec3(0.36, 0.54, 0.68), vec3(0.86, 0.85, 0.82), vec3(0.16, 0.32, 0.26));\n  cloth = homePal(T.cloth, vec3(0.07, 0.30, 0.34), vec3(0.62, 0.20, 0.08), vec3(0.62, 0.56, 0.46), vec3(0.68, 0.43, 0.07), vec3(0.09, 0.15, 0.32), vec3(0.72, 0.36, 0.36));\n  vec3 pillow = homePal(T.cloth, vec3(0.78, 0.60, 0.26), vec3(0.84, 0.76, 0.60), vec3(0.60, 0.24, 0.14), vec3(0.12, 0.28, 0.34), vec3(0.80, 0.42, 0.20), vec3(0.24, 0.36, 0.30));\n  wood = homePal(T.wood, vec3(0.42, 0.26, 0.14), vec3(0.56, 0.40, 0.23), vec3(0.28, 0.17, 0.10), vec3(0.66, 0.53, 0.37), vec3(0.5), vec3(0.5));\n  vec3 shade = homePal(floor(homeHash(seed, 8.0) * 5.0), vec3(0.80, 0.34, 0.10), vec3(0.12, 0.13, 0.13), vec3(0.84, 0.80, 0.70), vec3(0.16, 0.36, 0.32), vec3(0.76, 0.60, 0.16), vec3(0.5));\n  vec3 dark = vec3(0.12, 0.11, 0.10);\n  bool sofaAtBack = T.kind < 0.5 || (T.kind > 4.5 && T.kind < 5.5), tv = T.kind > 0.5 && T.kind < 1.5, dining = T.kind > 1.5 && T.kind < 2.5, kitchen = T.kind > 2.5 && T.kind < 3.5, study = T.kind > 3.5 && T.kind < 4.5;\n  // Floor, ceiling, side walls and back wall.\n  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - o.y) / rd.y : -o.y / rd.y, tx = ((rd.x > 0.0 ? 5.6000 : -0.8000) - o.x) / rd.x; t = min(min(tz, ty), tx);\n  vec3 p = o + rd * t; vec2 bk = vec2(-1.0); bool side = tx <= t;\n  float u = p.x, aa = max(mpp, 0.002) * (1.2 + 0.25 * t), seed1 = seed;\n  if (side) {\n    // The side walls, which a passing rider sees most of: the door to the hall in one, books or two pictures on the other.\n    c = wall * (0.66 + 0.16 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));\n    c = mix(vec3(0.66, 0.64, 0.61), c, smoothstep(0.11, 0.11 + aa, p.y));\n    if ((rd.x > 0.0) == (homeHash(seed, 7.0) < 0.5)) {\n      vec2 q = vec2(abs(p.z - 2.6), p.y), a = abs(p.zy - vec2(1.35, 1.62)) - vec2(0.30, 0.40);\n      if (q.x < 0.53 && q.y < 2.13) c = q.x > 0.44 || q.y > 2.04 ? vec3(0.74, 0.72, 0.68) : vec3(0.62, 0.60, 0.56) * (max(abs(q.x - 0.22) - 0.15, abs(abs(q.y - 1.02) - 0.48) - 0.38) < 0.0 && q.x > 0.05 ? 0.86 : 1.0);\n      else if (max(a.x, a.y) < 0.0) {\n        c = max(a.x, a.y) > -0.03 ? dark : mix(cloth * 0.9, pillow, smoothstep(-0.02, 0.02, sin(p.z * 7.0 + seed * 20.0) * 0.12 + p.y - 1.55));\n        homeHang(homePortrait(seed, 4.0), (p.zy - vec2(1.35, 1.62)) / vec2(0.27, 0.37), vec2(0.54, 0.74), vec2(aa / max(abs(rd.x), 0.05), aa), t, step(max(a.x, a.y), -0.03));\n      }\n    } else if (T.back > 0.5 || tv || kitchen) { bk = vec2(p.z - 1.0, p.y - 0.1); seed1 += 0.5; }\n    else {\n      float k = floor(p.z / 0.95); vec2 b = vec2(fract(p.z / 0.95) * 0.95 - 0.475, p.y - 1.62), a = abs(b) - vec2(0.27, 0.36);\n      if (k > 0.5 && k < 3.5 && max(a.x, a.y) < 0.0) { homeHang(homePortrait(seed, k), b / vec2(0.18, 0.27), vec2(0.36, 0.54), vec2(aa / max(abs(rd.x), 0.05), aa), t, step(max(a.x, a.y), -0.09)); c = max(a.x, a.y) > -0.03 ? dark : max(a.x, a.y) > -0.09 ? vec3(0.66, 0.65, 0.62)\n        : homePick(homeHash(k, seed), cloth, pillow, vec3(0.62, 0.26, 0.14), vec3(0.16, 0.30, 0.42)) * (0.75 + 0.4 * step(0.0, sin(p.z * 6.0 + k) * 0.15 + p.y - 1.6)); }\n    }\n  } else if (tz <= ty) {\n    c = wall * (0.78 + 0.22 * smoothstep(0.0, 0.5, p.y) * smoothstep(0.0, 0.4, H - p.y));\n    c = mix(vec3(0.80, 0.78, 0.74), c, smoothstep(0.11, 0.11 + aa, p.y));\n    // The garden side: a tall white-framed window, over the worktop in a kitchen, brighter than anything else in the room.\n    vec2 g0 = kitchen ? vec2(2.95, 1.58) : vec2(3.75, 1.28), g = abs(vec2(u, p.y) - g0) - (kitchen ? vec2(0.55, 0.48) : vec2(0.62, 1.12));\n    float gd = max(g.x, g.y);\n    if (gd < 0.09) {\n      float bar = min(abs(u - g0.x), kitchen ? 1.0 : abs(p.y - 1.75));\n      vec3 garden = mix(vec3(0.30, 0.44, 0.20), vec3(0.86, 0.93, 0.98), smoothstep(1.0, 1.9, p.y + 0.22 * sin(u * 7.0 + seed * 30.0)));\n      c = mix(garden * 1.25, vec3(0.86, 0.85, 0.81), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.03, 0.03 + aa, bar)));\n    } else if (homeArtReady > 0.5 && !kitchen && max(abs(u - 4.95) - 0.33, abs(p.y - 1.62) - 0.44) < 0.03) {\n      // A picture on the bare stretch past the garden window, whatever hangs or stands on the other side of it.\n      vec2 q = vec2(u - 4.95, p.y - 1.62), a = abs(q) - vec2(0.33, 0.44);\n      c = dark; homeHang(homePortrait(seed, 5.0), q / vec2(0.33, 0.44), vec2(0.66, 0.88), vec2(aa), t, 1.0 - smoothstep(-aa, 0.0, max(a.x, a.y)));\n    } else if (kitchen) {\n      // Tiles between the worktop and the cupboards.\n      if (u > 0.2 && u < 4.4 && p.y > 0.9 && p.y < 1.5) { vec2 q = abs(fract(vec2(u / 0.15 + 0.5 * floor(p.y / 0.075), p.y / 0.075)) - 0.5); c = mix(mix(cloth, vec3(0.80), 0.55), vec3(0.62), smoothstep(0.44, 0.5, max(q.x, q.y)) * (1.0 - smoothstep(0.01, 0.05, aa))); }\n    } else if ((T.back < 0.5 && !tv && T.kind < 5.5) || study) {\n      bk = vec2(u - 0.35, p.y - 0.1);\n    } else if (!tv && T.kind < 7.5) {\n      // Two pictures, one large, one small.\n      vec2 m1 = homeArtReady > 0.5 ? vec2(0.62, 0.453) : vec2(0.52, 0.38), a1 = abs(vec2(u - 1.25, p.y - 1.62)) - m1, a2 = abs(vec2(u - 2.25, p.y - 1.70)) - vec2(0.24, 0.31);\n      float d1 = max(a1.x, a1.y), d2 = max(a2.x, a2.y), d = min(d1, d2);\n      if (d < 0.04) {\n        float w = sin(u * 5.0 + seed * 40.0) * 0.16 + p.y - 1.6;\n        vec3 art = d1 < d2 ? mix(cloth * 1.3, vec3(0.86, 0.74, 0.50), smoothstep(-0.05, 0.05, w)) : mix(vec3(0.82, 0.80, 0.74), vec3(0.70, 0.26, 0.16), smoothstep(0.15, 0.13, length(vec2(u - 2.25, p.y - 1.7))));\n        if (homeArtReady > 0.5 && d < 0.0) {\n          bool big = d1 < d2; vec2 m = big ? m1 : vec2(0.24, 0.31); art = dark;\n          homeHang(big ? homeLandscape(seed, 0.0) : homePortrait(seed, 0.0), (big ? vec2(u - 1.25, p.y - 1.62) : vec2(u - 2.25, p.y - 1.70)) / m, 2.0 * m, vec2(aa), t, 1.0 - smoothstep(-aa, 0.0, d));\n        }\n        c = mix(art, dark, smoothstep(-aa, 0.0, d));\n      }\n    }\n  } else if (rd.y > 0.0) {\n    // Ceiling, with beams in half the houses.\n    c = vec3(0.80, 0.78, 0.73);\n    if (homeHash(seed, 6.0) < 0.5) c = mix(c, wood * 0.9, smoothstep(0.32, 0.32 + aa, abs(fract(p.x / 1.1) - 0.5)));\n  } else if (kitchen) {\n    vec2 q = floor(p.xz / 0.45); c = mod(q.x + q.y, 2.0) < 0.5 ? vec3(0.66, 0.63, 0.57) : vec3(0.30, 0.31, 0.31);\n  } else {\n    c = wood * (0.86 + 0.28 * homeHash(floor(p.x / 0.16), seed));\n    vec2 rs = dining ? vec2(1.7, 0.95) : vec2(1.35, 0.85), r = abs(vec2(u - (dining ? 2.2 : study ? 3.2 : 1.7), p.z - (dining ? 1.75 : study ? 1.9 : D - 1.75))) - rs;\n    float e = max(r.x, r.y);\n    if (e < 0.0) c = e > -0.12 ? mix(pillow, vec3(0.74, 0.69, 0.60), 0.35) : mix(cloth, vec3(0.74, 0.69, 0.60), 0.55 + 0.17 * step(0.5, fract(p.z * 3.0)));\n  }\n  if (bk.x > -0.5) { homeBooks(bk, min(H - 0.5, side ? 2.0 : 2.3), seed1, wood, aa, c); if (side) c *= 0.8; }\n  // The lamp or lamps hang over (lit.x, lit.z).\n  lit = vec3(1.7, min(H - 0.55, 1.85), D - 1.7);\n  if (sofaAtBack) {\n    homeSeat(1.7, D - 0.75, 1.0, 0.0, cloth, pillow);\n    if (T.kind < 0.5) {\n      // Coffee table with a book and a bowl, an armchair by the window, a reading lamp.\n      homeBox(o, rd, vec3(1.7, 0.36, D - 1.85), vec3(0.55, 0.03, 0.30), wood * 1.35, t, c);\n      homeLegs(o, rd, 1.7, D - 2.08, 0.48, 0.34, dark, t, c);\n      homeBox(o, rd, vec3(1.5, 0.41, D - 1.85), vec3(0.14, 0.02, 0.10), pillow, t, c);\n      homeSeat(3.65, D - 1.5, 0.30, 0.0, pillow * 0.9, cloth);\n    } else {\n      lit = vec3(3.35, min(H - 0.55, 1.75), 1.35);\n      homeBox(o, rd, vec3(3.35, 0.74, 1.35), vec3(0.72, 0.03, 0.42), wood * 1.35, t, c);\n      homeLegs(o, rd, 3.35, 1.0, 0.62, 0.72, wood * 0.8, t, c);\n      homeSeat(3.02, 1.95, 0.0, 2.0, dark, vec3(0.0)); homeSeat(3.68, 1.95, 0.0, 2.0, dark, vec3(0.0));\n    }\n  } else if (tv) {\n    // The television on a low cabinet, watched from a sofa with its back to the street.\n    homeBox(o, rd, vec3(1.7, 0.26, D - 0.24), vec3(1.05, 0.22, 0.22), wood * 1.2, t, c);\n    homeTv(o, rd, vec3(1.7, 1.02, D - 0.22), vec2(0.72, 0.42), homeHash(seed, 12.0), t, c, glow);\n    if (homeBox(o, rd, vec3(0.42, 0.62, D - 0.28), vec3(0.13, 0.16, 0.13), vec3(0.72, 0.70, 0.65), t, c)) glow = 0.0;\n    float t0 = t; homeSeat(1.7, 1.55, 1.0, 1.0, cloth, pillow);\n    homeBox(o, rd, vec3(3.75, 0.42, D - 1.0), vec3(0.24, 0.02, 0.24), wood * 1.3, t, c); homeLegs(o, rd, 3.75, D - 1.1, 0.18, 0.4, dark, t, c);\n    if (t < t0) glow = 0.0;\n  } else if (dining) {\n    // A long table for six, under the lamps, a sideboard with a vase along the back.\n    lit = vec3(2.2, min(H - 0.55, 1.75), 1.75);\n    homeBox(o, rd, vec3(1.75, 0.42, D - 0.24), vec3(0.95, 0.38, 0.22), wood * 1.1, t, c);\n    homeBox(o, rd, vec3(1.15, 0.94, D - 0.24), vec3(0.09, 0.14, 0.09), pillow, t, c);\n    homeBox(o, rd, vec3(2.2, 0.74, 1.75), vec3(1.15, 0.03, 0.45), wood * 1.4, t, c);\n    homeLegs(o, rd, 2.2, 1.40, 1.05, 0.72, wood * 0.85, t, c); homeLegs(o, rd, 2.2, 2.10, 1.05, 0.72, wood * 0.75, t, c);\n    homeBox(o, rd, vec3(2.05, 0.85, 1.75), vec3(0.07, 0.09, 0.07), cloth, t, c);\n    homeBox(o, rd, vec3(2.55, 0.80, 1.70), vec3(0.15, 0.035, 0.12), vec3(0.78, 0.74, 0.66), t, c);\n    vec3 ck = homeHash(seed, 14.0) < 0.5 ? dark : cloth * 0.9;\n    for (int i = 0; i < 3; i++) { float x = 1.45 + 0.75 * float(i); homeSeat(x, 2.40, 0.0, 2.0, ck, vec3(0.0)); homeSeat(x + 0.04, 1.08, 0.0, 3.0, ck, vec3(0.0)); }\n  } else if (kitchen) {\n    // (The door lines stand 2 cm off the cabinets' ends, where they would flicker over a whole side.)\n    // Cupboards and worktop along the back, an island with stools under the lamps.\n    lit = vec3(2.2, min(H - 0.55, 1.80), 1.75);\n    vec3 door = mix(cloth, vec3(0.80, 0.79, 0.75), homeHash(seed, 15.0) < 0.5 ? 0.12 : 0.88);\n    if (homeBox(o, rd, vec3(2.3, 0.44, D - 0.31), vec3(2.1, 0.44, 0.30), door, t, c)) { vec3 h = o + rd * t; if (fract((h.x - 0.18) / 0.6) < 0.025) c *= 0.55; else if (abs(h.y - 0.74) < 0.012 && abs(fract((h.x - 0.2) / 0.6) - 0.5) < 0.22) c = dark; }\n    homeBox(o, rd, vec3(2.3, 0.90, D - 0.32), vec3(2.12, 0.02, 0.33), wood * 1.4, t, c);\n    if (homeBox(o, rd, vec3(1.55, 1.82, D - 0.18), vec3(0.75, 0.32, 0.17), door, t, c) && fract((o.x + rd.x * t - 0.78) / 0.5) < 0.03) c *= 0.55;\n    if (homeBox(o, rd, vec3(0.45, 1.0, D - 0.34), vec3(0.32, 1.0, 0.33), vec3(0.66, 0.68, 0.69), t, c) && abs(o.y + rd.y * t - 1.25) < 0.012) c *= 0.4;\n    homeBox(o, rd, vec3(1.35, 1.02, D - 0.32), vec3(0.11, 0.09, 0.11), dark, t, c);\n    homeBox(o, rd, vec3(3.9, 1.05, D - 0.28), vec3(0.06, 0.13, 0.06), pillow, t, c);\n    homeBox(o, rd, vec3(2.2, 0.44, 1.85), vec3(0.95, 0.44, 0.32), door * 0.92, t, c);\n    homeBox(o, rd, vec3(2.2, 0.90, 1.80), vec3(1.05, 0.025, 0.42), wood * 1.45, t, c);\n    homeBox(o, rd, vec3(1.75, 0.97, 1.80), vec3(0.17, 0.045, 0.13), pillow, t, c);\n    for (int i = 0; i < 3; i++) { float x = 1.5 + 0.7 * float(i); homeBox(o, rd, vec3(x, 0.66, 1.18), vec3(0.17, 0.025, 0.17), wood * 1.1, t, c); homeLegs(o, rd, x, 1.06, 0.13, 0.64, dark, t, c); }\n  } else if (T.kind > 5.5) {\n    homeMoreRoom(o, rd, H, D, T.kind, seed, wall, cloth, pillow, wood, t, c);\n  } else {\n    // A desk against the wall with a screen, a chair pulled up to it, and an armchair to read in.\n    lit = vec3(2.2, min(H - 0.55, 1.85), 1.9);\n    homeBox(o, rd, vec3(1.6, 0.73, D - 0.95), vec3(0.85, 0.025, 0.36), wood * 1.4, t, c);\n    homeLegs(o, rd, 1.6, D - 1.25, 0.78, 0.71, dark, t, c);\n    homeTv(o, rd, vec3(1.45, 1.06, D - 0.85), vec2(0.34, 0.20), 0.5, t, c, glow);\n    float t0 = t;\n    homeBox(o, rd, vec3(1.45, 0.80, D - 0.83), vec3(0.04, 0.06, 0.04), dark, t, c);\n    homeBox(o, rd, vec3(2.15, 0.80, D - 0.95), vec3(0.13, 0.05, 0.10), pillow, t, c);\n    homeSeat(1.5, D - 1.55, 0.0, 3.0, dark, vec3(0.0));\n    homeSeat(3.6, D - 1.3, 0.32, 0.0, cloth, pillow);\n    if (t < t0) glow = 0.0;\n  }\n  // Two or three lamps in a row over a long table, or one large one; elsewhere a second one at the other end, so a window near either side wall has one in view.\n  bool row = dining || kitchen, one = row && T.lamp > 0.5 && T.lamp < 1.5; int n = one ? 1 : row ? 3 : 2;\n  for (int i = 0; i < n; i++) homeLamp(o, rd, one || (!row && i == 0) ? lit : row ? lit + vec3((float(i) - 1.0) * 0.95, 0.0, 0.0) : vec3(4.8 - lit.x, lit.y, D - 1.5), T.lamp, shade, one ? 1.35 : row ? 0.78 : i == 0 ? 1.15 : 0.95, t, c, glow);\n}\n\nvoid homeGrandDraw(vec3 o, vec3 rd, float H, float D, inout HomeTaste T, float seed, float mpp, inout float t, inout vec3 c, inout float glow, out vec3 wood, out vec3 cloth, out vec3 lit) {\n  vec3 wall = homePal(T.wall, vec3(0.84, 0.80, 0.70), vec3(0.56, 0.68, 0.76), vec3(0.10, 0.27, 0.21), vec3(0.30, 0.13, 0.22), vec3(0.82, 0.60, 0.53), vec3(0.10, 0.18, 0.32));\n  cloth = homePal(T.cloth, vec3(0.03, 0.34, 0.23), vec3(0.07, 0.17, 0.48), vec3(0.42, 0.05, 0.09), vec3(0.74, 0.48, 0.10), vec3(0.80, 0.46, 0.44), vec3(0.80, 0.76, 0.66));\n  vec3 second = homePal(T.cloth, vec3(0.80, 0.56, 0.22), vec3(0.80, 0.72, 0.56), vec3(0.78, 0.60, 0.34), vec3(0.10, 0.28, 0.32), vec3(0.18, 0.34, 0.30), vec3(0.42, 0.10, 0.12));\n  wood = homePal(T.wood, vec3(0.42, 0.26, 0.14), vec3(0.56, 0.40, 0.23), vec3(0.28, 0.17, 0.10), vec3(0.66, 0.53, 0.37), vec3(0.5), vec3(0.5));\n  vec3 dark = vec3(0.10, 0.09, 0.09), stone = vec3(0.88, 0.86, 0.82), black = vec3(0.045, 0.043, 0.045);\n  if (T.wall > 1.5 && length(wall - cloth) < 0.18) cloth = second;\n  bool salon = T.kind < 0.5, music = T.kind > 0.5 && T.kind < 1.5, dining = T.kind > 1.5 && T.kind < 2.5, kitchen = T.kind > 2.5 && T.kind < 3.5, library = T.kind > 3.5 && T.kind < 4.5, lounge = T.kind > 4.5 && T.kind < 5.5, winter = T.kind > 5.5 && T.kind < 6.5, gallery = T.kind > 7.5 && T.kind < 8.5;\n  if (lounge || gallery) wall = mix(wall, vec3(0.86, 0.85, 0.82), 0.75);\n  lit = vec3(kitchen || dining ? 2.2 : 1.9, min(H - 0.55, 2.22), dining || kitchen ? 1.9 : 0.5 * D);\n  float tz = D / rd.z, ty = rd.y > 0.0 ? (H - o.y) / rd.y : -o.y / rd.y, tx = ((rd.x > 0.0 ? 5.6 : -0.8) - o.x) / rd.x; t = min(min(tz, ty), tx);\n  vec3 p = o + rd * t; float aa = max(mpp, 0.002) * (1.2 + 0.25 * t); bool side = tx <= t, rear = !side && tz <= ty;\n  if ((side || rear) && !lounge) { c = wall * (side ? 0.80 : 0.95); homePanels(side ? p.zy : p.xy + vec2(0.7, 0.0), H, wall, side ? aa / max(abs(rd.x), 0.05) : aa, c); }\n  if (side) {\n    vec2 foot = vec2(aa / max(abs(rd.x), 0.05), aa);\n    if (lounge) c = wall * 0.80;\n    if ((rd.x > 0.0) == (homeHash(seed, 7.0) < 0.5)) {\n      // Tall double doors to the next room, white with gilt knobs, a picture on the near side of them.\n      vec2 q = vec2(abs(p.z - 3.0), p.y); float h = min(H - 0.35, 2.55);\n      if (q.x < 0.86 && q.y < h) {\n        vec2 a = abs(vec2(q.x - 0.37, fract(q.y / (0.5 * h)) - 0.5)) - vec2(0.24, 0.38); float d = max(a.x, a.y * 0.5 * h);\n        c = q.x > 0.76 || q.y > h - 0.1 ? vec3(0.84, 0.82, 0.77) : abs(d) < 0.014 ? vec3(0.52, 0.50, 0.46) : q.x < 0.012 ? vec3(0.35) : vec3(0.76, 0.74, 0.69);\n        if (length(q - vec2(0.07, 1.05)) < 0.035) c = HOME_GOLD * 1.3;\n      } else homeGilt(p.zy - vec2(1.35, 1.72), vec2(0.36, 0.48), homePortrait(seed, 4.0), foot, t, cloth, second, c);\n    } else if (T.back > 0.5 && !lounge) {\n      bool far = p.z > 3.1; homeBooks(vec2(p.z - (far ? 3.1 : 0.8), p.y - 0.12), H - 0.4, seed + (far ? 0.2 : 0.5), mix(wall, vec3(0.8), 0.25), aa, c); c *= 0.85;\n    } else {\n      // A wall of paintings: large ones low, small ones above.\n      float k = floor((p.z - 0.55) / 1.15); vec2 b = vec2(fract((p.z - 0.55) / 1.15) * 1.15 - 0.575, p.y);\n      if (k > -0.5 && p.z < D - 0.1) { homeGilt(b - vec2(0.0, 1.55), vec2(0.36, 0.46), homePortrait(seed, k), foot, t, cloth, second, c); if (H > 2.95) homeGilt(b - vec2(0.0, 2.36), vec2(0.32, 0.17), homeLandscape(seed, k + 2.0), foot, t, second, wall, c); }\n    }\n  } else if (rear) {\n    if (lounge) c = wall * 0.95;\n    vec2 f0 = vec2(aa), g0 = vec2(4.05, 1.38);\n    if (library) { bool far = p.x > 1.6; homeBooks(vec2(p.x + (far ? -1.6 : 0.7), p.y - 0.12), H - 0.32, seed + (far ? 0.3 : 0.0), mix(wood, wall, 0.4), aa, c); }\n    else if (dining) homeGilt(p.xy - vec2(1.75, 1.95), vec2(0.86, 0.50), homeLandscape(seed, 0.0), f0, t, cloth, second, c);\n    else if (music) { homeGilt(p.xy - vec2(0.45, 1.75), vec2(0.40, 0.52), homePortrait(seed, 0.0), f0, t, cloth, second, c); homeGilt(p.xy - vec2(2.35, 2.02), vec2(0.66, 0.42), homeLandscape(seed, 0.0), f0, t, second, cloth, c); }\n    else if (lounge) {\n      if (p.x < 0.35 && p.y > 0.1) c = wood * (abs(fract(p.x / 0.07) - 0.5) > 0.34 ? 0.45 : 1.25);\n      homeGilt(p.xy - vec2(1.85, 1.75), vec2(0.98, 0.60), homeLandscape(seed, 0.0), f0, t, cloth, second, c);\n    } else if (kitchen && p.x > -0.1 && p.x < 3.2 && p.y > 0.9 && p.y < 2.2) c = homeMarble(p.xy, stone);\n    else if (gallery) homeGilt(p.xy - vec2(1.75, 1.75), vec2(0.98, 0.60), homeLandscape(seed, 0.0), f0, t, cloth, second, c);\n    else if (winter) {\n      // Tall glazing with the garden behind it.\n      vec2 q = vec2(abs(fract((p.x + 0.65) / 0.62) - 0.5) * 0.62, p.y);\n      if (p.x > -0.65 && p.x < 3.07 && p.y > 0.42 && p.y < H - 0.28) c = q.x > 0.285 || abs(fract(p.y / 0.62) - 0.5) > 0.475 ? vec3(0.86, 0.87, 0.84) : mix(vec3(0.24, 0.42, 0.17), vec3(0.88, 0.94, 0.98), smoothstep(1.0, 2.3, p.y + 0.30 * sin(p.x * 5.0 + seed * 30.0) + 0.10 * sin(p.x * 17.0))) * 1.25;\n    }\n    // Tall garden doors under heavy curtains on a gilt rail.\n    vec2 g = abs(p.xy - g0) - vec2(0.66, 1.24); float gd = max(g.x, g.y);\n    if (gd < 0.07) {\n      vec3 garden = mix(vec3(0.24, 0.42, 0.17), vec3(0.88, 0.94, 0.98), smoothstep(1.1, 2.1, p.y + 0.24 * sin(p.x * 6.0 + seed * 30.0)));\n      float bar = min(abs(abs(p.x - g0.x) - 0.33) + 0.012, min(abs(p.x - g0.x) - 0.012, abs(abs(p.y - 1.35) - 0.55)));\n      c = mix(garden * 1.3, vec3(0.88, 0.87, 0.83), max(smoothstep(-aa, 0.0, gd), 1.0 - smoothstep(0.02, 0.02 + aa, bar)));\n    }\n    float cx = abs(p.x - g0.x);\n    if (p.y < 2.70 && p.y > 0.03 && cx > 0.62 - 0.12 * smoothstep(1.2, 2.7, p.y) && cx < 0.98) { homePicW = 0.0; c = cloth * (0.95 + 0.35 * sin(cx * 62.0)) * (abs(p.y - 1.05) < 0.03 ? 0.0 : 1.0) + (abs(p.y - 1.05) < 0.03 ? HOME_GOLD : vec3(0.0)); }\n    if (abs(p.y - 2.70) < 0.03 && cx < 1.08) { homePicW = 0.0; c = HOME_GOLD; }\n  } else if (rd.y > 0.0) {\n    // A stucco ceiling: a border, and a rose above the lamp.\n    c = vec3(0.86, 0.85, 0.81); float r = length(p.xz - lit.xz), e = min(min(p.x + 0.8, 5.6 - p.x), min(p.z, D - p.z));\n    if (!lounge) { if (abs(e - 0.35) < 0.03 || abs(e - 0.45) < 0.012 || e < 0.10) c *= 0.80; if (r < 0.55) c *= 0.84 + 0.16 * step(0.0, cos(atan(p.z - lit.z, p.x - lit.x) * 12.0) * 0.08 + 0.40 - r) - 0.10 * step(r, 0.16); }\n  } else if (kitchen || winter) {\n    // Marble tiles with small dark ones on their corners.\n    vec2 q = fract(p.xz / 0.62) - 0.5; c = abs(q.x) + abs(q.y) > 0.83 ? vec3(0.10, 0.11, 0.12) : homeMarble(p.xz * 1.3, stone * 0.92);\n  } else {\n    // Pointed parquet, and a woven rug with a border.\n    float w = 0.62, q = p.z + abs(fract(p.x / w) - 0.5) * w; c = wood * 1.08 * (0.82 + 0.34 * homeHash(floor(q / 0.085) + 40.0 * floor(p.x / w * 2.0), seed));\n    vec2 rs = vec2(1.75, 1.15), r = abs(p.xz - vec2(lit.x, lit.z + (dining ? 0.0 : 0.15))) - rs; float e = max(r.x, r.y);\n    if (e < 0.0) {\n      vec2 m = abs(fract((p.xz - lit.xz) / 0.42) - 0.5);\n      c = lounge ? vec3(0.80, 0.77, 0.70) * (0.95 + 0.05 * sin(p.x * 50.0)) : e > -0.05 ? second : e > -0.26 ? mix(cloth, dark, 0.35) + (abs(e + 0.15) < 0.035 ? second * 0.5 : vec3(0.0)) : mix(cloth * 0.9 + 0.05, second, step(m.x + m.y, 0.27) * 0.8);\n    }\n  }\n  if (salon) {\n    // The marble chimneypiece with its fire, a gilt mirror over it, two round-backed armchairs and a low table with flowers.\n    vec3 m = homeHash(seed, 16.0) < 0.6 ? stone : vec3(0.20, 0.21, 0.21); vec2 q;\n    if (homeBox(o, rd, vec3(1.9, 0.56, D - 0.14), vec3(0.78, 0.56, 0.14), m, t, c)) {\n      q = (o + rd * t).xy - vec2(1.9, 0.0); c = homeMarble(q * 1.5, c); vec2 a = vec2(abs(q.x), q.y);\n      if (a.x < 0.46 && a.y < 0.80) { float fl = 0.30 + 0.16 * sin(q.x * 17.0 + seed * 9.0) + 0.10 * sin(q.x * 41.0) - 0.9 * q.x * q.x; c = a.x > 0.43 || a.y > 0.77 ? HOME_GOLD : a.y < fl && a.y > 0.06 ? mix(vec3(1.5, 0.95, 0.30), vec3(1.2, 0.34, 0.07), a.y / max(fl, 0.1)) : a.y < 0.10 ? vec3(0.20, 0.09, 0.04) : vec3(0.05, 0.035, 0.03); glow = a.y < fl && a.y > 0.06 && a.x < 0.43 ? 1.0 : 0.0; }\n    }\n    float t0 = t;\n    homeBox(o, rd, vec3(1.9, 1.15, D - 0.17), vec3(0.90, 0.035, 0.18), m * 1.08, t, c);\n    float tp = (D - 0.06 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(1.9, 1.22);\n    float e = q.y > 0.85 ? length(vec2(q.x, q.y - 0.85)) - 0.50 : max(abs(q.x) - 0.50, -q.y);\n    if (tp < t && e < 0.0) { t = tp; c = e > -0.06 ? HOME_GOLD * (e > -0.03 ? 1.15 : 0.7) : mix(vec3(0.42, 0.44, 0.44), vec3(0.80, 0.86, 0.90), smoothstep(0.1, 0.12, abs(q.x + rd.x * 0.3)) * smoothstep(0.25, 0.27, q.y)); }\n    homeVase(vec3(1.25, 1.18, D - 0.2), vec3(0.20, 0.34, 0.56), second, 0.55); homeVase(vec3(2.55, 1.18, D - 0.2), vec3(0.20, 0.34, 0.56), second, 0.55);\n    homeSeat(0.45, D - 1.35, 0.0, 4.0, cloth, vec3(0.0)); homeSeat(3.35, D - 1.35, 0.0, 4.0, cloth, vec3(0.0));\n    homeBox(o, rd, vec3(1.9, 0.40, D - 1.9), vec3(0.55, 0.025, 0.32), stone, t, c); homeLegs(o, rd, 1.9, D - 2.15, 0.50, 0.38, HOME_GOLD, t, c);\n    homeVase(vec3(1.75, 0.42, D - 1.9), HOME_GOLD, mix(cloth, vec3(0.9, 0.5, 0.4), 0.6), 0.8);\n    if (t < t0) glow = 0.0;\n  } else if (music) {\n    // A grand piano, its lid up: the curved body on three legs, keys at the left, a stool before them.\n    float z = D - 1.75, tp = (z + 0.30 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(1.15, 1.02);\n    if (tp > 0.0 && tp < t && q.x > 0.0 && q.x < 1.75 && q.y > 0.0) { float top = 0.86 - 0.10 * q.x - 0.62 * smoothstep(0.75, 1.75, q.x); if (q.y < top) { t = tp; c = q.y > top - 0.03 ? HOME_GOLD * 0.7 : black + vec3(0.10, 0.10, 0.11) * smoothstep(0.25, 0.0, abs(q.y - 0.25 - 0.3 * q.x)); } }\n    if (homeBox(o, rd, vec3(1.98, 0.84, z), vec3(0.88, 0.15, 0.55), black * 1.6, t, c)) { vec3 h = o + rd * t; if (h.y > 0.985) c = vec3(0.55, 0.36, 0.12) * (0.7 + 0.5 * step(0.5, fract(h.x * 14.0))); else if (abs(h.y - 0.93) < 0.008) c = HOME_GOLD; }\n    if (homeBox(o, rd, vec3(0.98, 0.77, z), vec3(0.14, 0.05, 0.52), black * 1.6, t, c) && o.y + rd.y * t > 0.815) c = vec3(0.86, 0.84, 0.78) * (fract((o.z + rd.z * t) / 0.075) < 0.3 ? 0.12 : 1.0);\n    homeLegs(o, rd, 1.95, z - 0.45, 0.80, 0.70, black, t, c); homeLegs(o, rd, 1.95, z - 0.42, 0.77, 0.70, black, t, c); homeLegs(o, rd, 2.4, z + 0.4, 0.05, 0.70, black, t, c);\n    homeBox(o, rd, vec3(0.42, 0.50, z), vec3(0.20, 0.06, 0.34), cloth, t, c); homeLegs(o, rd, 0.42, z - 0.3, 0.16, 0.45, HOME_GOLD * 0.8, t, c);\n    homeSeat(3.85, D - 2.3, 0.0, 4.0, cloth, vec3(0.0));\n  } else if (dining) {\n    // A long polished table laid for eight, a high upholstered back at every place, candlesticks and flowers.\n    homeBox(o, rd, vec3(1.75, 0.45, D - 0.24), vec3(1.05, 0.45, 0.22), wood * 0.9, t, c); homeVase(vec3(0.95, 0.90, D - 0.24), vec3(0.20, 0.34, 0.56), second, 0.7);\n    homeBox(o, rd, vec3(2.2, 0.75, 1.95), vec3(1.55, 0.03, 0.50), wood * 1.15, t, c); homeLegs(o, rd, 2.2, 1.70, 0.95, 0.72, wood * 0.7, t, c); homeLegs(o, rd, 2.2, 1.70, 0.90, 0.72, wood * 0.6, t, c);\n    for (int i = 0; i < 4; i++) {\n      float x = 1.0 + 0.8 * float(i);\n      homeBox(o, rd, vec3(x, 0.785, 1.62), vec3(0.13, 0.006, 0.12), vec3(0.92), t, c); homeBox(o, rd, vec3(x, 0.785, 2.26), vec3(0.13, 0.006, 0.12), vec3(0.92), t, c);\n      homeBox(o, rd, vec3(x, 0.84, 2.68), vec3(0.22, 0.32, 0.04), cloth, t, c); homeBox(o, rd, vec3(x, 0.46, 2.52), vec3(0.22, 0.05, 0.20), cloth, t, c);\n      homeBox(o, rd, vec3(x, 0.72, 1.12), vec3(0.22, 0.24, 0.04), cloth * 0.85, t, c); homeBox(o, rd, vec3(x, 0.46, 1.28), vec3(0.22, 0.05, 0.20), cloth, t, c); homeLegs(o, rd, x, 1.10, 0.19, 0.46, dark, t, c);\n      if (i != 1) continue;\n      homeVase(vec3(2.2, 0.78, 1.95), HOME_GOLD, second, 0.75);\n    }\n    float tp = (1.95 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(2.2, 0.78); q.x = abs(abs(q.x) - 0.75);\n    if (tp > 0.0 && tp < t && q.y > 0.0) { if (length(vec2(q.x, (q.y - 0.47) * 0.5)) < 0.018) { t = tp; c = vec3(1.4, 1.15, 0.7); glow = 1.0; } else if (q.x < (q.y < 0.03 ? 0.06 : 0.012) && q.y < 0.44) { t = tp; c = q.y > 0.24 ? vec3(0.88, 0.85, 0.77) : HOME_GOLD; } }\n  } else if (kitchen) {\n    // Painted cupboards to the ceiling with brass pulls, a range under a brass hood, and a marble island.\n    vec3 door = mix(cloth, wall, 0.25); vec3 h;\n    if (homeBox(o, rd, vec3(1.45, 0.44, D - 0.32), vec3(1.65, 0.44, 0.31), door, t, c)) { h = o + rd * t; if (abs(h.x - 1.5) < 0.45) c = h.y > 0.76 ? HOME_GOLD * 0.7 : abs(h.x - 1.5) < 0.36 && h.y > 0.22 && h.y < 0.64 ? vec3(0.03) : dark; else if (fract((h.x - 0.05) / 0.5) < 0.03) c *= 0.5; else if (abs(h.y - 0.72) < 0.012 && abs(fract((h.x - 0.05) / 0.5) - 0.5) < 0.2) c = HOME_GOLD; }\n    homeBox(o, rd, vec3(1.45, 0.90, D - 0.33), vec3(1.67, 0.02, 0.33), stone, t, c);\n    if (homeBox(o, rd, vec3(-0.45, 1.2, D - 0.33), vec3(0.34, 1.2, 0.33), door, t, c)) { h = o + rd * t; if (abs(h.x + 0.16) < 0.012 && abs(h.y - 1.2) < 0.3) c = HOME_GOLD; }\n    homeBox(o, rd, vec3(0.45, 2.0, D - 0.18), vec3(0.45, 0.42, 0.17), door, t, c); homeBox(o, rd, vec3(2.55, 2.0, D - 0.18), vec3(0.45, 0.42, 0.17), door, t, c);\n    homeBox(o, rd, vec3(1.5, 1.80, D - 0.25), vec3(0.50, 0.12, 0.24), HOME_GOLD, t, c); homeBox(o, rd, vec3(1.5, 2.35, D - 0.2), vec3(0.22, 0.45, 0.18), HOME_GOLD * 0.9, t, c);\n    if (homeBox(o, rd, vec3(2.2, 0.45, 2.05), vec3(1.25, 0.45, 0.42), stone, t, c)) { h = o + rd * t; c = homeMarble(h.xy + h.zz * vec2(0.7, 0.3), c); }\n    if (homeBox(o, rd, vec3(2.2, 0.92, 2.0), vec3(1.32, 0.03, 0.50), stone * 1.05, t, c)) { h = o + rd * t; c = homeMarble(h.xz, c); }\n    homeVase(vec3(2.9, 0.95, 2.0), second, vec3(0.86, 0.40, 0.36), 0.8); homeBox(o, rd, vec3(1.45, 1.00, 2.0), vec3(0.18, 0.05, 0.14), HOME_GOLD, t, c);\n    for (int i = 0; i < 3; i++) { float x = 1.4 + 0.8 * float(i); homeBox(o, rd, vec3(x, 0.68, 1.30), vec3(0.19, 0.04, 0.18), cloth * 1.1, t, c); homeBox(o, rd, vec3(x, 0.86, 1.14), vec3(0.19, 0.10, 0.025), cloth, t, c); homeLegs(o, rd, x, 1.14, 0.15, 0.66, HOME_GOLD, t, c); }\n  } else if (library) {\n    // A ladder on the shelves, a leather-topped desk with a green lamp, a globe and a wing chair.\n    float tp = (D - 0.35 - o.z) / rd.z; vec2 q = (o + rd * tp).xy; float lx = abs(q.x - 0.55 - 0.05 * q.y);\n    if (tp > 0.0 && tp < t && q.y < H - 0.5 && q.y > 0.0 && lx < 0.24 && (lx > 0.20 || fract(q.y / 0.30) < 0.11)) { t = tp; c = wood * 1.5; }\n    float z = D - 1.75;\n    if (homeBox(o, rd, vec3(2.0, 0.40, z), vec3(0.80, 0.35, 0.34), wood * 0.9, t, c)) { vec3 h = o + rd * t; vec2 a = abs(vec2(abs(h.x - 2.0) - 0.40, h.y - 0.40)) - vec2(0.31, 0.25); if (abs(max(a.x, a.y)) < 0.012) c = HOME_GOLD * 0.8; }\n    if (homeBox(o, rd, vec3(2.0, 0.77, z), vec3(0.90, 0.025, 0.42), wood * 1.2, t, c) && rd.y < 0.0) { vec3 h = abs(o + rd * t - vec3(2.0, 0.0, z)); if (h.x < 0.72 && h.z < 0.30) c = vec3(0.08, 0.26, 0.16); }\n    homeBox(o, rd, vec3(2.35, 0.82, z), vec3(0.16, 0.03, 0.12), second, t, c); homeBox(o, rd, vec3(2.37, 0.87, z), vec3(0.14, 0.02, 0.10), vec3(0.42, 0.05, 0.09), t, c);\n    tp = (z - o.z) / rd.z; q = (o + rd * tp).xy - vec2(1.5, 0.79);\n    if (tp > 0.0 && tp < t && q.y > 0.0) { if (abs(q.x) < 0.17 && q.y > 0.27 && q.y < 0.38) { t = tp; c = vec3(0.10, 0.62, 0.32) * (0.8 + 2.0 * (0.38 - q.y)); glow = 1.0; } else if (abs(q.x) < (q.y < 0.03 ? 0.09 : 0.013) && q.y < 0.40) { t = tp; c = HOME_GOLD; } }\n    tp = (D - 1.2 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(3.25, 0.95); float r = length(q);\n    if (tp > 0.0 && tp < t) { if (r < 0.27) { t = tp; glow = 0.0; c = mix(vec3(0.16, 0.36, 0.48), vec3(0.72, 0.58, 0.32), step(0.15, sin(q.x * 17.0 + seed * 20.0) * sin(q.y * 14.0 + 1.0))) * (1.15 - 2.2 * dot(q + 0.05, q + 0.05)); } else if (r < 0.30 || (q.y < -0.27 && abs(abs(q.x) - 0.22 * (-0.27 - q.y) / 0.68) < 0.018 && q.y > -0.95)) { t = tp; glow = 0.0; c = HOME_GOLD * 0.8; } }\n    float t0 = t; homeSeat(4.35, D - 2.0, 0.0, 4.0, vec3(0.46, 0.19, 0.08), vec3(0.0)); if (t < t0) glow = 0.0;\n  } else if (!lounge) {\n    homeMoreGrand(o, rd, H, D, T.kind, seed, T.right, wall, cloth, second, wood, t, c, glow);\n  } else {\n    // The designer lounge: a long low sofa, an arc lamp over it, a stone table, a sculpture on its plinth.\n    homeSeat(1.85, D - 0.85, 1.45, 0.0, cloth, second);\n    homeBox(o, rd, vec3(1.7, 0.22, D - 2.1), vec3(0.42, 0.20, 0.36), homeHash(seed, 17.0) < 0.5 ? stone : dark, t, c); homeBox(o, rd, vec3(2.35, 0.16, D - 2.3), vec3(0.30, 0.14, 0.28), HOME_GOLD, t, c);\n    homeVase(vec3(1.6, 0.42, D - 2.1), dark, second, 0.75);\n    homeBox(o, rd, vec3(5.0, 0.45, D - 0.6), vec3(0.20, 0.45, 0.20), vec3(0.88), t, c);\n    float tp = (D - 0.6 - o.z) / rd.z; vec2 q = (o + rd * tp).xy - vec2(5.0, 1.18); float r = length(q * vec2(1.0, 0.8));\n    if (tp > 0.0 && tp < t && r < 0.25 && r > 0.11) { t = tp; c = HOME_GOLD * (0.8 + 1.4 * q.y); }\n    homeSeat(4.0, D - 1.9, 0.0, 4.0, second, vec3(0.0));\n    tp = (D - 1.3 - o.z) / rd.z; q = (o + rd * tp).xy - vec2(-0.35, 0.0); vec2 e = (q - vec2(0.0, 1.15)) / vec2(1.25, 0.95);\n    if (tp > 0.0 && tp < t && q.x > -0.06) { if ((q.y > 1.15 && abs(length(e) - 1.0) < 0.017) || (q.y < 1.15 && q.y > 0.0 && abs(q.x) < 0.017) || (q.y < 0.05 && q.y > 0.0 && q.x < 0.2)) { if (q.x < 1.25) { t = tp; c = HOME_GOLD; } }\n      vec2 b = q - vec2(1.25, 1.15); if (length(b) < 0.21 && b.y > -0.02) { t = tp; c = HOME_GOLD * (0.8 + b.y); } else if (length(b + vec2(0.0, 0.02)) < 0.10) { t = tp; c = vec3(1.4, 1.2, 0.85); glow = 1.0; } }\n  }\n  float lamp = kitchen && T.lamp > 1.5 && T.lamp < 2.5 ? 4.0 : T.lamp; int n = kitchen ? 3 : dining ? 1 : 2;\n  for (int i = 0; i < n; i++) homeChandelier(o, rd, kitchen ? vec3(1.4 + 0.8 * float(i), lit.y, 2.0) : i == 0 ? lit : vec3(4.3, lit.y, lit.z), lamp, second, kitchen ? 0.62 : i == 0 ? 1.2 : 0.85, t, c, glow);\n  // The corners stay empty where the room's own furniture fills them.\n  if (kitchen || lounge || library || winter) T.left = 0.0;\n  if (lounge || winter) T.right = 0.0;\n}\n/** The room T as the ray sees it: walls and furniture by homeRoomDraw or homeGrandDraw, then what both have in common. */\nvec3 homeDraw(float grand, vec3 o, vec3 rd, float H, float D, HomeTaste T, float seed, float mpp) {\n  float t, glow = 0.0; vec3 c = vec3(0.0), wood, cloth, lit;\n  homeInv = 1.0 / rd; homeHitT = homePicT = -1.0; homePicW = 0.0; homeSeats = homeVases = 0;\n  if (grand > 0.5) homeGrandDraw(o, rd, H, D, T, seed, mpp, t, c, glow, wood, cloth, lit);\n  else homeRoomDraw(o, rd, H, D, T, seed, mpp, t, c, glow, wood, cloth, lit);\n  float t0 = t;\n  for (int i = 0; i < homeSeats; i++) {\n    vec4 q = homeSeatAt[i]; vec3 k = homeSeatK[i];\n    if (q.w < 1.5) homeSofa(o, rd, q.x, q.y, q.z, q.w < 0.5 ? 1.0 : -1.0, k, homeSeatL[i], t, c);\n    else if (q.w < 3.5) homeChair(o, rd, q.x, q.y, q.w < 2.5 ? 1.0 : -1.0, k, t, c);\n    else homeFauteuil(o, rd, q.x, q.y, k, t, c);\n  }\n  for (int i = 0; i < homeVases; i++) homeBouquet(o, rd, homeVaseAt[i].xyz, homeVaseK[i], homeVaseL[i], homeVaseAt[i].w, t, c);\n  if (t < t0) glow = 0.0;\n  homeLeft(o, rd, D, H, T.left, wood, cloth, t, c, glow);\n  homeRight(o, rd, D, T.right, seed, wood, cloth, t, c, glow);\n  if (t == homeHitT) c *= homeEdge(o, rd, t);\n  if (t == homePicT && homeArtReady > 0.5) c = mix(c, homePicture(homePicI, homePicQ, homePicM, homePicF), homePicW);\n  // Lamp light on what stands near it, daylight fading into the depth.\n  vec3 hp = o + rd * t, hl = hp - lit + vec3(0.0, 0.2, 0.0); bool g = grand > 0.5;\n  c *= glow > 0.5 ? vec3(1.0) : mix(1.0, g ? 0.62 : 0.50, smoothstep(0.0, D, hp.z)) * (g ? vec3(0.78, 0.77, 0.75) : vec3(0.66, 0.66, 0.67)) + (g ? 0.60 : 0.5) / (0.6 + dot(hl, hl)) * (g ? vec3(0.95, 0.74, 0.46) : vec3(0.95, 0.72, 0.42));\n  return c;\n}\n/** Plants on the window sill, in front of everything. */\nvec3 homeSill(vec3 c, vec3 ro, vec3 rd, float sill, float house, float pick) {\n  float ts = 0.16 / rd.z, sxp = ro.x + rd.x * ts, pc = floor(sxp / 0.62), ph = homeHash(pc, house + 2.0);\n  vec2 q = vec2(sxp - (pc + 0.5) * 0.62, ro.y + rd.y * ts - sill);\n  // Pick puts one thing on the middle stretch (the preview page); in the game (-1) about one stretch in seven has something else than a plant.\n  if (pick > 0.5) { if (pc == 3.0) return homeSillThing(c, q, pick, homeHash(pc, house + 5.0)); }\n  else if (pick < -0.5 && ph >= 0.30 && ph < 0.44) return homeSillThing(c, q, 1.0 + floor(homeHash(pc, house + 4.0) * 5.0), homeHash(pc, house + 5.0));\n  if (ph >= 0.30) return c;\n  // Six blades fanned out of the pot.\n  float leaf = 1.0, tone = 0.0;\n  for (int i = 0; i < 6; i++) {\n    float k = (float(i) - 2.5) * 0.36 + 0.3 * (ph - 0.2), l = 0.30 - 0.03 * abs(float(i) - 2.5) + 0.05 * sin(ph * 60.0 + float(i) * 2.3);\n    vec2 d = vec2(sin(k), cos(k)), v = q - vec2(0.0, 0.13);\n    float m = dot(v, d) / l, w = abs(dot(v, vec2(d.y, -d.x))) - 0.045 * sin(3.14159 * clamp(m, 0.0, 1.0));\n    if (m > 0.0 && m < 1.0 && w < leaf) { leaf = w; tone = 0.3 + 0.7 * fract(float(i) * 0.618) * m; }\n  }\n  if (q.y > 0.0 && q.y < 0.15 && abs(q.x) < 0.065 + 0.15 * q.y) return homePick(ph / 0.30, vec3(0.56, 0.26, 0.14), vec3(0.72, 0.70, 0.65), vec3(0.16, 0.30, 0.44), vec3(0.60, 0.46, 0.20)) * 0.62;\n  return leaf < 0.0 ? mix(vec3(0.03, 0.13, 0.04), vec3(0.17, 0.40, 0.09), tone) * 0.85 : c;\n}\nvec3 homeRay(vec3 rd) { return vec3(abs(rd.x) < 1e-3 ? 1e-3 : rd.x, abs(rd.y) < 1e-3 ? 1e-3 : rd.y, max(rd.z, 0.08)); }\nvec3 cityHomeRoom(float x, float y, float halfH, vec3 rd, float house, float mpp, float grand) {\n  float sill = halfH > 0.95 ? 0.42 : 0.72, H = 2.0 * halfH + sill + 0.34, D = mix(3.8000, 5.2000, homeHash(house, 1.0));\n  vec3 ro = vec3(x, y + halfH + sill, 0.0); rd = homeRay(rd);\n  // The room behind this stretch of the front: most houses are one room wide.\n  float at = floor(ro.x / 6.4000);\n  vec3 o = vec3(ro.x - at * 6.4000 - 0.8000, ro.yz), r = rd;\n  // Half the rooms are the other way round.\n  if (homeHash(house, at + 50.0) < 0.5) { o.x = 4.8000 - o.x; r.x = -r.x; }\n  // A grand room is 0.4 m higher and 0.6 m deeper than the ordinary one behind the same window.\n  bool g = grand > 0.5;\n  vec3 c = homeDraw(grand, o, r, g ? H + 0.4000 : H, g ? D + 0.6000 : D, homeTasteOf(house, at), fract(house + at * 0.37), mpp);\n  return homeSill(c, ro, rd, sill, house, -1.0);\n}",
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
