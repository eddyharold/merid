import "server-only";

import path from "node:path";

import {
  GetCountriesOverview,
  GetCountryProfile,
  GetHomeOverview,
  GetIndicatorRanking,
  GetIndicatorsOverview,
  GetNewsFeed,
  GetQuizQuestions,
  GetRegionProfile,
} from "@merid/application";
import type {
  CountriesOverview,
  CountryProfile,
  HomeOverview,
  IndicatorRanking,
  IndicatorsOverview,
  NewsFeed,
  QuizQuestion,
  RegionProfile,
} from "@merid/application";
import type { AreaCode, IndicatorId } from "@merid/domain";
import { FileSnapshotReader } from "@merid/infrastructure/snapshot";

const snapshotDirectory = process.env.SNAPSHOT_DIR ?? path.join(process.cwd(), "public", "data");
const reader = new FileSnapshotReader(snapshotDirectory);
const getHomeOverview = new GetHomeOverview(reader);
const getIndicatorsOverview = new GetIndicatorsOverview(reader);
const getIndicatorRanking = new GetIndicatorRanking(reader);
const getCountryProfile = new GetCountryProfile(reader);
const getCountriesOverview = new GetCountriesOverview(reader);
const getRegionProfile = new GetRegionProfile(reader);
const getNewsFeed = new GetNewsFeed(reader);
const getQuizQuestions = new GetQuizQuestions(reader);

function isMissingSnapshot(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

async function orMissing<T>(load: () => Promise<T>): Promise<T | undefined> {
  try {
    return await load();
  } catch (error) {
    if (isMissingSnapshot(error)) return undefined;
    throw error;
  }
}

export function loadHomeOverview(): Promise<HomeOverview | undefined> {
  return orMissing(() => getHomeOverview.execute());
}

export function loadIndicatorsOverview(): Promise<IndicatorsOverview | undefined> {
  return orMissing(() => getIndicatorsOverview.execute());
}

export function loadIndicatorRanking(indicatorId: string): Promise<IndicatorRanking | undefined> {
  return orMissing(() => getIndicatorRanking.execute(indicatorId as IndicatorId));
}

export function loadCountryProfile(code: string): Promise<CountryProfile | undefined> {
  return orMissing(() => getCountryProfile.execute(code.toUpperCase() as AreaCode));
}

export function loadCountriesOverview(): Promise<CountriesOverview | undefined> {
  return orMissing(() => getCountriesOverview.execute());
}

export function loadRegionProfile(code: string): Promise<RegionProfile | undefined> {
  return orMissing(() => getRegionProfile.execute(code.toUpperCase() as AreaCode));
}

export function loadNewsFeed(): Promise<NewsFeed | undefined> {
  return orMissing(() => getNewsFeed.execute());
}

export function loadQuizQuestions(): Promise<QuizQuestion[] | undefined> {
  return orMissing(() => getQuizQuestions.execute());
}

export async function loadCountryCodes(): Promise<string[]> {
  const areas = await orMissing(() => reader.areas());

  return (areas ?? []).filter((area) => area.type === "country").map((area) => area.code);
}

export async function loadRegionCodes(): Promise<string[]> {
  const areas = await orMissing(() => reader.areas());

  return (areas ?? []).filter((area) => area.type === "region").map((area) => area.code);
}
