import { expect, test } from '@playwright/test';
import { fetchCatalog } from '../../src/test-data.js';

interface CartItem {
  lineId: string;
  productId: string;
  name: string;
  variant: string;
  quantity: number;
  unitPriceCents: number;
}

interface CartResponse {
  items: CartItem[];
}

test.describe('Regression: BUG-05 variant merge corruption', () => {
  test('adding two distinct variants of the same product creates two separate cart lines', async ({
    page,
    request,
  }) => {
    test.fail(
      true,
      'BUG-05: Adding a second variant of the same product silently merges into the first variant line',
    );
    const catalog = await fetchCatalog(request);
    const product = catalog.find((item) => item.variants.length >= 2);
    expect(product, 'Expected at least one catalog product with >= 2 variants').toBeDefined();

    const target = product!;
    const [variantFirst, variantSecond] = target.variants;

    await page.goto(`products/${target.slug}`);

    await page.getByLabel('Choose an option').selectOption(variantFirst);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('button', { name: 'Open cart, 1 items' })).toBeVisible();

    await page.getByLabel('Choose an option').selectOption(variantSecond);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('button', { name: 'Open cart, 2 items' })).toBeVisible();

    const cartRes = await page.request.get('api/cart');
    expect(cartRes.ok()).toBe(true);
    const cart = (await cartRes.json()) as CartResponse;

    expect(
      cart.items,
      `Expected 2 distinct cart lines for variants "${variantFirst}" and "${variantSecond}"`,
    ).toHaveLength(2);
    expect(cart.items.map((item) => item.variant)).toEqual([variantFirst, variantSecond]);
  });
});
