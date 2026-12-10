"use client";

import { useId, useState } from "react";
import { checkAdjustment } from "@/lib/adjustment";
import { errorMessage } from "@/lib/api";
import type { Adjustment } from "@/lib/types";
import { useAdjustmentsStore } from "@/store/adjustments";
import { useToastsStore } from "@/store/toasts";
import Modal from "./Modal";
import styles from "./AdjustmentEditModal.module.css";

interface Props {
  adjustment: Adjustment;
  onClose: () => void;
}

export default function AdjustmentEditModal({ adjustment, onClose }: Props) {
  const update = useAdjustmentsStore((s) => s.update);
  const push = useToastsStore((s) => s.push);
  const [sku, setSku] = useState(adjustment.sku);
  const [qty, setQty] = useState(String(adjustment.qty));
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const ids = useId();
  const skuId = `${ids}-sku`;
  const qtyId = `${ids}-qty`;
  const hintId = `${ids}-hint`;
  const errorId = `${ids}-error`;
  const bad = (name: string) => (invalid.includes(name) ? true : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const check = checkAdjustment(sku, qty);
    if (!check.ok) {
      setInvalid(check.invalid);
      setError(check.error);
      return;
    }
    setInvalid([]);
    setError(null);
    setBusy(true);
    try {
      await update(adjustment.id, check.value);
      push({ kind: "success", message: `Updated adjustment #${adjustment.id}` });
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Edit adjustment #${adjustment.id}`} onClose={onClose}>
      <p className={styles.summary}>
        <span className={styles.product}>{adjustment.product_title}</span>
        <span className="muted">
          Currently SKU {adjustment.sku}, quantity {adjustment.qty > 0 ? `+${adjustment.qty}` : adjustment.qty}
        </span>
      </p>
      <form onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor={skuId}>SKU</label>
          <input
            id={skuId}
            className="input"
            name="sku"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            required
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            aria-invalid={bad("sku")}
            aria-describedby={error ? errorId : undefined}
          />
        </div>
        <div className="field">
          <label htmlFor={qtyId}>Quantity</label>
          <input
            id={qtyId}
            className="input"
            name="qty"
            type="number"
            step="1"
            autoComplete="off"
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            aria-invalid={bad("qty")}
            aria-describedby={error ? `${hintId} ${errorId}` : hintId}
          />
          <span id={hintId} className="hint">
            Use a negative number to remove stock.
          </span>
        </div>
        {error && (
          <div id={errorId} className="alert alert-block" role="alert">
            {error}
          </div>
        )}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
