"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { useCompareSelection } from "@/features/comparison/useCompareSelection";
import { calculateRecommendation } from "@/features/recommendations/scoring/recommendation";
import { readQuizAnswers } from "@/features/recommendations/storage";
import type { Neighbourhood, QuizAnswers } from "@/features/recommendations/types";
import { SiteHeader } from "@/shared/components/SiteHeader/SiteHeader";
import { ROUTES } from "@/shared/constants/routes";

import styles from "./area.module.css";

const homeLabels = { studio: "studio", oneBed: "1BR", twoBed: "2BR", villa: "villa" } as const;

function aed(value: number) {
  return new Intl.NumberFormat("en-AE", { style: "currency", currency: "AED", maximumFractionDigits: 0 }).format(value);
}

export function AreaDetailClient({ area }: { area: Neighbourhood }) {
  const compare = useCompareSelection();
  const [answers, setAnswers] = useState<QuizAnswers | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setAnswers(readQuizAnswers()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const result = useMemo(() => answers ? calculateRecommendation(area, answers) : null, [answers, area]);
  const rent = answers ? area.rent[answers.homeType] : area.rent.oneBed ?? area.rent.studio;
  const commute = answers && answers.workplace !== "other" ? area.commuteMinutes[answers.workplace] : undefined;
  const selected = compare.isSelected(area.slug);
  const comparisonDisabled = compare.isFull && !selected;

  return (
    <>
      <SiteHeader />
      <main className={styles.page}>
        <div className={styles.demo}>Demo neighbourhood profile · Updated {area.lastUpdated}</div>
        <div className={styles.titleRow}>
          <div><p className={styles.eyebrow}>Dubai neighbourhood</p><h1>{area.name}</h1></div>
          {result && <div className={styles.match}><strong>{result.matchPercentage}%</strong><span>Your match</span></div>}
        </div>
        <p className={styles.lead}>{area.description}</p>
        <dl className={styles.stats}>
          <div><dt>{answers ? `Typical ${homeLabels[answers.homeType]} rent` : "Example rent range"}</dt><dd>{rent ? `${aed(rent.low)} - ${aed(rent.high)}` : "Unavailable"}</dd></div>
          <div><dt>Approximate commute</dt><dd>{commute ? `${commute} min` : "Profile needed"}</dd></div>
          <div><dt>Public transport</dt><dd>{area.publicTransportScore}/10</dd></div>
          <div><dt>Walkability</dt><dd>{area.walkabilityScore}/10</dd></div>
          <div><dt>Family fit</dt><dd>{area.familyScore}/10</dd></div>
          <div><dt>Car dependency</dt><dd>{area.carDependency}</dd></div>
        </dl>

        {result ? (
          <div className={styles.personalised}>
            <section className={styles.why}><h2>Why it fits you</h2><p>{result.explanation}</p></section>
            <section className={styles.consider}><h2>Things to consider</h2><p>{result.tradeOff}</p></section>
            {result.estimatedMonthlyCost && <section className={styles.cost}><span>Estimated monthly housing &amp; transport</span><strong>{aed(result.estimatedMonthlyCost.low)} - {aed(result.estimatedMonthlyCost.high)}</strong><small>Actual costs vary by building, usage and personal spending.</small></section>}
          </div>
        ) : (
          <aside className={styles.profileNote}>Complete the quiz to see your match score, personalised explanation, commute and monthly cost estimate.</aside>
        )}

        <div className={styles.columns}>
          <section><h2>Best for</h2><ul>{area.bestFor.map((item) => <li key={item}>{item}</li>)}</ul></section>
          <section className={styles.consider}><h2>Things to consider</h2><ul>{area.watchOutFor.map((item) => <li key={item}>{item}</li>)}</ul></section>
        </div>
        <div className={styles.actions}>
          <button type="button" className={selected ? styles.selectedButton : ""} disabled={comparisonDisabled} onClick={() => compare.toggle(area.slug)}>{selected ? "Added to compare" : comparisonDisabled ? "3 area limit" : "Add to compare"}</button>
          <Link href={answers ? ROUTES.results : ROUTES.quiz}>{answers ? "← Back to my results" : "Take the quiz"}</Link>
          {compare.selectedSlugs.length > 0 && <Link href={ROUTES.compare}>Compare selected areas →</Link>}
        </div>
      </main>
    </>
  );
}
