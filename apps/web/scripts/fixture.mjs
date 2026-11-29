// Generates a fake JSON snapshot (same shape as the pipeline export) so the site can run without Postgres.
// Usage: `pnpm --filter @merid/web fixture` writes apps/web/.fixture; add `--dev` to also start `next dev` on it.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = path.join(webRoot, ".fixture");
const FIRST_YEAR = 2004;
const YEARS = 20;

const INDICATORS = [
  {
    id: "SP.DYN.LE00.IN",
    themeId: "health",
    direction: "higher_better",
    unit: "years",
    decimals: 1,
    base: 72,
    spread: 12,
  },
  {
    id: "EG.ELC.ACCS.ZS",
    themeId: "energy",
    direction: "higher_better",
    unit: "percent",
    decimals: 1,
    base: 80,
    spread: 40,
  },
  {
    id: "NY.GDP.PCAP.PP.CD",
    themeId: "income",
    direction: "higher_better",
    unit: "usd_ppp",
    decimals: 0,
    base: 30000,
    spread: 60000,
  },
  {
    id: "IT.NET.USER.ZS",
    themeId: "digital",
    direction: "higher_better",
    unit: "percent",
    decimals: 1,
    base: 60,
    spread: 40,
  },
  {
    id: "SL.UEM.TOTL.ZS",
    themeId: "employment",
    direction: "lower_better",
    unit: "percent",
    decimals: 1,
    base: 6,
    spread: 8,
  },
  {
    id: "SH.DYN.MORT",
    themeId: "health",
    direction: "lower_better",
    unit: "per_1000",
    decimals: 1,
    base: 20,
    spread: 40,
  },
  {
    id: "SE.PRM.CMPT.ZS",
    themeId: "education",
    direction: "higher_better",
    unit: "percent",
    decimals: 1,
    base: 85,
    spread: 30,
  },
  {
    id: "EN.GHG.CO2.PC.CE.AR5",
    themeId: "environment",
    direction: "lower_better",
    unit: "tonnes_per_capita",
    decimals: 1,
    base: 5,
    spread: 8,
  },
  {
    id: "SP.POP.TOTL",
    themeId: "population",
    direction: "neutral",
    unit: "count",
    decimals: 0,
    base: 60e6,
    spread: 1e9,
  },
];

const REGIONS = {
  EAS: "East Asia and Pacific",
  ECS: "Europe and Central Asia",
  SSF: "Sub-Saharan Africa",
  SAS: "South Asia",
  LCN: "Latin America and Caribbean",
};

const COUNTRIES = [
  ["JPN", "JP", "EAS"],
  ["CHE", "CH", "ECS"],
  ["SGP", "SG", "EAS"],
  ["KOR", "KR", "EAS"],
  ["ITA", "IT", "ECS"],
  ["AUS", "AU", "EAS"],
  ["ESP", "ES", "ECS"],
  ["FRA", "FR", "ECS"],
  ["ETH", "ET", "SSF"],
  ["RWA", "RW", "SSF"],
  ["BGD", "BD", "SAS"],
  ["SEN", "SN", "SSF"],
  ["NGA", "NG", "SSF"],
  ["IND", "IN", "SAS"],
  ["BRA", "BR", "LCN"],
];

// Deterministic pseudo-random so every run produces the same snapshot.
function pseudoRandom(seed) {
  const x = Math.sin(seed) * 10000;

  return x - Math.floor(x);
}

function writeJson(directory, file, content) {
  const target = path.join(directory, file);

  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(content)}\n`);
}

function buildMeta() {
  return {
    schemaVersion: 1,
    runId: "fixture",
    generatedAt: new Date().toISOString(),
    indicators: INDICATORS.map(({ id, themeId, direction, unit, decimals }) => ({
      id,
      themeId,
      direction,
      unit,
      decimals,
      thresholds: [],
      databaseId: "WB_WDI",
    })),
    sources: [],
  };
}

function buildAreas() {
  return [
    ...Object.entries(REGIONS).map(([code, name]) => ({ code, name, type: "region" })),
    ...COUNTRIES.map(([code, iso2, regionCode]) => ({
      code,
      iso2,
      name: code,
      type: "country",
      regionCode,
    })),
  ];
}

function buildCountryValues() {
  const countries = COUNTRIES.map(([code], countryIndex) => {
    const values = {};

    INDICATORS.forEach((indicator, indicatorIndex) => {
      const value = Math.max(
        0.1,
        indicator.base + (pseudoRandom(countryIndex * 7 + indicatorIndex) - 0.5) * indicator.spread,
      );
      const growth =
        (pseudoRandom(countryIndex + indicatorIndex * 3) + 0.2) *
        (indicator.unit === "percent" ? 6 : value * 0.04);
      const series = Array.from({ length: YEARS }, (_, step) => [
        FIRST_YEAR + step,
        Math.max(0.1, value - ((growth * (YEARS - 1 - step)) / (YEARS - 1)) * 2),
      ]);

      values[indicator.id] = { value, growth, series };
    });

    return { code, values };
  });

  for (const indicator of INDICATORS) {
    const sorted = countries
      .map((country) => [country, country.values[indicator.id].value])
      .sort((left, right) =>
        indicator.direction === "lower_better" ? left[1] - right[1] : right[1] - left[1],
      );

    sorted.forEach(([country], index) => {
      country.values[indicator.id].rank = index + 1;
    });
  }

  return countries;
}

function buildCountryFile({ code, values }, total) {
  const indicators = {};

  for (const indicator of INDICATORS) {
    const { value, growth, series, rank } = values[indicator.id];

    indicators[indicator.id] = {
      year: FIRST_YEAR + YEARS - 1,
      value,
      isStale: false,
      rank,
      rankTotal: total,
      changeKind: indicator.unit === "percent" ? "points" : "percent",
      change1y: growth / 10,
      change5y: growth / 3,
      change10y: growth / 1.5,
      groups: { world: indicator.base, region: indicator.base * 0.9 },
      isRecord: false,
      series,
    };
  }

  return { areaCode: code, indicators };
}

export function makeFixture(directory = outputDirectory) {
  rmSync(directory, { recursive: true, force: true });
  writeJson(directory, "meta.json", buildMeta());
  writeJson(directory, "areas.json", buildAreas());
  writeJson(directory, "actualites/index.json", [
    {
      id: "new_data-NGA-SP.DYN.LE00.IN-2023",
      type: "new_data",
      areaCode: "NGA",
      indicatorId: "SP.DYN.LE00.IN",
      year: 2023,
      score: 1,
      params: {},
      createdAt: new Date().toISOString(),
    },
  ]);

  const countries = buildCountryValues();

  for (const country of countries) {
    writeJson(directory, `pays/${country.code}.json`, buildCountryFile(country, countries.length));
  }

  for (const indicator of INDICATORS) {
    const entries = countries
      .map((country) => ({
        areaCode: country.code,
        year: FIRST_YEAR + YEARS - 1,
        value: country.values[indicator.id].value,
        isStale: false,
        rank: country.values[indicator.id].rank,
      }))
      .sort((left, right) => left.rank - right.rank);

    writeJson(directory, `indicateurs/${indicator.id.replaceAll(".", "_")}.json`, {
      indicatorId: indicator.id,
      entries,
    });
  }

  return directory;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const directory = makeFixture();

  console.log(`Fixture snapshot written to ${directory}`);

  if (process.argv.includes("--dev")) {
    const nextBin = createRequire(import.meta.url).resolve("next/dist/bin/next");
    const next = spawn(process.execPath, [nextBin, "dev"], {
      cwd: webRoot,
      stdio: "inherit",
      env: { ...process.env, SNAPSHOT_DIR: directory },
    });

    next.on("exit", (code) => process.exit(code ?? 0));
  }
}
