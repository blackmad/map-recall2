/** The post-war housing strata of the 1945-2004 front survey (sample.ts). */
export type Stratum = 'flat-1945' | 'flat-1955' | 'flat-1965' | 'flat-1975' | 'flat-1985' | 'row-1945' | 'row-1965' | 'row-1985';
export type StratumInput = { year: number | null; heightM: number; areaM2: number };
/** A block of flats, or a low row of family houses; null for sheds and other years. */
export function stratumOf(b: StratumInput): Stratum | null {
  if (b.year === null || b.year < 1945 || b.year >= 2005 || b.areaM2 < 30 || b.heightM < 5) return null;
  if (b.heightM < 9 && b.areaM2 < 150) return b.year < 1965 ? 'row-1945' : b.year < 1985 ? 'row-1965' : 'row-1985';
  if (b.heightM < 9) return null;
  return b.year < 1955 ? 'flat-1945' : b.year < 1965 ? 'flat-1955' : b.year < 1975 ? 'flat-1965' : b.year < 1985 ? 'flat-1975' : 'flat-1985';
}
