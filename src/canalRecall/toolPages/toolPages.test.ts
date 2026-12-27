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

test('siteLinks fits the neighbourhood pages one folder deeper, on the site and in a checkout', () => {
  for (const path of ['/buurt/oost', '/buurt/']) {
    const links = siteLinks(path);
    assert.equal(links.home, '/', path);
    assert.equal(links.ride, '/ride', path);
    assert.equal(links.page('whats-new'), '../whats-new.html', path);
  }
  const checkout = siteLinks('/canal-drive/buurt/oost.html');
  assert.equal(checkout.home, '../landing.html');
  assert.equal(checkout.ride, '../index.html');
  assert.equal(checkout.page('whats-new'), '../whats-new.html');
  // Pages that are not deeper keep the links they already had.
  assert.equal(siteLinks('/shopfronts').page('whats-new'), 'whats-new.html');
  assert.equal(siteLinks('/canal-drive/shopfronts.html').page('whats-new'), 'whats-new.html');
});

test('the bar pages that are not tools have the shared look and the bar script first in the body', () => {
  for (const page of ['credits', 'privacy']) {
    const html = fs.readFileSync(new URL(`${page}.html`, dir), 'utf8');
    assert.match(html, /css\/tool-page\.css/, `${page}: link css/tool-page.css`);
    assert.match(html, /<body>\s*<script src="js\/tool-page\.bundle\.js" data-bar><\/script>/, `${page}: the bar script is first in the body`);
  }
});

test('every neighbourhood page has the shared look and the bar script first in the body', () => {
  assert.ok(!TOOL_PAGES.some((t) => t.page.includes('buurt')), 'neighbourhood pages are not tools');
  const buurtDir = new URL('buurt/', dir);
  const files = fs.readdirSync(buurtDir).filter((f) => f.endsWith('.html'));
  assert.ok(files.length > 0, 'no neighbourhood pages built');
  for (const f of files) {
    const html = fs.readFileSync(new URL(f, buurtDir), 'utf8');
    assert.match(html, /css\/tool-page\.css/, `${f}: link css/tool-page.css`);
    assert.match(html, /<body>\s*<script src="\.\.\/js\/tool-page\.bundle\.js" data-bar><\/script>/, `${f}: the bar script is first in the body`);
  }
});

test('no page in public/canal-drive has an element with two class attributes', () => {
  const all = [...pages.map((p) => `${p}.html`), ...fs.readdirSync(new URL('buurt/', dir)).filter((f) => f.endsWith('.html')).map((f) => `buurt/${f}`)];
  for (const f of all) {
    const html = fs.readFileSync(new URL(f, dir), 'utf8');
    assert.doesNotMatch(html, /\sclass="[^"]*"[^>]*\sclass="/, `${f}: two class attributes on one element`);
  }
});

test('a card names the tool, says what it does and links to it', () => {
  const html = toolCards(TOOL_GROUPS, (p) => `${p}.html`);
  for (const t of TOOL_PAGES) assert.ok(html.includes(`href="${t.page}.html"`) && html.includes(t.name), t.page);
});
