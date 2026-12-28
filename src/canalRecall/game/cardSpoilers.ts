// Landmark cards must not say the street under question.
//
// The map labels were screened (presentationRuntime `spoils`), but the bottom
// trivia card was not: during a silent pass (a budget-declined question whose
// name is withheld until the rider leaves the street) and while a street is
// settling as the next question, `canShowTeachingCard` lets a drive-by card
// open, and its title or lede could name that street (design review
// 2026-12-17: a card titled "Spuistraat …" while the Spuistraat was the
// withheld answer). Everything here is pure; landmarkRuntime.ts applies it.

import { mapLabelSpoils, maskSpoiledName } from '../orientationPois';
import { withheldNames } from '../ownMap/labelPolicy';

export interface CardSpoilerSource {
  quizPromptName?: string | null;
  quizCandidateName?: string | null;
  quizWithheldNames?: readonly string[] | null;
  landmarkApproachWithheld?: readonly string[] | null;
  /** silentPass.ts SilentPassState; some host views type it loosely. */
  _silentPass?: unknown;
}

/** Every name a card may not say right now: the asked street, the one
 *  settling as the next question, a silent pass's street, and a landmark
 *  question's choices (withheldNames). */
export function cardWithheldNames(game: CardSpoilerSource): string[] {
  const names = [
    game.quizPromptName || '',
    game.quizCandidateName || '',
    silentPassName(game._silentPass),
    ...withheldNames(game),
  ].filter(Boolean);
  return [...new Set(names)];
}

function silentPassName(state: unknown): string {
  const name = (state as { name?: unknown } | null | undefined)?.name;
  return typeof name === 'string' ? name : '';
}

/** True when the text says any withheld name, in any form mapLabelSpoils
 *  knows (case, compound, stem). */
export function textSpoils(text: string | null | undefined, names: readonly string[]): boolean {
  if (!text) return false;
  return names.some(name => mapLabelSpoils(text, text, name));
}

export interface CardText {
  name?: string;
  detail?: string;
  longDetail?: string;
}

/** True when the card's title says a withheld name: a drive-by card is not
 *  opened for it at all, since a masked title teaches nothing. */
export function cardTitleSpoils(card: CardText, names: readonly string[]): boolean {
  return names.length > 0 && textSpoils(card.name, names);
}

/** The card with every withheld name masked ("…") in its title and body.
 *  Returns the same object when nothing needed masking. */
export function screenCardText<T extends CardText>(card: T, names: readonly string[]): T {
  if (!names.length) return card;
  const mask = (text: string | undefined, fallback: string): string | undefined =>
    text && textSpoils(text, names) ? maskSpoiledName(text, names, fallback) : text;
  const name = mask(card.name, '? ? ?');
  const detail = mask(card.detail, '');
  const longDetail = mask(card.longDetail, '');
  if (name === card.name && detail === card.detail && longDetail === card.longDetail) return card;
  return { ...card, name, detail, longDetail };
}
