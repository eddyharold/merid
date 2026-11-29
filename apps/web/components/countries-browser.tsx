"use client";

import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";

import { CountriesGrid } from "@/components/countries-grid";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type { CountryRowView } from "@/lib/countries-view";

type Group = {
  code: string;
  name: string;
  total: number;
  href: string;
  rows: ReadonlyArray<CountryRowView>;
};

type Props = {
  groups: ReadonlyArray<Group>;
  previewRows: number;
  gridLabels: Parameters<typeof CountriesGrid>[0]["labels"];
  labels: {
    searchLabel: string;
    searchPlaceholder: string;
    empty: string;
    countryCounts: Readonly<Record<string, string>>;
    viewAll: Readonly<Record<string, string>>;
  };
};

export function CountriesBrowser({ groups, previewRows, gridLabels, labels }: Props) {
  const [query, setQuery] = useState("");

  const normalized = query.trim().toLowerCase();
  const visible = groups
    .map((group) => ({
      ...group,
      shown:
        normalized === ""
          ? group.rows.slice(0, previewRows)
          : group.rows.filter((row) => row.name.toLowerCase().includes(normalized)),
    }))
    .filter((group) => group.shown.length > 0);

  return (
    <>
      <label className="relative block w-full text-foreground-3 md:w-90">
        <Search
          className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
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

      {visible.length === 0 && <p className="mt-8 text-foreground-3">{labels.empty}</p>}

      {visible.map((group) => (
        <section key={group.code} className="mt-8">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-xl font-semibold leading-7 tracking-tight">
              <Link href={`/regions/${group.code}`} className="hover:underline">
                {group.name}
              </Link>

              <span className="ms-3 text-caption font-normal text-foreground-3">
                {labels.countryCounts[String(group.total)]}
              </span>
            </h2>

            {normalized === "" && group.total > previewRows && (
              <Link
                href={group.href}
                className="inline-flex items-center gap-1 text-caption font-semibold text-accent"
              >
                {labels.viewAll[String(group.total)]}
                <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
              </Link>
            )}
          </div>

          <CountriesGrid rows={group.shown} scope="region" showRegion={false} labels={gridLabels} />
        </section>
      ))}
    </>
  );
}
