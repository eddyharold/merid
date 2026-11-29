import type { IndicatorsOverview } from "@merid/application";
import type { Direction, ThemeId, Unit } from "@merid/domain";

import { buildSparkline } from "@/lib/chart";
import type { SparklineGeometry } from "@/lib/chart";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import type { FormattedChange } from "@/lib/format";

export type IndicatorRowView = {
  id: string;
  name: string;
  code: string;
  unitLabel: string;
  themeId: ThemeId;
  direction: Direction;
  searchText: string;
  year: string;
  yearValue: number;
  covered: string;
  coveredCount: number;
  world: string;
  change10y: FormattedChange | undefined;
  sparkline: SparklineGeometry | undefined;
  leader: { iso2: string | undefined; name: string; value: string; othersText: string } | undefined;
  sparkAlt: string;
  href: string;
};

export type IndicatorsViewLabels = {
  indicatorName: (key: string) => string;
  unitLabels: Record<Unit, string>;
  pointsLabel: string;
  countryName: (iso2: string | undefined, fallback: string) => string;
  andOthers: (count: number) => string;
  sparkAlt: (change: string) => string;
};

export function buildIndicatorRows(
  overview: IndicatorsOverview,
  locale: string,
  labels: IndicatorsViewLabels,
): IndicatorRowView[] {
  return overview.indicators.map((row) => {
    const name = labels.indicatorName(toMessageKey(row.indicatorId));
    const change10y =
      row.change10y &&
      formatChange(row.change10y, row.direction, row.unit, locale, labels.pointsLabel);
    const format = (value: number) =>
      joinValue(formatValue(value, row.unit, row.decimals, locale, labels.unitLabels));

    return {
      id: row.indicatorId,
      name,
      code: row.indicatorId,
      unitLabel: labels.unitLabels[row.unit],
      themeId: row.themeId,
      direction: row.direction,
      searchText: `${name} ${row.indicatorId}`.toLowerCase(),
      year: row.year === undefined ? "n.d." : String(row.year),
      yearValue: row.year ?? 0,
      covered: String(row.coveredCount),
      coveredCount: row.coveredCount,
      world: row.worldValue === undefined ? "n.d." : format(row.worldValue),
      change10y,
      sparkAlt: labels.sparkAlt(change10y?.text ?? "n.d."),
      sparkline: buildSparkline(row.series),
      leader: row.leader && {
        iso2: row.leader.country.iso2,
        name: labels.countryName(row.leader.country.iso2, row.leader.country.name),
        value: format(row.leader.value),
        othersText: row.leader.tiedCount > 0 ? labels.andOthers(row.leader.tiedCount) : "",
      },
      href: `/classements/${row.indicatorId}`,
    };
  });
}
