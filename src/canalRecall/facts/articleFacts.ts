// Facts for a building that is on no landmark list but has its own article.
//
// Such a building is known by its register number, and one article may cover
// several of them (the four towers of De Kandelaar), so its facts are found by
// the article they were read from. That also joins a building to the landmark
// inside it when both have the same article.

import { ledeSentences } from '../bridgeLedeRepair.ts';
import { similarity } from './factQuality.ts';
import type { FactCardText, FactIndex } from './factStore.ts';

/** One spelling per article: `De_Bazel`, `De%20Bazel` and a `#section` are the same page. */
export function articleKey(url: string | undefined): string {
  const match = /^https?:\/\/(\w+)\.(?:m\.)?wikipedia\.org\/wiki\/([^#?]+)/.exec(url ?? '');
  if (!match) return '';
  let title = match[2];
  try { title = decodeURIComponent(title); } catch { /* a stray % in the title: keep it as written */ }
  return `${match[1]}:${title.replace(/_/g, ' ').trim()}`;
}

const articleIndexes = new WeakMap<FactIndex, Map<string, string>>();

/** The feature whose facts were read from this article, or '' when there is none. */
export function factIdForArticle(index: FactIndex, url: string | undefined): string {
  const wanted = articleKey(url);
  if (!wanted) return '';
  let byArticle = articleIndexes.get(index);
  if (!byArticle) {
    byArticle = new Map();
    for (const [id, entry] of index) for (const fact of entry.facts) {
      const key = articleKey(fact.sourceUrl);
      if (key && !byArticle.has(key)) byArticle.set(key, id);
    }
    articleIndexes.set(index, byArticle);
  }
  return byArticle.get(wanted) ?? '';
}

interface ArticleCardText { detail?: string; longDetail?: string; factTexts?: string[] }

/**
 * A building's card with its facts in place of the article's first lines.
 * What followed those lines stays: the register's year and architect, and the
 * places inside the building.
 */
export function withArticleFacts<T extends ArticleCardText>(card: T, facts: FactCardText): T & FactCardText {
  const lede = card.detail ?? '';
  const rest = lede && card.longDetail?.startsWith(lede) ? card.longDetail.slice(lede.length).trim() : '';
  const factTexts = card.factTexts?.length
    ? [...facts.factTexts, ...card.factTexts.filter((text) => text !== lede)]
    : [...facts.factTexts, ...(rest ? [rest] : [])];
  return { ...card, ...facts, longDetail: [facts.longDetail, rest].filter(Boolean).join('\n\n'), factTexts };
}

/** Above this a sentence of the description tells what a fact already told. */
const SAME_STORY = 0.6;

/** A hand-made building's facts, then its own description. That stays whole, as
 *  its sentences lean on each other, unless the facts already told all of it. */
export function withOwnDescription(facts: FactCardText, description: string | undefined): FactCardText {
  const adds = ledeSentences(description ?? '').some((sentence) => !facts.factTexts.some((told) => similarity(told, sentence) >= SAME_STORY));
  if (!adds || !description) return facts;
  return { ...facts, longDetail: `${facts.longDetail}\n\n${description}`, factTexts: [...facts.factTexts, description] };
}
