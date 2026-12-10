import styles from "./ProductCard.module.css";

export default function StockBadge({ stock }: { stock: number }) {
  return (
    <span className={`${styles.badge} ${stock === 0 ? styles.out : ""}`}>
      {stock === 0 ? "Out of stock" : `${stock.toLocaleString("en-US")} in stock`}
    </span>
  );
}
