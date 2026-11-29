"use client";

import { useTable } from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { Rank } from "@/components/rank";
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { Separator } from "@/components/separator";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import type { IndicatorRowView } from "@/lib/country-view";
import type { FormattedChange } from "@/lib/format";
import type { ThemeId } from "@merid/domain";

type Sort = "theme" | "rank";

type GridRow = {
  id: string;
  indicator?: IndicatorRowView;
  group?: { themeId: ThemeId; name: string; score: string };
  subRows?: GridRow[];
};

type Props = {
  rows: ReadonlyArray<IndicatorRowView>;
  themeIds: ReadonlyArray<ThemeId>;
  themeNames: Readonly<Record<ThemeId, string>>;
  scoreTexts: Readonly<Record<string, string>>;
  trendLabels: TrendLabels;
  labels: {
    sortLabel: string;
    sorts: Record<Sort, string>;
    empty: string;
    staleNote: string;
    columns: Record<"indicator" | "value" | "rank" | "oneYear" | "fiveYears" | "tenYears", string>;
  };
};

const SORTS: ReadonlyArray<Sort> = ["theme", "rank"];
const HEAD = "text-sm font-semibold text-foreground-3";
const END = { headerClassName: `${HEAD} justify-end text-end`, cellClassName: "text-end" };

export function CountryIndicators({
  rows,
  themeIds,
  themeNames,
  scoreTexts,
  trendLabels,
  labels,
}: Props) {
  const [sort, setSort] = useState<Sort>("theme");

  const gridRows: GridRow[] =
    sort === "theme"
      ? themeIds.flatMap((id) => {
          const members = rows.filter((row) => row.themeId === id);
          if (members.length === 0) return [];
          const scored = members.filter((row) => row.isBetter !== undefined);
          const better = scored.filter((row) => row.isBetter).length;

          return [
            {
              id,
              group: {
                themeId: id,
                name: themeNames[id],
                score: scoreTexts[`${better}:${scored.length}`] ?? "",
              },
              subRows: members.map((row) => ({ id: row.id, indicator: row })),
            },
          ];
        })
      : rows
          .toSorted((left, right) => left.rankRatio - right.rankRatio)
          .map((row) => ({ id: row.id, indicator: row }));

  const trend = (change: FormattedChange | undefined) =>
    change ? (
      <Trend change={change} labels={trendLabels} />
    ) : (
      <span className="text-foreground-3">N/A</span>
    );

  const tableColumns: ColumnDef<DataGridFeatures, GridRow>[] = [
    {
      id: "indicator",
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
              <span className="text-base font-semibold">{group.name}</span>
              {group.score && <span className="text-sm text-foreground-3">{group.score}</span>}
            </button>
          );
        }

        if (!indicator) return null;

        return (
          <Link href={indicator.href} className="block min-w-0 hover:underline">
            <span className="block truncate font-medium">{indicator.name}</span>
            <span className="block truncate text-xs text-foreground-3">
              {indicator.yearText}
              {indicator.isStale && (
                <>
                  <Separator />
                  {labels.staleNote}
                </>
              )}
            </span>
          </Link>
        );
      },
    },
    {
      id: "value",
      size: 150,
      header: labels.columns.value,
      meta: END,
      cell: ({ row }) => {
        const value = row.original.indicator?.value;
        if (!value) return null;

        return (
          <>
            <span className="font-mono font-semibold tabular-nums">{value.text}</span>
            {value.unit && <span className="ms-1 text-xs text-foreground-3">{value.unit}</span>}
          </>
        );
      },
    },
    {
      id: "rank",
      size: 80,
      header: labels.columns.rank,
      meta: END,
      cell: ({ row }) => {
        const rank = row.original.indicator?.rank;

        return rank === undefined ? null : <Rank value={rank} className="text-foreground-2" />;
      },
    },
    {
      id: "oneYear",
      size: 110,
      header: labels.columns.oneYear,
      meta: END,
      cell: ({ row }) => row.original.indicator && trend(row.original.indicator.change1y),
    },
    {
      id: "fiveYears",
      size: 110,
      header: labels.columns.fiveYears,
      meta: END,
      cell: ({ row }) => row.original.indicator && trend(row.original.indicator.change5y),
    },
    {
      id: "tenYears",
      size: 110,
      header: labels.columns.tenYears,
      meta: END,
      cell: ({ row }) => row.original.indicator && trend(row.original.indicator.change10y),
    },
  ];

  const table = useTable({
    features: dataGridFeatures,
    columns: tableColumns,
    data: gridRows,
    getRowId: (row) => row.id,
    getSubRows: (row) => row.subRows,
    initialState: { expanded: true },
    // Merid: the whole profile (about 25 rows) is shown on one page, so the grid must not paginate.
    state: { pagination: { pageIndex: 0, pageSize: Math.max(rows.length * 2, 1) } },
  });

  return (
    <>
      <div className="mb-3 flex justify-end">
        <Tabs value={sort} onValueChange={(value) => setSort(value as Sort)}>
          <TabsList aria-label={labels.sortLabel}>
            {SORTS.map((candidate) => (
              <TabsTrigger key={candidate} value={candidate} className="font-semibold">
                {labels.sorts[candidate]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <DataGrid
        table={table}
        recordCount={rows.length}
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
