"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { ReactNode } from "react";

import { CountryChartCard } from "@/components/country-chart-card";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Rank } from "@/components/rank";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { KeyView } from "@/lib/country-view";

const PERCENT = 100;

type Props = {
  items: ReadonlyArray<KeyView>;
  countryName: string;
  trendLabels: TrendLabels;
  header: ReactNode;
  list: ReactNode;
  rail: ReactNode;
};

export function CountryOverview({ items, countryName, trendLabels, header, list, rail }: Props) {
  const t = useTranslations("country");
  const [selectedId, setSelectedId] = useState(items[0]?.id);
  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  if (!selected) return null;

  const strip = items.filter((item) => item.inStrip);
  const ahead =
    selected.rank !== undefined && selected.total
      ? ((selected.total - selected.rank) / selected.total) * PERCENT
      : undefined;
  const peak = Math.max(...selected.comparison.map((row) => row.percent), 1);

  return (
    <div className="grid items-start gap-x-8 lg:grid-cols-country">
      <div className="min-w-0">
        {header}

        <Tabs value={selected.id} onValueChange={setSelectedId} className="mb-6 gap-0">
          <TabsList
            aria-label={t("keyLabel")}
            className="grid w-full grid-cols-2 gap-0 rounded-none border-y border-border bg-transparent p-0 data-[size=default]:h-auto lg:grid-cols-4 lg:data-[size=default]:h-22"
          >
            {strip.map((item) => (
              <TabsTrigger
                key={item.id}
                value={item.id}
                className="relative h-auto flex-col items-start justify-start gap-1 rounded-none border-0 border-s border-border px-4 py-3.5 text-start first:border-s-0 first:ps-0 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 data-[state=active]:bg-subtle data-[state=active]:shadow-none data-[state=active]:after:bg-accent"
              >
                <span className="text-xs font-medium text-foreground-3">{item.name}</span>

                <span className="flex items-center gap-2">
                  <span className="font-mono text-xl font-semibold leading-7 text-foreground">
                    {item.value.text}
                    {item.value.unit && (
                      <span className="ms-1 font-sans text-caption font-medium text-foreground-3">
                        {item.value.unit}
                      </span>
                    )}
                  </span>

                  {item.change && <Trend change={item.change} labels={trendLabels} />}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <CountryChartCard
          key={selected.id}
          item={selected}
          options={items}
          countryName={countryName}
          trendLabels={trendLabels}
          onSelect={setSelectedId}
        />

        {list}
      </div>

      <aside className="flex flex-col gap-4 lg:pt-6">
        <article className="rounded-lg border border-border bg-surface p-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold">
              {t("position.title", { country: countryName })}
            </h2>
            <span className="truncate text-xs font-medium text-foreground-3">{selected.name}</span>
          </div>

          {selected.rank !== undefined && (
            <>
              <div className="mt-3 flex items-baseline gap-2">
                <Rank
                  value={selected.rank}
                  className="text-3xl font-semibold leading-8 tracking-tight"
                />
                <span className="text-caption text-foreground-3">{selected.totalText}</span>
              </div>

              {ahead !== undefined && (
                <>
                  <span
                    className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${ahead}%` }}
                    />
                  </span>

                  <p className="mt-1.5 text-xs font-medium text-foreground-3">
                    {t("position.ahead", { percent: Math.round(ahead) })}
                  </p>
                </>
              )}
            </>
          )}

          <ul className="mt-3.5 flex flex-col">
            {selected.comparison.map((row) => (
              <li key={row.label} className="grid h-8 grid-cols-gbar items-center gap-x-2.5">
                <span
                  className={`truncate text-caption ${row.isCountry ? "font-semibold" : "font-normal"}`}
                >
                  {row.label}
                </span>

                <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                  <span
                    className={`block h-full rounded-full ${row.isCountry ? "bg-accent" : "bg-foreground-3"}`}
                    style={{ width: `${(row.percent / peak) * PERCENT}%` }}
                  />
                </span>

                <span className="text-end font-mono text-caption font-semibold">{row.value}</span>
              </li>
            ))}
          </ul>
        </article>

        {rail}
      </aside>
    </div>
  );
}
