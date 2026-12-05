import { expect, test } from '@playwright/test';
import { createShippingAddress, fetchCatalog } from '../../src/test-data.js';

test.describe('Happy path: checkout E2E', () => {
  test('selects a product variant, completes checkout, clears cart, and resets demo session', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const product = catalog.find((item) => item.variants.length >= 2);
    expect(product, 'Expected at least one catalog product with >= 2 variants').toBeDefined();

    const targetProduct = product!;
    const selectedVariant = targetProduct.variants[1];
    const quantity = 2;
    const shipping = createShippingAddress();

    // 1. Start on catalog home and navigate to the selected product
    await page.goto('./');
    const productLink = page.locator(`a[href$="/products/${targetProduct.slug}"]`).first();
    await expect(productLink).toBeVisible();
    await productLink.click();

    await expect(page).toHaveURL(new RegExp(`/products/${targetProduct.slug}$`));
    await expect(page.getByRole('heading', { level: 1, name: targetProduct.name })).toBeVisible();

    // 2. Choose non-default variant and quantity, then add to cart
    await page.getByLabel('Choose an option').selectOption(selectedVariant);
    await page.getByLabel('Quantity').fill(String(quantity));
    await page.getByRole('button', { name: 'Add to cart' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Added to your cart.' })).toBeVisible();
    const openCartButton = page.getByRole('button', { name: `Open cart, ${quantity} items` });
    await expect(openCartButton).toBeVisible();

    // 3. Open cart drawer, verify item details, and proceed to checkout
    await openCartButton.click();
    const cartDialog = page.getByRole('dialog', { name: 'Your cart' });
    await expect(cartDialog).toBeVisible();
    await expect(cartDialog).toContainText(targetProduct.name);
    await expect(cartDialog).toContainText(selectedVariant);

    await cartDialog.getByRole('button', { name: 'Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible();

    // 4. Verify order summary and submit shipping details
    const orderSummary = page.getByRole('complementary');
    await expect(orderSummary).toContainText(targetProduct.name);
    await expect(orderSummary).toContainText(`${selectedVariant} · Qty ${quantity}`);

    await page.getByLabel('Full name').fill(shipping.fullName);
    await page.getByLabel('Email').fill(shipping.email);
    await page.getByLabel('Street address').fill(shipping.address);
    await page.getByLabel('City').fill(shipping.city);
    await page.getByLabel('State').selectOption(shipping.state);
    await page.getByLabel('ZIP code').fill(shipping.zip);

    await page.getByRole('button', { name: 'Place order' }).click();

    // 5. Verify order confirmation and cleared cart (Final Total math is covered in regression suite)
    await expect(page).toHaveURL(/\/orders\/[^/]+$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Thank you for your order!' }),
    ).toBeVisible();
    await expect(page.getByText(/Order reference:/)).toBeVisible();
    await expect(page.getByRole('main')).toContainText(shipping.fullName);
    await expect(page.getByRole('main')).toContainText(shipping.email);
    await expect(page.getByRole('main')).toContainText(
      `${shipping.city}, ${shipping.state} ${shipping.zip}`,
    );
    await expect(page.getByRole('main')).toContainText(targetProduct.name);
    await expect(page.getByRole('main')).toContainText(`${selectedVariant} · Qty ${quantity}`);
    await expect(page.getByRole('button', { name: 'Open cart, 0 items' })).toBeVisible();

    // 6. Reset demo session and verify clean return to catalog
    const resetResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/session/reset') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: 'Reset my demo session' }).click();
    const resetResponse = await resetResponsePromise;
    expect(resetResponse.ok()).toBe(true);

    await expect(
      page.getByRole('status').filter({ hasText: 'Your demo session has been reset.' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Open cart, 0 items' })).toBeVisible();
    await expect(page.locator(`a[href$="/products/${targetProduct.slug}"]`).first()).toBeVisible();
  });
});
