"use client";

import { useState } from "react";

import { Flag } from "@/components/flag";
import { Separator } from "@/components/separator";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Side = "left" | "right";

type Choice = { iso2: string | undefined; name: string; value: string };

export type QuizQuestionView = {
  id: string;
  indicator: string;
  year: number;
  left: Choice;
  right: Choice;
  higher: Side;
};

type Props = {
  questions: ReadonlyArray<QuizQuestionView>;
  labels: {
    progress: Readonly<Record<string, string>>;
    prompt: string;
    correct: string;
    wrong: string;
    next: string;
    finish: string;
    scoreTitle: string;
    scores: Readonly<Record<string, string>>;
    restart: string;
    empty: string;
    dataYear: Readonly<Record<string, string>>;
  };
};

const SIDES: ReadonlyArray<Side> = ["left", "right"];

export function QuizGame({ questions, labels }: Props) {
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<Side | undefined>(undefined);
  const [score, setScore] = useState(0);

  const question = questions[index];

  if (questions.length === 0) return <p className="text-foreground-3">{labels.empty}</p>;

  if (!question) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <h2 className="text-xl font-semibold">{labels.scoreTitle}</h2>
        <p className="mt-2 font-mono text-display font-semibold">{labels.scores[String(score)]}</p>

        <Button
          onClick={() => {
            setIndex(0);
            setAnswer(undefined);
            setScore(0);
          }}
          className="mt-6 px-4"
        >
          {labels.restart}
        </Button>
      </div>
    );
  }

  const isLast = index === questions.length - 1;
  const isCorrect = answer === question.higher;

  const choose = (side: Side) => {
    if (answer) return;
    setAnswer(side);
    if (side === question.higher) setScore(score + 1);
  };

  const next = () => {
    setIndex(index + 1);
    setAnswer(undefined);
  };

  return (
    <div className="rounded-lg border border-border bg-surface p-6">
      <p className="text-xs font-medium text-foreground-3">{labels.progress[String(index + 1)]}</p>

      <h2 className="mt-2 text-xl font-semibold leading-7 tracking-tight">{question.indicator}</h2>
      <p className="mt-1 flex items-center text-caption text-foreground-3">
        {labels.prompt}
        <Separator />
        {labels.dataYear[String(question.year)]}
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {SIDES.map((side) => {
          const choice = question[side];
          const isAnswer = answer === side;
          const isHigher = question.higher === side;

          return (
            <Button
              key={side}
              variant="outline"
              disabled={answer !== undefined}
              onClick={() => choose(side)}
              className={cn(
                "h-auto flex-col gap-2 p-5 text-base font-semibold disabled:opacity-100",
                answer && isHigher && "border-fav text-fav",
                answer && isAnswer && !isHigher && "border-unfav text-unfav",
              )}
            >
              <Flag iso2={choice.iso2} className="w-10" />
              {choice.name}

              {answer && <span className="font-mono text-caption font-medium">{choice.value}</span>}
            </Button>
          );
        })}
      </div>

      {answer && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p
            className={cn("text-caption font-semibold", isCorrect ? "text-fav" : "text-unfav")}
            role="status"
          >
            {isCorrect ? labels.correct : labels.wrong}
          </p>

          <Button onClick={next} className="px-4">
            {isLast ? labels.finish : labels.next}
          </Button>
        </div>
      )}
    </div>
  );
}
