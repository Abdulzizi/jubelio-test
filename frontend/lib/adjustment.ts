import type { AdjustmentCreate } from "./types";

export type AdjustmentCheck =
  | { ok: true; value: AdjustmentCreate }
  | { ok: false; error: string; invalid: ("sku" | "qty")[] };

export function checkAdjustment(sku: string, qty: string): AdjustmentCheck {
  const n = Number(qty);
  if (!sku.trim() || qty.trim() === "") {
    return {
      ok: false,
      error: "SKU and quantity are required.",
      invalid: [...(sku.trim() ? [] : (["sku"] as const)), ...(qty.trim() ? [] : (["qty"] as const))],
    };
  }
  if (!Number.isInteger(n) || n === 0) {
    return { ok: false, error: "Quantity must be a non-zero whole number.", invalid: ["qty"] };
  }
  return { ok: true, value: { sku: sku.trim(), qty: n } };
}
