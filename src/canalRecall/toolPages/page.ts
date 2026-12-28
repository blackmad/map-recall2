/**
 * Draws the shared bar on top of a tool page, and the "Tools" section on What's New. Loaded as the first script of the
 * body, so the bar is there before the page is painted. Built into public/canal-drive/js/tool-page.bundle.js.
 */
import { TOOL_GROUPS, TOOL_PAGES } from './list.js';
import { loadNearView } from './nearView.js';
import { pageName, siteLinks, toolCards, toolLinks } from './view.js';

const current = pageName(location.pathname);
const links = siteLinks(location.pathname);
document.documentElement.classList.add('tool');
document.documentElement.dataset.theme = 'light';

const tool = TOOL_PAGES.find((t) => t.page === current);
if (tool || document.currentScript?.hasAttribute('data-bar')) {
  const bar = document.createElement('nav');
  bar.className = 'tool-bar';
  bar.setAttribute('aria-label', 'Site');
  const link = (text: string, href: string, className = ''): void => {
    const a = document.createElement('a');
    a.textContent = text; a.href = href; a.className = className;
    bar.append(a);
  };
  link('Ride Amsterdam', links.home, 'tool-home');
  link('All tools', `${links.page('whats-new')}#tools`);
  link('What\u2019s new', links.page('whats-new'), 'tool-wide');
  link('Play', links.ride, 'tool-play');
  (document.currentScript ?? document.body.firstChild)?.before(bar);
}

const fill = (): void => {
  const host = document.querySelector<HTMLElement>('#tool-groups');
  const names = document.querySelector<HTMLElement>('#tool-links');
  if (names) names.innerHTML = toolLinks(TOOL_PAGES, links.page);
  if (host) host.innerHTML = toolCards(TOOL_GROUPS, links.page);
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();

// The building galleries are plain pages: they take this from the bundle.
(window as unknown as { CanalNearView: typeof loadNearView }).CanalNearView = loadNearView;
