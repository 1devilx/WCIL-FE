import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { aggregateRentCsv } from "./aggregate-rents-lib.mjs";

function parseArgs(args) {
  const parsed = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (!argument.startsWith("--")) continue;
    const key = argument.slice(2);
    const value = args[index + 1];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for --${key}`);
    parsed[key] = value;
    index += 1;
  }
  return parsed;
}

function usage() {
  return `Usage:\n  npm run data:rents -- --input data/raw/Rent_Contracts.csv --from 2025-08-01 --to 2026-07-31\n\nOptions:\n  --output data/generated/dld-rent-summary.json\n  --config scripts/rent-data/areas.json\n  --contract-type new|renewed|all (default: new)\n  --min-sample 30`;
}

try {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input || !args.from || !args.to) throw new Error(usage());

  const inputPath = resolve(args.input);
  const outputPath = resolve(args.output ?? "data/generated/dld-rent-summary.json");
  const configPath = resolve(args.config ?? "scripts/rent-data/areas.json");
  const config = JSON.parse(await readFile(configPath, "utf8"));

  const result = await aggregateRentCsv({
    inputPath,
    config,
    from: args.from,
    to: args.to,
    contractType: args["contract-type"] ?? "new",
    minSample: Number(args["min-sample"] ?? 30),
    onProgress: (rows) => process.stderr.write(`Processed ${rows.toLocaleString("en-AE")} rows\n`),
  });

  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`, "utf8");
  process.stdout.write(`Wrote ${outputPath}\nAccepted ${result.stats.rowsAccepted.toLocaleString("en-AE")} of ${result.stats.rowsRead.toLocaleString("en-AE")} rows\n`);
} catch (error) {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
