"use client";

import { useTable } from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";

import { Flag } from "@/components/flag";
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { Rank } from "@/components/rank";
import { Sparkline } from "@/components/sparkline";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import type { FormattedChange } from "@/lib/format";
import { TABLE_VIEWS } from "@/lib/home-view";
import type { TableRowView, TableView, TableViews } from "@/lib/home-view";

type Props = {
  views: TableViews;
  titles: Record<TableView, string>;
  viewNames: Record<TableView, string>;
  viewLabel: string;
  columns: Record<
    "rank" | "country" | "value" | "oneYear" | "fiveYears" | "tenYears" | "region" | "curve",
    string
  >;
  emptyLabel: string;
  trendLabels: TrendLabels;
};

const HEAD = "text-xs font-semibold text-foreground-3";
const END = { headerClassName: `${HEAD} justify-end text-end`, cellClassName: "text-end" };

export function HomeTable({
  views,
  titles,
  viewNames,
  viewLabel,
  columns,
  emptyLabel,
  trendLabels,
}: Props) {
  const [view, setView] = useState<TableView>("ranking");

  const rows = views[view];

  const trend = (change: FormattedChange | undefined) =>
    change ? (
      <Trend change={change} labels={trendLabels} />
    ) : (
      <span className="text-foreground-3">N/A</span>
    );

  const tableColumns: ColumnDef<DataGridFeatures, TableRowView>[] = [
    {
      id: "rank",
      size: 32,
      header: columns.rank,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => <Rank value={row.original.rank} className="text-foreground-3" />,
    },
    {
      id: "country",
      header: columns.country,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => (
        <span className="flex min-w-0 items-center gap-2.5 font-semibold">
          <Flag iso2={row.original.iso2} />
          <Link href={`/pays/${row.original.key}`} className="truncate hover:underline">
            {row.original.name}
          </Link>
        </span>
      ),
    },
    {
      id: "value",
      size: 140,
      header: columns.value,
      meta: END,
      cell: ({ row }) => (
        <>
          <span className="font-mono font-semibold tabular-nums">{row.original.value.text}</span>{" "}
          <span
            className={`text-xs font-medium ${row.original.isNewData ? "font-semibold text-new" : "text-foreground-3"}`}
          >
            {row.original.year}
          </span>
        </>
      ),
    },
    {
      id: "oneYear",
      size: 104,
      header: columns.oneYear,
      meta: END,
      cell: ({ row }) => trend(row.original.change1y),
    },
    {
      id: "fiveYears",
      size: 104,
      header: columns.fiveYears,
      meta: END,
      cell: ({ row }) => trend(row.original.change5y),
    },
    {
      id: "tenYears",
      size: 104,
      header: columns.tenYears,
      meta: END,
      cell: ({ row }) => trend(row.original.change10y),
    },
    {
      id: "region",
      size: 204,
      header: columns.region,
      meta: {
        headerClassName: HEAD,
        cellClassName: "truncate text-caption text-foreground-3",
      },
      cell: ({ row }) => row.original.region,
    },
    {
      id: "curve",
      size: 120,
      header: columns.curve,
      meta: END,
      cell: ({ row }) =>
        row.original.sparkline ? (
          <Sparkline
            className="ms-auto"
            geometry={row.original.sparkline}
            tone={row.original.sparkTone}
          />
        ) : null,
    },
  ];

  const table = useTable({
    features: dataGridFeatures,
    columns: tableColumns,
    data: rows,
    getRowId: (row) => row.key,
  });

  return (
    <>
      <div className="mt-10 mb-2 flex min-h-10 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold leading-7 tracking-tight">{titles[view]}</h2>

        <Tabs value={view} onValueChange={(value) => setView(value as TableView)}>
          <TabsList aria-label={viewLabel} className="h-auto gap-0.5 bg-transparent p-0">
            {TABLE_VIEWS.map((candidate) => (
              <TabsTrigger
                key={candidate}
                value={candidate}
                className="h-7 flex-none rounded-md px-2.5 text-xs font-semibold data-[state=active]:bg-muted data-[state=active]:shadow-none"
              >
                {viewNames[candidate]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      <DataGrid
        table={table}
        recordCount={rows.length}
        emptyMessage={emptyLabel}
        tableLayout={{ headerBackground: true }}
        tableClassNames={{ headerRow: "h-10 bg-subtle", bodyRow: "h-13 hover:bg-subtle" }}
      >
        <DataGridContainer className="rounded-lg border border-border bg-surface">
          <DataGridTable />
        </DataGridContainer>
      </DataGrid>
    </>
  );
}
