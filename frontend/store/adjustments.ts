import { create } from "zustand";
import * as api from "@/lib/api";
import type { Adjustment, AdjustmentCreate, AdjustmentUpdate } from "@/lib/types";

const LIMIT = 10;
let requestId = 0;

interface AdjustmentsState {
  items: Adjustment[];
  page: number;
  total: number;
  limit: number;
  loading: boolean;
  error: string | null;
  load: (page: number) => Promise<void>;
  create: (input: AdjustmentCreate) => Promise<void>;
  update: (id: number, input: AdjustmentUpdate) => Promise<void>;
  remove: (id: number) => Promise<void>;
}

export const useAdjustmentsStore = create<AdjustmentsState>((set, get) => ({
  items: [],
  page: 1,
  total: 0,
  limit: LIMIT,
  loading: false,
  error: null,

  async load(page) {
    const id = ++requestId;
    set({ loading: true, error: null });
    try {
      const res = await api.listAdjustments(page, LIMIT);
      if (id !== requestId) return;
      if (res.data.length === 0 && page > 1) {
        await get().load(Math.max(1, Math.min(page - 1, Math.ceil(res.total / LIMIT))));
        return;
      }
      set({ items: res.data, page: res.page, total: res.total, loading: false });
    } catch (e) {
      if (id !== requestId) return;
      set({ loading: false, error: api.errorMessage(e) });
    }
  },

  async create(input) {
    await api.createAdjustment(input);
    await get().load(get().page);
  },

  async update(id, input) {
    await api.updateAdjustment(id, input);
    await get().load(get().page);
  },

  async remove(id) {
    await api.deleteAdjustment(id);
    await get().load(get().page);
  },
}));
