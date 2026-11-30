import { fileURLToPath } from "node:url";

import {
  CollectObservations,
  ComputeStats,
  DetectNews,
  ExportSnapshot,
  IngestObservations,
  PublishRun,
  RejectRun,
  RunWeeklyUpdate,
  SyncReferenceData,
  ValidateRun,
  VerifyIndicators,
} from "@merid/application";
import type { Clock, IndicatorCatalog, ObservationSource } from "@merid/application";
import {
  DEFAULT_DETECTORS,
  GDP_PER_CAPITA_INDICATOR_ID,
  IMF_WEO_DATABASE_ID,
  INDICATORS,
  POPULATION_INDICATOR_ID,
  WDI_DATABASE_ID,
  WHO_GHO_DATABASE_ID,
  toRunId,
} from "@merid/domain";
import type { IndicatorStat } from "@merid/domain";
import type { Database } from "@merid/infrastructure";
import {
  ApiReferenceDataSource,
  Data360IndicatorCatalog,
  Data360ObservationSource,
  DatabaseReferenceDataSource,
  DrizzleAreaRepository,
  DrizzleIndicatorRepository,
  DrizzleNewsRepository,
  DrizzleObservationRepository,
  DrizzleRunRepository,
  DrizzleStatsRepository,
  FileSnapshotWriter,
  ImfIndicatorCatalog,
  ImfObservationSource,
  MledozeBordersSource,
  RoutingIndicatorCatalog,
  RoutingObservationSource,
  WhoIndicatorCatalog,
  WhoObservationSource,
  WorldBankV2CountrySource,
  createConsoleLogger,
  createDatabase,
  readDatabaseUrl,
  runMigrations,
} from "@merid/infrastructure";

// pnpm runs the script from apps/pipeline, so the default is anchored to the repository root.
const SNAPSHOT_DIRECTORY =
  process.env.SNAPSHOT_DIR ?? fileURLToPath(new URL("../../web/public/data", import.meta.url));

const clock: Clock = { now: () => new Date() };
const logger = createConsoleLogger();
const observationSource = new RoutingObservationSource(
  new Map<string, ObservationSource>([
    [WDI_DATABASE_ID, new Data360ObservationSource()],
    [IMF_WEO_DATABASE_ID, new ImfObservationSource({ clock })],
    [WHO_GHO_DATABASE_ID, new WhoObservationSource()],
  ]),
);
const indicatorCatalog = new RoutingIndicatorCatalog(
  new Map<string, IndicatorCatalog>([
    [WDI_DATABASE_ID, new Data360IndicatorCatalog()],
    [IMF_WEO_DATABASE_ID, new ImfIndicatorCatalog()],
    [WHO_GHO_DATABASE_ID, new WhoIndicatorCatalog()],
  ]),
);
const apiReference = new ApiReferenceDataSource(
  new WorldBankV2CountrySource(),
  new MledozeBordersSource(),
);

function activeIndicators(indicatorId?: string) {
  return INDICATORS.filter(
    (indicator) =>
      indicator.isActive && (indicatorId === undefined || indicator.id === indicatorId),
  );
}

async function runCheckIndicators(): Promise<number> {
  const verifyIndicators = new VerifyIndicators(indicatorCatalog, logger);
  const indicators = activeIndicators();

  const { missing } = await verifyIndicators.execute(indicators);

  console.info(`${indicators.length - missing.length}/${indicators.length} indicators found`);

  return missing.length === 0 ? 0 : 1;
}

async function runCollect(indicatorId: string | undefined): Promise<number> {
  const indicators = activeIndicators(indicatorId);
  if (indicators.length === 0) {
    console.error(`No active indicator matches "${indicatorId ?? ""}"`);

    return 1;
  }

  const collect = new CollectObservations(observationSource, apiReference, clock, logger);
  const collections = await collect.execute(indicators);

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
  const targets = activeIndicators(indicatorId);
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
  const collect = new CollectObservations(observationSource, apiReference, clock, logger);
  const collections = await collect.execute(required);
  const { stats } = await new ComputeStats(apiReference, clock, logger).execute(collections);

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

async function withDatabase<T>(
  action: (connection: ReturnType<typeof createDatabase>) => Promise<T>,
): Promise<T> {
  const connection = createDatabase(readDatabaseUrl(process.env));

  try {
    return await action(connection);
  } finally {
    await connection.close();
  }
}

async function runMigrate(): Promise<number> {
  await withDatabase(({ db }) => runMigrations(db));
  console.info("Migrations applied");

  return 0;
}

async function runWeeklyUpdate(): Promise<number> {
  return withDatabase(async ({ db }) => {
    const areas = new DrizzleAreaRepository(db);
    const databaseReference = new DatabaseReferenceDataSource(areas);
    const stats = new DrizzleStatsRepository(db);
    const update = new RunWeeklyUpdate({
      runs: new DrizzleRunRepository(db),
      syncReference: new SyncReferenceData(
        apiReference,
        areas,
        new DrizzleIndicatorRepository(db),
        logger,
      ),
      collect: new CollectObservations(observationSource, databaseReference, clock, logger),
      ingest: new IngestObservations(
        new DrizzleObservationRepository(db),
        databaseReference,
        logger,
      ),
      validate: new ValidateRun(),
      computeStats: new ComputeStats(databaseReference, clock, logger),
      stats,
      detectNews: new DetectNews(
        stats,
        new DrizzleNewsRepository(db),
        databaseReference,
        DEFAULT_DETECTORS,
        clock,
        logger,
      ),
      logger,
    });

    const runId = await update.execute(activeIndicators());
    await createSnapshotExport(db, SNAPSHOT_DIRECTORY).execute(runId, activeIndicators());

    console.info(`Run ${runId} is staged. Review it, then: pipeline publish --run ${runId}`);

    return 0;
  });
}

function createSnapshotExport(db: Database, outputDirectory: string): ExportSnapshot {
  return new ExportSnapshot({
    runs: new DrizzleRunRepository(db),
    areas: new DrizzleAreaRepository(db),
    observations: new DrizzleObservationRepository(db),
    stats: new DrizzleStatsRepository(db),
    news: new DrizzleNewsRepository(db),
    writer: new FileSnapshotWriter(outputDirectory),
    clock,
    logger,
  });
}

async function runExport(flag: string | undefined, value: string | undefined): Promise<number> {
  if (flag !== "--run" || !value) {
    console.error("Usage: pipeline export --run <runId>");

    return 2;
  }

  const files = await withDatabase(({ db }) =>
    createSnapshotExport(db, SNAPSHOT_DIRECTORY).execute(toRunId(value), activeIndicators()),
  );
  console.info(`${files} file(s) written to ${SNAPSHOT_DIRECTORY}`);

  return 0;
}

async function runNews(flag: string | undefined, value: string | undefined): Promise<number> {
  if (flag !== "--run" || !value) {
    console.error("Usage: pipeline news --run <runId>");

    return 2;
  }

  const items = await withDatabase(({ db }) =>
    new DrizzleNewsRepository(db).findByRun(toRunId(value)),
  );
  for (const item of [...items].sort((left, right) => right.score - left.score)) {
    const area = (item.areaCode ?? "WLD").padEnd(4);
    const params = JSON.stringify(item.params);

    console.info(
      `${item.score.toFixed(2)} ${item.type.padEnd(18)} ${area} ${item.indicatorId.padEnd(22)} ${item.year} ${params}`,
    );
  }
  console.info(`${items.length} news item(s)`);

  return 0;
}

async function runTransition(
  command: "publish" | "reject",
  flag: string | undefined,
  value: string | undefined,
): Promise<number> {
  if (flag !== "--run" || !value) {
    console.error(`Usage: pipeline ${command} --run <runId>`);

    return 2;
  }

  const runId = toRunId(value);
  await withDatabase(async ({ db }) => {
    const runs = new DrizzleRunRepository(db);

    if (command === "publish") await new PublishRun(runs, clock).execute(runId);
    else await new RejectRun(runs).execute(runId);
  });
  console.info(`Run ${runId}: ${command === "publish" ? "published" : "rejected"}`);

  return 0;
}

async function main(argv: ReadonlyArray<string>): Promise<number> {
  const [command, ...rest] = argv;

  if (command === "check-indicators") return runCheckIndicators();
  if (command === "collect") return runCollect(rest[0]);
  if (command === "stats") return runStats(rest[0], rest[1]);
  if (command === "migrate") return runMigrate();
  if (command === "run") return runWeeklyUpdate();
  if (command === "news") return runNews(rest[0], rest[1]);
  if (command === "export") return runExport(rest[0], rest[1]);
  if (command === "publish" || command === "reject") {
    return runTransition(command, rest[0], rest[1]);
  }

  console.error(
    "Usage: pipeline <check-indicators | collect [id] | stats <ISO3> [id] | migrate | run | news --run <id> | export --run <id> | publish --run <id> | reject --run <id>>",
  );

  return 2;
}

process.exitCode = await main(process.argv.slice(2));
