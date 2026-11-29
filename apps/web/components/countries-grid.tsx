"use client";

import { useTable } from "@tanstack/react-table";
import type { ColumnDef } from "@tanstack/react-table";

import { Flag } from "@/components/flag";
import { Rank } from "@/components/rank";
import {
  DataGrid,
  DataGridContainer,
  dataGridFeatures,
} from "@/components/reui/data-grid/data-grid";
import type { DataGridFeatures } from "@/components/reui/data-grid/data-grid";
import { DataGridTable } from "@/components/reui/data-grid/data-grid-table";
import { WatchButton } from "@/components/watch-button";
import { Link } from "@/i18n/navigation";
import type { CountryRowView } from "@/lib/countries-view";

type Props = {
  rows: ReadonlyArray<CountryRowView>;
  scope: "world" | "region";
  showRegion: boolean;
  labels: {
    empty: string;
    notAvailable: string;
    watchAdd: string;
    watchRemove: string;
    coverageTexts: Readonly<Record<string, string>>;
    columns: Record<"rank" | "country" | "coverage" | "list", string>;
  };
};

const HEAD = "text-sm font-semibold text-foreground-3";
const END = { headerClassName: `${HEAD} justify-end text-end`, cellClassName: "text-end" };

export function CountriesGrid({ rows, scope, showRegion, labels }: Props) {
  const tableColumns: ColumnDef<DataGridFeatures, CountryRowView>[] = [
    {
      id: "rank",
      size: 80,
      header: labels.columns.rank,
      meta: { headerClassName: HEAD },
      cell: ({ row }) => {
        const rank = scope === "world" ? row.original.globalRank : row.original.regionRank;

        return rank === undefined ? (
          <span className="text-foreground-3">{labels.notAvailable}</span>
        ) : (
          <Rank value={rank} className="text-foreground-3" />
        );
      },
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

            {showRegion && (
              <span className="block truncate text-xs text-foreground-3">
                {row.original.regionName}
              </span>
            )}
          </span>
        </span>
      ),
    },
    {
      id: "coverage",
      size: 200,
      header: labels.columns.coverage,
      meta: END,
      cell: ({ row }) => (
        <span className="text-caption text-foreground-2">
          {labels.coverageTexts[String(row.original.coverage)] ?? row.original.coverage}
        </span>
      ),
    },
    {
      id: "list",
      size: 70,
      header: labels.columns.list,
      meta: END,
      cell: ({ row }) => (
        <WatchButton
          code={row.original.key}
          addLabel={labels.watchAdd}
          removeLabel={labels.watchRemove}
        />
      ),
    },
  ];

  const table = useTable({
    features: dataGridFeatures,
    columns: tableColumns,
    data: [...rows],
    getRowId: (row) => row.key,
    // Merid: every row passed in is meant to be shown, so the grid must not paginate.
    state: { pagination: { pageIndex: 0, pageSize: Math.max(rows.length, 1) } },
  });

  return (
    <DataGrid
      table={table}
      recordCount={rows.length}
      emptyMessage={labels.empty}
      tableLayout={{ headerBackground: true }}
      tableClassNames={{ headerRow: "bg-subtle" }}
    >
      <DataGridContainer className="rounded-lg border border-border bg-surface">
        <DataGridTable />
      </DataGridContainer>
    </DataGrid>
  );
}
