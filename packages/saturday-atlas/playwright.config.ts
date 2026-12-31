import { defineConfig, devices } from '@playwright/test';

// No webServer and no baseURL: the atlas page this suite opens is a single
// self-contained HTML file written to a temp path by tests/page.spec.ts and
// navigated to via a file:// URL — the zero-network-requests criterion this
// suite checks would be meaningless behind an HTTP server.
//
// testMatch is scoped to *.spec.ts only so this config never picks up the
// existing tests/*.test.ts files vitest.config.ts already owns (see
// vitest.config.ts's include: ['tests/**/*.test.ts']).
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list']],
  use: {
    trace: 'on-first-retry',
  },
  projects: [
    {
      // Bundled Chromium, not leaflet's system `channel: 'chrome'` — the
      // documented prerequisite for this suite is `playwright install
      // chromium`, which provisions only the bundled browser.
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
