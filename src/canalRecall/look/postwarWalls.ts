/**
 * The wall colour of housing built 1945-84, read by eye off street photos: one reading per complex (the neighbours built
 * in the same year to the same height), because an estate is one brick from end to end. 2026-12-22: on 118 photographed
 * fronts the game drew 43 grey ones where the photos show 5, and 8 yellow ones where they show 21; the pixel reader
 * behind modern-pand-walls.json takes brown brick in open shade for grey.
 *
 * `postwar-walls.json` is written by scripts/look/postwar-walls.ts: per colour code the register numbers of its
 * buildings (the digits after `0363`), sorted, each written as its distance from the one before, in base 36.
 * `?postwarWalls=0` draws the measured mix again. Pure, no DOM.
 */
import SET from './postwar-walls.json' with { type: 'json' };

type FlagGlobals = { __canalRecallPostwarWalls?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function postwarWallsOn(): boolean {
  const g = globalThis as FlagGlobals;
  if (typeof g.__canalRecallPostwarWalls === 'boolean') return g.__canalRecallPostwarWalls;
  try { return (new URLSearchParams(g.location?.search ?? '').get('postwarWalls') ?? g.process?.env?.POSTWAR_WALLS) !== '0'; } catch { return true; }
}

/** The brick tones are the ones offices and hand-made models are read in (officeFronts.ts, stockBrickRead.ts). */
export const POSTWAR_WALLS = {
  B: { hex: '#7b6050', painted: false, what: 'brown brick' },
  R: { hex: '#945543', painted: false, what: 'red or orange brick' },
  Y: { hex: '#b39d7a', painted: false, what: 'yellow or buff brick' },
  D: { hex: '#574b46', painted: false, what: 'dark or purple-brown brick' },
  g: { hex: '#857a6c', painted: false, what: 'grey-brown brick' },
  P: { hex: '#e4e2dc', painted: true, what: 'painted, rendered or white panel' },
  C: { hex: '#cfc6b2', painted: true, what: 'concrete or cream' },
} as const;
export type PostwarCode = keyof typeof POSTWAR_WALLS;
export const isPostwarCode = (code: string): code is PostwarCode => Object.prototype.hasOwnProperty.call(POSTWAR_WALLS, code);

const CITY = '0363';
export function packIds(ids: readonly string[]): string {
  let last = 0;
  return ids.map(id => { if (!id.startsWith(CITY) || id.length !== 16) throw new Error(`not an Amsterdam building: ${id}`); return Number(id.slice(4)); })
    .sort((a, b) => a - b).map(n => { const d = n - last; last = n; return d.toString(36); }).join(' ');
}
export function unpackIds(packed: string): string[] {
  let last = 0;
  return packed ? packed.split(' ').map(d => CITY + String(last += parseInt(d, 36)).padStart(12, '0')) : [];
}

let codes: Map<string, PostwarCode> | null = null;
function table(): Map<string, PostwarCode> {
  if (codes) return codes;
  codes = new Map();
  for (const [code, packed] of Object.entries((SET as { walls: Record<string, string> }).walls)) if (isPostwarCode(code)) for (const id of unpackIds(packed)) codes.set(id, code);
  return codes;
}
/** The read wall of a building, or null. Accepts a full `NL.IMBAG.Pand.` id or its 16 digits. */
export function postwarWall(id: string): { hex: string; painted: boolean } | null {
  const code = postwarWallsOn() ? table().get(id.startsWith('NL.IMBAG.Pand.') ? id.slice(14) : id) : undefined;
  return code ? { hex: POSTWAR_WALLS[code].hex, painted: POSTWAR_WALLS[code].painted } : null;
}
