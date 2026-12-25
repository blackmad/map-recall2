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

/**
 * What the wall is made of (`KitTri.boards`), carried in the accent's green: 1 lying boards, 2 standing boards, 3 metal
 * sheet with standing seams, 4 brick, 5 roof tiles (no shade at the top edge: it is a ridge), 6 smooth panels with joints.
 */
export type Boarding = 1 | 2 | 3 | 4 | 5 | 6;
const GREEN_STEP = 10;
export const boardingGreen = (b: Boarding): number => (b - 1) * GREEN_STEP;

export const BOARDS_VERTEX = /* glsl */ `
vGrid = step(distance(accent.rb, vec2(1.0)), 0.003) * step(accent.g, 0.22) * (1.0 + floor(accent.g * 255.0 / ${GREEN_STEP.toFixed(1)} + 0.5));`;

/** On `cityC` after the tint. */
export const BOARDS_FRAGMENT = /* glsl */ `
if (vGrid > 1.5) {
  vec2 wallPx = max(fwidth(vFacUv), vec2(1e-5));
  float wallK = 1.0, wallMean = 1.0;
  // Each course or strip: its place across, a tone of its own, and a line at its edge that fades out far off.
  bool tiles = vGrid > 4.5 && vGrid < 5.5, brick = vGrid > 3.5 && vGrid < 4.5, panels = vGrid > 5.5, seams = vGrid > 2.5 && vGrid < 3.5;
  vec2 cell = brick ? vec2(0.22, 0.075) : tiles ? vec2(0.24, 0.32) : panels ? vec2(1.25, 2.6) : seams ? vec2(0.5, 60.0) : vec2(0.17, 60.0);
  vec2 wallAt = vFacUv / cell;
  float course = floor(wallAt.y);
  if (brick) wallAt.x += 0.5 * mod(course, 2.0);
  vec2 wallF = fract(wallAt), px = wallPx / cell;
  float seenX = 1.0 - smoothstep(0.16, 0.45, px.x), seenY = 1.0 - smoothstep(0.16, 0.45, px.y);
  float tone = fract(sin(dot(vec2(floor(wallAt.x), course), vec2(127.1, 311.7))) * 43758.547) - 0.5;
  vec2 line = max(brick ? vec2(0.05, 0.14) : tiles ? vec2(0.10, 0.12) : panels ? vec2(0.012, 0.006) : seams ? vec2(0.06, 0.0) : vec2(0.10, 0.0), 1.3 * px);
  float lineX = 1.0 - smoothstep(0.4 * line.x, line.x, min(wallF.x, 1.0 - wallF.x) * 2.0), lineY = smoothstep(1.0 - line.y, 1.0 - 0.4 * line.y, wallF.y);
  if (brick) { wallK = 1.0 + 0.16 * tone; wallK = mix(wallK, 1.22, max(lineX * seenX, lineY * seenY)); }
  else if (tiles) { wallK = 1.0 + 0.12 * tone + 0.14 * (cos(wallF.x * 6.2832) * 0.5) * seenX - 0.40 * lineY * seenY; wallMean = 0.95; }
  else if (panels) wallK = 1.0 + 0.04 * tone - 0.30 * max(lineX, lineY);
  else if (seams) wallK = 1.0 + 0.05 * tone + 0.16 * smoothstep(0.86, 0.94, wallF.x) * seenX - 0.34 * lineX;
  else { wallK = 1.0 + 0.13 * tone - 0.42 * lineX; wallMean = 0.96; }
  cityC *= mix(wallMean, wallK, min(seenX, brick || tiles ? seenY : 1.0));
  if (!tiles) cityC *= 1.0 - ${EAVES_SHADE.dark.toFixed(2)} * (1.0 - smoothstep(0.06, ${EAVES_SHADE.reach.toFixed(2)}, vFacUv.y));
} else if (vGrid > 0.5) {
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
