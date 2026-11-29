"use client";

import { CountriesGrid } from "@/components/countries-grid";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { CountryRowView } from "@/lib/countries-view";
import { useWatchlist } from "@/lib/use-watchlist";

type Props = {
  rows: ReadonlyArray<CountryRowView>;
  gridLabels: Parameters<typeof CountriesGrid>[0]["labels"];
  labels: {
    empty: string;
    browse: string;
    compare: string;
  };
};

const COMPARE_LIMIT = 4;

export function WatchlistView({ rows, gridLabels, labels }: Props) {
  const { codes } = useWatchlist();
  const followed = rows.filter((row) => codes.includes(row.key));

  if (followed.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-foreground-3">{labels.empty}</p>

        <Button asChild className="mt-4 px-4">
          <Link href="/pays">{labels.browse}</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="mb-3 flex justify-end">
        {followed.length >= 2 && (
          <Button asChild variant="outline" className="px-3.5 font-semibold">
            <Link
              href={{
                pathname: "/comparer",
                query: {
                  pays: followed
                    .slice(0, COMPARE_LIMIT)
                    .map((row) => row.key)
                    .join(","),
                },
              }}
            >
              {labels.compare}
            </Link>
          </Button>
        )}
      </div>

      <CountriesGrid rows={followed} scope="world" showRegion labels={gridLabels} />
    </>
  );
}
