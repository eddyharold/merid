"use client";

import { useState } from "react";

import { FeaturedChart } from "@/components/featured-chart";
import { Rank } from "@/components/rank";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { KeyView } from "@/lib/country-view";
import type { ChartPeriod } from "@/lib/home-view";

type Props = {
  items: ReadonlyArray<KeyView>;
  trendLabels: TrendLabels;
  labels: {
    keyLabel: string;
    periodLabel: string;
    periodNames: Readonly<Record<ChartPeriod, string>>;
    comparison: string;
    source: string;
  };
};

export function CountryOverview({ items, trendLabels, labels }: Props) {
  const [selectedId, setSelectedId] = useState(items[0]?.id);
  const selected = items.find((item) => item.id === selectedId) ?? items[0];
  if (!selected) return null;

  return (
    <>
      <Tabs value={selected.id} onValueChange={setSelectedId} className="mt-5">
        <TabsList
          aria-label={labels.keyLabel}
          className="grid data-[size=default]:h-auto w-full grid-cols-2 gap-0 rounded-lg border border-border bg-surface p-0 lg:grid-cols-4"
        >
          {items.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="h-auto flex-col items-start justify-start gap-1 rounded-none p-4 text-start data-[state=active]:bg-subtle data-[state=active]:shadow-none"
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

      <article className="mt-4 rounded-lg border border-border bg-surface p-4 md:p-6">
        <h2 className="text-base font-semibold leading-6">{selected.name}</h2>

        <div className="mt-2 flex flex-wrap items-baseline gap-3">
          <span className="font-mono text-display font-semibold leading-9 tracking-tight tabular-nums">
            {selected.value.text}
            {selected.value.unit && (
              <span className="ms-1 font-sans text-base font-medium tracking-normal text-foreground-3">
                {selected.value.unit}
              </span>
            )}
          </span>

          {selected.change && <Trend change={selected.change} labels={trendLabels} />}

          <span className="flex items-center gap-2 text-caption text-foreground-3">
            {selected.yearText}
            {selected.rank !== undefined && (
              <>
                <Rank value={selected.rank} className="font-semibold text-foreground" />
                {selected.totalText}
              </>
            )}
          </span>
        </div>

        <FeaturedChart
          key={selected.id}
          charts={selected.charts}
          periodLabel={labels.periodLabel}
          periodNames={labels.periodNames}
        />

        <h3 className="mt-5 text-caption font-semibold">{labels.comparison}</h3>

        <ul className="mt-2 flex flex-col">
          {selected.comparison.map((row) => (
            <li key={row.label} className="grid h-9 grid-cols-compare items-center gap-3">
              <span
                className={`truncate text-caption ${row.isCountry ? "font-semibold" : "text-foreground-2"}`}
              >
                {row.label}
              </span>

              <span className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                <span
                  className={`block h-full rounded-full ${row.isCountry ? "bg-accent" : "bg-border-strong"}`}
                  style={{ width: `${row.percent}%` }}
                />
              </span>

              <span className="text-end font-mono text-caption font-semibold">{row.value}</span>
            </li>
          ))}
        </ul>

        <p className="mt-3 text-xs font-medium text-foreground-3">{labels.source}</p>
      </article>
    </>
  );
}
