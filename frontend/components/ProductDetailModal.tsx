"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/api";
import { money } from "@/lib/format";
import { useProductsStore } from "@/store/products";
import { useToastsStore } from "@/store/toasts";
import Modal from "./Modal";
import ProductForm from "./ProductForm";
import ProductImage from "./ProductImage";
import StockBadge from "./StockBadge";
import styles from "./ProductDetailModal.module.css";

interface Props {
  sku: string;
  onClose: () => void;
}

type Mode = "view" | "edit" | "confirm";

export default function ProductDetailModal({ sku, onClose }: Props) {
  const product = useProductsStore((s) => s.items.find((p) => p.sku === sku));
  const update = useProductsStore((s) => s.update);
  const remove = useProductsStore((s) => s.remove);
  const push = useToastsStore((s) => s.push);
  const [mode, setMode] = useState<Mode>("view");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!product) return null;

  async function confirmDelete() {
    setBusy(true);
    setError(null);
    try {
      await remove(sku);
      push({ kind: "success", message: `Deleted ${sku} and its adjustments` });
      onClose();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <Modal title={product.title} onClose={onClose}>
      {mode === "edit" ? (
        <ProductForm
          initial={product}
          skuReadOnly
          submitLabel="Save changes"
          onCancel={() => setMode("view")}
          onSubmit={async (v) => {
            await update(sku, {
              title: v.title,
              image: v.image,
              price: v.price,
              description: v.description || null,
            });
            push({ kind: "success", message: `Saved changes to ${sku}` });
            setMode("view");
          }}
        />
      ) : (
        <>
          <div className={styles.image}>
            <ProductImage src={product.image} alt={product.title} />
          </div>
          <p className="muted">SKU {product.sku}</p>
          <div className={styles.meta}>
            <span className={styles.price}>{money(product.price)}</span>
            <StockBadge stock={product.stock} />
          </div>
          <p className={styles.description}>{product.description || "No description."}</p>
          {error && (
            <div className={`alert ${styles.error}`} role="alert">
              {error}
            </div>
          )}
          {mode === "confirm" ? (
            <>
              <p className={styles.confirm}>Delete this product and all its adjustments?</p>
              <div className="actions">
                <button type="button" className="btn" onClick={() => setMode("view")} disabled={busy}>
                  Cancel
                </button>
                <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={busy}>
                  {busy ? "Deleting…" : "Confirm delete"}
                </button>
              </div>
            </>
          ) : (
            <div className="actions">
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  setError(null);
                  setMode("confirm");
                }}
              >
                Delete
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setError(null);
                  setMode("edit");
                }}
              >
                Edit
              </button>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}
