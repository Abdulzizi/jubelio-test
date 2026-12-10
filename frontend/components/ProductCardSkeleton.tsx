import styles from "./ProductCard.module.css";

export default function ProductCardSkeleton() {
  return (
    <div className={`${styles.card} ${styles.skeleton}`} aria-hidden="true">
      <span className={styles.block} />
      <span className={styles.info}>
        <span className={`${styles.bar} ${styles.barTitle}`} />
        <span className={`${styles.bar} ${styles.barSku}`} />
        <span className={`${styles.bar} ${styles.barRow}`} />
      </span>
    </div>
  );
}
