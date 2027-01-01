/**
 * The wall of one building, read by eye off its own street photo (scripts/look/front-walls.ts): the rule-drawn buildings
 * riders see most. The look measure of 2026-12-27 (scripts/coverage/look-sample.md) found the wall colour wrong on two
 * out of three buildings that did not look right. Two causes: a house nobody read takes its neighbour's brick, right two times in three;
 * and the pre-war readings know brick only, so a white, cream or black front stood in brown brick.
 *
 * `front-walls.json`: per code the packed ids of its buildings. The codes and colours are the ones post-war walls are
 * read in (postwarWalls.ts). It comes before a row's or a complex's reading, after anything stated or described for the building.
 * `?frontWalls=0` draws the walls without it. Pure, no DOM.
 */
import { pandDigits, unpackIds } from './packedIds.js';
import { POSTWAR_WALLS } from './postwarWalls.js';
import { PREWAR_FAMILIES } from './prewarWalls.js';
import SET from './front-walls.json' with { type: 'json' };

type FlagGlobals = { __canalRecallFrontWalls?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function frontWallsOn(): boolean {
  const g = globalThis as FlagGlobals;
  if (typeof g.__canalRecallFrontWalls === 'boolean') return g.__canalRecallFrontWalls;
  try { return (new URLSearchParams(g.location?.search ?? '').get('frontWalls') ?? g.process?.env?.FRONT_WALLS) !== '0'; } catch { return true; }
}

/** The post-war codes, with grey for cement render, grey stone and bare panels, which brick estates never needed, and a cream closer to
 *  white: the concrete of the estates came out sand yellow on a plastered canal front (Sarphatistraat, 2026-12-27). */
export const FRONT_WALLS = { ...POSTWAR_WALLS, C: { hex: '#d6d1c5', painted: true, what: 'cream plaster, pale stone or concrete' },
  // Black and very dark fronts, darker than the post-war estates' anthracite: that grey and the dark brick swatches are as light as the brown
  // brick next door (L* 37 and 39 against 41), so a row with every colour right still read as one wall (Egelantiersgracht, 2027-01-01). Beside
  // their brown neighbours on the same photo the black fronts give back 0.2 to 0.55 of the light (14 houses, median 0.5 with window frames in it).
  K: { hex: '#3b3c3f', painted: false, what: 'black paint or near-black brick' }, D: { hex: '#51443f', painted: false, what: 'very dark brown brick' },
  S: { hex: '#9b9b97', painted: true, what: 'grey render, stone or metal panel' } } as const;
export type FrontCode = keyof typeof FRONT_WALLS;
export const isFrontCode = (code: string): code is FrontCode => Object.prototype.hasOwnProperty.call(FRONT_WALLS, code);

export interface FrontWall {
  hex: string;
  painted: boolean;
  /** Brick a pre-1945 house draws in its area's own swatches, or null: the colour itself (very dark brick too: the swatches have none). */
  brick: typeof PREWAR_FAMILIES[keyof typeof PREWAR_FAMILIES] | null;
}
let codes: Map<string, FrontCode> | null = null;
function table(): Map<string, FrontCode> {
  if (codes) return codes;
  codes = new Map();
  for (const [code, packed] of Object.entries((SET as { walls: Record<string, string> }).walls)) if (isFrontCode(code)) for (const id of unpackIds(packed)) codes.set(id, code);
  return codes;
}
/** The building's own read wall, or null. Accepts a full `NL.IMBAG.Pand.` id, its 16 digits or a drawn piece of it. */
export function frontWall(id: string): FrontWall | null {
  const code = frontWallsOn() ? table().get(pandDigits(id)) : undefined;
  if (!code) return null;
  const { hex, painted } = FRONT_WALLS[code];
  return { hex, painted, brick: code !== 'D' && code in PREWAR_FAMILIES ? PREWAR_FAMILIES[code as keyof typeof PREWAR_FAMILIES] : null };
}
