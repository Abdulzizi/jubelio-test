"use client";

import { useProductsStore } from "@/store/products";
import Modal from "./Modal";
import ProductForm from "./ProductForm";

export default function ProductFormModal({ onClose }: { onClose: () => void }) {
  const create = useProductsStore((s) => s.create);
  return (
    <Modal title="Add product" onClose={onClose}>
      <ProductForm
        submitLabel="Add product"
        onCancel={onClose}
        onSubmit={async (v) => {
          await create({ ...v, description: v.description || null });
          onClose();
        }}
      />
    </Modal>
  );
}
