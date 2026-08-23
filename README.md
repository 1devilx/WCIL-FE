# WhereCanILive UAE Frontend

Mobile-first Next.js decision platform that helps users identify Dubai neighbourhoods suited to their costs, commute, transport situation, household and lifestyle.

The MVP is a broader living-decision tool, not a property company or listing portal. Users do not need an account, income is optional and range-based, and quiz answers remain in browser session storage.

## Current MVP

The first product slice includes:

- Homepage and transparent methodology content
- Nine-question quiz with session persistence
- Deterministic TypeScript recommendation engine
- Five explicitly labelled demo neighbourhoods
- Ranked results with explanations, trade-offs and cost estimates
- Comparison for up to three areas, kept for the current browser session
- Personalised demo neighbourhood pages
- Downloadable living-shortlist and comparison PDF reports
- Unit tests for core recommendation behaviour

Sharing, feedback submission, analytics and production API data are subsequent slices.

## Stack

- Next.js 16 App Router
- React 19
- TypeScript
- Zod (for the upcoming API validation layer)
- jsPDF for browser-generated reports
- CSS Modules and shared design tokens
- Node's built-in test runner with a dedicated TypeScript test build

## Project structure

```text
src/
  app/                              Routes and route-level presentation
  features/recommendations/
    data/                           Local demo fallback records
      source-registry.ts            Approved official sources and intended use
    scoring/                        Framework-independent business logic and tests
    storage.ts                      Session-only quiz persistence
    types.ts                        Shared frontend domain contract
  features/comparison/             Session-only comparison selection
  features/report/                 Privacy-safe PDF report generation
  shared/
    components/                     Reusable product components
    constants/                      Route constants
```

Keep the layers separate:

```text
DATA → SCORING / BUSINESS LOGIC → UI
```

Do not place scoring rules inside React components or treat demo figures as verified market information.

## Local development

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Copy `.env.example` to `.env.local` when connecting external services. The current demo flow runs without a backend.

## Quality checks

Run these before opening a pull request:

```bash
npm run test
npm run lint
npm run typecheck
npm run build
```

Recommendation tests cover affordability monotonicity, commute, priority weights, car dependency, lifestyle selection, family weighting, ranking, explanations and trade-offs.

## Accuracy model

Every recommendation input has an evidence grade: `official`, `derived`, `editorial` or `illustrative`. The product calculates confidence from the evidence behind the factors that influenced a specific user result and shows a likely match range alongside the central score.

Daily-life fit now includes everyday convenience, education, healthcare, green space, dining/social access and quietness. These fields remain editorial until the geo-distance ingestion work is complete, so the UI exposes that limitation instead of presenting them as verified facts.

Rules for production data:

- Rent distributions must be calculated from recent registered DLD/Ejari contracts and include sample size and observation period.
- Rail facts and fares must come from current RTA sources.
- School and healthcare access must be derived from KHDA and DHA licensed-facility directories.
- Utility estimates must state assumed consumption and use current DEWA tariffs.
- Commute estimates must record travel mode, departure window and a range rather than one universal time.
- Missing or stale inputs lower confidence; they must never be silently replaced with a precise-looking value.

### Building rent summaries from official data

After downloading the official DLD/Ejari CSV, generate reviewable rent percentiles with:

```bash
npm run data:rents -- --input data/raw/Rent_Contracts.csv --from 2025-08-01 --to 2026-07-31
```

See [`docs/rent-data-pipeline.md`](docs/rent-data-pipeline.md) for the source link, conservative filtering rules, neighbourhood-selector review and promotion checklist. Raw and generated data are ignored by Git until a reviewed, compact product dataset is deliberately promoted.

## Report privacy

PDF reports are generated locally in the browser. They include only the preferences needed to understand the shortlist and deliberately exclude income range, exact rent budget, household composition and workplace.

## Demo data

Demo neighbourhood records live in:

```text
src/features/recommendations/data/demo-neighbourhoods.ts
```

Every record has `demoOnly: true`, and the UI displays a visible demo-data warning. Replace these values only with reviewed data using the same `Neighbourhood` contract.

## Team conventions

- Work on a focused feature branch; do not push directly to `main`.
- Keep pull requests small and explain what changed, why and how to test it.
- Never commit `.env` or real credentials.
- Do not send income range, exact rent budget or household answers to analytics.
- Update this README when setup, architecture or important limitations change.
