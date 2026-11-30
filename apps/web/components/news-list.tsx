"use client";

import {
  ArrowDown,
  ArrowUp,
  Award,
  ArrowUpDown,
  Flag as FlagIcon,
  Globe,
  LayoutGrid,
  Plus,
  RotateCcw,
  Rss,
  Share,
  Target,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import type { ComponentType } from "react";

import { Flag } from "@/components/flag";
import { Button } from "@/components/ui/button";
import { WatchButton } from "@/components/watch-button";
import { Link } from "@/i18n/navigation";
import type { NewsCardRow, NewsCardView, NewsChip } from "@/lib/news-cards";
import { cn } from "@/lib/utils";

type Props = {
  cards: ReadonlyArray<NewsCardView>;
  types: ReadonlyArray<string>;
  typeNames: Readonly<Record<string, string>>;
  themes: ReadonlyArray<{ id: string; name: string }>;
  pageSize: number;
  heading: string;
  summary: string;
  labels: {
    sideLabel: string;
    all: string;
    rss: string;
    allThemes: string;
    empty: string;
    emptyHint: string;
    reset: string;
    showMore: string;
    allShown: string;
    isNew: string;
    share: string;
    follow: string;
    unfollow: string;
    removeFilter: string;
    rowTrend: Readonly<Record<"fav" | "unfav" | "flat" | "none", string>>;
  };
};

const ALL = "all";
const TYPE_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  record: Award,
  rank_change: ArrowUpDown,
  neighbor_overtake: TrendingUp,
  regional_lead: FlagIcon,
  milestone: Target,
  new_data: Plus,
  revision: RotateCcw,
};
const TONE_CLASSES = {
  fav: "text-fav",
  unfav: "text-unfav",
  flat: "text-flat",
  none: "text-foreground-3",
} as const;

function Chip({ chip, labels }: { chip: NewsChip; labels: Props["labels"]["rowTrend"] }) {
  const Icon =
    chip.direction === "up" ? ArrowUp : chip.direction === "down" ? ArrowDown : undefined;

  return (
    <span
      className={cn(
        "flex h-7.5 w-19 items-center justify-end gap-1 font-mono text-xs font-semibold",
        TONE_CLASSES[chip.tone],
      )}
    >
      {Icon && <Icon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />}
      {chip.text}
      <span className="sr-only"> {labels[chip.tone]}</span>
    </span>
  );
}

function Row({ row, labels }: { row: NewsCardRow; labels: Props["labels"]["rowTrend"] }) {
  return (
    <div className="flex h-10 items-center gap-2.5">
      <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate font-medium text-foreground-2">
        {row.iso2 && <Flag iso2={row.iso2} className="w-4" />}
        <span className="truncate">{row.label}</span>
      </span>

      <span className="font-mono font-semibold">{row.value}</span>

      {row.chip ? <Chip chip={row.chip} labels={labels} /> : <span className="w-19" />}
    </div>
  );
}

function Card({ card, labels }: { card: NewsCardView; labels: Props["labels"] }) {
  return (
    <article className="flex h-46 flex-col rounded-lg border border-border bg-surface px-4 pt-3.5 pb-2.5">
      <div className="flex h-11 items-center gap-3">
        {card.isWorld ? (
          <span className="flex size-10 flex-none items-center justify-center rounded-lg border border-border bg-muted text-foreground-2">
            <Globe className="size-5" aria-hidden="true" />
          </span>
        ) : (
          <Flag iso2={card.iso2} className="size-10 rounded-lg border border-border" />
        )}

        <h3 className="line-clamp-2 text-sm leading-5.5 font-semibold">
          <Link href={`/actualites/${card.id}`} className="hover:underline">
            {card.title}
          </Link>
        </h3>
      </div>

      <div className="mt-1.5">
        {card.rows.map((row) => (
          <Row key={row.label} row={row} labels={labels.rowTrend} />
        ))}
      </div>

      <div className="mt-auto flex h-7 items-center gap-2.5 text-xs text-foreground-3">
        {card.isNew && (
          <span className="flex items-center gap-1 font-bold tracking-wide text-new">
            <Plus className="size-3" aria-hidden="true" />
            {labels.isNew}
          </span>
        )}

        <span>{card.theme}</span>
        <span className="h-3 w-px bg-border-strong" aria-hidden="true" />
        <span>{card.date}</span>

        <span className="ms-auto flex items-center gap-2.5">
          <Link
            href={`/actualites/${card.id}/partager`}
            aria-label={labels.share}
            className="hover:text-foreground"
          >
            <Share className="size-4" aria-hidden="true" />
          </Link>

          {card.countryCode && (
            <WatchButton
              code={card.countryCode}
              addLabel={labels.follow}
              removeLabel={labels.unfollow}
            />
          )}
        </span>
      </div>
    </article>
  );
}

export function NewsList({
  cards,
  types,
  typeNames,
  themes,
  pageSize,
  heading,
  summary,
  labels,
}: Props) {
  const [type, setType] = useState(ALL);
  const [theme, setTheme] = useState(ALL);
  const [limit, setLimit] = useState(pageSize);

  const countOf = (candidate: string) => cards.filter((card) => card.type === candidate).length;
  const filtered = cards.filter(
    (card) => (type === ALL || card.type === type) && (theme === ALL || card.themeId === theme),
  );
  const visible = filtered.slice(0, limit);
  const reset = () => {
    setType(ALL);
    setTheme(ALL);
    setLimit(pageSize);
  };
  const sideClass = (active: boolean) =>
    cn(
      "flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 font-semibold",
      active && "bg-muted",
    );

  return (
    <div className="flex gap-10">
      <nav className="hidden w-55 flex-none flex-col gap-0.5 lg:flex" aria-label={labels.sideLabel}>
        <button
          type="button"
          aria-pressed={type === ALL}
          onClick={() => {
            setType(ALL);
            setLimit(pageSize);
          }}
          className={sideClass(type === ALL)}
        >
          <LayoutGrid className="size-4" aria-hidden="true" />
          {labels.all}
          <span className="ms-auto font-mono text-xs font-medium text-foreground-3">
            {cards.length}
          </span>
        </button>

        <hr className="mx-2 my-3 border-border" />

        {types.map((candidate) => {
          const Icon = TYPE_ICONS[candidate] ?? Plus;

          return (
            <button
              key={candidate}
              type="button"
              aria-pressed={type === candidate}
              onClick={() => {
                setType(candidate);
                setLimit(pageSize);
              }}
              className={sideClass(type === candidate)}
            >
              <Icon className="size-4" aria-hidden="true" />
              {typeNames[candidate]}
              <span className="ms-auto font-mono text-xs font-medium text-foreground-3">
                {countOf(candidate)}
              </span>
            </button>
          );
        })}

        <hr className="mx-2 my-3 border-border" />

        <Link href="/actualites/rss.xml" className={sideClass(false)}>
          <Rss className="size-4" aria-hidden="true" />
          {labels.rss}
        </Link>
      </nav>

      <div className="min-w-0 flex-1">
        <div className="flex h-10 items-center gap-4">
          <h1 className="text-xl font-semibold tracking-tight whitespace-nowrap">{heading}</h1>

          <div
            className="flex gap-1 overflow-x-auto scrollbar-none"
            role="group"
            aria-label={labels.allThemes}
          >
            {[{ id: ALL, name: labels.allThemes }, ...themes].map((candidate) => (
              <button
                key={candidate.id}
                type="button"
                aria-pressed={theme === candidate.id}
                onClick={() => {
                  setTheme(candidate.id);
                  setLimit(pageSize);
                }}
                className="h-8 flex-none cursor-pointer rounded-md px-3 text-sm font-semibold whitespace-nowrap text-foreground-3 hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
              >
                {candidate.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex h-9 items-center gap-2">
          {type !== ALL && (
            <button
              type="button"
              onClick={() => setType(ALL)}
              aria-label={`${labels.removeFilter} ${typeNames[type]}`}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-foreground ps-3 pe-2 text-sm font-medium text-background"
            >
              {typeNames[type]}
              <span aria-hidden="true">×</span>
            </button>
          )}

          <span className="ms-auto text-caption text-foreground-3">{summary}</span>
        </div>

        {visible.length > 0 ? (
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((card) => (
              <Card key={card.id} card={card} labels={labels} />
            ))}
          </div>
        ) : (
          <div className="mt-5 flex h-120 flex-col items-center justify-center rounded-xl border border-dashed border-border-strong px-12 text-center">
            <h2 className="text-base font-semibold">{labels.empty}</h2>
            <p className="mt-1 max-w-110 text-caption text-foreground-2">{labels.emptyHint}</p>

            <Button onClick={reset} className="mt-5 h-10 px-4 font-semibold">
              {labels.reset}
            </Button>
          </div>
        )}

        {filtered.length > limit && (
          <div className="mt-8 flex justify-center">
            <Button
              variant="outline"
              onClick={() => setLimit(limit + pageSize)}
              className="h-10 px-4 font-semibold"
            >
              {labels.showMore}
            </Button>
          </div>
        )}

        {filtered.length > 0 && filtered.length <= limit && (
          <p className="mt-8 flex h-10 items-center justify-center text-caption text-foreground-3">
            {labels.allShown}
          </p>
        )}
      </div>
    </div>
  );
}
