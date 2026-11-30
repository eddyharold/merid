"use client";

import { Check, ChartLine, Link2, Lock, Monitor, Plus, Search, Star } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import { CopyTextButton } from "@/components/copy-text-button";
import { Flag } from "@/components/flag";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import type { WatchCountryView, WatchFeedItemView, WatchIndicatorView } from "@/lib/watchlist-view";
import { CARD_ROW_COUNT } from "@/lib/watchlist-view";
import { useWatchlist } from "@/lib/use-watchlist";
import { cn } from "@/lib/utils";

const MAX_COUNTRIES = 12;
const COMPARE_LIMIT = 4;
const RESULT_LIMIT = 6;
const LAST_VISIT_KEY = "merid.lastVisit";
const FEED_LIMIT = 9;
const DAY_MS = 86_400_000;

type Starter = { code: string; iso2: string | undefined; name: string };

type Props = {
  locale: string;
  countries: ReadonlyArray<WatchCountryView>;
  indicators: ReadonlyArray<WatchIndicatorView>;
  feed: ReadonlyArray<WatchFeedItemView>;
  starters: ReadonlyArray<Starter>;
  trendLabels: TrendLabels;
  labels: {
    title: string;
    saved: string;
    none: string;
    countryCount: Readonly<Record<string, string>>;
    indicatorCount: string;
    add: string;
    searchPlaceholder: string;
    searchLabel: string;
    resultsLabel: string;
    resultsCount: Readonly<Record<string, string>>;
    enterToAdd: string;
    escape: string;
    alreadyFollowed: string;
    compare: Readonly<Record<string, string>>;
    emptyTitle: string;
    emptyText: string;
    findCountry: string;
    startWith: string;
    viewProfile: string;
    remove: string;
    addMoreTitle: string;
    suggestions: string;
    tableTitle: string;
    tableFirstColumn: string;
    tableLabel: string;
    feedTitle: string;
    feedSince: string;
    feedFirst: string;
    feedCountOne: string;
    feedCountOther: string;
    feedAll: string;
    feedCalmTitle: string;
    feedCalmText: string;
    feedCalmMeta: string;
    feedNoneTitle: string;
    feedNoneText: string;
    nextTitle: string;
    nextText: string;
    days: string;
    hours: string;
    minutes: string;
    nextAria: string;
    localTitle: string;
    localText: string;
    copyLink: string;
    copied: string;
  };
};

function subscribeNever() {
  return () => undefined;
}

function nextMonday(from: number): number {
  const date = new Date(from);
  const daysAhead = (8 - date.getUTCDay()) % 7 || 7;
  date.setUTCHours(0, 0, 0, 0);

  return date.getTime() + daysAhead * DAY_MS;
}

function Countdown({ labels }: { labels: Props["labels"] }) {
  const [now, setNow] = useState<number | undefined>(undefined);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const timer = setInterval(tick, 30_000);

    return () => clearInterval(timer);
  }, []);

  const remaining = now === undefined ? 0 : Math.max(0, nextMonday(now) - now);
  const days = Math.floor(remaining / DAY_MS);
  const hours = Math.floor((remaining % DAY_MS) / 3_600_000);
  const minutes = Math.floor((remaining % 3_600_000) / 60_000);
  const units: ReadonlyArray<[number, string]> = [
    [days, labels.days],
    [hours, labels.hours],
    [minutes, labels.minutes],
  ];

  return (
    <div
      className="mt-2 flex gap-3"
      role="timer"
      aria-label={labels.nextAria
        .replace("{days}", String(days))
        .replace("{hours}", String(hours))
        .replace("{minutes}", String(minutes))}
    >
      {units.map(([value, unit]) => (
        <div key={unit} className="text-center">
          <b className="block font-mono text-2xl font-semibold leading-7 text-accent">
            {now === undefined ? "--" : String(value).padStart(2, "0")}
          </b>

          <span className="text-xs font-semibold uppercase tracking-wider text-foreground-3">
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

function AddCountry({
  countries,
  followed,
  labels,
  onAdd,
  big = false,
}: {
  countries: ReadonlyArray<WatchCountryView>;
  followed: ReadonlyArray<string>;
  labels: Props["labels"];
  onAdd: (code: string) => void;
  big?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const needle = query.trim().toLowerCase();
  const results = needle
    ? countries
        .filter((country) => country.name.toLowerCase().includes(needle))
        .slice(0, RESULT_LIMIT)
    : [];
  const isOpen = open && results.length > 0;
  const current = results[highlight];

  const choose = (code: string) => {
    if (followed.includes(code)) return;
    onAdd(code);
    setQuery("");
    setOpen(false);
    setHighlight(0);
  };

  return (
    <div className={cn("relative", big ? "mt-5 w-105" : "w-80")}>
      <div
        className={cn(
          "flex items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-foreground-3 focus-within:border-accent focus-within:text-foreground focus-within:ring-3 focus-within:ring-accent-soft",
          big ? "h-11" : "h-10",
        )}
      >
        {big || open ? (
          <Search className="size-4 flex-none" aria-hidden="true" />
        ) : (
          <Plus className="size-4 flex-none" aria-hidden="true" />
        )}

        <input
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-controls="watchlist-results"
          aria-label={labels.searchLabel}
          placeholder={big ? labels.findCountry : labels.add}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
            setHighlight(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setHighlight(Math.min(highlight + 1, results.length - 1));
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setHighlight(Math.max(highlight - 1, 0));
            } else if (event.key === "Enter" && current) {
              event.preventDefault();
              choose(current.code);
            } else if (event.key === "Escape") {
              setQuery("");
              setOpen(false);
            }
          }}
          className="h-full min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-foreground-3"
        />

        <kbd className="rounded-sm border border-border-strong px-1.5 font-mono text-micro">
          {isOpen ? labels.escape : "/"}
        </kbd>
      </div>

      {isOpen && (
        <div
          id="watchlist-results"
          role="listbox"
          aria-label={labels.resultsLabel}
          className="absolute end-0 top-12 z-10 w-88 rounded-lg border border-border-strong bg-surface p-1.5 shadow-lg"
        >
          <div className="flex h-7 items-center justify-between px-2.5 text-xs font-medium text-foreground-3">
            <span>{labels.resultsCount[String(results.length)]}</span>

            <span>{labels.enterToAdd}</span>
          </div>

          {results.map((country, index) => {
            const isFollowed = followed.includes(country.code);

            return (
              <div
                key={country.code}
                role="option"
                aria-selected={index === highlight}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(country.code);
                }}
                className={cn(
                  "grid h-13 cursor-pointer grid-cols-mini items-center gap-x-2.5 rounded-lg px-2.5",
                  index === highlight && "bg-muted",
                )}
              >
                <Flag iso2={country.iso2} />

                <span className="min-w-0">
                  <span className="block font-semibold">{country.name}</span>

                  <span className="block truncate text-xs font-medium text-foreground-3">
                    {country.regionName}
                  </span>
                </span>

                {isFollowed ? (
                  <span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-accent">
                    <Check className="size-3.5" aria-hidden="true" />
                    {labels.alreadyFollowed}
                  </span>
                ) : (
                  <Plus className="size-3.5 text-foreground-3" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function PillButton({
  country,
  onClick,
}: {
  country: { iso2: string | undefined; name: string };
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-caption font-medium text-foreground-2 hover:bg-muted"
    >
      <Flag iso2={country.iso2} className="w-4" />

      {country.name}

      <Plus className="size-3.5 text-foreground-3" aria-hidden="true" />
    </button>
  );
}

function ChangesFeed({
  items,
  count,
  locale,
  labels,
}: {
  items: ReadonlyArray<WatchFeedItemView>;
  count: number;
  locale: string;
  labels: Props["labels"];
}) {
  const [previous] = useState(() => {
    const stored = window.localStorage.getItem(LAST_VISIT_KEY);

    return stored ? Number(stored) : undefined;
  });

  useEffect(() => {
    window.localStorage.setItem(LAST_VISIT_KEY, String(Date.now()));
  }, []);

  const fresh =
    previous === undefined
      ? items
      : items.filter((item) => new Date(item.createdAt).getTime() > previous);
  const shown = fresh.slice(0, FEED_LIMIT);
  const relative = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const sinceText =
    previous === undefined
      ? labels.feedFirst
      : labels.feedSince.replace(
          "{when}",
          relative.format(-Math.max(0, Math.floor((Date.now() - previous) / DAY_MS)), "day"),
        );

  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <h2 className="flex h-6 items-center text-base font-semibold">{labels.feedTitle}</h2>

      {count === 0 ? (
        <>
          <p className="mt-1 text-xs font-medium text-foreground-3">{labels.feedNoneTitle}</p>

          <div className="mt-4 rounded-lg border border-border bg-subtle p-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground-3">
              <Star className="size-4.5" aria-hidden="true" />
            </span>

            <p className="mt-3 text-caption font-semibold">{labels.feedNoneTitle}</p>

            <p className="mt-1 text-xs font-medium text-foreground-3">{labels.feedNoneText}</p>
          </div>
        </>
      ) : shown.length === 0 ? (
        <>
          <p className="mt-1 text-xs font-medium text-foreground-3">
            {sinceText}
            <span
              className="mx-2 inline-block h-3 w-px bg-border-strong align-middle"
              aria-hidden="true"
            />
            {labels.feedCalmMeta}
          </p>

          <div className="mt-4 rounded-lg border border-border bg-subtle p-4">
            <span className="flex size-10 items-center justify-center rounded-full bg-fav/10 text-fav">
              <Check className="size-4.5" aria-hidden="true" />
            </span>

            <p className="mt-3 text-caption font-semibold">{labels.feedCalmTitle}</p>

            <p className="mt-1 text-xs font-medium text-foreground-3">{labels.feedCalmText}</p>
          </div>

          <Link
            href="/actualites"
            className="mt-4 block h-5 text-caption font-semibold text-accent"
          >
            {labels.feedAll}
          </Link>
        </>
      ) : (
        <>
          <p className="mt-1 text-xs font-medium text-foreground-3">
            {sinceText}
            <span
              className="mx-2 inline-block h-3 w-px bg-border-strong align-middle"
              aria-hidden="true"
            />
            {(fresh.length === 1 ? labels.feedCountOne : labels.feedCountOther).replace(
              "{count}",
              String(fresh.length),
            )}
          </p>

          <div className="mt-2">
            {shown.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 border-t border-border py-2 first:border-t-0"
              >
                <Flag iso2={item.iso2} className="mt-1 flex-none" />

                <div className="min-w-0">
                  <div className="flex h-5.5 items-center gap-1.5">
                    <span className="inline-flex h-5.5 items-center rounded-sm bg-muted px-2 text-xs font-semibold text-foreground-2">
                      {item.badge}
                    </span>

                    <span className="text-xs font-medium text-foreground-3">
                      {relative.format(
                        -Math.max(
                          0,
                          Math.floor((Date.now() - new Date(item.createdAt).getTime()) / DAY_MS),
                        ),
                        "day",
                      )}
                    </span>
                  </div>

                  <p className="mt-1 line-clamp-2 text-caption">{item.text}</p>
                </div>
              </div>
            ))}
          </div>

          <Link
            href="/actualites"
            className="mt-2 block h-5 text-caption font-semibold text-accent"
          >
            {labels.feedAll}
          </Link>
        </>
      )}
    </div>
  );
}

export function WatchlistView({
  locale,
  countries,
  indicators,
  feed,
  starters,
  trendLabels,
  labels,
}: Props) {
  const { codes, toggle, add } = useWatchlist();
  const searchParams = useSearchParams();
  const isMounted = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const shared = searchParams.get("pays");

  useEffect(() => {
    if (!shared) return;
    const known = new Set(countries.map((country) => country.code));
    add(...shared.split(",").filter((code) => known.has(code)));
  }, [shared]);

  if (!isMounted) return null;

  const followed = codes
    .map((code) => countries.find((country) => country.code === code))
    .filter((country): country is WatchCountryView => country !== undefined);
  const followedCodes = followed.map((country) => country.code);
  const count = followed.length;
  const addCountry = (code: string) => {
    if (count < MAX_COUNTRIES) add(code);
  };
  const compareCount = Math.min(count, COMPARE_LIMIT);
  const first = followed[0];
  const feedItems = feed.filter((item) => followedCodes.includes(item.countryCode));
  const listLink = `${window.location.origin}${window.location.pathname}?pays=${followedCodes.join(",")}`;
  const header = (
    <div className="mb-6 flex h-18 items-start justify-between gap-4">
      <div>
        <h1 className="text-display font-bold leading-10 tracking-tight">{labels.title}</h1>

        <p className="mt-1 flex items-center gap-1.5 text-caption text-foreground-3">
          {count === 0 ? (
            labels.none
          ) : (
            <>
              {labels.countryCount[String(count)]}
              <span className="mx-0.5 inline-block h-3 w-px bg-border-strong" aria-hidden="true" />
              {labels.indicatorCount}
            </>
          )}

          <span className="mx-0.5 inline-block h-3 w-px bg-border-strong" aria-hidden="true" />

          <Monitor className="size-3.5" aria-hidden="true" />

          {labels.saved}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {count > 0 && (
          <AddCountry
            countries={countries}
            followed={followedCodes}
            labels={labels}
            onAdd={addCountry}
          />
        )}

        {count > 0 && (
          <Button asChild variant="outline" size="lg" className="px-3.5 font-semibold">
            <Link
              href={{
                pathname: "/comparer",
                query: { pays: followedCodes.slice(0, COMPARE_LIMIT).join(",") },
              }}
            >
              <ChartLine aria-hidden="true" />
              {labels.compare[String(compareCount)]}
            </Link>
          </Button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {header}

      <div className="grid items-start gap-x-8 gap-y-6 xl:grid-cols-country">
        <div className="min-w-0">
          {count === 0 ? (
            <article className="flex min-h-120 flex-col items-center justify-center rounded-lg border border-border bg-surface p-8 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Star className="size-5.5" aria-hidden="true" />
              </span>

              <h2 className="mt-4 text-xl font-semibold leading-7 tracking-tight">
                {labels.emptyTitle}
              </h2>

              <p className="mt-1 max-w-120 text-caption text-foreground-3">{labels.emptyText}</p>

              <AddCountry
                countries={countries}
                followed={followedCodes}
                labels={labels}
                onAdd={addCountry}
                big
              />

              <p className="mt-6 text-xs font-medium text-foreground-3">{labels.startWith}</p>

              <div className="mt-2 flex max-w-150 flex-wrap justify-center gap-2">
                {starters.map((starter) => (
                  <PillButton
                    key={starter.code}
                    country={starter}
                    onClick={() => addCountry(starter.code)}
                  />
                ))}
              </div>
            </article>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {followed.map((country) => (
                  <article
                    key={country.code}
                    className="flex min-h-66 flex-col rounded-lg border border-border bg-surface p-4"
                  >
                    <div className="flex h-10 items-center gap-3">
                      <Flag
                        iso2={country.iso2}
                        className="size-10 rounded-lg border border-border"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{country.name}</div>

                        <div className="truncate text-xs font-medium text-foreground-3">
                          {country.regionName}
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label={labels.remove.replace("{name}", country.name)}
                        aria-pressed="true"
                        onClick={() => toggle(country.code)}
                        className="flex size-8 items-center justify-center rounded-md text-accent hover:bg-muted"
                      >
                        <Star className="size-4.5 fill-current" aria-hidden="true" />
                      </button>
                    </div>

                    {country.curve && (
                      <div className="mt-3 h-12 rounded-lg bg-subtle px-2.5 pt-1.5">
                        <div className="flex h-4 justify-between text-xs font-medium">
                          <span className="text-foreground-3">{country.curve.label}</span>

                          <span className="font-mono text-foreground-2">{country.curve.range}</span>
                        </div>

                        <svg
                          viewBox="0 0 384 24"
                          width="100%"
                          height="24"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          className={cn(
                            "mt-1 block",
                            country.curve.tone === "fav" ? "text-fav" : "text-unfav",
                          )}
                        >
                          <path
                            d={country.curve.path}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.75}
                            strokeLinejoin="round"
                            strokeLinecap="round"
                            vectorEffect="non-scaling-stroke"
                          />
                        </svg>
                      </div>
                    )}

                    <div className="mt-2">
                      {indicators.slice(0, CARD_ROW_COUNT).map((indicator) => {
                        const cell = country.cells[indicator.id];

                        return (
                          <div
                            key={indicator.id}
                            className="flex h-8 items-center gap-3 border-t border-border first:border-t-0"
                          >
                            <span className="min-w-0 flex-1 truncate text-caption text-foreground-2">
                              {indicator.name}
                            </span>

                            <span className="font-mono font-semibold">
                              {cell?.withUnit ?? "n.d."}
                            </span>

                            <span className="flex w-21 justify-end">
                              {cell?.change && <Trend change={cell.change} labels={trendLabels} />}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="mt-auto flex h-5 items-center justify-between text-xs font-medium">
                      <span className="text-foreground-3">{country.rankText}</span>

                      <Link href={`/pays/${country.code}`} className="font-semibold text-accent">
                        {labels.viewProfile}
                      </Link>
                    </div>
                  </article>
                ))}
              </div>

              {count < MAX_COUNTRIES && first && first.similar.length > 0 && (
                <div className="mt-4 flex min-h-22 flex-wrap items-center gap-4 rounded-lg border border-dashed border-border-strong px-5 py-3">
                  <span className="flex size-10 flex-none items-center justify-center rounded-full bg-muted text-foreground-2">
                    <Plus className="size-4" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="text-caption font-semibold">
                      {labels.addMoreTitle.replace("{max}", String(MAX_COUNTRIES))}
                    </div>

                    <div className="text-xs font-medium text-foreground-3">
                      {labels.suggestions.replace("{country}", first.name)}
                    </div>
                  </div>

                  {first.similar
                    .filter((candidate) => !followedCodes.includes(candidate.code))
                    .slice(0, 3)
                    .map((candidate) => (
                      <PillButton
                        key={candidate.code}
                        country={candidate}
                        onClick={() => addCountry(candidate.code)}
                      />
                    ))}
                </div>
              )}

              <article className="mt-6 rounded-lg border border-border bg-surface p-5">
                <h2 className="flex h-8 items-center text-base font-semibold">
                  {labels.tableTitle}
                </h2>

                <div className="mt-2 overflow-x-auto" role="table" aria-label={labels.tableLabel}>
                  <div
                    className="min-w-max"
                    style={
                      {
                        "--cols": `minmax(14rem, 1fr) repeat(${count}, 8rem)`,
                      } as React.CSSProperties
                    }
                  >
                    <div
                      className="grid h-9 items-center gap-x-3 text-xs font-semibold text-foreground-3"
                      style={{ gridTemplateColumns: "var(--cols)" }}
                      role="row"
                    >
                      <span>{labels.tableFirstColumn}</span>

                      {followed.map((country) => (
                        <span
                          key={country.code}
                          className="flex items-center justify-end gap-1.5 whitespace-nowrap text-foreground-2"
                        >
                          <Flag iso2={country.iso2} />

                          {country.name}
                        </span>
                      ))}
                    </div>

                    {indicators.map((indicator) => {
                      const numbers = followed.flatMap((country) => {
                        const cell = country.cells[indicator.id];

                        return cell ? [cell.numeric] : [];
                      });
                      const best =
                        indicator.direction === "neutral"
                          ? undefined
                          : indicator.direction === "higher_better"
                            ? Math.max(...numbers)
                            : Math.min(...numbers);
                      const year = followed.find((country) => country.cells[indicator.id])?.cells[
                        indicator.id
                      ]?.year;

                      return (
                        <div
                          key={indicator.id}
                          className="grid h-11 items-center gap-x-3 border-t border-border"
                          style={{ gridTemplateColumns: "var(--cols)" }}
                          role="row"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-caption font-semibold">
                              {indicator.name}
                            </div>

                            <div className="text-xs font-medium text-foreground-3">
                              {indicator.unitLabel}
                              {year ? ` (${year})` : ""}
                            </div>
                          </div>

                          {followed.map((country) => {
                            const cell = country.cells[indicator.id];

                            return (
                              <span
                                key={country.code}
                                className="flex items-center justify-end gap-1.5 whitespace-nowrap"
                              >
                                <span
                                  className={cn(
                                    "font-mono font-semibold",
                                    cell && cell.numeric === best && "text-accent",
                                  )}
                                >
                                  {cell?.text ?? "n.d."}
                                </span>

                                {cell?.change && (
                                  <Trend change={cell.change} labels={trendLabels} iconOnly />
                                )}
                              </span>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            </>
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <ChangesFeed items={feedItems} count={count} locale={locale} labels={labels} />

          <div className="rounded-lg border border-border bg-surface p-5">
            <h2 className="flex h-6 items-center text-base font-semibold">{labels.nextTitle}</h2>

            <p className="mt-1 text-xs font-medium text-foreground-3">{labels.nextText}</p>

            <Countdown labels={labels} />
          </div>

          <div className="rounded-lg border border-border bg-surface p-5">
            <div className="flex h-5 items-center gap-2 text-caption font-semibold">
              <Lock className="size-4 text-foreground-3" aria-hidden="true" />

              {labels.localTitle}
            </div>

            <p className="mt-1 text-xs font-medium text-foreground-3">{labels.localText}</p>

            {count > 0 && (
              <CopyTextButton
                text={listLink}
                label={labels.copyLink}
                copiedLabel={labels.copied}
                icon={<Link2 aria-hidden="true" />}
                className="mt-2.5"
              />
            )}
          </div>
        </aside>
      </div>
    </>
  );
}
