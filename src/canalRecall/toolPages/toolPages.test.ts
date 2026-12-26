import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { LEFT_OUT, TOOL_GROUPS, TOOL_PAGES } from './list.js';
import { pageName, siteLinks, toolCards } from './view.js';

const dir = new URL('../../../public/canal-drive/', import.meta.url);
const pages = fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));

test('every page is a tool on What\'s New or is left out for a reason', () => {
  const tools = new Set(TOOL_PAGES.map((t) => t.page));
  assert.deepEqual(pages.filter((p) => !tools.has(p) && !LEFT_OUT[p]), [], 'add it to TOOL_GROUPS, or to LEFT_OUT with the reason');
  assert.deepEqual([...tools].filter((p) => !pages.includes(p)), [], 'listed, but there is no such page');
  assert.deepEqual([...tools].filter((p) => LEFT_OUT[p]), [], 'listed and left out');
  assert.equal(tools.size, TOOL_PAGES.length, 'listed twice');
});

test('every tool page has the shared look and the bar', () => {
  for (const { page } of TOOL_PAGES) {
    const html = fs.readFileSync(new URL(`${page}.html`, dir), 'utf8');
    assert.match(html, /css\/tool-page\.css/, `${page}: link css/tool-page.css after its own styles`);
    assert.match(html, /js\/tool-page\.bundle\.js/, `${page}: load js/tool-page.bundle.js first in the body`);
  }
});

test('the page name is read with and without .html, and links fit the site and a checkout', () => {
  assert.equal(pageName('/canal-drive/shopfronts.html'), 'shopfronts');
  assert.equal(pageName('/shopfronts'), 'shopfronts');
  assert.equal(siteLinks('/shopfronts').ride, '/ride');
  assert.equal(siteLinks('/canal-drive/shopfronts.html').ride, 'index.html');
});

test('a card names the tool, says what it does and links to it', () => {
  const html = toolCards(TOOL_GROUPS, (p) => `${p}.html`);
  for (const t of TOOL_PAGES) assert.ok(html.includes(`href="${t.page}.html"`) && html.includes(t.name), t.page);
});
