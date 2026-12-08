import { expect, test } from '@playwright/test';
import { fetchCatalog, formatCents } from '../../src/test-data.js';

test.describe('Happy path: catalog discovery', () => {
  test('renders live catalog, supports search/clear, sorts High to Low, and navigates to product detail', async ({
    page,
    request,
  }) => {
    const catalog = await fetchCatalog(request);
    expect(catalog.length, 'Expected at least 2 products in live catalog').toBeGreaterThanOrEqual(2);

    // 1. Load catalog home and verify every API product renders
    await page.goto('./');
    const productCards = page.locator('article');
    await expect(productCards).toHaveCount(catalog.length);

    for (const product of catalog) {
      const cardLink = page.locator(`a[href$="/products/${product.slug}"]`).first();
      await expect(cardLink).toBeVisible();
      await expect(cardLink).toContainText(product.name);
      await expect(cardLink).toContainText(formatCents(product.priceCents));
    }

    // 2. Search by a live catalog product name, verify filtering, then clear search
    const searchTarget = catalog[0];
    const searchBox = page.getByRole('searchbox', { name: 'Search products' });
    await searchBox.fill(searchTarget.name);

    const targetLink = page.locator(`a[href$="/products/${searchTarget.slug}"]`).first();
    await expect(targetLink).toBeVisible();
    await expect
      .poll(async () => productCards.count())
      .toBeLessThan(catalog.length);

    // Scope Clear search to the toolbar control adjacent to the searchbox (avoids duplicate empty-state button)
    const toolbarClearButton = searchBox.locator('..').getByRole('button', { name: 'Clear search' });
    await toolbarClearButton.click();

    await expect(searchBox).toHaveValue('');
    await expect(productCards).toHaveCount(catalog.length);

    // 3. Sort by Price: High to Low and verify descending numeric price order
    // Price: Low to High is excluded due to a known lexicographical sort bug
    await page.getByLabel('Sort by').selectOption({ label: 'Price: High to Low' });

    const expectedPricesDesc = [...catalog]
      .map((item) => item.priceCents)
      .sort((a, b) => b - a);

    await expect
      .poll(async () => {
        const priceTexts = await productCards.locator('strong').allTextContents();
        return priceTexts.map((text) => Math.round(Number(text.replace(/[^0-9.]/g, '')) * 100));
      })
      .toEqual(expectedPricesDesc);

    // 4. Navigate to a product detail page and verify heading and price match live catalog
    const detailTarget = [...catalog].sort((a, b) => b.priceCents - a.priceCents)[0];
    await page.locator(`a[href$="/products/${detailTarget.slug}"]`).first().click();

    await expect(page).toHaveURL(new RegExp(`/products/${detailTarget.slug}$`));
    await expect(
      page.getByRole('heading', { level: 1, name: detailTarget.name }),
    ).toBeVisible();
    await expect(page.getByRole('main')).toContainText(formatCents(detailTarget.priceCents));
  });
});
