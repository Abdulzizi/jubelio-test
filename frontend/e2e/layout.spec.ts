import { expect, test } from "@playwright/test";
import { adjust, createProduct, resetState, seedProducts, uniquePrefix } from "./helpers";

test.beforeEach(async ({ request }) => {
  await resetState(request);
});

for (const path of ["/", "/adjustments"]) {
  test(`no horizontal page scroll on ${path}`, async ({ page, request }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile", "mobile only");
    const prefix = uniquePrefix();
    const [sku] = await seedProducts(request, prefix, 9);
    await adjust(request, sku, 3);
    await createProduct(request, `${prefix}LONG`, 1, "A very long product title that should wrap rather than overflow the viewport width");
    await adjust(request, `${prefix}LONG`, 2);
    await page.goto(path);
    await expect(page.getByText(/SKU E2E-|E2E-/).first()).toBeVisible();
    const widths = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      inner: window.innerWidth,
    }));
    expect(widths.scroll).toBeLessThanOrEqual(widths.inner);
  });
}
