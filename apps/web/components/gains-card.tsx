"use client";

import { useState } from "react";

import { Flag } from "@/components/flag";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Button } from "@/components/ui/button";
import type { GainView } from "@/lib/ranking-view";

type Period = "5" | "10";

type Props = {
  gains: Readonly<Record<Period, ReadonlyArray<GainView>>>;
  subtitles: Readonly<Record<Period, string>>;
  periodNames: Readonly<Record<Period, string>>;
  periodLabel: string;
  title: string;
  empty: string;
  trendLabels: TrendLabels;
};

const PERIODS: ReadonlyArray<Period> = ["5", "10"];

export function GainsCard({
  gains,
  subtitles,
  periodNames,
  periodLabel,
  title,
  empty,
  trendLabels,
}: Props) {
  const [period, setPeriod] = useState<Period>("5");
  const rows = gains[period];

  return (
    <article className="rounded-lg border border-border bg-surface p-5">
      <div className="flex h-7 items-center justify-between gap-3">
        <h2 className="text-base font-semibold">{title}</h2>

        <div className="inline-flex gap-0.5" role="group" aria-label={periodLabel}>
          {PERIODS.map((candidate) => (
            <Button
              key={candidate}
              variant="ghost"
              size="sm"
              aria-pressed={candidate === period}
              onClick={() => setPeriod(candidate)}
              className="font-semibold text-foreground-3 aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {periodNames[candidate]}
            </Button>
          ))}
        </div>
      </div>

      <p className="mt-1 text-xs text-foreground-3">{subtitles[period]}</p>

      {rows.length === 0 && <p className="mt-3 text-caption text-foreground-3">{empty}</p>}

      <ul className="mt-2">
        {rows.map((gain) => (
          <li
            key={gain.key}
            className="flex h-11 items-center gap-2.5 border-t border-border first:border-t-0"
          >
            <Flag iso2={gain.iso2} />
            <span className="min-w-0 flex-1 truncate text-caption font-semibold">{gain.name}</span>
            <Trend change={gain.change} labels={trendLabels} />
          </li>
        ))}
      </ul>
    </article>
  );
}
