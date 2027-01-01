/**
 * Pieces of a registered outline that aerial or street photos show were taken down, or never stood in any photo: no model should draw a wall there, so
 * check:missing-fronts leaves out exactly that piece. Each has its dates and evidence, and covers one spot: another hole
 * in the same building, or a longer one, still fails. Pure: the check and the tests read it.
 */
export interface GoneFront {
  id: string; pand: string; at: readonly [lng: number, lat: number]; widthM: number;
  /** Photo years: the last with the part standing (left out when no aerial photo, 2016 on, shows it), and those without it. */
  stoodIn?: number; goneIn: readonly number[]; why: string;
}
/** How far the open piece may lie from the recorded spot, and how much longer it may be, m. */
export const GONE = {offM: 1.5, longerM: 0.5} as const;

export function goneFront(p: {id: string; pand: string; at: readonly [number, number]; widthM: number}, gone: readonly GoneFront[]): GoneFront | undefined {
  return gone.find(g => g.id === p.id && p.pand.endsWith(g.pand) && p.widthM <= g.widthM + GONE.longerM
    && Math.hypot((p.at[0] - g.at[0]) * 111_320 * Math.cos(g.at[1] * Math.PI / 180), (p.at[1] - g.at[1]) * 110_574) <= GONE.offM);
}
