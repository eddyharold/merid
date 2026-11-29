"use client";

import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";

import { Flag } from "@/components/flag";
import { Separator } from "@/components/separator";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import type { IndicatorRowView } from "@/lib/indicators-view";
import type { Direction, ThemeId } from "@merid/domain";

type DirectionFilter = Direction | "all";

type Props = {
  rows: ReadonlyArray<IndicatorRowView>;
  themeIds: ReadonlyArray<ThemeId>;
  themeNames: Readonly<Record<ThemeId, string>>;
  directionNames: Readonly<Record<DirectionFilter, string>>;
  directionTexts: Readonly<Record<Direction, string>>;
  trendLabels: TrendLabels;
  labels: {
    searchLabel: string;
    searchPlaceholder: string;
    directionLabel: string;
    themeFilter: string;
    allThemes: string;
    empty: string;
    tableLabel: string;
    viewRanking: string;
    coverageNote: string;
    columns: Record<
      "indicator" | "year" | "countries" | "world" | "tenYears" | "curve" | "leader",
      string
    >;
    resultsText: Readonly<Record<string, string>>;
    groupCounts: Readonly<Record<string, string>>;
  };
};

const DIRECTION_FILTERS: ReadonlyArray<DirectionFilter> = [
  "all",
  "higher_better",
  "lower_better",
  "neutral",
];
const SPARK_TONE = { fav: "stroke-fav", unfav: "stroke-unfav", flat: "stroke-flat" } as const;
const GRID_ROW = "grid min-w-260 grid-cols-indicators items-center gap-x-3 px-4";
const chipClass =
  "inline-flex h-8 flex-none cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface px-2.5 text-caption font-medium text-foreground-2 hover:border-border-strong aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

export function IndicatorsExplorer({
  rows,
  themeIds,
  themeNames,
  directionNames,
  directionTexts,
  trendLabels,
  labels,
}: Props) {
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState<DirectionFilter>("all");
  const [themeId, setThemeId] = useState<ThemeId | undefined>(undefined);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleRows = rows.filter(
    (row) =>
      (direction === "all" || row.direction === direction) &&
      (themeId === undefined || row.themeId === themeId) &&
      (normalizedQuery === "" || row.searchText.includes(normalizedQuery)),
  );
  const groups = themeIds
    .map((id) => ({ id, rows: visibleRows.filter((row) => row.themeId === id) }))
    .filter((group) => group.rows.length > 0);

  return (
    <>
      <div className="mb-4 rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex h-10 w-full flex-none items-center gap-2 rounded-lg border border-border-strong bg-surface px-3 text-foreground-3 md:w-90">
            <Search className="size-4 flex-none" aria-hidden="true" />
            <span className="sr-only">{labels.searchLabel}</span>
            <input
              type="search"
              value={query}
              placeholder={labels.searchPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-foreground-3"
            />
          </label>

          <div
            className="inline-flex h-10 flex-none items-center gap-0.5 rounded-lg border border-border p-1.25"
            role="group"
            aria-label={labels.directionLabel}
          >
            {DIRECTION_FILTERS.map((candidate) => (
              <button
                key={candidate}
                type="button"
                aria-pressed={candidate === direction}
                onClick={() => setDirection(candidate)}
                className="flex h-7 cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {directionNames[candidate]}
              </button>
            ))}
          </div>
        </div>

        <div
          className="mt-3 flex gap-2 overflow-x-auto scrollbar-none"
          role="group"
          aria-label={labels.themeFilter}
        >
          <button
            type="button"
            className={chipClass}
            aria-pressed={themeId === undefined}
            onClick={() => setThemeId(undefined)}
          >
            {labels.allThemes}
            <span className="font-mono text-xs opacity-70">{rows.length}</span>
          </button>

          {themeIds.map((id) => (
            <button
              key={id}
              type="button"
              className={chipClass}
              aria-pressed={themeId === id}
              onClick={() => setThemeId(id)}
            >
              {themeNames[id]}
              <span className="font-mono text-xs opacity-70">
                {rows.filter((row) => row.themeId === id).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-2 whitespace-nowrap">
        <span className="flex items-center text-caption">
          <b>{labels.resultsText[String(visibleRows.length)]}</b>
        </span>
        <span className="text-xs font-medium text-foreground-3">{labels.coverageNote}</span>
      </div>

      <div
        className="overflow-x-auto rounded-lg border border-border bg-surface"
        role="table"
        aria-label={labels.tableLabel}
      >
        <div
          role="row"
          className={`${GRID_ROW} h-10 bg-subtle text-xs font-semibold text-foreground-3`}
        >
          <span role="columnheader">{labels.columns.indicator}</span>
          <span role="columnheader" className="justify-self-end">
            {labels.columns.year}
          </span>
          <span role="columnheader" className="justify-self-end">
            {labels.columns.countries}
          </span>
          <span role="columnheader" className="justify-self-end">
            {labels.columns.world}
          </span>
          <span role="columnheader" className="justify-self-end">
            {labels.columns.tenYears}
          </span>
          <span role="columnheader" className="justify-self-end">
            {labels.columns.curve}
          </span>
          <span role="columnheader">{labels.columns.leader}</span>
          <span />
        </div>

        {groups.length === 0 && <p className="p-6 text-foreground-3">{labels.empty}</p>}

        {groups.map((group) => (
          <div key={group.id}>
            <div
              role="row"
              className="flex h-10 items-center gap-2.5 whitespace-nowrap border-t border-border bg-subtle px-4"
            >
              <span className="text-foreground-2">
                <ThemeIcon themeId={group.id} />
              </span>
              <span className="font-semibold">{themeNames[group.id]}</span>
              <span className="text-xs font-medium text-foreground-3">
                {labels.groupCounts[String(group.rows.length)]}
              </span>
            </div>

            {group.rows.map((row) => (
              <IndicatorRow
                key={row.id}
                row={row}
                directionText={directionTexts[row.direction]}
                trendLabels={trendLabels}
                viewRanking={labels.viewRanking}
              />
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

function IndicatorRow({
  row,
  directionText,
  trendLabels,
  viewRanking,
}: {
  row: IndicatorRowView;
  directionText: string;
  trendLabels: TrendLabels;
  viewRanking: string;
}) {
  const tone = row.change10y?.tone ?? "flat";

  return (
    <div role="row" className={`${GRID_ROW} h-14 border-t border-border`}>
      <span role="cell" className="flex min-w-0 items-center gap-3">
        <span className="flex size-8 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
          <ThemeIcon themeId={row.themeId} />
        </span>

        <span className="min-w-0">
          <span className="block truncate font-semibold">{row.name}</span>
          <span className="block truncate text-xs text-foreground-3">
            <span className="font-mono text-foreground-2">{row.code}</span>
            <Separator />
            {row.unitLabel}
            <Separator />
            {directionText}
          </span>
        </span>
      </span>

      <span role="cell" className="justify-self-end font-mono text-foreground-2">
        {row.year}
      </span>
      <span role="cell" className="justify-self-end font-mono text-foreground-2">
        {row.covered}
      </span>
      <span role="cell" className="justify-self-end font-mono font-semibold tabular-nums">
        {row.world}
      </span>

      <span role="cell" className="justify-self-end">
        {row.change10y ? (
          <Trend change={row.change10y} labels={trendLabels} />
        ) : (
          <span className="text-foreground-3">n.d.</span>
        )}
      </span>

      {row.sparkline ? (
        <svg
          className="justify-self-end"
          width="112"
          height="28"
          viewBox="0 0 112 28"
          role="img"
          aria-label={row.sparkAlt}
        >
          <path
            d={row.sparkline}
            className={`fill-none ${SPARK_TONE[tone]}`}
            strokeWidth={1.75}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <span />
      )}

      <span role="cell" className="flex min-w-0 items-center gap-2 whitespace-nowrap">
        {row.leader && (
          <>
            <Flag iso2={row.leader.iso2} />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{row.leader.name}</span>
              <span className="block truncate font-mono text-xs text-foreground-3">
                {row.leader.value} {row.leader.othersText}
              </span>
            </span>
          </>
        )}
      </span>

      <Link
        href={row.href}
        className="inline-flex items-center gap-1 justify-self-end whitespace-nowrap text-caption font-semibold text-accent"
      >
        {viewRanking}
        <ChevronRight className="size-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
