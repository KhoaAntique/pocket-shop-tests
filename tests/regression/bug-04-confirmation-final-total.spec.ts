import { expect, test } from '@playwright/test';
import { createShippingAddress, fetchCatalog, formatCents } from '../../src/test-data.js';

const SHIPPING_FEE_CENTS = 499;

test.describe('Regression: BUG-04 order confirmation Final Total', () => {
  test('confirmation-total equals subtotal - discount + shipping', async ({ page, request }) => {
    test.fail(
      true,
      'BUG-04: Order Confirmation Final Total renders subtotalCents instead of totalCents',
    );
    const catalog = await fetchCatalog(request);
    const product = catalog.find((item) => item.priceCents <= 5000);
    expect(product, 'Expected at least one catalog product priced <= $50.00').toBeDefined();

    const target = product!;
    const shipping = createShippingAddress();
    const expectedDiscountCents = Math.round(target.priceCents * 0.1);
    const expectedTotalCents = target.priceCents - expectedDiscountCents + SHIPPING_FEE_CENTS;

    await page.goto(`products/${target.slug}`);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    const openCartButton = page.getByRole('button', { name: 'Open cart, 1 items' });
    await expect(openCartButton).toBeVisible();

    await openCartButton.click();
    const cartDialog = page.getByRole('dialog', { name: 'Your cart' });
    await expect(cartDialog).toBeVisible();

    await cartDialog.getByLabel('Coupon code').fill('SAVE10');
    await cartDialog.getByRole('button', { name: 'Apply' }).click();
    await expect(cartDialog).toContainText('SAVE10 applied');

    await cartDialog.getByRole('button', { name: 'Checkout' }).click();
    await expect(page).toHaveURL(/\/checkout$/);

    await page.getByLabel('Full name').fill(shipping.fullName);
    await page.getByLabel('Email').fill(shipping.email);
    await page.getByLabel('Street address').fill(shipping.address);
    await page.getByLabel('City').fill(shipping.city);
    await page.getByLabel('State').selectOption(shipping.state);
    await page.getByLabel('ZIP code').fill(shipping.zip);
    await page.getByRole('button', { name: 'Place order' }).click();

    await expect(page).toHaveURL(/\/orders\/[^/]+$/);
    await expect(page.getByTestId('confirmation-total')).toHaveText(
      formatCents(expectedTotalCents),
    );
  });
});
