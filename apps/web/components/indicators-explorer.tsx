"use client";

import { useTable } from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { useLocale } from "next-intl";
import { useState } from "react";

import { Flag } from "@/components/flag";
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sparkline } from "@/components/sparkline";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import type { IndicatorRowView } from "@/lib/indicators-view";
import type { Direction, ThemeId } from "@merid/domain";

type DirectionFilter = Direction | "all";
type CoverageFilter = "all" | "wide" | "medium" | "narrow";
type SortKey = "theme" | "name" | "coverage" | "year";

type GridRow = {
  id: string;
  indicator?: IndicatorRowView;
  group?: { themeId: ThemeId; name: string; count: string };
  subRows?: GridRow[];
};

type Props = {
  rows: ReadonlyArray<IndicatorRowView>;
  themeIds: ReadonlyArray<ThemeId>;
  themeNames: Readonly<Record<ThemeId, string>>;
  directionNames: Readonly<Record<DirectionFilter, string>>;
  directionTexts: Readonly<Record<Direction, string>>;
  coverageNames: Readonly<Record<CoverageFilter, string>>;
  sortNames: Readonly<Record<SortKey, string>>;
  trendLabels: TrendLabels;
  labels: {
    coverageLabel: string;
    sortLabel: string;
    searchLabel: string;
    searchPlaceholder: string;
    directionLabel: string;
    themeFilter: string;
    allThemes: string;
    empty: string;
    tableLabel: string;
    viewRanking: string;
    viewTheme: string;
    sortNote: string;
    themesTexts: Readonly<Record<string, string>>;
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
const COVERAGE_FILTERS: ReadonlyArray<CoverageFilter> = ["all", "wide", "medium", "narrow"];
const SORT_KEYS: ReadonlyArray<SortKey> = ["theme", "name", "coverage", "year"];
const WIDE_COVERAGE = 150;
const MEDIUM_COVERAGE = 100;
const selectTriggerClass = "gap-2 border-border-strong bg-surface px-3 text-foreground";
const HEAD = "text-sm font-semibold text-foreground-3";
const END = { headerClassName: `${HEAD} justify-end text-end`, cellClassName: "text-end" };
const chipClass =
  "flex-none gap-1.5 rounded-full bg-surface px-2.5 text-caption text-foreground-2 hover:border-border-strong aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background";

function matchesCoverage(count: number, filter: CoverageFilter) {
  if (filter === "wide") return count >= WIDE_COVERAGE;
  if (filter === "medium") return count >= MEDIUM_COVERAGE && count < WIDE_COVERAGE;
  if (filter === "narrow") return count < MEDIUM_COVERAGE;
  return true;
}

function compareRows(sort: SortKey, locale: string) {
  return (a: IndicatorRowView, b: IndicatorRowView) => {
    if (sort === "coverage") return b.coveredCount - a.coveredCount;
    if (sort === "year") return b.yearValue - a.yearValue;
    return a.name.localeCompare(b.name, locale);
  };
}

export function IndicatorsExplorer({
  rows,
  themeIds,
  themeNames,
  directionNames,
  directionTexts,
  coverageNames,
  sortNames,
  trendLabels,
  labels,
}: Props) {
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState<DirectionFilter>("all");
  const [coverage, setCoverage] = useState<CoverageFilter>("all");
  const [sort, setSort] = useState<SortKey>("theme");
  const [themeId, setThemeId] = useState<ThemeId | undefined>(undefined);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleRows = rows.filter(
    (row) =>
      (direction === "all" || row.direction === direction) &&
      (themeId === undefined || row.themeId === themeId) &&
      matchesCoverage(row.coveredCount, coverage) &&
      (normalizedQuery === "" || row.searchText.includes(normalizedQuery)),
  );
  const groups =
    sort === "theme"
      ? themeIds
          .map((id) => ({ id, rows: visibleRows.filter((row) => row.themeId === id) }))
          .filter((group) => group.rows.length > 0)
      : [];
  const gridRows: GridRow[] =
    sort === "theme"
      ? groups.map((group) => ({
          id: group.id,
          group: {
            themeId: group.id,
            name: themeNames[group.id],
            count: labels.groupCounts[String(group.rows.length)] ?? "",
          },
          subRows: group.rows.map((row) => ({ id: row.id, indicator: row })),
        }))
      : visibleRows
          .toSorted(compareRows(sort, locale))
          .map((row) => ({ id: row.id, indicator: row }));

  const tableColumns: ColumnDef<DataGridFeatures, GridRow>[] = [
    {
      id: "indicator",
      size: 360,
      header: labels.columns.indicator,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => {
        const { group, indicator } = row.original;

        if (group) {
          return (
            <button
              type="button"
              data-group=""
              aria-expanded={row.getIsExpanded()}
              className="flex cursor-pointer items-center gap-2.5 whitespace-nowrap"
            >
              <ChevronDown
                className="size-4 text-foreground-3 transition-transform in-aria-[expanded=false]:-rotate-90 rtl:in-aria-[expanded=false]:rotate-90"
                aria-hidden="true"
              />

              <span className="text-foreground-2">
                <ThemeIcon themeId={group.themeId} />
              </span>

              <span className=" font-semibold">{group.name}</span>
              <span className="text-sm text-foreground-3">{group.count}</span>
            </button>
          );
        }

        if (!indicator) return null;

        return (
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex size-8 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
              <ThemeIcon themeId={indicator.themeId} />
            </span>

            <span className="block min-w-0">
              <span className="block truncate font-semibold">{indicator.name}</span>
              <span className="block truncate text-xs text-foreground-3">
                <span className="font-mono text-foreground-2">{indicator.code}</span>
                {indicator.unitLabel && (
                  <>
                    <Separator />
                    {indicator.unitLabel}
                  </>
                )}
                <Separator />
                {directionTexts[indicator.direction]}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      id: "year",
      size: 80,
      header: labels.columns.year,
      meta: END,
      cell: ({ row }) => (
        <span className="font-mono text-foreground-2">{row.original.indicator?.year}</span>
      ),
    },
    {
      id: "countries",
      size: 80,
      header: labels.columns.countries,
      meta: END,
      cell: ({ row }) => (
        <span className="font-mono text-foreground-2">{row.original.indicator?.covered}</span>
      ),
    },
    {
      id: "world",
      size: 120,
      header: labels.columns.world,
      meta: END,
      cell: ({ row }) => (
        <span className="font-mono font-semibold tabular-nums">
          {row.original.indicator?.world}
        </span>
      ),
    },
    {
      id: "tenYears",
      size: 110,
      header: labels.columns.tenYears,
      meta: END,
      cell: ({ row }) => {
        const change = row.original.indicator?.change10y;
        if (!row.original.indicator) return null;

        return change ? (
          <Trend change={change} labels={trendLabels} />
        ) : (
          <span className="text-foreground-3">n.d.</span>
        );
      },
    },
    {
      id: "curve",
      size: 140,
      header: labels.columns.curve,
      meta: END,
      cell: ({ row }) => {
        const indicator = row.original.indicator;

        return indicator?.sparkline ? (
          <Sparkline
            className="ms-auto"
            geometry={indicator.sparkline}
            tone={indicator.change10y?.tone ?? "flat"}
            label={indicator.sparkAlt}
          />
        ) : null;
      },
    },
    {
      id: "leader",
      size: 150,
      header: labels.columns.leader,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => {
        const leader = row.original.indicator?.leader;
        if (!leader) return null;

        return (
          <span className="flex min-w-0 items-start gap-2 whitespace-nowrap">
            <Flag iso2={leader.iso2} className="mt-0.75" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{leader.name}</span>
              <span className="block truncate font-mono text-xs text-foreground-3">
                {leader.value} {leader.othersText}
              </span>
            </span>
          </span>
        );
      },
    },
    {
      id: "link",
      size: 170,
      meta: END,
      cell: ({ row }) => {
        const { group } = row.original;

        if (group) {
          return (
            <Link
              href={`/themes/${group.themeId}`}
              className="inline-flex items-center gap-1 whitespace-nowrap text-caption font-semibold text-accent"
            >
              {labels.viewTheme}
            </Link>
          );
        }

        return (
          row.original.indicator && (
            <Link
              href={row.original.indicator.href}
              className="inline-flex items-center gap-1 whitespace-nowrap text-caption font-semibold text-accent"
            >
              {labels.viewRanking}
              <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          )
        );
      },
    },
  ];

  const table = useTable({
    features: dataGridFeatures,
    columns: tableColumns,
    data: gridRows,
    getRowId: (row) => row.id,
    getSubRows: (row) => row.subRows,
    initialState: { expanded: true },
    state: { pagination: { pageIndex: 0, pageSize: Math.max(rows.length * 2, 1) } },
  });

  return (
    <>
      <div className="mb-4 rounded-lg border border-border bg-surface p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative w-full flex-none text-foreground-3 md:w-90">
            <Search
              className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2"
              aria-hidden="true"
            />

            <span className="sr-only">{labels.searchLabel}</span>
            <Input
              type="search"
              value={query}
              placeholder={labels.searchPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
              className="border-border-strong bg-surface ps-9 text-foreground focus-visible:border-transparent focus-visible:ring-2"
            />
          </label>

          <div
            className="inline-flex h-9 flex-none items-center gap-0.5 rounded-lg border border-border p-1.25"
            role="group"
            aria-label={labels.directionLabel}
          >
            {DIRECTION_FILTERS.map((candidate) => (
              <Button
                key={candidate}
                variant="ghost"
                size="sm"
                aria-pressed={candidate === direction}
                onClick={() => setDirection(candidate)}
                className="font-semibold text-foreground-3 aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {directionNames[candidate]}
              </Button>
            ))}
          </div>

          <Select value={coverage} onValueChange={(value) => setCoverage(value as CoverageFilter)}>
            <SelectTrigger className={selectTriggerClass} aria-label={labels.coverageLabel}>
              <span className="font-medium text-foreground-3">{labels.coverageLabel}</span>
              <SelectValue />
            </SelectTrigger>

            <SelectContent position="popper" align="start">
              {COVERAGE_FILTERS.map((candidate) => (
                <SelectItem key={candidate} value={candidate}>
                  {coverageNames[candidate]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
            <SelectTrigger className={selectTriggerClass} aria-label={labels.sortLabel}>
              <span className="font-medium text-foreground-3">{labels.sortLabel}</span>
              <SelectValue />
            </SelectTrigger>

            <SelectContent position="popper" align="start">
              {SORT_KEYS.map((candidate) => (
                <SelectItem key={candidate} value={candidate}>
                  {sortNames[candidate]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div
          className="mt-3 flex gap-2 overflow-x-auto scrollbar-none"
          role="group"
          aria-label={labels.themeFilter}
        >
          <Button
            variant="outline"
            className={chipClass}
            aria-pressed={themeId === undefined}
            onClick={() => setThemeId(undefined)}
          >
            {labels.allThemes}
            <span className="font-mono text-xs opacity-70">{rows.length}</span>
          </Button>

          {themeIds.map((id) => (
            <Button
              key={id}
              variant="outline"
              className={chipClass}
              aria-pressed={themeId === id}
              onClick={() => setThemeId(id)}
            >
              {themeNames[id]}
              <span className="font-mono text-xs opacity-70">
                {rows.filter((row) => row.themeId === id).length}
              </span>
            </Button>
          ))}
        </div>
      </div>

      <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-2 whitespace-nowrap">
        <span className="flex items-center text-caption">
          <b>{labels.resultsText[String(visibleRows.length)]}</b>

          {sort === "theme" && (
            <>
              <Separator />
              <span className="text-foreground-2">{labels.themesTexts[String(groups.length)]}</span>

              <Separator />
              <span className="text-foreground-3">{labels.sortNote}</span>
            </>
          )}
        </span>

        <span className="text-xs font-medium text-foreground-3">{labels.coverageNote}</span>
      </div>

      <DataGrid
        table={table}
        recordCount={visibleRows.length}
        emptyMessage={labels.empty}
        // Merid: the click bubbles from the group button to the row, so one handler serves both mouse and keyboard.
        onRowClick={(row) => {
          if (row.group) table.getRow(row.id).toggleExpanded();
        }}
        tableLayout={{ headerBackground: true }}
        tableClassNames={{
          headerRow: "bg-subtle",
          bodyRow: "has-[[data-group]]:bg-subtle not-has-[[data-group]]:cursor-default",
        }}
      >
        <DataGridContainer className="rounded-lg border border-border bg-surface">
          <DataGridTable />
        </DataGridContainer>
      </DataGrid>
    </>
  );
}
