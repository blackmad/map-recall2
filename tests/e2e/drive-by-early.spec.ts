import { test, expect } from '@playwright/test';
import { openRoute } from './helpers';

// Named regression (user report 2026-09-29, "this card/highlight happens a
// little late — after I've already almost passed it"). The card opened 300 px
// from the landmark's centre, about a second before passing at cruise; it now
// looks ahead along the path, and replaces a street card that has been up.
test('a drive-by card opens seconds before the landmark, even over a street card', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'trigger logic; one project is enough');
  test.setTimeout(120000);
  await openRoute(page, { travelMode: 'car', viewMode: 'chase' });
  const result = await page.evaluate(() => {
    const game = (window as any).canalRecallGame;
    const landmark = game.landmarks.find((l: any) => (l.detail || l.longDetail) && l.imageUrl && l.footprint?.length);
    const others = game.landmarks.filter((l: any) => l !== landmark);
    for (const l of others) game._seenLandmarks.add(l.id);
    game._seenLandmarks.delete(landmark.id);
    // The path ahead alone, as in transit and while the city loads; what is in view: free-ride.spec.ts, landmarkSight.test.ts.
    game._tryLandmarkQuestion = () => false; // the Concertgebouw has a model, and may be asked about instead
    game._landmarkInView = () => undefined;
    game._sightAt = -1;
    game._lastDriveByAt = null; // the ride itself may just have opened one
    const route = game.routePath;
    game.routePath = null;
    game.quizFeedback = null;
    // Down the street in front of it: a card opens only for a building with a front within FRONTAGE_M of the path
    // (landmarkFrontage.ts), so the line runs 8 m off the outline. The nearest wall is 200 m ahead, over two seconds.
    const outline = landmark.footprint.flat();
    const west = Math.min(...outline.map((p: any) => p.x)), south = Math.max(...outline.map((p: any) => p.y));
    Object.assign(game.player, { x: west - 600, y: south + 24, angle: 0, speed: 260 });
    // A street card that has been up for six seconds (PREEMPT_AFTER_SECONDS).
    game._showLandmarkNotice({ id: 'street:test', name: 'Teststraat', detail: 'A street.' }, { kind: 'timed', seconds: 8 }, 'street');
    game._landmarkNoticeState.elapsed = 6;
    game._updateLandmarks(1 / 60);
    const opened = game._landmarkNotice?.id;
    game.routePath = route;
    return { opened, wanted: landmark.id, source: game._landmarkNoticeSource, mode: game.viewport?.mode, gate: game._teachingGate(), seen: game._seenLandmarks.has(landmark.id) };
  });
  expect(result.opened, JSON.stringify(result)).toBe(result.wanted);
});
