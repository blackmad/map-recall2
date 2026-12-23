/**
 * Horizontal boarding (gevelbekleding) on a kit wall, drawn by the city shader: no triangles, no texture.
 *
 * A houseboat's wall is stained or painted boards under a deep roof edge; as one flat colour it read as a candy box
 * (David 2026-12-23, note 57ac4371: "boats look a bit ... flat? heavy?"). A wall that asks for it (`KitTri.boards`)
 * carries metres in its uv (x along the wall, y down from its top) and this accent, which no other surface uses: a kit's
 * cell has no accent share, so the bytes are free. Lines fade out where a board is under a few pixels, so nothing crawls.
 */
export const BOARDS_ACCENT = [255, 0, 255] as const;
/** Height of a board, m: real ones are 14-20 cm. */
export const BOARD_M = 0.19;
/** The shade the roof edge throws on the boards under it: how far down (m) and how dark. */
export const EAVES_SHADE = { reach: 0.42, dark: 0.42 } as const;

export const BOARDS_VERTEX = /* glsl */ `
vGrid = step(distance(accent.rgb, vec3(1.0, 0.0, 1.0)), 0.004);`;

/** On `cityC` after the tint. */
export const BOARDS_FRAGMENT = /* glsl */ `
if (vGrid > 0.5) {
  float boardPx = max(fwidth(vFacUv.y), 1e-5), boardAt = vFacUv.y / ${BOARD_M.toFixed(2)};
  float boardI = floor(boardAt), boardF = boardAt - boardI;
  float boardSeen = 1.0 - smoothstep(0.16, 0.42, boardPx / ${BOARD_M.toFixed(2)});
  float boardLen = 3.1, boardU = vFacUv.x / boardLen + fract(sin(boardI * 12.9898) * 43758.547);
  float boardTone = fract(sin(dot(vec2(boardI, floor(boardU)), vec2(127.1, 311.7))) * 43758.547) - 0.5;
  float boardW = max(0.09, 1.3 * boardPx / ${BOARD_M.toFixed(2)});
  // The dark gap under each board, and the board's face leaning out to catch a little more light at its foot.
  float boardGap = smoothstep(1.0 - boardW, 1.0 - 0.45 * boardW, boardF);
  float boardButt = 1.0 - smoothstep(0.004, 0.004 + max(0.006, fwidth(vFacUv.x)), min(fract(boardU), 1.0 - fract(boardU)) * boardLen);
  float boardK = 1.0 + 0.07 * boardTone + 0.07 * (boardF - 0.5) - 0.42 * boardGap - 0.09 * boardButt;
  cityC *= mix(1.0 - 0.42 * 0.07, boardK, boardSeen);
  cityC *= 1.0 - ${EAVES_SHADE.dark.toFixed(2)} * (1.0 - smoothstep(0.06, ${EAVES_SHADE.reach.toFixed(2)}, vFacUv.y));
}`;
