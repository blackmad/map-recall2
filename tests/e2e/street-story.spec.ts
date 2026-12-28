import { expect, test } from '@playwright/test';
import { openRoute } from './helpers';

// David 2026-12-26: "Why it's called that. One line under the street sign when you turn into a street." On a ride with
// questions the line belongs to the sign: no name, no line, and a right answer brings it.
test('the reason for a street\'s name stands under its sign, and never before its question', async ({ page }) => {
  test.setTimeout(150_000);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase', enterRacing: true });
  const frame = (setup: { hidden: boolean; prompt?: string; candidate?: string; seconds: number }) => page.evaluate(async ({ hidden, prompt, candidate, seconds }) => {
    const g = (window as any).canalRecallGame;
    g._updateCanalQuiz = () => {}; g._updateBridgeQuiz = () => {}; g._tryLandmarkQuestion = () => false;
    g._teachRide = null; g.freeRide = false; g.quizFeedback = '';
    g._prompt.style.display = 'none';
    g._routeQuestionRoadName = () => 'Rozengracht';
    g.revealedNames.delete('Rozengracht'); g.learnedNames.delete('Rozengracht');
    g.quizCurrentName = hidden ? '' : 'Rozengracht';
    g.quizCandidateName = candidate ?? ''; g.quizPromptName = prompt ?? '';
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    for (let t = 0; t < seconds; t += 0.5) { g.raceTime += 0.5; await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))); }
    return { line: g._streetStoryLine as string, shown: document.querySelector('[data-ride-note="story"]')?.textContent ?? '', sign: g._lastPlaqueName as string };
  }, setup);
  await expect.poll(() => page.evaluate(() => [...((window as any).canalRecallGame.streetKnowledge?.values() ?? [])].filter((e: any) => e.nameOrigin).length), { timeout: 60_000 }).toBeGreaterThan(4000);

  expect(await frame({ hidden: true, seconds: 5 })).toEqual({ line: '', shown: '', sign: '' });
  expect((await frame({ hidden: true, prompt: 'Rozengracht', seconds: 5 })).shown).toBe('');
  const told = await frame({ hidden: false, seconds: 3 });
  expect(told.sign).toBe('Rozengracht');
  expect(told.shown).toBe(told.line);
  expect(told.shown.length).toBeGreaterThan(10);
  await page.screenshot({ path: `artifacts/street-story/question-ride-${test.info().project.name}.png` });
  expect((await frame({ hidden: true, prompt: 'Rozengracht', seconds: 1 })).shown, 'the question takes it down').toBe('');
});
