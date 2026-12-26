// The editor's pass over published facts: which sentences stay, how they read,
// and how much each is worth telling.
//
// The generator writes from a quote and a second model checks it, and still
// about one published sentence in eight said something its quote did not
// ("from a two-meter window" for "2 hoog uit het raam"). So every sentence is
// read against its quote and the outcome is kept here, apart from the catalog:
// a republish runs through the same edits, and a sentence nobody has read is
// left out rather than shipped.

import { factKey } from './factRotation.ts';
import type { Fact, FactInterest, FactKind, FactsFile, FeatureFacts } from './factTypes';

export interface FactEdit {
  /** The new sentence; absent when the old one was right as it stood. */
  text?: string;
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
        ...(edit.text ? { model: edits.editor, verifierModel: edits.checker } : {}),
      });
    }
    if (!facts.length) continue;
    const opening = edits.openings[feature.id];
    features.push({ ...feature, ...(opening === undefined ? {} : { opening }), facts: facts.sort(byInterest) });
  }
  return { file: { ...file, generatedAt: edits.editedAt, features }, unread, dropped, rewritten };
}
