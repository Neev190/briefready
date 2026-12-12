import { type ReactNode } from "react";
import { SkipLink } from "./SkipLink";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import styles from "./PageShell.module.css";

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className={styles.shell}>
      <SkipLink />
      <Navbar />
      <main id="main-content" className={styles.main}>
        {children}
      </main>
      <Footer />
    </div>
  );
}
