export type HomeType = "studio" | "oneBed" | "twoBed" | "villa";
export type IncomeRange =
  | "under10k"
  | "10to15k"
  | "15to25k"
  | "25to40k"
  | "40to60k"
  | "60to80k"
  | "80to100k"
  | "over100k"
  | "preferNotToSay";

export type Workplace =
  | "difc"
  | "downtown"
  | "businessBay"
  | "mediaCity"
  | "internetCity"
  | "marina"
  | "airport"
  | "jebelAli"
  | "siliconOasis"
  | "other";

export type Household = "solo" | "partner" | "family";
export type Priority = "savingMoney" | "shortCommute" | "publicTransport" | "lifestyle" | "familyFriendliness";
export type Lifestyle = "quiet" | "balanced" | "social" | "premium" | "familyFocused";
export type CarDependency = "low" | "medium" | "high";
export type EvidenceQuality = "official" | "derived" | "editorial" | "illustrative";
export type EvidenceTopic = "rent" | "commute" | "publicTransport" | "walkability" | "family" | "lifestyle" | "costs" | "dailyLife";
export type DataSourceId = "dld-rent-contracts" | "dld-rental-index" | "rta-rail-map" | "rta-nol-fares" | "khda-schools" | "dha-facilities" | "dewa-tariffs";
export type ConfidenceLevel = "preliminary" | "moderate" | "strong";

export interface RentRange {
  low: number;
  median: number;
  high: number;
}

export interface CostRange {
  low: number;
  high: number;
}

export interface DataSource {
  id: DataSourceId;
  title: string;
  publisher: string;
  url: string;
  updatedAt?: string;
  use: string;
}

export interface DataEvidence {
  quality: EvidenceQuality;
  sourceIds: DataSourceId[];
  reviewedAt: string;
  note: string;
}

export interface DailyLifeProfile {
  everydayConvenience: number;
  educationAccess: number;
  healthcareAccess: number;
  greenSpaceAccess: number;
  diningAndSocial: number;
  quietness: number;
}

export interface RecommendationConfidence {
  level: ConfidenceLevel;
  score: number;
  label: string;
  explanation: string;
}

export interface QuizAnswers {
  monthlyIncomeRange: IncomeRange;
  homeType: HomeType;
  annualRentBudget: number;
  workplace: Workplace;
  hasCar: boolean;
  maxCommuteMinutes: number;
  household: Household;
  priority: Priority;
  lifestyle: Lifestyle;
}

export interface Neighbourhood {
  id: string;
  slug: string;
  name: string;
  description: string;
  rent: Partial<Record<HomeType, RentRange>>;
  commuteMinutes: Partial<Record<Exclude<Workplace, "other">, number>>;
  nearestMetro?: string;
  metroDistanceKm?: number;
  publicTransportScore: number;
  walkabilityScore: number;
  familyScore: number;
  lifestyleScores: Record<Lifestyle, number>;
  dailyLife: DailyLifeProfile;
  carDependency: CarDependency;
  estimatedCosts: {
    utilitiesMonthly: CostRange;
    internetMonthly: CostRange;
    transportWithCarMonthly: CostRange;
    transportWithoutCarMonthly: CostRange;
  };
  bestFor: string[];
  watchOutFor: string[];
  lastUpdated: string;
  demoOnly: boolean;
  evidence: Record<EvidenceTopic, DataEvidence>;
}

export type ScoreFactor = "affordability" | "commute" | "publicTransport" | "lifestyle" | "family" | "walkability";

export interface FactorScores {
  affordability: number;
  commute: number | null;
  publicTransport: number;
  lifestyle: number;
  family: number;
  walkability: number;
}

export interface RecommendationResult {
  neighbourhood: Neighbourhood;
  matchPercentage: number;
  factorScores: FactorScores;
  explanation: string;
  tradeOff: string;
  estimatedMonthlyCost: CostRange | null;
  matchRange: { low: number; high: number };
  confidence: RecommendationConfidence;
}
