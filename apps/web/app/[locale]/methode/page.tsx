import {
  Archive,
  ArrowUp,
  ArrowUpRight,
  Calculator,
  ChevronRight,
  CircleCheck,
  Clock,
  Crown,
  Download,
  Eye,
  FilePlus,
  Filter,
  Flag as FlagIcon,
  Globe,
  Hash,
  History,
  ListOrdered,
  Map,
  Newspaper,
  ShieldCheck,
  Target,
  TextQuote,
  TrendingUp,
  Trophy,
  Users,
  ArrowDown,
  Minus,
  Code,
  Scale,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import type { Direction, ThemeId } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { CopyTextButton } from "@/components/copy-text-button";
import { Flag } from "@/components/flag";
import { MethodToc } from "@/components/method-toc";
import { PageShell } from "@/components/page-shell";
import { ThemeIcon } from "@/components/theme-icon";
import { Button } from "@/components/ui/button";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview } from "@/lib/container";
import { toMessageKey } from "@/lib/format";
import { cn } from "@/lib/utils";

const SOURCE_CODE_URL = "https://github.com/merid-data/merid";

type Rule = { title: string; text: string; tags: string[]; note: string };
type NewsType = { type: string; when: string; example: string };
type TitledText = { title: string; text: string };
type Step = { name: string; when: string; text: string };
type Source = { title: string; text: string; license: string };

const STEP_ICONS: ReadonlyArray<LucideIcon> = [Download, Calculator, Newspaper, Eye, Globe];
const RULE_ICONS: ReadonlyArray<LucideIcon> = [
  Clock,
  Archive,
  ListOrdered,
  TrendingUp,
  Users,
  Map,
  Target,
  TextQuote,
];
const RULE_ACCENT_TAGS: ReadonlyArray<ReadonlyArray<number>> = [[2], [], [3], [0], [], [], [], []];
const RULE_FLAGS: ReadonlyArray<ReadonlyArray<string>> = [
  [],
  [],
  [],
  [],
  [],
  ["MR", "ML", "GN", "GW", "GM"],
  ["GH", "KE", "CI", "TZ", "ZM"],
  [],
];
const NEWS_ICONS: ReadonlyArray<{ icon: LucideIcon; tone: string }> = [
  { icon: FilePlus, tone: "text-foreground-2" },
  { icon: ArrowUp, tone: "text-fav" },
  { icon: History, tone: "text-foreground-2" },
  { icon: FlagIcon, tone: "text-foreground-2" },
  { icon: Trophy, tone: "text-foreground-2" },
  { icon: ArrowUpRight, tone: "text-foreground-2" },
  { icon: Crown, tone: "text-foreground-2" },
];
const DEFAULT_NEWS_ICON = { icon: FilePlus, tone: "text-foreground-2" };
const RELIABILITY_ICONS: ReadonlyArray<LucideIcon> = [CircleCheck, History, Hash, Filter];
const SOURCE_ICONS: ReadonlyArray<LucideIcon> = [Globe, Map, FlagIcon, Code];
const DIRECTION_ICONS: Record<Direction, LucideIcon> = {
  higher_better: ArrowUp,
  lower_better: ArrowDown,
  neutral: Minus,
};
const THEME_COLUMNS: ReadonlyArray<ReadonlyArray<ThemeId>> = [
  ["population", "income", "employment", "education", "energy"],
  ["cost_of_living", "health", "digital", "environment", "money"],
];
const SECTION_IDS = ["cycle", "rules", "news", "indicators", "sources"] as const;

const cardClass = "rounded-lg border border-border bg-surface";
const sectionTitleClass = "text-xl font-semibold leading-7 tracking-tight";
const sectionHintClass = "mt-1 mb-4 text-caption text-foreground-3";
const statusClass =
  "inline-flex h-6 items-center rounded-md bg-muted px-2 font-mono text-xs font-medium text-foreground-2";

export default async function MethodPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadIndicatorsOverview()]);
  const count = overview?.indicators.length ?? 0;
  const steps = t.raw("methodPage.cycle.steps") as Step[];
  const rules = t.raw("methodPage.rules.items") as Rule[];
  const newsTypes = t.raw("methodPage.news.items") as NewsType[];
  const reliability = t.raw("methodPage.news.reliability") as TitledText[];
  const sources = t.raw("methodPage.sources.items") as Source[];
  const tocLabels = t.raw("methodPage.toc") as string[];
  const published = overview
    ? new Intl.DateTimeFormat(locale, { dateStyle: "short" }).format(new Date(overview.generatedAt))
    : "";
  const kpis = [
    { label: t("methodPage.kpis.indicators"), value: String(count), isFigure: true },
    {
      label: t("methodPage.kpis.countries"),
      value: String(overview?.countryCount ?? 0),
      isFigure: true,
    },
    {
      label: t("methodPage.kpis.update"),
      value: t("methodPage.kpis.updateValue"),
      isFigure: false,
    },
    { label: t("methodPage.kpis.published"), value: published, isFigure: true },
  ];
  const tocItems = SECTION_IDS.map((id, index) => ({
    id,
    label: (tocLabels[index] ?? "").replace("{count}", String(count)),
  }));
  const indicatorsByTheme = (themeId: ThemeId) =>
    overview?.indicators.filter((row) => row.themeId === themeId) ?? [];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <div className="flex items-start justify-between gap-6">
            <div>
              <h1 className="text-display font-bold leading-10 tracking-tight">
                {t("methodPage.title")}
              </h1>

              <p className="mt-1 text-caption text-foreground-3">{t("methodPage.subtitle")}</p>
            </div>

            <Button asChild variant="outline" size="lg" className="px-3.5 font-semibold">
              <a href={SOURCE_CODE_URL} rel="noreferrer">
                <Code aria-hidden="true" />
                {t("methodPage.sourceCode")}
              </a>
            </Button>
          </div>

          <dl className="mt-6 grid grid-cols-2 border-y border-border md:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                key={kpi.label}
                className="flex flex-col gap-1 border-s border-border px-4 py-3.5 first:border-s-0 first:ps-0"
              >
                <dt className="text-xs font-medium text-foreground-3">{kpi.label}</dt>

                <dd
                  className={cn(
                    "m-0 whitespace-nowrap text-xl font-semibold leading-7",
                    kpi.isFigure && "font-mono",
                  )}
                >
                  {kpi.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 grid items-start gap-x-10 gap-y-8 lg:grid-cols-method">
            <aside className="lg:sticky lg:top-6">
              <MethodToc label={t("methodPage.tocLabel")} items={tocItems} />

              <div className="mt-4 rounded-lg border border-border bg-subtle px-4 py-3.5">
                <p className="text-caption font-semibold">{t("methodPage.ask.title")}</p>

                <p className="mt-1 text-xs text-foreground-3">{t("methodPage.ask.text")}</p>

                <Button
                  asChild
                  variant="outline"
                  className="mt-3 h-8 w-full text-caption font-semibold"
                >
                  <a href={`${SOURCE_CODE_URL}/issues/new`} rel="noreferrer">
                    {t("methodPage.ask.cta")}
                  </a>
                </Button>
              </div>
            </aside>

            <div className="flex min-w-0 flex-col gap-10">
              <section id="cycle" className="scroll-mt-6">
                <h2 className={sectionTitleClass}>
                  {"1. "}
                  {t("methodPage.cycle.title")}
                </h2>

                <p className={sectionHintClass}>{t("methodPage.cycle.subtitle")}</p>

                <article className={cn(cardClass, "p-6")}>
                  <div className="grid gap-x-5 gap-y-6 md:grid-cols-5">
                    {steps.map((step, index) => {
                      const Icon = STEP_ICONS[index] ?? Download;

                      return (
                        <div
                          key={step.name}
                          className="relative flex flex-col after:absolute after:-end-3 after:start-13 after:top-5 after:hidden after:border-t after:border-dashed after:border-border-strong md:after:block md:last:after:hidden"
                        >
                          <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-accent-soft text-accent">
                            <Icon className="size-5" aria-hidden="true" />
                          </span>

                          <span className="mt-3 whitespace-nowrap font-semibold">{step.name}</span>

                          <span className="whitespace-nowrap text-xs font-semibold leading-4 text-accent">
                            {step.when}
                          </span>

                          <p className="mt-1.5 text-caption text-foreground-2">
                            {step.text.replace("{count}", String(count))}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-6">
                    <span className="me-1 text-xs font-medium text-foreground-3">
                      {t("methodPage.cycle.footLabel")}
                    </span>

                    <span className={statusClass}>{t("methodPage.cycle.running")}</span>
                    <ChevronRight className="size-3.5 text-foreground-3" aria-hidden="true" />
                    <span className={statusClass}>{t("methodPage.cycle.review")}</span>
                    <ChevronRight className="size-3.5 text-foreground-3" aria-hidden="true" />
                    <span className={cn(statusClass, "bg-fav/10 text-fav")}>
                      {t("methodPage.cycle.published")}
                    </span>

                    <span className="text-xs font-medium text-foreground-3">
                      {t("methodPage.cycle.or")}
                    </span>

                    <span className={cn(statusClass, "bg-unfav/10 text-unfav")}>
                      {t("methodPage.cycle.rejected")}
                    </span>

                    <span className="ms-auto flex items-center gap-1.5 text-caption text-foreground-2">
                      <ShieldCheck className="size-4 text-foreground-3" aria-hidden="true" />
                      {t("methodPage.cycle.note")}
                    </span>
                  </div>
                </article>
              </section>

              <section id="rules" className="scroll-mt-6">
                <h2 className={sectionTitleClass}>
                  {"2. "}
                  {t("methodPage.rules.title")}
                </h2>

                <p className={sectionHintClass}>{t("methodPage.rules.subtitle")}</p>

                <div className="grid gap-4 md:grid-cols-2">
                  {rules.map((rule, index) => {
                    const Icon = RULE_ICONS[index] ?? Clock;
                    const accentTags = RULE_ACCENT_TAGS[index] ?? [];

                    return (
                      <article
                        key={rule.title}
                        className={cn(cardClass, "flex min-h-37.5 flex-col p-4")}
                      >
                        <div className="flex h-8 items-center gap-2.5 whitespace-nowrap font-semibold">
                          <span className="flex size-8 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
                            <Icon className="size-4" aria-hidden="true" />
                          </span>

                          {rule.title}
                        </div>

                        <p className="mt-2 text-caption text-foreground-2">{rule.text}</p>

                        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-3">
                          {rule.tags.map((tag, tagIndex) => (
                            <span
                              key={`${tag}-${tagIndex}`}
                              className={cn(
                                "inline-flex h-5.5 items-center whitespace-nowrap rounded-sm bg-muted px-2 font-mono text-xs font-medium text-foreground-2",
                                accentTags.includes(tagIndex) &&
                                  "bg-accent-soft font-semibold text-accent",
                                index === 1 && "bg-muted font-sans font-semibold text-foreground-2",
                              )}
                            >
                              {tag}
                            </span>
                          ))}

                          {(RULE_FLAGS[index] ?? []).map((iso) => (
                            <Flag key={iso} iso2={iso} />
                          ))}

                          {rule.note && (
                            <span className="text-xs text-foreground-3">{rule.note}</span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              <section id="news" className="scroll-mt-6">
                <h2 className={sectionTitleClass}>
                  {"3. "}
                  {t("methodPage.news.title")}
                </h2>

                <p className={sectionHintClass}>{t("methodPage.news.subtitle")}</p>

                <div
                  className="overflow-hidden rounded-lg border border-border bg-surface"
                  role="table"
                  aria-label={t("methodPage.news.tableLabel")}
                >
                  <div
                    className="grid h-10 grid-cols-news items-center gap-x-4 bg-subtle px-4 text-xs font-semibold text-foreground-3"
                    role="row"
                  >
                    <span>{t("methodPage.news.columns.type")}</span>
                    <span>{t("methodPage.news.columns.trigger")}</span>
                    <span>{t("methodPage.news.columns.example")}</span>
                  </div>

                  {newsTypes.map((item, index) => {
                    const { icon: Icon, tone } = NEWS_ICONS[index] ?? DEFAULT_NEWS_ICON;

                    return (
                      <div
                        key={item.type}
                        className="grid h-13 grid-cols-news items-center gap-x-4 border-t border-border px-4"
                        role="row"
                      >
                        <span className="flex items-center gap-2.5 whitespace-nowrap font-semibold">
                          <Icon className={cn("size-4", tone)} aria-hidden="true" />
                          {item.type}
                        </span>

                        <span className="text-caption text-foreground-2">{item.when}</span>

                        <span className="text-caption">{item.example}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {reliability.map((item, index) => {
                    const Icon = RELIABILITY_ICONS[index] ?? CircleCheck;

                    return (
                      <div
                        key={item.title}
                        className={cn(cardClass, "grid grid-cols-mini gap-x-3 px-4 py-3.5")}
                      >
                        <Icon className="mt-1 size-4 text-accent" aria-hidden="true" />

                        <div className="col-span-2">
                          <p className="text-caption font-semibold">{item.title}</p>

                          <p className="text-xs text-foreground-3">{item.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section id="indicators" className="scroll-mt-6">
                <h2 className={sectionTitleClass}>
                  {"4. "}
                  {t("methodPage.indicators.title", { count })}
                </h2>

                <p className={sectionHintClass}>{t("methodPage.indicators.subtitle")}</p>

                <div className="grid items-start gap-4 md:grid-cols-2">
                  {THEME_COLUMNS.map((column, columnIndex) => (
                    <div key={column.join("-")} className="flex flex-col gap-3">
                      {column.map((themeId) => {
                        const rows = indicatorsByTheme(themeId);
                        if (rows.length === 0) return null;

                        return (
                          <article key={themeId} className={cn(cardClass, "overflow-hidden")}>
                            <div className="flex h-12 items-center gap-2.5 whitespace-nowrap bg-subtle px-4">
                              <ThemeIcon themeId={themeId} className="size-4 text-foreground-2" />

                              <span className="text-caption font-semibold">
                                {t(`themes.${themeId}`)}
                              </span>

                              <span className="ms-auto text-xs font-medium text-foreground-3">
                                {themeId === "money"
                                  ? t("methodPage.indicators.sourceFindex")
                                  : t("methodPage.indicators.sourceWdi")}
                              </span>
                            </div>

                            {rows.map((row) => {
                              const Icon = DIRECTION_ICONS[row.direction];

                              return (
                                <div
                                  key={row.indicatorId}
                                  className="flex h-10 items-center justify-between gap-3 border-t border-border px-4"
                                >
                                  <span className="min-w-0">
                                    <span className="block truncate text-caption font-semibold leading-4.5">
                                      {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                                    </span>

                                    <code className="block font-mono text-micro leading-3.5 text-foreground-3">
                                      {row.indicatorId}
                                    </code>
                                  </span>

                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-foreground-2",
                                      row.direction === "neutral" && "text-foreground-3",
                                    )}
                                  >
                                    <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
                                    {t(`indicatorsPage.directionText.${row.direction}`)}
                                  </span>
                                </div>
                              );
                            })}
                          </article>
                        );
                      })}

                      {columnIndex === THEME_COLUMNS.length - 1 && (
                        <article className={cn(cardClass, "bg-subtle p-4")}>
                          <p className="text-caption font-semibold">
                            {t("methodPage.indicators.neutralTitle")}
                          </p>

                          <p className="mt-1 text-caption text-foreground-2">
                            {t("methodPage.indicators.neutralText")}
                          </p>
                        </article>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              <section id="sources" className="scroll-mt-6">
                <h2 className={sectionTitleClass}>
                  {"5. "}
                  {t("methodPage.sources.title")}
                </h2>

                <p className={sectionHintClass}>{t("methodPage.sources.subtitle")}</p>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {sources.map((source, index) => {
                    const Icon = SOURCE_ICONS[index] ?? Scale;

                    return (
                      <article
                        key={source.title}
                        className={cn(cardClass, "flex min-h-35.5 flex-col p-4")}
                      >
                        <div className="flex h-6 items-center gap-2 whitespace-nowrap font-semibold">
                          <Icon className="size-4 text-foreground-2" aria-hidden="true" />
                          {source.title}
                        </div>

                        <p className="mt-1.5 text-xs text-foreground-3">{source.text}</p>

                        <span className="mt-auto inline-flex h-5.5 items-center self-start rounded-sm bg-muted px-2 pt-0 font-mono text-xs font-semibold text-foreground-2">
                          {source.license}
                        </span>
                      </article>
                    );
                  })}
                </div>

                <div className="mt-4 flex min-h-14 flex-wrap items-center gap-3 rounded-lg bg-muted px-4 py-2">
                  <span className="text-xs font-medium text-foreground-3">
                    {t("methodPage.sources.citeLabel")}
                  </span>

                  <span className="text-caption font-medium">{t("methodPage.sources.cite")}</span>

                  <CopyTextButton
                    text={t("methodPage.sources.cite")}
                    label={t("methodPage.sources.copy")}
                    copiedLabel={t("methodPage.sources.copied")}
                    className="ms-auto"
                  />
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
