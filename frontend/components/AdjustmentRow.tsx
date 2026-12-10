"use client";

import { useId, useState } from "react";
import { errorMessage } from "@/lib/api";
import { dateTime, money } from "@/lib/format";
import type { Adjustment } from "@/lib/types";
import { useAdjustmentsStore } from "@/store/adjustments";
import styles from "./AdjustmentRow.module.css";

interface Props {
  adjustment: Adjustment;
  onEdit: (adjustment: Adjustment) => void;
}

export default function AdjustmentRow({ adjustment, onEdit }: Props) {
  const remove = useAdjustmentsStore((s) => s.remove);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const errorId = useId();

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
        <td data-cell="id">{adjustment.id}</td>
        <td data-label="SKU">{adjustment.sku}</td>
        <td data-label="Product">{adjustment.product_title}</td>
        <td className={styles.num} data-label="Qty">
          <span className={adjustment.qty > 0 ? styles.pos : styles.neg}>
            {adjustment.qty > 0 ? `+${adjustment.qty}` : adjustment.qty}
          </span>
        </td>
        <td className={styles.num} data-label="Amount">
          {money(adjustment.amount)}
        </td>
        <td className={styles.when} data-label="Created">
          {dateTime(adjustment.created_at)}
        </td>
        <td data-cell="actions">
          <div className="actions">
            <button type="button" className="btn btn-sm" onClick={() => onEdit(adjustment)} disabled={busy}>
              Edit
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={onDelete}
              disabled={busy}
              aria-describedby={error ? errorId : undefined}
            >
              Delete
            </button>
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
