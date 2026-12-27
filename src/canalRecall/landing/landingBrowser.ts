// Homepage adapter: a returning rider gets their own words over the first
// picture, drawn from localStorage only (landingView.ts). A first-time visitor,
// blocked storage or `?landing=0` leave the page as authored.
// Bundled to public/canal-drive/js/landing.bundle.js.

import { canalPageLinks } from '../../siteLinks';
import { buildLandingModel, landingReturningEnabled } from './landingModel';
import { returningHeroHtml } from './landingView';

function mount(): void {
  if (!landingReturningEnabled(location.search)) return;
  let storage: Storage;
  try { storage = window.localStorage; } catch { return; }
  const html = returningHeroHtml(buildLandingModel(storage), canalPageLinks(location.pathname));
  const words = document.querySelector('.hero-words');
  if (!html || !words) return;
  words.innerHTML = html;
  // The class also puts away the question card: this rider knows how the game asks (landing.html).
  document.documentElement.classList.add('landing-returning');
}

try { mount(); } catch (error) {
  // The static page stands on its own; a broken greeting must not take it down.
  console.warn('landing', error);
}
