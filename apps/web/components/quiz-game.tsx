"use client";

import { Check, Flame, Info, RotateCcw, Share, X } from "lucide-react";
import { useEffect, useState } from "react";

import { CopyTextButton } from "@/components/copy-text-button";
import { Flag } from "@/components/flag";
import { ThemeIcon } from "@/components/theme-icon";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ThemeId } from "@merid/domain";

type Side = "left" | "right";

type Choice = { iso2: string | undefined; name: string; region: string; value: string };

export type QuizQuestionView = {
  id: string;
  indicatorId: string;
  indicator: string;
  themeId: ThemeId;
  themeName: string;
  year: number;
  left: Choice;
  right: Choice;
  higher: Side;
};

type Answer = { question: QuizQuestionView; picked: Side; isCorrect: boolean };

type Props = {
  questions: ReadonlyArray<QuizQuestionView>;
  labels: {
    title: string;
    subtitle: string;
    newQuiz: string;
    progressLabel: string;
    questionOf: string;
    finished: string;
    good: string;
    streak: string;
    prompt: string;
    pickHint: string;
    correct: string;
    wrong: string;
    keysHint: string;
    skip: string;
    validate: string;
    source: string;
    viewRanking: string;
    next: string;
    finish: string;
    choicesLabel: string;
    dataYear: Readonly<Record<string, string>>;
    info: string;
    method: string;
    scoreTitle: string;
    scoreUnit: string;
    accuracy: string;
    bestStreak: string;
    finalStreak: string;
    themesTitle: string;
    themeResultsTitle: string;
    previousTitle: string;
    previousEmpty: string;
    answerRight: string;
    answerWrong: string;
    shareTitle: string;
    shareHint: string;
    copyText: string;
    copied: string;
    shareScore: string;
    replay: string;
    replayHint: string;
    recapTitle: string;
    recapGood: string;
    recapReview: string;
    summary: string;
    shareLine: string;
    empty: string;
  };
};

const SIDES: ReadonlyArray<Side> = ["left", "right"];
const KEYS: Readonly<Record<Side, string>> = { left: "A", right: "B" };
const PREVIOUS_LIMIT = 3;
const cardClass = "rounded-lg border border-border bg-surface";

function fill(template: string, values: Record<string, string | number>): string {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function Segments({
  total,
  answers,
  currentIndex,
}: {
  total: number;
  answers: ReadonlyArray<Answer>;
  currentIndex: number | undefined;
}) {
  return (
    <div className="flex flex-1 gap-1" aria-hidden="true">
      {Array.from({ length: total }, (_, index) => {
        const answer = answers[index];

        return (
          <i
            key={index}
            className={cn(
              "h-1.5 flex-1 rounded-full bg-muted",
              answer?.isCorrect === true && "bg-fav",
              answer?.isCorrect === false && "bg-unfav",
              !answer && index === currentIndex && "bg-accent",
            )}
          />
        );
      })}
    </div>
  );
}

function AnswerRow({ answer, labels }: { answer: Answer; labels: Props["labels"] }) {
  const winner = answer.question[answer.question.higher];
  const Icon = answer.isCorrect ? Check : X;

  return (
    <div className="flex min-h-13 items-center gap-2.5 border-t border-border py-2 first:border-t-0">
      <span
        role="img"
        aria-label={answer.isCorrect ? labels.answerRight : labels.answerWrong}
        className={cn(
          "flex size-5 flex-none items-center justify-center rounded-full text-background",
          answer.isCorrect ? "bg-fav" : "bg-unfav",
        )}
      >
        <Icon className="size-2.5" strokeWidth={3} aria-hidden="true" />
      </span>

      <div className="min-w-0">
        <div className="truncate text-caption font-semibold">{answer.question.indicator}</div>

        <div className="flex items-center gap-1.5 text-xs font-medium text-foreground-3">
          <Flag iso2={winner.iso2} className="w-4" />

          <span className="truncate">
            {winner.name}, {winner.value}
          </span>
        </div>
      </div>
    </div>
  );
}

export function QuizGame({ questions, labels }: Props) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<Side | undefined>(undefined);
  const [validated, setValidated] = useState(false);
  const [answers, setAnswers] = useState<ReadonlyArray<Answer>>([]);
  const [bestStreak, setBestStreak] = useState(0);

  const total = questions.length;
  const question = questions[index];
  const isEnd = total > 0 && index >= total;

  const streakOf = (list: ReadonlyArray<Answer>) => {
    let run = 0;
    for (
      let position = list.length - 1;
      position >= 0 && list[position]?.isCorrect;
      position -= 1
    ) {
      run += 1;
    }

    return run;
  };
  const good = answers.filter((answer) => answer.isCorrect).length;
  const streak = streakOf(answers);
  const accuracy = answers.length === 0 ? 0 : Math.round((good / answers.length) * 100);

  const validate = () => {
    if (!question || !picked || validated) return;
    const isCorrect = picked === question.higher;
    const next = [...answers, { question, picked, isCorrect }];

    setAnswers(next);
    setValidated(true);
    setBestStreak(Math.max(bestStreak, streakOf(next)));
  };

  const skip = () => {
    if (!question || validated) return;
    const wrongSide: Side = question.higher === "left" ? "right" : "left";
    const next = [...answers, { question, picked: wrongSide, isCorrect: false }];

    setAnswers(next);
    setPicked(wrongSide);
    setValidated(true);
  };

  const advance = () => {
    setIndex(index + 1);
    setPicked(undefined);
    setValidated(false);
  };

  const restart = () => {
    setIndex(0);
    setPicked(undefined);
    setValidated(false);
    setAnswers([]);
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement | null)?.closest("input, textarea, select")) return;
      const key = event.key.toLowerCase();

      if (!validated && (key === "a" || key === "b")) setPicked(key === "a" ? "left" : "right");
    };

    window.addEventListener("keydown", onKey);

    return () => window.removeEventListener("keydown", onKey);
  }, [validated]);

  if (total === 0) return <p className="text-foreground-3">{labels.empty}</p>;

  const themeResults = [...new Set(questions.map((item) => item.themeId))].map((themeId) => {
    const items = questions.filter((item) => item.themeId === themeId);
    const done = answers.filter((answer) => answer.question.themeId === themeId);

    return {
      themeId,
      name: items[0]?.themeName ?? "",
      total: items.length,
      answered: done.length,
      good: done.filter((answer) => answer.isCorrect).length,
    };
  });
  const scoreLine = fill(labels.shareLine, { good, total });
  const previous = answers.slice(-PREVIOUS_LIMIT).toReversed();
  const header = (
    <div className="mb-6 flex min-h-18 items-start justify-between gap-4">
      <div>
        <h1 className="text-display font-bold leading-10 tracking-tight">{labels.title}</h1>

        <p className="mt-1 text-caption text-foreground-3">{labels.subtitle}</p>
      </div>

      <Button variant="outline" size="lg" className="px-3.5 font-semibold" onClick={restart}>
        <RotateCcw aria-hidden="true" />

        {labels.newQuiz}
      </Button>
    </div>
  );
  const progress = (
    <div
      className={cn(cardClass, "flex min-h-18 items-center gap-5 px-5")}
      aria-label={labels.progressLabel}
    >
      <span className="whitespace-nowrap text-caption font-semibold">
        {isEnd ? labels.finished : fill(labels.questionOf, { position: index + 1, total })}
      </span>

      <Segments total={total} answers={answers} currentIndex={isEnd ? undefined : index} />

      <span className="flex items-center gap-1.5 whitespace-nowrap text-caption">
        <Check className="size-4 text-fav" aria-hidden="true" />

        <b className="font-mono">{good}</b>

        <span className="text-foreground-3">{labels.good}</span>
      </span>

      <span className="flex items-center gap-1.5 whitespace-nowrap text-caption">
        <Flame className="size-4 text-new" aria-hidden="true" />

        <span className="text-foreground-3">{labels.streak}</span>

        <b className="font-mono">{streak}</b>
      </span>
    </div>
  );
  const rail = (
    <aside className="flex min-w-0 flex-col gap-4">
      <div className={cn(cardClass, "p-5")}>
        <div className="flex h-6 items-center justify-between">
          <h2 className="text-base font-semibold">{labels.scoreTitle}</h2>
        </div>

        <div className="mt-3 flex items-baseline gap-2">
          <span className="font-mono text-metric font-semibold leading-11 tracking-tight">
            {good}
            <span className="text-foreground-3 text-3xl"> / {total}</span>
          </span>

          <span className="text-caption text-foreground-3">{labels.scoreUnit}</span>
        </div>

        <div className="mt-3 grid h-10 grid-cols-3">
          {[
            [labels.accuracy, `${accuracy} %`],
            [labels.streak, String(streak)],
            [labels.bestStreak, String(bestStreak)],
          ].map(([label, value]) => (
            <div key={label} className="border-s border-border ps-3 first:border-s-0 first:ps-0">
              <div className="text-xs font-medium text-foreground-3">{label}</div>

              <div className="font-mono text-base font-semibold">{value}</div>
            </div>
          ))}
        </div>
      </div>

      <div className={cn(cardClass, "p-5")}>
        <h2 className="flex h-6 items-center text-base font-semibold">{labels.themesTitle}</h2>

        <div className="mt-2">
          {themeResults.map((theme) => {
            const isCurrent = !isEnd && question?.themeId === theme.themeId;

            return (
              <div
                key={theme.themeId}
                className={cn(
                  "flex h-9 items-center gap-2.5",
                  isCurrent ? "text-accent" : "text-foreground",
                )}
              >
                <ThemeIcon
                  themeId={theme.themeId}
                  className={cn("size-4", isCurrent ? "text-accent" : "text-foreground-3")}
                />

                <span className="min-w-0 flex-1 truncate text-caption font-semibold">
                  {theme.name}
                </span>

                <span
                  className="h-1.5 w-18 overflow-hidden rounded-full bg-muted"
                  aria-hidden="true"
                >
                  <i
                    className={cn(
                      "block h-full rounded-full",
                      isCurrent ? "bg-accent" : "bg-foreground-3",
                    )}
                    style={{ width: `${(theme.answered / theme.total) * 100}%` }}
                  />
                </span>

                <span className="w-11 text-end font-mono text-xs font-medium text-foreground-3">
                  {theme.answered}/{theme.total}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className={cn(cardClass, "p-5")}>
        <h2 className="flex h-6 items-center text-base font-semibold">{labels.previousTitle}</h2>

        <div className="mt-2">
          {previous.length === 0 ? (
            <p className="py-3 text-caption text-foreground-3">{labels.previousEmpty}</p>
          ) : (
            previous.map((answer) => (
              <AnswerRow key={answer.question.id} answer={answer} labels={labels} />
            ))
          )}
        </div>
      </div>

      <div className={cn(cardClass, "p-5")}>
        <div className="flex h-6 items-center justify-between">
          <h2 className="text-base font-semibold">{labels.shareTitle}</h2>

          <span className="text-xs font-medium text-foreground-3">{labels.shareHint}</span>
        </div>

        <div className="mt-3 rounded-lg border border-border bg-subtle px-3 py-2">
          <div className="text-xs font-medium text-foreground-3">Merid</div>

          <div className="mt-1 text-caption font-semibold">{scoreLine}</div>

          <div className="mt-1.5 flex gap-0.75" aria-hidden="true">
            {Array.from({ length: total }, (_, position) => (
              <i
                key={position}
                className={cn(
                  "size-3 rounded-xs border border-border-strong bg-muted",
                  answers[position]?.isCorrect === true && "border-fav bg-fav",
                  answers[position]?.isCorrect === false && "border-unfav bg-unfav",
                )}
              />
            ))}
          </div>
        </div>

        <CopyTextButton
          text={`Merid\n${scoreLine}`}
          label={labels.copyText}
          copiedLabel={labels.copied}
          className="mt-3 w-full justify-center"
        />
      </div>
    </aside>
  );

  return (
    <>
      {header}

      <div className="grid items-start gap-x-8 gap-y-6 xl:grid-cols-country">
        <div className="flex min-w-0 flex-col gap-4">
          {progress}

          {isEnd ? (
            <>
              <article className={cn(cardClass, "flex flex-col p-6")}>
                <div className="flex h-6 items-center gap-2.5">
                  <span className="inline-flex h-5.5 items-center rounded-sm bg-muted px-2 text-xs font-semibold text-foreground-2">
                    {labels.finished}
                  </span>
                </div>

                <div className="mt-3 flex items-baseline gap-2.5">
                  <span className="font-mono text-metric font-semibold leading-11 tracking-tight">
                    {good}
                    <span className="text-foreground-3 text-3xl"> / {total}</span>
                  </span>

                  <span className="text-caption text-foreground-3">{labels.scoreUnit}</span>
                </div>

                <div className="mt-3 grid h-10 grid-cols-3">
                  {[
                    [labels.accuracy, `${accuracy} %`],
                    [labels.finalStreak, String(streak)],
                    [labels.bestStreak, String(bestStreak)],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="border-s border-border ps-3 first:border-s-0 first:ps-0"
                    >
                      <div className="text-xs font-medium text-foreground-3">{label}</div>

                      <div className="font-mono text-base font-semibold">{value}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <div className="text-xs font-medium text-foreground-3">
                    {labels.themeResultsTitle}
                  </div>

                  {themeResults.map((theme) => (
                    <div key={theme.themeId} className="flex h-8 items-center gap-2.5">
                      <ThemeIcon themeId={theme.themeId} className="size-4 text-foreground-3" />

                      <span className="min-w-0 flex-1 truncate text-caption font-semibold">
                        {theme.name}
                      </span>

                      <span
                        className="h-1.5 w-35 overflow-hidden rounded-full bg-muted"
                        aria-hidden="true"
                      >
                        <i
                          className={cn(
                            "block h-full rounded-full",
                            theme.good === theme.total ? "bg-accent" : "bg-foreground-3",
                          )}
                          style={{ width: `${(theme.good / theme.total) * 100}%` }}
                        />
                      </span>

                      <span className="w-16 text-end font-mono text-xs font-medium text-foreground-2">
                        {theme.good}/{theme.total}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-foreground-3">{labels.replayHint}</span>

                  <div className="flex gap-2">
                    <CopyTextButton
                      text={`Merid\n${scoreLine}`}
                      label={labels.shareScore}
                      copiedLabel={labels.copied}
                      icon={<Share aria-hidden="true" />}
                      className="h-10 px-3.5"
                    />

                    <Button size="lg" className="px-3.5 font-semibold" onClick={restart}>
                      <RotateCcw aria-hidden="true" />

                      {labels.replay}
                    </Button>
                  </div>
                </div>
              </article>

              <article className={cn(cardClass, "p-6")}>
                <div className="flex h-6 items-center justify-between">
                  <h2 className="text-base font-semibold">{fill(labels.recapTitle, { total })}</h2>

                  <span className="text-xs font-medium text-foreground-3">
                    <b className="font-mono">{good}</b> {labels.recapGood}
                    <span
                      className="mx-2 inline-block h-3 w-px bg-border-strong align-middle"
                      aria-hidden="true"
                    />
                    <b className="font-mono">{total - good}</b> {labels.recapReview}
                  </span>
                </div>

                <div className="mt-2 grid gap-x-6 md:grid-cols-2">
                  {answers.map((answer) => (
                    <AnswerRow key={answer.question.id} answer={answer} labels={labels} />
                  ))}
                </div>
              </article>
            </>
          ) : (
            question && (
              <article className={cn(cardClass, "flex flex-col p-6")}>
                <div className="flex h-10 items-center gap-3">
                  <span className="flex size-10 flex-none items-center justify-center rounded-lg bg-muted text-foreground-2">
                    <ThemeIcon themeId={question.themeId} className="size-5" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="truncate text-caption font-semibold">
                      {question.themeName}
                      <span
                        className="mx-2 inline-block h-3 w-px bg-border-strong align-middle"
                        aria-hidden="true"
                      />
                      {question.indicator}
                    </div>

                    <div className="text-xs font-medium text-foreground-3">
                      {labels.dataYear[String(question.year)]}
                    </div>
                  </div>
                </div>

                <h2 className="mt-4 text-xl font-semibold leading-7 tracking-tight">
                  {labels.prompt}
                </h2>

                <p
                  className={cn(
                    "mt-1 text-caption",
                    !validated && "text-foreground-3",
                    validated && picked === question.higher && "font-semibold text-fav",
                    validated && picked !== question.higher && "font-semibold text-unfav",
                  )}
                  role="status"
                >
                  {validated
                    ? picked === question.higher
                      ? fill(labels.correct, {
                          country: question[question.higher].name,
                          value: question[question.higher].value,
                        })
                      : fill(labels.wrong, {
                          country: question[question.higher].name,
                          value: question[question.higher].value,
                        })
                    : labels.pickHint}
                </p>

                <div
                  className="mt-5 grid gap-3 sm:grid-cols-2"
                  role="radiogroup"
                  aria-label={labels.choicesLabel}
                >
                  {SIDES.map((side) => {
                    const choice = question[side];
                    const isPicked = picked === side;
                    const isRight = question.higher === side;

                    return (
                      <button
                        key={side}
                        type="button"
                        role="radio"
                        aria-checked={isPicked}
                        disabled={validated}
                        onClick={() => setPicked(side)}
                        className={cn(
                          "flex h-18 items-center gap-3 rounded-lg border border-border-strong bg-surface px-4 text-start disabled:cursor-default",
                          !validated &&
                            isPicked &&
                            "border-accent bg-accent-soft ring-1 ring-inset ring-accent",
                          validated && isRight && "border-fav bg-fav/10 ring-1 ring-inset ring-fav",
                          validated &&
                            isPicked &&
                            !isRight &&
                            "border-unfav bg-unfav/10 ring-1 ring-inset ring-unfav",
                        )}
                      >
                        {validated ? (
                          <span
                            className={cn(
                              "flex size-4.5 flex-none items-center justify-center rounded-full border-2 border-border",
                              isRight && "border-transparent bg-fav text-surface",
                              isPicked && !isRight && "border-transparent bg-unfav text-surface",
                            )}
                            aria-hidden="true"
                          >
                            {isRight && <Check className="size-3" strokeWidth={3} />}

                            {isPicked && !isRight && <X className="size-3" strokeWidth={3} />}
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "size-4.5 flex-none rounded-full border-2 border-border-strong",
                              isPicked && "border-accent bg-accent ring-3 ring-inset ring-surface",
                            )}
                            aria-hidden="true"
                          />
                        )}

                        <Flag iso2={choice.iso2} />

                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{choice.name}</span>

                          <span className="block truncate text-xs font-medium text-foreground-3">
                            {choice.region}
                          </span>
                        </span>

                        {validated ? (
                          <span className="whitespace-nowrap font-mono text-lead font-semibold">
                            {choice.value}
                          </span>
                        ) : (
                          <kbd className="flex h-5.5 min-w-5.5 items-center justify-center rounded-sm border border-border-strong px-1.5 font-mono text-micro font-semibold text-foreground-3">
                            {KEYS[side]}
                          </kbd>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                  {validated ? (
                    <>
                      <span className="text-xs font-medium text-foreground-3">
                        {fill(labels.source, { year: question.year })}
                      </span>

                      <div className="flex gap-2">
                        <Button
                          asChild
                          variant="outline"
                          size="lg"
                          className="px-3.5 font-semibold"
                        >
                          <Link href={`/classements/${question.indicatorId}`}>
                            {labels.viewRanking}
                          </Link>
                        </Button>

                        <Button
                          size="lg"
                          className="px-3.5 font-semibold"
                          onClick={advance}
                          autoFocus
                        >
                          {index === total - 1 ? labels.finish : labels.next}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-medium text-foreground-3">
                        {labels.keysHint}
                      </span>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="lg"
                          className="px-3.5 font-semibold"
                          onClick={skip}
                        >
                          {labels.skip}
                        </Button>

                        <Button
                          size="lg"
                          className="px-3.5 font-semibold"
                          disabled={!picked}
                          onClick={validate}
                        >
                          {labels.validate}
                        </Button>
                      </div>
                    </>
                  )}
                </div>
              </article>
            )
          )}

          <div className={cn(cardClass, "flex min-h-13 items-center gap-2.5 bg-subtle px-5 py-3")}>
            <Info className="size-4 flex-none text-foreground-3" aria-hidden="true" />

            <span className="min-w-0 flex-1 text-caption text-foreground-2">{labels.info}</span>

            <Link
              href="/methode"
              className="whitespace-nowrap text-caption font-semibold text-accent"
            >
              {labels.method}
            </Link>
          </div>
        </div>

        {rail}
      </div>
    </>
  );
}
