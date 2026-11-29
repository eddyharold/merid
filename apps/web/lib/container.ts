import "server-only";

import path from "node:path";

import {
  GetCountryProfile,
  GetHomeOverview,
  GetIndicatorRanking,
  GetIndicatorsOverview,
} from "@merid/application";
import type {
  CountryProfile,
  HomeOverview,
  IndicatorRanking,
  IndicatorsOverview,
} from "@merid/application";
import type { AreaCode, IndicatorId } from "@merid/domain";
import { FileSnapshotReader } from "@merid/infrastructure/snapshot";

const snapshotDirectory = process.env.SNAPSHOT_DIR ?? path.join(process.cwd(), "public", "data");
const reader = new FileSnapshotReader(snapshotDirectory);
const getHomeOverview = new GetHomeOverview(reader);
const getIndicatorsOverview = new GetIndicatorsOverview(reader);
const getIndicatorRanking = new GetIndicatorRanking(reader);
const getCountryProfile = new GetCountryProfile(reader);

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

export async function loadCountryProfile(code: string): Promise<CountryProfile | undefined> {
  try {
    return await getCountryProfile.execute(code.toUpperCase() as AreaCode);
  } catch (error) {
    if (isMissingSnapshot(error)) return undefined;
    throw error;
  }
}

export async function loadCountryCodes(): Promise<string[]> {
  try {
    const areas = await reader.areas();

    return areas.filter((area) => area.type === "country").map((area) => area.code);
  } catch (error) {
    if (isMissingSnapshot(error)) return [];
    throw error;
  }
}
