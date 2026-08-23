import Link from "next/link";

import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "../content.module.css";

export default function AboutPage() {
  return <><SiteHeader /><main className={styles.page}><p className={styles.eyebrow}>About the project</p><h1>Make better everyday living decisions in Dubai</h1><p className={styles.lead}>Choosing a neighbourhood is about far more than finding a property. WhereCanILive UAE brings cost, time, transport, household needs and lifestyle into one practical decision.</p><div className={styles.grid}><article className={styles.card}><h2>More than housing</h2><p>We focus on how a place supports daily life: getting to work, moving around, managing costs and finding the right environment for your household.</p></article><article className={styles.card}><h2>Independent guidance</h2><p>We show ranges instead of false precision, label demo information clearly and include a realistic trade-off with every recommendation.</p></article><article className={styles.card}><h2>Privacy by default</h2><p>No account is required. Income is collected only as a broad optional range, and quiz answers stay in the browser session.</p></article><article className={styles.card}><h2>A wider direction</h2><p>Neighbourhood matching is the first step toward a broader decision platform for living, moving and settling into life in the UAE.</p></article></div><Link className={styles.cta} href={ROUTES.quiz}>Try the quiz</Link></main></>;
}
