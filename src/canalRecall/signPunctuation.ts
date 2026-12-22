/**
 * Putting back the '&' and apostrophe that signWord dropped before 2026-12-22 (MAMAS TAPAS, FRODA S), for words already
 * staged in the shop extract (scripts/retail-ground/sign-punctuation.ts).
 */
import { signWord, signPunctOn } from './retailTemplates.js';

/** A named place with an '&' in its name. */
export interface Place { name: string; at: [number, number] }
/** A place names a row this close to its point (m). */
export const AMP_NEAR_M = 40;

/** A lone S after a word is a dropped possessive: CAREL S CAFETARIA -> CAREL'S CAFETARIA, FRODA S -> FRODA'S. */
/** Names whose lone S is a stylised letter on the sign, not a possessive: they join it (shopExtractStage.ts joinWords;
 *  note 62dfcbce, "Balanz~S"). */
export const STYLISED_S = new Set(['BALANZ']);
export const possessive = (word: string): string => word.replace(/(\b[A-Z0-9]{2,}) S(?= |$)/g, (m, w: string) => (STYLISED_S.has(w) ? m : `${w}'S`));

const g = globalThis as { __canalRecallSignPunct?: boolean };
/** The sign word a name had before (both marks dropped) and has now. */
function oldAndNew(name: string): [string, string] {
  const was = g.__canalRecallSignPunct;
  try {
    g.__canalRecallSignPunct = false; const old = signWord(name);
    g.__canalRecallSignPunct = true; const now = signWord(name);
    return [old, now];
  } finally { if (was === undefined) delete g.__canalRecallSignPunct; else g.__canalRecallSignPunct = was; }
}

/** A word fixer: a word at `at` that is the old sign word of a place within AMP_NEAR_M gets that place's new word.
 *  Only the '&' is taken from the place; the word's own apostrophes stay. */
export function ampersandWords(places: ReadonlyArray<Place>): (word: string, at: [number, number]) => string {
  const byOld = new Map<string, Array<{ at: [number, number]; now: string }>>();
  for (const p of places) {
    const [old, now] = oldAndNew(p.name);
    if (!old || old === now || !now.includes('&') || now.replace(/&/g, ' ').replace(/'/g, ' ').replace(/\s+/g, ' ').trim() !== old) continue;
    (byOld.get(old) ?? byOld.set(old, []).get(old)!).push({ at: p.at, now: now.replace(/'/g, ' ').replace(/\s+/g, ' ') });
  }
  return (word, at) => {
    const key = word.replace(/'/g, ' ').replace(/\s+/g, ' ');
    const hit = byOld.get(key)?.find(c => Math.hypot((c.at[0] - at[0]) * 67967, (c.at[1] - at[1]) * 111320) <= AMP_NEAR_M);
    if (!hit) return word;
    // Re-apply the word's apostrophes to the new form (the word was already given them by possessive()).
    return signPunctOn() ? possessive(hit.now) : word;
  };
}
