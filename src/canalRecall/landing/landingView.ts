// The homepage's first screen for a returning rider, as HTML. Pure: model in,
// markup out, so Storybook, the tests and the page draw the same thing.
//
// It takes the place of the newcomer's words over the same picture (landing.html
// `.hero-words`), so nothing is pushed down (David, 2026-12-26: "chaotic,
// pushing banner before fold bad"). One button leads; Free Ride is a quiet
// link. No count of names due: it read like homework. Nothing here names a
// street, so nothing can answer a question the ride will ask.

import { LANDING_RIDE_QUERY, type LandingModel } from './landingModel';

export interface LandingHrefs {
  /** The ride page (`/ride` on the site, `./` in dev). */
  ride: string;
  /** My progress, where the stamps are. */
  progress: string;
}

const escapeHtml = (text: string): string => text
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** What the next ride does, in one sentence. */
export function nextRideLine(model: LandingModel): string {
  return model.namesDue > 0
    ? 'Your next ride passes streets and canals you are still learning.'
    : 'You know the names so far. Your next ride brings new ones.';
}

/** "3 days in a row · 4 stamps"; empty when there is nothing to show yet. */
export function soFarLine(model: LandingModel): string {
  const parts: string[] = [];
  if (model.streakDays > 1) parts.push(`${model.streakDays} days in a row`);
  if (model.stamps > 0) parts.push(`${model.stamps} ${model.stamps === 1 ? 'stamp' : 'stamps'}`);
  return parts.join(' · ');
}

/** The words over the picture, or '' for a first-time visitor. */
export function returningHeroHtml(model: LandingModel, hrefs: LandingHrefs): string {
  if (!model.returning) return '';
  const soFar = soFarLine(model);
  return `<h1>Welcome back</h1>
<p class="lede">${escapeHtml(nextRideLine(model))}</p>
<div class="ctas">
  <a class="stamp" href="${escapeHtml(hrefs.ride + LANDING_RIDE_QUERY.review)}" data-landing-go="review">Continue riding</a>
  <a class="hero-link" href="${escapeHtml(hrefs.ride + LANDING_RIDE_QUERY.free)}" data-landing-go="free">Free ride, no questions</a>
</div>${soFar ? `
<p class="fine"><a class="hero-link" href="${escapeHtml(hrefs.progress)}" data-landing-progress>${escapeHtml(soFar)}</a></p>` : ''}`;
}
