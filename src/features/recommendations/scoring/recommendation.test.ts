import assert from "node:assert/strict";
import test from "node:test";

import type { Neighbourhood, QuizAnswers } from "../types";
import { createCurrentDemoEvidence } from "../data/source-registry";
import { calculateAffordability, calculateCommute, calculateRecommendation, calculateWeights, rankNeighbourhoods } from "./recommendation";

const answers: QuizAnswers = {
  monthlyIncomeRange: "15to25k",
  homeType: "oneBed",
  annualRentBudget: 90000,
  workplace: "mediaCity",
  hasCar: true,
  maxCommuteMinutes: 30,
  household: "partner",
  priority: "lifestyle",
  lifestyle: "social",
};

function area(overrides: Partial<Neighbourhood> = {}): Neighbourhood {
  return {
    id: "test-area",
    slug: "test-area",
    name: "Test Area",
    description: "Test fixture",
    rent: { oneBed: { low: 60000, median: 75000, high: 90000 } },
    commuteMinutes: { mediaCity: 20 },
    publicTransportScore: 7,
    walkabilityScore: 7,
    familyScore: 7,
    lifestyleScores: { quiet: 4, balanced: 6, social: 9, premium: 5, familyFocused: 7 },
    dailyLife: { everydayConvenience: 7, educationAccess: 7, healthcareAccess: 7, greenSpaceAccess: 7, diningAndSocial: 7, quietness: 7 },
    carDependency: "medium",
    estimatedCosts: {
      utilitiesMonthly: { low: 500, high: 800 },
      internetMonthly: { low: 300, high: 450 },
      transportWithCarMonthly: { low: 1000, high: 1500 },
      transportWithoutCarMonthly: { low: 400, high: 800 },
    },
    bestFor: ["Test users", "Couples"],
    watchOutFor: ["A realistic downside"],
    lastUpdated: "2026-08-01",
    demoOnly: true,
    evidence: createCurrentDemoEvidence(),
    ...overrides,
  };
}

test("a higher budget never produces a worse affordability score", () => {
  const range = { low: 60000, median: 75000, high: 90000 };
  assert.ok(calculateAffordability(90000, range) >= calculateAffordability(60000, range));
});

test("a commute inside the target beats one well outside it", () => {
  assert.ok((calculateCommute(25, 30) ?? 0) > (calculateCommute(70, 30) ?? 0));
});

test("saving money materially increases affordability influence", () => {
  const lifestyleWeights = calculateWeights(answers);
  const savingWeights = calculateWeights({ ...answers, priority: "savingMoney" });
  assert.ok(savingWeights.affordability > lifestyleWeights.affordability);
});

test("high car dependency affects a user without a car more", () => {
  const highDependency = area({ carDependency: "high" });
  const withCar = calculateRecommendation(highDependency, answers);
  const withoutCar = calculateRecommendation(highDependency, { ...answers, hasCar: false });
  assert.ok(withCar && withoutCar && withCar.matchPercentage > withoutCar.matchPercentage);
});

test("the selected lifestyle score influences the result", () => {
  const social = calculateRecommendation(area(), { ...answers, lifestyle: "social" });
  const quiet = calculateRecommendation(area(), { ...answers, lifestyle: "quiet" });
  assert.ok(social && quiet && social.matchPercentage > quiet.matchPercentage);
});

test("family users receive greater family-score influence", () => {
  const solo = calculateWeights({ ...answers, household: "solo", priority: "familyFriendliness" });
  const family = calculateWeights({ ...answers, household: "family", priority: "familyFriendliness" });
  assert.ok(family.family > solo.family);
});

test("ranking is descending and every result has a reason and trade-off", () => {
  const results = rankNeighbourhoods([area({ id: "a", slug: "a" }), area({ id: "b", slug: "b", publicTransportScore: 2 })], answers);
  assert.ok(results[0].matchPercentage >= results[1].matchPercentage);
  for (const result of results) {
    assert.ok(result.explanation.length > 0);
    assert.ok(result.tradeOff.length > 0);
  }
});

test("confidence is lower when influential data is illustrative", () => {
  const preliminary = calculateRecommendation(area(), answers);
  const officialEvidence = Object.fromEntries(
    Object.entries(createCurrentDemoEvidence()).map(([topic, evidence]) => [topic, { ...evidence, quality: "official" as const }]),
  ) as Neighbourhood["evidence"];
  const verified = calculateRecommendation(area({ evidence: officialEvidence }), answers);

  assert.ok(preliminary && verified && preliminary.confidence.score < verified.confidence.score);
  assert.ok(preliminary.matchRange.high - preliminary.matchRange.low > verified.matchRange.high - verified.matchRange.low);
});
