/**
 * Glazing bars from the panes counted on a photo (`FrontIntent.panes`, [across, rows]; 25 December 2026). The word in `windows`
 * only says "small panes", and drew twelve heavy ones on houses that have four or six.
 *
 * Bars are 3 cm, as measured on 239 photographed houses. Two rows are a top light over tall panes (the rail at 0.72 of the
 * height); three rows and more are equal, with the sliding sash's heavier meeting rail at half height where a bar falls there.
 */
export const PANE_BAR_M = .03;
export const MEETING_RAIL_M = .06;
const TOPLIGHT = .72;
export type CountedBars = {verticalBars?: number[]; horizontalBars?: number[]; horizontalBarWidthsM?: number[]; mullionWidthM: number};

export function countedBars(across: number, rows: number): CountedBars {
  const verticalBars = Array.from({length: across - 1}, (_, i) => (i + 1) / across);
  const horizontalBars = rows === 2 ? [TOPLIGHT] : Array.from({length: rows - 1}, (_, i) => (i + 1) / rows);
  return {mullionWidthM: PANE_BAR_M, ...(verticalBars.length ? {verticalBars} : {}),
    ...(horizontalBars.length ? {horizontalBars, horizontalBarWidthsM: horizontalBars.map(y => rows === 2 || y === .5 ? MEETING_RAIL_M : PANE_BAR_M)} : {})};
}
