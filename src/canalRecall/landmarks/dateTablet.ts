/**
 * A date stone (jaartalsteen / jaartalband): a stone tablet set in a front with a year cut into it, as a banner with
 * pointed or swallow-tailed ends or a plain oblong, the figures centred on it.
 *
 * Why (2026-12-12, lane mon-geldersekade-20261212): Kromme Waal 33 (rijksmonument 6209, "1745") carries a white
 * banner-shaped date stone between its top windows, and Kromme Waal 20 (rijksmonument 6215, "1682") a band reading
 * MDCLXXXII over its door column (across-water panorama TMX7316010203-001981_pano_0000_000522, quay panoramas
 * recording_2025-06-30_05-16-46_01930 and _01947). The kit could only set a plain slab there (Geldersekade 7's two
 * date bands, 2026-12-12), which reads as a blank block, not as a dated stone. Pure layout, no three.js: the tablet's
 * outline and the size and place of a 5 x 7 cell glyph grid (the pixel font of `letters` in
 * scripts/landmarks/nearbar-kit.ts); nothing changes for a model that does not call it.
 *
 * Coordinates: t across the tablet, 0 at its centre line (negative to the viewer's left); y up from the tablet's foot.
 */
export interface DateTabletOptions {
  /** The figures: digits, capitals (Roman numerals) and spaces. */
  text: string;
  /** Overall width and height (m). */
  width: number;
  height: number;
  /** 'point' (default): a banner whose ends come to a point; 'swallow': ends notched in; 'square': an oblong. */
  ends?: 'point' | 'swallow' | 'square';
  /** How far the point or notch runs in from each end (m); default a third of the height. */
  point?: number;
  /** Clear margin round the figures inside the tablet (m); default 12 % of the height. */
  margin?: number;
}

export interface DateTabletLayout {
  /** the tablet's face, counter-clockwise from its lower left, centred on t = 0 */
  outline: [number, number][];
  /** the glyph grid: cell width `px` and height `pxY` (m), the figures centred on t = 0 with their foot at `y0` */
  glyph: {px: number; pxY: number; y0: number; width: number};
}

const CELLS_X = 6;
const CELLS_Y = 7;
const r6 = (v: number) => Math.round(v * 1e6) / 1e6 + 0;

/** The outline of a date tablet and the glyph grid that fits its figures inside it. */
export function dateTabletLayout(o: DateTabletOptions): DateTabletLayout {
  const {text, width: w, height: h} = o;
  if (!/^[0-9A-Z ]+$/.test(text) || !text.trim()) throw Error('dateTabletLayout: figures are digits, capitals and spaces');
  if (!(w > 0) || !(h > 0)) throw Error('dateTabletLayout: positive width and height');
  const ends = o.ends ?? 'point', p = ends === 'square' ? 0 : o.point ?? h / 3, m = o.margin ?? h * 0.12;
  if (!(p >= 0) || 2 * p >= w) throw Error('dateTabletLayout: the ends meet; shorten the point or widen the tablet');
  if (!(m >= 0) || 2 * m >= h) throw Error('dateTabletLayout: the margin leaves no room for the figures');
  const W = w / 2;
  const outline: [number, number][] = ends === 'square'
    ? [[-W, 0], [W, 0], [W, h], [-W, h]]
    : ends === 'point'
      ? [[-W + p, 0], [W - p, 0], [W, h / 2], [W - p, h], [-W + p, h], [-W, h / 2]]
      : [[-W, 0], [W, 0], [W - p, h / 2], [W, h], [-W, h], [-W + p, h / 2]];
  // the figures sit in the oblong between the ends' inner points, less the margin; cells square unless the height is short
  const n = [...text].length, room = w - 2 * p - 2 * m, cellsW = n * CELLS_X - 1;
  if (!(room > 0)) throw Error('dateTabletLayout: no room for the figures between the ends');
  const pxY = (h - 2 * m) / CELLS_Y, px = Math.min(pxY, room / cellsW);
  return {
    outline: outline.map(([t, y]) => [r6(t), r6(y)] as [number, number]),
    glyph: {px: r6(px), pxY: r6(pxY), y0: r6((h - CELLS_Y * pxY) / 2), width: r6(cellsW * px)},
  };
}
