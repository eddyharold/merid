import type { Change, HomeOverview, HomeTableRow } from "@merid/application";
import type { Direction, Unit } from "@merid/domain";

import { buildChart, buildSparkline } from "@/lib/chart";
import type { ChartGeometry, SeriesPoint, SparklineGeometry } from "@/lib/chart";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import type { FormattedChange, FormattedValue } from "@/lib/format";

export const CHART_PERIODS = [5, 10, 20] as const;
export type ChartPeriod = (typeof CHART_PERIODS)[number];

export const TABLE_VIEWS = ["ranking", "progress", "newData"] as const;
export type TableView = (typeof TABLE_VIEWS)[number];

export type ViewLabels = {
  unitLabels: Record<Unit, string>;
  pointsLabel: string;
  countryName: (iso2: string | undefined, fallback: string) => string;
};

export type ChartView = { period: ChartPeriod; geometry: ChartGeometry; alt: string };

export type TableRowView = {
  key: string;
  rank: string;
  iso2: string | undefined;
  name: string;
  value: FormattedValue;
  year: number;
  isNewData: boolean;
  change1y: FormattedChange | undefined;
  change5y: FormattedChange | undefined;
  change10y: FormattedChange | undefined;
  region: string;
  sparkline: SparklineGeometry | undefined;
  sparkTone: FormattedChange["tone"];
};

export type TableViews = Record<TableView, ReadonlyArray<TableRowView>>;

export function buildChartViews(
  series: ReadonlyArray<SeriesPoint>,
  locale: string,
  describe: (period: { from: number; to: number; start: string; end: string }) => string,
): ChartView[] {
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  return CHART_PERIODS.flatMap((period) => {
    const points = series.slice(-period);
    const geometry = buildChart(points, locale);
    const first = points[0];
    const last = points.at(-1);
    if (!geometry || !first || !last || points.length < period) return [];

    return [
      {
        period,
        geometry,
        alt: describe({
          from: first[0],
          to: last[0],
          start: format.format(first[1]),
          end: format.format(last[1]),
        }),
      },
    ];
  });
}

export function buildTableViews(
  tables: HomeOverview["table"],
  direction: Direction,
  unit: Unit,
  decimals: number,
  locale: string,
  labels: ViewLabels,
): TableViews {
  const toView = (row: HomeTableRow): TableRowView => {
    const change = (value: Change | undefined) =>
      value && formatChange(value, direction, unit, locale, labels.pointsLabel);
    const tenYears = change(row.change10y);

    return {
      key: row.country.code,
      rank: row.rank === undefined ? "n.d." : String(row.rank),
      iso2: row.country.iso2,
      name: labels.countryName(row.country.iso2, row.country.name),
      value: formatValue(row.value, unit, decimals, locale, labels.unitLabels),
      year: row.year,
      isNewData: row.isNewData,
      change1y: change(row.change1y),
      change5y: change(row.change5y),
      change10y: tenYears,
      region: row.regionName ?? "",
      sparkline: buildSparkline(row.series),
      sparkTone: tenYears?.tone ?? "flat",
    };
  };

  return {
    ranking: tables.ranking.map(toView),
    progress: tables.progress.map(toView),
    newData: tables.newData.map(toView),
  };
}

export { joinValue, toMessageKey };
