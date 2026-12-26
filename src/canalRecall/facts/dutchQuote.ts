// The Dutch half of a fact: its article's own sentence, cut like any card text.

import { openingSentence } from './factStore.ts';

/** A quote that begins mid-sentence cannot stand on its own on a card. */
function startsCleanly(quote: string): boolean {
  const first = quote.trim().match(/\p{L}/u);
  if (!first) return false;
  return first[0] === first[0].toLocaleUpperCase();
}

/** The article's own sentence(s), capped like any other card text. */
export function dutchSentence(quote: string): string | undefined {
  const cleaned = quote.replace(/\s+/g, ' ').trim();
  if (!cleaned || !startsCleanly(cleaned)) return undefined;
  // Stone inscriptions and bare lists of street names quote badly on a card.
  const letters = cleaned.replace(/[^\p{L}]/gu, '');
  if (letters && letters === letters.toLocaleUpperCase()) return undefined;
  if ((cleaned.match(/ - /g) || []).length >= 3) return undefined;
  let sentence = openingSentence(cleaned, 240);
  if (sentence.length < 30) return undefined;
  // The quote may end on a word or a closing quotation mark rather than a stop.
  if (!/[.!?…]$/.test(sentence)) sentence = `${sentence.replace(/["'”’)\]]+$/, '')}.`;
  return sentence;
}
