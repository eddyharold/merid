import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { wrapClass } from "@/components/button-classes";
import { PageShell } from "@/components/page-shell";
import { QuizGame } from "@/components/quiz-game";
import { routing } from "@/i18n/routing";
import { loadCountriesOverview, loadIndicatorsOverview, loadQuizQuestions } from "@/lib/container";
import { formatValue, joinValue, toMessageKey } from "@/lib/format";
import { buildCountryNamer, buildUnitLabels } from "@/lib/labels";

export default async function QuizPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [t, questions, overview, countries] = await Promise.all([
    getTranslations(),
    loadQuizQuestions(),
    loadIndicatorsOverview(),
    loadCountriesOverview(),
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
  const regionOf = new Map(
    (countries?.countries ?? []).map((summary) => [summary.country.code, summary.regionName ?? ""]),
  );
  const total = questions.length;
  const views = questions.flatMap((question) => {
    const indicator = overview.indicators.find((row) => row.indicatorId === question.indicatorId);
    if (!indicator) return [];
    const choice = (side: "left" | "right") => {
      const { country, value } = question[side];

      return {
        iso2: country.iso2,
        name: countryName(country.iso2, country.name),
        region: regionOf.get(country.code) ?? "",
        value: joinValue(
          formatValue(value, indicator.unit, indicator.decimals, locale, unitLabels),
        ),
      };
    };

    return [
      {
        id: `${question.indicatorId}-${question.left.country.code}-${question.right.country.code}`,
        indicatorId: question.indicatorId,
        indicator: t(`indicators.${toMessageKey(question.indicatorId)}`),
        themeId: indicator.themeId,
        themeName: t(`themes.${indicator.themeId}`),
        year: question.year,
        left: choice("left"),
        right: choice("right"),
        higher: question.left.value > question.right.value ? ("left" as const) : ("right" as const),
      },
    ];
  });
  const years = [...new Set(views.map((view) => view.year))];

  return (
    <PageShell locale={locale}>
      <section className="pt-8">
        <div className={wrapClass}>
          <QuizGame
            questions={views}
            labels={{
              title: t("quizPage.title"),
              subtitle: t("quizPage.subtitle", { count: total }),
              newQuiz: t("quizPage.newQuiz"),
              progressLabel: t("quizPage.progressLabel"),
              questionOf: t.raw("quizPage.questionOf") as string,
              finished: t("quizPage.finished"),
              good: t("quizPage.good"),
              streak: t("quizPage.streak"),
              prompt: t("quizPage.prompt"),
              pickHint: t("quizPage.pickHint"),
              correct: t.raw("quizPage.correct") as string,
              wrong: t.raw("quizPage.wrong") as string,
              keysHint: t("quizPage.keysHint"),
              skip: t("quizPage.skip"),
              validate: t("quizPage.validate"),
              source: t.raw("quizPage.source") as string,
              viewRanking: t("quizPage.viewRanking"),
              next: t("quizPage.next"),
              finish: t("quizPage.finish"),
              choicesLabel: t("quizPage.choicesLabel"),
              dataYear: Object.fromEntries(
                years.map((year) => [String(year), t("country.dataYear", { year })]),
              ),
              info: t("quizPage.info"),
              method: t("quizPage.method"),
              scoreTitle: t("quizPage.scoreTitle"),
              scoreUnit: t("quizPage.scoreUnit"),
              accuracy: t("quizPage.accuracy"),
              bestStreak: t("quizPage.bestStreak"),
              finalStreak: t("quizPage.finalStreak"),
              themesTitle: t("quizPage.themesTitle"),
              themeResultsTitle: t("quizPage.themeResultsTitle"),
              previousTitle: t("quizPage.previousTitle"),
              previousEmpty: t("quizPage.previousEmpty"),
              answerRight: t("quizPage.answerRight"),
              answerWrong: t("quizPage.answerWrong"),
              shareTitle: t("quizPage.shareTitle"),
              shareHint: t("quizPage.shareHint"),
              copyText: t("quizPage.copyText"),
              copied: t("quizPage.copied"),
              shareScore: t("quizPage.shareScore"),
              replay: t("quizPage.replay"),
              replayHint: t("quizPage.replayHint"),
              recapTitle: t.raw("quizPage.recapTitle") as string,
              recapGood: t("quizPage.recapGood"),
              recapReview: t("quizPage.recapReview"),
              summary: t("quizPage.summary"),
              shareLine: t.raw("quizPage.shareLine") as string,
              empty: t("quizPage.empty"),
            }}
          />
        </div>
      </section>
    </PageShell>
  );
}
