import { CollectObservations, VerifyIndicators } from "@merid/application";
import type { Clock } from "@merid/application";
import { INDICATORS } from "@merid/domain";
import {
  Data360IndicatorCatalog,
  Data360ObservationSource,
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

async function main(argv: ReadonlyArray<string>): Promise<number> {
  const [command, ...rest] = argv;

  if (command === "check-indicators") return runCheckIndicators();
  if (command === "collect") return runCollect(rest[0]);

  console.error("Usage: pipeline <check-indicators | collect [indicatorId]>");

  return 2;
}

process.exitCode = await main(process.argv.slice(2));
