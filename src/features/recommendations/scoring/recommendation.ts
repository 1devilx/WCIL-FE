import type {
  CostRange,
  FactorScores,
  Neighbourhood,
  Priority,
  QuizAnswers,
  RecommendationResult,
  ScoreFactor,
} from "../types";
import { calculateMatchRange, calculateRecommendationConfidence } from "./accuracy";

type Weights = Record<ScoreFactor, number>;

const PRIORITY_WEIGHTS: Record<Priority, Weights> = {
  savingMoney: { affordability: 45, commute: 20, publicTransport: 10, lifestyle: 10, family: 10, walkability: 5 },
  shortCommute: { affordability: 25, commute: 40, publicTransport: 10, lifestyle: 10, family: 10, walkability: 5 },
  publicTransport: { affordability: 25, commute: 20, publicTransport: 30, lifestyle: 10, family: 10, walkability: 5 },
  lifestyle: { affordability: 25, commute: 20, publicTransport: 10, lifestyle: 30, family: 10, walkability: 5 },
  familyFriendliness: { affordability: 25, commute: 20, publicTransport: 10, lifestyle: 10, family: 30, walkability: 5 },
};

export function calculateAffordability(budget: number, range: { low: number; median: number; high: number } | undefined): number {
  if (!range) return 0;
  if (budget >= range.high) return 10;
  if (budget >= range.median) return 8;
  if (budget >= range.low) return 6;
  if (budget >= range.low * 0.9) return 3;
  return 1;
}

export function calculateCommute(commuteMinutes: number | undefined, targetMinutes: number): number | null {
  if (commuteMinutes === undefined) return null;
  if (commuteMinutes <= targetMinutes) return 10;
  if (commuteMinutes <= targetMinutes + 10) return 7;
  if (commuteMinutes <= targetMinutes + 20) return 4;
  return 1;
}

function normaliseWeights(weights: Weights): Weights {
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  return Object.fromEntries(Object.entries(weights).map(([factor, weight]) => [factor, (weight / total) * 100])) as Weights;
}

export function calculateWeights(answers: QuizAnswers): Weights {
  const weights = { ...PRIORITY_WEIGHTS[answers.priority] };

  if (!answers.hasCar) {
    weights.publicTransport += 10;
    weights.walkability += 5;
  }

  if (answers.household !== "family") {
    weights.family *= 0.5;
  }

  return normaliseWeights(weights);
}

function average(...values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function calculateLifestyleFit(neighbourhood: Neighbourhood, answers: QuizAnswers) {
  const selectedLifestyle = neighbourhood.lifestyleScores[answers.lifestyle];
  const dailyLife = neighbourhood.dailyLife;

  switch (answers.lifestyle) {
    case "quiet":
      return average(selectedLifestyle, dailyLife.quietness, dailyLife.greenSpaceAccess);
    case "social":
      return average(selectedLifestyle, dailyLife.diningAndSocial);
    case "premium":
      return average(selectedLifestyle, dailyLife.diningAndSocial, dailyLife.everydayConvenience);
    case "familyFocused":
      return average(selectedLifestyle, dailyLife.educationAccess, dailyLife.healthcareAccess, dailyLife.greenSpaceAccess);
    default:
      return average(selectedLifestyle, dailyLife.everydayConvenience, dailyLife.greenSpaceAccess, dailyLife.diningAndSocial);
  }
}

function calculateFamilyFit(neighbourhood: Neighbourhood) {
  return average(
    neighbourhood.familyScore,
    neighbourhood.dailyLife.educationAccess,
    neighbourhood.dailyLife.healthcareAccess,
    neighbourhood.dailyLife.greenSpaceAccess,
  );
}

export function calculateFactorScores(neighbourhood: Neighbourhood, answers: QuizAnswers): FactorScores {
  const commute = answers.workplace === "other" ? undefined : neighbourhood.commuteMinutes[answers.workplace];
  return {
    affordability: calculateAffordability(answers.annualRentBudget, neighbourhood.rent[answers.homeType]),
    commute: calculateCommute(commute, answers.maxCommuteMinutes),
    publicTransport: neighbourhood.publicTransportScore,
    lifestyle: calculateLifestyleFit(neighbourhood, answers),
    family: calculateFamilyFit(neighbourhood),
    walkability: neighbourhood.walkabilityScore,
  };
}

function carDependencyPenalty(neighbourhood: Neighbourhood, hasCar: boolean): number {
  if (neighbourhood.carDependency === "low") return 0;
  if (hasCar) return neighbourhood.carDependency === "high" ? 1 : 0;
  return neighbourhood.carDependency === "high" ? 8 : 3;
}

function calculatePercentage(scores: FactorScores, weights: Weights, neighbourhood: Neighbourhood, hasCar: boolean): number {
  const availableFactors = (Object.keys(scores) as ScoreFactor[]).filter((factor) => scores[factor] !== null);
  const availableWeight = availableFactors.reduce((sum, factor) => sum + weights[factor], 0);
  const weightedScore = availableFactors.reduce((sum, factor) => sum + (scores[factor] ?? 0) * weights[factor], 0) / availableWeight;
  return Math.max(0, Math.min(100, Math.round(weightedScore * 10 - carDependencyPenalty(neighbourhood, hasCar))));
}

function factorReason(factor: ScoreFactor, neighbourhood: Neighbourhood, answers: QuizAnswers): string {
  const reasons: Record<ScoreFactor, string> = {
    affordability: "its demo rent range aligns well with your stated budget",
    commute: answers.workplace === "other" ? "it offers a balanced overall profile" : "its approximate commute fits your preferred range",
    publicTransport: "its public transport access suits how you plan to get around",
    lifestyle: `its wider daily-life profile fits the ${answers.lifestyle.replace("familyFocused", "family-focused")} lifestyle you selected`,
    family: "its schools, healthcare and outdoor-space profile supports your household needs",
    walkability: "everyday amenities are comparatively accessible on foot",
  };
  return `${neighbourhood.name} stands out because ${reasons[factor]}`;
}

export function generateExplanation(neighbourhood: Neighbourhood, answers: QuizAnswers, scores: FactorScores, weights: Weights): string {
  const ranked = (Object.keys(scores) as ScoreFactor[])
    .filter((factor) => scores[factor] !== null && (scores[factor] ?? 0) >= 6)
    .sort((a, b) => (scores[b] ?? 0) * weights[b] - (scores[a] ?? 0) * weights[a]);
  const strongest = ranked[0] ?? "lifestyle";
  return `${factorReason(strongest, neighbourhood, answers)}.`;
}

export function selectTradeOff(neighbourhood: Neighbourhood, answers: QuizAnswers): string {
  const transportConcern = neighbourhood.watchOutFor.find((item) => /car|metro|transport/i.test(item));
  const relevant = !answers.hasCar && transportConcern ? transportConcern : neighbourhood.watchOutFor[0];
  return relevant ?? "Review the latest building-level costs and transport options before deciding.";
}

export function estimateMonthlyCost(neighbourhood: Neighbourhood, answers: QuizAnswers): CostRange | null {
  const rent = neighbourhood.rent[answers.homeType];
  if (!rent) return null;
  const transport = answers.hasCar ? neighbourhood.estimatedCosts.transportWithCarMonthly : neighbourhood.estimatedCosts.transportWithoutCarMonthly;
  return {
    low: Math.round(rent.median / 12 + neighbourhood.estimatedCosts.utilitiesMonthly.low + neighbourhood.estimatedCosts.internetMonthly.low + transport.low),
    high: Math.round(rent.median / 12 + neighbourhood.estimatedCosts.utilitiesMonthly.high + neighbourhood.estimatedCosts.internetMonthly.high + transport.high),
  };
}

export function calculateRecommendation(neighbourhood: Neighbourhood, answers: QuizAnswers): RecommendationResult | null {
  if (!neighbourhood.rent[answers.homeType]) return null;
  const weights = calculateWeights(answers);
  const factorScores = calculateFactorScores(neighbourhood, answers);
  const matchPercentage = calculatePercentage(factorScores, weights, neighbourhood, answers.hasCar);
  const confidence = calculateRecommendationConfidence(neighbourhood, factorScores, weights);
  return {
    neighbourhood,
    matchPercentage,
    factorScores,
    explanation: generateExplanation(neighbourhood, answers, factorScores, weights),
    tradeOff: selectTradeOff(neighbourhood, answers),
    estimatedMonthlyCost: estimateMonthlyCost(neighbourhood, answers),
    matchRange: calculateMatchRange(matchPercentage, confidence.score),
    confidence,
  };
}

export function rankNeighbourhoods(neighbourhoods: Neighbourhood[], answers: QuizAnswers): RecommendationResult[] {
  return neighbourhoods
    .map((neighbourhood) => calculateRecommendation(neighbourhood, answers))
    .filter((result): result is RecommendationResult => result !== null)
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 5);
}
