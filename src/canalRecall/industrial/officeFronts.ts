/**
 * What an office really looks like: its wall colour and its kind of windows, read by eye off a street photo
 * (scripts/industrial/front-photos.ts makes the sheets). David Ricardostraat, 2026-12-22: a sand-coloured stone office
 * drew as a pale grey glass one, because an unread office draws its style and its colour by chance.
 *
 * Sheds and workshops (industrialKit.ts) are read the same way: by chance every one was ribbed metal, also the brick
 * garages and the halls that are offices from end to end.
 *
 * `office-fronts.json` holds one two-letter code per building: a wall (WALLS) and a window kind (WINDOWS).
 * `?officeFronts=0` draws by chance again. Pure, no DOM.
 */
import { frontWall } from '../look/frontWalls.js';
import SET from './office-fronts.json' with { type: 'json' };
import type { ModernStyle } from '../modernFacades.js';

type FlagGlobals = { __canalRecallOfficeFronts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
export function officeFrontsOn(): boolean {
  const g = globalThis as FlagGlobals;
  if (typeof g.__canalRecallOfficeFronts === 'boolean') return g.__canalRecallOfficeFronts;
  try { return (new URLSearchParams(g.location?.search ?? '').get('officeFronts') ?? g.process?.env?.OFFICE_FRONTS) !== '0'; } catch { return true; }
}

/** `brick` walls take the brick cells and the brick colour fit; the rest are stone, concrete, metal or panel. */
export const WALLS = {
  W: { hex: '#e4e2dc', brick: false, what: 'white panel or render' },
  C: { hex: '#cfb891', brick: false, what: 'sand or cream stone' },
  G: { hex: '#c3c6c7', brick: false, what: 'light grey metal or concrete' },
  M: { hex: '#9b9b97', brick: false, what: 'mid grey concrete or stone' },
  A: { hex: '#54585c', brick: false, what: 'anthracite or black' },
  Y: { hex: '#b39d7a', brick: true, what: 'yellow or buff brick' },
  O: { hex: '#945543', brick: true, what: 'red or orange brick' },
  B: { hex: '#7b6050', brick: true, what: 'brown brick' },
  D: { hex: '#574b46', brick: true, what: 'dark or purple-brown brick' },
  K: { hex: '#94714f', brick: false, what: 'wood or brown panel' },
  U: { hex: '#5b95cc', brick: false, what: 'blue panel' },
  S: { hex: '#41657c', brick: false, what: 'dark or steel blue panel' },
  N: { hex: '#6f8f7e', brick: false, what: 'green panel' },
  R: { hex: '#b4584c', brick: false, what: 'red panel' },
  Q: { hex: '#d8bd6a', brick: false, what: 'yellow or orange panel' },
} as const;
export type WallCode = keyof typeof WALLS;
/** p: separate windows in the wall; r: window bands from end to end; c: glass from floor to floor; b: a hall, doors and hardly a window. */
export const WINDOWS = { p: 'punched', r: 'ribbon', c: 'curtain', b: 'blank' } as const;
export type WindowCode = keyof typeof WINDOWS;

export interface OfficeFront { wall: string; brick: boolean; style: ModernStyle; /** The panel under a window band. */ accent?: string; /** The industrial kit draws it in this wall colour, a brick one in brick. */ hall?: true }

/** A code's front, or null for one that is not a code. */
export function frontOf(code: string): OfficeFront | null {
  const wall = WALLS[code[0] as WallCode], windows = WINDOWS[code[1] as WindowCode];
  if (code.length !== 2 || !wall || !windows) return null;
  const dark = code[0] === 'A' || code[0] === 'D' || code[0] === 'K' || code[0] === 'N' || code[0] === 'R' || code[0] === 'S';
  if (windows === 'blank') return { wall: wall.hex, brick: wall.brick, style: wall.brick ? (dark ? 'brickDark' : 'brick') : dark ? 'smoothDark' : 'smooth', hall: true };
  if (windows === 'ribbon' || windows === 'curtain') return { wall: wall.hex, brick: false, style: windows, accent: wall.hex };
  return { wall: wall.hex, brick: wall.brick, style: wall.brick ? (dark ? 'brickDark' : 'brick') : dark || code[0] === 'M' || code[0] === 'C' ? 'smoothDark' : 'smooth' };
}

const FRONTS = (SET as { fronts: Record<string, string> }).fronts;
/** The read front of a building, or null. Accepts a full `NL.IMBAG.Pand.` id or its 16 digits. */
export function officeFront(id: string): OfficeFront | null {
  const code = FRONTS[id.startsWith('NL.IMBAG.Pand.') ? id.slice(14) : id], front = code && officeFrontsOn() ? frontOf(code) : null;
  // A second look (look/frontWalls.ts, read twice when it is not brick) settles a panel's or plaster's colour, and that a wall
  // with a colour of its own is no curtain of glass.
  const seen = front && !front.brick ? frontWall(id) : null;
  if (!front || !seen?.painted) return front;
  return { ...front, wall: seen.hex, ...(front.accent ? { accent: seen.hex } : {}), ...(front.style === 'curtain' ? { style: 'ribbon' as const } : {}) };
}
