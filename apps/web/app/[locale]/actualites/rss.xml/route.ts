import { getTranslations } from "next-intl/server";

import { routing } from "@/i18n/routing";
import { loadNewsFeed } from "@/lib/container";
import { buildUnitLabels } from "@/lib/labels";
import { describeNews } from "@/lib/news-view";

export const dynamic = "force-static";

const FEED_ITEMS = 50;
const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [t, feed] = await Promise.all([getTranslations({ locale }), loadNewsFeed()]);
  const unitLabels = buildUnitLabels(t);
  const items = (feed?.items ?? []).slice(0, FEED_ITEMS).map((entry) => {
    const { text } = describeNews(t, locale, unitLabels, entry);
    const link = `${SITE_URL}/${locale}/actualites`;

    return [
      "    <item>",
      `      <title>${escapeXml(text)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="false">${escapeXml(entry.item.id)}</guid>`,
      `      <pubDate>${new Date(entry.item.createdAt).toUTCString()}</pubDate>`,
      "    </item>",
    ].join("\n");
  });
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    `    <title>${escapeXml(t("newsPage.title"))}</title>`,
    `    <link>${escapeXml(`${SITE_URL}/${locale}/actualites`)}</link>`,
    `    <description>${escapeXml(t("newsPage.subtitle"))}</description>`,
    `    <language>${locale}</language>`,
    ...items,
    "  </channel>",
    "</rss>",
  ].join("\n");

  return new Response(body, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
