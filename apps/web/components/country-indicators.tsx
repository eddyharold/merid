"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

import { Rank } from "@/components/rank";
import { Separator } from "@/components/separator";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import type { IndicatorRowView } from "@/lib/country-view";
import type { FormattedChange } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ThemeId } from "@merid/domain";

type Sort = "theme" | "rank";

type Group = {
  id: string;
  title: string;
  rows: ReadonlyArray<IndicatorRowView>;
  scored: boolean;
};

type Props = {
  rows: ReadonlyArray<IndicatorRowView>;
  themeIds: ReadonlyArray<ThemeId>;
  themeNames: Readonly<Record<ThemeId, string>>;
  trendLabels: TrendLabels;
};

const SORTS: ReadonlyArray<Sort> = ["theme", "rank"];
const THIRDS = [1 / 3, 2 / 3, 1] as const;
const THIRD_KEYS = ["first", "second", "last"] as const;
const rowGrid = "grid grid-cols-irow items-center gap-x-5";

export function CountryIndicators({ rows, themeIds, themeNames, trendLabels }: Props) {
  const t = useTranslations("country.list");
  const [sort, setSort] = useState<Sort>("theme");

  const ranked = rows.toSorted((left, right) => left.rankRatio - right.rankRatio);
  const groups: Group[] =
    sort === "theme"
      ? themeIds.map((id) => ({
          id,
          title: themeNames[id],
          rows: rows.filter((row) => row.themeId === id),
          scored: true,
        }))
      : [
          ...THIRD_KEYS.map((key, index) => ({
            id: key,
            title: t(`thirds.${key}`),
            rows: ranked.filter(
              (row) =>
                row.rankRatio <= (THIRDS[index] ?? 1) &&
                row.rankRatio > (THIRDS[index - 1] ?? Number.NEGATIVE_INFINITY),
            ),
            scored: false,
          })),
          {
            id: "unranked",
            title: t("thirds.unranked"),
            rows: ranked.filter((row) => !Number.isFinite(row.rankRatio)),
            scored: false,
          },
        ];

  const trend = (change: FormattedChange | undefined) =>
    change ? (
      <Trend change={change} labels={trendLabels} />
    ) : (
      <span className="text-foreground-3">N/A</span>
    );

  return (
    <article className="rounded-lg border border-border bg-surface px-5 pb-3">
      <div className="flex h-16 items-center justify-between gap-3">
        <h2 className="text-xl font-semibold leading-7 tracking-tight">{t("title")}</h2>

        <div className="inline-flex gap-0.5" role="group" aria-label={t("sortLabel")}>
          {SORTS.map((candidate) => (
            <button
              key={candidate}
              type="button"
              aria-pressed={candidate === sort}
              onClick={() => setSort(candidate)}
              className="flex h-7 cursor-pointer items-center whitespace-nowrap rounded-md px-2.5 text-xs font-semibold text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
            >
              {t(`sorts.${candidate}`)}
            </button>
          ))}
        </div>
      </div>

      {sort === "theme" && (
        <div className="flex h-10 items-center gap-1.5 whitespace-nowrap border-t border-border text-xs text-foreground-3">
          <Info className="size-3.5" aria-hidden="true" />
          {t("scoreNote")}
        </div>
      )}

      {rows.length === 0 && <p className="py-6 text-caption text-foreground-3">{t("empty")}</p>}

      {groups
        .filter((group) => group.rows.length > 0)
        .map((group) => {
          const scored = group.rows.filter((row) => row.isBetter !== undefined);
          const better = scored.filter((row) => row.isBetter).length;
          const aheads = group.rows.flatMap((row) => row.ahead ?? []);
          const average = aheads.length
            ? aheads.reduce((sum, value) => sum + value, 0) / aheads.length
            : undefined;

          return (
            <div key={group.id}>
              <div
                className={cn(
                  rowGrid,
                  "h-10 border-t border-border text-xs font-semibold text-foreground-3",
                )}
              >
                <span>{group.title}</span>
                <span className="text-end">{t("columns.value")}</span>
                <span className="text-end">{t("columns.rank")}</span>
                <span className="text-end">{t("columns.oneYear")}</span>
                <span className="text-end">{t("columns.fiveYears")}</span>
                <span className="text-end">{t("columns.tenYears")}</span>
              </div>

              {group.scored && scored.length > 0 && average !== undefined && (
                <div className="flex h-13 items-center gap-3 whitespace-nowrap border-t border-border bg-subtle px-4 text-caption">
                  <span className="inline-flex gap-1" aria-hidden="true">
                    {scored.map((row, index) => (
                      <i
                        key={row.id}
                        className={cn(
                          "size-2.5 rounded-full border",
                          index < better
                            ? "border-accent bg-accent"
                            : "border-border-strong bg-muted",
                        )}
                      />
                    ))}
                  </span>

                  <span>
                    {t.rich("score", {
                      better,
                      scored: scored.length,
                      n: (parts) => <b className="font-mono font-semibold">{parts}</b>,
                    })}
                  </span>

                  <Separator />

                  <span
                    className="h-1.5 w-18 overflow-hidden rounded-full bg-muted"
                    aria-hidden="true"
                  >
                    <span
                      className="block h-full rounded-full bg-accent"
                      style={{ width: `${average}%` }}
                    />
                  </span>

                  <span>
                    {t.rich("ahead", {
                      percent: Math.round(average),
                      n: (parts) => <b className="font-mono font-semibold">{parts}</b>,
                    })}
                  </span>
                </div>
              )}

              {group.rows.map((row) => (
                <div key={row.id} className={cn(rowGrid, "h-18 border-t border-border")}>
                  <Link href={row.href} className="block min-w-0 hover:underline">
                    <span className="block truncate font-semibold">{row.name}</span>

                    <span className="mt-1 block truncate text-xs font-medium text-foreground-3">
                      {row.yearText}
                      {row.isStale && (
                        <>
                          <Separator />
                          {t("stale")}
                        </>
                      )}
                    </span>
                  </Link>

                  <span className="text-end">
                    <span className="font-mono font-semibold tabular-nums">{row.value.text}</span>
                    {row.value.unit && (
                      <span className="ms-1 text-xs font-medium text-foreground-3">
                        {row.value.unit}
                      </span>
                    )}
                  </span>

                  <span className="text-end">
                    {row.rank !== undefined && (
                      <Rank
                        value={row.rank}
                        className={
                          sort === "rank" ? "font-bold text-foreground" : "text-foreground-2"
                        }
                      />
                    )}
                  </span>

                  <span className="justify-self-end">{trend(row.change1y)}</span>
                  <span className="justify-self-end">{trend(row.change5y)}</span>
                  <span className="justify-self-end">{trend(row.change10y)}</span>
                </div>
              ))}
            </div>
          );
        })}
    </article>
  );
}
