import { expect, test } from '@playwright/test';

test.describe('Regression: BUG-03 cart public Cache-Control header', () => {
  test('GET api/cart returns private, no-store Cache-Control and never public', async ({
    request,
  }) => {
    test.fail(true, 'BUG-03: GET api/cart returns Cache-Control: public, max-age=3600');
    const response = await request.get('api/cart');
    expect(response.status(), `Expected 200 from GET api/cart, got ${response.status()}`).toBe(200);

    const cacheControl = (response.headers()['cache-control'] ?? '').toLowerCase();
    expect(
      cacheControl,
      `Expected Cache-Control not to be public, got "${cacheControl}"`,
    ).not.toContain('public');
    expect(
      cacheControl,
      `Expected Cache-Control to include no-store, got "${cacheControl}"`,
    ).toContain('no-store');
    expect(
      cacheControl,
      `Expected Cache-Control to include private, got "${cacheControl}"`,
    ).toContain('private');
  });
});
