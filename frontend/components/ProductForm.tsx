"use client";

import { useId, useState } from "react";
import { errorMessage } from "@/lib/api";

export interface ProductValues {
  sku: string;
  title: string;
  image: string;
  price: number;
  description: string;
}

interface Props {
  initial?: Partial<Record<keyof ProductValues, string | number | null>>;
  skuReadOnly?: boolean;
  submitLabel: string;
  onSubmit: (values: ProductValues) => Promise<void>;
  onCancel: () => void;
}

export default function ProductForm({ initial, skuReadOnly, submitLabel, onSubmit, onCancel }: Props) {
  const [sku, setSku] = useState(String(initial?.sku ?? ""));
  const [title, setTitle] = useState(String(initial?.title ?? ""));
  const [image, setImage] = useState(String(initial?.image ?? ""));
  const [price, setPrice] = useState(String(initial?.price ?? ""));
  const [description, setDescription] = useState(String(initial?.description ?? ""));
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const errorId = useId();
  const bad = (name: string) => (invalid.includes(name) ? true : undefined);
  const describedBy = error ? errorId : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(price);
    const missing = [
      ["sku", sku],
      ["title", title],
      ["image", image],
      ["price", price],
    ]
      .filter(([, value]) => value.trim() === "")
      .map(([name]) => name);
    if (missing.length > 0) {
      setInvalid(missing);
      setError("SKU, title, image URL and price are required.");
      return;
    }
    if (!Number.isFinite(numeric) || numeric < 0) {
      setInvalid(["price"]);
      setError("Price must be a number of 0 or more.");
      return;
    }
    setInvalid([]);
    setError(null);
    setBusy(true);
    try {
      await onSubmit({
        sku: sku.trim(),
        title: title.trim(),
        image: image.trim(),
        price: numeric,
        description: description.trim(),
      });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <label className="field">
        SKU
        <input
          className="input"
          name="sku"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={sku}
          onChange={(e) => setSku(e.target.value)}
          readOnly={skuReadOnly}
          required
          aria-invalid={bad("sku")}
          aria-describedby={describedBy}
        />
      </label>
      <label className="field">
        Title
        <input
          className="input"
          name="title"
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          aria-invalid={bad("title")}
          aria-describedby={describedBy}
        />
      </label>
      <label className="field">
        Image URL
        <input
          className="input"
          type="url"
          name="image"
          autoComplete="off"
          spellCheck={false}
          value={image}
          onChange={(e) => setImage(e.target.value)}
          required
          aria-invalid={bad("image")}
          aria-describedby={describedBy}
        />
      </label>
      <label className="field">
        Price (USD)
        <input
          className="input"
          type="number"
          name="price"
          autoComplete="off"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          required
          aria-invalid={bad("price")}
          aria-describedby={describedBy}
        />
      </label>
      <label className="field">
        <span>
          Description <span className="hint">(optional)</span>
        </span>
        <textarea className="input" name="description" autoComplete="off" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>
      {error && (
        <div id={errorId} className="alert alert-block" role="alert">
          {error}
        </div>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
