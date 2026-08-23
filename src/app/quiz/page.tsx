"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { clearQuizAnswers, QUIZ_STORAGE_KEY, writeQuizAnswers } from "@/features/recommendations/storage";
import type { HomeType, Household, IncomeRange, Lifestyle, Priority, QuizAnswers, Workplace } from "@/features/recommendations/types";
import { ROUTES } from "@/shared/constants/routes";

import styles from "./quiz.module.css";

const homeOptions: Array<[HomeType, string, string]> = [
  ["studio", "Studio", "A compact home for one"],
  ["oneBed", "1 Bedroom", "A separate bedroom and living space"],
  ["twoBed", "2 Bedrooms", "More room for family or working from home"],
  ["villa", "Villa", "A larger standalone or townhouse-style home"],
];

const incomeOptions: Array<[IncomeRange, string, string?]> = [
  ["under10k", "Under AED 10,000"],
  ["10to15k", "AED 10,000–15,000"],
  ["15to25k", "AED 15,000–25,000"],
  ["25to40k", "AED 25,000–40,000"],
  ["40to60k", "AED 40,000–60,000"],
  ["60to80k", "AED 60,000–80,000"],
  ["80to100k", "AED 80,000–100,000"],
  ["over100k", "More than AED 100,000"],
  ["preferNotToSay", "Prefer not to say", "You can still receive complete recommendations"],
];

const workplaceOptions: Array<[Workplace, string]> = [
  ["difc", "DIFC"], ["downtown", "Downtown Dubai"], ["businessBay", "Business Bay"],
  ["mediaCity", "Dubai Media City"], ["internetCity", "Dubai Internet City"], ["marina", "Dubai Marina"],
  ["airport", "Dubai Airport"], ["jebelAli", "Jebel Ali"], ["siliconOasis", "Dubai Silicon Oasis"], ["other", "Other"],
];

const priorityOptions: Array<[Priority, string, string]> = [
  ["savingMoney", "Saving money", "Give affordability the strongest influence"],
  ["shortCommute", "Short commute", "Prioritise time closer to work"],
  ["publicTransport", "Public transport", "Prioritise Metro, bus and walkability"],
  ["lifestyle", "Lifestyle", "Prioritise the neighbourhood atmosphere"],
  ["familyFriendliness", "Family friendliness", "Prioritise a family-oriented environment"],
];

const lifestyleOptions: Array<[Lifestyle, string]> = [
  ["quiet", "Quiet"], ["balanced", "Balanced"], ["social", "Social"], ["premium", "Premium"], ["familyFocused", "Family-focused"],
];

function formatAed(value: number) {
  return new Intl.NumberFormat("en-AE", { maximumFractionDigits: 0 }).format(value);
}

export default function QuizPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = window.sessionStorage.getItem(QUIZ_STORAGE_KEY);
        if (saved) setAnswers(JSON.parse(saved) as Partial<QuizAnswers>);
      } catch {
        window.sessionStorage.removeItem(QUIZ_STORAGE_KEY);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function update<K extends keyof QuizAnswers>(key: K, value: QuizAnswers[K]) {
    const next = { ...answers, [key]: value };
    setAnswers(next);
    writeQuizAnswers(next);
  }

  function updateRentBudget(value: string) {
    if (value === "") {
      const next = { ...answers };
      delete next.annualRentBudget;
      setAnswers(next);
      writeQuizAnswers(next);
      return;
    }

    update("annualRentBudget", Number(value));
  }

  const complete = [
    Boolean(answers.lifestyle),
    Boolean(answers.household),
    Boolean(answers.workplace),
    answers.hasCar !== undefined,
    Boolean(answers.maxCommuteMinutes),
    Boolean(answers.priority),
    Boolean(answers.homeType),
    Boolean(answers.annualRentBudget && answers.annualRentBudget > 0),
    true,
  ];

  function continueQuiz() {
    if (!complete[step]) return;
    if (step < 8) {
      setStep((current) => current + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const finalAnswers = {
      ...answers,
      monthlyIncomeRange: answers.monthlyIncomeRange ?? "preferNotToSay",
    };
    setAnswers(finalAnswers);
    writeQuizAnswers(finalAnswers);
    router.push(ROUTES.results);
  }

  function resetQuiz() {
    clearQuizAnswers();
    setAnswers({});
    setStep(0);
  }

  function renderOptions<T extends string>(options: Array<[T, string, string?]>, selected: T | undefined, onSelect: (value: T) => void) {
    return (
      <div className={styles.options}>
        {options.map(([value, label, description]) => (
          <button className={`${styles.option} ${selected === value ? styles.selected : ""}`} type="button" key={value} onClick={() => onSelect(value)} aria-pressed={selected === value}>
            <span><strong>{label}</strong>{description && <small>{description}</small>}</span>
            <span className={styles.check} aria-hidden="true">{selected === value ? "✓" : ""}</span>
          </button>
        ))}
      </div>
    );
  }

  function question() {
    switch (step) {
      case 0:
        return <><h1>What kind of neighbourhood feels most like you?</h1><p>Start with the atmosphere you want around you day to day.</p>{renderOptions(lifestyleOptions, answers.lifestyle, (value) => update("lifestyle", value))}</>;
      case 1:
        return <><h1>Who will you be living with?</h1><p>Your household changes which everyday features are most useful.</p>{renderOptions<Household>([["solo", "Just me"], ["partner", "Partner"], ["family", "Family"]], answers.household, (value) => update("household", value))}</>;
      case 2:
        return <><h1>Where do you spend most of your working week?</h1><p>This helps us understand the journeys that may shape your routine. Commute times are approximate.</p>{renderOptions(workplaceOptions, answers.workplace, (value) => update("workplace", value))}{answers.workplace === "other" && <div className={styles.note}>We won&apos;t pretend to calculate a commute we cannot map. Your other preferences will determine the ranking.</div>}</>;
      case 3:
        return <><h1>Do you normally have access to a car?</h1><p>This changes how strongly public transport, walkability and car dependency affect your matches.</p>{renderOptions([["yes", "Yes", "I normally drive"], ["no", "No", "I rely on public transport, taxis or walking"]], answers.hasCar === undefined ? undefined : answers.hasCar ? "yes" : "no", (value) => update("hasCar", value === "yes"))}</>;
      case 4:
        return <><h1>What&apos;s the longest regular commute you&apos;d be comfortable with?</h1><p>Choose the approximate one-way journey you would accept on a typical day.</p>{renderOptions([[15, "15 minutes"], [30, "30 minutes"], [45, "45 minutes"], [60, "60 minutes"], [75, "More than 60 minutes"]].map(([value, label]) => [String(value), String(label)]), answers.maxCommuteMinutes ? String(answers.maxCommuteMinutes) : undefined, (value) => update("maxCommuteMinutes", Number(value)))}</>;
      case 5:
        return <><h1>What would make the biggest difference to your daily life?</h1><p>Your choice adjusts the recommendation weights transparently.</p>{renderOptions(priorityOptions, answers.priority, (value) => update("priority", value))}</>;
      case 6:
        return <><h1>What type of home would suit your household?</h1><p>We&apos;ll compare your budget only with relevant demo rent ranges.</p>{renderOptions(homeOptions, answers.homeType, (value) => update("homeType", value))}</>;
      case 7:
        return <><h1>What is the most you&apos;d comfortably pay in rent each year?</h1><p>Use a comfortable limit, not the absolute most you could spend.</p><label className={styles.currency}><span>AED</span><input aria-label="Maximum annual rent" inputMode="numeric" type="number" min="1" step="5000" placeholder="90,000" value={answers.annualRentBudget && answers.annualRentBudget > 0 ? answers.annualRentBudget : ""} onChange={(event) => updateRentBudget(event.target.value)} autoFocus /></label>{answers.annualRentBudget ? <small className={styles.inputHint}>AED {formatAed(answers.annualRentBudget)} per year</small> : null}</>;
      default:
        return <><h1>Would you like to share an income range?</h1><p>This optional context helps us understand future affordability features. It does not change today&apos;s ranking, and you can skip it completely.</p>{renderOptions(incomeOptions, answers.monthlyIncomeRange, (value) => update("monthlyIncomeRange", value))}</>;
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <button type="button" className={styles.brand} onClick={() => router.push(ROUTES.home)}>WhereCanILive <small>UAE</small></button>
        <button type="button" className={styles.reset} onClick={resetQuiz}>Start over</button>
      </header>
      <div className={styles.progressMeta}><span>Step {step + 1} of 9</span><span>{Math.round(((step + 1) / 9) * 100)}%</span></div>
      <div className={styles.progress} aria-label={`Quiz progress: step ${step + 1} of 9`}><span style={{ width: `${((step + 1) / 9) * 100}%` }} /></div>
      <section className={styles.question}>{question()}</section>
      <footer className={styles.controls}>
        <button className={styles.back} type="button" onClick={() => step === 0 ? router.push(ROUTES.home) : setStep((current) => current - 1)}>{step === 0 ? "Exit" : "Back"}</button>
        <button className={styles.continue} type="button" disabled={!complete[step]} onClick={continueQuiz}>{step === 8 ? "See my matches" : "Continue"} <span aria-hidden="true">→</span></button>
      </footer>
    </main>
  );
}
