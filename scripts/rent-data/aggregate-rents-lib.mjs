import { createReadStream } from "node:fs";
import { basename } from "node:path";

import { parse } from "csv-parse";

const HOME_TYPES = ["studio", "oneBed", "twoBed"];
const AMOUNT_COLUMNS = ["annual_amount", "annual_rent"];
const DATE_COLUMNS = ["contract_start_date", "registration_date", "contract_reg_date"];
const ROOM_COLUMNS = ["ejari_property_sub_type_en", "property_sub_type_en", "rooms_en", "room_type_en"];
const TYPE_COLUMNS = ["ejari_property_type_en", "property_type_en"];
const USAGE_COLUMNS = ["property_usage_en", "property_usage"];
const REGISTRATION_COLUMNS = ["contract_reg_type_en", "registration_type_en"];
const PROPERTY_COUNT_COLUMNS = ["no_of_prop", "number_of_properties"];

export function normalizeHeader(value) {
  return String(value).replace(/^\uFEFF/, "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
}

export function normalizeText(value) {
  return String(value ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function firstValue(record, columns) {
  for (const column of columns) {
    const value = record[column];
    if (value !== undefined && String(value).trim() !== "") return String(value).trim();
  }
  return "";
}

export function parseAmount(value) {
  const amount = Number(String(value ?? "").replace(/,/g, "").trim());
  return Number.isFinite(amount) ? amount : null;
}

export function parseDldDate(value) {
  const raw = String(value ?? "").trim();
  let year;
  let month;
  let day;

  let match = raw.match(/^(\d{4})[-/]([01]?\d)[-/]([0-3]?\d)$/);
  if (match) [, year, month, day] = match;
  if (!match) {
    match = raw.match(/^([0-3]?\d)[-/]([01]?\d)[-/](\d{4})$/);
    if (match) [, day, month, year] = match;
  }
  if (!match) return null;

  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return null;
  return date;
}

export function classifyHomeType(record) {
  const propertyType = normalizeText(TYPE_COLUMNS.map((column) => record[column] ?? "").join(" "));
  if (/\b(villa|land|office|shop|warehouse|hotel)\b/.test(propertyType)) return null;

  const rooms = normalizeText(ROOM_COLUMNS.map((column) => record[column] ?? "").join(" "));
  if (/\bstudio\b|\b0\s*(bed|bedroom|br|b r)\b/.test(rooms)) return "studio";
  if (/\b(1|one)\s*(bed|bedroom|br|b r)\b/.test(rooms)) return "oneBed";
  if (/\b(2|two)\s*(bed|bedroom|br|b r)\b/.test(rooms)) return "twoBed";
  return null;
}

export function classifyContractType(value) {
  const registration = normalizeText(value);
  if (registration === "new" || registration.startsWith("new contract")) return "new";
  if (registration === "renewed" || registration === "renewal" || registration.startsWith("renewed contract") || registration.startsWith("renewal contract")) return "renewed";
  return null;
}

function compileAreas(config) {
  return config.areas.map((area) => ({
    ...area,
    matchers: area.matchers.map((matcher) => ({
      ...matcher,
      normalizedValues: matcher.values.map(normalizeText),
    })),
  }));
}

export function matchArea(record, compiledAreas) {
  const matches = compiledAreas.filter((area) => area.matchers.some((matcher) => {
    const actual = normalizeText(record[normalizeHeader(matcher.field)]);
    if (!actual) return false;
    return matcher.normalizedValues.some((expected) => matcher.mode === "contains" ? actual.includes(expected) : actual === expected);
  }));
  return matches.length === 1 ? { area: matches[0], ambiguous: false } : { area: null, ambiguous: matches.length > 1 };
}

export function percentile(sortedValues, percentileValue) {
  if (!sortedValues.length) return null;
  const position = (sortedValues.length - 1) * percentileValue;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sortedValues[lower];
  return sortedValues[lower] + (sortedValues[upper] - sortedValues[lower]) * (position - lower);
}

function rounded(value) {
  return value === null ? null : Math.round(value / 500) * 500;
}

function createAreaBuckets(areas) {
  return Object.fromEntries(areas.map((area) => [area.slug, Object.fromEntries(HOME_TYPES.map((homeType) => [homeType, []]))]));
}

function topEntries(counts, limit = 40) {
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([label, count]) => ({ label, count }));
}

export async function aggregateRentCsv({
  inputPath,
  config,
  from,
  to,
  contractType = "new",
  minSample = 30,
  minAnnualAmount = 12000,
  maxAnnualAmount = 1500000,
  onProgress,
}) {
  const fromDate = parseDldDate(from);
  const toDate = parseDldDate(to);
  if (!fromDate || !toDate || fromDate > toDate) throw new Error("A valid --from and --to date range is required (YYYY-MM-DD).");
  if (!config?.areas?.length) throw new Error("Area configuration must contain at least one area.");
  if (!new Set(["new", "renewed", "all"]).has(contractType)) throw new Error("contractType must be new, renewed or all.");

  const compiledAreas = compileAreas(config);
  const buckets = createAreaBuckets(compiledAreas);
  const unmatchedLabels = new Map();
  const rejections = {};
  const stats = { rowsRead: 0, rowsAccepted: 0 };
  let headers = [];

  function reject(reason) {
    rejections[reason] = (rejections[reason] ?? 0) + 1;
  }

  const parser = createReadStream(inputPath).pipe(parse({
    bom: true,
    columns: (values) => {
      headers = values.map(normalizeHeader);
      const requiredGroups = [AMOUNT_COLUMNS, DATE_COLUMNS, ROOM_COLUMNS, USAGE_COLUMNS, REGISTRATION_COLUMNS, PROPERTY_COUNT_COLUMNS];
      const missingGroups = requiredGroups.filter((group) => !group.some((column) => headers.includes(column)));
      const matcherFields = new Set(compiledAreas.flatMap((area) => area.matchers.map((matcher) => normalizeHeader(matcher.field))));
      if (missingGroups.length || ![...matcherFields].some((field) => headers.includes(field))) {
        throw new Error(`CSV is missing required DLD fields. Found ${headers.length} normalized columns.`);
      }
      return headers;
    },
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
    max_record_size: 1024 * 1024,
  }));

  for await (const record of parser) {
    stats.rowsRead += 1;
    if (onProgress && stats.rowsRead % 1000000 === 0) onProgress(stats.rowsRead);

    const date = parseDldDate(firstValue(record, DATE_COLUMNS));
    if (!date) { reject("invalidDate"); continue; }
    if (date < fromDate || date > toDate) { reject("outsideDateWindow"); continue; }

    const usage = normalizeText(firstValue(record, USAGE_COLUMNS));
    if (!usage.includes("residential")) { reject("notResidential"); continue; }

    const propertyCountRaw = firstValue(record, PROPERTY_COUNT_COLUMNS);
    const propertyCount = Number(propertyCountRaw);
    if (!Number.isFinite(propertyCount) || propertyCount !== 1) { reject("multipleOrInvalidProperties"); continue; }

    const registration = classifyContractType(firstValue(record, REGISTRATION_COLUMNS));
    if (!registration || (contractType !== "all" && registration !== contractType)) { reject("contractTypeMismatch"); continue; }

    const amount = parseAmount(firstValue(record, AMOUNT_COLUMNS));
    if (amount === null || amount < minAnnualAmount || amount > maxAnnualAmount) { reject("invalidAnnualAmount"); continue; }

    const homeType = classifyHomeType(record);
    if (!homeType) { reject("unsupportedHomeType"); continue; }

    const matched = matchArea(record, compiledAreas);
    if (!matched.area) {
      reject(matched.ambiguous ? "ambiguousArea" : "unmatchedArea");
      const label = [record.master_project_en, record.project_name_en, record.area_name_en].map((value) => String(value ?? "").trim()).filter(Boolean).join(" | ");
      if (label) unmatchedLabels.set(label, (unmatchedLabels.get(label) ?? 0) + 1);
      continue;
    }

    buckets[matched.area.slug][homeType].push(amount);
    stats.rowsAccepted += 1;
  }

  const areas = Object.fromEntries(compiledAreas.map((area) => [area.slug, {
    name: area.name,
    selectors: area.matchers.map(({ field, values, mode = "exact" }) => ({ field, values, mode })),
    homeTypes: Object.fromEntries(HOME_TYPES.map((homeType) => {
      const values = buckets[area.slug][homeType].sort((a, b) => a - b);
      const sampleSize = values.length;
      return [homeType, {
        status: sampleSize >= minSample ? "readyForReview" : "insufficientSample",
        sampleSize,
        p05: rounded(percentile(values, 0.05)),
        p25: rounded(percentile(values, 0.25)),
        median: rounded(percentile(values, 0.5)),
        p75: rounded(percentile(values, 0.75)),
        p95: rounded(percentile(values, 0.95)),
      }];
    })),
  }]));

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    source: {
      publisher: "Dubai Land Department via Dubai Pulse",
      dataset: "dld_rent_contracts-open",
      file: basename(inputPath),
      url: "https://www.dubaipulse.gov.ae/dataset/00768c45-f014-4cc6-937d-2b17dcab53fb/resource/765b5a69-ca16-4bfd-9852-74612f3c4ea6/download/rent_contracts.csv",
    },
    filters: { from: fromDate.toISOString().slice(0, 10), to: toDate.toISOString().slice(0, 10), contractType, minSample, minAnnualAmount, maxAnnualAmount, propertyUsage: "Residential", propertiesPerContract: 1 },
    methodology: {
      range: "p25-p75 of accepted annual contract amounts",
      diagnostics: "p05 and p95 are retained for reviewer outlier checks",
      villas: "excluded because a generic villa range without bedroom count would be misleading",
    },
    stats: { ...stats, rowsRejected: stats.rowsRead - stats.rowsAccepted, rejections },
    areas,
    diagnostics: { topUnmatchedLabels: topEntries(unmatchedLabels) },
  };
}
