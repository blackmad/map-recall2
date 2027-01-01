/**
 * Run the editor's pass (`scripts/data/fact-edits-<city>.json`) over the
 * published facts, put in the facts written from whole articles
 * (`added-facts-<city>.json`), put each place's stories in order, best first
 * (`fact-order-<city>.json`), and take away articles that are about another place.
 *
 * `facts:publish` runs before this one; a sentence the editor has not read is
 * left out and listed. Safe to repeat. `--check` writes nothing and fails when
 * the published files differ from what the edits make of them.
 *
 * Usage: npm run facts:edit [-- --city=amsterdam] [-- --check]
 */
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { applyFactEdits, mergeAddedFacts, withoutAddedFacts, type AddedFacts, type FactEditsFile } from '../src/canalRecall/facts/factEdits.ts';
import { applyFactOrder, type FactOrder } from '../src/canalRecall/facts/factOrder.ts';
import { joinPlacesToStreets } from '../src/canalRecall/facts/streetPlaces.ts';
import { normaliseAnswer } from '../src/canalRecall/answerPath.ts';
import { buildRouteKnowledgeIndex, type StreetNameOrigin } from '../src/canalRecall/game/routeKnowledge.ts';
import type { FactsFile } from '../src/canalRecall/facts/factTypes.ts';

const city = process.argv.find((value) => value.startsWith('--city='))?.slice(7) ?? 'amsterdam';
const check = process.argv.includes('--check');
const directory = path.resolve('public/data/extracts', city);
const json = async <T>(file: string): Promise<T> => JSON.parse(await readFile(file, 'utf8')) as T;
const problems: string[] = [];

const factsPath = path.join(directory, 'facts.json');
const before = await readFile(factsPath, 'utf8');
const edits = await json<FactEditsFile>(path.resolve(`scripts/data/fact-edits-${city}.json`));
const addedPath = path.resolve(`scripts/data/added-facts-${city}.json`);
const added = existsSync(addedPath) ? await json<AddedFacts>(addedPath) : { cityId: city, features: [] };
const { file: edited, unread, dropped, rewritten } = applyFactEdits(withoutAddedFacts(JSON.parse(before) as FactsFile, added), edits);
const extract = async <T>(name: string): Promise<T[]> => {
  const place = path.join(directory, name);
  return existsSync(place) ? json<T[]>(place) : [];
};
const originsPath = path.join(directory, 'street-name-origins.json');
const origins = existsSync(originsPath) ? (await json<{ origins: StreetNameOrigin[] }>(originsPath)).origins : [];
const cards = buildRouteKnowledgeIndex(await extract('street-knowledge.json'), await extract('streets.json'), await extract('water.json'), normaliseAnswer, origins);
const joined = joinPlacesToStreets(mergeAddedFacts(edited, added), cards, normaliseAnswer);
const orderPath = path.resolve(`scripts/data/fact-order-${city}.json`);
const file = existsSync(orderPath) ? applyFactOrder(joined, await json<FactOrder>(orderPath)) : joined;
const after = JSON.stringify(file);
const count = file.features.reduce((sum, feature) => sum + feature.facts.length, 0);
console.log(`${city}: ${file.features.length} places, ${count} facts (${rewritten} rewritten, ${dropped} dropped, ${unread.length} unread)`);
for (const { id, text } of unread) problems.push(`nobody has read: ${id}: ${text}`);
if (after !== before.trim()) problems.push('facts.json is not what the edits make of it');
if (!check) await writeFile(factsPath, after);

/** An encyclopedia article hung on a namesake: the Grote Haven of Amsterdam told of the harbour of Valletta. */
interface WrongArticle { name: string; article: string; reason: string }
const wrongPath = path.resolve(`scripts/data/wrong-articles-${city}.json`);
const wrong = existsSync(wrongPath) ? (await json<{ articles: WrongArticle[] }>(wrongPath)).articles : [];
const wrongKeys = new Set(wrong.map((entry) => `${entry.name}\u0000${entry.article}`));
for (const collection of ['landmarks', 'bridges', 'squares', 'parks', 'streets', 'water', 'street-knowledge']) {
  const filePath = path.join(directory, `${collection}.json`);
  if (!existsSync(filePath)) continue;
  const source = await readFile(filePath, 'utf8');
  const features = JSON.parse(source) as Array<Record<string, unknown> & { name: string; wikipedia?: string }>;
  let cleared = 0;
  for (const feature of features) {
    if (!feature.wikipedia || !wrongKeys.has(`${feature.name}\u0000${feature.wikipedia}`)) continue;
    cleared++;
    problems.push(`${collection}: ${feature.name} carries the article "${feature.wikipedia}"`);
    for (const key of Object.keys(feature)) if (/^(wikipedia|wikidata)/.test(key)) delete feature[key];
  }
  if (!cleared) continue;
  // street-knowledge holds nothing but articles: an entry without one has nothing to say.
  const kept = collection === 'street-knowledge' ? features.filter((feature) => feature.wikipediaExtract || feature.nameOrigin) : features;
  console.log(`${collection}: ${cleared} wrong articles`);
  if (!check) await writeFile(filePath, `${JSON.stringify(kept, null, /^\[\s*\n\s/.test(source) ? 2 : undefined)}${source.endsWith('\n') ? '\n' : ''}`);
}
if (check && problems.length) {
  console.error(problems.slice(0, 40).join('\n'));
  process.exit(1);
}
