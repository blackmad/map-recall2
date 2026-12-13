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
    float cornerAo = smoothstep(0.0, 0.14, min(min(hp.x, 1.0 - hp.x), min(hp.y, 1.0 - hp.y)));
    col = texture(cells, vec3(backUv, layer)).rgb * 0.92 * mix(0.76, 1.0, cornerAo);
  } else if (tHit == tx) {
    // Clean neutral architectural plaster/wood side wall (no stretched edge stripes)
    col = mix(vec3(0.32, 0.29, 0.26), vec3(0.20, 0.18, 0.16), df);
  } else if (dy > 0.0) {
    col = mix(vec3(0.46, 0.44, 0.40), vec3(0.32, 0.30, 0.27), df);
    float strip = smoothstep(0.18, 0.02, abs(hp.x - 0.5)) * smoothstep(0.35, 0.08, abs(df - 0.5));
    col += vec3(1.0, 0.94, 0.80) * strip * 0.55;
    em += strip * 0.45;
  } else {
    float plank = mod(floor(hp.z * 6.0), 2.0);
    col = mix(vec3(0.28, 0.23, 0.18), vec3(0.22, 0.18, 0.14), plank) * mix(1.0, 0.70, df);
  }

  // Mid-depth (z = 0.44 * roomDepth) display shelf & hanging pendant lamp plane
  float tGoodsMid = (0.44 * roomDepth) / dz;
  if (tGoodsMid < tHit) {
    vec2 mp = uv + vec2(dx, dy) * tGoodsMid;
    if (mp.x > 0.06 && mp.x < 0.94 && mp.y > 0.0 && mp.y < 0.24) {
      float shelfEdge = smoothstep(0.24, 0.21, mp.y);
      col = mix(col, col * vec3(0.74, 0.70, 0.66) + vec3(0.05, 0.04, 0.03), shelfEdge * 0.42);
    }
    if (mp.y > 0.74 && mp.y < 0.98) {
      float lx = min(abs(mp.x - 0.28), abs(mp.x - 0.72));
      float cord = smoothstep(0.012, 0.004, lx) * step(0.82, mp.y);
      float shade = smoothstep(0.065, 0.045, length(vec2(lx, (mp.y - 0.79) * 1.4)));
      float bulb = smoothstep(0.045, 0.012, length(vec2(lx, (mp.y - 0.77) * 1.3)));
      col = mix(col, vec3(0.14, 0.13, 0.12), max(cord, shade) * 0.55);
      col += vec3(1.0, 0.90, 0.70) * bulb * 0.45;
      em += bulb * 0.50;
    }
  }

  col *= mix(0.72, 1.0, smoothstep(1.0, 0.84, uv.y));
  col *= mix(0.86, 1.0, smoothstep(0.0, 0.04, min(uv.x, 1.0 - uv.x)));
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

  // Tile wide fronts (aspect > 1.35) seamlessly with mirror-repeat so back-wall shelves stay sharp and proportional.
  float hTiles = max(1.0, floor(aspect / 1.35 + 0.5));
  float txU = clamp(hp.x, 0.0, 1.0) * hTiles;
  float txF = fract(txU);
  float tiledHpX = hTiles > 1.0 ? (mod(floor(txU), 2.0) < 0.5 ? txF : 1.0 - txF) : clamp(hp.x, 0.0, 1.0);

  // Map hit surface to its sub-region inside the 256x256 room cell (0..0.5 in layer UV)
  vec2 localUv;
  if (tHit == tz) {
    // Back wall: u in [0.01, 0.49], v in [0.01, 0.99]
    localUv = vec2(0.01 + tiledHpX * 0.48, 0.01 + clamp(hp.y, 0.0, 1.0) * 0.98);
  } else if (tHit == tx) {
    // Side wall: u in [0.51, 0.99], v in [0.51, 0.99]
    localUv = vec2(0.51 + depthFrac * 0.48, 0.51 + clamp(hp.y, 0.0, 1.0) * 0.48);
  } else if (dy > 0.0) {
    // Ceiling: u in [0.51, 0.99], v in [0.26, 0.49]
    localUv = vec2(0.51 + tiledHpX * 0.48, 0.26 + depthFrac * 0.23);
  } else {
    // Floor: u in [0.51, 0.99], v in [0.01, 0.24]
    localUv = vec2(0.51 + tiledHpX * 0.48, 0.01 + depthFrac * 0.23);
  }

  vec3 sampleCoord = vec3(cellOrg + localUv * 0.5, layer);
  vec3 roomCol = texture(cells, sampleCoord).rgb;
  float emMask = texture(masks, sampleCoord).g;
  if (tHit == tz) {
    float cornerAo = smoothstep(0.0, 0.14, min(min(hp.x, 1.0 - hp.x), min(hp.y, 1.0 - hp.y)));
    roomCol *= mix(0.74, 1.0, cornerAo);
  }

  // Mid-depth (z = 0.42 * roomDepth) trade-specific silhouette (mask.r) + counter + hanging pendant lamp plane
  float midEm = 0.0;
  float tMid = (0.42 * roomDepth) / dz;
  if (tMid < tHit) {
    vec2 mp = clampedUv + vec2(dx, dy) * tMid;
    if (mp.x > 0.02 && mp.x < 0.98 && mp.y > 0.02 && mp.y < 0.98) {
      float mxU = mp.x * hTiles;
      float mxF = fract(mxU);
      float tiledMpX = hTiles > 1.0 ? (mod(floor(mxU), 2.0) < 0.5 ? mxF : 1.0 - mxF) : mp.x;
      vec3 midCoord = vec3(cellOrg + vec2(0.01 + tiledMpX * 0.48, 0.01 + mp.y * 0.98) * 0.5, layer);
      float propMask = texture(masks, midCoord).r;
      if (propMask > 0.02) {
        roomCol = mix(roomCol, roomCol * vec3(0.42, 0.39, 0.36) + vec3(0.03, 0.025, 0.02), propMask * 0.68);
      }
    }
    if (mp.x > 0.08 && mp.x < 0.92 && mp.y > 0.0 && mp.y < 0.34) {
      float counterEdge = smoothstep(0.34, 0.31, mp.y);
      roomCol = mix(roomCol, roomCol * vec3(0.72, 0.68, 0.64) + vec3(0.06, 0.05, 0.04), counterEdge * 0.45);
    }
    if (mp.y > 0.72 && mp.y < 0.98) {
      float lampCount = max(2.0, floor(aspect * 0.9 + 0.5));
      float lx = abs(fract(mp.x * lampCount) - 0.5) / lampCount * aspect;
      float cord = smoothstep(0.012, 0.004, lx) * step(0.81, mp.y);
      float shade = smoothstep(0.068, 0.045, length(vec2(lx, (mp.y - 0.78) * 1.4)));
      float bulb = smoothstep(0.048, 0.012, length(vec2(lx, (mp.y - 0.76) * 1.3))) * warmth;
      roomCol = mix(roomCol, vec3(0.14, 0.13, 0.12), max(cord, shade) * 0.50);
      roomCol += vec3(1.0, 0.90, 0.70) * bulb * 0.42;
      midEm = bulb * 0.45;
    }
  }

  // Depth falloff + subtle brand/room tint + warm interior lighting
  float depthShade = mix(1.0, 0.64, depthFrac);
  vec3 interior = roomCol * depthShade * mix(vec3(1.0), tintCol, 0.22) * (0.65 + 0.55 * warmth);
  // Soft architectural lintel / awning shadow & side frame AO along the glass perimeter
  float lintelAo = mix(0.68, 1.0, smoothstep(1.0, 0.80, clampedUv.y)) * mix(0.86, 1.0, smoothstep(0.0, 0.04, min(clampedUv.x, 1.0 - clampedUv.x)));
  interior *= lintelAo;

  // Physical daytime Schlick Fresnel glass reflection (F0 = 0.04 -> 0.38 at grazing angles)
  float ndotv = clamp(dot(N, -V), 0.0, 1.0);
  float fresnel = 0.04 + 0.34 * pow(1.0 - ndotv, 4.0);
  vec3 skyRefl = mix(vec3(0.42, 0.41, 0.39), vec3(0.66, 0.74, 0.80), smoothstep(0.15, 0.92, clampedUv.y));
  // Subtle diagonal daylight sheen across glazing
  float sheen = 0.04 * smoothstep(0.3, 0.9, clampedUv.y + 0.2 * clampedUv.x);

  outCol = mix(interior, skyRefl, fresnel) + vec3(sheen);
  outEmissive = ((emMask + midEm) * (0.35 + 0.55 * warmth) + 0.06 * warmth) * (1.0 - fresnel);
}`;
