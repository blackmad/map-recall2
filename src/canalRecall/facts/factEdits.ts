// The editor's pass over published facts: which sentences stay, how they read,
// and how much each is worth telling.
//
// The generator writes from a quote and a second model checks it, and still
// about one published sentence in eight said something its quote did not
// ("from a two-meter window" for "2 hoog uit het raam"). So every sentence is
// read against its quote and the outcome is kept here, apart from the catalog:
// a republish runs through the same edits, and a sentence nobody has read is
// left out rather than shipped.

import { dutchSentence } from './dutchQuote.ts';
import { factKey } from './factRotation.ts';
import type { Fact, FactInterest, FactKind, FactsFile, FeatureFacts } from './factTypes';

export interface FactEdit {
  /** The new sentence; absent when the old one was right as it stood. */
  text?: string;
  /** Dutch text to show instead of the source's own sentence, when that one claims too much. */
  textNl?: string;
  /** The passage the new sentence rests on, when it needs another than the old one did. */
  sourceQuote?: string;
  /** The longer story behind the "more" link, see `Fact.more`. */
  more?: string;
  moreNl?: string;
  moreQuote?: string;
  kind?: FactKind;
  /** Absent only on a dropped sentence. */
  interest?: FactInterest;
  /** Why the sentence is not shown. */
  drop?: 'dull' | 'unsupported' | 'duplicate' | 'stale' | 'not-this-place';
}

export interface FactEditsFile {
  cityId: string;
  editedAt: string;
  /** Who wrote and who checked, as they go into each fact's provenance. */
  editor: string;
  checker: string;
  /** Feature id -> the "what is this" line. '' = the heading says it all. */
  openings: Record<string, string>;
  /** `factKey(id, old sentence)` -> what the editor made of it. */
  facts: Record<string, FactEdit>;
}

export interface FactEditResult {
  file: FactsFile;
  /** Sentences no editor has read; they are not in `file`. */
  unread: Array<{ id: string; text: string }>;
  dropped: number;
  rewritten: number;
}

/** Best first; the order of equals is the article's own. */
const byInterest = (a: Fact, b: Fact) => (b.interest ?? 2) - (a.interest ?? 2);

/** Apply the edits. Running it over its own output changes nothing. */
export function applyFactEdits(file: FactsFile, edits: FactEditsFile): FactEditResult {
  if (file.cityId !== edits.cityId) throw new Error(`edits for ${edits.cityId} applied to ${file.cityId}`);
  const unread: FactEditResult['unread'] = [];
  let dropped = 0, rewritten = 0;
  const features: FeatureFacts[] = [];
  // What each edit leaves behind, so an edited sentence is recognised as read.
  const results = new Map<string, FactEdit>();
  for (const [key, edit] of Object.entries(edits.facts)) {
    if (edit.text) results.set(factKey(key.slice(0, key.lastIndexOf(':')), { text: edit.text }), edit);
  }
  for (const feature of file.features) {
    const facts: Fact[] = [];
    for (const fact of feature.facts) {
      const key = factKey(feature.id, fact);
      const edit = results.get(key) ?? edits.facts[key];
      if (!edit) { unread.push({ id: feature.id, text: fact.text }); continue; }
      if (edit.drop || !edit.interest) { dropped++; continue; }
      const text = edit.text ?? fact.text;
      if (text !== fact.text) rewritten++;
      facts.push({
        ...fact, text, kind: edit.kind ?? fact.kind, interest: edit.interest,
        ...(edit.textNl ? { textNl: edit.textNl } : {}),
        ...(edit.sourceQuote ? { sourceQuote: edit.sourceQuote } : {}),
        ...(edit.more ? { more: edit.more, moreNl: edit.moreNl, moreQuote: edit.moreQuote } : {}),
        ...(edit.text ? { model: edits.editor, verifierModel: edits.checker } : {}),
      });
    }
    if (!facts.length) continue;
    const opening = edits.openings[feature.id];
    features.push({ ...feature, ...(opening === undefined ? {} : { opening }), facts: facts.sort(byInterest) });
  }
  return { file: { ...file, generatedAt: edits.editedAt, features }, unread, dropped, rewritten };
}

/** Facts written from whole articles (`scripts/data/added-facts-<city>.json`), graded when written. */
export interface AddedFacts { cityId: string; features: FeatureFacts[] }

const without = (feature: FeatureFacts, keys: ReadonlySet<string>): FeatureFacts => ({
  ...feature, facts: feature.facts.filter((fact) => !keys.has(factKey(feature.id, fact))),
});

/** The catalog without the added facts, so that the edits see only what the generator wrote. */
export function withoutAddedFacts(file: FactsFile, added: AddedFacts): FactsFile {
  const keys = new Set(added.features.flatMap((feature) => feature.facts.map((fact) => factKey(feature.id, fact))));
  return { ...file, features: file.features.map((feature) => without(feature, keys)).filter((feature) => feature.facts.length) };
}

/** Put the added facts in: beside a place's own, or as a place of their own. */
export function mergeAddedFacts(file: FactsFile, added: AddedFacts): FactsFile {
  if (file.cityId !== added.cityId) throw new Error(`facts for ${added.cityId} added to ${file.cityId}`);
  const features = new Map(file.features.map((feature) => [feature.id, feature]));
  for (const feature of added.features) {
    const facts = feature.facts.map((fact): Fact => {
      // A written Dutch sentence wins: the source's own may hold a claim we do not repeat.
      const textNl = fact.textNl ?? (fact.sourceLanguage === 'nl' ? dutchSentence(fact.sourceQuote) : undefined);
      return { ...fact, ...(textNl ? { textNl } : {}) };
    });
    const own = features.get(feature.id);
    features.set(feature.id, own
      ? { ...own, facts: [...own.facts, ...facts].sort(byInterest) }
      : { ...feature, facts });
  }
  return { ...file, features: [...features.values()] };
}
