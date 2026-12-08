import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createShippingAddress, fetchCatalog } from '../../src/test-data.js';

interface CheckoutResponse {
  orderId: string;
}

test.describe('Regression: BUG-02 cross-session order IDOR', () => {
  test('isolated session cannot read another session order via GET api/orders/:orderId', async ({
    browser,
    request,
  }) => {
    test.fail(
      true,
      'BUG-02: GET api/orders/:orderId returns 200 with PII across isolated sessions (IDOR)',
    );
    const catalog = await fetchCatalog(request);
    const product = catalog[0];

    const addRes = await request.post('api/cart/items', {
      data: {
        productId: product.id,
        variant: product.variants[0],
        quantity: 1,
      },
    });
    expect(addRes.ok(), `Session A add to cart failed with status ${addRes.status()}`).toBe(true);

    const checkoutRes = await request.post('api/checkout', {
      data: {
        shipping: createShippingAddress(),
        idempotencyKey: `idor-${randomUUID()}`,
      },
    });
    expect(checkoutRes.status()).toBe(201);
    const { orderId } = (await checkoutRes.json()) as CheckoutResponse;
    expect(orderId).toBeTruthy();

    const sessionBContext = await browser.newContext();
    try {
      const idorRes = await sessionBContext.request.get(`api/orders/${orderId}`);
      expect(
        [403, 404],
        `Expected 403 or 404 for cross-session GET api/orders/${orderId}, got ${idorRes.status()}`,
      ).toContain(idorRes.status());
    } finally {
      await sessionBContext.close();
    }
  });
});
