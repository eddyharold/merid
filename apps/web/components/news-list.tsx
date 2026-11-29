"use client";

import { useState } from "react";

import { Flag } from "@/components/flag";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";

export type NewsRowView = {
  id: string;
  type: string;
  badge: string;
  text: string;
  date: string;
  iso2: string | undefined;
  countryCode: string | undefined;
  countryName: string | undefined;
};

type Props = {
  rows: ReadonlyArray<NewsRowView>;
  types: ReadonlyArray<string>;
  typeNames: Readonly<Record<string, string>>;
  pageSize: number;
  labels: {
    filterLabel: string;
    all: string;
    empty: string;
    showMore: string;
  };
};

const ALL = "all";

export function NewsList({ rows, types, typeNames, pageSize, labels }: Props) {
  const [type, setType] = useState(ALL);
  const [limit, setLimit] = useState(pageSize);

  const filtered = type === ALL ? rows : rows.filter((row) => row.type === type);
  const visible = filtered.slice(0, limit);

  return (
    <>
      <Tabs
        value={type}
        onValueChange={(value) => {
          setType(value);
          setLimit(pageSize);
        }}
        className="overflow-x-auto"
      >
        <TabsList aria-label={labels.filterLabel}>
          <TabsTrigger value={ALL} className="font-semibold">
            {labels.all}
          </TabsTrigger>

          {types.map((candidate) => (
            <TabsTrigger key={candidate} value={candidate} className="font-semibold">
              {typeNames[candidate]}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {visible.length === 0 && <p className="mt-6 text-foreground-3">{labels.empty}</p>}

      <ul className="mt-4 rounded-lg border border-border bg-surface">
        {visible.map((row) => (
          <li
            key={row.id}
            className="flex gap-3 border-t border-border p-4 first:border-t-0 md:items-center"
          >
            {row.countryCode ? (
              <Flag iso2={row.iso2} className="mt-0.5 md:mt-0" />
            ) : (
              <span className="w-6" />
            )}

            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-xs text-foreground-3">
                <span className="rounded-sm bg-muted px-1.5 py-0.5 text-micro font-semibold uppercase tracking-wider text-foreground-2">
                  {row.badge}
                </span>

                {row.countryCode && (
                  <Link
                    href={`/pays/${row.countryCode}`}
                    className="font-semibold text-foreground hover:underline"
                  >
                    {row.countryName}
                  </Link>
                )}

                <span>{row.date}</span>
              </p>

              <p className="mt-1 text-caption">{row.text}</p>
            </div>
          </li>
        ))}
      </ul>

      {filtered.length > limit && (
        <div className="mt-4 flex justify-center">
          <Button variant="outline" onClick={() => setLimit(limit + pageSize)} className="px-4">
            {labels.showMore}
          </Button>
        </div>
      )}
    </>
  );
}
