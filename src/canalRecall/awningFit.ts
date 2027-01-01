// How a shop's awning hangs: nobody walks into it. The city asks 2.2 m clear under a sun screen, its hanging drop included
// (David 2026-12-25, Willem de Zwijgerlaan; ride note Café Pollux 2026-12-23: a cloth across the top half of the door).
// The front hung every awning 0.55 m down from its board, so on a low shop the cloth ended at 1.4 to 1.9 m.

/** Clear height under the cloth's lowest edge, metres. */
export const AWNING_CLEAR_M = 2.2;
/** Flatter and with a shorter drop than this no awning is hung out: it is rolled up in its case. */
const LEAST = { dropM: 0.2, valanceM: 0.1 } as const;
export const AWNING_CASE = { heightM: 0.15, outM: 0.2, lipM: 0.09 } as const;

export interface AwningHang { dropM: number; valanceM: number }

/** The drop and hanging edge that keep a cloth fixed `attachM` over the pavement clear of heads; null: roll it up. */
export function hangAwning(attachM: number, dropM: number, valanceM: number): AwningHang | null {
  const room = attachM - AWNING_CLEAR_M;
  if (dropM + valanceM <= room) return { dropM, valanceM };
  if (room < LEAST.dropM + LEAST.valanceM - 1e-9) return null;
  // The slope flattens and the drop shortens together.
  const k = (room - LEAST.dropM - LEAST.valanceM) / (dropM + valanceM - LEAST.dropM - LEAST.valanceM);
  return { dropM: LEAST.dropM + k * (dropM - LEAST.dropM), valanceM: LEAST.valanceM + k * (valanceM - LEAST.valanceM) };
}

/** One awning as drawn, for the city-wide count (scripts/awnings/census.ts). `footM`: its lowest edge over the pavement, `attachM`: where it is fixed. */
export interface AwningRec { seed: string; template: string; kind: 'photo' | 'markies' | 'slope' | 'opening'; footM: number; attachM: number; rolled: boolean }
export const awningProbe: { sink?: (r: AwningRec) => void } = {};
