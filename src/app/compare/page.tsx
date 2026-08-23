"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { useCompareSelection } from "@/features/comparison/useCompareSelection";
import { demoNeighbourhoods } from "@/features/recommendations/data/demo-neighbourhoods";
import { calculateRecommendation } from "@/features/recommendations/scoring/recommendation";
import { readQuizAnswers } from "@/features/recommendations/storage";
import type { QuizAnswers } from "@/features/recommendations/types";
import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "./compare.module.css";

const homeLabels = { studio: "studio", oneBed: "1BR", twoBed: "2BR", villa: "villa" } as const;

function aed(value: number) {
  return new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", maximumFractionDigits: 0 }).format(value);
}

export default function ComparePage() {
  const compare = useCompareSelection();
  const [answers, setAnswers] = useState<QuizAnswers | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAnswers(readQuizAnswers());
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const results = useMemo(() => {
    if (!answers) return [];
    return compare.selectedSlugs
      .map((slug) => demoNeighbourhoods.find((area) => area.slug === slug))
      .filter((area) => area !== undefined)
      .map((area) => calculateRecommendation(area, answers))
      .filter((result) => result !== null);
  }, [answers, compare.selectedSlugs]);

  async function downloadReport() {
    if (!answers || !results.length) return;
    setDownloading(true);
    try {
      const { downloadLivingShortlistReport } = await import("@/features/report/generateLivingShortlistReport");
      downloadLivingShortlistReport(answers, results);
    } finally {
      setDownloading(false);
    }
  }

  if (!loaded || !compare.loaded) {
    return <main className={styles.state}><div className={styles.spinner} /><p>Loading your comparison…</p></main>;
  }

  if (!answers) {
    return <><SiteHeader /><main className={styles.state}><h1>Complete the quiz first</h1><p>Your answers are needed to calculate personalised comparison details.</p><Link href={ROUTES.quiz}>Start the quiz</Link></main></>;
  }

  if (!results.length) {
    return <><SiteHeader /><main className={styles.state}><h1>Choose areas to compare</h1><p>Add up to three neighbourhoods from your recommendation results.</p><Link href={ROUTES.results}>Go to my results</Link></main></>;
  }

  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <div className={styles.heading}>
          <div><p className={styles.eyebrow}>Your selected areas</p><h1>Compare daily life side by side</h1><p>No universal winner—use the differences to decide what matters most to you.</p></div>
          <div className={styles.headingActions}>
            <button type="button" onClick={downloadReport} disabled={downloading}>{downloading ? "Preparing report…" : "Download comparison PDF"}</button>
            <button type="button" className={styles.clearButton} onClick={compare.clear}>Clear all</button>
          </div>
        </div>
        <aside className={styles.demoBanner}>Demo values are illustrative and are not verified market information.</aside>
        <div className={styles.scroller}>
          <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${results.length}, minmax(270px, 1fr))` }}>
            {results.map((result) => {
              const area = result.neighbourhood;
              const rent = area.rent[answers.homeType];
              const commute = answers.workplace === "other" ? undefined : area.commuteMinutes[answers.workplace];
              return (
                <article className={styles.card} key={area.slug}>
                  <div className={styles.cardHeader}><span>{result.matchPercentage}% match</span><button type="button" onClick={() => compare.remove(area.slug)} aria-label={`Remove ${area.name} from comparison`}>Remove</button></div>
                  <p className={styles.confidence}>{result.matchRange.low}–{result.matchRange.high}% likely range · {result.confidence.label}</p>
                  <h2>{area.name}</h2>
                  <dl>
                    <div><dt>Typical {homeLabels[answers.homeType]} rent</dt><dd>{rent ? `${aed(rent.low)} - ${aed(rent.high)} / year` : "Unavailable"}</dd></div>
                    <div><dt>Estimated housing &amp; transport</dt><dd>{result.estimatedMonthlyCost ? `${aed(result.estimatedMonthlyCost.low)} - ${aed(result.estimatedMonthlyCost.high)} / month` : "Unavailable"}</dd></div>
                    <div><dt>Approximate commute</dt><dd>{commute ? `${commute} minutes` : "Not calculated"}</dd></div>
                    <div><dt>Public transport</dt><dd>{area.publicTransportScore}/10</dd></div>
                    <div><dt>Walkability</dt><dd>{area.walkabilityScore}/10</dd></div>
                    <div><dt>Family friendliness</dt><dd>{area.familyScore}/10</dd></div>
                    <div><dt>Car dependency</dt><dd className={styles.capitalize}>{area.carDependency}</dd></div>
                    <div><dt>Lifestyle fit</dt><dd>{area.lifestyleScores[answers.lifestyle]}/10</dd></div>
                  </dl>
                  <section className={styles.why}><h3>Why it fits</h3><p>{result.explanation}</p></section>
                  <section className={styles.tradeoff}><h3>Main trade-off</h3><p>{result.tradeOff}</p></section>
                  <div className={styles.tags}>{area.bestFor.map((tag) => <span key={tag}>{tag}</span>)}</div>
                  <Link className={styles.areaLink} href={ROUTES.area(area.slug)}>View {area.name}</Link>
                </article>
              );
            })}
          </div>
        </div>
        <Link className={styles.backLink} href={ROUTES.results}>← Back to my results</Link>
      </main>
    </>
  );
}
