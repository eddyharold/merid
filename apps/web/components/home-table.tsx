"use client";

import { Hash } from "lucide-react";
import { useState } from "react";

import { Flag } from "@/components/flag";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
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

const GRID_COLUMNS = "grid grid-cols-table items-center gap-x-3 px-4 min-w-240";
const SPARK_TONE = { fav: "stroke-fav", unfav: "stroke-unfav", flat: "stroke-flat" } as const;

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

  const trend = (change: FormattedChange | undefined, emphasised = false) =>
    change ? (
      <span className={`justify-self-end ${emphasised ? "font-bold" : ""}`}>
        <Trend change={change} labels={trendLabels} />
      </span>
    ) : (
      <span className="justify-self-end text-foreground-3">n.d.</span>
    );

  return (
    <>
      <div className="mt-10 mb-2 flex min-h-10 flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold leading-7 tracking-tight">{titles[view]}</h2>

        <div className="inline-flex gap-0.5" role="group" aria-label={viewLabel}>
          {TABLE_VIEWS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              aria-pressed={candidate === view}
              onClick={() => setView(candidate)}
              className="flex h-7 cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {viewNames[candidate]}
            </button>
          ))}
        </div>
      </div>
      <div
        className="overflow-x-auto rounded-lg border border-border bg-surface"
        role="table"
        aria-label={titles[view]}
      >
        <div
          role="row"
          className={`${GRID_COLUMNS} h-10 bg-subtle text-xs font-semibold text-foreground-3`}
        >
          <span role="columnheader">#</span>
          <span role="columnheader">{columns.country}</span>
          <span role="columnheader" className="justify-self-end">
            {columns.value}
          </span>
          <span role="columnheader" className="justify-self-end">
            {columns.oneYear}
          </span>
          <span role="columnheader" className="justify-self-end">
            {columns.fiveYears}
          </span>
          <span role="columnheader" className="justify-self-end">
            {columns.tenYears}
          </span>
          <span role="columnheader" className="justify-self-end">
            {columns.region}
          </span>
          <span role="columnheader" className="justify-self-end">
            {columns.curve}
          </span>
        </div>

        {rows.length === 0 && <p className="p-6 text-foreground-3">{emptyLabel}</p>}
        {rows.map((row) => (
          <Row key={row.key} row={row} trend={trend} />
        ))}
      </div>
    </>
  );
}

function Row({
  row,
  trend,
}: {
  row: TableRowView;
  trend: (change: FormattedChange | undefined, emphasised?: boolean) => React.ReactNode;
}) {
  return (
    <div role="row" className={`${GRID_COLUMNS} h-13 border-t border-border`}>
      <span role="cell" className="font-mono text-foreground-3">
        <Hash className="me-0.5 inline size-3 opacity-50" strokeWidth={2} aria-hidden="true" />
        {row.rank}
      </span>
      <span role="cell" className="flex min-w-0 items-center gap-2.5 font-semibold">
        <Flag iso2={row.iso2} />
        <span className="truncate">{row.name}</span>
      </span>
      <span role="cell" className="justify-self-end text-end">
        <span className="font-mono font-semibold tabular-nums">{row.value.text}</span>{" "}
        <span
          className={`text-xs font-medium ${row.isNewData ? "font-semibold text-new" : "text-foreground-3"}`}
        >
          {row.year}
        </span>
      </span>

      {trend(row.change1y)}
      {trend(row.change5y)}
      {trend(row.change10y)}

      <span role="cell" className="truncate text-caption text-foreground-3 text-end">
        {row.region}
      </span>

      {row.sparkline ? (
        <svg
          className="justify-self-end"
          width="112"
          height="28"
          viewBox="0 0 112 28"
          aria-hidden="true"
        >
          <path
            d={row.sparkline}
            className={`fill-none ${SPARK_TONE[row.sparkTone]}`}
            strokeWidth={1.75}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </svg>
      ) : (
        <span />
      )}
    </div>
  );
}
