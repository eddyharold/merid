import "server-only";

import path from "node:path";

import { GetHomeOverview, GetIndicatorRanking, GetIndicatorsOverview } from "@merid/application";
import type { HomeOverview, IndicatorRanking, IndicatorsOverview } from "@merid/application";
import type { IndicatorId } from "@merid/domain";
import { FileSnapshotReader } from "@merid/infrastructure/snapshot";

const snapshotDirectory = process.env.SNAPSHOT_DIR ?? path.join(process.cwd(), "public", "data");
const reader = new FileSnapshotReader(snapshotDirectory);
const getHomeOverview = new GetHomeOverview(reader);
const getIndicatorsOverview = new GetIndicatorsOverview(reader);
const getIndicatorRanking = new GetIndicatorRanking(reader);

function isMissingSnapshot(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export async function loadHomeOverview(): Promise<HomeOverview | undefined> {
  try {
    return await getHomeOverview.execute();
  } catch (error) {
    if (isMissingSnapshot(error)) return undefined;
    throw error;
  }
}

export async function loadIndicatorsOverview(): Promise<IndicatorsOverview | undefined> {
  try {
    return await getIndicatorsOverview.execute();
  } catch (error) {
    if (isMissingSnapshot(error)) return undefined;
    throw error;
  }
}

export async function loadIndicatorRanking(
  indicatorId: string,
): Promise<IndicatorRanking | undefined> {
  try {
    return await getIndicatorRanking.execute(indicatorId as IndicatorId);
  } catch (error) {
    if (isMissingSnapshot(error)) return undefined;
    throw error;
  }
}
