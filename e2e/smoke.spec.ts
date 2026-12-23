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

// Tests never reach the internet: external requests are aborted by the fixture, so runs do not depend on the network.
test.describe('external requests', () => {
  const fetchStatus = (url: string) =>
    fetch(url, { mode: 'cors' }).then(
      (response) => `ok ${response.status}`,
      () => 'blocked',
    );

  test('a request to another host is aborted', async ({ page, errors }) => {
    const seen: string[] = [];
    // ERR_BLOCKED_BY_CLIENT = aborted by the fixture, not a network or proxy failure.
    page.on('requestfailed', (request) => seen.push(`${new URL(request.url()).hostname} ${request.failure()?.errorText}`));
    await go(page, '/');
    expect(await page.evaluate(fetchStatus, 'https://api.gold-api.com/price/XAU')).toBe('blocked');
    // Chromium may add a suffix (`ERR_BLOCKED_BY_CLIENT.Inspector`).
    expect(seen.some((entry) => entry.startsWith('api.gold-api.com net::ERR_BLOCKED_BY_CLIENT')), seen.join(', ')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('a request to the local dev server still loads', async ({ page, errors }) => {
    await go(page, '/');
    const local = new URL('favicon.svg', page.url()).href;
    expect(await page.evaluate(fetchStatus, local)).toBe('ok 200');
    expect(errors).toEqual([]);
  });

  test('a page.route mock still answers a blocked host', async ({ page, errors }) => {
    await page.route('**/api.gold-api.com/**', (route) =>
      route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: '{"price":1}' }),
    );
    await go(page, '/');
    expect(await page.evaluate(fetchStatus, 'https://api.gold-api.com/price/XAU')).toBe('ok 200');
    expect(errors).toEqual([]);
  });
});
