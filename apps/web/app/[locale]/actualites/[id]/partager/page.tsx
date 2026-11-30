import { ArrowRight } from "lucide-react";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { NewsHeader } from "@/components/news-header";
import { PageShell } from "@/components/page-shell";
import { ShareStudio } from "@/components/share-studio";
import type { ShareChart, ShareFormat, ShareImageData } from "@/components/share-image";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadNewsFeed } from "@/lib/container";
import { formatChange, formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildUnitLabels } from "@/lib/labels";
import { buildNewsCards } from "@/lib/news-cards";
import { buildNewsChart, loadNewsDetail } from "@/lib/news-detail";
import type { NewsChart } from "@/lib/news-detail";
import { NETWORK_IDS } from "@/components/network-icons";

type Params = { locale: string; id: string };

const CHART_SIZES: Record<
  ShareFormat,
  { width: number; height: number; plotWidth: number; padding: { top: number; bottom: number } }
> = {
  landscape: { width: 332, height: 272, plotWidth: 332, padding: { top: 24, bottom: 8 } },
  square: { width: 200, height: 52, plotWidth: 200, padding: { top: 4, bottom: 4 } },
  story: { width: 112, height: 36, plotWidth: 112, padding: { top: 3, bottom: 3 } },
};

export async function generateStaticParams() {
  const feed = await loadNewsFeed();

  return routing.locales.flatMap((locale) =>
    (feed?.items ?? []).map((entry) => ({ locale, id: entry.item.id })),
  );
}

function toShareChart(chart: NewsChart | undefined): ShareChart | undefined {
  return chart && { line: chart.line, area: chart.area, end: chart.end, targetY: chart.targetY };
}

export default async function NewsSharePage({ params }: { params: Promise<Params> }) {
  const { locale, id } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, detail] = await Promise.all([getTranslations(), loadNewsDetail(id)]);
  if (!detail) notFound();

  const { entry, indicator, own, feed } = detail;
  const { item } = entry;
  const unitLabels = buildUnitLabels(t);
  const countryName = buildCountryNamer(locale);
  const format = (value: number) =>
    joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels));
  const [card] = await buildNewsCards(t, locale, { generatedAt: feed.generatedAt, items: [entry] });
  if (!card) notFound();

  const indicatorName = t(`indicators.${toMessageKey(indicator.id)}`);
  const country = entry.country && {
    code: entry.country.code,
    iso2: entry.country.iso2,
    name: countryName(entry.country.iso2, entry.country.name),
  };
  const ordinal = (n: number) => t("newsCard.ordinal", { n });
  const places = typeof item.params.places === "number" ? item.params.places : 0;
  const rank = typeof item.params.rank === "number" ? item.params.rank : own?.rank;
  const isUp = item.params.direction !== "down";
  const total = Number(item.params.total ?? own?.rankTotal ?? 0);
  const oldValue = typeof item.params.oldValue === "number" ? item.params.oldValue : undefined;
  const newValue = typeof item.params.newValue === "number" ? item.params.newValue : undefined;
  const change =
    own?.change1y &&
    formatChange(own.change1y, indicator.direction, indicator.unit, locale, t("trend.points"));

  const isRank = item.type === "rank_change" && rank !== undefined;
  const big = isRank
    ? ordinal(rank)
    : newValue !== undefined
      ? format(newValue)
      : own
        ? format(own.value)
        : "";
  const was = isRank
    ? ordinal(isUp ? rank + places : rank - places)
    : oldValue === undefined
      ? undefined
      : format(oldValue);
  const deltaText = isRank
    ? `${isUp ? "+" : "−"}${t("newsItem.places", { count: places })}`
    : change?.text;
  const detailText = isRank
    ? t("share.rankDetail", { total })
    : t("share.valueDetail", { indicator: indicatorName, year: item.year });
  const date = new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date(item.createdAt),
  );
  const path = `/${locale}/actualites/${item.id}`;
  const worldValue = own?.groups.world;
  const series = own?.series ?? [];
  const chartFor = (formatKey: ShareFormat) =>
    own
      ? toShareChart(buildNewsChart(series, worldValue, locale, CHART_SIZES[formatKey]))
      : undefined;
  const data: ShareImageData = {
    iso2: country?.iso2,
    countryName: country?.name ?? "",
    indicatorName,
    title: card.title,
    big,
    was,
    deltaText,
    detail: detailText,
    header: t("share.header", { date }),
    source: t("share.source", { year: item.year }),
    shortSource: t("share.shortSource", { year: item.year }),
    reference: item.id,
    worldLabel:
      worldValue === undefined ? undefined : t("newsItem.world", { value: format(worldValue) }),
    endLabel: own ? format(own.value) : "",
    startYear: String(series[0]?.[0] ?? ""),
    endYear: String(series.at(-1)?.[0] ?? ""),
    charts: {
      landscape: chartFor("landscape"),
      square: chartFor("square"),
      story: chartFor("story"),
    },
  };

  return (
    <PageShell locale={locale}>
      <section className="pt-6">
        <div className={wrapClass}>
          <div className="grid grid-cols-1">
            <NewsHeader
              id={item.id}
              themeId={indicator.themeId}
              theme={card.theme}
              country={country}
              title={card.title}
              sub={`${indicatorName}, ${item.year}`}
              date={date}
              shareActive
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
          </div>

          <ShareStudio
            type={item.type}
            data={data}
            text={card.title}
            path={path}
            alt={t("share.alt", { title: card.title })}
            labels={{
              preview: t("share.preview"),
              formatLabel: t("share.format"),
              formats: {
                landscape: t("share.formats.landscape"),
                square: t("share.formats.square"),
                story: t("share.formats.story"),
              },
              formatSizes: {
                landscape: "1200 × 630",
                square: "1080 × 1080",
                story: "1080 × 1920",
              },
              formatUses: {
                landscape: t("share.uses.landscape"),
                square: t("share.uses.square"),
                story: t("share.uses.story"),
              },
              themeTitle: t("share.themeTitle"),
              light: t("share.light"),
              dark: t("share.dark"),
              emojis: t("share.emojis"),
              emojisHint: t("share.emojisHint"),
              textTitle: t("share.textTitle"),
              template: t("share.template"),
              download: t("share.download"),
              copyText: t("share.copyText"),
              textCopied: t("share.textCopied"),
              copyLink: t("newsItem.copyLink"),
              linkCopied: t("newsItem.copied"),
              shareOn: t("share.shareOn"),
              networkNames: Object.fromEntries(
                NETWORK_IDS.map((network) => [network, t(`share.networks.${network}`)]),
              ) as Record<(typeof NETWORK_IDS)[number], string>,
              shareOnNetwork: t("share.shareOnNetwork", { network: "{network}" }),
            }}
          />

          <Button
            asChild
            variant="outline"
            className="mt-4 w-full max-w-90 justify-between px-3.5 font-semibold lg:ms-auto"
          >
            <Link href={`/actualites/${item.id}`}>
              {t("share.readFull")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </section>
    </PageShell>
  );
}
