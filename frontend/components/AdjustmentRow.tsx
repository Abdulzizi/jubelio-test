"use client";

import { useId, useState } from "react";
import { errorMessage } from "@/lib/api";
import { dateTime, money } from "@/lib/format";
import type { Adjustment } from "@/lib/types";
import { useAdjustmentsStore } from "@/store/adjustments";
import styles from "./AdjustmentRow.module.css";

export default function AdjustmentRow({ adjustment }: { adjustment: Adjustment }) {
  const update = useAdjustmentsStore((s) => s.update);
  const remove = useAdjustmentsStore((s) => s.remove);
  const [editing, setEditing] = useState(false);
  const [sku, setSku] = useState(adjustment.sku);
  const [qty, setQty] = useState(String(adjustment.qty));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const errorId = useId();

  function startEdit() {
    setSku(adjustment.sku);
    setQty(String(adjustment.qty));
    setError(null);
    setEditing(true);
  }

  async function save() {
    const n = Number(qty);
    if (!sku.trim() || qty.trim() === "" || !Number.isInteger(n) || n === 0) {
      setError("SKU is required and quantity must be a non-zero whole number.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await update(adjustment.id, { sku: sku.trim(), qty: n });
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  async function onDelete() {
    if (!window.confirm(`Delete adjustment #${adjustment.id}?`)) return;
    setBusy(true);
    setError(null);
    try {
      await remove(adjustment.id);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <>
      <tr>
        <td data-label="ID">
          {adjustment.id}
        </td>
        <td data-label="SKU">
          {editing ? (
            <input
              className={`input ${styles.edit}`}
              aria-label={`SKU for adjustment ${adjustment.id}`}
              name="sku"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              aria-describedby={error ? errorId : undefined}
            />
          ) : (
            adjustment.sku
          )}
        </td>
        <td data-label="Product">
          {adjustment.product_title}
        </td>
        <td className={styles.num} data-label="Qty">
          {editing ? (
            <input
              className={`input ${styles.edit}`}
              type="number"
              step="1"
              aria-label={`Quantity for adjustment ${adjustment.id}`}
              name="qty"
              autoComplete="off"
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              aria-describedby={error ? errorId : undefined}
            />
          ) : (
            <span className={adjustment.qty > 0 ? styles.pos : styles.neg}>
              {adjustment.qty > 0 ? `+${adjustment.qty}` : adjustment.qty}
            </span>
          )}
        </td>
        <td className={styles.num} data-label="Amount">
          {money(adjustment.amount)}
        </td>
        <td className={styles.when} data-label="Created">
          {dateTime(adjustment.created_at)}
        </td>
        <td data-cell="actions">
          <div className="actions">
            {editing ? (
              <>
                <button type="button" className="btn btn-sm btn-primary" onClick={save} disabled={busy}>
                  Save
                </button>
                <button type="button" className="btn btn-sm" onClick={() => setEditing(false)} disabled={busy}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-sm" onClick={startEdit} disabled={busy}>
                  Edit
                </button>
                <button type="button" className="btn btn-sm btn-danger" onClick={onDelete} disabled={busy}>
                  Delete
                </button>
              </>
            )}
          </div>
        </td>
      </tr>
      {error && (
        <tr data-error>
          <td colSpan={7} className={styles.errorCell}>
            <div id={errorId} className="alert" role="alert">
              {error}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
