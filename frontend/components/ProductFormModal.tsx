"use client";

import { useProductsStore } from "@/store/products";
import { useToastsStore } from "@/store/toasts";
import Modal from "./Modal";
import ProductForm from "./ProductForm";

export default function ProductFormModal({ onClose }: { onClose: () => void }) {
  const create = useProductsStore((s) => s.create);
  const push = useToastsStore((s) => s.push);
  return (
    <Modal title="Add product" onClose={onClose}>
      <ProductForm
        submitLabel="Add product"
        onCancel={onClose}
        onSubmit={async (v) => {
          const product = await create({ ...v, description: v.description || null });
          push({ kind: "success", message: `Added product ${product.sku}` });
          onClose();
        }}
      />
    </Modal>
  );
}
