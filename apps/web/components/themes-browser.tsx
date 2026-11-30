"use client";

import { ChevronRight, Search } from "lucide-react";
import { useState } from "react";

import { Separator } from "@/components/separator";
import { Sparkline } from "@/components/sparkline";
import { ThemeIcon } from "@/components/theme-icon";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import type { SparklineGeometry } from "@/lib/chart";
import type { FormattedChange } from "@/lib/format";
import type { ThemeId } from "@merid/domain";

type Order = "site" | "news" | "alpha";

export type ThemeCardView = {
  id: ThemeId;
  name: string;
  indicatorCount: string;
  description: string;
  indicators: ReadonlyArray<string>;
  newsCount: number;
  newsText: string;
  keyLabel: string;
  keyValue: string;
  change: FormattedChange | undefined;
  sparkline: SparklineGeometry | undefined;
  sparkAlt: string;
  searchText: string;
};

type Props = {
  themes: ReadonlyArray<ThemeCardView>;
  trendLabels: TrendLabels;
  orderNames: Readonly<Record<Order, string>>;
  shownTexts: Readonly<Record<string, string>>;
  summary: ReadonlyArray<string>;
  keyFigureNote: string;
  viewTheme: string;
  labels: {
    searchLabel: string;
    searchPlaceholder: string;
    withNews: string;
    orderLabel: string;
    empty: string;
  };
  locale: string;
};

const ORDERS: ReadonlyArray<Order> = ["site", "news", "alpha"];

export function ThemesBrowser({
  themes,
  trendLabels,
  orderNames,
  shownTexts,
  summary,
  keyFigureNote,
  viewTheme,
  labels,
  locale,
}: Props) {
  const [query, setQuery] = useState("");
  const [onlyNews, setOnlyNews] = useState(false);
  const [order, setOrder] = useState<Order>("site");

  const normalizedQuery = query.trim().toLowerCase();
  const visible = themes
    .filter(
      (theme) =>
        (!onlyNews || theme.newsCount > 0) &&
        (normalizedQuery === "" || theme.searchText.includes(normalizedQuery)),
    )
    .toSorted((a, b) => {
      if (order === "news") return b.newsCount - a.newsCount;
      if (order === "alpha") return a.name.localeCompare(b.name, locale);

      return 0;
    });

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface p-4">
        <label className="relative w-full flex-none text-foreground-3 md:w-90">
          <Search
            className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2"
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

        <button
          type="button"
          role="switch"
          aria-checked={onlyNews}
          onClick={() => setOnlyNews((current) => !current)}
          className="flex h-9 flex-none cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg border border-border px-3 font-semibold"
        >
          <span
            className="relative h-5 w-9 flex-none rounded-full border border-border-strong bg-muted transition-colors in-aria-checked:border-accent in-aria-checked:bg-accent"
            aria-hidden="true"
          >
            <span className="absolute inset-s-0.5 top-0.5 size-3.5 rounded-full bg-surface shadow-sm transition-all in-aria-checked:inset-s-4.5" />
          </span>

          {labels.withNews}
        </button>

        <div
          className="inline-flex h-9 flex-none items-center gap-0.5 rounded-lg border border-border p-1.25"
          role="group"
          aria-label={labels.orderLabel}
        >
          {ORDERS.map((candidate) => (
            <Button
              key={candidate}
              variant="ghost"
              size="sm"
              aria-pressed={candidate === order}
              onClick={() => setOrder(candidate)}
              className="font-semibold text-foreground-3 aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {orderNames[candidate]}
            </Button>
          ))}
        </div>

        <span
          className="ms-auto whitespace-nowrap text-caption text-foreground-3"
          aria-live="polite"
        >
          {shownTexts[String(visible.length)]}
        </span>
      </div>

      <div className="mb-2 flex min-h-6 flex-wrap items-center justify-between gap-2 whitespace-nowrap">
        <span className="text-caption">
          {summary.map((part, index) => (
            <span key={part}>
              {index > 0 && <Separator />}
              {part}
            </span>
          ))}
        </span>

        <span className="text-xs font-medium text-foreground-3">{keyFigureNote}</span>
      </div>

      {visible.length === 0 && (
        <p className="py-16 text-center text-foreground-3">{labels.empty}</p>
      )}

      <ul className="grid gap-4 lg:grid-cols-2">
        {visible.map((theme) => (
          <li key={theme.id}>
            <article className="grid h-full gap-6 rounded-lg border border-border bg-surface p-5 sm:grid-cols-[minmax(0,1fr)_13.75rem]">
              <div className="min-w-0">
                <div className="flex h-10 items-center gap-3">
                  <span className="text-foreground-2">
                    <ThemeIcon themeId={theme.id} className="size-5" />
                  </span>

                  <div className="min-w-0">
                    <h2 className="text-base font-semibold leading-6">{theme.name}</h2>
                    <span className="text-xs font-medium text-foreground-3">
                      {theme.indicatorCount}
                    </span>
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 min-h-11 text-caption text-foreground-2">
                  {theme.description}
                </p>

                <div className="mt-3 flex max-h-15 flex-wrap content-start gap-2 overflow-hidden">
                  {theme.indicators.map((name) => (
                    <span
                      key={name}
                      className="inline-flex h-6.5 items-center whitespace-nowrap rounded-full border border-border px-2.5 text-xs font-semibold text-foreground-2"
                    >
                      {name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex min-w-0 flex-col border-border sm:border-s sm:ps-5">
                <span
                  className={`flex h-4.5 items-center gap-1.5 whitespace-nowrap text-xs font-semibold ${theme.newsCount > 0 ? "text-new" : "text-foreground-3"}`}
                >
                  <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
                  {theme.newsText}
                </span>

                <span className="mt-2.5 truncate text-xs font-medium text-foreground-3">
                  {theme.keyLabel}
                </span>

                <div className="flex h-8 items-baseline gap-2 whitespace-nowrap">
                  <span className="font-mono text-2xl font-semibold leading-8 tracking-tight">
                    {theme.keyValue}
                  </span>

                  {theme.change && <Trend change={theme.change} labels={trendLabels} />}
                </div>

                {theme.sparkline && (
                  <Sparkline
                    className="mt-2 block h-10 w-40"
                    geometry={theme.sparkline}
                    tone={theme.change?.tone ?? "flat"}
                    label={theme.sparkAlt}
                  />
                )}

                <Link
                  href={`/themes/${theme.id}`}
                  className="mt-auto inline-flex items-center gap-1 pt-2 text-caption font-semibold text-accent"
                >
                  {viewTheme}
                  <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden="true" />
                </Link>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </>
  );
}
