import type { ToolGroup, ToolPage } from './list.js';

export const SCREENSHOTS = 'https://raw.githubusercontent.com/blackmad/map-recall2-screenshots/main/';

/** `/canal-drive/shopfronts.html` and `/shopfronts` are the same page: the site serves pages without `.html`. */
export function pageName(pathname: string): string {
  const last = pathname.split('/').pop() ?? '';
  return last.replace(/\.html$/, '') || 'index';
}

/** On the site the homepage is `/` and the ride `/ride`; in a checkout both are files beside this page. The neighbourhood
 * pages sit one folder deeper (`/buurt/x` on the site, `/canal-drive/buurt/x.html` in a checkout), so their links go up one level. */
export function siteLinks(pathname: string): { home: string; ride: string; page: (name: string) => string } {
  const checkout = pathname.includes('/canal-drive/');
  const deep = /\/buurt(\/|$)/.test(pathname);
  const up = deep ? '../' : '';
  return {
    home: checkout ? `${up}landing.html` : '/',
    ride: checkout ? `${up}index.html` : '/ride',
    page: (name) => `${up}${name}.html`,
  };
}

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] as string);

export function toolCards(groups: ToolGroup[], href: (page: string) => string): string {
  return groups.map((g) => `<h3 class="tool-group">${esc(g.title)}</h3><div class="tool-grid">${g.tools.map((t) =>
    `<a class="tool-card" href="${esc(href(t.page))}">${t.picture
      ? `<img src="${SCREENSHOTS}${esc(t.picture)}" alt="" loading="lazy" width="640" height="400">` : ''}`
    + `<b>${esc(t.name)}</b><span>${esc(t.does)}</span></a>`).join('')}</div>`).join('');
}

export function toolLinks(tools: ToolPage[], href: (page: string) => string): string {
  return tools.map((t) => `<a href="${esc(href(t.page))}">${esc(t.name)}</a>`).join(' ');
}
