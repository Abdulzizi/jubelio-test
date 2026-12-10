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
  const { items, total, loading, error, moreError, hasMore, importing, loadMore, reset, importProducts } = useProductsStore();
  const [selected, setSelected] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    reset();
    loadMore();
  }, [reset, loadMore]);

  useEffect(() => {
    const node = sentinel.current;
    if (!node || loading || !hasMore || error || moreError) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: "500px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, hasMore, error, moreError, items.length, loadMore]);

  async function onImport() {
    setNotice(null);
    const result = await importProducts();
    if (result) setNotice(`Imported ${result.inserted} new products, ${result.skipped} skipped`);
  }

  function backToTop() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    heading.current?.focus({ preventScroll: true });
  }

  const atEnd = !loading && !hasMore && !error && !moreError && items.length > 0;
  const skeletons = items.length === 0 ? 8 : Math.min(8, Math.max(total - items.length, 1));

  return (
    <>
      <div className="toolbar">
        <h1 ref={heading} tabIndex={-1}>
          Products
        </h1>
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
          {loading && Array.from({ length: skeletons }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}

      <div ref={sentinel} className={styles.sentinel} />

      <p className="sr-only" aria-live="polite">
        {loading ? "Loading products" : ""}
      </p>

      {items.length > 0 && (
        <div className={styles.footer}>
          <p className="muted">
            Showing {items.length} of {Math.max(total, items.length)} products
          </p>
          {moreError && (
            <div className={styles.more}>
              <ErrorBanner message={moreError} onRetry={loadMore} />
            </div>
          )}
          {atEnd && (
            <>
              <p>You have reached the end of the list.</p>
              <button type="button" className="btn" onClick={backToTop}>
                Back to top
              </button>
            </>
          )}
        </div>
      )}
      {!loading && !hasMore && !error && items.length === 0 && (
        <p className="empty">No products yet. Import the DummyJSON catalog or add one with Add product.</p>
      )}

      {selected && <ProductDetailModal sku={selected} onClose={() => setSelected(null)} />}
      {adding && <ProductFormModal onClose={() => setAdding(false)} />}
    </>
  );
}
