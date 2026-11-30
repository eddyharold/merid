"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { PointerEvent } from "react";

import { Rank } from "@/components/rank";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { CountryPeriod } from "@/lib/country-chart";
import type { KeyView } from "@/lib/country-view";
import { cn } from "@/lib/utils";

const PERCENT = 100;
const HIGH_MARK_WIDTH = 118;
const LOW_MARK_WIDTH = 112;
const TICK_LABEL_OFFSET = 34;

type Props = {
  item: KeyView;
  options: ReadonlyArray<Pick<KeyView, "id" | "name">>;
  countryName: string;
  trendLabels: TrendLabels;
  onSelect: (id: string) => void;
};

export function CountryChartCard({ item, options, countryName, trendLabels, onSelect }: Props) {
  const t = useTranslations("country.chart");
  const [requested, setRequested] = useState<CountryPeriod>("10");
  const [hovered, setHovered] = useState<number | undefined>();
  const chart = item.charts.find((view) => view.period === requested) ?? item.charts.at(-1);

  const select = (period: CountryPeriod) => {
    setRequested(period);
    setHovered(undefined);
  };

  const hover = (event: PointerEvent<SVGSVGElement>) => {
    if (!chart) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * chart.width;
    const nearest = chart.points.reduce(
      (best, point, index) =>
        Math.abs(point.x - x) < Math.abs((chart.points[best]?.x ?? 0) - x) ? index : best,
      0,
    );

    setHovered(nearest);
  };

  const percentX = (x: number) => `${(x / (chart?.width ?? 1)) * PERCENT}%`;
  const percentY = (y: number) => `${(y / (chart?.height ?? 1)) * PERCENT}%`;
  const point = chart && hovered !== undefined ? chart.points[hovered] : undefined;
  const previousKey = chart?.period === "5" ? "previous5" : "previous10";

  return (
    <article className="mb-6 flex flex-col rounded-lg border border-border bg-surface px-6 py-5">
      <div className="flex h-7 items-center justify-between gap-3">
        <h2 className="truncate text-base font-semibold leading-6">{item.name}</h2>

        <DropdownMenu>
          <DropdownMenuTrigger className="flex h-8 flex-none cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-border-strong bg-surface px-3 text-sm font-semibold hover:bg-subtle">
            {t("another")}
            <ChevronDown className="size-4" aria-hidden="true" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="max-h-80 w-72">
            {options.map((option) => (
              <DropdownMenuItem key={option.id} onSelect={() => onSelect(option.id)}>
                {option.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-3">
        <span className="font-mono text-metric font-semibold leading-11 tracking-tighter">
          {item.value.text}
          {item.value.unit && (
            <span className="ms-1 font-sans text-xl font-medium tracking-normal text-foreground-3">
              {item.value.unit}
            </span>
          )}
        </span>

        {chart?.change && <Trend change={chart.change} labels={trendLabels} />}

        <span className="flex items-center text-caption text-foreground-3">
          {chart && t("span", { years: chart.spanYears })}
          {chart?.ghostChange && (
            <>
              ,&nbsp;
              {t.rich("versus", {
                change: chart.ghostChange.text,
                previous: t(previousKey),
                value: (parts) => (
                  <b className="font-mono font-semibold text-foreground-2">{parts}</b>
                ),
              })}
            </>
          )}

          {item.rank !== undefined && (
            <>
              <span className="mx-2 inline-block h-3 w-px bg-border-strong" aria-hidden="true" />
              <Rank value={item.rank} className="font-semibold text-foreground" />
              &nbsp;{item.totalText}
            </>
          )}
        </span>
      </div>

      {chart && (
        <>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-2">
            <span className="flex items-center gap-1.5">
              <i className="inline-block h-0.5 w-3.5 bg-accent" aria-hidden="true" />
              {t("countryRange", { country: countryName, range: chart.range })}
            </span>

            {chart.ghostRange && (
              <span className="flex items-center gap-1.5">
                <i
                  className="inline-block h-0.5 w-3.5 border-t-2 border-dashed border-foreground-3"
                  aria-hidden="true"
                />
                {t("ghostRange", { previous: t(previousKey), range: chart.ghostRange })}
              </span>
            )}

            <span className="flex items-center gap-1.5">
              <svg className="size-3" viewBox="0 0 7 7" aria-hidden="true">
                <rect width="7" height="7" rx="1" className="fill-muted" />
                <path d="M0 7 7 0" className="stroke-border-strong" strokeWidth={1.5} />
              </svg>
              {t("noData")}
            </span>
          </div>

          <div className="relative mt-2">
            <svg
              viewBox={`0 0 ${chart.width} ${chart.height}`}
              className="block h-auto w-full"
              role="img"
              aria-label={chart.alt}
              onPointerMove={hover}
              onPointerLeave={() => setHovered(undefined)}
            >
              <defs>
                <linearGradient id="country-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--accent)" stopOpacity={0.22} />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
                </linearGradient>

                <pattern
                  id="country-hatch"
                  width="7"
                  height="7"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <line x1="0" y1="0" x2="0" y2="7" className="stroke-border-strong" />
                </pattern>
              </defs>

              {chart.ticks.map((tick) => (
                <g key={tick.label}>
                  <line
                    x1="0"
                    x2={chart.hatch.x + chart.hatch.width}
                    y1={tick.y}
                    y2={tick.y}
                    className="stroke-grid"
                    strokeDasharray="3 4"
                  />

                  <text
                    x={chart.width - TICK_LABEL_OFFSET}
                    y={tick.y + 4}
                    className="fill-foreground-3 font-mono text-micro"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              <rect
                x={chart.hatch.x}
                y={0}
                width={chart.hatch.width}
                height={chart.height - 24}
                fill="url(#country-hatch)"
              />

              {chart.ghost && (
                <path
                  d={chart.ghost}
                  className="fill-none stroke-foreground-3"
                  strokeWidth={1.75}
                  strokeDasharray="5 5"
                  strokeLinejoin="round"
                />
              )}

              <path d={chart.area} fill="url(#country-area)" />
              <path
                d={chart.line}
                className="fill-none stroke-accent"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {point && (
                <line
                  x1={point.x}
                  x2={point.x}
                  y1={0}
                  y2={chart.height - 24}
                  className="stroke-foreground-3"
                  strokeDasharray="2 3"
                />
              )}

              <circle
                cx={chart.low.x}
                cy={chart.low.y}
                r={4}
                className="fill-accent stroke-surface"
                strokeWidth={2}
              />
              <circle
                cx={chart.last.x}
                cy={chart.last.y}
                r={5}
                className="fill-accent stroke-surface"
                strokeWidth={2}
              />
              {point && (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={5}
                  className="fill-accent stroke-surface"
                  strokeWidth={2}
                />
              )}

              {chart.years.map((year) => (
                <text
                  key={year.label}
                  x={year.x}
                  y={chart.height - 6}
                  textAnchor="middle"
                  className="fill-foreground-3 font-mono text-micro"
                >
                  {year.label}
                </text>
              ))}
            </svg>

            <span
              className="pointer-events-none absolute flex h-5.5 -translate-x-full -translate-y-full items-center gap-1 whitespace-nowrap rounded-md border border-accent bg-surface px-2 text-micro font-semibold text-foreground-2"
              style={{
                left: percentX(Math.max(chart.high.x, HIGH_MARK_WIDTH)),
                top: percentY(chart.high.y - 8),
              }}
            >
              {t("high")}
              <b className="font-mono text-foreground">{chart.high.value}</b>
            </span>

            <span
              className="pointer-events-none absolute flex h-5.5 items-center gap-1 whitespace-nowrap rounded-md border border-border-strong bg-surface px-2 text-micro font-semibold text-foreground-2"
              style={{
                left: percentX(Math.min(chart.low.x + 10, chart.hatch.x - LOW_MARK_WIDTH)),
                top: percentY(chart.low.y + 8),
              }}
            >
              {t("low")}
              <b className="font-mono text-foreground">{chart.low.value}</b>
            </span>

            <span
              className="pointer-events-none absolute -translate-x-1/2 text-center font-mono text-micro text-foreground-3"
              style={{ left: percentX(chart.hatch.x + chart.hatch.width / 2), top: "38%" }}
            >
              {t("noData")}
            </span>

            {point && (
              <div
                className={cn(
                  "pointer-events-none absolute whitespace-nowrap rounded-md bg-foreground px-3 py-2 text-xs leading-4.5 text-background",
                  point.x > chart.width / 2 ? "-translate-x-full -ms-3" : "ms-3",
                )}
                style={{ left: percentX(point.x), top: percentY(point.y + 14) }}
              >
                <div className="mb-1 font-semibold">{point.year}</div>

                <div>
                  {countryName} <b className="font-mono font-semibold">{point.value}</b>
                </div>

                {point.ghostYear !== undefined && (
                  <div>
                    {point.ghostYear} <b className="font-mono font-semibold">{point.ghostValue}</b>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-foreground-3">
              {t("source", { year: chart.points.at(-1)?.year ?? "" })}
            </span>

            <div className="inline-flex gap-0.5" role="group" aria-label={t("periodLabel")}>
              {item.charts.map((view) => (
                <button
                  key={view.period}
                  type="button"
                  aria-pressed={view.period === chart.period}
                  onClick={() => select(view.period)}
                  className="flex h-7 cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
                >
                  {t(`periods.${view.period}`)}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </article>
  );
}
