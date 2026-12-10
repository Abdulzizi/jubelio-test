"use client";

import { useId, useRef, useState } from "react";
import { checkAdjustment } from "@/lib/adjustment";
import { errorMessage } from "@/lib/api";
import { useAdjustmentsStore } from "@/store/adjustments";
import { useToastsStore } from "@/store/toasts";
import styles from "./AdjustmentForm.module.css";

export default function AdjustmentForm() {
  const create = useAdjustmentsStore((s) => s.create);
  const push = useToastsStore((s) => s.push);
  const skuInput = useRef<HTMLInputElement>(null);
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
      await create(check.value);
      push({
        kind: "success",
        message: `Added ${check.value.qty > 0 ? "+" : ""}${check.value.qty} to ${check.value.sku}`,
      });
      setSku("");
      setQty("");
      skuInput.current?.focus();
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
          ref={skuInput}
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
