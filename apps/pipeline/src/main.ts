import { CollectObservations, ComputeStats, VerifyIndicators } from "@merid/application";
import type { Clock } from "@merid/application";
import { GDP_PER_CAPITA_INDICATOR_ID, INDICATORS, POPULATION_INDICATOR_ID } from "@merid/domain";
import type { IndicatorStat } from "@merid/domain";
import {
  Data360IndicatorCatalog,
  Data360ObservationSource,
  MledozeBordersSource,
  WorldBankV2CountrySource,
  createConsoleLogger,
} from "@merid/infrastructure";

const clock: Clock = { now: () => new Date() };
const logger = createConsoleLogger();

const verifyIndicators = new VerifyIndicators(new Data360IndicatorCatalog(), logger);
const collectObservations = new CollectObservations(
  new Data360ObservationSource(),
  new WorldBankV2CountrySource(),
  clock,
  logger,
);

const computeStats = new ComputeStats(
  new WorldBankV2CountrySource(),
  new MledozeBordersSource(),
  clock,
  logger,
);

async function runCheckIndicators(): Promise<number> {
  const activeIndicators = INDICATORS.filter((indicator) => indicator.isActive);

  const { missing } = await verifyIndicators.execute(activeIndicators);

  console.info(
    `${activeIndicators.length - missing.length}/${activeIndicators.length} indicators found`,
  );

  return missing.length === 0 ? 0 : 1;
}

async function runCollect(indicatorId: string | undefined): Promise<number> {
  const indicators = INDICATORS.filter(
    (indicator) =>
      indicator.isActive && (indicatorId === undefined || indicator.id === indicatorId),
  );
  if (indicators.length === 0) {
    console.error(`No active indicator matches "${indicatorId ?? ""}"`);

    return 1;
  }

  const collections = await collectObservations.execute(indicators);

  for (const { indicator, observations, coverage, isPublishable } of collections) {
    const status = isPublishable ? "ok" : "EXCLUDED";
    console.info(
      `${status.padEnd(8)} ${indicator.id.padEnd(22)} ${String(observations.length).padStart(6)} observations, ${coverage} countries`,
    );
  }

  return collections.every((collection) => collection.isPublishable) ? 0 : 1;
}

async function runStats(
  areaCode: string | undefined,
  indicatorId: string | undefined,
): Promise<number> {
  const targets = INDICATORS.filter(
    (indicator) =>
      indicator.isActive && (indicatorId === undefined || indicator.id === indicatorId),
  );
  if (!areaCode || targets.length === 0) {
    console.error("Usage: pipeline stats <ISO3> [indicatorId]");

    return 2;
  }

  const required = INDICATORS.filter(
    (indicator) =>
      targets.includes(indicator) ||
      indicator.id === GDP_PER_CAPITA_INDICATOR_ID ||
      indicator.id === POPULATION_INDICATOR_ID,
  );
  const collections = await collectObservations.execute(required);
  const stats = await computeStats.execute(collections);

  const countryStats = stats.filter(
    (stat) =>
      stat.areaCode === areaCode.toUpperCase() && targets.some((t) => t.id === stat.indicatorId),
  );
  for (const stat of countryStats) console.info(formatStat(stat));

  return countryStats.length > 0 ? 0 : 1;
}

function formatStat(stat: IndicatorStat): string {
  const format = (value: number | undefined): string =>
    value === undefined ? "-" : value.toFixed(1);
  const rank = stat.rank === undefined ? "stale" : `${stat.rank}/${stat.rankTotal}`;

  return [
    stat.indicatorId.padEnd(22),
    `${format(stat.latestValue)} (${stat.latestYear})`.padEnd(16),
    `rank ${rank}`.padEnd(14),
    `10y ${format(stat.change10y)} ${stat.changeKind ?? ""}`.padEnd(18),
    `world ${format(stat.groupWorld)} region ${format(stat.groupRegion)} income ${format(stat.groupIncome)}`,
    `neighbors ${format(stat.groupNeighbors)} similar ${format(stat.groupSimilar)}`,
    `ahead of ${stat.neighborsBehind ?? "-"}/${stat.neighborsTotal ?? "-"}`,
    stat.isRecord ? "RECORD" : "",
  ].join(" | ");
}

async function main(argv: ReadonlyArray<string>): Promise<number> {
  const [command, ...rest] = argv;

  if (command === "check-indicators") return runCheckIndicators();
  if (command === "collect") return runCollect(rest[0]);
  if (command === "stats") return runStats(rest[0], rest[1]);

  console.error(
    "Usage: pipeline <check-indicators | collect [indicatorId] | stats <ISO3> [indicatorId]>",
  );

  return 2;
}

process.exitCode = await main(process.argv.slice(2));
