import type { ReactNode } from "react";
import styles from "@/features/auth/components/style.module.css";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className={styles.shell}>
      <div className={styles.background} aria-hidden="true" />
      <section className={styles.card}>{children}</section>
    </main>
  );
}