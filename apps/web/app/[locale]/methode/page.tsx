import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview } from "@/lib/container";
import { toMessageKey } from "@/lib/format";

type Section = { id: string; title: string; body: string[] };

export default async function MethodPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, overview] = await Promise.all([getTranslations(), loadIndicatorsOverview()]);
  const sections = t.raw("methodPage.sections") as Section[];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("methodPage.title")}
          </h1>
          <p className="mt-1 mb-8 text-caption text-foreground-3">{t("methodPage.subtitle")}</p>

          <div className="grid items-start gap-8 lg:grid-cols-method">
            <nav className="lg:sticky lg:top-6" aria-label={t("methodPage.tocLabel")}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-foreground-3">
                {t("methodPage.tocLabel")}
              </p>

              <ul className="flex flex-col gap-1.5 text-caption">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a href={`#${section.id}`} className="text-foreground-2 hover:text-foreground">
                      {section.title}
                    </a>
                  </li>
                ))}

                {overview && (
                  <li>
                    <a href="#indicators" className="text-foreground-2 hover:text-foreground">
                      {t("methodPage.indicatorsTitle")}
                    </a>
                  </li>
                )}
              </ul>
            </nav>

            <div className="flex min-w-0 max-w-3xl flex-col gap-10">
              {sections.map((section) => (
                <article key={section.id} id={section.id} className="scroll-mt-6">
                  <h2 className="text-xl font-semibold leading-7 tracking-tight">
                    {section.title}
                  </h2>

                  {section.body.map((paragraph) => (
                    <p key={paragraph} className="mt-3 text-lead text-foreground-2">
                      {paragraph}
                    </p>
                  ))}
                </article>
              ))}

              {overview && (
                <article id="indicators" className="scroll-mt-6">
                  <h2 className="text-xl font-semibold leading-7 tracking-tight">
                    {t("methodPage.indicatorsTitle")}
                  </h2>
                  <p className="mt-3 mb-4 text-caption text-foreground-3">
                    {t("methodPage.indicatorsNote")}
                  </p>

                  <div className="overflow-x-auto rounded-lg border border-border bg-surface">
                    <table className="w-full min-w-120 text-start">
                      <thead>
                        <tr className="h-10 bg-subtle text-sm text-foreground-3">
                          <th className="px-4 text-start font-semibold">
                            {t("methodPage.columns.code")}
                          </th>
                          <th className="px-4 text-start font-semibold">
                            {t("methodPage.columns.indicator")}
                          </th>
                          <th className="px-4 text-start font-semibold">
                            {t("methodPage.columns.theme")}
                          </th>
                          <th className="px-4 text-start font-semibold">
                            {t("methodPage.columns.direction")}
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {overview.indicators.map((row) => (
                          <tr key={row.indicatorId} className="h-11 border-t border-border">
                            <td className="px-4 font-mono text-xs text-foreground-2">
                              {row.indicatorId}
                            </td>
                            <td className="px-4">
                              <Link
                                href={`/classements/${row.indicatorId}`}
                                className="font-medium hover:underline"
                              >
                                {t(`indicators.${toMessageKey(row.indicatorId)}`)}
                              </Link>
                            </td>
                            <td className="px-4 text-foreground-2">{t(`themes.${row.themeId}`)}</td>
                            <td className="px-4 text-foreground-2">
                              {t(`indicatorsPage.directionText.${row.direction}`)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>
              )}
            </div>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
