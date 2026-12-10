import { expect, test, type Page } from "@playwright/test";
import { adjust, createProduct, getProduct, listAdjustments, resetState, uniquePrefix } from "./helpers";

test.beforeEach(async ({ request }) => {
  await resetState(request);
});

function alerts(page: Page) {
  return page.getByRole("alert").filter({ hasText: /\S/ });
}

async function addViaForm(page: Page, sku: string, qty: string) {
  await page.getByLabel("SKU", { exact: true }).fill(sku);
  await page.getByLabel(/Quantity/).fill(qty);
  await page.getByRole("button", { name: "Add adjustment" }).click();
}

test("adds a positive adjustment", async ({ page, request }) => {
  const sku = `${uniquePrefix()}A`;
  await createProduct(request, sku, 12.5);
  await page.goto("/adjustments");
  await addViaForm(page, sku, "5");
  const row = page.getByRole("row", { name: new RegExp(sku) });
  await expect(row).toBeVisible();
  await expect(row.getByText("+5")).toBeVisible();
  await expect(row.getByText("$62.50")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(`Added +5 to ${sku}`);
  await expect(page.getByLabel("SKU", { exact: true })).toBeFocused();
  await expect(page.getByLabel("SKU", { exact: true })).toHaveValue("");
  expect((await getProduct(request, sku)).stock).toBe(5);
});

test("rejects removing more stock than available", async ({ page, request }) => {
  const sku = `${uniquePrefix()}B`;
  await createProduct(request, sku, 10);
  await page.goto("/adjustments");
  await addViaForm(page, sku, "-10");
  await expect(alerts(page)).toContainText("Insufficient stock");
  await expect(page.getByRole("row", { name: new RegExp(sku) })).toHaveCount(0);
  expect((await listAdjustments(request)).total).toBe(0);
});

test("shows not found for unknown SKU", async ({ page }) => {
  await page.goto("/adjustments");
  await addViaForm(page, `${uniquePrefix()}NOPE`, "3");
  await expect(alerts(page)).toContainText(/not found/i);
});

test("validates empty and zero quantity on the client", async ({ page }) => {
  await page.goto("/adjustments");
  let requests = 0;
  page.on("request", (r) => {
    if (r.method() === "POST") requests++;
  });
  await addViaForm(page, "ANY", "");
  await expect(alerts(page)).toContainText("SKU and quantity are required.");
  await addViaForm(page, "ANY", "0");
  await expect(alerts(page)).toContainText("Quantity must be a non-zero whole number.");
  expect(requests).toBe(0);
});

test("edits a row quantity in a modal and rejects an uncovered edit", async ({ page, request }) => {
  const sku = `${uniquePrefix()}C`;
  await createProduct(request, sku, 10);
  const plus = await adjust(request, sku, 5);
  await page.goto("/adjustments");
  const row = page.getByRole("row", { name: new RegExp(`^${plus.id} `) });
  await row.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog", { name: `Edit adjustment #${plus.id}` });
  await expect(dialog).toContainText(`Product ${sku}`);
  await expect(dialog.getByLabel("SKU")).toHaveValue(sku);
  await expect(dialog.getByLabel("Quantity")).toHaveValue("5");
  await dialog.getByLabel("Quantity").fill("3");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("status")).toContainText(`Updated adjustment #${plus.id}`);
  await expect(row.getByText("+3")).toBeVisible();
  expect((await getProduct(request, sku)).stock).toBe(3);

  const minus = await adjust(request, sku, -2);
  await page.reload();
  const minusRow = page.getByRole("row", { name: new RegExp(`^${minus.id} `) });
  await minusRow.getByRole("button", { name: "Edit" }).click();
  const minusDialog = page.getByRole("dialog", { name: `Edit adjustment #${minus.id}` });
  await minusDialog.getByLabel("Quantity").fill("-10");
  await minusDialog.getByRole("button", { name: "Save" }).click();
  await expect(minusDialog.getByRole("alert")).toContainText("Insufficient stock");
  await expect(minusDialog.getByLabel("Quantity")).toHaveAttribute("aria-describedby", /error/);
  expect((await getProduct(request, sku)).stock).toBe(1);
});

test("edit modal validates on the client and Escape discards changes", async ({ page, request }) => {
  const sku = `${uniquePrefix()}V`;
  await createProduct(request, sku, 10);
  const plus = await adjust(request, sku, 5);
  await page.goto("/adjustments");
  const row = page.getByRole("row", { name: new RegExp(`^${plus.id} `) });
  await row.getByRole("button", { name: "Edit" }).click();
  const dialog = page.getByRole("dialog", { name: `Edit adjustment #${plus.id}` });
  await dialog.getByLabel("Quantity").fill("0");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Quantity must be a non-zero whole number.");
  await dialog.getByLabel("SKU").fill("");
  await dialog.getByLabel("Quantity").fill("");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByRole("alert")).toContainText("SKU and quantity are required.");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(row.getByText("+5")).toBeVisible();
  expect((await getProduct(request, sku)).stock).toBe(5);
});

test("deleting a consumed stock-in fails, deleting the stock-out succeeds", async ({ page, request }) => {
  const sku = `${uniquePrefix()}D`;
  await createProduct(request, sku, 10);
  const plus = await adjust(request, sku, 5);
  const minus = await adjust(request, sku, -5);
  page.on("dialog", (d) => d.accept());
  await page.goto("/adjustments");

  const plusRow = page.getByRole("row", { name: new RegExp(`^${plus.id} `) });
  await plusRow.getByRole("button", { name: "Delete" }).click();
  await expect(alerts(page)).toContainText("Insufficient stock");
  await expect(plusRow).toBeVisible();

  const minusRow = page.getByRole("row", { name: new RegExp(`^${minus.id} `) });
  await minusRow.getByRole("button", { name: "Delete" }).click();
  await expect(minusRow).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText(`Deleted adjustment #${minus.id}`);
  expect((await getProduct(request, sku)).stock).toBe(5);
});

test("paginates 23 adjustments", async ({ page, request }) => {
  const sku = `${uniquePrefix()}P`;
  await createProduct(request, sku, 1);
  for (let i = 0; i < 23; i++) await adjust(request, sku, 1);
  await page.goto("/adjustments");
  const bodyRows = page.locator("tbody tr");
  await expect(bodyRows).toHaveCount(10);
  await expect(page.getByText("Showing 1–10 of 23")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Showing 11–20 of 23")).toBeVisible();
  await expect(bodyRows).toHaveCount(10);
  await page.getByRole("button", { name: "Page 3" }).click();
  await expect(page.getByText("Showing 21–23 of 23")).toBeVisible();
  await expect(bodyRows).toHaveCount(3);
  await page.getByRole("button", { name: "Prev" }).click();
  await expect(page.getByText("Showing 11–20 of 23")).toBeVisible();
});
