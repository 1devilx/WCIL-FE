import type {
  EvidenceQuality,
  EvidenceTopic,
  FactorScores,
  Neighbourhood,
  RecommendationConfidence,
  ScoreFactor,
} from "../types";

const QUALITY_SCORE: Record<EvidenceQuality, number> = {
  official: 100,
  derived: 78,
  editorial: 52,
  illustrative: 30,
};

const FACTOR_TOPICS: Record<ScoreFactor, EvidenceTopic[]> = {
  affordability: ["rent"],
  commute: ["commute"],
  publicTransport: ["publicTransport"],
  lifestyle: ["lifestyle", "dailyLife"],
  family: ["family", "dailyLife"],
  walkability: ["walkability"],
};

export function calculateRecommendationConfidence(
  neighbourhood: Neighbourhood,
  scores: FactorScores,
  weights: Record<ScoreFactor, number>,
): RecommendationConfidence {
  const availableFactors = (Object.keys(scores) as ScoreFactor[]).filter((factor) => scores[factor] !== null);
  const availableWeight = availableFactors.reduce((sum, factor) => sum + weights[factor], 0);
  const weightedQuality = availableFactors.reduce((sum, factor) => {
    const topics = FACTOR_TOPICS[factor];
    const factorQuality = topics.reduce((quality, topic) => quality + QUALITY_SCORE[neighbourhood.evidence[topic].quality], 0) / topics.length;
    return sum + factorQuality * weights[factor];
  }, 0);
  const score = Math.round(weightedQuality / availableWeight);

  if (score >= 80) {
    return {
      level: "strong",
      score,
      label: "Strong confidence",
      explanation: "Most influential factors are backed by official or reproducible derived data.",
    };
  }

  if (score >= 55) {
    return {
      level: "moderate",
      score,
      label: "Moderate confidence",
      explanation: "Some influential factors are verified, while others remain modelled or editorial.",
    };
  }

  return {
    level: "preliminary",
    score,
    label: "Preliminary confidence",
    explanation: "Important inputs still rely on illustrative or editorial values and require verification.",
  };
}

export function calculateMatchRange(matchPercentage: number, confidenceScore: number) {
  const margin = Math.max(3, Math.round(12 - confidenceScore / 12));
  return {
    low: Math.max(0, matchPercentage - margin),
    high: Math.min(100, matchPercentage + margin),
  };
}
