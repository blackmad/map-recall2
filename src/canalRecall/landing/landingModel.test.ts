import test from 'node:test';
import assert from 'node:assert/strict';
import { buildLandingModel, isReturningPlayer, landingReturningEnabled } from './landingModel';
import { nextRideLine, returningHeroHtml, soFarLine } from './landingView';
import { landingFixtureStorage, LANDING_FIXTURE_NOW, type LandingScenario } from './landingFixtures';

const HREFS = { ride: '/ride', progress: '/progress' };
const modelOf = (scenario: LandingScenario) => buildLandingModel(landingFixtureStorage(scenario), LANDING_FIXTURE_NOW);

test('a first-time visitor keeps the page as authored', () => {
  assert.equal(isReturningPlayer(landingFixtureStorage('first-time')), false);
  assert.equal(returningHeroHtml(modelOf('first-time'), HREFS), '');
});

test('having opened the ride once makes a returning rider, with no empty figures', () => {
  const model = modelOf('opened-once');
  assert.equal(model.returning, true);
  assert.equal(soFarLine(model), '');
  assert.doesNotMatch(returningHeroHtml(model, HREFS), /class="fine"|0 stamps/);
});

test('a returning rider gets one leading button, Free ride as a link, and no homework count (David, 2026-12-26)', () => {
  const model = modelOf('returning');
  assert.equal(model.namesDue, 7);
  const html = returningHeroHtml(model, HREFS);
  assert.equal(html.match(/class="stamp"/g)?.length, 1);
  assert.match(html, /class="stamp" href="\/ride\?ride=review"/);
  assert.match(html, /class="hero-link" href="\/ride\?ride=free"/);
  assert.match(html, /href="\/progress"[^>]*>3 days in a row · 4 stamps</);
  assert.doesNotMatch(html, /\b7\b|names due|\bmin\b|!/);
});

test('with nothing due the next ride brings new names', () => {
  assert.match(nextRideLine(modelOf('nothing-due')), /brings new ones/);
});

test('one day is no streak, one stamp is singular', () => {
  assert.equal(soFarLine({ returning: true, streakDays: 1, stamps: 1, namesDue: 0 }), '1 stamp');
});

test('?landing=0 keeps the page as authored', () => {
  assert.equal(landingReturningEnabled('?landing=0'), false);
  assert.equal(landingReturningEnabled(''), true);
});

test('blocked storage reads as a first-time visitor', () => {
  const blocked = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.equal(buildLandingModel(blocked, LANDING_FIXTURE_NOW).returning, false);
});
