"use client";

import { ChevronRight, Flag as FlagIcon, Star } from "lucide-react";
import { useRef, useState } from "react";

import { SearchBox, SelectChip, WatchPill } from "@/components/countries-toolbar";
import { Flag } from "@/components/flag";
import { Rank } from "@/components/rank";
import { Link } from "@/i18n/navigation";
import type { CountryRowView } from "@/lib/countries-view";
import { useWatchlist } from "@/lib/use-watchlist";

export type CountryTileRow = CountryRowView & { rankText: string };

type Group = {
  code: string;
  name: string;
  total: number;
  href: string;
  rows: ReadonlyArray<CountryTileRow>;
};

type SortKey = "name" | "rank";

type Props = {
  groups: ReadonlyArray<Group>;
  previewRows: number;
  incomeOptions: ReadonlyArray<{ value: string; label: string }>;
  locale: string;
  labels: {
    searchLabel: string;
    searchPlaceholder: string;
    empty: string;
    incomeLabel: string;
    watchFilter: string;
    sortLabel: string;
    sortByName: string;
    sortByRank: string;
    stripLabel: string;
    stripNext: string;
    inGroup: string;
    inList: string;
    regionPage: string;
    showAll: string;
    countryCounts: Readonly<Record<string, string>>;
    others: Readonly<Record<string, string>>;
  };
};

const ALL = "all";
const STRIP_SCROLL_MIN = 6;
const STRIP_STEP = 320;

export function CountriesBrowser({ groups, previewRows, incomeOptions, locale, labels }: Props) {
  const [query, setQuery] = useState("");
  const [income, setIncome] = useState(ALL);
  const [mineOnly, setMineOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("name");
  const strip = useRef<HTMLDivElement>(null);
  const { codes, has } = useWatchlist();

  const normalized = query.trim().toLowerCase();
  const isFiltering = normalized !== "" || income !== ALL || mineOnly;
  const mineCount = groups.reduce(
    (sum, group) => sum + group.rows.filter((row) => has(row.key)).length,
    0,
  );

  const visible = groups
    .map((group) => {
      const matches = group.rows.filter(
        (row) =>
          (normalized === "" || row.name.toLowerCase().includes(normalized)) &&
          (income === ALL || row.incomeName === income) &&
          (!mineOnly || codes.includes(row.key)),
      );
      const picked = isFiltering ? matches : matches.slice(0, previewRows);
      const shown = picked.toSorted((left, right) =>
        sort === "name"
          ? left.name.localeCompare(right.name, locale)
          : (left.regionRank ?? Number.POSITIVE_INFINITY) -
            (right.regionRank ?? Number.POSITIVE_INFINITY),
      );

      return {
        ...group,
        shown,
        count: isFiltering ? matches.length : group.total,
        hidden: isFiltering ? 0 : Math.max(group.total - previewRows, 0),
      };
    })
    .filter((group) => group.shown.length > 0);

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

        <SelectChip
          value={sort}
          onValueChange={(value) => setSort(value as SortKey)}
          label={labels.sortLabel}
          options={[
            { value: "name", label: labels.sortByName },
            { value: "rank", label: labels.sortByRank },
          ]}
        />
      </div>

      <div className="relative mt-5">
        <div
          ref={strip}
          role="list"
          aria-label={labels.stripLabel}
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto scrollbar-none"
        >
          {groups.map((group) => (
            <a
              key={group.code}
              href={`#region-${group.code}`}
              role="listitem"
              className="flex h-19 shrink-0 grow basis-auto snap-start flex-col justify-between rounded-lg border border-border bg-surface px-4.5 py-3.5 hover:border-border-strong"
            >
              <span className="truncate font-semibold whitespace-nowrap">{group.name}</span>

              <span className="flex items-center gap-1.5 text-caption whitespace-nowrap text-foreground-3">
                <FlagIcon className="size-3.5 text-foreground-3" aria-hidden="true" />
                {labels.countryCounts[String(group.total)]}
              </span>
            </a>
          ))}
        </div>

        {groups.length >= STRIP_SCROLL_MIN && (
          <>
            <span
              className="pointer-events-none absolute inset-y-0 inset-e-0 w-24 bg-linear-to-r from-transparent to-background to-70% rtl:bg-linear-to-l"
              aria-hidden="true"
            />

            <button
              type="button"
              aria-label={labels.stripNext}
              onClick={() => strip.current?.scrollBy({ left: STRIP_STEP, behavior: "smooth" })}
              className="absolute inset-e-0 top-5.5 flex size-8 items-center justify-center rounded-full border border-border-strong bg-surface text-foreground-2 hover:text-foreground"
            >
              <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {visible.length === 0 && <p className="mt-8 text-foreground-3">{labels.empty}</p>}

      {visible.map((group) => (
        <section
          key={group.code}
          id={`region-${group.code}`}
          aria-label={group.name}
          className="mt-8 scroll-mt-6"
        >
          <div className="flex h-10 items-center gap-3 whitespace-nowrap">
            <h2 className="text-xl leading-7 font-semibold tracking-tight">{group.name}</h2>

            <span className="flex items-center gap-1.5 text-caption text-foreground-3">
              <FlagIcon className="size-3.5" aria-hidden="true" />
              {labels.countryCounts[String(group.count)]}
            </span>

            <span className="flex-1" />

            <Link
              href={`/regions/${group.code}`}
              className="inline-flex items-center gap-1 font-semibold text-accent"
            >
              {labels.regionPage}
              <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {group.shown.map((row) => (
              <Link
                key={row.key}
                href={`/pays/${row.key}`}
                className="flex h-16 items-center gap-2.5 rounded-lg border border-border bg-surface px-3 py-2.5 hover:border-border-strong hover:bg-subtle"
              >
                <Flag iso2={row.iso2} />

                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-semibold">{row.name}</span>

                    {has(row.key) && (
                      <span title={labels.inList} className="ms-auto flex">
                        <Star className="size-3.5 fill-accent text-accent" aria-hidden="true" />

                        <span className="sr-only">{labels.inList}</span>
                      </span>
                    )}
                  </span>

                  <span className="mt-0.5 block text-caption font-semibold whitespace-nowrap">
                    {row.regionRank === undefined ? (
                      <span className="text-foreground-3">-</span>
                    ) : (
                      <Rank value={row.rankText} />
                    )}

                    <span className="sr-only"> {labels.inGroup}</span>
                  </span>
                </span>
              </Link>
            ))}

            {group.hidden > 0 && (
              <Link
                href={group.href}
                className="flex h-16 flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-border-strong whitespace-nowrap text-foreground-2"
              >
                <span className="text-caption">{labels.others[String(group.hidden)]}</span>

                <b className="text-xs font-semibold text-accent">{labels.showAll}</b>
              </Link>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
