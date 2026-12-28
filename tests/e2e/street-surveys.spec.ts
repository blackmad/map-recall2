import { expect, test, type Page } from '@playwright/test';

// Street-survey catalogue (street-surveys.html) and the taxonomy split of the galleries.
//   PW_PORT=4427 npx playwright test street-surveys --project=desktop --project=iphone

const ready = (page: Page) => page.waitForFunction(() => (window as any).streetSurveys?.ready === true, undefined, { timeout: 30_000 });
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('street surveys: faces with photo vs model, superseded per-house models, the Bilderdijkstraat pand table', async ({ page }, info) => {
  await page.goto('/canal-drive/street-surveys.html');
  await ready(page);
  expect(await page.evaluate(() => (window as any).streetSurveys.errors)).toEqual([]);

  // Street surveys are retired from the game (2026-10-13): the page says so once, and per face.
  await expect(page.locator('.retired-note')).toContainText('?streetChunks=1');
  // The 122–134 face was installed (now retired) and still shows its strip and model thumbnails.
  const face = page.locator('article.face#bilder-081118-155417');
  await expect(face.locator('.badge.retired')).toHaveText('Retired');
  await expect(face.locator('.reason').first()).toContainText('plain city shape');
  await expect(face.locator('figure.shot img')).toHaveCount(2);
  // Thumbnails are lazy: bring each into view before checking it decoded.
  for (const img of await face.locator('figure.shot img').all()) await img.scrollIntoViewIfNeeded(), await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth)).toBeGreaterThan(100);
  expect(await face.locator('details.house').count()).toBe(7);

  // The stale per-house 1903 orange-brick model is superseded: a link to the face, no model image.
  const stale = page.locator('article.recipe#bilder-156287');
  await expect(stale.locator('.badge')).toHaveText('Superseded');
  await expect(stale.locator('img')).toHaveCount(0);
  await expect(stale.locator('a[href="#chunk-face-bilder-081118-155417"]')).toBeVisible();

  // Formerly standalone houses keep their model and say they are retired.
  await expect(page.locator('article.recipe#bilder-153622 .badge')).toHaveText(/Retired|Superseded/);
  await expect(page.locator('article.recipe#bilder-153622 figure.shot img')).toHaveCount(2);

  // Held faces state why.
  await expect(page.locator('article.face#bilder-236022-167243 .reason')).toContainText('3DBAG');

  // Every Bilderdijkstraat pand has a row; none is drawn by a survey model any more.
  expect(await page.locator('#bilderdijkstraat-pands tbody tr').count()).toBeGreaterThan(100);
  expect(await page.locator('#bilderdijkstraat-pands .badge.live.face, #bilderdijkstraat-pands .badge.live.standalone').count()).toBe(0);
  expect(await page.locator('#bilderdijkstraat-pands .badge.live.retired').count()).toBeGreaterThan(10);

  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `artifacts/street-surveys/e2e-${info.project.name}-top.png` });
  await face.scrollIntoViewIfNeeded();
  await page.screenshot({ path: `artifacts/street-surveys/e2e-${info.project.name}-face.png` });
  await page.locator('#bilderdijkstraat-pands').scrollIntoViewIfNeeded();
  await page.screenshot({ path: `artifacts/street-surveys/e2e-${info.project.name}-table.png` });
});

test('street surveys: long names and missing images degrade without horizontal scroll', async ({ page }, info) => {
  const long = 'Bilderdijkstraat 102–106 / Kinkerstraat 1–9 / Jacob van Lennepstraat 66 hoek Bellamyplein-zuidzijde';
  await page.route('**/street-surveys-data/surveys.json', route => route.fulfill({ json: {
    version: 1, generatedAt: '2026-10-10T00:00:00Z',
    streets: [{ street: 'Eerste Constantijn Huygensstraat-en-zijstraten', faces: [
      { id: 'fixture-face', street: 'x', title: long, status: 'held', statusReason: 'Held: fixture with a very long reason '.repeat(6), houses: [
        { pandId: '0363100012999999', address: long, shop: { use: 'shop', name: 'Een heel lange winkelnaam zonder spaties: Voedingsmiddelenspeciaalzaak' }, limits: ['limit '.repeat(30)], defects: ['defect'] }],
        photo: { src: './street-surveys-data/thumbs/does-not-exist.webp', width: 760, height: 300, caption: 'missing' } },
      { id: 'fixture-staged', street: 'x', title: 'Staged face', status: 'staged', statusReason: 'Staged', houses: [] }],
    recipeHouses: [{ id: 'fixture-recipe', pandId: '0363100012999998', address: long, name: long, status: 'standalone' }] }],
  } }));
  await page.goto('/canal-drive/street-surveys.html');
  await ready(page);
  await expect(page.locator('#fixture-face figure.missing')).toHaveCount(2, { timeout: 10_000 });
  await expect(page.locator('#fixture-recipe figure.missing')).toHaveCount(2);
  await page.locator('#fixture-face details.house summary').click();
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: `artifacts/street-surveys/e2e-${info.project.name}-fixture.png`, fullPage: true });
});

test('landmark gallery lists landmarks only; ordinary gallery lists no street-survey houses', async ({ page }) => {
  // The survey houses by name, as the catalogue marks them. Not "anything on the Bilderdijkstraat": hand-made models of
  // that street (37, 87-97) are ordinary buildings and belong in the ordinary gallery.
  const catalogue = await (await page.request.get('/canal-drive/ordinary-buildings-data/catalogue.json')).json();
  const surveyed = new Set<string>(catalogue.models.filter((m: any) => m.category === 'street-survey').map((m: any) => m.name));
  expect(surveyed.size).toBeGreaterThan(10);
  // The lists stand as soon as the page's script has run; the load event waits for hundreds of models.
  const listed = async (url: string) => {
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => { const r = (window as any).review; return r?.total > 0 && document.querySelectorAll('main article h2').length >= r.total; });
    return page.locator('main article h2').allTextContents();
  };
  const landmarks = await listed('/canal-drive/manual-landmarks.html');
  expect(landmarks.length).toBeGreaterThan(100);
  // By id: five surveyed houses (Herengracht 149, 245A, Nieuwmarkt 14, Kloveniersburgwal 17 and 21) have a hand-made model of
  // their own since, which is a landmark under the same name.
  const surveyIds = new Set<string>(catalogue.models.filter((m: any) => m.category === 'street-survey').map((m: any) => m.id));
  const ids = await page.evaluate('MODELS.map(spec => spec.id)') as string[];
  expect(ids.length).toBe(landmarks.length);
  expect(ids.filter(id => surveyIds.has(id))).toEqual([]);
  expect(landmarks.filter(n => /Bilderdijkstraat|^face-|Haparandaweg 9$|Het Pakhuis/.test(n))).toEqual([]);
  await expect(page.locator('.tool-bar a[href="whats-new.html#tools"]')).toBeVisible();

  const ordinary = await listed('/canal-drive/manual-ordinary-buildings.html?sort=name');
  expect(ordinary.filter(n => surveyed.has(n))).toEqual([]);
  expect(ordinary.some(n => /Keizersgracht 569/.test(n))).toBe(true);
});
