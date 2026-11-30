import { ArrowDown, ArrowUp, Minus } from "lucide-react";

import type { FormattedChange, Tone } from "@/lib/format";

export type TrendLabels = Record<Tone, string>;

const ICONS = { up: ArrowUp, down: ArrowDown, flat: Minus } as const;
const TONE_CLASSES: Record<Tone, string> = {
  fav: "text-fav",
  unfav: "text-unfav",
  flat: "text-flat",
};

// Merid: iconOnly drops the figure (home indicator cards show the arrow alone, as in the design).
export function Trend({
  change,
  labels,
  iconOnly = false,
}: {
  change: FormattedChange;
  labels: TrendLabels;
  iconOnly?: boolean;
}) {
  const Icon = ICONS[change.direction];

  return (
    <span
      className={`inline-flex h-5.5 items-center gap-1 whitespace-nowrap font-mono text-xs font-semibold ${TONE_CLASSES[change.tone]}`}
    >
      <Icon className="size-3.5" strokeWidth={2} aria-hidden="true" />
      <span className={iconOnly ? "sr-only" : undefined}>{change.text}</span>
      <span className="sr-only"> {labels[change.tone]}</span>
    </span>
  );
}
