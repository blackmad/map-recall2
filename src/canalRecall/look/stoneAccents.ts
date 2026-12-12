/**
 * Stone accents (lane windows-accents, 2026-12-12; rider note d0092e2e, Rokin: "these yellow brick accents look bad most
 * places"). The generic mesher's wall dressing (facadeOrnaments.ts) draws its unstated pale masonry in two warm
 * defaults, CREAM #e4d9bf (string courses, speklagen, console cornices, plinth courses, stucco hoods, quoins, the pale
 * masonry blocks beside a window) and SANDSTONE #cdbb98 (the Amsterdam School corner sculpture, an oriel's corbel, a
 * brick door arch's keystone). Under the sunny grade both read yellow on red brick.
 *
 * Flag `?stoneAccents=1` (page global `__canalRecallStoneAccents`, env STONE_ACCENTS), default OFF: those two defaults
 * draw in the stone-white / light-grey family the city panoramas show for dressings on brick fronts instead (painted
 * stucco and weathered natural stone; numbers in `STONE_ACCENT`). Sandstone stays only with evidence: a front a
 * HouseSpec states is stone (`specRecipe.finish === 'stone'`). A colour a recipe states (`frameHex`, `courseHex`) is never
 * touched, even when it equals a default. Off: the triangles are not visited, every buffer byte-identical.
 *
 * The remap runs on the extras chunk's finished triangles (threeBuildingMesh.ts, after the wall and roof extras), so the
 * mesh worker reads the flag too (engine/workerPool.ts forwards `stoneAccents`).
 */

type FlagGlobals = { __canalRecallStoneAccents?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };

export const STONE_ACCENTS_DEFAULT = false;
/** `?stoneAccents=0|1`, else globalThis `__canalRecallStoneAccents`, else env STONE_ACCENTS, else STONE_ACCENTS_DEFAULT. */
export function stoneAccentsOn(search?: string): boolean {
  try {
    const g = globalThis as FlagGlobals;
    const q = search ?? g.location?.search;
    if (q) { const v = new URLSearchParams(q).get('stoneAccents'); if (v !== null && v !== '') return v !== '0' && v !== 'false' && v !== 'off'; }
    if (search === undefined && typeof g.__canalRecallStoneAccents === 'boolean') return g.__canalRecallStoneAccents;
    const e = search === undefined ? g.process?.env?.STONE_ACCENTS : undefined;
    return e === undefined || e === '' ? STONE_ACCENTS_DEFAULT : e !== '0';
  } catch { return STONE_ACCENTS_DEFAULT; }
}

/** The warm defaults the flag replaces (facadeOrnaments.ts CREAM and SANDSTONE; pinned equal in stoneAccents.test.ts). */
export const WARM_ACCENTS = { cream: '#e4d9bf', sandstone: '#cdbb98' } as const;

/**
 * The stone family (sRGB hex as drawn, before the sunny grade). `white`: painted stucco dressings and bands, which take
 * CREAM's place; `grey`: unpainted natural stone (corbels, sculpture, keystones), which takes SANDSTONE's.
 * Measured in the city panoramas (lane windows-accents, 2026-12-12; grey-world balanced crops of the depth poses' cuts):
 * painted dressings on brick fronts are neutral (OKLab C 0.003-0.012: Brederodestraat keystones, bands and springers,
 * Van Eeghenstraat hoods and bands; L 0.97 lit, 0.72-0.80 in shade); natural stone is neutral grey (C 0.003-0.004,
 * Hacquartstraat corner stones); only buff brick is warm (C 0.026-0.031 at hue 80-85, Eerste Helmersstraat), and by eye
 * it is the accent on 2 of the 15 streets read (11 white or light grey, 1 grey stone). CREAM is C ~0.03 at hue ~85 and
 * SANDSTONE C ~0.05: the buff-brick hue at stucco lightness. Both replacements are neutral (r - b <= 4), the white
 * a step under the kit's WHITE #efece4 so a band does not glare beside the window frames.
 */
export const STONE_ACCENT = { white: '#e8e7e3', grey: '#c2c2bd' } as const;

/** What a building tells the remap: a stone front (sandstone kept), and the colours its recipe states (never remapped). */
export type AccentEvidence = { stoneFront?: boolean; stated?: readonly (string | undefined)[] };

/** The colour a warm default accent draws as with the flag on; any other colour (and a stated one) unchanged. */
export function stoneAccentHex(hex: string, ev: AccentEvidence = {}): string {
  const h = hex.toLowerCase();
  if (h !== WARM_ACCENTS.cream && h !== WARM_ACCENTS.sandstone) return hex;
  if (ev.stated?.some(s => s?.toLowerCase() === h)) return hex;
  if (h === WARM_ACCENTS.sandstone) return ev.stoneFront ? hex : STONE_ACCENT.grey;
  return STONE_ACCENT.white;
}

/** Recolour a run of flat triangles in place; returns how many changed (the census reads it). */
export function remapStoneAccents(tris: Array<{ hex: string }>, from: number, ev: AccentEvidence): number {
  let n = 0;
  for (let i = from; i < tris.length; i++) {
    const t = tris[i], next = stoneAccentHex(t.hex, ev);
    if (next !== t.hex) { t.hex = next; n++; }
  }
  return n;
}

/**
 * Round 2 (coordinator, 2026-12-12): the painted bay cells (bayTextures.ts) carry most of the pale dressing a generic
 * front shows — the c19 string course and sill band, the canal floor line, the lintel and sill slabs, the stone heads and
 * keystones — in their own warm literals, so the extras remap alone moved a Rokin frame by 0.1–0.2 %. With the flag the
 * cell painter draws them in the same family: painted stucco and white-stone parts white, unpainted stone slabs grey.
 * The cells are shared atlas layers (bayLook.ts BAY_ENTRIES), so no building's evidence reaches them; a stated colour
 * draws on the recipe path, not in a cell, so the exception holds there by construction. A stone front drawn through the
 * cells cannot keep sandstone here (reported, not silently fitted).
 */
export const CELL_STONE: Readonly<Record<string, string>> = {
  '#e6dbc3': STONE_ACCENT.white, // Painter.stone: c19 string course and sill band, canal floor line, raised base, treads
  '#eee9de': STONE_ACCENT.white, // pale masonry blocks beside a window, raised-pilaster courses
  '#e9e4d8': STONE_ACCENT.white, // c19 white stone segmental / flat head
  '#f1ede4': STONE_ACCENT.white, // keystone
  '#cfc8b8': STONE_ACCENT.grey, // lintel and sill slabs (windowAt `stone`)
  '#ddd6c6': STONE_ACCENT.grey, // the thin stone sill under a c19 head
  '#c9c1ae': STONE_ACCENT.grey, // school pale stone band at the floor line
};
/** A bay-cell ink colour under the flag; any other colour unchanged. */
export const stoneCellHex = (hex: string): string => CELL_STONE[hex.toLowerCase()] ?? hex;
