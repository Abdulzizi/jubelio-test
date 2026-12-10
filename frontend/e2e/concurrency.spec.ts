import { expect, test } from "@playwright/test";
import { API, createProduct, adjust, getProduct, resetState, uniquePrefix } from "./helpers";

test.beforeEach(async ({ request }) => {
  await resetState(request);
});

test("two concurrent -5 adjustments on stock 5: one wins", async ({ request }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "API-level, desktop only");
  const sku = `${uniquePrefix()}C`;
  await createProduct(request, sku, 3);
  await adjust(request, sku, 5);
  const responses = await Promise.all([
    request.post(`${API}/adjustments`, { data: { sku, qty: -5 } }),
    request.post(`${API}/adjustments`, { data: { sku, qty: -5 } }),
  ]);
  expect(responses.map((r) => r.status()).sort()).toEqual([201, 422]);
  expect((await getProduct(request, sku)).stock).toBe(0);
});
