import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { QuizGame } from "@/components/quiz-game";
import { routing } from "@/i18n/routing";
import { loadIndicatorsOverview, loadQuizQuestions } from "@/lib/container";
import { formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildUnitLabels } from "@/lib/labels";

export default async function QuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, questions, overview] = await Promise.all([
    getTranslations(),
    loadQuizQuestions(),
    loadIndicatorsOverview(),
  ]);

  if (!questions || !overview) {
    return (
      <PageShell locale={locale}>
        <p className={`${wrapClass} py-24 text-center text-foreground-3`}>{t("home.empty")}</p>
      </PageShell>
    );
  }

  const countryName = buildCountryNamer(locale);
  const unitLabels = buildUnitLabels(t);
  const total = questions.length;
  const views = questions.map((question) => {
    const indicator = overview.indicators.find((row) => row.indicatorId === question.indicatorId);
    const choice = (side: "left" | "right") => {
      const { country, value } = question[side];

      return {
        iso2: country.iso2,
        name: countryName(country.iso2, country.name),
        value: indicator
          ? joinValue(formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels))
          : String(value),
      };
    };

    return {
      id: `${question.indicatorId}-${question.left.country.code}-${question.right.country.code}`,
      indicator: t(`indicators.${toMessageKey(question.indicatorId)}`),
      year: question.year,
      left: choice("left"),
      right: choice("right"),
      higher: question.left.value > question.right.value ? ("left" as const) : ("right" as const),
    };
  });
  const years = [...new Set(views.map((view) => view.year))];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={`${wrapClass} max-w-3xl`}>
          <h1 className="text-display font-bold leading-10 tracking-tight">
            {t("quizPage.title")}
          </h1>
          <p className="mt-1 mb-6 text-caption text-foreground-3">{t("quizPage.subtitle")}</p>

          <QuizGame
            questions={views}
            labels={{
              progress: Object.fromEntries(
                Array.from({ length: total }, (_, position) => [
                  String(position + 1),
                  t("quizPage.progress", { position: position + 1, total }),
                ]),
              ),
              prompt: t("quizPage.prompt"),
              correct: t("quizPage.correct"),
              wrong: t("quizPage.wrong"),
              next: t("quizPage.next"),
              finish: t("quizPage.finish"),
              scoreTitle: t("quizPage.scoreTitle"),
              scores: Object.fromEntries(
                Array.from({ length: total + 1 }, (_, score) => [
                  String(score),
                  t("quizPage.score", { score, total }),
                ]),
              ),
              restart: t("quizPage.restart"),
              empty: t("quizPage.empty"),
              dataYear: Object.fromEntries(
                years.map((year) => [String(year), t("country.dataYear", { year })]),
              ),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}
