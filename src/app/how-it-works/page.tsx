import Link from "next/link";

import { DATA_SOURCES } from "@/features/recommendations/data/source-registry";
import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "../content.module.css";

const factors = [
  ["Affordability", "Compares the selected home type and annual rent budget with a typical rent range."],
  ["Commute", "Compares approximate neighbourhood commute data with the longest journey you would accept."],
  ["Public transport", "Uses a consistent transport score and becomes more important when you do not have a car."],
  ["Lifestyle", "Uses the score that corresponds to the neighbourhood personality you selected."],
  ["Family friendliness", "Has greater influence for family households without penalising other households unnecessarily."],
  ["Walkability", "Reflects how easily everyday needs can be reached without driving."],
  ["Evidence confidence", "Measures whether influential inputs are official, reproducibly derived, editorial or still illustrative. Lower confidence produces a wider likely-match range."],
];

const accuracySourceIds = new Set(["dld-rent-contracts", "rta-rail-map", "khda-schools", "dha-facilities", "dewa-tariffs"]);
const accuracySources = DATA_SOURCES.filter((source) => accuracySourceIds.has(source.id));

export default function HowItWorksPage() {
  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <p className={styles.eyebrow}>Transparent by design</p>
        <h1>How your neighbourhood matches are calculated</h1>
        <p className={styles.lead}>WhereCanILive uses a deterministic weighted model—not AI—to turn your answers into a focused shortlist you can understand.</p>
        <div className={styles.grid}>{factors.map(([title, copy]) => <article className={styles.card} key={title}><h2>{title}</h2><p>{copy}</p></article>)}</div>
        <aside className={styles.notice}>
          <h3>Accuracy comes before false precision</h3>
          <p>Every factor now carries an evidence grade. Current demo rent, commute and lifestyle values remain preliminary, so the product shows a likely range and confidence label rather than presenting the percentage as certain.</p>
          <p>Production inputs are being connected to {accuracySources.map((source, index) => <span key={source.id}>{index > 0 ? ", " : ""}<a href={source.url} target="_blank" rel="noreferrer">{source.publisher}</a></span>)}.</p>
          <p>Recommendations are informational and are not financial, legal or property advice.</p>
        </aside>
        <Link className={styles.cta} href={ROUTES.quiz}>Find my area</Link>
      </main>
    </>
  );
}
