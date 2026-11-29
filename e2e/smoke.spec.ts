import { ROUTES, expect, go, loadSampleData, test } from './fixtures';

// Every page must render without a crash or console error: empty data, sample data, and dark theme.
for (const route of ROUTES) {
  test(`renders ${route} with no data`, async ({ page, errors }) => {
    await go(page, route);
    expect(errors).toEqual([]);
  });

  test(`renders ${route} with sample data in dark theme`, async ({ page, errors }) => {
    await page.addInitScript(() => localStorage.setItem('fitplan:theme', 'dark'));
    await loadSampleData(page);
    await go(page, route);
    await expect(page.locator('html')).toHaveClass(/dark/);
    expect(errors).toEqual([]);
  });
}
