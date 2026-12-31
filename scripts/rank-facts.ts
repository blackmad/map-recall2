/**
 * Which story does a place tell first? (`src/canalRecall/facts/factOrder.ts`)
 *
 *   npx tsx scripts/rank-facts.ts --sheets=<dir>   reading sheets of every place with stories nobody has compared
 *   npx tsx scripts/rank-facts.ts --take=<dir>     take the readers' answers (<dir>/*.out.txt) into the order file
 *
 * A reader (a small model will do) follows scripts/data/fact-order-brief.md. Then `npm run facts:edit`.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { normaliseAnswer } from '../src/canalRecall/answerPath.ts';
import { NAME_LINE, orderKey, type FactOrder } from '../src/canalRecall/facts/factOrder.ts';
import type { FactsFile } from '../src/canalRecall/facts/factTypes.ts';
import { buildRouteKnowledgeIndex, routeCardId, type RouteKnowledgeType } from '../src/canalRecall/game/routeKnowledge.ts';

const SHEET = 95_000;
const orderPath = 'scripts/data/fact-order-amsterdam.json';
const flag = (name: string) => process.argv.find((value) => value.startsWith(`--${name}=`))?.slice(name.length + 3);
const read = (name: string) => JSON.parse(readFileSync(`public/data/extracts/amsterdam/${name}.json`, 'utf8'));
const order: FactOrder = existsSync(orderPath) ? JSON.parse(readFileSync(orderPath, 'utf8')) : { cityId: 'amsterdam', rankedAt: '', model: '', places: {} };

const names = new Map<string, string>();
for (const [key, entry] of buildRouteKnowledgeIndex(read('street-knowledge'), read('streets'), read('water'), normaliseAnswer, read('street-name-origins').origins, {}, read('bridges'))) {
  const colon = key.indexOf(':');
  if (entry.nameOrigin) names.set(routeCardId(entry, key.slice(0, colon) as RouteKnowledgeType, key.slice(colon + 1)), entry.nameOrigin);
}
const features = (read('facts') as FactsFile).features;
const linesOf = (feature: FactsFile['features'][number]) => [
  ...feature.facts.map((fact, index) => ({ mark: String(index + 1), key: orderKey(feature.id, fact), text: fact.text })),
  ...(names.has(feature.id) ? [{ mark: NAME_LINE, key: NAME_LINE, text: names.get(feature.id)!.slice(0, 220) }] : []),
];

const sheets = flag('sheets'), take = flag('take');
if (sheets) {
  mkdirSync(sheets, { recursive: true });
  const places = features.map((feature, k) => ({ k, feature, lines: linesOf(feature) }))
    .filter(({ feature, lines }) => lines.length > 1 && lines.some((line) => !order.places[feature.id]?.includes(line.key)));
  let sheet: string[] = [], size = 0, count = 0;
  const close = () => { if (sheet.length) writeFileSync(path.join(sheets, `${String(count++).padStart(2, '0')}.in.txt`), sheet.join('\n')); sheet = []; size = 0; };
  for (const { k, feature, lines } of places) {
    const text = `#${k} ${feature.name} (${feature.collection})\n${lines.map((line) => `${line.mark} ${line.text}`).join('\n')}`;
    sheet.push(text);
    size += text.length;
    if (size > SHEET) close();
  }
  close();
  console.log(`${places.length} places on ${count} sheets`);
} else if (take) {
  let taken = 0;
  for (const file of readdirSync(take).filter((name) => name.endsWith('.out.txt'))) for (const line of readFileSync(path.join(take, file), 'utf8').split('\n')) {
    const [, k, marks] = /^#?(\d+):([^|]*)/.exec(line) ?? [];
    if (!k) continue;
    const feature = features[Number(k)], lines = new Map(linesOf(feature).map((entry) => [entry.mark, entry.key]));
    const asked = marks.trim().split(/\s+/);
    if (asked.length !== lines.size || new Set(asked).size !== lines.size || !asked.every((mark) => lines.has(mark))) throw new Error(`${file}: ${feature.name}: "${line}" is not an order of its ${lines.size} lines`);
    order.places[feature.id] = asked.map((mark) => lines.get(mark)!);
    taken++;
  }
  writeFileSync(orderPath, `${JSON.stringify(order, null, 0).replace(/\],"/g, '],\n"')}\n`);
  console.log(`${taken} places taken in, ${Object.keys(order.places).length} in all`);
} else console.log('--sheets=<dir> or --take=<dir>');
