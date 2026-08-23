import type { DataEvidence, DataSource, EvidenceTopic } from "../types";

export const DATA_SOURCES: DataSource[] = [
  {
    id: "dld-rent-contracts",
    title: "Ejari rent contracts open data",
    publisher: "Dubai Land Department via Dubai Pulse",
    url: "https://gslb.dubaipulse.gov.ae/data/dld-registration/dld_rent_contracts-open",
    updatedAt: "2026-02-25",
    use: "Registered tenancy contracts; intended source for production rent distributions.",
  },
  {
    id: "dld-rental-index",
    title: "Rental Index",
    publisher: "Dubai Land Department",
    url: "https://dubailand.gov.ae/en/eservices/rental-index/rental-index/",
    use: "Official market-rent reference and rental increase checks.",
  },
  {
    id: "rta-rail-map",
    title: "Metro and tram stations map",
    publisher: "Roads and Transport Authority",
    url: "https://www.rta.ae/wps/portal/rta/ae/public-transport/metro-stations-map",
    use: "Official rail stations and lines.",
  },
  {
    id: "rta-nol-fares",
    title: "nol fares",
    publisher: "Roads and Transport Authority",
    url: "https://rta.ae/wps/portal/rta/ae/public-transport/Nol-Fares?lang=en",
    use: "Official public-transport fares and passes.",
  },
  {
    id: "khda-schools",
    title: "Dubai schools directory",
    publisher: "Knowledge and Human Development Authority",
    url: "https://web.khda.gov.ae/en/Education-Directory/schools",
    use: "Licensed schools, locations and inspection ratings.",
  },
  {
    id: "dha-facilities",
    title: "Dubai Medical Registry",
    publisher: "Dubai Health Authority",
    url: "https://dha.gov.ae/sheryan/wps/portal/home/medical-directory?facility=&locale=en",
    use: "Licensed healthcare facilities.",
  },
  {
    id: "dewa-tariffs",
    title: "Residential slab tariffs",
    publisher: "Dubai Electricity and Water Authority",
    url: "https://www.dewa.gov.ae/en/consumer/billing/slab-tariff",
    updatedAt: "2026-05-16",
    use: "Official electricity, water and fuel-surcharge inputs for cost models.",
  },
];

const REVIEWED_AT = "2026-08-23";

export function createCurrentDemoEvidence(): Record<EvidenceTopic, DataEvidence> {
  return {
    rent: {
      quality: "illustrative",
      sourceIds: ["dld-rent-contracts", "dld-rental-index"],
      reviewedAt: REVIEWED_AT,
      note: "Current ranges are product-development placeholders, not calculated from the linked DLD records yet.",
    },
    commute: {
      quality: "editorial",
      sourceIds: [],
      reviewedAt: REVIEWED_AT,
      note: "Single indicative journey times do not yet account for mode, departure time or live traffic.",
    },
    publicTransport: {
      quality: "derived",
      sourceIds: ["rta-rail-map"],
      reviewedAt: REVIEWED_AT,
      note: "Rail access is checked against the RTA network; the 1–10 score remains a transparent product model.",
    },
    walkability: {
      quality: "editorial",
      sourceIds: [],
      reviewedAt: REVIEWED_AT,
      note: "Editorial area-level estimate; building-level walking routes can differ substantially.",
    },
    family: {
      quality: "editorial",
      sourceIds: [],
      reviewedAt: REVIEWED_AT,
      note: "Editorial estimate pending distance-based KHDA and DHA facility coverage.",
    },
    lifestyle: {
      quality: "editorial",
      sourceIds: [],
      reviewedAt: REVIEWED_AT,
      note: "Subjective fit signal that should be validated with resident feedback.",
    },
    costs: {
      quality: "derived",
      sourceIds: ["dewa-tariffs", "rta-nol-fares"],
      reviewedAt: REVIEWED_AT,
      note: "Modelled ranges use official tariff references but still depend on assumed consumption and travel behaviour.",
    },
    dailyLife: {
      quality: "editorial",
      sourceIds: [],
      reviewedAt: REVIEWED_AT,
      note: "Initial area-level profile pending geo-distance calculations from licensed facility directories.",
    },
  };
}
