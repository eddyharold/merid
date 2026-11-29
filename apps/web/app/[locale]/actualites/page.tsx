import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { NEWS_TYPES } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { NewsList } from "@/components/news-list";
import { PageShell } from "@/components/page-shell";
import { routing } from "@/i18n/routing";
import { loadNewsFeed } from "@/lib/container";
import { buildCountryNamer, buildUnitLabels } from "@/lib/labels";
import { describeNews } from "@/lib/news-view";

const PAGE_SIZE = 20;

export default async function NewsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, feed] = await Promise.all([getTranslations(), loadNewsFeed()]);

  if (!feed) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const unitLabels = buildUnitLabels(t);
  const countryName = buildCountryNamer(locale);
  const dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const rows = feed.items.map((entry) => ({
    id: entry.item.id,
    type: entry.item.type,
    ...describeNews(t, locale, unitLabels, entry),
    date: dateFormat.format(new Date(entry.item.createdAt)),
    iso2: entry.country?.iso2,
    countryCode: entry.country?.code,
    countryName: entry.country && countryName(entry.country.iso2, entry.country.name),
  }));
  const types = NEWS_TYPES.filter((type) => rows.some((row) => row.type === type));

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("newsPage.title")}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("newsPage.subtitle")}</p>

          <NewsList
            rows={rows}
            types={types}
            typeNames={Object.fromEntries(
              NEWS_TYPES.map((type) => [type, t(`news.types.${type}`)]),
            )}
            pageSize={PAGE_SIZE}
            labels={{
              filterLabel: t("newsPage.filterLabel"),
              all: t("newsPage.all"),
              empty: t("newsPage.empty"),
              showMore: t("newsPage.showMore"),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}
