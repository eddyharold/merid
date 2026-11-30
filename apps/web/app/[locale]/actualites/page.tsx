import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { NEWS_TYPES, THEME_IDS } from "@merid/domain";

import { wrapClass } from "@/components/button-classes";
import { NewsList } from "@/components/news-list";
import { PageShell } from "@/components/page-shell";
import { routing } from "@/i18n/routing";
import { loadNewsFeed } from "@/lib/container";
import { buildNewsCards } from "@/lib/news-cards";

const PAGE_SIZE = 12;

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

  const cards = await buildNewsCards(t, locale, feed);
  const types = NEWS_TYPES.filter((type) => cards.some((card) => card.type === type));
  const themes = THEME_IDS.filter((id) => cards.some((card) => card.themeId === id)).map((id) => ({
    id,
    name: t(`themes.${id}`),
  }));
  const latest = feed.items.reduce(
    (max, entry) => (entry.item.createdAt > max ? entry.item.createdAt : max),
    "",
  );
  const published = latest
    ? new Intl.DateTimeFormat(locale, {
        weekday: "long",
        day: "numeric",
        month: "short",
      }).format(new Date(latest))
    : "";

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <NewsList
            cards={cards}
            types={types}
            typeNames={Object.fromEntries(
              NEWS_TYPES.map((type) => [type, t(`news.sideTypes.${type}`)]),
            )}
            themes={themes}
            pageSize={PAGE_SIZE}
            heading={t("newsPage.title")}
            summary={t("newsPage.summary", { count: cards.length, date: published })}
            labels={{
              sideLabel: t("newsPage.filterLabel"),
              all: t("newsPage.all"),
              rss: t("newsPage.rss"),
              allThemes: t("newsPage.allThemes"),
              empty: t("newsPage.empty"),
              emptyHint: t("newsPage.emptyHint"),
              reset: t("newsPage.reset"),
              showMore: t("newsPage.showMore"),
              allShown: t("newsPage.allShown", { count: cards.length }),
              isNew: t("newsCard.new"),
              share: t("newsCard.share"),
              follow: t("countries.watchAdd"),
              unfollow: t("countries.watchRemove"),
              removeFilter: t("newsPage.removeFilter"),
              rowTrend: {
                fav: t("trend.favorable"),
                unfav: t("trend.unfavorable"),
                flat: t("trend.neutral"),
                none: "",
              },
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}
