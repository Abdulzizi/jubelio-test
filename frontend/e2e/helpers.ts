import { expect, type APIRequestContext } from "@playwright/test";

export const API = "http://localhost:4100";

export interface ApiProduct {
  sku: string;
  title: string;
  price: number;
  stock: number;
}

export interface ApiAdjustment {
  id: number;
  sku: string;
  qty: number;
}

export function uniquePrefix(): string {
  return `E2E-${Date.now()}-`;
}

export async function resetState(request: APIRequestContext): Promise<void> {
  for (;;) {
    const res = await request.get(`${API}/products?page=1&limit=100`);
    expect(res.ok()).toBeTruthy();
    const { data } = (await res.json()) as { data: ApiProduct[] };
    if (data.length === 0) return;
    await Promise.all(
      data.map(async (p) => {
        const del = await request.delete(`${API}/products/${encodeURIComponent(p.sku)}`);
        expect(del.status()).toBe(204);
      }),
    );
  }
}

export async function createProduct(request: APIRequestContext, sku: string, price: number, title = `Product ${sku}`) {
  const res = await request.post(`${API}/products`, {
    data: { sku, title, image: `${API}/missing.png`, price, description: `Description of ${sku}` },
  });
  expect(res.status()).toBe(201);
  return (await res.json()) as ApiProduct;
}

export async function adjust(request: APIRequestContext, sku: string, qty: number) {
  const res = await request.post(`${API}/adjustments`, { data: { sku, qty } });
  expect(res.status()).toBe(201);
  return (await res.json()) as ApiAdjustment;
}

export async function getProduct(request: APIRequestContext, sku: string) {
  const res = await request.get(`${API}/products/${encodeURIComponent(sku)}`);
  expect(res.ok()).toBeTruthy();
  return (await res.json()) as ApiProduct;
}

export async function listAdjustments(request: APIRequestContext, limit = 100) {
  const res = await request.get(`${API}/adjustments?page=1&limit=${limit}`);
  expect(res.ok()).toBeTruthy();
  return (await res.json()) as { data: ApiAdjustment[]; total: number };
}

export async function seedProducts(request: APIRequestContext, prefix: string, count: number, price = 10) {
  const skus: string[] = [];
  for (let i = 1; i <= count; i++) {
    const sku = `${prefix}${String(i).padStart(3, "0")}`;
    await createProduct(request, sku, price);
    skus.push(sku);
  }
  return skus;
}
