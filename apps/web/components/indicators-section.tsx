import { getTranslations } from "next-intl/server";

import type { IndicatorsOverview } from "@merid/application";
import { THEME_IDS } from "@merid/domain";
import type { Direction, ThemeId } from "@merid/domain";

import { IndicatorsExplorer } from "@/components/indicators-explorer";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";
import { buildIndicatorRows } from "@/lib/indicators-view";

const DIRECTIONS = ["all", "higher_better", "lower_better", "neutral"] as const;

type Props = {
  overview: IndicatorsOverview;
  locale: string;
  themeId?: ThemeId;
};

export async function IndicatorsSection({ overview, locale, themeId }: Props) {
  const t = await getTranslations();

  const allRows = buildIndicatorRows(overview, locale, {
    indicatorName: (key) => t(`indicators.${key}`),
    unitLabels: buildUnitLabels(t),
    pointsLabel: t("trend.points"),
    countryName: buildCountryNamer(locale),
    andOthers: (count) => t("indicatorsPage.andOthers", { count }),
    sparkAlt: (change) => t("indicatorsPage.sparkAlt", { change }),
  });
  const rows = themeId ? allRows.filter((row) => row.themeId === themeId) : allRows;
  const themeIds = THEME_IDS.filter((id) => rows.some((row) => row.themeId === id));
  const counts = Array.from({ length: rows.length + 1 }, (_, count) => String(count));

  return (
    <IndicatorsExplorer
      rows={rows}
      themeIds={themeIds}
      themeNames={
        Object.fromEntries(THEME_IDS.map((id) => [id, t(`themes.${id}`)])) as Record<
          ThemeId,
          string
        >
      }
      directionNames={
        Object.fromEntries(
          DIRECTIONS.map((id) => [id, t(`indicatorsPage.directions.${id}`)]),
        ) as Record<Direction | "all", string>
      }
      directionTexts={{
        higher_better: t("indicatorsPage.directionText.higher_better"),
        lower_better: t("indicatorsPage.directionText.lower_better"),
        neutral: t("indicatorsPage.directionText.neutral"),
      }}
      coverageNames={{
        all: t("indicatorsPage.coverage.all"),
        wide: t("indicatorsPage.coverage.wide"),
        medium: t("indicatorsPage.coverage.medium"),
        narrow: t("indicatorsPage.coverage.narrow"),
      }}
      sortNames={{
        theme: t("indicatorsPage.sort.theme"),
        name: t("indicatorsPage.sort.name"),
        coverage: t("indicatorsPage.sort.coverage"),
        year: t("indicatorsPage.sort.year"),
      }}
      trendLabels={buildTrendLabels(t)}
      labels={{
        coverageLabel: t("indicatorsPage.coverage.label"),
        sortLabel: t("indicatorsPage.sort.label"),
        searchLabel: t("indicatorsPage.searchLabel"),
        searchPlaceholder: t("indicatorsPage.searchPlaceholder"),
        directionLabel: t("indicatorsPage.directionLabel"),
        themeFilter: t("indicatorsPage.themeFilter"),
        allThemes: t("indicatorsPage.allThemes"),
        empty: t("indicatorsPage.empty"),
        tableLabel: t("indicatorsPage.tableLabel"),
        viewRanking: t("indicatorsPage.viewRanking"),
        viewTheme: t("indicatorsPage.viewTheme"),
        sortNote: t("indicatorsPage.sortNote"),
        themesTexts: Object.fromEntries(
          Array.from({ length: THEME_IDS.length + 1 }, (_, count) => [
            String(count),
            t("indicatorsPage.themesCount", { count }),
          ]),
        ),
        coverageNote: t("indicatorsPage.coverageNote"),
        columns: {
          indicator: t("indicatorsPage.columns.indicator"),
          year: t("indicatorsPage.columns.year"),
          countries: t("indicatorsPage.columns.countries"),
          world: t("indicatorsPage.columns.world"),
          tenYears: t("indicatorsPage.columns.tenYears"),
          curve: t("indicatorsPage.columns.curve"),
          leader: t("indicatorsPage.columns.leader"),
        },
        resultsText: Object.fromEntries(
          counts.map((count) => [count, t("indicatorsPage.results", { count: Number(count) })]),
        ),
        groupCounts: Object.fromEntries(
          counts.map((count) => [count, t("indicatorsPage.groupCount", { count: Number(count) })]),
        ),
      }}
    />
  );
}
