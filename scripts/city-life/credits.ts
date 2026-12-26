// Writes the credits page's list of borrowed models from cityLife/models.ts, between its two marks.
//   npx tsx scripts/city-life/credits.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { BORROWED, LICENCE_URL } from '../../src/canalRecall/cityLife/models.ts';

const FILE = 'public/canal-drive/credits.html', OPEN = '<!-- borrowed models: scripts/city-life/credits.ts -->', CLOSE = '<!-- /borrowed models -->';
const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
const page = readFileSync(FILE, 'utf8'), from = page.indexOf(OPEN), to = page.indexOf(CLOSE);
if (from < 0 || to < from) throw new Error(`${FILE} lacks the marks`);
const list = BORROWED.map(m => `<li><strong>${link(m.source, m.title)}</strong> by ${m.maker}, ${link(LICENCE_URL[m.licence], m.licence)}. Changed: ${m.changes}.</li>`).join('\n');
writeFileSync(FILE, `${page.slice(0, from)}${OPEN}\n<ul>\n${list}\n</ul>\n${page.slice(to)}`);
console.log(`${BORROWED.length} models credited`);
