/**
 * The eaves band over a generic wall (lane F, depth round 2026-12-11; the top-storey heads under the eaves on the
 * storefront carriers of Eerste Helmersstraat 174, 0363100012160800, and Jan Pieter Heijestraat 190, 0363100012149625).
 *
 * Every mesh building owns its top (a lid), so its storey grid runs to the full wall height, and the top storey's window
 * heads sit about 0.16 of a storey (0.5 m) under the wall top. Two things hang in front of that top: a planned pitched
 * roof's eave (the slope run on 0.3 m past the wall, with its fascia) and the crown extras (kroonlijst, console cornice,
 * cornice brackets, corbelled roofline: 0.5 to 0.7 m deep, from the wall top). Measured over 20 spread tiles, 1,140
 * street walls in 586 pands had their top heads behind the crown. The band depths are the period's; the photo shows the
 * head about 0.7 m under the cornice, so the windows were too high: the same storeys are laid under the band, and the
 * plain band fills the rest. One band per building, so its fronts keep one set of floor lines.
 */

type Tri = { p: readonly (readonly number[])[] };
type WallEdge = { x0: number; y0: number; x1: number; y1: number; len: number; nx: number; ny: number };

/** Roof parts this far in front of the wall face count as its eaves (the slope's overhang is 0.3 m, a fascia sits on it). */
export const EAVES_REACH_M = 0.8;
/** The band never takes more than this off the facade, metres. */
export const EAVES_BAND_MAX_M = 1.2;
/** Bands shallower than this leave the grid alone (a lip at the wall top). */
export const EAVES_BAND_MIN_M = 0.05;
/** The deepest crown extra below the wall top, metres (kroonlijst consoles, facadeOrnaments.ts: t - 0.7). */
export const CROWN_DROP_M = 0.7;
/** Clear wall between a top head and the band's lowest edge, metres. */
export const HEAD_CLEAR_M = 0.05;
/** Styles whose walls draw the period crown extras (facadeExtras.ts / facadeOrnaments.ts group 'crown'). */
export const CROWN_STYLES: ReadonlySet<string> = new Set(['canal', 'c19', 'school']);

/**
 * The band to keep clear under the wall top, metres: the roof's eaves or the crown's depth, less the wall the cell
 * already paints over its top head ((1 - head) of a storey). `upperM` is the height of the storeys above the ground
 * storey, `storeys` their count; the band shortens them, so the clear wall is taken at the shortened storey.
 */
export function headBandM(eavesM: number, crown: boolean, headFrac: number, upperM: number, storeys: number): number {
  const need = (dropM: number) => {
    // band = drop + clear - (1 - head) * (upperM - band) / storeys, solved for band.
    const k = (1 - headFrac) / storeys;
    return Math.max(0, (dropM + HEAD_CLEAR_M - k * upperM) / (1 - k));
  };
  const band = Math.max(eavesM ? need(eavesM) : 0, crown ? need(CROWN_DROP_M) : 0);
  return band < EAVES_BAND_MIN_M ? 0 : Math.min(EAVES_BAND_MAX_M, band);
}

/**
 * How far below `top` the roof's parts in front of these walls reach, metres (0 when none do, or less than
 * EAVES_BAND_MIN_M). A part counts when a vertex lies in front of one of the walls (0 to EAVES_REACH_M out, within its
 * length) below the top.
 */
export function eavesBandM(roof: readonly Tri[], walls: readonly WallEdge[], top: number): number {
  let low = top;
  for (const e of walls) {
    const ux = (e.x1 - e.x0) / e.len, uy = (e.y1 - e.y0) / e.len;
    for (const t of roof) {
      // A part counts when it spans some of the wall's length (its corners may run past the wall's ends: a roof's
      // eave is as long as the roof) and has a corner in front of the wall, below the top.
      let a0 = Infinity, a1 = -Infinity, z = Infinity;
      for (const p of t.p) {
        const dx = p[0] - e.x0, dy = p[1] - e.y0, out = dx * e.nx + dy * e.ny, along = dx * ux + dy * uy;
        a0 = Math.min(a0, along); a1 = Math.max(a1, along);
        if (out >= -0.01 && out <= EAVES_REACH_M) z = Math.min(z, p[2]);
      }
      if (a1 > 0.01 && a0 < e.len - 0.01 && z < low) low = z;
    }
  }
  const band = top - low;
  return band < EAVES_BAND_MIN_M ? 0 : Math.min(EAVES_BAND_MAX_M, band);
}
