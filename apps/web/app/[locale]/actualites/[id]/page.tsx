import { ChevronDown, Info } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { Countdown } from "@/components/countdown";
import { Flag } from "@/components/flag";
import { NewsHeader } from "@/components/news-header";
import { PageShell } from "@/components/page-shell";
import { Trend } from "@/components/trend";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadNewsFeed } from "@/lib/container";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildTrendLabels, buildUnitLabels } from "@/lib/labels";
import { buildNewsCards } from "@/lib/news-cards";
import { buildNewsChart, loadNewsDetail } from "@/lib/news-detail";
import { describeNews } from "@/lib/news-view";
import { cn } from "@/lib/utils";

type Params = { locale: string; id: string };

const CHART = { width: 888, height: 300, plotWidth: 828 } as const;
const AXIS_LABEL_X = 842;
const YEAR_LABEL_Y = 282;
const RANK_WINDOW = 2;
const TOP_ROWS = 3;
const MONDAY = 1;
const DAYS_PER_WEEK = 7;
const NEXT_RUN_HOUR_UTC = 6;

function nextRun(generatedAt: string): string {
  const date = new Date(generatedAt);
  const daysAhead = ((MONDAY - date.getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK) + 1;
  date.setUTCDate(date.getUTCDate() + daysAhead);
  date.setUTCHours(NEXT_RUN_HOUR_UTC, 0, 0, 0);

  return date.toISOString();
}

export async function generateStaticParams() {
  const feed = await loadNewsFeed();

  return routing.locales.flatMap((locale) =>
    (feed?.items ?? []).map((entry) => ({ locale, id: entry.item.id })),
  );
}

export default async function NewsItemPage({ params }: { params: Promise<Params> }) {
  const { locale, id } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, detail] = await Promise.all([getTranslations(), loadNewsDetail(id)]);
  if (!detail) notFound();

  const { entry, indicator, own, ranking, feed } = detail;
  const { item } = entry;
  const unitLabels = buildUnitLabels(t);
  const trendLabels = buildTrendLabels(t);
  const countryName = buildCountryNamer(locale);
  const format = (value: number) =>
    joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels));
  const [card] = await buildNewsCards(t, locale, { generatedAt: feed.generatedAt, items: [entry] });
  const relatedCards = await buildNewsCards(t, locale, {
    generatedAt: feed.generatedAt,
    items: detail.related,
  });
  if (!card) notFound();

  const indicatorName = t(`indicators.${toMessageKey(indicator.id)}`);
  const country = entry.country && {
    code: entry.country.code,
    iso2: entry.country.iso2,
    name: countryName(entry.country.iso2, entry.country.name),
  };
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date(item.createdAt),
  );
  const { text } = describeNews(t, locale, unitLabels, entry);
  const chart = own ? buildNewsChart(own.series, own.groups.world, locale, CHART) : undefined;
  const ordinal = (n: number) => t("newsCard.ordinal", { n });
  const places = typeof item.params.places === "number" ? item.params.places : 0;
  const rank = typeof item.params.rank === "number" ? item.params.rank : own?.rank;
  const isUp = item.params.direction !== "down";
  const previousRank = rank === undefined ? undefined : isUp ? rank + places : rank - places;
  const oldValue = typeof item.params.oldValue === "number" ? item.params.oldValue : undefined;
  const newValue = typeof item.params.newValue === "number" ? item.params.newValue : undefined;
  const change =
    own?.change1y &&
    formatChange(own.change1y, indicator.direction, indicator.unit, locale, t("trend.points"));

  const rows = ranking?.rows ?? [];
  const ownIndex = rows.findIndex((row) => row.country.code === item.areaCode);
  const shown = rows.filter(
    (_, index) => index < TOP_ROWS || (ownIndex >= 0 && Math.abs(index - ownIndex) <= RANK_WINDOW),
  );
  const figureClass = "font-mono text-3xl leading-8 font-semibold tracking-tight";

  return (
    <PageShell locale={locale}>
      <section className="pt-6">
        <div className={cn(wrapClass, "grid grid-cols-1 gap-x-8 lg:grid-cols-aside")}>
          <NewsHeader
            id={item.id}
            themeId={indicator.themeId}
            theme={card.theme}
            country={country}
            title={card.title}
            sub={`${indicatorName}, ${item.year}`}
            date={date}
            shareActive={false}
            labels={{
              news: t("newsPage.title"),
              share: t("newsCard.share"),
              copyLink: t("newsItem.copyLink"),
              copied: t("newsItem.copied"),
              follow: t("countries.watchAdd"),
              unfollow: t("countries.watchRemove"),
              countryPage: t("newsItem.countryPage", { country: country?.name ?? "" }),
            }}
          />

          <div className="min-w-0">
            <div className="flex h-16 items-end gap-5">
              {item.type === "revision" && oldValue !== undefined && newValue !== undefined ? (
                <>
                  <div>
                    <div className="text-xs font-semibold text-foreground-3">
                      {t("newsItem.published")}
                    </div>

                    <div className={`${figureClass} text-foreground-3 line-through decoration-2`}>
                      {format(oldValue)}
                    </div>
                  </div>

                  <span className="h-11 w-px flex-none bg-border-strong" />

                  <div>
                    <div className="text-xs font-semibold text-foreground-2">
                      {t("newsItem.revised")}
                    </div>

                    <div className={figureClass}>
                      {format(newValue)}{" "}
                      <span className="font-sans text-caption font-medium text-foreground-3">
                        {t("newsItem.forYear", { year: item.year })}
                      </span>
                    </div>
                  </div>
                </>
              ) : item.type === "rank_change" &&
                rank !== undefined &&
                previousRank !== undefined ? (
                <>
                  <div>
                    <div className="text-xs font-semibold text-foreground-3">
                      {t("newsItem.previousRank")}
                    </div>

                    <div className={`${figureClass} text-foreground-3`}>
                      {ordinal(previousRank)}
                    </div>
                  </div>

                  <span className="h-11 w-px flex-none bg-border-strong" />

                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                      {t("newsItem.currentRank")}
                      <span className={cn("font-mono", isUp ? "text-fav" : "text-unfav")}>
                        {isUp ? "↑" : "↓"} {t("newsItem.places", { count: places })}
                        <span className="sr-only">
                          {" "}
                          {isUp ? trendLabels.fav : trendLabels.unfav}
                        </span>
                      </span>
                    </div>

                    <div className={`${figureClass} text-accent`}>
                      {ordinal(rank)}{" "}
                      <span className="font-sans text-caption font-medium text-foreground-3">
                        {t("newsItem.outOf", {
                          total: Number(item.params.total ?? own?.rankTotal ?? 0),
                        })}
                      </span>
                    </div>
                  </div>
                </>
              ) : own ? (
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                    {t("newsCard.value", { year: own.year })}
                    {change && <Trend change={change} labels={trendLabels} />}
                  </div>

                  <div className={`${figureClass} text-accent`}>{format(own.value)}</div>
                </div>
              ) : null}

              <div className="ms-auto">
                <Countdown
                  target={nextRun(feed.generatedAt)}
                  label={t("newsItem.nextUpdate")}
                  units={{
                    days: t("newsItem.days"),
                    hours: t("newsItem.hours"),
                    minutes: t("newsItem.minutes"),
                  }}
                />
              </div>
            </div>

            {chart && own && (
              <div className="relative mt-4">
                <svg
                  viewBox={`0 0 ${chart.width} ${chart.height}`}
                  className="block h-auto w-full"
                  role="img"
                  aria-label={t("newsItem.chartAlt", {
                    indicator: indicatorName,
                    from: own.series[0]?.[0] ?? own.year,
                    to: own.year,
                  })}
                >
                  <defs>
                    <linearGradient id="news-area" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0" stopColor="var(--accent)" stopOpacity={0.22} />
                      <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  {chart.ticks.map((tick) => (
                    <line
                      key={tick.label}
                      x1="0"
                      x2={chart.plotWidth}
                      y1={tick.y}
                      y2={tick.y}
                      className="stroke-grid"
                      strokeDasharray="3 4"
                    />
                  ))}

                  {chart.targetY !== undefined && (
                    <line
                      x1="0"
                      x2={chart.plotWidth}
                      y1={chart.targetY}
                      y2={chart.targetY}
                      className="stroke-foreground-3"
                      strokeDasharray="5 5"
                    />
                  )}

                  <path d={chart.area} fill="url(#news-area)" />
                  <path
                    d={chart.line}
                    className="fill-none stroke-accent"
                    strokeWidth={2}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />

                  <circle
                    cx={chart.end.x}
                    cy={chart.end.y}
                    r={9}
                    className="fill-accent opacity-20"
                  />

                  <circle
                    cx={chart.end.x}
                    cy={chart.end.y}
                    r={4.5}
                    className="fill-accent stroke-surface"
                    strokeWidth={2}
                  />

                  <line
                    x1={chart.end.x}
                    x2={chart.plotWidth}
                    y1={chart.end.y}
                    y2={chart.end.y}
                    className="stroke-accent"
                    strokeDasharray="5 5"
                  />
                </svg>

                {chart.ticks.map((tick) => (
                  <span
                    key={tick.label}
                    className="pointer-events-none absolute -translate-y-3/4 font-mono text-micro leading-4 whitespace-nowrap text-foreground-3"
                    style={{
                      left: `${(AXIS_LABEL_X / chart.width) * 100}%`,
                      top: `${(tick.y / chart.height) * 100}%`,
                    }}
                  >
                    {tick.label}
                  </span>
                ))}

                {chart.years.map((year) => (
                  <span
                    key={year.label}
                    className="pointer-events-none absolute -translate-x-1/2 font-mono text-micro leading-4 whitespace-nowrap text-foreground-3"
                    style={{
                      left: `${(year.x / chart.width) * 100}%`,
                      top: `${(YEAR_LABEL_Y / chart.height) * 100}%`,
                    }}
                  >
                    {year.label}
                  </span>
                ))}

                {chart.targetY !== undefined && own.groups.world !== undefined && (
                  <span
                    className="absolute inline-flex h-5.5 -translate-y-1/2 items-center rounded-md border border-border-strong bg-muted px-2 text-micro font-bold"
                    style={{ right: "7%", top: `${(chart.targetY / chart.height) * 100}%` }}
                  >
                    {t("newsItem.world", { value: format(own.groups.world) })}
                  </span>
                )}

                <span className="absolute start-0 bottom-7.5 inline-flex h-5 items-center rounded-sm bg-muted px-1.5 text-micro font-semibold text-foreground-2">
                  {t("newsItem.source")}
                </span>
              </div>
            )}

            <details className="group mt-6 overflow-hidden rounded-lg border border-border bg-surface">
              <summary className="flex h-18 cursor-pointer list-none items-center gap-2 px-4">
                <span className="text-base font-semibold">{t("newsItem.fullRanking")}</span>
                <Info className="size-4 text-foreground-3" aria-hidden="true" />
                <span className="flex-1" />
                <span className="font-mono text-foreground-2">{ranking?.countryCount ?? 0}</span>

                <ChevronDown
                  className="size-4 transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>

              <div className="flex h-9 items-center gap-3 border-t border-border bg-subtle px-4 text-xs font-semibold text-foreground-3">
                <span className="w-18">{t("newsItem.rank")}</span>
                <span className="flex-1">{t("newsItem.country")}</span>

                <span className="w-30 text-end">
                  {t("newsItem.valueYear", { year: ranking?.year ?? item.year })}
                </span>

                <span className="w-24 text-end">{t("newsItem.oneYear")}</span>
              </div>

              {shown.map((row) => {
                const rowChange =
                  row.change1y &&
                  formatChange(
                    row.change1y,
                    indicator.direction,
                    indicator.unit,
                    locale,
                    t("trend.points"),
                  );

                return (
                  <div
                    key={row.country.code}
                    className={cn(
                      "flex h-11 items-center gap-3 border-t border-border px-4",
                      row.country.code === item.areaCode && "bg-accent-soft",
                    )}
                  >
                    <span className="w-18 font-mono text-foreground-3">{ordinal(row.rank)}</span>

                    <span className="flex min-w-0 flex-1 items-center gap-2.5 font-semibold">
                      <Flag iso2={row.country.iso2} className="w-5" />
                      <span className="truncate">
                        {countryName(row.country.iso2, row.country.name)}
                      </span>
                    </span>

                    <span className="w-30 text-end font-mono font-semibold">
                      {format(row.value)}
                    </span>

                    <span className="flex w-24 justify-end">
                      {rowChange && <Trend change={rowChange} labels={trendLabels} />}
                    </span>
                  </div>
                );
              })}

              <div className="flex h-12 items-center justify-between border-t border-border px-4">
                <Link
                  href={`/classements/${indicator.id}`}
                  className="text-caption font-semibold text-accent"
                >
                  {t("newsItem.showAll", { count: ranking?.countryCount ?? 0 })}
                </Link>

                <span className="text-xs text-foreground-3">{t("newsItem.rankingNote")}</span>
              </div>
            </details>

            <Tabs defaultValue="method" className="mt-8 gap-3">
              <TabsList className="h-auto gap-4 bg-transparent p-0">
                <TabsTrigger
                  value="method"
                  className="flex-none px-0 text-base font-semibold data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                >
                  {t("newsItem.method")}
                </TabsTrigger>

                <TabsTrigger
                  value="context"
                  className="flex-none px-0 text-base font-semibold data-[state=active]:bg-transparent data-[state=active]:shadow-none"
                >
                  {t("newsItem.context")}
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="method"
                className="flex max-w-205 flex-col gap-2 text-sm leading-5.5"
              >
                <p>{text}</p>
                <p>{t(`newsItem.methodText.${item.type}`)}</p>
              </TabsContent>

              <TabsContent
                value="context"
                className="flex max-w-205 flex-col gap-2 text-sm leading-5.5"
              >
                <p>{t("newsItem.contextText", { indicator: indicatorName, year: item.year })}</p>
                <p>{t("newsItem.contextSource")}</p>
              </TabsContent>
            </Tabs>
          </div>

          <aside className="mt-8 flex flex-col gap-5 lg:mt-0">
            <div>
              <div className="flex gap-1.5">
                <span className="inline-flex h-8 items-center rounded-full bg-foreground px-3 font-semibold text-background">
                  {t("newsItem.relatedAll")}
                </span>

                {country && (
                  <span className="inline-flex h-8 items-center rounded-full bg-muted px-3 font-semibold">
                    {country.name}
                  </span>
                )}

                <span className="inline-flex h-8 items-center rounded-full bg-muted px-3 font-semibold">
                  {card.theme}
                </span>
              </div>

              <div className="mt-2">
                {relatedCards.map((related) => (
                  <Link
                    key={related.id}
                    href={`/actualites/${related.id}`}
                    className="flex items-center gap-3 py-2.5"
                  >
                    <Flag iso2={related.iso2} className="size-10 rounded-lg border border-border" />

                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{related.title}</span>
                      <span className="text-xs font-medium text-foreground-3">{related.date}</span>
                    </span>

                    <span className="text-end">
                      <span className="block font-mono font-semibold">
                        {related.rows[0]?.value}
                      </span>

                      <span className="text-xs font-semibold text-foreground-3">
                        {related.rows[0]?.chip?.text}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </section>
    </PageShell>
  );
}
