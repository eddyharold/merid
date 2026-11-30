"use client";

import {
  Check,
  HardDrive,
  Languages,
  MapPin,
  Moon,
  RotateCcw,
  Search,
  Smile,
  Trash2,
  TriangleAlert,
  BookOpen,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { ComponentType, ReactNode } from "react";

import { Flag } from "@/components/flag";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { BOLT_EMOJI, CHART_EMOJI, flagEmoji } from "@/lib/news/emoji";
import { usePreferences } from "@/lib/use-preferences";
import { useWatchlist } from "@/lib/use-watchlist";
import { cn } from "@/lib/utils";

type ThemeChoice = "light" | "dark" | "system";
type CountryOption = { code: string; iso2: string | undefined; name: string; regionName: string };

type Props = {
  locale: string;
  locales: ReadonlyArray<{ code: string; name: string; hint: string }>;
  countries: ReadonlyArray<CountryOption>;
  frequent: ReadonlyArray<string>;
  formats: ReadonlyArray<string>;
  labels: {
    saved: string;
    sections: ReadonlyArray<string>;
    sectionsLabel: string;
    method: string;
    noteTitle: string;
    noteText: string;
    language: { title: string; hint: string; preview: string };
    theme: {
      title: string;
      hint: string;
      choices: Record<ThemeChoice, { name: string; hint: string }>;
    };
    emojis: {
      title: string;
      hint: string;
      toggle: string;
      toggleHint: string;
      on: string;
      off: string;
      previewTitle: string;
      sober: string;
      withEmojis: string;
      noteOn: string;
      noteOff: string;
      shareText: string;
      source: string;
      tableTitle: string;
      columns: { content: string; byDefault: string; withOption: string };
      without: string;
      rows: ReadonlyArray<{ what: string; on: string; always: boolean }>;
    };
    country: {
      title: string;
      hint: string;
      current: string;
      none: string;
      noneHint: string;
      badge: string;
      search: string;
      frequent: string;
      empty: string;
      clear: string;
    };
    device: {
      title: string;
      hint: string;
      rows: { language: string; theme: string; emojis: string; country: string; list: string };
      emojiValues: { on: string; off: string };
      themeValues: Record<ThemeChoice, string>;
      listOne: string;
      listOther: string;
      listEmpty: string;
      reset: string;
      clearList: string;
      confirmNote: string;
      confirmTitle: string;
      confirmText: string;
      cancel: string;
      eraseAll: string;
    };
  };
};

const SECTION_IDS = ["language", "theme", "emojis", "country", "device"] as const;
const SECTION_ICONS: ReadonlyArray<ComponentType<{ className?: string }>> = [
  Languages,
  Moon,
  Smile,
  MapPin,
  HardDrive,
];
const THEME_CHOICES: ReadonlyArray<ThemeChoice> = ["light", "dark", "system"];
const SEARCH_LIMIT = 12;
const WATCH_NAMES_LIMIT = 4;

const cardClass = "scroll-mt-6 flex flex-col rounded-lg border border-border bg-surface p-6";

function subscribeNever() {
  return () => undefined;
}

function Radio({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        "size-4.5 flex-none rounded-full border-2 border-border-strong bg-surface",
        on && "border-5 border-accent",
      )}
      aria-hidden="true"
    />
  );
}

function CardHead({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <span className="flex size-9 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
        {icon}
      </span>

      <div>
        <h2 className="text-base font-semibold leading-6">{title}</h2>

        <p className="mt-1 text-caption text-foreground-3">{hint}</p>
      </div>
    </div>
  );
}

function ThemePreview({ scope }: { scope: "light" | "dark" | undefined }) {
  return (
    <div className={cn("min-w-0 flex-1 bg-transparent", scope)}>
      <svg viewBox="0 0 160 108" preserveAspectRatio="none" className="block h-27 w-full">
        <rect
          x="0.5"
          y="0.5"
          width="200"
          height="120"
          rx="6"
          className="fill-background stroke-border"
        />
        <circle cx="12" cy="12" r="4" className="fill-foreground" />
        <rect x="22" y="10" width="22" height="4" rx="2" className="fill-border-strong" />
        <rect x="52" y="7" width="70" height="10" rx="3" className="fill-muted" />
        <rect x="130" y="7" width="22" height="10" rx="3" className="fill-accent" />
        <rect
          x="8.5"
          y="26.5"
          width="143"
          height="76"
          rx="5"
          className="fill-surface stroke-border"
        />
        <rect x="16" y="34" width="36" height="5" rx="2" className="fill-foreground" />
        <rect x="16" y="43" width="56" height="3" rx="1.5" className="fill-border-strong" />
        <path
          d="M16 90 L36 84 L56 86 L76 74 L96 77 L116 64 L140 56"
          className="fill-none stroke-accent"
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <circle cx="140" cy="56" r="3" className="fill-accent" />
      </svg>
    </div>
  );
}

export function SettingsForm({ locale, locales, countries, frequent, formats, labels }: Props) {
  const { theme, setTheme } = useTheme();
  const { preferences, update, reset } = usePreferences();
  const { codes, clear } = useWatchlist();
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [active, setActive] = useState<string>(SECTION_IDS[0]);
  const isMounted = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "0px 0px -60% 0px" },
    );

    for (const id of SECTION_IDS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }

    return () => observer.disconnect();
  }, []);

  const currentTheme = (isMounted ? (theme ?? "system") : "system") as ThemeChoice;
  const emojisOn = isMounted && preferences.emojis;
  const byCode = new Map(countries.map((country) => [country.code, country]));
  const selected = isMounted ? byCode.get(preferences.defaultCountry) : undefined;
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? countries
        .filter((country) => country.name.toLowerCase().includes(needle))
        .slice(0, SEARCH_LIMIT)
    : [...new Set([...(selected ? [selected.code] : []), ...frequent])]
        .slice(0, SEARCH_LIMIT)
        .flatMap((code) => byCode.get(code) ?? []);
  const followedNames = codes
    .flatMap((code) => byCode.get(code)?.name ?? [])
    .slice(0, WATCH_NAMES_LIMIT)
    .join(", ");
  const sampleCountry = selected ?? byCode.get(frequent[0] ?? "");
  const shareBase = labels.emojis.shareText.replace("{country}", sampleCountry?.name ?? "");
  const shareText = emojisOn
    ? `${flagEmoji(sampleCountry?.iso2)} ${shareBase.replace("(2023)", `${BOLT_EMOJI} (2023) ${CHART_EMOJI}`)}`
    : shareBase;

  const eraseAll = () => {
    reset();
    clear();
    setTheme("system");
    setConfirming(false);
  };

  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-method">
      <aside className="lg:sticky lg:top-6">
        <nav className="flex flex-col gap-0.5" aria-label={labels.sectionsLabel}>
          {SECTION_IDS.map((id, index) => {
            const Icon = SECTION_ICONS[index] ?? Languages;

            return (
              <a
                key={id}
                href={`#${id}`}
                aria-current={active === id ? "location" : undefined}
                className={cn(
                  "flex h-10 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 font-semibold",
                  active === id && "bg-muted",
                )}
              >
                <Icon
                  className={cn("size-4", active === id ? "text-foreground" : "text-foreground-3")}
                  aria-hidden="true"
                />

                {labels.sections[index]}
              </a>
            );
          })}

          <hr className="mx-2 my-3 border-border" />

          <Link
            href="/methode"
            className="flex h-10 items-center gap-2.5 rounded-lg px-3 font-semibold"
          >
            <BookOpen className="size-4 text-foreground-3" aria-hidden="true" />

            {labels.method}
          </Link>
        </nav>

        <div className="mt-4 rounded-lg border border-border bg-subtle px-4 py-3.5">
          <p className="text-caption font-semibold">{labels.noteTitle}</p>

          <p className="mt-1 text-xs text-foreground-3">{labels.noteText}</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col gap-4">
        <article id="language" className={cardClass}>
          <CardHead
            icon={<Languages className="size-4" aria-hidden="true" />}
            title={labels.language.title}
            hint={labels.language.hint}
          />

          <div
            className="grid gap-3 sm:grid-cols-2"
            role="radiogroup"
            aria-label={labels.language.title}
          >
            {locales.map((item) => {
              const on = item.code === locale;

              return (
                <Link
                  key={item.code}
                  href="/reglages"
                  locale={item.code}
                  role="radio"
                  aria-checked={on}
                  className={cn(
                    "flex h-18 items-center gap-3 rounded-lg border border-border bg-surface px-4",
                    on && "border-accent bg-accent-soft ring-1 ring-inset ring-accent",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-10 flex-none items-center justify-center rounded-lg bg-muted font-mono text-caption font-semibold text-foreground-2",
                      on && "bg-surface text-accent",
                    )}
                  >
                    {item.code.toUpperCase()}
                  </span>

                  <span>
                    <span className="block font-semibold">{item.name}</span>

                    <span className="block text-xs font-normal text-foreground-3">{item.hint}</span>
                  </span>

                  <span className="ms-auto">
                    <Radio on={on} />
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-4 flex h-10 items-center gap-3.5 overflow-x-auto whitespace-nowrap rounded-lg bg-subtle px-3.5">
            <span className="text-xs font-medium text-foreground-3">{labels.language.preview}</span>

            {formats.map((format) => (
              <span key={format} className="flex items-center gap-3.5">
                <span className="h-4 w-px bg-border-strong" aria-hidden="true" />

                <span className="font-mono text-caption">{format}</span>
              </span>
            ))}
          </div>
        </article>

        <article id="theme" className={cardClass}>
          <CardHead
            icon={<Moon className="size-4" aria-hidden="true" />}
            title={labels.theme.title}
            hint={labels.theme.hint}
          />

          <div
            className="grid gap-3 sm:grid-cols-3"
            role="radiogroup"
            aria-label={labels.theme.title}
          >
            {THEME_CHOICES.map((choice) => {
              const on = currentTheme === choice;
              const halves =
                choice === "system" ? (["light", "dark"] as const) : ([choice] as const);

              return (
                <button
                  key={choice}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setTheme(choice)}
                  className={cn(
                    "flex h-43 flex-col overflow-hidden rounded-lg border border-border bg-surface text-start",
                    on && "border-accent ring-1 ring-inset ring-accent",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="flex h-30 border-b border-border bg-subtle px-3 pt-3"
                  >
                    {halves.map((half) => (
                      <ThemePreview key={half} scope={half} />
                    ))}
                  </span>

                  <span className="flex h-12.5 w-full items-center gap-2.5 px-3.5">
                    <Radio on={on} />

                    <span className="font-semibold">{labels.theme.choices[choice].name}</span>

                    <span className="ms-auto text-xs font-normal text-foreground-3">
                      {labels.theme.choices[choice].hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </article>

        <article id="emojis" className={cardClass}>
          <CardHead
            icon={<Smile className="size-4" aria-hidden="true" />}
            title={labels.emojis.title}
            hint={labels.emojis.hint}
          />

          <div className="flex min-h-14 items-center gap-4 rounded-lg border border-border px-4 py-2">
            <div>
              <div className="font-semibold">{labels.emojis.toggle}</div>

              <p className="mt-1 text-xs font-normal text-foreground-3">
                {labels.emojis.toggleHint}
              </p>
            </div>

            <span
              className={cn(
                "ms-auto whitespace-nowrap text-xs font-semibold text-foreground-3",
                emojisOn && "text-accent",
              )}
            >
              {emojisOn ? labels.emojis.on : labels.emojis.off}
            </span>

            <button
              type="button"
              role="switch"
              aria-checked={emojisOn}
              aria-label={labels.emojis.toggle}
              onClick={() => update({ emojis: !emojisOn })}
              className={cn(
                "relative h-6 w-11 flex-none rounded-full border border-border-strong bg-muted after:absolute after:start-0.5 after:top-0.5 after:size-4.5 after:rounded-full after:bg-surface after:shadow-sm",
                emojisOn && "border-accent bg-accent after:start-5.5",
              )}
            />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="flex flex-col rounded-lg border border-border bg-subtle p-4">
              <span className="text-xs font-medium text-foreground-3">
                {labels.emojis.previewTitle}
              </span>

              <p className="mt-2 rounded-lg border border-border bg-surface p-3 text-caption">
                {shareText} {labels.emojis.source}
              </p>

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
                <span
                  className={cn(
                    "inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold",
                    emojisOn ? "text-foreground-3" : "bg-foreground text-background",
                  )}
                >
                  {labels.emojis.sober}
                </span>

                <span
                  className={cn(
                    "inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold",
                    emojisOn ? "bg-foreground text-background" : "text-foreground-3",
                  )}
                >
                  {labels.emojis.withEmojis}
                </span>

                <span className="ms-auto text-xs font-normal text-foreground-3">
                  {emojisOn ? labels.emojis.noteOn : labels.emojis.noteOff}
                </span>
              </div>
            </div>

            <div
              className="overflow-hidden rounded-lg border border-border"
              role="table"
              aria-label={labels.emojis.tableTitle}
            >
              <div
                className="grid h-9 grid-cols-3 items-center gap-x-3 bg-subtle px-3.5 text-xs font-semibold text-foreground-3"
                role="row"
              >
                <span>{labels.emojis.columns.content}</span>
                <span>{labels.emojis.columns.byDefault}</span>
                <span>{labels.emojis.columns.withOption}</span>
              </div>

              {labels.emojis.rows.map((row) => (
                <div
                  key={row.what}
                  className="grid h-8.5 grid-cols-3 items-center gap-x-3 border-t border-border px-3.5 text-caption"
                  role="row"
                >
                  <span>{row.what}</span>

                  <span className="text-foreground-3">{labels.emojis.without}</span>

                  <span className={row.always ? "text-foreground-3" : "font-semibold"}>
                    {row.on}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article id="country" className={cardClass}>
          <CardHead
            icon={<MapPin className="size-4" aria-hidden="true" />}
            title={labels.country.title}
            hint={labels.country.hint}
          />

          <div className="flex min-h-16 items-center gap-3.5 rounded-lg border border-accent bg-accent-soft px-4 py-2">
            {selected ? (
              <>
                <Flag iso2={selected.iso2} className="h-10.5 w-14 rounded-md" />

                <div className="min-w-0">
                  <div className="text-base font-semibold leading-6">{selected.name}</div>

                  <p className="mt-1 text-xs font-normal text-foreground-3">
                    {selected.regionName}
                  </p>
                </div>

                <span className="ms-auto inline-flex h-5.5 items-center rounded-sm bg-surface px-2 text-xs font-semibold text-accent">
                  {labels.country.badge}
                </span>

                <Button
                  variant="ghost"
                  className="h-8 px-2.5 text-caption font-semibold"
                  onClick={() => update({ defaultCountry: "" })}
                >
                  {labels.country.clear}
                </Button>
              </>
            ) : (
              <div>
                <div className="text-base font-semibold leading-6">{labels.country.none}</div>

                <p className="mt-1 text-xs font-normal text-foreground-3">
                  {labels.country.noneHint}
                </p>
              </div>
            )}
          </div>

          <label className="mt-3 flex h-10 items-center gap-2 rounded-lg bg-muted px-3 text-foreground-3 focus-within:ring-3 focus-within:ring-accent-soft">
            <Search className="size-4 flex-none" aria-hidden="true" />

            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.country.search.replace("{count}", String(countries.length))}
              aria-label={labels.country.search.replace("{count}", String(countries.length))}
              className="h-full min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-foreground-3"
            />
          </label>

          {shown.length === 0 ? (
            <p className="mt-3 text-caption text-foreground-3">{labels.country.empty}</p>
          ) : (
            <div
              className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
              role="radiogroup"
              aria-label={labels.country.frequent}
            >
              {shown.map((country) => {
                const on = selected?.code === country.code;

                return (
                  <button
                    key={country.code}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => update({ defaultCountry: country.code })}
                    className={cn(
                      "flex h-11 items-center gap-2.5 overflow-hidden whitespace-nowrap rounded-lg border border-border px-3 font-semibold hover:bg-muted",
                      on && "border-accent bg-accent-soft",
                    )}
                  >
                    <Flag iso2={country.iso2} />

                    <span className="truncate">{country.name}</span>

                    {on && <Check className="ms-auto size-4 text-accent" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </article>

        <article id="device" className={cardClass}>
          <CardHead
            icon={<HardDrive className="size-4" aria-hidden="true" />}
            title={labels.device.title}
            hint={labels.device.hint}
          />

          <div>
            {[
              {
                key: "locale",
                label: labels.device.rows.language,
                value: locales.find((item) => item.code === locale)?.name ?? locale,
              },
              {
                key: "theme",
                label: labels.device.rows.theme,
                value: labels.device.themeValues[currentTheme],
              },
              {
                key: "emoji",
                label: labels.device.rows.emojis,
                value: emojisOn ? labels.device.emojiValues.on : labels.device.emojiValues.off,
              },
              {
                key: "country",
                label: labels.device.rows.country,
                value: selected?.name ?? labels.country.none,
              },
              {
                key: "watchlist",
                label: labels.device.rows.list,
                value:
                  isMounted && codes.length > 0
                    ? (codes.length === 1 ? labels.device.listOne : labels.device.listOther)
                        .replace("{count}", String(codes.length))
                        .replace("{names}", followedNames)
                    : labels.device.listEmpty,
              },
            ].map((row) => (
              <div
                key={row.key}
                className="flex h-10 items-center gap-3 whitespace-nowrap border-t border-border first:border-t-0"
              >
                <span className="w-50 flex-none font-semibold">{row.label}</span>

                <span className="min-w-0 flex-1 truncate text-foreground-2">{row.value}</span>

                <code className="font-mono text-xs text-foreground-3">{row.key}</code>
              </div>
            ))}
          </div>

          {confirming ? (
            <div
              role="alertdialog"
              aria-labelledby="settings-confirm-title"
              className="mt-4 rounded-lg border border-unfav bg-unfav/10 p-4"
            >
              <div
                id="settings-confirm-title"
                className="flex h-5 items-center gap-2 font-semibold text-unfav"
              >
                <TriangleAlert className="size-4" aria-hidden="true" />

                {labels.device.confirmTitle}
              </div>

              <p className="mt-1 text-xs font-normal text-foreground-2">
                {labels.device.confirmText}
              </p>

              <div className="mt-3 flex h-8 items-center gap-2">
                <Button
                  variant="outline"
                  className="h-8 px-2.5 text-caption font-semibold"
                  onClick={() => setConfirming(false)}
                >
                  {labels.device.cancel}
                </Button>

                <Button
                  className="h-8 bg-unfav px-2.5 text-caption font-semibold text-background hover:bg-unfav/80"
                  onClick={eraseAll}
                >
                  <Trash2 aria-hidden="true" />

                  {labels.device.eraseAll}
                </Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="lg"
                className="border-unfav/40 px-3.5 font-semibold text-unfav"
                onClick={() => setConfirming(true)}
              >
                <RotateCcw aria-hidden="true" />

                {labels.device.reset}
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="px-3.5 font-semibold"
                onClick={() => setConfirming(true)}
              >
                <Trash2 aria-hidden="true" />

                {labels.device.clearList}
              </Button>

              <span className="ms-auto text-xs font-normal text-foreground-3">
                {labels.device.confirmNote}
              </span>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
