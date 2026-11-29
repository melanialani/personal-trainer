import { defineConfig, devices } from '@playwright/test';

// End-to-end tests drive the real app in Chromium (desktop + phone). See docs/testing.md.
const PORT = Number(process.env.E2E_PORT ?? 4017);

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-output/e2e',
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: 'test-output/e2e-results.json' }]],
  use: {
    baseURL: `http://localhost:${PORT}/personal-trainer/`,
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    env: { VITE_CACHE_DIR: `node_modules/.vite-e2e-${PORT}` },
    url: `http://localhost:${PORT}/personal-trainer/`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
