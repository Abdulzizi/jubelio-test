"use client";

import { useId, useState } from "react";
import { errorMessage } from "@/lib/api";
import { useAdjustmentsStore } from "@/store/adjustments";
import styles from "./AdjustmentForm.module.css";

export default function AdjustmentForm() {
  const create = useAdjustmentsStore((s) => s.create);
  const [sku, setSku] = useState("");
  const [qty, setQty] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const ids = useId();
  const titleId = `${ids}-title`;
  const skuId = `${ids}-sku`;
  const qtyId = `${ids}-qty`;
  const hintId = `${ids}-hint`;
  const errorId = `${ids}-error`;
  const bad = (name: string) => (invalid.includes(name) ? true : undefined);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(qty);
    if (!sku.trim() || qty.trim() === "") {
      setInvalid([...(sku.trim() ? [] : ["sku"]), ...(qty.trim() ? [] : ["qty"])]);
      setError("SKU and quantity are required.");
      return;
    }
    if (!Number.isInteger(n) || n === 0) {
      setInvalid(["qty"]);
      setError("Quantity must be a non-zero whole number.");
      return;
    }
    setInvalid([]);
    setError(null);
    setBusy(true);
    try {
      await create({ sku: sku.trim(), qty: n });
      setSku("");
      setQty("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate aria-labelledby={titleId}>
      <h2 id={titleId} className={styles.title}>
        New adjustment
      </h2>
      <div className={`field ${styles.sku}`}>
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
      <div className={`field ${styles.qty}`}>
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
      </div>
      <span id={hintId} className={`hint ${styles.hint}`}>
        Use a negative number to remove stock.
      </span>
      <button type="submit" className={`btn btn-primary ${styles.submit}`} disabled={busy}>
        {busy ? "Adding…" : "Add adjustment"}
      </button>
      {error && (
        <div id={errorId} className={`alert ${styles.error}`} role="alert">
          {error}
        </div>
      )}
    </form>
  );
}
