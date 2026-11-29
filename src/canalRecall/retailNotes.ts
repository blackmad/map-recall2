// Fixes from David's retail ride notes of 2026-11-27 (build eb7e2b0; lane retail-categories-20261128). One flag for
// them all: `?retailNotes=0` (RETAIL_NOTES=0 in Node) draws as before. Each fix names its note and its regression pand.
//
// e285e8bf "is this corner part of H&B as well?" (Holland & Barrett, Ferdinand Bolstraat 85, pand 0363100012236698): a
//   pand with a template front draws the template on one street wall; its other shop cells (the side street's wall, the
//   front beyond the template's span) kept the business's hashed sign colour as their fascia band (purple), so the
//   corner read as a second, empty shop. They now take the template's own board colour: one shop round the corner.
export const RETAIL_NOTES_DEFAULT = true;
export function retailNotesEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]retailNotes=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? RETAIL_NOTES_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page, worker (engine/workerPool.ts forwards it) or process; a test sets `__canalRecallRetailNotes`. */
export function retailNotesOn(): boolean {
  const g = globalThis as { __canalRecallRetailNotes?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallRetailNotes === 'boolean') return g.__canalRecallRetailNotes;
  return (cached ??= retailNotesEnabled(g.location?.search ?? null, g.process?.env?.RETAIL_NOTES ?? null));
}

/** The board colour a template front draws (retailFront.ts: a chain's fascia, else a measured paint where no logo
 *  covers the board, else the template's), for the pand's other shop cells. */
export function frontBoardHex(front: { chainFascia?: string; paint?: string; hasLogo: boolean; lookFascia: string }): string {
  if (front.chainFascia) return front.chainFascia;
  if (front.paint && !front.hasLogo) return front.paint;
  return front.lookFascia;
}

