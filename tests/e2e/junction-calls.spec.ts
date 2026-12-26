import { expect, test, type Page } from '@playwright/test';

// Junction calls (src/canalRecall/game/junctionCall.ts), on for everyone at Medium: before a turn onto a street
// the rider has met, the route line stops at the corner and signs stand on the arms; steering is the answer.
// The rider is moved along the planned route, since a cloud browser is too slow to ride it.
const SHOTS = process.env.TEACH_SHOTS || '';
const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${test.info().project.name}-${name}.png` });
};

/** The Rijksmuseum to the Houseboat Museum on the bike (or by water nearby), with every street on the way already met. */
async function ride(page: Page, travel: 'car' | 'boat' = 'car') {
  await page.route(/3dbag|cesium3dtiles/i, route => route.abort());
  await page.goto(`/canal-drive/?travel=${travel}${SHOTS ? '&tier=high&governor=0&detailNotch=0' : ''}#race=52.3655,4.8880,52.3614,4.8884,52.3702,4.8826`);
  await page.waitForFunction(() => {
    const g = (window as any).canalRecallGame;
    return g?.state === 4 && !g._intro;
  }, null, { timeout: 240_000 });
  await page.evaluate(() => {
    const g = (window as any).canalRecallGame;
    g.routeDifficulty = 'medium';
    for (const name of new Set(g._routeNamesAhead(10).names as string[])) {
      if (name) g.recall.expose(g._recallFeatureAt(name, g.player.x, g.player.y));
    }
    g._metMemo = null;
    g._teachRide = { firstRide: false, metNames: [] };
    g.revealedNames.clear();
    g._beginJunctionCalls();
  });
}

/** Ride the route until `until` holds. */
const walk = (page: Page, until: 'call' | 'end') => page.evaluate(until => {
  const g = (window as any).canalRecallGame;
  const seen = { asked: '', calls: [] as string[], right: [] as string[], lit: 0, call: null as any };
  const path = g.routePath as Array<{ x: number; y: number }>;
  let from = 0;
  path.forEach((p, i) => { if (Math.hypot(p.x - g.player.x, p.y - g.player.y) < Math.hypot(path[from].x - g.player.x, path[from].y - g.player.y)) from = i; });
  for (let i = from; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    for (let d = 0; d < len; d += 9) {
      g.player.x = a.x + (b.x - a.x) * (d / len); g.player.y = a.y + (b.y - a.y) * (d / len);
      g.player.angle = Math.atan2(b.y - a.y, b.x - a.x); g.player.speed = 60; g.raceTime += 0.15;
      const open = g._junctionCall;
      for (let k = 0; k < 2; k++) g._updateCanalQuiz(0.07);
      if (g.quizPromptName) { seen.asked = g.quizPromptName; return seen; }
      if (!open && g._junctionCall) {
        seen.calls.push(g._junctionCall.to);
        if (until === 'call') {
          g._updateCanalQuiz(0.01);
          g._updateLiveRouteLine?.();
          const line = g._liveRoutePath ?? [], end = line[line.length - 1];
          seen.call = { ...g._junctionCall, line: g.quizFeedback, plaque: g.quizCurrentName, end, shown: g._routeLineShown() };
          return seen;
        }
      }
      if (open && !g._junctionCall) seen.right.push(open.to);
      if (g._junctionCall?.litUntil != null) seen.lit++;
    }
  }
  return seen;
}, until);

test('a turn onto a met street is answered by steering', async ({ page }) => {
  test.setTimeout(SHOTS ? 800_000 : 400_000);
  await ride(page);
  const first = await walk(page, 'call');
  console.log('call', JSON.stringify(first));
  expect(first.asked).toBe('');
  expect(first.call, 'the ride has a turn to call').toBeTruthy();
  expect(first.call.line).toContain(first.call.to);
  expect(first.call.shown).toBe(true);
  expect(Math.hypot(first.call.end.x - first.call.lineEnd.x, first.call.end.y - first.call.lineEnd.y), 'the line stops at the first side street').toBeLessThan(1);
  expect(first.call.lineEnd.at).toBeLessThanOrEqual(first.call.at);
  const others = new Set(first.call.signs.map((sign: { name: string }) => sign.name).filter((name: string) => name !== first.call.from));
  expect(others.size, 'another street to mistake it for').toBeGreaterThan(1);
  expect(first.call.signs.map((sign: { name: string }) => sign.name)).toContain(first.call.to);
  expect(first.call.signs.length).toBeGreaterThan(1);
  await page.waitForTimeout(SHOTS ? 200_000 : 0);
  await shot(page, 'call');
  if (SHOTS) {
    await page.evaluate(() => { (window as any).canalRecallGame.vectorMap.setCamView?.('fps'); });
    await page.waitForTimeout(60_000);
    await shot(page, 'call-handlebars');
  }

  const rest = await walk(page, 'end');
  console.log('rest', JSON.stringify(rest));
  expect(rest.asked, 'no card stops the bike').toBe('');
  expect(rest.lit, 'riding the route is never a wrong turn').toBe(0);
  expect(rest.right).toContain(first.call.to);
});

test('a wrong turn costs nothing: the right sign lights and the route bends back', async ({ page }) => {
  test.setTimeout(SHOTS ? 800_000 : 400_000);
  await ride(page);
  const { call } = await walk(page, 'call');
  expect(call).toBeTruthy();
  const after = await page.evaluate(call => {
    const g = (window as any).canalRecallGame;
    const before = { path: g.routePath, wrong: g.quizWrong ?? 0, attempts: g.quizAttempts };
    const go = (x: number, y: number, angle: number) => {
      g.player.x = x; g.player.y = y; g.player.angle = angle; g.raceTime += 0.2;
      for (let k = 0; k < 6; k++) g._updateCanalQuiz(0.1);
    };
    // Down another side street: from the call's first junction along the arm its sign stands on.
    const arm = call.signs.find((sign: any) => sign.name !== call.to && sign.name !== call.from);
    let foot = before.path[0], best = Infinity;
    for (let i = 0; i < before.path.length - 1; i++) {
      const p = before.path[i], q = before.path[i + 1], dx = q.x - p.x, dy = q.y - p.y;
      const t = Math.max(0, Math.min(1, ((arm.x - p.x) * dx + (arm.y - p.y) * dy) / (dx * dx + dy * dy || 1)));
      const at = { x: p.x + dx * t, y: p.y + dy * t }, d = Math.hypot(at.x - arm.x, at.y - arm.y);
      if (d < best) { best = d; foot = at; }
    }
    const angle = Math.atan2(arm.y - foot.y, arm.x - foot.x);
    for (let m = 0; m <= 80 && g._junctionCall?.litUntil == null; m += 2) go(foot.x + Math.cos(angle) * m * 3, foot.y + Math.sin(angle) * m * 3, angle);
    return {
      lit: g._junctionCall?.litUntil != null, line: g.quizFeedback, asked: g.quizPromptName || '',
      newPath: g.routePath !== before.path, attempts: g.quizAttempts - before.attempts, lineEnd: g._junctionLineEnd(),
    };
  }, call);
  console.log('wrong', JSON.stringify(after));
  await page.waitForTimeout(SHOTS ? 15_000 : 0);
  await shot(page, 'wrong');
  expect(after).toMatchObject({ lit: true, asked: '', newPath: true, attempts: 0, lineEnd: null });
  expect(after.line).toContain(call.to);
});

// Every call must be answerable by simply riding the planned route: a rider who does that is never told they are wrong.
/** `CALL_RIDES=60` for a wider sweep. */
const RIDES = Number(process.env.CALL_RIDES || 10);
for (const travel of ['car', 'boat'] as const) test(`ten rides by ${travel} that follow the route exactly get calls and never a wrong turn`, async ({ page }) => {
  test.setTimeout(400_000);
  await ride(page, travel);
  const out = await page.evaluate(RIDES => {
    const g = (window as any).canalRecallGame;
    g._updateRacing = () => {}; // only this loop moves the rider
    g._hasMetName = () => true;
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const PX = 3, home = { x: g.player.x, y: g.player.y };
    const near = g.track.segments.map((s: any) => s.points?.[0] && s.name ? s.points[0] : null)
      .filter((p: any) => p && Math.hypot(p.x - home.x, p.y - home.y) < 2000 * PX);
    const wrong: string[] = [], calls: string[] = [];
    let rides = 0, unanswered = 0;
    for (let tries = 0; rides < RIDES && tries < 1000; tries++) {
      const a = near[Math.floor(random() * near.length)], b = near[Math.floor(random() * near.length)];
      const metres = Math.hypot(a.x - b.x, a.y - b.y) / PX;
      if (metres < 700 || metres > 2000) continue;
      const path = g.track.findRoute(a, b);
      if (!path || path.length < 5) continue;
      rides++;
      g.routePath = path; g.track.finishPoint = b; g.player.x = a.x; g.player.y = a.y;
      g.revealedNames.clear(); g.learnedNames.clear();
      g._teachRide = { firstRide: false, metNames: [] };
      g._beginJunctionCalls();
      for (let i = 0; i < path.length - 1; i++) {
        const p = path[i], q = path[i + 1], len = Math.hypot(q.x - p.x, q.y - p.y);
        for (let k = 0; k < len; k += 15) {
          g.player.x = p.x + (q.x - p.x) * k / len; g.player.y = p.y + (q.y - p.y) * k / len;
          g.player.angle = Math.atan2(q.y - p.y, q.x - p.x); g.raceTime += 0.8;
          const before = g._junctionCall, wasLit = before && before.litUntil !== null;
          g._updateJunctionCall();
          const now = g._junctionCall;
          if (!before && now) calls.push(`${now.from} > ${now.to}`);
          if (before && now === before && !wasLit && now.litUntil !== null) {
            wrong.push(`${now.from} > ${now.to}, on ${g._routeQuestionRoadName(g.player.angle)}: ${g.quizFeedback}`);
            g._junctionCall = null; g.routePath = path;
          }
        }
      }
      if (g._junctionCall) unanswered++;
    }
    return { rides, calls, wrong, unanswered };
  }, RIDES);
  console.log('rides', JSON.stringify(out));
  expect(out.rides).toBe(RIDES);
  expect(out.calls.length).toBeGreaterThan(5);
  expect(out.wrong).toEqual([]);
});
