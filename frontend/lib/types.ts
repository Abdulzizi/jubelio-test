export interface Product {
  sku: string;
  title: string;
  image: string;
  price: number;
  description: string | null;
  stock: number;
  created_at: string;
}

export interface Adjustment {
  id: number;
  sku: string;
  qty: number;
  amount: number;
  product_title: string;
  created_at: string;
}

export interface Paged<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

export interface ProductCreate {
  sku: string;
  title: string;
  image: string;
  price: number;
  description?: string | null;
}

export type ProductUpdate = Partial<Omit<ProductCreate, "sku">>;

export interface AdjustmentCreate {
  sku: string;
  qty: number;
}

export type AdjustmentUpdate = Partial<AdjustmentCreate>;

export interface ImportResult {
  fetched: number;
  inserted: number;
  skipped: number;
}
