"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { useCompareSelection } from "@/features/comparison/useCompareSelection";
import { demoNeighbourhoods } from "@/features/recommendations/data/demo-neighbourhoods";
import { rankNeighbourhoods } from "@/features/recommendations/scoring/recommendation";
import { readQuizAnswers } from "@/features/recommendations/storage";
import type { QuizAnswers } from "@/features/recommendations/types";
import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "./results.module.css";

const homeLabels = { studio: "studio", oneBed: "1BR", twoBed: "2BR", villa: "villa" } as const;
const workplaceLabels = {
  difc: "DIFC", downtown: "Downtown Dubai", businessBay: "Business Bay", mediaCity: "Dubai Media City",
  internetCity: "Dubai Internet City", marina: "Dubai Marina", airport: "Dubai Airport", jebelAli: "Jebel Ali",
  siliconOasis: "Dubai Silicon Oasis", other: "your workplace",
} as const;

function aed(value: number) {
  return new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", maximumFractionDigits: 0 }).format(value);
}

export default function ResultsPage() {
  const [answers, setAnswers] = useState<QuizAnswers | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const compare = useCompareSelection();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAnswers(readQuizAnswers());
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const results = useMemo(() => answers ? rankNeighbourhoods(demoNeighbourhoods, answers) : [], [answers]);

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

  if (!loaded) {
    return <main className={styles.state}><div className={styles.spinner} /><h1>Finding your best Dubai matches…</h1><p>Checking your budget, commute and lifestyle.</p></main>;
  }

  if (!answers) {
    return <><SiteHeader /><main className={styles.empty}><span aria-hidden="true">⌁</span><h1>We need your preferences first</h1><p>Complete the short quiz to receive neighbourhood recommendations tailored to you.</p><Link href={ROUTES.quiz}>Start the quiz</Link></main></>;
  }

  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>Your personalised shortlist</p>
          <h1>Your best Dubai matches</h1>
          <p>Based on your {homeLabels[answers.homeType]} budget, commute to {workplaceLabels[answers.workplace]} and the priorities you selected.</p>
          <button className={styles.reportButton} type="button" onClick={downloadReport} disabled={downloading}>{downloading ? "Preparing report…" : "Download my living shortlist"}</button>
        </div>

        <aside className={styles.demoBanner}><strong>Demo neighbourhood data</strong><span>These illustrative values are for product development and must not be treated as verified market information.</span></aside>

        {results.length ? (
          <div className={styles.results}>
            {results.map((result, index) => {
              const rent = result.neighbourhood.rent[answers.homeType];
              const commute = answers.workplace === "other" ? undefined : result.neighbourhood.commuteMinutes[answers.workplace];
              return (
                <article className={`${styles.card} ${index === 0 ? styles.topCard : ""}`} key={result.neighbourhood.id}>
                  <div className={styles.cardTop}>
                    <span className={styles.rank}>#{index + 1}</span>
                    <div className={styles.matchBlock}>
                      <div className={styles.match}><strong>{result.matchPercentage}%</strong><span>Estimated match</span></div>
                      <small>{result.matchRange.low}–{result.matchRange.high}% likely range · {result.confidence.label}</small>
                    </div>
                  </div>
                  <h2>{result.neighbourhood.name}</h2>
                  <p className={styles.description}>{result.neighbourhood.description}</p>
                  <dl className={styles.metrics}>
                    <div><dt>Typical {homeLabels[answers.homeType]} rent</dt><dd>{rent ? `${aed(rent.low)}–${aed(rent.high)} / year` : "Not available"}</dd></div>
                    <div><dt>Approx. commute</dt><dd>{commute ? `${commute} minutes` : "Not calculated"}</dd></div>
                    <div><dt>Public transport</dt><dd>{result.neighbourhood.publicTransportScore}/10</dd></div>
                    <div><dt>Car dependency</dt><dd className={styles.capitalize}>{result.neighbourhood.carDependency}</dd></div>
                  </dl>
                  <div className={styles.insightGrid}>
                    <section className={styles.why}><h3>Why it fits you</h3><p>{result.explanation}</p></section>
                    <section className={styles.tradeoff}><h3>Things to consider</h3><p>{result.tradeOff}.</p></section>
                  </div>
                  {result.estimatedMonthlyCost && <p className={styles.cost}><span>Estimated monthly housing &amp; transport cost</span><strong>{aed(result.estimatedMonthlyCost.low)}–{aed(result.estimatedMonthlyCost.high)}</strong><small>Actual costs vary by building, usage and personal spending.</small></p>}
                  <div className={styles.actions}>
                    <Link href={ROUTES.area(result.neighbourhood.slug)}>View area</Link>
                    <button
                      type="button"
                      className={compare.isSelected(result.neighbourhood.slug) ? styles.selectedButton : ""}
                      aria-pressed={compare.isSelected(result.neighbourhood.slug)}
                      disabled={compare.isFull && !compare.isSelected(result.neighbourhood.slug)}
                      title={compare.isFull && !compare.isSelected(result.neighbourhood.slug) ? "Remove an area before adding another" : undefined}
                      onClick={() => compare.toggle(result.neighbourhood.slug)}
                    >
                      {compare.isSelected(result.neighbourhood.slug) ? "Added to compare" : compare.isFull ? "3 area limit" : "Add to compare"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <section className={styles.noResults}><h2>We couldn&apos;t find a strong match</h2><p>Try choosing another home type or increasing your rent budget.</p><Link href={ROUTES.quiz}>Review my answers</Link></section>
        )}
      </main>
      {compare.loaded && compare.selectedSlugs.length > 0 && (
        <aside className={styles.compareBar} aria-label="Comparison selection">
          <span><strong>{compare.selectedSlugs.length}</strong> of 3 areas selected</span>
          <Link href={ROUTES.compare}>Compare areas <span aria-hidden="true">→</span></Link>
        </aside>
      )}
    </>
  );
}
