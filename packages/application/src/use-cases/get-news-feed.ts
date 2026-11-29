import type { AreaCode, Unit } from "@merid/domain";

import type { SnapshotReader } from "../ports";
import type { SnapshotNewsItem } from "../snapshot/types";

export type NewsFeedItem = {
  item: SnapshotNewsItem;
  country: { code: AreaCode; iso2: string | undefined; name: string } | undefined;
  neighborName: string | undefined;
  regionName: string | undefined;
  unit: Unit | undefined;
  decimals: number | undefined;
};

export type NewsFeed = {
  generatedAt: string;
  items: ReadonlyArray<NewsFeedItem>;
};

export class GetNewsFeed {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(): Promise<NewsFeed> {
    const [meta, areas, news] = await Promise.all([
      this.reader.meta(),
      this.reader.areas(),
      this.reader.news(),
    ]);
    const byCode = new Map(areas.map((area) => [area.code, area]));
    const indicators = new Map(meta.indicators.map((indicator) => [indicator.id, indicator]));

    return {
      generatedAt: meta.generatedAt,
      items: news
        .toSorted(
          (left, right) =>
            right.createdAt.localeCompare(left.createdAt) || right.score - left.score,
        )
        .map((item) => {
          const area = item.areaCode ? byCode.get(item.areaCode) : undefined;
          const neighbor =
            typeof item.params.neighborCode === "string"
              ? byCode.get(item.params.neighborCode as AreaCode)
              : undefined;
          const indicator = indicators.get(item.indicatorId);

          return {
            item,
            country: area && { code: area.code, iso2: area.iso2, name: area.name },
            neighborName: neighbor?.name,
            regionName: item.regionCode ? byCode.get(item.regionCode)?.name : undefined,
            unit: indicator?.unit,
            decimals: indicator?.decimals,
          };
        }),
    };
  }
}
