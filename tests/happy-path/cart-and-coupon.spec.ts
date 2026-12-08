import { expect, test } from '@playwright/test';
import { fetchCatalog, formatCents } from '../../src/test-data.js';

const SHIPPING_FEE_CENTS = 499;
const FREE_SHIPPING_THRESHOLD_CENTS = 5000;

test.describe('Happy path: cart and coupon calculations', () => {
  test('updates quantities, crosses free-shipping threshold, applies/removes SAVE10, and removes an item', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    const sortedByPriceAsc = [...catalog].sort((a, b) => a.priceCents - b.priceCents);

    const firstItem = sortedByPriceAsc[0];
    const secondItem = sortedByPriceAsc.find(
      (item) =>
        item.id !== firstItem.id &&
        firstItem.priceCents + item.priceCents <= FREE_SHIPPING_THRESHOLD_CENTS &&
        firstItem.priceCents + item.priceCents * 9 > FREE_SHIPPING_THRESHOLD_CENTS,
    );
    expect(
      secondItem,
      'Expected two catalog products that start <= $50 together and exceed $50 within qty 1..9',
    ).toBeDefined();

    const targetSecond = secondItem!;
    const secondVariant = targetSecond.variants[0];
    const freeShippingQty = Math.ceil(
      (FREE_SHIPPING_THRESHOLD_CENTS + 1 - firstItem.priceCents) / targetSecond.priceCents,
    );
    expect(freeShippingQty).toBeGreaterThanOrEqual(2);
    expect(freeShippingQty).toBeLessThanOrEqual(9);

    // 1. Add first item (qty 1) and second item (qty 1) -> combined subtotal <= $50 ($4.99 shipping)
    await page.goto(`products/${firstItem.slug}`);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    await expect(page.getByRole('button', { name: 'Open cart, 1 items' })).toBeVisible();

    await page.goto(`products/${targetSecond.slug}`);
    await page.getByRole('button', { name: 'Add to cart' }).click();
    const openCartButton = page.getByRole('button', { name: 'Open cart, 2 items' });
    await expect(openCartButton).toBeVisible();

    // 2. Open cart drawer and verify under-$50 shipping ($4.99)
    await openCartButton.click();
    const cartDialog = page.getByRole('dialog', { name: 'Your cart' });
    await expect(cartDialog).toBeVisible();

    const initialSubtotalCents = firstItem.priceCents + targetSecond.priceCents;
    const initialTotalCents = initialSubtotalCents + SHIPPING_FEE_CENTS;

    await expect(cartDialog).toContainText(`Subtotal${formatCents(initialSubtotalCents)}`);
    await expect(cartDialog).toContainText(`Estimated shipping${formatCents(SHIPPING_FEE_CENTS)}`);
    await expect(cartDialog).toContainText(`Estimated total${formatCents(initialTotalCents)}`);

    // 3. Increase second item's quantity to exceed $50 -> shipping drops to $0.00
    const secondQtyInput = cartDialog.getByRole('spinbutton', {
      name: `Quantity for ${targetSecond.name}, ${secondVariant}`,
    });
    await secondQtyInput.fill(String(freeShippingQty));
    await secondQtyInput.blur();

    const overThresholdSubtotalCents =
      firstItem.priceCents + targetSecond.priceCents * freeShippingQty;
    const updatedItemCount = 1 + freeShippingQty;

    await expect(
      page.getByRole('button', { name: `Open cart, ${updatedItemCount} items` }),
    ).toBeVisible();
    await expect(cartDialog).toContainText(`Subtotal${formatCents(overThresholdSubtotalCents)}`);
    await expect(cartDialog).toContainText('Estimated shippingFree');
    await expect(cartDialog).toContainText(
      `Estimated total${formatCents(overThresholdSubtotalCents)}`,
    );

    // 4. Apply SAVE10 coupon and verify discount + updated total (free shipping remains pre-discount)
    const expectedDiscountCents =
      Math.round(firstItem.priceCents * 0.1) +
      Math.round(targetSecond.priceCents * 0.1) * freeShippingQty;
    const expectedDiscountedTotalCents = overThresholdSubtotalCents - expectedDiscountCents;

    await cartDialog.getByLabel('Coupon code').fill('SAVE10');
    await cartDialog.getByRole('button', { name: 'Apply' }).click();

    await expect(cartDialog).toContainText('SAVE10 applied');
    await expect(cartDialog).toContainText(
      new RegExp(`Discount[−-]\\${formatCents(expectedDiscountCents)}`),
    );
    await expect(cartDialog).toContainText('Estimated shippingFree');
    await expect(cartDialog).toContainText(
      `Estimated total${formatCents(expectedDiscountedTotalCents)}`,
    );

    // 5. Remove coupon and verify discount resets to $0.00
    await cartDialog.getByRole('button', { name: 'Remove coupon' }).click();
    await expect(cartDialog).not.toContainText('SAVE10 applied');
    await expect(cartDialog).toContainText(/Discount[−-]\$0\.00/);
    await expect(cartDialog).toContainText(
      `Estimated total${formatCents(overThresholdSubtotalCents)}`,
    );

    // 6. Remove second item and verify subtotal, $4.99 shipping, and cart badge recalculate
    await cartDialog
      .getByRole('button', { name: `Remove ${targetSecond.name}, ${secondVariant}` })
      .click();

    await expect(cartDialog).not.toContainText(targetSecond.name);
    await expect(page.getByRole('button', { name: 'Open cart, 1 items' })).toBeVisible();
    await expect(cartDialog).toContainText(`Subtotal${formatCents(firstItem.priceCents)}`);
    await expect(cartDialog).toContainText(`Estimated shipping${formatCents(SHIPPING_FEE_CENTS)}`);
    await expect(cartDialog).toContainText(
      `Estimated total${formatCents(firstItem.priceCents + SHIPPING_FEE_CENTS)}`,
    );
  });
});
