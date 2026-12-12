// Storefronts 2.0: 2-triangle Tangent-Space Parallax Interior Mapping + Physical Schlick Fresnel Shop Glass.
//
// Injected into cityLook.ts (both chunk and slot/aperture shaders). Non-shop fragments skip this function via a
// uniform-coherent layer range check (`vLayer >= shopRoomRange.x && vLayer < shopRoomRange.y`), adding 0 texture
// fetches and 0 ALU overhead to upper brick walls, roofs and roads.
//
// Inputs per glazing fragment:
//   - uv in [0, 1]^2 across the window bay (or clipped arch/polygon aperture)
//   - vLayer in [shopRoomRange.x, shopRoomRange.y): selects one of the 3 ShopRoomAtlas layers
//   - vAccent.r: sub-cell index (0..3 in the 2x2 layer grid)
//   - vAccent.g: normalized room aspect (widthM / heightM / 4)
//   - vAccent.b: interior warmth / lighting intensity (0..1)
//   - vTint.rgb: subtle interior/brand tint
//   - vViewPos: fragment position in view space
//   - vShopUp: world up direction in view space

export const SHOP_INTERIOR_VERTEX_DECLS = /* glsl */ `
varying vec3 vShopViewPos;
varying vec3 vShopUp;`;

export const SHOP_INTERIOR_VERTEX_BODY = /* glsl */ `
vShopViewPos = (modelViewMatrix * vec4(position, 1.0)).xyz;
#ifdef CITY_SLOT
vShopUp = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
#else
vShopUp = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
#endif`;

export const SHOP_INTERIOR_FRAGMENT_DECLS = /* glsl */ `
uniform vec2 shopRoomRange;
uniform vec4 shopGoodsRanges;
varying vec3 vShopViewPos;
varying vec3 vShopUp;

bool isShopRoomLayer(float layer) {
  return shopRoomRange.y > shopRoomRange.x && layer >= shopRoomRange.x - 0.5 && layer < shopRoomRange.y - 0.5;
}

bool isShopGoodsLayer(float layer) {
  return (shopGoodsRanges.y > shopGoodsRanges.x && layer >= shopGoodsRanges.x - 0.5 && layer < shopGoodsRanges.y - 0.5)
      || (shopGoodsRanges.w > shopGoodsRanges.z && layer >= shopGoodsRanges.z - 0.5 && layer < shopGoodsRanges.w - 0.5);
}

/** Storefronts 2.0: 3D Parallax Room + Fresnel Glass wrapping any shop-specific goods/variety cell (ducks, cheese, doner, etc.). */
void shopGoodsParallaxSample(vec2 atlasUv, float layer, out vec3 outCol, out float outEmissive) {
  // goods2 is the last layer of range 2 (3x3 grid); goods1 & variety are 2x2 grids
  float grid = (layer >= shopGoodsRanges.w - 1.5 && shopGoodsRanges.w > shopGoodsRanges.z) ? 3.0 : 2.0;
  vec2 cellOrg = floor(atlasUv * grid) / grid;
  vec2 uv = clamp(fract(atlasUv * grid), vec2(0.01), vec2(0.99));

  vec3 V = normalize(vShopViewPos);
  vec3 N = normalize(cross(dFdx(vShopViewPos), dFdy(vShopViewPos)));
  if (dot(N, -V) < 0.0) N = -N;
  vec3 B = normalize(vShopUp - N * dot(vShopUp, N));
  vec3 T = normalize(cross(B, N));

#ifdef SHOP_PANE_FILL
  float roomDepth = 0.35; // shopCellRooms.ts PANE_FILL_GOODS_DEPTH (?paneFill)
#else
  float roomDepth = 1.05;
#endif
  float dx = dot(V, T) / 0.85;
  float dy = dot(V, B);
  float dz = max(0.06, dot(V, -N));
  float tz = roomDepth / dz;
  float tx = dx > 0.0001 ? (1.0 - uv.x) / dx : (dx < -0.0001 ? -uv.x / dx : 1e5);
  float ty = dy > 0.0001 ? (1.0 - uv.y) / dy : (dy < -0.0001 ? -uv.y / dy : 1e5);
  float tHit = min(tz, min(tx, ty));
  vec3 hp = vec3(uv.x + dx * tHit, uv.y + dy * tHit, dz * tHit);
  float df = clamp(hp.z / roomDepth, 0.0, 1.0);

  vec3 col;
  float em = 0.08;
  if (tHit == tz) {
    vec2 backUv = cellOrg + clamp(hp.xy, vec2(0.025), vec2(0.975)) / grid;
    col = texture(cells, vec3(backUv, layer)).rgb * 0.92;
  } else if (tHit == tx) {
    // Clean neutral architectural plaster/wood side wall (no stretched edge stripes)
    col = mix(vec3(0.32, 0.29, 0.26), vec3(0.22, 0.20, 0.18), df);
  } else if (dy > 0.0) {
    col = mix(vec3(0.46, 0.44, 0.40), vec3(0.34, 0.32, 0.29), df);
    float strip = smoothstep(0.18, 0.02, abs(hp.x - 0.5)) * smoothstep(0.35, 0.08, abs(df - 0.5));
    col += vec3(1.0, 0.94, 0.80) * strip * 0.55;
    em += strip * 0.45;
  } else {
    float plank = mod(floor(hp.z * 6.0), 2.0);
    col = mix(vec3(0.28, 0.23, 0.18), vec3(0.22, 0.18, 0.14), plank) * mix(1.0, 0.72, df);
  }

  col *= mix(0.72, 1.0, smoothstep(1.0, 0.84, uv.y));
  float ndotv = clamp(dot(N, -V), 0.0, 1.0);
  float fresnel = 0.04 + 0.34 * pow(1.0 - ndotv, 4.0);
  vec3 skyRefl = mix(vec3(0.42, 0.41, 0.39), vec3(0.66, 0.74, 0.80), smoothstep(0.15, 0.92, uv.y));
  outCol = mix(col, skyRefl, fresnel);
  outEmissive = em * (1.0 - fresnel);
}

void shopInteriorSample(vec2 uv, float layer, vec3 tintCol, vec3 accentEnc, out vec3 outCol, out float outEmissive) {
  // Decode 2x2 cell origin in the ShopRoomAtlas layer
  float subIdx = floor(clamp(accentEnc.r * 4.0, 0.0, 3.99));
  float colIdx = mod(subIdx, 2.0);
  float rowIdx = floor(subIdx * 0.5);
  // Canvas rows are flipped bottom-up in DataArrayTexture: row 0 -> v in [0.5, 1.0], row 1 -> v in [0.0, 0.5]
  vec2 cellOrg = vec2(colIdx * 0.5, (1.0 - rowIdx) * 0.5);
  float aspect = max(0.4, accentEnc.g * 4.0);
  float warmth = clamp(accentEnc.b, 0.2, 1.0);

  // Tangent basis (T = right, B = up, N = outward glass normal) in view space
  vec3 V = normalize(vShopViewPos);
  vec3 N = normalize(cross(dFdx(vShopViewPos), dFdy(vShopViewPos)));
  if (dot(N, -V) < 0.0) N = -N;
  vec3 B = normalize(vShopUp - N * dot(vShopUp, N));
  vec3 T = normalize(cross(B, N));

  // Analytical ray-box intersection against a virtual 3D room [0,1] x [0,1] x [0, roomDepth]
#ifdef SHOP_PANE_FILL
  float roomDepth = 0.5; // shopCellRooms.ts PANE_FILL_ROOM_DEPTH (?paneFill)
#else
  float roomDepth = 1.35;
#endif
  vec2 clampedUv = clamp(uv, vec2(0.002), vec2(0.998));
  float dx = dot(V, T) / aspect;
  float dy = dot(V, B);
  float dz = max(0.05, dot(V, -N));

  float tz = roomDepth / dz;
  float tx = dx > 0.0001 ? (1.0 - clampedUv.x) / dx : (dx < -0.0001 ? -clampedUv.x / dx : 1e5);
  float ty = dy > 0.0001 ? (1.0 - clampedUv.y) / dy : (dy < -0.0001 ? -clampedUv.y / dy : 1e5);
  float tHit = min(tz, min(tx, ty));
  vec3 hp = vec3(clampedUv.x + dx * tHit, clampedUv.y + dy * tHit, dz * tHit);
  float depthFrac = clamp(hp.z / roomDepth, 0.0, 1.0);

  // Map hit surface to its sub-region inside the 256x256 room cell (0..0.5 in layer UV)
  vec2 localUv;
  if (tHit == tz) {
    // Back wall: u in [0.01, 0.49], v in [0.01, 0.99]
    localUv = vec2(0.01 + clamp(hp.x, 0.0, 1.0) * 0.48, 0.01 + clamp(hp.y, 0.0, 1.0) * 0.98);
  } else if (tHit == tx) {
    // Side wall: u in [0.51, 0.99], v in [0.51, 0.99]
    localUv = vec2(0.51 + depthFrac * 0.48, 0.51 + clamp(hp.y, 0.0, 1.0) * 0.48);
  } else if (dy > 0.0) {
    // Ceiling: u in [0.51, 0.99], v in [0.26, 0.49]
    localUv = vec2(0.51 + clamp(hp.x, 0.0, 1.0) * 0.48, 0.26 + depthFrac * 0.23);
  } else {
    // Floor: u in [0.51, 0.99], v in [0.01, 0.24]
    localUv = vec2(0.51 + clamp(hp.x, 0.0, 1.0) * 0.48, 0.01 + depthFrac * 0.23);
  }

  vec3 sampleCoord = vec3(cellOrg + localUv * 0.5, layer);
  vec3 roomCol = texture(cells, sampleCoord).rgb;
  float emMask = texture(masks, sampleCoord).g;

  // Subtle mid-depth (z = 0.42 * roomDepth) architectural counter/display shadow plane
  float tMid = (0.42 * roomDepth) / dz;
  if (tMid < tHit) {
    vec2 mp = clampedUv + vec2(dx, dy) * tMid;
    if (mp.x > 0.08 && mp.x < 0.92 && mp.y > 0.0 && mp.y < 0.34) {
      float counterEdge = smoothstep(0.34, 0.31, mp.y);
      roomCol = mix(roomCol, roomCol * vec3(0.72, 0.68, 0.64) + vec3(0.06, 0.05, 0.04), counterEdge * 0.45);
    }
  }

  // Depth falloff + subtle brand/room tint + warm interior lighting
  float depthShade = mix(1.0, 0.64, depthFrac);
  vec3 interior = roomCol * depthShade * mix(vec3(1.0), tintCol, 0.22) * (0.65 + 0.55 * warmth);
  // Soft architectural lintel / awning shadow along the very top of the glass (replaces opaque grey REFLECT bars)
  float lintelAo = mix(0.68, 1.0, smoothstep(1.0, 0.80, clampedUv.y));
  interior *= lintelAo;

  // Physical daytime Schlick Fresnel glass reflection (F0 = 0.04 -> 0.38 at grazing angles)
  float ndotv = clamp(dot(N, -V), 0.0, 1.0);
  float fresnel = 0.04 + 0.34 * pow(1.0 - ndotv, 4.0);
  vec3 skyRefl = mix(vec3(0.42, 0.41, 0.39), vec3(0.66, 0.74, 0.80), smoothstep(0.15, 0.92, clampedUv.y));
  // Subtle diagonal daylight sheen across glazing
  float sheen = 0.04 * smoothstep(0.3, 0.9, clampedUv.y + 0.2 * clampedUv.x);

  outCol = mix(interior, skyRefl, fresnel) + vec3(sheen);
  outEmissive = (emMask * (0.35 + 0.55 * warmth) + 0.06 * warmth) * (1.0 - fresnel);
}`;
