"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { dateTime, money } from "@/lib/format";
import type { Adjustment } from "@/lib/types";
import { useAdjustmentsStore } from "@/store/adjustments";
import { useToastsStore } from "@/store/toasts";
import styles from "./AdjustmentRow.module.css";

interface Props {
  adjustment: Adjustment;
  onEdit: (adjustment: Adjustment) => void;
}

export default function AdjustmentRow({ adjustment, onEdit }: Props) {
  const remove = useAdjustmentsStore((s) => s.remove);
  const push = useToastsStore((s) => s.push);
  const [busy, setBusy] = useState(false);

  async function onDelete() {
    if (!window.confirm(`Delete adjustment #${adjustment.id}?`)) return;
    setBusy(true);
    try {
      await remove(adjustment.id);
      push({ kind: "success", message: `Deleted adjustment #${adjustment.id}` });
    } catch (e) {
      push({ kind: "error", message: errorMessage(e) });
      setBusy(false);
    }
  }

  return (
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
          <button type="button" className="btn btn-sm btn-danger" onClick={onDelete} disabled={busy}>
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}
