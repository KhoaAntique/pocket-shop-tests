import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import { createShippingAddress, fetchCatalog } from '../../src/test-data.js';

interface CheckoutResponse {
  orderId?: string;
}

test.describe('Regression: BUG-01 duplicate checkout idempotency', () => {
  test('concurrent POST api/checkout with the same idempotencyKey creates at most one order', async ({
    request,
  }) => {
    test.fail(
      true,
      'BUG-01: Concurrent POST api/checkout ignores idempotencyKey and creates duplicate orders',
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
    expect(addRes.ok(), `Add to cart failed with status ${addRes.status()}`).toBe(true);

    const shipping = createShippingAddress();
    const idempotencyKey = `idem-${randomUUID()}`;

    const [resA, resB] = await Promise.all([
      request.post('api/checkout', { data: { shipping, idempotencyKey } }),
      request.post('api/checkout', { data: { shipping, idempotencyKey } }),
    ]);

    const createdOrderIds: string[] = [];
    for (const res of [resA, resB]) {
      if (res.status() === 201) {
        const body = (await res.json()) as CheckoutResponse;
        if (body.orderId) {
          createdOrderIds.push(body.orderId);
        }
      }
    }

    expect(createdOrderIds.length, 'At least one checkout request should succeed').toBeGreaterThanOrEqual(1);
    expect(
      new Set(createdOrderIds).size,
      `Expected a single unique orderId for idempotencyKey "${idempotencyKey}", got: ${createdOrderIds.join(', ')}`,
    ).toBe(1);
  });
});
