import { create } from "zustand";

export type ToastKind = "success" | "error";

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastsState {
  toasts: Toast[];
  push: (toast: { kind: ToastKind; message: string }) => void;
  dismiss: (id: number) => void;
}

const MAX_VISIBLE = 4;
let nextId = 0;

export const useToastsStore = create<ToastsState>((set) => ({
  toasts: [],
  push(toast) {
    nextId += 1;
    set((s) => ({ toasts: [...s.toasts, { id: nextId, ...toast }].slice(-MAX_VISIBLE) }));
  },
  dismiss(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));
