import { defineConfig, devices } from '@playwright/test';

/**
 * See https://playwright.dev/docs/test-configuration.
 *
 * `npm run e2e` runs the tests through `ng e2e` (builder `playwright-ng-schematics:playwright`),
 * which starts the Angular dev server and sets `PLAYWRIGHT_TEST_BASE_URL`.
 * When Playwright is run directly (`npx playwright test`, VS Code extension), `webServer`
 * starts the documentation app instead, or reuses the one already started with `npm start`.
 */
const baseURL = process.env['PLAYWRIGHT_TEST_BASE_URL'];
const localURL = 'http://127.0.0.1:4200';

export default defineConfig({
  testDir: './e2e',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env['CI'],
  /* Retry on CI only */
  retries: process.env['CI'] ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env['CI'] ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  /* The HTML report is never opened automatically, so that a failing run exits: use `npx playwright show-report`. */
  reporter: [[process.env['CI'] ? 'github' : 'list'], ['html', { open: 'never' }]],
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: baseURL ?? localURL,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Disable Bootstrap smooth scrolling and transitions (prefers-reduced-motion), for stable interactions. */
    contextOptions: { reducedMotion: 'reduce' },
  },

  /* Start the documentation app only when it is not provided by `ng e2e`. */
  webServer: baseURL
    ? undefined
    : {
        command: 'npm start',
        url: localURL,
        reuseExistingServer: !process.env['CI'],
        timeout: 300_000,
      },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
