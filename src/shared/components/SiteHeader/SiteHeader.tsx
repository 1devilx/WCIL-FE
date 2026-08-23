import Link from "next/link";

import { ROUTES } from "@/shared/constants/routes";

import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link className={styles.brand} href={ROUTES.home} aria-label="WhereCanILive UAE home">
          <span className={styles.mark} aria-hidden="true">W</span>
          <span>WhereCanILive <small>UAE</small></span>
        </Link>
        <nav className={styles.nav} aria-label="Primary navigation">
          <Link href={ROUTES.howItWorks}>How it works</Link>
          <Link href={ROUTES.compare}>Compare</Link>
          <Link href={ROUTES.about}>About</Link>
        </nav>
        <Link className={styles.cta} href={ROUTES.quiz}>Find my area</Link>
      </div>
    </header>
  );
}
