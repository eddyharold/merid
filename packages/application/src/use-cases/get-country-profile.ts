import type { AreaCode, Direction, IndicatorId, ThemeId, Unit } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { CountryIndicatorEntry, SnapshotArea, SnapshotNewsItem } from "../snapshot/types";
import { toChange } from "./country-records";
import type { Change } from "./country-records";

const NEWS_LIMIT = 3;
const SIMILAR_INDICATOR_ID = "NY.GDP.PCAP.PP.CD";

export type ProfileCountry = {
  code: AreaCode;
  iso2: string | undefined;
  name: string;
};

export type ProfileIndicator = {
  indicatorId: IndicatorId;
  themeId: ThemeId;
  unit: Unit;
  direction: Direction;
  decimals: number;
  year: number;
  value: number;
  isStale: boolean;
  isRecord: boolean;
  rank: number | undefined;
  rankTotal: number | undefined;
  regionRank: number | undefined;
  change1y: Change | undefined;
  change5y: Change | undefined;
  change10y: Change | undefined;
  groups: CountryIndicatorEntry["groups"];
  series: CountryIndicatorEntry["series"];
};

export type ProfileNews = {
  item: SnapshotNewsItem;
  neighborName: string | undefined;
  regionName: string | undefined;
};

export type CountryProfile = {
  generatedAt: string;
  country: ProfileCountry;
  regionCode: AreaCode | undefined;
  regionName: string | undefined;
  incomeName: string | undefined;
  indicators: ReadonlyArray<ProfileIndicator>;
  news: ReadonlyArray<ProfileNews>;
  similar: ReadonlyArray<{ country: ProfileCountry; gdpPerCapita: number | undefined }>;
  neighbors: ReadonlyArray<ProfileCountry>;
};

export class GetCountryProfile {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(code: AreaCode): Promise<CountryProfile | undefined> {
    const [meta, areas, file, news] = await Promise.all([
      this.reader.meta(),
      this.reader.areas(),
      this.reader.country(code),
      this.reader.news(),
    ]);
    const area = areas.find((candidate) => candidate.code === code && candidate.type === "country");
    if (!area || !file) return undefined;

    const byCode = new Map(areas.map((candidate) => [candidate.code, candidate]));
    const toCountry = (candidate: SnapshotArea): ProfileCountry => ({
      code: candidate.code,
      iso2: candidate.iso2,
      name: candidate.name,
    });
    const countryAreas = (codes: ReadonlyArray<AreaCode> | undefined) =>
      (codes ?? []).flatMap((item) => {
        const found = byCode.get(item);

        return found?.type === "country" ? [found] : [];
      });
    const similar = countryAreas(area.similar);
    const similarFiles = await Promise.all(similar.map((item) => this.reader.country(item.code)));

    return {
      generatedAt: meta.generatedAt,
      country: toCountry(area),
      regionCode: area.regionCode,
      regionName: area.regionCode ? byCode.get(area.regionCode)?.name : undefined,
      incomeName: area.incomeCode ? byCode.get(area.incomeCode)?.name : undefined,
      indicators: meta.indicators.flatMap((indicator) => {
        const entry = file.indicators[indicator.id];
        if (!entry) return [];

        return [
          {
            indicatorId: indicator.id,
            themeId: indicator.themeId,
            unit: indicator.unit,
            direction: indicator.direction,
            decimals: indicator.decimals,
            year: entry.year,
            value: entry.value,
            isStale: entry.isStale,
            isRecord: entry.isRecord,
            rank: entry.rank,
            rankTotal: entry.rankTotal,
            regionRank: entry.regionRank,
            change1y: toChange(entry.change1y, entry.changeKind),
            change5y: toChange(entry.change5y, entry.changeKind),
            change10y: toChange(entry.change10y, entry.changeKind),
            groups: entry.groups,
            series: entry.series,
          },
        ];
      }),
      news: news
        .filter((item) => item.areaCode === code)
        .toSorted((left, right) => right.score - left.score)
        .slice(0, NEWS_LIMIT)
        .map((item) => ({
          item,
          neighborName:
            typeof item.params.neighborCode === "string"
              ? byCode.get(item.params.neighborCode as AreaCode)?.name
              : undefined,
          regionName: item.regionCode ? byCode.get(item.regionCode)?.name : undefined,
        })),
      similar: similar.map((item, index) => ({
        country: toCountry(item),
        gdpPerCapita: similarFiles[index]?.indicators[SIMILAR_INDICATOR_ID]?.value,
      })),
      neighbors: countryAreas(area.neighbors).map(toCountry),
    };
  }
}
