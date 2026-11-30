"use client";

import { useTable } from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";
import { ChevronDown, Download } from "lucide-react";
import { useState } from "react";

import { Flag } from "@/components/flag";
import { Rank } from "@/components/rank";
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "@/i18n/navigation";
import type { FormattedChange } from "@/lib/format";
import type { RankingRowView } from "@/lib/ranking-view";

type View = "ranking" | "progress" | "newData";
type Group = { code: string; name: string; count: number };

type Props = {
  rows: ReadonlyArray<RankingRowView>;
  regions: ReadonlyArray<Group>;
  incomes: ReadonlyArray<Group>;
  trendLabels: TrendLabels;
  initialRows: number;
  labels: {
    viewLabel: string;
    views: Record<View, string>;
    allRegions: string;
    allIncomes: string;
    regionLabel: string;
    incomeLabel: string;
    csv: string;
    csvFileName: string;
    csvHeader: ReadonlyArray<string>;
    empty: string;
    showAll: Readonly<Record<string, string>>;
    showLess: string;
    columns: Record<"rank" | "country" | "value" | "oneYear" | "fiveYears" | "tenYears", string>;
  };
};

const VIEWS: ReadonlyArray<View> = ["ranking", "progress", "newData"];
const ALL = "all";
const HEAD = "text-xs font-semibold text-foreground-3";
const SELECT_CLASS = "data-[size=default]:h-10 border-border-strong bg-surface px-3 font-semibold";
const END = { headerClassName: `${HEAD} justify-end text-end`, cellClassName: "text-end" };

function applyView(rows: ReadonlyArray<RankingRowView>, view: View): RankingRowView[] {
  if (view === "progress") {
    return rows.filter((row) => row.progress > 0).toSorted((a, b) => b.progress - a.progress);
  }
  if (view === "newData") return rows.filter((row) => row.isNewData);

  return [...rows];
}

function toCsv(rows: ReadonlyArray<RankingRowView>, header: ReadonlyArray<string>): string {
  const quote = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
  const lines = rows.map((row) =>
    [row.rank, row.name, row.region, row.rawValue, row.year].map(quote).join(","),
  );

  return [header.map(quote).join(","), ...lines].join("\n");
}

export function RankingTable({ rows, regions, incomes, trendLabels, initialRows, labels }: Props) {
  const [view, setView] = useState<View>("ranking");
  const [region, setRegion] = useState(ALL);
  const [income, setIncome] = useState(ALL);
  const [expanded, setExpanded] = useState(false);

  const filtered = applyView(
    rows.filter(
      (row) =>
        (region === ALL || row.regionCode === region) &&
        (income === ALL || row.incomeCode === income),
    ),
    view,
  );
  const visible = expanded ? filtered : filtered.slice(0, initialRows);

  const trend = (change: FormattedChange | undefined) =>
    change ? (
      <Trend change={change} labels={trendLabels} />
    ) : (
      <span className="text-foreground-3">N/A</span>
    );

  const tableColumns: ColumnDef<DataGridFeatures, RankingRowView>[] = [
    {
      id: "rank",
      size: 50,
      header: labels.columns.rank,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => <Rank value={row.original.rank} className="text-foreground-3" />,
    },
    {
      id: "country",
      header: labels.columns.country,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => (
        <span className="flex min-w-0 items-center gap-2.5">
          <Flag iso2={row.original.iso2} />

          <span className="min-w-0">
            <Link
              href={`/pays/${row.original.key}`}
              className="block truncate font-semibold hover:underline"
            >
              {row.original.name}
            </Link>

            <span className="block truncate text-xs text-foreground-3">{row.original.region}</span>
          </span>
        </span>
      ),
    },
    {
      id: "value",
      size: 150,
      header: labels.columns.value,
      meta: END,
      cell: ({ row }) => (
        <>
          <span className="font-mono font-semibold tabular-nums">{row.original.value}</span>{" "}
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
      size: 110,
      header: labels.columns.oneYear,
      meta: END,
      cell: ({ row }) => trend(row.original.change1y),
    },
    {
      id: "fiveYears",
      size: 110,
      header: labels.columns.fiveYears,
      meta: END,
      cell: ({ row }) => trend(row.original.change5y),
    },
    {
      id: "tenYears",
      size: 110,
      header: labels.columns.tenYears,
      meta: END,
      cell: ({ row }) => trend(row.original.change10y),
    },
  ];

  const table = useTable({
    features: dataGridFeatures,
    columns: tableColumns,
    data: visible,
    getRowId: (row) => row.key,
    // Merid: the visible slice is already cut above, so the grid must not paginate it again.
    state: { pagination: { pageIndex: 0, pageSize: Math.max(rows.length, 1) } },
  });

  const downloadCsv = () => {
    const url = URL.createObjectURL(
      new Blob([toCsv(filtered, labels.csvHeader)], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = labels.csvFileName;
    link.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => setExpanded(false);

  return (
    <>
      <div className="mt-6 mb-3 flex flex-wrap items-center gap-2">
        <Tabs
          value={view}
          onValueChange={(value) => {
            setView(value as View);
            reset();
          }}
        >
          <TabsList
            aria-label={labels.viewLabel}
            className="border border-border bg-transparent p-0.75 data-[size=default]:h-10"
          >
            {VIEWS.map((candidate) => (
              <TabsTrigger
                key={candidate}
                value={candidate}
                className="px-3 text-caption font-semibold data-[state=active]:bg-muted data-[state=active]:shadow-none"
              >
                {labels.views[candidate]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <Select
          value={region}
          onValueChange={(value) => {
            setRegion(value);
            reset();
          }}
        >
          <SelectTrigger aria-label={labels.regionLabel} className={SELECT_CLASS}>
            <SelectValue />
          </SelectTrigger>

          <SelectContent position="popper" align="start">
            <SelectItem value={ALL}>{labels.allRegions}</SelectItem>

            {regions.map((group) => (
              <SelectItem key={group.code} value={group.code}>
                {group.name} ({group.count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={income}
          onValueChange={(value) => {
            setIncome(value);
            reset();
          }}
        >
          <SelectTrigger aria-label={labels.incomeLabel} className={SELECT_CLASS}>
            <SelectValue />
          </SelectTrigger>

          <SelectContent position="popper" align="start">
            <SelectItem value={ALL}>{labels.allIncomes}</SelectItem>

            {incomes.map((group) => (
              <SelectItem key={group.code} value={group.code}>
                {group.name} ({group.count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <span className="flex-1" />

        <Button variant="outline" onClick={downloadCsv} className="h-10 px-3.5 font-semibold">
          <Download aria-hidden="true" />
          {labels.csv}
        </Button>
      </div>

      <DataGrid
        table={table}
        recordCount={visible.length}
        emptyMessage={labels.empty}
        tableLayout={{ headerBackground: true, rowBorder: true }}
        tableClassNames={{ headerRow: "h-10 bg-subtle", bodyRow: "h-13 hover:bg-subtle" }}
      >
        <DataGridContainer className="overflow-hidden rounded-lg border border-border bg-surface">
          <DataGridTable />

          {filtered.length > initialRows && (
            <div className="flex h-13 items-center justify-center border-t border-border text-caption">
              <button
                type="button"
                onClick={() => setExpanded(!expanded)}
                className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-accent"
              >
                {expanded ? labels.showLess : (labels.showAll[String(filtered.length)] ?? "")}
                <ChevronDown
                  className={`size-4 ${expanded ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          )}
        </DataGridContainer>
      </DataGrid>
    </>
  );
}
