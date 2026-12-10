import type {
  Adjustment,
  AdjustmentCreate,
  AdjustmentUpdate,
  ImportResult,
  Paged,
  Product,
  ProductCreate,
  ProductUpdate,
} from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Unexpected error. Try again.";
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK_ERROR", `Cannot reach the API at ${API_URL}. Check that the backend is running, then retry.`);
  }
  if (res.status === 204) return undefined as T;
  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    const err = payload?.error;
    throw new ApiError(
      res.status,
      err?.code ?? "UNKNOWN_ERROR",
      err?.message ?? `Request failed with status ${res.status}`,
      err?.details,
    );
  }
  return payload as T;
}

const paged = (path: string, page: number, limit: number) => `${path}?page=${page}&limit=${limit}`;
const enc = encodeURIComponent;

export const listProducts = (page: number, limit: number) =>
  request<Paged<Product>>(paged("/products", page, limit));
export const getProduct = (sku: string) => request<Product>(`/products/${enc(sku)}`);
export const createProduct = (input: ProductCreate) => request<Product>("/products", "POST", input);
export const updateProduct = (sku: string, input: ProductUpdate) =>
  request<Product>(`/products/${enc(sku)}`, "PUT", input);
export const deleteProduct = (sku: string) => request<void>(`/products/${enc(sku)}`, "DELETE");
export const importProducts = () => request<ImportResult>("/products/import", "POST");

export const listAdjustments = (page: number, limit: number) =>
  request<Paged<Adjustment>>(paged("/adjustments", page, limit));
export const getAdjustment = (id: number) => request<Adjustment>(`/adjustments/${id}`);
export const createAdjustment = (input: AdjustmentCreate) =>
  request<Adjustment>("/adjustments", "POST", input);
export const updateAdjustment = (id: number, input: AdjustmentUpdate) =>
  request<Adjustment>(`/adjustments/${id}`, "PUT", input);
export const deleteAdjustment = (id: number) => request<void>(`/adjustments/${id}`, "DELETE");
