"use client";

import { useEffect } from "react";
import AdjustmentForm from "@/components/AdjustmentForm";
import AdjustmentRow from "@/components/AdjustmentRow";
import ErrorBanner from "@/components/ErrorBanner";
import Pagination from "@/components/Pagination";
import { useAdjustmentsStore } from "@/store/adjustments";
import styles from "./page.module.css";

export default function AdjustmentsPage() {
  const { items, page, total, limit, loading, error, load } = useAdjustmentsStore();

  useEffect(() => {
    load(1);
  }, [load]);

  return (
    <>
      <div className="toolbar">
        <h1>Adjustments</h1>
      </div>
      <AdjustmentForm />
      {error && (
        <div className={styles.banner}>
          <ErrorBanner message={error} onRetry={() => load(page)} />
        </div>
      )}
      {items.length > 0 && (
        <div className={styles.wrapper}>
          <table className={styles.table}>
            <caption className="sr-only">Stock adjustments</caption>
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">SKU</th>
                <th scope="col">Product</th>
                <th scope="col">Qty</th>
                <th scope="col">Amount</th>
                <th scope="col">Created</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((a) => (
                <AdjustmentRow key={a.id} adjustment={a} />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {loading && <p className="status">Loading…</p>}
      {!loading && !error && items.length === 0 && (
        <p className="empty">No adjustments yet. Add one above to change a product&apos;s stock.</p>
      )}
      <Pagination page={page} total={total} limit={limit} disabled={loading} onChange={load} />
    </>
  );
}
