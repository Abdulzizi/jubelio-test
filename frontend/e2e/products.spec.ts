import { expect, test } from "@playwright/test";
import { API, createProduct, adjust, listAdjustments, resetState, seedProducts, uniquePrefix } from "./helpers";

test.beforeEach(async ({ request }) => {
  await resetState(request);
});

test("shows empty state when there are no products", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("No products yet")).toBeVisible();
});

test("infinite scroll loads 8, 16, 20 without duplicates", async ({ page, request }) => {
  await seedProducts(request, uniquePrefix(), 20);

  let release2!: () => void;
  let release3!: () => void;
  const gate2 = new Promise<void>((r) => (release2 = r));
  const gate3 = new Promise<void>((r) => (release3 = r));
  await page.route(/\/products\?page=2&/, async (route) => {
    await gate2;
    await route.continue();
  });
  await page.route(/\/products\?page=3&/, async (route) => {
    await gate3;
    await route.continue();
  });

  const cards = page.getByRole("button", { name: /SKU E2E-/ });
  const scrollBottom = () => page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));

  const second = page.waitForRequest(/\/products\?page=2&/);
  const third = page.waitForRequest(/\/products\?page=3&/);
  await page.goto("/");
  await expect(cards).toHaveCount(8);
  await scrollBottom();
  await second;
  expect(await cards.count()).toBe(8);
  await expect(page.getByText("Showing 8 of 20 products")).toBeVisible();

  release2();
  await expect(cards).toHaveCount(16);

  await scrollBottom();
  await third;
  expect(await cards.count()).toBe(16);

  release3();
  await expect(cards).toHaveCount(20);
  await expect(page.getByText("You have reached the end of the list.")).toBeVisible();
  await expect(page.getByText("Showing 20 of 20 products")).toBeVisible();

  const texts = await cards.allInnerTexts();
  const skus = texts.map((t) => /SKU (\S+)/.exec(t)?.[1]);
  expect(new Set(skus).size).toBe(20);
});

test("card opens detail modal and Escape closes it", async ({ page, request }) => {
  const sku = `${uniquePrefix()}A`;
  await createProduct(request, sku, 12.5, "Detail Widget");
  await adjust(request, sku, 7);
  await page.goto("/");
  await page.getByRole("button", { name: /Detail Widget/ }).click();
  const dialog = page.getByRole("dialog", { name: "Detail Widget" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByText(`SKU ${sku}`)).toBeVisible();
  await expect(dialog.getByText("$12.50")).toBeVisible();
  await expect(dialog.getByText("7 in stock")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("adds a product and surfaces duplicate SKU conflict", async ({ page }) => {
  const sku = `${uniquePrefix()}NEW`;
  await page.goto("/");

  async function fill() {
    await page.getByRole("button", { name: "Add product" }).click();
    const dialog = page.getByRole("dialog", { name: "Add product" });
    await dialog.getByLabel("SKU").fill(sku);
    await dialog.getByLabel("Title").fill("Brand New Thing");
    await dialog.getByLabel("Image URL").fill(`${API}/missing.png`);
    await dialog.getByLabel("Price (USD)").fill("19.99");
    await dialog.getByRole("button", { name: "Add product" }).click();
    return dialog;
  }

  const first = await fill();
  await expect(first).toBeHidden();
  await expect(page.getByRole("status")).toContainText(`Added product ${sku}`);
  await expect(page.getByRole("button", { name: /Brand New Thing/ })).toBeVisible();

  const second = await fill();
  await expect(second.getByRole("alert")).toContainText(/already exists|conflict|duplicate/i);
  await expect(second).toBeVisible();
});

test("edits a product title and price with read-only SKU", async ({ page, request }) => {
  const sku = `${uniquePrefix()}E`;
  await createProduct(request, sku, 5, "Old Title");
  await page.goto("/");
  await page.getByRole("button", { name: /Old Title/ }).click();
  await page.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("SKU")).toHaveAttribute("readonly", "");
  await dialog.getByLabel("Title").fill("Fresh Title");
  await dialog.getByLabel("Price (USD)").fill("42.00");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog.getByText("$42.00")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(`Saved changes to ${sku}`);
  await page.keyboard.press("Escape");
  const card = page.getByRole("button", { name: /Fresh Title/ });
  await expect(card).toBeVisible();
  await expect(card).toContainText("$42.00");
  await expect(page.getByRole("button", { name: /Old Title/ })).toHaveCount(0);
});

test("deleting a product removes its card and adjustments", async ({ page, request }) => {
  const sku = `${uniquePrefix()}D`;
  await createProduct(request, sku, 5, "Doomed Item");
  await adjust(request, sku, 4);
  await adjust(request, sku, -1);
  expect((await listAdjustments(request)).total).toBe(2);
  await page.goto("/");
  await page.getByRole("button", { name: /Doomed Item/ }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Confirm delete" }).click();
  await expect(page.getByRole("button", { name: /Doomed Item/ })).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(`Deleted ${sku} and its adjustments`);
  const after = await listAdjustments(request);
  expect(after.total).toBe(0);
  expect(after.data.filter((a) => a.sku === sku)).toHaveLength(0);
  const res = await request.get(`${API}/products/${encodeURIComponent(sku)}`);
  expect(res.status()).toBe(404);
});

test("imports from DummyJSON twice", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "network heavy, desktop only");
  test.setTimeout(60000);
  await page.goto("/");
  const importButton = page.getByRole("button", { name: "Import from DummyJSON" });
  await importButton.click();
  await expect(page.getByRole("status")).toContainText("Imported 194 new products, 0 skipped", { timeout: 45000 });
  await expect(importButton).toBeEnabled();
  await importButton.click();
  await expect(page.getByRole("status")).toContainText("Imported 0 new products, 194 skipped", { timeout: 45000 });
});

test("shows an inline error with Try again when the next page fails", async ({ page, request }) => {
  await seedProducts(request, uniquePrefix(), 12);
  let fail = true;
  await page.route(/\/products\?page=2&/, async (route) => {
    if (fail) await route.abort();
    else await route.continue();
  });
  await page.goto("/");
  const cards = page.getByRole("button", { name: /SKU E2E-/ });
  await expect(cards).toHaveCount(8);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const alert = page.getByRole("alert").filter({ hasText: /\S/ });
  await expect(alert).toContainText("Cannot reach the API");
  await expect(cards).toHaveCount(8);
  fail = false;
  await alert.getByRole("button", { name: "Try again" }).click();
  await expect(cards).toHaveCount(12);
  await page.getByRole("button", { name: "Back to top" }).click();
  await expect(page.getByRole("heading", { name: "Products" })).toBeFocused();
});

test("a failed import shows an error toast", async ({ page }) => {
  await page.route(/\/products\/import$/, (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "Import from DummyJSON" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("Cannot reach the API");
});
