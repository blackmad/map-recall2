import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pixelSpecs } from './tests/e2e/pixelSpecs';

const localChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// Worktrees each run a dev server, and `reuseExistingServer` will silently test
// whichever checkout already owns the port. Give each session its own:
// `PW_PORT=4388 npx playwright test …`.
// Linux/cloud runs: PW_CHROME=/opt/pw-browsers/chromium/chrome (software GL flags added).
const chrome = process.env.PW_CHROME || (existsSync(localChrome) ? localChrome : undefined);
const port = process.env.PW_PORT || '4173';

// `NO_DRAW=1` runs only the specs that read no pixels, with WebGL drawing off: without a graphics card such a test takes
// about 12 s instead of minutes. `PIXELS=1` runs the others. Neither: everything, drawn, as before.
const pixels = pixelSpecs(join(import.meta.dirname, 'tests/e2e')).map(name => `**/${name}`);

export default defineConfig({
  testDir: './tests/e2e',
  ...(process.env.NO_DRAW ? { testIgnore: pixels } : process.env.PIXELS ? { testMatch: pixels } : {}),
  // Canal route boots fetch OSM extracts; openRoute alone needs ~60–90s.
  timeout: 120_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: process.env.CI ? 2 : 1,
  forbidOnly: Boolean(process.env.CI),
  // One retry is enough once hidden-select helpers stop burning the job budget.
  retries: process.env.CI ? 1 : 0,
  // On a pull request in Actions Playwright fetches the base commit with --depth=1 for the report's diff, which makes the
  // full clone shallow: check:landmark-inventory, run after it in the same job, then failed on every pull request.
  captureGitInfo: { diff: false },
  reporter: process.env.CI ? [['html', { open: 'never' }], ['github'], ['list']] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: chrome ? { executablePath: chrome, args: process.env.PW_CHROME ? ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] : [] } : undefined,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    { name: 'iphone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
  ],
  webServer: {
    command: 'npm run dev',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: { PORT: port },
  },
});
