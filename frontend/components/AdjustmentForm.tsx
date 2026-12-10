"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { useAdjustmentsStore } from "@/store/adjustments";
import styles from "./AdjustmentForm.module.css";

export default function AdjustmentForm() {
  const create = useAdjustmentsStore((s) => s.create);
  const [sku, setSku] = useState("");
  const [qty, setQty] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(qty);
    if (!sku.trim() || qty.trim() === "") {
      setError("SKU and quantity are required.");
      return;
    }
    if (!Number.isInteger(n) || n === 0) {
      setError("Quantity must be a non-zero whole number.");
      return;
    }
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
    <form className={styles.form} onSubmit={submit} noValidate>
      <label className="field">
        SKU
        <input className="input" value={sku} onChange={(e) => setSku(e.target.value)} />
      </label>
      <label className="field">
        Quantity (negative to remove stock)
        <input
          className="input"
          type="number"
          step="1"
          value={qty}
          onChange={(e) => setQty(e.target.value)}
        />
      </label>
      <button type="submit" className={`btn btn-primary ${styles.submit}`} disabled={busy}>
        {busy ? "Adding…" : "Add"}
      </button>
      {error && (
        <div className={`alert ${styles.error}`} role="alert">
          {error}
        </div>
      )}
    </form>
  );
}
