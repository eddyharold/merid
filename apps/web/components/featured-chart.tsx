"use client";

import { useState } from "react";

import type { ChartPeriod, ChartView } from "@/lib/home-view";

type Props = {
  charts: ReadonlyArray<ChartView>;
  periodLabel: string;
  periodNames: Readonly<Record<ChartPeriod, string>>;
  source?: string;
};

export function FeaturedChart({ charts, periodLabel, periodNames, source }: Props) {
  const [selected, setSelected] = useState<ChartPeriod | undefined>(charts.at(-1)?.period);
  const chart = charts.find((candidate) => candidate.period === selected) ?? charts[0];
  if (!chart) return null;

  const { geometry } = chart;

  return (
    <>
      <svg
        viewBox={`0 0 ${geometry.width} ${geometry.height}`}
        className="mt-3 block h-auto w-full"
        role="img"
        aria-label={chart.alt}
      >
        <defs>
          <linearGradient id="featured-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity={0.22} />
            <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
          </linearGradient>
        </defs>

        {geometry.ticks.map((tick) => (
          <g key={tick.label}>
            <line
              x1="0"
              x2={geometry.width - 48}
              y1={tick.y}
              y2={tick.y}
              className="stroke-grid"
              strokeDasharray="3 4"
            />

            <text
              x={geometry.width - 40}
              y={tick.y + 4}
              className="fill-foreground-3 font-mono text-micro"
            >
              {tick.label}
            </text>
          </g>
        ))}

        <path d={geometry.area} fill="url(#featured-area)" />
        <path
          d={geometry.line}
          className="fill-none stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        <circle
          cx={geometry.last.x}
          cy={geometry.last.y}
          r={4}
          className="fill-accent stroke-surface"
          strokeWidth={2}
        />

        {geometry.years.map((year, index) => (
          <text
            key={year.label}
            x={year.x}
            y={geometry.height - 6}
            textAnchor={
              index === 0 ? "start" : index === geometry.years.length - 1 ? "end" : "middle"
            }
            className="fill-foreground-3 font-mono text-micro"
          >
            {year.label}
          </text>
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-foreground-3">{source}</p>

        <div className="inline-flex gap-0.5" role="group" aria-label={periodLabel}>
          {charts.map((candidate) => (
            <button
              key={candidate.period}
              type="button"
              aria-pressed={candidate.period === chart.period}
              onClick={() => setSelected(candidate.period)}
              className="flex h-7 cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {periodNames[candidate.period]}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
