import { defineConfig, devices } from '@playwright/test';

// Offline / service-worker tests run against the production build (`vite preview`): the service worker does not
// exist in the dev server used by the main e2e suite. See docs/testing.md.
const PORT = Number(process.env.E2E_PWA_PORT ?? 4018);

export default defineConfig({
  testDir: 'e2e-pwa',
  outputDir: 'test-output/e2e-pwa',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}/personal-trainer/`,
    serviceWorkers: 'allow',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'phone', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/personal-trainer/`,
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
