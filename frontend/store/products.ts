import { create } from "zustand";
import * as api from "@/lib/api";
import type { ImportResult, Product, ProductCreate, ProductUpdate } from "@/lib/types";

const LIMIT = 8;
let generation = 0;

interface ProductsState {
  items: Product[];
  page: number;
  total: number;
  hasMore: boolean;
  loading: boolean;
  error: string | null;
  moreError: string | null;
  importing: boolean;
  loadMore: () => Promise<void>;
  reset: () => void;
  create: (input: ProductCreate) => Promise<Product>;
  update: (sku: string, input: ProductUpdate) => Promise<Product>;
  remove: (sku: string) => Promise<void>;
  importProducts: () => Promise<ImportResult | null>;
}

export const useProductsStore = create<ProductsState>((set, get) => ({
  items: [],
  page: 0,
  total: 0,
  hasMore: true,
  loading: false,
  error: null,
  moreError: null,
  importing: false,

  async loadMore() {
    const { loading, hasMore, page } = get();
    if (loading || !hasMore) return;
    const current = generation;
    set({ loading: true, error: null, moreError: null });
    try {
      const res = await api.listProducts(page + 1, LIMIT);
      if (current !== generation) return;
      set((s) => {
        const seen = new Set(s.items.map((p) => p.sku));
        return {
          items: [...s.items, ...res.data.filter((p) => !seen.has(p.sku))],
          page: res.page,
          total: res.total,
          hasMore: res.data.length > 0 && res.page * res.limit < res.total,
          loading: false,
        };
      });
    } catch (e) {
      if (current !== generation) return;
      const message = api.errorMessage(e);
      set(page === 0 ? { loading: false, error: message } : { loading: false, moreError: message });
    }
  },

  reset() {
    generation += 1;
    set({ items: [], page: 0, total: 0, hasMore: true, loading: false, error: null, moreError: null });
  },

  async create(input) {
    const product = await api.createProduct(input);
    set((s) => ({
      items: [product, ...s.items.filter((p) => p.sku !== product.sku)],
      total: s.items.some((p) => p.sku === product.sku) ? s.total : s.total + 1,
    }));
    return product;
  },

  async update(sku, input) {
    const product = await api.updateProduct(sku, input);
    set((s) => ({ items: s.items.map((p) => (p.sku === sku ? product : p)) }));
    return product;
  },

  async remove(sku) {
    await api.deleteProduct(sku);
    get().reset();
    await get().loadMore();
  },

  async importProducts() {
    set({ importing: true, error: null });
    try {
      const result = await api.importProducts();
      get().reset();
      set({ importing: false });
      await get().loadMore();
      return result;
    } catch (e) {
      set({ importing: false, error: api.errorMessage(e) });
      return null;
    }
  },
}));
