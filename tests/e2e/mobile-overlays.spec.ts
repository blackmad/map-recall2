// The phone overlays: the recall question, the arrival card, and the utility
// panels. None of these were reachable by the `iphone` project until the page
// stopped overflowing horizontally (see HISTORY.md, item 14b), so none of them
// had ever been exercised at a phone's size.
//
// These assert the two properties the driving screen's layout suite cannot,
// because they are DOM overlays over a canvas: that an overlay never covers the
// controls or the answer, and that every action on a phone is reachable by
// touch rather than by a key a phone does not have.

import { expect, Page, test } from '@playwright/test';
import { openRoute } from './helpers';

type OverlayGame = {
  state: number;
  player: { x: number; y: number } | null;
  viewport: { width: number; height: number; mode: string };
  routeOptions: { answerMode: string };
  hud: { drawStick: (...args: unknown[]) => void; drawStreetPad: (...args: unknown[]) => void };
  input: { dpad: { cx: number; cy: number; buttons: Record<'left' | 'right' | 'back', { x: number; y: number; width: number; height: number }> | null } | null };
  canvas: HTMLCanvasElement;
  camera: { rotation: number };
  _finishButtonBounds?: Array<{ x: number; y: number; w: number; h: number; id: string }>;
  _overlayOpen: () => boolean;
  _openQuizPrompt: (options: Record<string, unknown>) => void;
  _render: () => void;
  _shareUrl: string | null;
};

declare global {
  interface Window { canalRecallGame: OverlayGame }
  /** Logical canvas width: a top-level `let` in constants.js, not a window property. */
  const CANVAS_W: number;
}

// Only the phone project cares: the desktop layout has no d-pad and keeps its
// keyboard actions.
test.beforeEach(async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone', 'phone-only overlay behaviour');
});

async function drive(page: Page, controlMode?: 'street' | 'relative' | 'absolute'): Promise<void> {
  await openRoute(page, { travelMode: 'car', controlMode });
}

/** Settings are on the pause card, behind the one button of a ride. */
async function openSettings(page: Page): Promise<void> {
  // The ride can still be loading, and its start ends a pause: then pause once more.
  await expect(async () => {
    if (!await page.locator('#pause-card').isVisible()) await page.locator('#open-pause').click({ timeout: 8000 });
    await page.locator('[data-pause-action="settings"]').click({ timeout: 8000 });
  }).toPass({ timeout: 50_000 });
}

/** Did this frame draw the touch controls (the street pad or the stick)? */
async function padDrawn(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const game = window.canalRecallGame;
    let drawn = false;
    const stick = game.hud.drawStick.bind(game.hud);
    const street = game.hud.drawStreetPad.bind(game.hud);
    game.hud.drawStick = ((...args: unknown[]) => { drawn = true; return stick(...args); }) as typeof game.hud.drawStick;
    game.hud.drawStreetPad = ((...args: unknown[]) => { drawn = true; return street(...args); }) as typeof game.hud.drawStreetPad;
    try { game._render(); } finally { game.hud.drawStick = stick; game.hud.drawStreetPad = street; }
    return drawn;
  });
}

test('the phone gets a compact layout and the street pad while driving', async ({ page }) => {
  await drive(page);
  expect(await page.evaluate(() => window.canalRecallGame.viewport.mode)).toBe('compact');
  expect(await page.evaluate(() => window.canalRecallGame.controlMode), 'a phone follows the street by default').toBe('street');
  expect(await padDrawn(page), 'the pad is the only way to steer').toBe(true);
});

// Named regression (user report 2026-10-29, the stick was "not fun to use
// and kind of nauseating"). The phone default now follows the street: parked
// until the first press, then the bike rides on by itself, a tap on ◀/▶
// queues the next turn, and a tap on the back bar turns round.
test('street pad: parked until pressed, then rides on, queues a turn, and back turns round', async ({ page }) => {
  await drive(page);
  await page.evaluate(() => {
    const game = window.canalRecallGame as unknown as Record<string, unknown>;
    game._updateCanalQuiz = () => {};
    game._updateBridgeQuiz = () => {};
  });
  const cdp = await page.context().newCDPSession(page);
  const layout = () => page.evaluate(() => {
    const game = window.canalRecallGame;
    const rect = game.canvas.getBoundingClientRect();
    const scale = rect.width / CANVAS_W;
    const rects = game.input.dpad!.buttons!;
    const centre = (r: { x: number; y: number; width: number; height: number }) => ({ x: rect.left + (r.x + r.width / 2) * scale, y: rect.top + (r.y + r.height / 2) * scale });
    return { left: centre(rects.left), right: centre(rects.right), back: rects.back && centre(rects.back) };
  });
  const buttons = await layout();
  expect(buttons.back, 'no turning round before setting off').toBeNull();
  const pose = () => page.evaluate(() => {
    const p = window.canalRecallGame.player as unknown as { x: number; y: number; angle: number; speed: number; streetFollowView: { queuedTurn: number; turning: boolean } | null };
    return { x: p.x, y: p.y, angle: p.angle, speed: p.speed, queued: p.streetFollowView?.queuedTurn ?? 0, turning: !!p.streetFollowView?.turning };
  });
  const tap = async (at: { x: number; y: number }, ms = 120) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: at.x, y: at.y, id: 1 }] });
    await page.waitForTimeout(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const start = await pose();
  await page.waitForTimeout(800);
  const still = await pose();
  expect(Math.hypot(still.x - start.x, still.y - start.y), 'the ride starts parked, so the rider can look first').toBeLessThan(3);
  // Queued, or already taken where a street opened on that side.
  await tap(buttons.left);
  const left = await pose();
  expect(left.queued === -1 || left.turning, 'a tap on ◀ queues a left and sets off').toBe(true);
  // By the ride's own clock: a machine without a graphics card rides slower than the clock on the wall.
  const clock = () => page.evaluate(() => (window.canalRecallGame as unknown as { raceTime: number }).raceTime);
  const set = await clock();
  await expect.poll(async () => await clock() - set, { timeout: 45_000 }).toBeGreaterThan(1.5);
  const rolled = await pose();
  expect(Math.hypot(rolled.x - start.x, rolled.y - start.y), 'then the bike rides along the street by itself').toBeGreaterThan(30);
  await tap(buttons.right);
  const right = await pose();
  expect(right.queued === 1 || right.turning, 'a tap on ▶ queues a right').toBe(true);
  const before = await pose();
  await tap((await layout()).back!);
  // The furthest it swings either way: a right already begun counts against the turn round in a plain sum.
  let turned = 0, most = 0, least = 0, last = before.angle, slowest = Infinity;
  const until = await clock() + 3, giveUp = Date.now() + 45_000;
  for (let ridden = 0; ridden < until && Date.now() < giveUp; ridden = await clock()) {
    await page.waitForTimeout(100);
    const now = await pose();
    const step = Math.atan2(Math.sin(now.angle - last), Math.cos(now.angle - last));
    turned += step;
    most = Math.max(most, turned); least = Math.min(least, turned);
    last = now.angle;
    slowest = Math.min(slowest, now.speed);
  }
  // Round onto the street's own line, which need not be exactly 180°.
  expect((most - least) * 180 / Math.PI, 'a tap on back swings the bike round').toBeGreaterThan(120);
  expect(slowest, 'without rolling backwards').toBeGreaterThanOrEqual(0);
});

test('a recall question hides the stick and leaves the vehicle visible', async ({ page }) => {
  await drive(page);
  await page.evaluate(() => {
    const game = window.canalRecallGame;
    game.routeOptions.answerMode = 'multiple';
    game._openQuizPrompt({
      kind: 'route', name: 'Prinsengracht', subject: 'water',
      question: 'Which canal are you on?', context: 'Following it since the Westerkerk.',
      choices: ['Prinsengracht', 'Keizersgracht', 'Herengracht', 'Brouwersgracht'],
    });
  });
  await expect(page.locator('#canal-card')).toBeVisible();

  // The vehicle is stopped behind the card, so a pad under it is dead controls.
  expect(await page.evaluate(() => window.canalRecallGame._overlayOpen())).toBe(true);
  expect(await padDrawn(page), 'no stick is drawn under the question card').toBe(false);

  // Being asked which canal you are on while the card covers the canal you are
  // on is the one thing this screen must not do. The vehicle sits at the centre
  // of the screen, so the card has to start below it.
  const { cardTop, centreY } = await page.evaluate(() => ({
    cardTop: document.querySelector('#canal-card')!.getBoundingClientRect().top,
    centreY: window.innerHeight / 2,
  }));
  expect(cardTop, 'the question card starts below the vehicle').toBeGreaterThan(centreY);

  // All four answers are reachable, at a real touch size.
  const choices = page.locator('#canal-choices button');
  await expect(choices).toHaveCount(4);
  for (let index = 0; index < 4; index++) {
    const box = (await choices.nth(index).boundingBox())!;
    expect(box.height, `choice ${index + 1} is a real touch target`).toBeGreaterThanOrEqual(40);
    expect(box.y + box.height).toBeLessThanOrEqual(await page.evaluate(() => window.innerHeight) + 1);
  }
});

test('the arrival card offers tappable actions, not keys a phone does not have', async ({ page }) => {
  await drive(page);
  await page.evaluate(() => {
    const game = window.canalRecallGame;
    game._shareUrl = 'https://example.test/route';
    game.state = 5; // FINISHED
  });
  // The card is a page element since 2026-12-17: its buttons are measured once it is on the page.
  await page.waitForFunction(() => (window.canalRecallGame._finishButtonBounds ?? []).length >= 3, null, { timeout: 10_000 });
  const buttons = await page.evaluate(() => window.canalRecallGame._finishButtonBounds ?? []);
  // In a run (G1, chained-run.spec.ts) End run shares the primary row.
  expect(buttons.map(button => button.id).filter(id => id !== 'end')).toEqual(['again', 'route', 'copy']);
  const viewport = await page.evaluate(() => window.canalRecallGame.viewport);
  for (const button of buttons) {
    expect(button.h, `${button.id} is a real touch target`).toBeGreaterThanOrEqual(44);
    expect(button.x, `${button.id} starts on screen`).toBeGreaterThanOrEqual(0);
    expect(button.x + button.w, `${button.id} ends on screen`).toBeLessThanOrEqual(viewport.width);
    expect(button.y + button.h, `${button.id} is above the bottom edge`).toBeLessThanOrEqual(viewport.height);
  }
});

test('the settings panel keeps its Done button on screen', async ({ page }) => {
  await drive(page);
  await openSettings(page);
  const done = page.locator('#settings-panel .utility-close');
  await expect(done).toBeVisible();
  const box = (await done.boundingBox())!;
  const height = await page.evaluate(() => window.innerHeight);
  // It used to be clipped off the bottom of an over-tall centred card.
  expect(box.y + box.height).toBeLessThanOrEqual(height + 1);
  expect(box.height).toBeGreaterThanOrEqual(44);
  await done.click();
  await expect(page.locator('#settings-panel')).toBeHidden();
});

// Named regression (2026-09-26): in-ride settings were a column of native
// selects and bare checkboxes, unlike the tile buttons of route setup. Both now
// render the same RideOptions, so the panel has tiles and no dropdowns.
test('ride settings use the same tile buttons as route setup', async ({ page }) => {
  await drive(page);
  await openSettings(page);
  const panel = page.locator('#settings-panel');
  await expect(panel.locator('select')).toHaveCount(0);
  const point = panel.locator('[data-choice="live-controls:absolute"]');
  await point.click();
  await expect(point).toHaveClass(/active/);
  await expect(page.locator('#route-setup [data-choice="controls:absolute"]')).toHaveClass(/active/);
  const minimap = panel.locator('label.toggle-tile', { has: page.locator('#live-minimap') });
  const wasOn = await page.locator('#live-minimap').isChecked();
  await minimap.click();
  await expect(page.locator('#live-minimap')).toBeChecked({ checked: !wasOn });
  await expect(minimap).toHaveClass(wasOn ? /^(?!.*active)/ : /active/);
});

// Named regression (2026-09-26): on a phone the setup rail clipped Difficulty
// exactly at its label, so nothing said the list went on — and the backdrop
// photo spent a sixth of the screen below Start.
test('phone setup shows every main choice above Start, and says when it scrolls', async ({ page }) => {
  await page.goto('/canal-drive/');
  await expect(page.locator('#route-card')).toBeVisible();
  const fits = await page.evaluate(() => {
    const scroll = document.querySelector('#route-setup .enamel-setup-scroll')!.getBoundingClientRect();
    const hard = document.querySelector('[data-choice="difficulty:hard"]')!.getBoundingClientRect();
    return { hardBottom: hard.bottom, scrollBottom: scroll.bottom };
  });
  expect(fits.hardBottom, 'Difficulty is fully visible above the Start footer').toBeLessThanOrEqual(fits.scrollBottom);
  await expect(page.locator('.enamel-setup-vista')).toBeHidden();

  // A shorter phone overflows: the cue appears and goes away at the end.
  await page.setViewportSize({ width: 360, height: 560 });
  const cue = page.locator('#route-setup .setup-scroll-cue');
  await expect(cue).toBeVisible();
  await page.locator('#route-setup .enamel-setup-scroll').evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect(cue).toBeHidden();
});

// Named regression (2026-09-26): "even in absolute mode I can't reliably go
// east". Touch auto-throttle turned a rightward press into north-east.
// Absolute mode points in screen directions. Since chase became the default
// view (2026-10-22) the map is held at the ride's starting bearing rather than
// north-up, so "right" is screen-right, not world east: the test used to
// assert a north-up map and failed on main from then on.
test('absolute mode: holding the stick right drives screen-right, and the map holds still', async ({ page }) => {
  await drive(page, 'absolute');
  const origin = await page.evaluate(() => {
    const game = window.canalRecallGame;
    const pad = game.input.dpad!;
    const rect = game.canvas.getBoundingClientRect();
    // Stick coordinates are logical canvas units (CANVAS_W), not backing pixels.
    const scale = rect.width / CANVAS_W;
    return { x: rect.left + pad.cx * scale, y: rect.top + pad.cy * scale, rotation: game.camera.rotation };
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: origin.x, y: origin.y, id: 1 }] });
  for (let step = 1; step <= 4; step++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: origin.x + step * 25, y: origin.y, id: 1 }] });
  }
  await page.waitForTimeout(1500);
  const after = await page.evaluate(() => {
    const game = window.canalRecallGame;
    const player = game.player as unknown as { angle: number };
    return { angle: player.angle, rotation: game.camera.rotation };
  });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  expect(Math.abs(wrap(after.rotation - origin.rotation)), 'absolute mode holds the map still while steering').toBeLessThan(0.01);
  // Screen-right in world terms is the camera's rotation (screenToWorldAngle).
  // Road assist may bend it along a street within 55°; never a quarter-turn off.
  const offRight = wrap(after.angle - after.rotation);
  expect(Math.abs(offRight), `heading is ${(offRight * 180 / Math.PI).toFixed(0)}° off screen-right`).toBeLessThan((55 * Math.PI) / 180);
});

// Named regression (UI review 2026-09-26): a wrong answer was one amber line
// (~1.7:1 on paper) below the choices — under the fold in landscape — and the
// buttons never showed which was right. The miss is the lesson.
test('a wrong answer marks the right choice and puts readable feedback under the question', async ({ page }) => {
  await drive(page);
  await page.evaluate(() => {
    const game = window.canalRecallGame;
    game.routeOptions.answerMode = 'multiple';
    game._openQuizPrompt({
      kind: 'route', name: 'Prinsengracht', subject: 'water',
      question: 'Which canal are you on?', context: 'Following it since the Westerkerk.',
      choices: ['Prinsengracht', 'Keizersgracht', 'Herengracht', 'Brouwersgracht'],
    });
  });
  await page.locator('#canal-choices button', { hasText: 'Keizersgracht' }).click();
  await expect(page.locator('#canal-card')).toHaveClass(/answered/);
  await expect(page.locator('#canal-choices button.is-correct')).toHaveText(/Prinsengracht/);
  await expect(page.locator('#canal-choices button.is-wrong')).toHaveText(/Keizersgracht/);
  const layout = await page.evaluate(() => {
    const feedback = document.querySelector('#canal-feedback')!;
    const heading = document.querySelector('#canal-card h2')!;
    const choices = document.querySelector('#canal-choices')!;
    const colour = getComputedStyle(feedback).color;
    return {
      text: feedback.textContent,
      colour,
      afterHeading: heading.getBoundingClientRect().bottom <= feedback.getBoundingClientRect().top,
      beforeChoices: feedback.getBoundingClientRect().bottom <= choices.getBoundingClientRect().top,
    };
  });
  expect(layout.text).toContain('Prinsengracht');
  expect(layout.afterHeading && layout.beforeChoices, 'feedback sits between the question and the choices').toBe(true);
  const [red, green, blue] = layout.colour.match(/\d+/g)!.map(Number);
  expect((red + green + blue) / 3, `feedback is dark ink on the white plate, not the old amber (${layout.colour})`).toBeLessThan(60);
});

// Named regression (UI review 2026-09-26): the phone HUD could latch the
// pre-settle 980 px layout and draw everything at ~47% (5 px text), and the
// pause card was 78% black with an invisible "New route" caption.
test('the phone HUD lays out for the real screen, and pause is a paper card', async ({ page }) => {
  await drive(page);
  const sizes = await page.evaluate(() => ({
    viewportCss: (window.canalRecallGame.viewport as unknown as { cssWidth: number }).cssWidth,
    inner: window.innerWidth,
  }));
  expect(sizes.viewportCss, 'the HUD is laid out for the settled window width').toBe(sizes.inner);

  await page.evaluate(() => { (window.canalRecallGame as unknown as { state: number }).state = 6; });
  const centre = await page.locator('#pause-card').evaluate(el => {
    const [r, g, b] = getComputedStyle(el).backgroundColor.match(/\d+/g)!.map(Number);
    return (r + g + b) / 3;
  });
  expect(centre, 'the pause card is light paper, not a black plate').toBeGreaterThan(200);
});

// Named regressions (UI review leftovers, 2026-09-26).
test('the knowledge review opens mid-ride and returns to the ride', async ({ page }) => {
  await drive(page);
  await openSettings(page);
  await page.locator('#live-knowledge-button').click();
  const review = page.locator('#knowledge-review');
  await expect(review).toBeVisible();
  await expect(review.locator('.knowledge-back')).toHaveText(/Back to ride/);
  await page.keyboard.press('Escape');
  await expect(review).toHaveCount(0);
  // Its Escape belongs to it: the settings under it stay open.
  await expect(page.locator('#settings-panel')).toBeVisible();
  await expect(page.locator('#live-knowledge-button')).toBeFocused();
});

test('a landscape phone docks the question beside the vehicle, not under it', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await drive(page);
  await page.evaluate(() => {
    const game = window.canalRecallGame;
    game.routeOptions.answerMode = 'multiple';
    game._openQuizPrompt({
      kind: 'route', name: 'Prinsengracht', subject: 'water',
      question: 'Which canal are you on?', context: '',
      choices: ['Prinsengracht', 'Keizersgracht', 'Herengracht', 'Brouwersgracht'],
    });
  });
  const card = (await page.locator('#canal-card').boundingBox())!;
  expect(card.width, 'a side card, not a full-width sheet').toBeLessThanOrEqual(844 * 0.5);
  const centreX = 844 / 2;
  expect(card.x >= centreX || card.x + card.width <= centreX, 'the card clears the vehicle at the centre').toBe(true);
  expect(card.y + card.height).toBeLessThanOrEqual(391);
});

// Named regression (2026-09-27): on a phone the next question's choices came up
// with one already tinted. Touch leaves `:hover` latched at the last tap point,
// so the fresh button under the finger read as a highlighted answer before any
// pick. Every choice must look alike until you answer.
test('a new question shows every choice alike, with no hover left over from the last tap', async ({ page }) => {
  await drive(page);
  const ask = (name: string, choices: string[]) => page.evaluate(({ name, choices }) => {
    const game = window.canalRecallGame;
    game.routeOptions.answerMode = 'multiple';
    game._openQuizPrompt({
      kind: 'route', name, subject: 'water',
      question: 'Which canal are you on?', context: 'Following it.',
      choices,
    });
  }, { name, choices });
  const names = ['Prinsengracht', 'Keizersgracht', 'Herengracht', 'Brouwersgracht'];
  await ask('Prinsengracht', names);
  const tapped = page.locator('#canal-choices button', { hasText: 'Keizersgracht' });
  const box = (await tapped.boundingBox())!;
  await tapped.tap();
  await expect(page.locator('#canal-card')).toHaveClass(/answered/);
  // iOS Safari keeps `:hover` at the lifted finger; emulated Chromium does
  // not, so park the pointer there to stand in for it.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  // Ask again: a fresh button always lands under the last tap point.
  for (let round = 0; round < 4; round++) {
    await ask('Herengracht', names);
    const looks = await page.locator('#canal-choices button').evaluateAll(buttons => buttons.map(button => {
      const style = getComputedStyle(button);
      return `${style.backgroundColor}|${style.borderColor}|${style.color}`;
    }));
    expect(new Set(looks).size, `round ${round}: ${looks.join(', ')}`).toBe(1);
  }
});

// Named regression (David 2026-12-31, "this UI is chaos"): settings, help, "Report a problem" and the build number
// stood over the city at the start and after every tap on the map. A phone's ride has one pause button; its card holds the rest.
test('a ride shows one pause button, and its card holds settings, help and the report', async ({ page }) => {
  // The real start: a state set by hand is set again once the ride has loaded, which would end the pause.
  await openRoute(page, { travelMode: 'car', enterRacing: false });
  await expect.poll(() => page.evaluate(() => window.canalRecallGame.state), { timeout: 90_000 }).toBe(4);
  const shown = () => page.evaluate(() => [...document.querySelectorAll('#utility-buttons > *')]
    .filter(el => (el as HTMLElement).checkVisibility({ opacityProperty: true })).map(el => el.id));
  await expect.poll(shown).toEqual(['open-pause']);
  await page.touchscreen.tap(195, 260);
  await page.waitForTimeout(300);
  expect(await shown(), 'a tap on the map brings nothing else').toEqual(['open-pause']);
  await page.locator('#open-pause').tap();
  await expect(page.locator('#pause-card')).toBeVisible();
  expect(await shown()).toEqual([]);
  await page.locator('[data-pause-action="help"]').tap();
  await expect(page.locator('#help-panel')).toBeVisible();
  await page.evaluate(() => (window.canalRecallGame as unknown as { _closeUtilityPanels(): void })._closeUtilityPanels());
  await page.locator('[data-pause-action="report"]').tap();
  await expect(page.locator('#cf-text')).toBeVisible();
  await page.locator('.cf-close').tap();
  await page.locator('[data-pause-action="resume"]').tap();
  await expect(page.locator('#pause-card')).toHaveCount(0);
  await expect.poll(shown).toEqual(['open-pause']);
});

// Named regression (teaser capture 2026-10-22, 390×844): a map tap or a key
// press revealed the corner cluster over an open question, and "Report a
// problem" covered the fourth answer, settings and help covered "No idea".
// Long answer names make the card its tallest. Checked at 360×740 too.
for (const size of [{ width: 390, height: 844 }, { width: 360, height: 740 }]) {
  test(`the corner cluster never reveals over a question card (${size.width}x${size.height})`, async ({ page }) => {
    await page.setViewportSize(size);
    await drive(page);
    await page.evaluate(() => {
      const game = window.canalRecallGame;
      game.routeOptions.answerMode = 'multiple';
      game._openQuizPrompt({
        kind: 'route', name: 'Eerste Constantijn Huygensstraat', subject: 'street',
        question: 'Which street are you on now?', context: 'The street name changed',
        choices: ['Nieuwe Keizersgracht', 'Oudezijds Achterburgwal', 'Prins Hendrikkade', 'Eerste Constantijn Huygensstraat'],
      });
    });
    await expect(page.locator('#canal-card')).toBeVisible();
    await page.touchscreen.tap(size.width / 2, size.height * 0.3);
    await page.keyboard.press('x');
    await page.waitForTimeout(400);
    const report = await page.evaluate(() => {
      const util = document.getElementById('utility-buttons')!;
      const hits = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const card = document.getElementById('canal-card')!.getBoundingClientRect();
      const shown = [...util.children].filter(child => (child as HTMLElement).offsetWidth > 0
        && getComputedStyle(child).opacity !== '0' && getComputedStyle(child).pointerEvents !== 'none');
      return { overlapping: shown.filter(child => hits(child.getBoundingClientRect(), card)).map(child => child.id || child.className) };
    });
    expect(report.overlapping, 'no utility button is live over the question card').toEqual([]);
    await page.screenshot({ path: `artifacts/mobile-overlays/question-cluster-${size.width}x${size.height}.png` });
  });
}

// Named regression (user report 2026-09-28, "can't really turn around").
// Measured before: full left for 3 s turned 12° and locked off the street;
// pulling back reversed in circles. Now full lock turns right round within
// the street, and straight back stops and swings the bike 180° without
// ever rolling backwards.
test('relative stick: full lock turns right round, and pulling back turns about without reversing', async ({ page }) => {
  await drive(page, 'relative');
  // A question opening mid-turn freezes the bike; this is about steering.
  await page.evaluate(() => {
    const game = window.canalRecallGame as unknown as Record<string, unknown>;
    game._updateCanalQuiz = () => {};
    game._updateBridgeQuiz = () => {};
  });
  const cdp = await page.context().newCDPSession(page);
  const origin = await page.evaluate(() => {
    const game = window.canalRecallGame;
    const pad = game.input.dpad!;
    const rect = game.canvas.getBoundingClientRect();
    const scale = rect.width / CANVAS_W;
    const ui = (window as unknown as { CanalRecallUi: { stickRadius: (p: unknown) => number } }).CanalRecallUi;
    return { x: rect.left + pad.cx * scale, y: rect.top + pad.cy * scale, r: ui.stickRadius(pad) * scale };
  });
  const heading = () => page.evaluate(() => (window.canalRecallGame.player as unknown as { angle: number }).angle);
  const speed = () => page.evaluate(() => (window.canalRecallGame.player as unknown as { speed: number }).speed);
  const hold = async (dx: number, dy: number, ms: number) => {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: origin.x, y: origin.y, id: 1 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: origin.x + dx * origin.r, y: origin.y + dy * origin.r, id: 1 }] });
    let turned = 0, last = await heading(), slowest = Infinity;
    for (let t = 0; t < ms; t += 100) {
      await page.waitForTimeout(100);
      const now = await heading();
      turned += Math.atan2(Math.sin(now - last), Math.cos(now - last));
      last = now;
      slowest = Math.min(slowest, await speed());
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    return { turned: Math.abs(turned) * 180 / Math.PI, slowest };
  };
  await hold(0, -0.6, 1500); // get moving
  const lock = await hold(-1, 0, 3500);
  expect(lock.turned, 'full lock keeps turning instead of locking to the street').toBeGreaterThan(150);
  const about = await hold(0, 1, 2500);
  expect(about.turned, 'straight back swings the bike round').toBeGreaterThan(120);
  expect(about.slowest, 'and never rolls it backwards').toBeGreaterThanOrEqual(0);
});

// Named regression (user report 2026-09-29, "if I need to execute a 180 and
// I'm stuck, because turning also tries to go forward, my bike was struggling
// to turn around"). A hard-turn cruise still rolled a stopped bike forward
// into the kerb. Hard sideways while stopped now pivots on the spot.
test('relative stick: hard sideways from a standstill pivots on the spot', async ({ page }) => {
  await drive(page, 'relative');
  await page.evaluate(() => {
    const game = window.canalRecallGame as unknown as Record<string, unknown>;
    game._updateCanalQuiz = () => {};
    game._updateBridgeQuiz = () => {};
    const player = game.player as { speed: number; vx: number; vy: number };
    player.speed = 0; player.vx = 0; player.vy = 0;
  });
  const cdp = await page.context().newCDPSession(page);
  const origin = await page.evaluate(() => {
    const game = window.canalRecallGame;
    const pad = game.input.dpad!;
    const rect = game.canvas.getBoundingClientRect();
    const scale = rect.width / CANVAS_W;
    const ui = (window as unknown as { CanalRecallUi: { stickRadius: (p: unknown) => number } }).CanalRecallUi;
    return { x: rect.left + pad.cx * scale, y: rect.top + pad.cy * scale, r: ui.stickRadius(pad) * scale };
  });
  const pose = () => page.evaluate(() => {
    const p = window.canalRecallGame.player as unknown as { x: number; y: number; angle: number };
    return { x: p.x, y: p.y, angle: p.angle };
  });
  const start = await pose();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: origin.x, y: origin.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: origin.x + origin.r, y: origin.y, id: 1 }] });
  let turned = 0, last = start.angle;
  for (let t = 0; t < 1200; t += 100) {
    await page.waitForTimeout(100);
    const now = (await pose()).angle;
    turned += Math.atan2(Math.sin(now - last), Math.cos(now - last));
    last = now;
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const end = await pose();
  expect(Math.abs(turned) * 180 / Math.PI, 'a second of hard right swings well past 90°').toBeGreaterThan(120);
  expect(Math.hypot(end.x - start.x, end.y - start.y), 'without rolling into the kerb').toBeLessThan(8);
});
