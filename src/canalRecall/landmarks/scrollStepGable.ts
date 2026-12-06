/**
 * Dutch Renaissance revival gable ornament on a stepped gable: an S-scroll (klauwstuk) filling the notch of every step and a
 * pinnacle (obelisk or ball finial) on the outer corner of every tread, laid out on a steppedGable.ts layout.
 *
 * Why (2026-12-06, landmarks-east, Hotel Arena, 's-Gravesandestraat 51, the former Sint Elisabeth Gesticht, 1886-90): the two
 * pavilions on the Mauritskade end in tall gables of three tiers whose steps are not bare treads but carry sandstone scrolls
 * rising from each tread to the tier above, with obelisk pinnacles standing on the shoulders (2021-12-22 panoramas
 * TMX7316010203-002330_pano_0000_000049 and _000052; the 1912 photograph by Bleijs on Commons). steppedGable.ts lays out the
 * tiers and copings and canal-front-kit.ts has the S-scroll plate, but nothing said where on a stepped gable the scrolls and
 * pinnacles go, so builders placed them by hand per gable. The same motif crowns most 1880-1910 neo-Renaissance fronts in
 * Amsterdam (Cuypers' and Salm's schools, banks, the Rijksmuseum's pavilions).
 *
 * Pure layout, no three.js; nothing changes for models that do not call it. Coordinates: the steppedGable layout's, t across
 * the gable with 0 on its centre line, y up.
 */
import type {SteppedGableLayout} from './steppedGable';

/** One scroll: from its foot (footT, footY) on the outer end of a tread, rising by h and running `w` towards the centre line. */
export interface GableScroll {side: -1 | 1; footT: number; footY: number; w: number; h: number; th: number; step: number}
/** One pinnacle standing at (t, y) on a tread's outer corner. */
export interface GablePinnacle {t: number; y: number; step: number; side: -1 | 1}

export interface ScrollStepGableOptions {
  /** Share of the step's rise the scroll climbs (0-1, default 0.85). */
  fill?: number;
  /** Band thickness of the scroll as a share of the step's run (default 0.45), never more than `maxBand` m. */
  band?: number;
  maxBand?: number;
  /** Pinnacles stand this far in from the tread's outer end (m, default 0.2). */
  pinnacleInset?: number;
}

export function scrollStepGable(g: SteppedGableLayout, o: ScrollStepGableOptions = {}): {scrolls: GableScroll[]; pinnacles: GablePinnacle[]} {
  const fill = o.fill ?? 0.85, band = o.band ?? 0.45, maxBand = o.maxBand ?? 0.5, inset = o.pinnacleInset ?? 0.2;
  if (!(fill > 0 && fill <= 1)) throw Error('scrollStepGable: fill must be in (0, 1]');
  if (!(band > 0 && maxBand > 0 && inset >= 0)) throw Error('scrollStepGable: positive band and non-negative inset required');
  const scrolls: GableScroll[] = [], pinnacles: GablePinnacle[] = [];
  for (let k = 0; k + 1 < g.tiers.length; k++) {
    const lo = g.tiers[k], hi = g.tiers[k + 1];
    const run = lo.t1 - hi.t1, rise = hi.y1 - hi.y0;
    if (!(run > 0)) throw Error('scrollStepGable: each tier must be narrower than the one below');
    const th = Math.min(maxBand, run * band);
    for (const side of [-1, 1] as const) {
      // the foot sits on the tread just inside its outer end, so the scroll's band stays over the tier below
      const footT = side * (lo.t1 - th / 2);
      scrolls.push({side, footT, footY: lo.y1, w: run - th / 2, h: rise * fill, th, step: k});
      pinnacles.push({t: side * (lo.t1 - inset), y: lo.y1, step: k, side});
    }
  }
  return {scrolls, pinnacles};
}
