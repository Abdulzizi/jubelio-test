"use client";

import { useEffect, useRef, useState } from "react";
import ErrorBanner from "@/components/ErrorBanner";
import ProductCard from "@/components/ProductCard";
import ProductCardSkeleton from "@/components/ProductCardSkeleton";
import ProductDetailModal from "@/components/ProductDetailModal";
import ProductFormModal from "@/components/ProductFormModal";
import { useProductsStore } from "@/store/products";
import styles from "./page.module.css";

export default function ProductsPage() {
  const { items, loading, error, hasMore, importing, loadMore, reset, importProducts } = useProductsStore();
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    reset();
    loadMore();
  }, [reset, loadMore]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || loading || !hasMore || error) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, hasMore, error, items.length, loadMore]);

  async function onImport() {
    setNotice(null);
    const result = await importProducts();
    if (result) setNotice(`Imported ${result.inserted} new products, ${result.skipped} skipped`);
  }

  return (
    <>
      <div className="toolbar">
        <h1>Products</h1>
        <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
          Add product
        </button>
        <button type="button" className="btn" onClick={onImport} disabled={importing}>
          {importing ? "Importing…" : "Import from DummyJSON"}
        </button>
      </div>

      {notice && (
        <div className="notice" role="status">
          <span>{notice}</span>
          <button type="button" className="btn btn-sm" onClick={() => setNotice(null)}>
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className={styles.banner}>
          <ErrorBanner message={error} onRetry={loadMore} />
        </div>
      )}

      {(items.length > 0 || loading) && (
        <div className={styles.grid} aria-busy={loading}>
          {items.map((p) => (
            <ProductCard key={p.sku} product={p} onOpen={setSelected} />
          ))}
          {loading && Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}

      <div ref={sentinel} className={styles.sentinel} />

      <p className="sr-only" aria-live="polite">
        {loading ? "Loading products" : ""}
      </p>
      {!loading && !hasMore && !error && items.length > 0 && <p className="status">No more products</p>}
      {!loading && !hasMore && !error && items.length === 0 && (
        <p className="empty">No products yet. Import the DummyJSON catalog or add one with Add product.</p>
      )}

      {selected && <ProductDetailModal sku={selected} onClose={() => setSelected(null)} />}
      {adding && <ProductFormModal onClose={() => setAdding(false)} />}
    </>
  );
}
