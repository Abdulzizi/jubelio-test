"use client";

import { useState } from "react";
import styles from "./ProductImage.module.css";

interface Props {
  src: string;
  alt: string;
}

export default function ProductImage({ src, alt }: Props) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;
  return (
    <div className={styles.frame}>
      {failed ? (
        <div className={styles.fallback}>No image</div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className={styles.img} src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} />
      )}
    </div>
  );
}
