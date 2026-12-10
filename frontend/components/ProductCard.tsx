import { money } from "@/lib/format";
import type { Product } from "@/lib/types";
import ProductImage from "./ProductImage";
import StockBadge from "./StockBadge";
import styles from "./ProductCard.module.css";

interface Props {
  product: Product;
  onOpen: (sku: string) => void;
}

export default function ProductCard({ product, onOpen }: Props) {
  return (
    <button type="button" className={styles.card} onClick={() => onOpen(product.sku)}>
      <span className={styles.media}>
        <ProductImage src={product.image} alt="" />
      </span>
      <span className={styles.info}>
        <span className={styles.title} title={product.title}>
          {product.title}
        </span>
        <span className={styles.sku}>SKU {product.sku}</span>
        <span className={styles.row}>
          <span className={styles.price}>{money(product.price)}</span>
          <StockBadge stock={product.stock} />
        </span>
      </span>
    </button>
  );
}
