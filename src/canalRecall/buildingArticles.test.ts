import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NOTHING_KNOWN } from './buildingFacts';
import {
  ARTICLE_EXTRACT_CHARS,
  BUILDING_ARTICLE_VERSION,
  articleCard,
  clipExtract,
  isBuildingClass,
  parseWikipediaTag,
  pickArticle,
  registerLineUnderArticle,
  type ArticleCandidate,
  type BuildingArticle,
} from './buildingArticles';

test('exported constants match their comments', () => {
  // "Longest lede a card shows" / tile format version.
  assert.equal(ARTICLE_EXTRACT_CHARS, 360);
  assert.equal(BUILDING_ARTICLE_VERSION, 1);
});

test('isBuildingClass: a class label saying "building" passes', () => {
  assert.equal(isBuildingClass(['office building']), true); // 'office' and 'build' both match
  assert.equal(isBuildingClass(['church']), true);
  assert.equal(isBuildingClass(['windmill']), true);
  assert.equal(isBuildingClass(['CHURCH']), true); // the regex is case-insensitive
  assert.equal(isBuildingClass(['museum', 'tourist attraction']), true); // any one class is enough
});

test('isBuildingClass: no building class, or an excluded one, fails', () => {
  assert.equal(isBuildingClass([]), false); // joined '' matches nothing
  assert.equal(isBuildingClass(['residential street']), false); // 'street' is excluded, no building word
  assert.equal(isBuildingClass(['canal']), false);
  assert.equal(isBuildingClass(['event']), false);
  // A building word plus an excluded word: excluded wins.
  assert.equal(isBuildingClass(['destroyed church']), false);
  assert.equal(isBuildingClass(['former factory']), false);
  assert.equal(isBuildingClass(['building', 'demolished building']), false);
  // 'club' matches the building regex but EXCLUDED_CLASS_RE has 'club$'.
  assert.equal(isBuildingClass(['football club']), false);
  // More excluded entries winning over a building word in the same list.
  assert.equal(isBuildingClass(['park building']), false); // 'park\b'
  assert.equal(isBuildingClass(['team hall']), false); // 'team' + 'hall'
  assert.equal(isBuildingClass(['bridge building']), false); // 'bridge'
  // The building regex matches substrings, so 'workshop' counts via 'shop'.
  assert.equal(isBuildingClass(['workshop']), true);
});

test('pickArticle: empty in, null out; one candidate comes back', () => {
  assert.equal(pickArticle([]), null);
  const only: ArticleCandidate = { how: 'point', sitelinks: 3, hasEnglish: false };
  assert.equal(pickArticle([only]), only);
});

test('pickArticle: the mapper\'s own tag beats a better-known point item', () => {
  // rank = (osm-tag ? 1000 : 0) + sitelinks*2 + hasEnglish: 1004 vs 201.
  const tagged: ArticleCandidate = { how: 'osm-tag', sitelinks: 2, hasEnglish: false };
  const point: ArticleCandidate = { how: 'point', sitelinks: 100, hasEnglish: true };
  assert.equal(pickArticle([point, tagged]), tagged);
  assert.equal(pickArticle([tagged, point]), tagged);
});

test('pickArticle: among the same kind, sitelinks then English decide; exact ties keep the first', () => {
  // 20*2=40 beats 10*2=20.
  const many: ArticleCandidate = { how: 'point', sitelinks: 20, hasEnglish: false };
  const few: ArticleCandidate = { how: 'point', sitelinks: 10, hasEnglish: true }; // 21
  assert.equal(pickArticle([few, many]), many);
  // Equal sitelinks: the English one wins by +1 (11 vs 10).
  const en: ArticleCandidate = { how: 'point', sitelinks: 5, hasEnglish: true };
  const nl: ArticleCandidate = { how: 'point', sitelinks: 5, hasEnglish: false };
  assert.equal(pickArticle([nl, en]), en);
  // Identical ranks: strict > keeps the first candidate.
  const a: ArticleCandidate = { how: 'point', sitelinks: 5, hasEnglish: true };
  const b: ArticleCandidate = { how: 'point', sitelinks: 5, hasEnglish: true };
  assert.equal(pickArticle([a, b]), a);
});

test('pickArticle: rank arithmetic at the exact boundaries', () => {
  // rank = (osm-tag ? 1000 : 0) + sitelinks*2 + (hasEnglish ? 1 : 0).
  const bareTag: ArticleCandidate = { how: 'osm-tag', sitelinks: 0, hasEnglish: false };
  // 600*2+1 = 1201 outranks the bare osm-tag's 1000.
  const richPoint: ArticleCandidate = { how: 'point', sitelinks: 600, hasEnglish: true };
  assert.equal(pickArticle([bareTag, richPoint]), richPoint);
  // Exact tie at 1000 (500*2): strict > keeps the first candidate.
  const halfThousand: ArticleCandidate = { how: 'point', sitelinks: 500, hasEnglish: false };
  assert.equal(pickArticle([bareTag, halfThousand]), bareTag);
  // sitelinks*2 dominates the English +1: 2*2=4 beats 1*2+1=3.
  const twoLinks: ArticleCandidate = { how: 'point', sitelinks: 2, hasEnglish: false };
  const oneLinkEn: ArticleCandidate = { how: 'point', sitelinks: 1, hasEnglish: true };
  assert.equal(pickArticle([twoLinks, oneLinkEn]), twoLinks);
  // 401*2 = 802 stays below the bare osm-tag's 1000.
  const midPoint: ArticleCandidate = { how: 'point', sitelinks: 401, hasEnglish: false };
  assert.equal(pickArticle([bareTag, midPoint]), bareTag);
  // Tie at 1001 (English bonus on both): the osm-tag listed first stays.
  const enTag: ArticleCandidate = { how: 'osm-tag', sitelinks: 0, hasEnglish: true };
  const enPoint: ArticleCandidate = { how: 'point', sitelinks: 500, hasEnglish: true };
  assert.equal(pickArticle([enTag, enPoint]), enTag);
});

test('clipExtract: empty and short text come back cleaned but whole', () => {
  assert.equal(clipExtract(''), '');
  // \s+ collapses and a space before punctuation is removed.
  assert.equal(clipExtract('Hello   world.\nNext ,  sentence.'), 'Hello world. Next, sentence.');
  const exact = 'x'.repeat(30);
  assert.equal(clipExtract(exact, 30), exact); // length <= max returns as-is
});

test('clipExtract: cuts at the last sentence end that fits past min(80, max/3)', () => {
  // max=30 -> head is the first 31 chars; '.' after 'three' ends at 14 >= min(80,10)=10.
  assert.equal(clipExtract('One two three. Four five six seven eight nine ten.', 30), 'One two three.');
  // max=40 -> threshold min(80,13.33)=13.33. Head (41 chars) holds two sentence ends:
  // 'First one.' ends at 10 (below threshold) and 'Second two.' ends at 22 (above).
  // The loop keeps the LAST one that fits, so the cut is at 22.
  assert.equal(clipExtract('First one. Second two. And a long tail of words here.', 40), 'First one. Second two.');
  // Default max is ARTICLE_EXTRACT_CHARS=360: threshold min(80,120)=80; the '.' at
  // index 90 (end 91) is the first sentence end, so the 90-x sentence survives whole.
  const long = 'x'.repeat(90) + '. ' + 'y'.repeat(400);
  assert.equal(clipExtract(long), 'x'.repeat(90) + '.');
});

test('clipExtract: "St." and initials are not sentence ends', () => {
  // The '.' after 'St' (end 3) is skipped by the abbreviation rule; the one after
  // 'old' (end 14 >= 10) wins.
  assert.equal(clipExtract('St. Jan is old. It was rebuilt many times over the centuries.', 30), 'St. Jan is old.');
  // The '.' after 'J' (end 12) matches the initial rule /(?:^|[\s(])(?:[A-Z]\.)+$/ and
  // is skipped; 'Jansen.' (end 19 >= 10) wins.
  assert.equal(clipExtract('Designed by J. Jansen. The house is tall and narrow indeed.', 30), 'Designed by J. Jansen.');
});

test('clipExtract: double initials like "J.J." and "c. 1660" are not sentence ends', () => {
  // 'Designed by J.J. Jansen and partners, a firm.' at max=30: the only '.' followed by
  // a space is the second one (end 16 >= threshold 10); before it is 'Designed by J.J.',
  // which the (?:[A-Z]\.)+$ rule skips. cut stays -1, so the word cut applies:
  // head=slice(0,31), words=slice(0,29), last space at 27 -> 'Designed by J.J. Jansen and…'.
  assert.equal(clipExtract('Designed by J.J. Jansen and partners, a firm.', 30), 'Designed by J.J. Jansen and…');
  // 'Constructed c. 1660 by a local builder firm.': the '.' after 'c' (end 14 >= 10) is
  // skipped by the abbreviation list; word cut -> last space at 24 ->
  // 'Constructed c. 1660 by a…'.
  assert.equal(clipExtract('Constructed c. 1660 by a local builder firm.', 30), 'Constructed c. 1660 by a…');
  // Another list entry: 'nr.' — 'Refer to nr. 12 for more details here.': '.' after
  // 'nr' ends at 12 >= 10, skipped; word cut -> last space at 24 ->
  // 'Refer to nr. 12 for more…'.
  assert.equal(clipExtract('Refer to nr. 12 for more details here.', 30), 'Refer to nr. 12 for more…');
});

test('clipExtract: an abbreviation as the last period in the window does not end the extract', () => {
  // head is the first 31 chars; the only '.' is after 'St' (end 12 >= threshold 10).
  // The skip leaves cut=-1, so the word cut applies: words=head.slice(0,29) ends
  // at the last space (index 25) -> 'Built by St. Nicolaas and…'.
  assert.equal(clipExtract('Built by St. Nicolaas and sons, a firm of note.', 30), 'Built by St. Nicolaas and…');
  // Same for an initial: 'Designed by J.' (end 14) is skipped, word cut gives
  // 'Designed by J. Jansen and…'.
  assert.equal(clipExtract('Designed by J. Jansen and partners, a firm.', 30), 'Designed by J. Jansen and…');
});

test('clipExtract: a closing quote after the sentence end is kept with the cut', () => {
  // The match is '!"' (end 15 >= 10), so the quote stays.
  assert.equal(clipExtract('He said "Stop!" Then he left the building for good.', 30), 'He said "Stop!"');
});

test('clipExtract: no early sentence end means a word cut with an ellipsis', () => {
  // max=20: head=slice(0,21)='abcdefghij klmnopqrst '; no [.!?] -> words=slice(0,19),
  // lastIndexOf(' ')=10 -> 'abcdefghij' + '…'.
  assert.equal(clipExtract('abcdefghij klmnopqrst uvwxyz', 20), 'abcdefghij…');
  // The only '.' ends at 3, below min(80,20/3)=6.67, so it falls through to the word
  // cut: head='Hi. aa bb cc dd ee ff g', words=slice(0,19) ends '…ee ', last space
  // at 18 -> 'Hi. aa bb cc dd ee…'.
  assert.equal(clipExtract('Hi. aa bb cc dd ee ff gg hh', 20), 'Hi. aa bb cc dd ee…');
});

test('clipExtract: the sentence-end window reaches one character past max', () => {
  // head is slice(0, max+1): with max=10 the '.' ending at index 10 is inside the
  // window; threshold min(80, 10/3) = 3.33, so the cut is '123456789.'.
  assert.equal(clipExtract('123456789. and more words follow along here to be long', 10), '123456789.');
});

test('clipExtract: a sentence end exactly at the threshold is kept', () => {
  // max=30 -> threshold min(80, 30/3) = 10; the '.' after '123456789' ends at 10
  // and 10 >= 10, so the sentence is returned whole.
  assert.equal(clipExtract('123456789. more words follow here to exceed thirty chars', 30), '123456789.');
});

test('clipExtract: a sentence end just below the threshold falls to the word cut', () => {
  // max=30 -> threshold 10; '12345678.' ends at 9 < 10, so the word cut applies:
  // words = head.slice(0,29) = '12345678. and then some more ' (trailing space at
  // 28), cut at that space -> '12345678. and then some more' + ellipsis.
  assert.equal(clipExtract('12345678. and then some more words follow along here', 30), '12345678. and then some more…');
});

test('clipExtract: the abbreviation check sees the whole prefix before the period', () => {
  // max=8: head = 'St. abcde'; the '.' ends at 3 and before = 'St.' is skipped as an
  // abbreviation, so the word cut gives words = 'St. abc', last space at 3 -> 'St.…'.
  assert.equal(clipExtract('St. abcdefghij klm', 8), 'St.…');
});

test('registerLineUnderArticle: nothing-known bodies drop, real lines stay', () => {
  for (const body of Object.values(NOTHING_KNOWN)) {
    assert.equal(registerLineUnderArticle(body), '');
  }
  assert.equal(registerLineUnderArticle(''), '');
  assert.equal(registerLineUnderArticle('Built in 1995, in the late twentieth century.'), 'Built in 1995, in the late twentieth century.');
});

const FULL_ARTICLE: BuildingArticle = {
  t: 'Emerald Empire',
  u: 'https://en.wikipedia.org/wiki/Emerald_Empire',
  e: 'A canal-side tower on KNSM-eiland.',
  l: 'nl',
  i: 'https://upload.wikimedia.org/thumb.jpg',
  q: 'Q123',
};

test('articleCard: article names the card, register line follows in the panel', () => {
  assert.deepEqual(
    articleCard(FULL_ARTICLE, { name: 'Pand 14', detail: 'Built in 1995, in the late twentieth century.' }),
    {
      name: 'Emerald Empire',
      detail: 'A canal-side tower on KNSM-eiland.',
      longDetail: 'A canal-side tower on KNSM-eiland.\n\nBuilt in 1995, in the late twentieth century.',
      wikipediaUrl: 'https://en.wikipedia.org/wiki/Emerald_Empire',
      imageUrl: 'https://upload.wikimedia.org/thumb.jpg',
      extractLang: 'nl',
      wikidata: 'Q123',
    },
  );
});

test('articleCard: a spoiling title keeps the register name; a nothing-known register adds no line', () => {
  const spoiled = articleCard(FULL_ARTICLE, { name: 'Pand 14', detail: 'Built in 1995.' }, true);
  assert.equal(spoiled.name, 'Pand 14');
  const anonymous = articleCard(FULL_ARTICLE, { name: 'Pand 14', detail: NOTHING_KNOWN.anonymous });
  assert.equal(anonymous.longDetail, FULL_ARTICLE.e); // no '\n\n' appended
});

test('articleCard: optional fields default to empty image, en, no wikidata key', () => {
  const card = articleCard({ t: 'T', u: 'u', e: 'e' }, { name: 'n', detail: 'd' });
  assert.equal(card.imageUrl, '');
  assert.equal(card.extractLang, 'en');
  assert.equal('wikidata' in card, false);
});

test('parseWikipediaTag: lang:Title parses, underscores become spaces', () => {
  assert.deepEqual(parseWikipediaTag('en:Herengracht 1'), { lang: 'en', title: 'Herengracht 1' });
  assert.deepEqual(parseWikipediaTag('nl:De_Emerald_Empire'), { lang: 'nl', title: 'De Emerald Empire' });
  assert.deepEqual(parseWikipediaTag('en:Title_With_Spaces'), { lang: 'en', title: 'Title With Spaces' });
  // Surrounding whitespace on the tag is trimmed first.
  assert.deepEqual(parseWikipediaTag('  en:Pand  '), { lang: 'en', title: 'Pand' });
  // A colon inside the title is kept: only the first colon splits lang from title.
  assert.deepEqual(parseWikipediaTag('en:Foo:Bar'), { lang: 'en', title: 'Foo:Bar' });
});

test('parseWikipediaTag: malformed tags are null', () => {
  assert.equal(parseWikipediaTag(null), null);
  assert.equal(parseWikipediaTag(undefined), null);
  assert.equal(parseWikipediaTag(''), null);
  assert.equal(parseWikipediaTag('en:'), null); // empty title
  assert.equal(parseWikipediaTag('en:___'), null); // underscores become spaces, then trim to empty
  assert.equal(parseWikipediaTag('english:X'), null); // lang must be 2-3 letters
  assert.equal(parseWikipediaTag('a:X'), null);
  assert.equal(parseWikipediaTag('abcd:X'), null);
  assert.equal(parseWikipediaTag('EN:X'), null); // lowercase only
  assert.equal(parseWikipediaTag('no lang here'), null);
});
