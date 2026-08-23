import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { aggregateRentCsv, classifyContractType, classifyHomeType, normalizeHeader, parseAmount, parseDldDate, percentile } from "./aggregate-rents-lib.mjs";

const fixturePath = fileURLToPath(new URL("./fixtures/rent-contracts-small.csv", import.meta.url));
const configPath = fileURLToPath(new URL("./areas.json", import.meta.url));

test("normalizes DLD headers, amounts and dates", () => {
  assert.equal(normalizeHeader("\uFEFFAnnual Amount (AED)"), "annual_amount_aed");
  assert.equal(parseAmount("80,500"), 80500);
  assert.equal(parseDldDate("20-02-2026")?.toISOString().slice(0, 10), "2026-02-20");
  assert.equal(parseDldDate("2026-02-30"), null);
});

test("classifies only supported apartment bedroom types", () => {
  assert.equal(classifyHomeType({ ejari_property_type_en: "Unit", ejari_property_sub_type_en: "Studio" }), "studio");
  assert.equal(classifyHomeType({ ejari_property_type_en: "Flat", ejari_property_sub_type_en: "2 B/R" }), "twoBed");
  assert.equal(classifyHomeType({ ejari_property_type_en: "Villa", ejari_property_sub_type_en: "2 Bedroom" }), null);
  assert.equal(classifyHomeType({ ejari_property_type_en: "Unit", ejari_property_sub_type_en: "3 Bedroom" }), null);
});

test("does not confuse renewed contracts with new contracts", () => {
  assert.equal(classifyContractType("New"), "new");
  assert.equal(classifyContractType("Renewed"), "renewed");
  assert.equal(classifyContractType("Renewal Contract"), "renewed");
});

test("calculates interpolated percentiles", () => {
  assert.equal(percentile([60000, 70000, 80000, 90000, 100000], 0.25), 70000);
  assert.equal(percentile([60000, 70000, 80000, 90000, 100000], 0.5), 80000);
  assert.equal(percentile([60000, 70000, 80000, 90000, 100000], 0.75), 90000);
});

test("streams accepted contracts and reports every rejection class", async () => {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  const result = await aggregateRentCsv({
    inputPath: fixturePath,
    config,
    from: "2025-08-01",
    to: "2026-07-31",
    contractType: "new",
    minSample: 5,
  });

  const oneBed = result.areas.jvc.homeTypes.oneBed;
  assert.equal(oneBed.status, "readyForReview");
  assert.equal(oneBed.sampleSize, 5);
  assert.equal(oneBed.p25, 70000);
  assert.equal(oneBed.median, 80000);
  assert.equal(oneBed.p75, 90000);
  assert.equal(result.areas["dubai-marina"].homeTypes.studio.status, "insufficientSample");
  assert.equal(result.stats.rowsRead, 13);
  assert.equal(result.stats.rowsAccepted, 7);
  assert.deepEqual(result.stats.rejections, {
    contractTypeMismatch: 1,
    outsideDateWindow: 1,
    notResidential: 1,
    multipleOrInvalidProperties: 1,
    unsupportedHomeType: 1,
    unmatchedArea: 1,
  });
  assert.equal(result.diagnostics.topUnmatchedLabels[0].label, "Unknown Master | Unknown Project | Unknown Area");
});
