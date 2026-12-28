import type { StreetKnowledgeEntry } from './extracts';
import { language } from '../../i18n/index.ts';
import { sentencesUpTo } from './landmarkData';
import { describeRegisteredBridge, type BridgeRegisterFact } from '../bridgeRegister';
import { ledeSentences } from '../bridgeLedeRepair';
import { factKey, type FactChoice, type RotationState, type ToldSentence } from '../facts/factRotation.ts';

export type RouteKnowledgeType = 'street' | 'water' | 'bridge';
export type RouteKnowledgeIndex = Map<string, StreetKnowledgeEntry>;

const eligible = (entry: StreetKnowledgeEntry) => entry.wikipediaUrl || entry.wikipediaExtract || entry.nameOrigin || entry.nameOriginNl;

/** What a `bridges.json` feature contributes to its card. */
export interface BridgeKnowledgeSource {
  id?: string;
  name?: string;
  /** Official spelling for the card title; the entry stays keyed by `name`. */
  displayName?: string;
  wikipediaUrl?: string;
  wikipediaExtract?: string;
  wikipediaExtractLang?: string;
  wikipediaImageUrl?: string;
}

/** One published street-name origin (`street-name-origins.json`). */
export interface StreetNameOrigin {
  name: string;
  kind: 'street' | 'water' | 'bridge';
  en: string;
  /** The register's own Dutch sentence, printed when the interface is Dutch. */
  nl?: string;
  /** One sentence of at most 90 characters for under the street sign; without it `en` is shortened (streetStory.ts). */
  line?: string;
  lineNl?: string;
}

/** Join answer names to exact extract identities without merging street/water homonyms. */
/** What the card of a street, water or bridge is known by, also to its facts: a name alone has no extract id. */
export const routeCardId = (entry: { id?: string } | undefined, type: RouteKnowledgeType, key: string): string =>
  entry?.id || `${type}-knowledge:${key}`;

export function buildRouteKnowledgeIndex(
  legacy: readonly StreetKnowledgeEntry[],
  streets: readonly StreetKnowledgeEntry[],
  waters: readonly StreetKnowledgeEntry[],
  normalise: (name: string) => string,
  origins: readonly StreetNameOrigin[] = [],
  bridgeRegister: Readonly<Record<string, BridgeRegisterFact>> = {},
  bridges: readonly BridgeKnowledgeSource[] = [],
): RouteKnowledgeIndex {
  const index: RouteKnowledgeIndex = new Map();
  const add = (entry: StreetKnowledgeEntry, type: RouteKnowledgeType) => {
    index.set(`${type}:${normalise(entry.name)}`, { ...entry, type });
  };
  for (const entry of legacy) add(entry, entry.type === 'water' ? 'water' : 'street');
  // Exact extract records deliberately overwrite legacy summaries: their IDs
  // are what join to the reviewed fact catalog.
  for (const entry of streets) if (eligible(entry)) add(entry, 'street');
  for (const entry of waters) if (eligible(entry)) add(entry, 'water');
  // A bridge's English Wikipedia lede follows its origin on the card. The 116
  // routed decks added in October have no origin in the register for about a
  // third of them, and the lede is then the card. A Dutch lede is left out:
  // this is the English game.
  for (const bridge of bridges) {
    if (!bridge.name || !bridge.wikipediaExtract) continue;
    if (bridge.wikipediaExtractLang && bridge.wikipediaExtractLang !== 'en') continue;
    index.set(`bridge:${normalise(bridge.name)}`, {
      id: bridge.id, name: bridge.name, type: 'bridge',
      wikipediaExtract: bridge.wikipediaExtract,
      ...(bridge.wikipediaUrl ? { wikipediaUrl: bridge.wikipediaUrl } : {}),
      ...(bridge.wikipediaImageUrl ? { wikipediaImageUrl: bridge.wikipediaImageUrl } : {}),
    });
  }
  // Name origins cover ~4,900 streets against a few hundred with Wikipedia:
  // attach to an existing entry, or stand alone as the whole card. Bridges
  // get their own entries, for the card after a bridge is named.
  for (const origin of origins) {
    if (!origin.en) continue;
    const type: RouteKnowledgeType = origin.kind;
    const key = `${type}:${normalise(origin.name)}`;
    const existing = index.get(key);
    const more = {
      ...(origin.nl ? { nameOriginNl: origin.nl } : {}),
      ...(origin.line ? { nameLine: origin.line } : {}),
      ...(origin.lineNl ? { nameLineNl: origin.lineNl } : {}),
    };
    index.set(key, existing
      ? { ...existing, nameOrigin: origin.en, ...more }
      : { name: origin.name, type, nameOrigin: origin.en, ...more });
  }
  // The register describes 235 of 300 named bridges against 203 with an
  // origin, so a bridge card can stand on it alone.
  for (const [name, fact] of Object.entries(bridgeRegister)) {
    const structureFact = describeRegisteredBridge(fact);
    if (!structureFact) continue;
    const key = `bridge:${normalise(name)}`;
    const existing = index.get(key);
    index.set(key, existing ? { ...existing, structureFact } : { name, type: 'bridge', structureFact });
  }
  // The card is titled with the bridge's official spelling (Kattenbrug, not
  // OSM's "Katten brug"); it is still found by the name the question used.
  for (const bridge of bridges) {
    if (!bridge.name || !bridge.displayName) continue;
    const key = `bridge:${normalise(bridge.name)}`;
    const existing = index.get(key);
    if (existing) index.set(key, { ...existing, name: bridge.displayName });
  }
  return index;
}

// A name's initials and patronymics ("Hendrick Jacobsz. Staetsbrug",
// "Mr. J. J. van der Veldebrug") do not end a sentence: splitting there put
// "The Hendrick Jacobsz." alone on the card.
const sentencesOf = (text: string) => ledeSentences(text).map(part => part.trim()).filter(Boolean);

export const STREET_CARD_DETAIL_CHARS = 150;
export const STREET_CARD_LONG_CHARS = 280;

/**
 * The text of a street card. The name's origin leads: why a street is called
 * what it is, is the hook that makes the name stick, which is what the game
 * teaches. A Wikipedia lede, when there is one, follows in the long text.
 * A first sentence like "Legume." is too thin alone, so the short text takes
 * sentences until it is full.
 */
/** The origin sentence in the interface's language, English when no Dutch one exists. */
const originOf = (entry: Pick<StreetKnowledgeEntry, 'nameOrigin' | 'nameOriginNl'>): string | undefined =>
  language() === 'nl' && entry.nameOriginNl ? entry.nameOriginNl : entry.nameOrigin;

export function streetCardText(entry: Pick<StreetKnowledgeEntry, 'nameOrigin' | 'nameOriginNl' | 'wikipediaExtract' | 'structureFact'>): { detail: string; longDetail: string } {
  const fact = (entry.structureFact || '').trim();
  const text = structureLessCardText(entry);
  if (!fact) return text;
  // The register sentence is the bridge's own, so it is never the part cut:
  // the origin gives up room for it in the long text.
  if (!text.detail) return { detail: fact, longDetail: fact };
  const room = STREET_CARD_LONG_CHARS - fact.length - 1;
  const lead = sentencesUpTo(sentencesOf(`${originOf(entry) || ''} ${entry.wikipediaExtract || ''}`), room);
  return { detail: text.detail, longDetail: lead ? `${lead} ${fact}` : fact };
}

/** The rotated catalog text for a card (`factStore.factCardText`). */
export interface RotatedCardText {
  detail: string;
  longDetail: string;
  factTexts: string[];
  factKind: string;
}

/**
 * A street/water/bridge card when the reviewed fact catalog also has trivia
 * for the same feature. The rotated fact takes the encyclopedia lede's place
 * and nothing else: the name origin still leads and a bridge's register
 * sentence still closes the long text. Before this, the rotation replaced the
 * whole card, so from 565cefb13 (bridge ledes indexed under their extract
 * ids, which join to the catalog) the Blauwbrug card lost its register line.
 * An entry with neither an origin nor a register sentence is the catalog's
 * card as before.
 */
export function streetCardWithRotatedFact(
  entry: Pick<StreetKnowledgeEntry, 'nameOrigin' | 'nameOriginNl' | 'wikipediaExtract' | 'structureFact'>,
  rotated: RotatedCardText,
): RotatedCardText {
  const origin = (originOf(entry) || '').trim();
  const fact = (entry.structureFact || '').trim();
  if (!origin && !fact) return rotated;
  const text = streetCardText({ ...entry, wikipediaExtract: rotated.longDetail });
  return {
    detail: origin ? text.detail : rotated.detail,
    longDetail: text.longDetail,
    factTexts: [origin, ...rotated.factTexts, fact].filter(Boolean),
    factKind: rotated.factKind,
  };
}

/**
 * A street or bridge card whose name is explained AND whose place has stories.
 *
 * The origin used to lead every time, and the story followed only in the long
 * text, if it still fitted: the Berlagebrug said who Berlage was on every
 * visit (1,140 of the city's 1,273 streets, waters and bridges with stories,
 * 26 Dec 2026). The origin now takes a turn like any story: first of all,
 * because it makes the name stick, and again once every story has been told
 * more recently than the origin was.
 *
 * A story about the person the street is named after explains the name too, and
 * better than the register's record of offices ("man of letters, one of the
 * leading figures of the 'Réveil'"): those come first, the origin after them.
 * So does any story its editor found better than the name's line (`beforeName`).
 */
export function originTurn(
  noticeId: string,
  entry: Pick<StreetKnowledgeEntry, 'nameOrigin'>,
  rotation: RotationState,
  story: FactChoice,
): ToldSentence | null {
  const text = (entry.nameOrigin || '').trim();
  if (!text) return null;
  const key = factKey(noticeId, { text });
  const toldAt = rotation.history[key];
  // A ranked story was compared with the name's line; for the others, one about the namesake goes first.
  const first = story.fact.rank === undefined ? story.fact.namesake : story.fact.beforeName;
  const due = toldAt === undefined ? !first || story.repeat : (story.repeat && toldAt < rotation.history[story.key]);
  return due ? { key, fact: { kind: 'naming' } } : null;
}

/**
 * The same card on a story's turn. The story comes before the article's opening
 * line: the card shows about four lines, and the opening ("A bascule bridge
 * designed by…") pushed the story behind "Read more". The register line
 * follows; the origin waits in the opened card, where it is its own paragraph.
 */
export function streetCardLedByStory(
  entry: Pick<StreetKnowledgeEntry, 'nameOrigin' | 'nameOriginNl' | 'structureFact'>,
  story: string,
  rotated: RotatedCardText,
): RotatedCardText {
  const origin = (originOf(entry) || '').trim();
  const fact = (entry.structureFact || '').trim();
  return {
    detail: story,
    longDetail: [story, fact].filter(Boolean).join(' '),
    factTexts: [story, ...rotated.factTexts.filter(text => text !== story), origin, fact].filter(Boolean),
    factKind: rotated.factKind,
  };
}

function structureLessCardText(entry: Pick<StreetKnowledgeEntry, 'nameOrigin' | 'nameOriginNl' | 'wikipediaExtract'>): { detail: string; longDetail: string } {
  const origin = sentencesOf(originOf(entry) || '');
  const extract = sentencesOf(entry.wikipediaExtract || '');
  if (!origin.length) {
    return { detail: sentencesUpTo(extract.slice(0, 1), STREET_CARD_DETAIL_CHARS), longDetail: sentencesUpTo(extract.slice(0, 3), STREET_CARD_LONG_CHARS) };
  }
  return {
    detail: sentencesUpTo(origin, STREET_CARD_DETAIL_CHARS),
    longDetail: sentencesUpTo([...origin, ...extract], STREET_CARD_LONG_CHARS),
  };
}

export function routeKnowledgeFor(
  index: RouteKnowledgeIndex,
  name: string,
  type: RouteKnowledgeType,
  normalise: (name: string) => string,
): StreetKnowledgeEntry | undefined {
  const key = normalise(name);
  // A bridge is only ever explained as a bridge; a street and the canal it
  // replaced share a story.
  if (type === 'bridge') return index.get(`bridge:${key}`);
  return index.get(`${type}:${key}`)
    || index.get(`${type === 'street' ? 'water' : 'street'}:${key}`);
}

export interface StreetKnowledgeOfferInput {
  /** Wikipedia URL or extract — otherwise there is nothing to put on the card. */
  hasExtract: boolean;
  /** Once per named street per drive, same idea as `_seenLandmarks`. */
  alreadyShownThisDrive: boolean;
  /** The card names the street; it must not sit next to an unanswered quiz. */
  quizOpen: boolean;
  /** Neighborhood and landmark cards keep the bottom band; do not stack. */
  landmarkCardOpen: boolean;
  /** After a quiz answer the encyclopedia may replace whatever card is up. */
  replaceOpenCard?: boolean;
}

/**
 * Encyclopedia on a named street is allowed after a quiz answer, or when a
 * known name is adopted silently. Novel streets stay quiet until answered —
 * the card would otherwise reveal the name under question.
 */
export function shouldOfferStreetKnowledge(input: StreetKnowledgeOfferInput): boolean {
  if (!input.hasExtract || input.alreadyShownThisDrive) return false;
  if (input.quizOpen) return false;
  if (input.landmarkCardOpen && !input.replaceOpenCard) return false;
  return true;
}

/**
 * What is known of a name besides why it is called that, or undefined. The quay often has only its name's origin while
 * the canal beside it has the article (Prinsengracht).
 */
export function beyondOrigin(
  index: RouteKnowledgeIndex,
  name: string,
  type: RouteKnowledgeType,
  normalise: (name: string) => string,
  hasStories: (id: string) => boolean = () => false,
): StreetKnowledgeEntry | undefined {
  const types: RouteKnowledgeType[] = type === 'bridge' ? ['bridge'] : type === 'street' ? ['street', 'water'] : ['water', 'street'];
  const key = normalise(name);
  for (const kind of types) {
    const known = index.get(`${kind}:${key}`), id = routeCardId(known, kind, key);
    // Stories are kept under the card's id, also where the extract gives the name none.
    if (known && (known.wikipediaExtract || known.structureFact || hasStories(id))) return { ...known, id, nameOrigin: undefined, nameOriginNl: undefined };
  }
  return undefined;
}
