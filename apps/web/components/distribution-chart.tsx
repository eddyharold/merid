import { BAR_WIDTH } from "@/lib/ranking-view";
import type { DistributionView } from "@/lib/ranking-view";

type Props = {
  distribution: DistributionView;
  alt: string;
  worldLabel: string;
};

export function DistributionChart({ distribution, alt, worldLabel }: Props) {
  const { width, height, bins, peak, world, axis } = distribution;

  return (
    <div className="relative mt-3 h-48" role="img" aria-label={alt}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-42.5 w-full"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {bins.map((bin) => (
          <rect
            key={bin.x}
            x={bin.x}
            y={bin.y}
            width={BAR_WIDTH}
            height={bin.height}
            rx={3}
            className="fill-border-strong"
          />
        ))}

        {world && (
          <line
            x1={world.x}
            x2={world.x}
            y1={22}
            y2={height}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            className="stroke-foreground-3"
          />
        )}
      </svg>

      {world && (
        <span
          className="absolute top-0 -translate-x-1/2 whitespace-nowrap text-xs text-foreground-2"
          style={{ left: `${(world.x / width) * 100}%` }}
        >
          {worldLabel} <b className="font-mono">{world.value}</b>
        </span>
      )}

      {peak && (
        <span
          className="absolute -translate-x-1/2 font-mono text-xs text-foreground-3"
          style={{ left: `${(peak.x / width) * 100}%`, top: `${peak.y - 18}px` }}
        >
          {peak.count}
        </span>
      )}

      <div className="absolute inset-x-0 top-43.5 h-4 text-xs text-foreground-3" aria-hidden="true">
        {axis.map((tick) => (
          <span
            key={tick.percent}
            className="absolute -translate-x-1/2 whitespace-nowrap font-mono first:translate-x-0 last:-translate-x-full"
            style={{ left: `${tick.percent}%` }}
          >
            {tick.label}
          </span>
        ))}
      </div>
    </div>
  );
}
