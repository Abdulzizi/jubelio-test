import type { Metadata } from "next";
import Nav from "@/components/Nav";
import styles from "./layout.module.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stock Manager",
  description: "Manage products and stock adjustments",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className={styles.header}>
          <div className={styles.inner}>
            <span className={styles.brand}>Stock Manager</span>
            <Nav />
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
