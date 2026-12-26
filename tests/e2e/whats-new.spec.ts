import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { newestFirst } from '../../src/canalRecall/whatsNewLanded.ts';

test('whats-new landing page shows counts, a drawn 3D card, and fits the viewport', async ({ page }) => {
  await page.goto('/canal-drive/whats-new.html');
  await page.waitForFunction(() => (window as any).whatsNew?.ready === true, undefined, { timeout: 30_000 });

  for (const key of ['covered', 'landmarks', 'ordinary', 'rows', 'designs', 'fronts', 'tris', 'week']) {
    const text = (await page.locator(`[data-k="${key}"]`).textContent()) ?? '';
    expect(text, key).toMatch(/\d/);
  }
  expect(Number((await page.locator('[data-k="landmarks"]').textContent())!.replace(/,/g, ''))).toBeGreaterThan(100);

  const cards = page.locator('#feed article.card');
  expect(await cards.count()).toBeGreaterThan(5);
  await expect(page.locator('#wip .wip').first()).toBeAttached();

  // Cards load their model lazily when scrolled near; the feed now starts below the fold.
  await cards.first().scrollIntoViewIfNeeded();
  await expect(cards.first().locator('.ph')).toHaveClass(/hide/, { timeout: 60_000 });
  const painted = await cards.first().locator('canvas').evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });
  expect(painted).toBeGreaterThan(500);

  await page.getByRole('button', { name: 'Ordinary', exact: true }).click();
  const kinds = await page.locator('#feed .badge').allTextContents();
  expect(kinds.every(k => k !== 'Landmark')).toBe(true);
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await page.locator('#q').fill('zzzz-no-such-building');
  await expect(page.locator('#feed .empty')).toBeVisible();
  // The two Kinderbrug groups, held after the 2026-10-17 review, are back as photo reconstructions.
  await page.locator('#q').fill('Kinderbrug');
  await expect(page.locator('#feed .empty')).toBeHidden();
  await page.locator('#q').fill('');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('whats-new plan view: #plan deep link, ordered phases, In progress from coverage-plan.json', async ({ page }) => {
  const plan = JSON.parse(readFileSync(join(process.cwd(), 'public/canal-drive/coverage-plan.json'), 'utf8'));
  const queueRequests: string[] = [];
  page.on('request', r => { if (r.url().includes('poi-work-queue')) queueRequests.push(r.url()); });

  await page.goto('/canal-drive/whats-new.html#plan');
  await page.waitForFunction(() => (window as any).whatsNew?.ready === true, undefined, { timeout: 30_000 });

  await expect(page.locator('#plan-sec')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Plan', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#feed article.card')).toHaveCount(0);
  await expect(page.locator('#changes-sec')).toBeHidden();
  await expect(page.locator('#plan-updated')).toHaveText(/^Updated \d{1,2} [A-Z][a-z]+ \d{4}$/);
  await expect(page.locator('#plan-intro')).toHaveText(plan.intro);
  await expect(page.locator('#plan-principles li')).toHaveCount(plan.principles.length);

  const phases = page.locator('#plan-phases > li.phase');
  await expect(phases).toHaveCount(plan.phases.length);
  const orders = await phases.evaluateAll(els => els.map(e => Number((e as HTMLElement).dataset.order)));
  expect(orders).toEqual([...orders].sort((a, b) => a - b));
  const first = [...plan.phases].sort((a: any, b: any) => a.order - b.order)[0];
  await expect(phases.first().locator('h3')).toHaveText(first.title);
  await expect(phases.first().locator('.pri')).toHaveText(first.priority);
  await expect(phases.first().locator('.pst')).toHaveText('In progress');
  // Every status the plan uses shows (a plan may have no 'next' phase while that phase is in progress).
  const STATUS_LABEL: Record<string, string> = { next: 'Next', ongoing: 'Ongoing', later: 'Later' };
  for (const status of [...new Set(plan.phases.map((p: any) => STATUS_LABEL[p.status]).filter(Boolean))] as string[]) await expect(page.locator('#plan-phases .pst', { hasText: status }).first()).toBeVisible();
  await expect(phases.first().locator('ul li')).toHaveCount(first.items.length);

  // In progress now comes from coverage-plan.json, linked to GitHub issues where one exists.
  const wip = page.locator('#wip .wip');
  await expect(wip).toHaveCount(plan.inProgress.length);
  const withIssue = plan.inProgress.find((t: any) => t.issue);
  await expect(page.locator(`#wip a[href="https://github.com/blackmad/map-recall2/issues/${withIssue.issue}"]`)).toContainText(withIssue.name);
  await expect(page.locator('#wip a')).toHaveCount(plan.inProgress.filter((t: any) => t.issue).length);
  await expect(page.locator('#foot')).toHaveText(`${plan.inProgress.length} items in progress.`);
  expect(queueRequests).toEqual([]);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);

  // Leaving the plan drops the hash and brings the model feed back; the Plan tab restores it.
  await page.getByRole('button', { name: 'All', exact: true }).click();
  await expect(page.locator('#plan-sec')).toBeHidden();
  await expect(page.locator('#feed article.card').first()).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await page.getByRole('button', { name: 'Plan', exact: true }).click();
  await expect(page.locator('#plan-sec')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('#plan');
});

test('whats-new changes list pages back through every older note', async ({ page }) => {
  const notes = JSON.parse(readFileSync(join(process.cwd(), 'public/canal-drive/whats-new-notes.json'), 'utf8')).notes
    .filter((n: { date?: string; title?: string }) => n && n.date && n.title);
  await page.goto('/canal-drive/whats-new.html');
  const items = page.locator('#changes .changes > li');
  await expect(items).toHaveCount(Math.min(12, notes.length));
  const more = page.locator('#changes-more');
  if (notes.length <= 12) { await expect(more).toBeHidden(); return; }
  await expect(more).toHaveText(`Show older changes (${(notes.length - 12).toLocaleString('en')} more)`);
  await more.click();
  await expect(items).toHaveCount(Math.min(24, notes.length));
  const landed = JSON.parse(readFileSync(join(process.cwd(), 'public/canal-drive/whats-new-landed.json'), 'utf8'));
  const oldest = newestFirst(notes as { date: string; title: string }[], landed).at(-1)!;
  while (await more.isVisible()) await more.click();
  await expect(items).toHaveCount(notes.length);
  await expect(items.last().locator('b')).toHaveText(oldest.title);
});

test('the newest landing stands on its own at the top, whatever day its notes were written', async ({ page }) => {
  const notes = [{ date: '2026-12-26', title: 'Live this morning', text: '…' }, { date: '2026-12-25', title: 'Written yesterday, live tonight', text: '…' }, { date: '2026-12-25', title: 'Live yesterday', text: '…' }];
  const more = Array.from({ length: 20 }, (_, i) => ({ date: '2026-12-24', title: `Tonight ${i}`, text: '…' }));
  const landed = { through: 'x', landings: ['2026-12-25T12:00:00Z', '2026-12-26T06:00:00Z', '2026-12-26T21:00:00Z'],
    notes: { '2026-12-26|Live this morning': 1, '2026-12-25|Written yesterday, live tonight': 2, '2026-12-25|Live yesterday': 0, ...Object.fromEntries(more.map(n => [`${n.date}|${n.title}`, 2])) } };
  await page.route('**/whats-new-notes.json', route => route.fulfill({ json: { notes: [...notes, ...more] } }));
  await page.route('**/whats-new-landed.json', route => route.fulfill({ json: landed }));
  await page.goto('/canal-drive/whats-new.html');
  const titles = page.locator('#changes .changes > li b');
  await expect(titles.first()).toHaveText('Written yesterday, live tonight');
  await expect(page.locator('#changes .landed-head')).toHaveText(['Newest update' + (await page.locator('#changes .landed-head span').first().textContent())]);
  await expect(page.locator('#changes .landed-head span').first()).toContainText('21 changes');
  // Every title of the update is listed; a click shows its note, on whatever page it is.
  const all = page.locator('.landed-all');
  if (!(await all.evaluate((d: HTMLDetailsElement) => d.open))) await all.locator('summary').click();
  await expect(all.locator('button')).toHaveCount(21);
  await all.getByRole('button', { name: 'Tonight 19', exact: true }).click();
  await expect(titles.filter({ hasText: 'Tonight 19' })).toBeInViewport();
  await expect(titles.last()).toHaveText('Live yesterday');
  await expect(titles.nth(21)).toHaveText('Live this morning');
});
