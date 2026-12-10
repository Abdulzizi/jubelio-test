"use client";

import { useEffect, useState } from "react";
import { useToastsStore, type Toast } from "@/store/toasts";
import styles from "./Toaster.module.css";

const AUTO_DISMISS_MS = 4000;

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useToastsStore((s) => s.dismiss);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => dismiss(toast.id), AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [paused, toast.id, dismiss]);

  return (
    <div
      className={`${styles.toast} ${toast.kind === "error" ? styles.error : styles.success}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className={styles.message}>{toast.message}</span>
      <button type="button" className={styles.close} onClick={() => dismiss(toast.id)} aria-label="Dismiss notification">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" aria-hidden="true">
          <path d="M4 4l12 12M16 4L4 16" />
        </svg>
      </button>
    </div>
  );
}

export default function Toaster() {
  const toasts = useToastsStore((s) => s.toasts);
  return (
    <div className={styles.stack}>
      <div role="status" className={styles.group}>
        {toasts
          .filter((t) => t.kind === "success")
          .map((t) => (
            <ToastItem key={t.id} toast={t} />
          ))}
      </div>
      <div role="alert" className={styles.group}>
        {toasts
          .filter((t) => t.kind === "error")
          .map((t) => (
            <ToastItem key={t.id} toast={t} />
          ))}
      </div>
    </div>
  );
}
