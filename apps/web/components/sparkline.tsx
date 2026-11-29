import { useId } from "react";

import { SPARKLINE_HEIGHT, SPARKLINE_WIDTH } from "@/lib/chart";
import type { SparklineGeometry } from "@/lib/chart";

const TONE = { fav: "text-fav", unfav: "text-unfav", flat: "text-flat" } as const;

type Props = {
  geometry: SparklineGeometry;
  tone: keyof typeof TONE;
  label?: string;
  className?: string;
};

export function Sparkline({ geometry, tone, label, className }: Props) {
  const gradient = useId();

  return (
    <svg
      className={`${TONE[tone]} ${className ?? ""}`}
      width={SPARKLINE_WIDTH}
      height={SPARKLINE_HEIGHT}
      viewBox={`0 0 ${SPARKLINE_WIDTH} ${SPARKLINE_HEIGHT}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity={0.28} />
          <stop offset="1" stopColor="currentColor" stopOpacity={0} />
        </linearGradient>
      </defs>

      <path d={geometry.area} fill={`url(#${gradient})`} />

      <path
        d={geometry.line}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}
