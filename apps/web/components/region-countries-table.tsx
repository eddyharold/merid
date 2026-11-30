"use client";

import { Flag as FlagIcon, Globe, Hash, ListChecks, Star, Wallet } from "lucide-react";
import { useState } from "react";

import { SearchBox, SelectChip, WatchPill } from "@/components/countries-toolbar";
import { Flag } from "@/components/flag";
import { Link } from "@/i18n/navigation";
import type { CountryRowView } from "@/lib/countries-view";
import { useWatchlist } from "@/lib/use-watchlist";
import { cn } from "@/lib/utils";

export type RegionCountryRow = CountryRowView & {
  regionRankText: string;
  worldRankText: string;
  addLabel: string;
  removeLabel: string;
};

type SortKey = "rank" | "name";

type Props = {
  rows: ReadonlyArray<RegionCountryRow>;
  incomeOptions: ReadonlyArray<{ value: string; label: string }>;
  locale: string;
  labels: {
    tableLabel: string;
    searchLabel: string;
    searchPlaceholder: string;
    empty: string;
    incomeLabel: string;
    watchFilter: string;
    sortLabel: string;
    sortByRank: string;
    sortByName: string;
    count: Readonly<Record<string, string>>;
    columns: Record<
      "country" | "income" | "regionRank" | "worldRank" | "coverage" | "list",
      string
    >;
  };
};

const ALL = "all";
const HEAD_CELL = "px-3 text-start font-semibold whitespace-nowrap first:ps-5 last:pe-5";
const CELL = "px-3 whitespace-nowrap first:ps-5 last:pe-5";

function RankValue({ text, strong }: { text: string; strong?: boolean }) {
  if (text === "") return <span className="text-foreground-3">-</span>;

  return (
    <span className={cn("font-mono", strong ? "font-semibold" : "text-foreground-2")}>
      <Hash className="me-0.5 inline size-3 opacity-50" strokeWidth={2} aria-hidden="true" />
      {text}
    </span>
  );
}

export function RegionCountriesTable({ rows, incomeOptions, locale, labels }: Props) {
  const [query, setQuery] = useState("");
  const [income, setIncome] = useState(ALL);
  const [mineOnly, setMineOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("rank");
  const { codes, has, toggle } = useWatchlist();

  const normalized = query.trim().toLowerCase();
  const mineCount = rows.filter((row) => has(row.key)).length;
  const visible = rows
    .filter(
      (row) =>
        (normalized === "" || row.name.toLowerCase().includes(normalized)) &&
        (income === ALL || row.incomeName === income) &&
        (!mineOnly || codes.includes(row.key)),
    )
    .toSorted((left, right) =>
      sort === "name"
        ? left.name.localeCompare(right.name, locale)
        : (left.regionRank ?? Number.POSITIVE_INFINITY) -
            (right.regionRank ?? Number.POSITIVE_INFINITY) ||
          left.name.localeCompare(right.name, locale),
    );

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-2 whitespace-nowrap">
        <SearchBox
          value={query}
          onChange={setQuery}
          label={labels.searchLabel}
          placeholder={labels.searchPlaceholder}
        />

        <SelectChip
          value={income}
          onValueChange={setIncome}
          label={labels.incomeLabel}
          options={incomeOptions}
        />

        <WatchPill
          active={mineOnly}
          onToggle={() => setMineOnly((current) => !current)}
          label={labels.watchFilter}
          count={mineCount}
        />

        <span className="flex-1" />

        <span className="text-caption text-foreground-3">
          {labels.count[String(visible.length)]}
        </span>

        <SelectChip
          value={sort}
          onValueChange={(value) => setSort(value as SortKey)}
          label={labels.sortLabel}
          options={[
            { value: "rank", label: labels.sortByRank },
            { value: "name", label: labels.sortByName },
          ]}
        />
      </div>

      <div className="mt-6 overflow-x-auto rounded-lg border border-border bg-surface">
        <table className="w-full min-w-240 text-start" aria-label={labels.tableLabel}>
          <thead>
            <tr className="h-11 bg-subtle text-xs text-foreground-3">
              <th scope="col" className={HEAD_CELL}>
                <span className="inline-flex items-center gap-1.5">
                  <FlagIcon className="size-3.5" aria-hidden="true" />
                  {labels.columns.country}
                </span>
              </th>

              <th scope="col" className={`${HEAD_CELL} w-54`}>
                <span className="inline-flex items-center gap-1.5">
                  <Wallet className="size-3.5" aria-hidden="true" />
                  {labels.columns.income}
                </span>
              </th>

              <th scope="col" className={`${HEAD_CELL} w-40 text-end`}>
                <span className="inline-flex items-center gap-1.5">
                  <Hash className="size-3.5" aria-hidden="true" />
                  {labels.columns.regionRank}
                </span>
              </th>

              <th scope="col" className={`${HEAD_CELL} w-34 text-end`}>
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="size-3.5" aria-hidden="true" />
                  {labels.columns.worldRank}
                </span>
              </th>

              <th scope="col" className={`${HEAD_CELL} w-46 text-end`}>
                <span className="inline-flex items-center gap-1.5">
                  <ListChecks className="size-3.5" aria-hidden="true" />
                  {labels.columns.coverage}
                </span>
              </th>

              <th scope="col" className={`${HEAD_CELL} w-14`}>
                <span className="sr-only">{labels.columns.list}</span>
              </th>
            </tr>
          </thead>

          <tbody>
            {visible.map((row) => {
              const isMine = has(row.key);

              return (
                <tr
                  key={row.key}
                  className={cn(
                    "h-15 border-t border-border",
                    isMine ? "bg-accent-soft" : "hover:bg-subtle",
                  )}
                >
                  <td className={CELL}>
                    <Link href={`/pays/${row.key}`} className="flex min-w-0 items-center gap-3">
                      <Flag iso2={row.iso2} />

                      <b className="truncate font-semibold">{row.name}</b>
                    </Link>
                  </td>

                  <td className={`${CELL} text-caption text-foreground-2`}>{row.incomeName}</td>

                  <td className={`${CELL} text-end`}>
                    <RankValue text={row.regionRankText} strong />
                  </td>

                  <td className={`${CELL} text-end`}>
                    <RankValue text={row.worldRankText} />
                  </td>

                  <td className={`${CELL} text-end font-mono`}>{row.coverage}</td>

                  <td className={`${CELL} text-end`}>
                    <button
                      type="button"
                      aria-pressed={isMine}
                      aria-label={isMine ? row.removeLabel : row.addLabel}
                      onClick={() => toggle(row.key)}
                      className={cn(
                        "inline-flex size-8 items-center justify-center rounded-md hover:bg-muted",
                        isMine ? "text-accent" : "text-foreground-3 hover:text-foreground",
                      )}
                    >
                      <Star className={cn("size-4", isMine && "fill-accent")} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}

            {visible.length === 0 && (
              <tr className="h-15 border-t border-border">
                <td colSpan={6} className="px-5 text-foreground-3">
                  {labels.empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
