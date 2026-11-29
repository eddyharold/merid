import type { SnapshotNewsItem } from "@merid/application";
import type { Unit } from "@merid/domain";

import { formatValue, joinValue, toMessageKey } from "@/lib/format";
import type { Translator } from "@/lib/translator";

const VALUE_KEYS = ["value", "oldValue", "newValue", "threshold"] as const;

type NewsContext = {
  item: SnapshotNewsItem;
  unit: Unit | undefined;
  decimals: number | undefined;
  neighborName: string | undefined;
  regionName: string | undefined;
};

export function describeNews(
  t: Translator,
  locale: string,
  unitLabels: Record<Unit, string>,
  { item, unit, decimals, neighborName, regionName }: NewsContext,
): { badge: string; text: string } {
  const values = Object.fromEntries(
    VALUE_KEYS.flatMap((key) => {
      const raw = item.params[key];
      if (typeof raw !== "number" || unit === undefined || decimals === undefined) return [];

      return [[key, joinValue(formatValue(raw, unit, decimals, locale, unitLabels))]];
    }),
  );

  return {
    badge: t(`news.types.${item.type}`),
    text: t(`news.text.${item.type}`, {
      ...item.params,
      ...values,
      indicator: t(`indicators.${toMessageKey(item.indicatorId)}`),
      year: item.year,
      neighbor: neighborName ?? "",
      region: regionName ?? "",
    }),
  };
}
