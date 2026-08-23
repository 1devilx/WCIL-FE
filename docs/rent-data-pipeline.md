# DLD/Ejari rent data pipeline

This pipeline converts the official Dubai Land Department rent-contract export into reviewable neighbourhood rent percentiles. It does not update the app automatically. A teammate must review coverage, selectors, sample sizes and outliers before promoting any values.

## Official source

- Dataset: `dld_rent_contracts-open`
- Publisher: Dubai Land Department via Dubai Pulse
- Download: <https://www.dubaipulse.gov.ae/dataset/00768c45-f014-4cc6-937d-2b17dcab53fb/resource/765b5a69-ca16-4bfd-9852-74612f3c4ea6/download/rent_contracts.csv>
- Portal page: <https://gslb.dubaipulse.gov.ae/data/dld-registration/dld_rent_contracts-open>

The portal listed the CSV at approximately 4.4 GB in February 2026. Keep the source file outside Git. Both `data/raw/` and `data/generated/` are ignored.

## Run it

1. Create `data/raw` inside the frontend folder.
2. Download the official CSV and save it as `data/raw/Rent_Contracts.csv`.
3. Choose an explicit observation window covered by the downloaded file. Prefer the latest complete 12 months.
4. In PowerShell, run:

```powershell
cd "C:\Users\momer\OneDrive\Desktop\WCILAE\WCILAE_CODE\WCIL-FE"
npm.cmd run data:rents -- --input data/raw/Rent_Contracts.csv --from 2025-08-01 --to 2026-07-31
```

The command writes `data/generated/dld-rent-summary.json`. It prints progress after every million rows and processes the CSV as a stream, so it does not attempt to load the multi-gigabyte file into memory.

Useful options:

```text
--output data/generated/dld-rent-summary.json
--config scripts/rent-data/areas.json
--contract-type new|renewed|all
--min-sample 30
```

New contracts are the default because they better represent the price a relocating tenant may face. Renewals must be analysed separately; mixing them silently into new-contract figures can bias the result downward.

## Acceptance and rejection rules

Accepted records must:

- fall inside the explicit date window;
- be residential;
- contain exactly one property;
- match the requested registration type;
- contain a plausible positive annual amount;
- map to studio, one-bedroom or two-bedroom apartment categories;
- match exactly one reviewed neighbourhood selector.

Generic villas are excluded. A villa range without bedroom count, community phase and property size would mix materially different homes and create false precision.

The displayed range is the 25th to 75th percentile, not the minimum and maximum. The output also retains the 5th and 95th percentiles for outlier review. A segment requires at least 30 accepted contracts by default.

## Review checklist before app use

1. Confirm the source filename and observation dates.
2. Inspect every rejection count. Unexpected spikes usually indicate a changed DLD label or schema.
3. Review `diagnostics.topUnmatchedLabels` and compare labels with the official source.
4. Edit `scripts/rent-data/areas.json` only after confirming a master-project or project label belongs exclusively to that neighbourhood.
5. Do not use broad municipality labels when they contain several distinct communities.
6. Require `readyForReview` and a sufficient sample for each home type.
7. Compare p05, p25, median, p75 and p95. Investigate implausibly wide distributions.
8. Record the reviewed output date and reviewer in the pull request.
9. Never commit the raw CSV. It is large and must remain traceable to the official download.

## Target coverage

The reviewed selector configuration currently targets 15 communities: JVC, Arjan, Dubai Sports City, Dubai Marina, JLT, Business Bay, Downtown Dubai, Dubai Hills Estate, Al Furjan, Discovery Gardens, Dubai Silicon Oasis, Mirdif, Arabian Ranches, Town Square and Dubai Creek Harbour.

The selector list is intentionally conservative. Zero matches are preferable to combining unrelated districts.
