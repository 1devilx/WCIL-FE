import Link from "next/link";

import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "../content.module.css";

export default function ComparePage() {
  return <><SiteHeader /><main className={styles.page}><p className={styles.eyebrow}>Area comparison</p><h1>Your comparison starts with your matches</h1><p className={styles.lead}>Complete the quiz first. Selecting and comparing up to three recommended areas is the next product slice currently being built.</p><aside className={styles.notice}><h3>Foundation status</h3><p>The recommendation flow is working with five demo neighbourhoods. Comparison controls are intentionally disabled until selection persistence is implemented and tested.</p></aside><Link className={styles.cta} href={ROUTES.quiz}>Get my matches</Link></main></>;
}
