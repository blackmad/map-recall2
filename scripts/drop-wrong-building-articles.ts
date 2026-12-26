// Take the articles of `scripts/data/wrong-building-articles.json` out of the
// published building-article tiles and the master file, without rebuilding
// either from the network. A tile left empty keeps its place in the index.
//
// Usage: npm run drop:wrong-building-articles
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { BuildingArticleTile } from '../src/canalRecall/buildingArticles.ts';
import { articleKey } from '../src/canalRecall/facts/articleFacts.ts';

const root = path.resolve('public/data/extracts/amsterdam/building-articles/14');
const master = path.resolve('scripts/data/amsterdam-building-articles.json');
const wrong = new Set((JSON.parse(readFileSync('scripts/data/wrong-building-articles.json', 'utf8')) as { articles: Array<{ url: string }> })
  .articles.map((article) => articleKey(article.url)));

let buildings = 0;
for (const x of readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
  for (const name of readdirSync(path.join(root, x.name))) {
    const file = path.join(root, x.name, name);
    const tile = JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')) as BuildingArticleTile;
    const kept = Object.entries(tile.buildings).filter(([, article]) => !wrong.has(articleKey(article.u)));
    const gone = Object.keys(tile.buildings).length - kept.length;
    if (!gone) continue;
    buildings += gone;
    writeFileSync(file, gzipSync(JSON.stringify({ ...tile, buildings: Object.fromEntries(kept) }), { level: 9 }));
  }
}
const records = JSON.parse(readFileSync(master, 'utf8')) as { articles: Array<{ url: string }> };
const before = records.articles.length;
records.articles = records.articles.filter((record) => !wrong.has(articleKey(record.url)));
if (records.articles.length !== before) writeFileSync(master, `${JSON.stringify(records, null, 1)}\n`);
process.stdout.write(`${wrong.size} wrong articles listed; taken off ${buildings} buildings and ${before - records.articles.length} records\n`);
