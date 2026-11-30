import { Flag } from "@/components/flag";
import { Separator } from "@/components/separator";
import { Trend } from "@/components/trend";
import type { TrendLabels } from "@/components/trend";
import { Link } from "@/i18n/navigation";
import type { ChartGeometry } from "@/lib/chart";
import type { FormattedChange } from "@/lib/format";

type CountryLine = { key: string; iso2: string | undefined; name: string; value: string };
type GainLine = { key: string; iso2: string | undefined; name: string; change: FormattedChange };

export type ThemeIndicatorView = {
  id: string;
  name: string;
  href: string;
  world: string;
  change: FormattedChange | undefined;
  facts: ReadonlyArray<string>;
  chart: ChartGeometry | undefined;
  chartAlt: string;
  worldMark: string;
  top: ReadonlyArray<CountryLine>;
  topRanks: string;
  bottom: ReadonlyArray<CountryLine>;
  bottomRanks: string;
  gains: ReadonlyArray<GainLine>;
  gainsTitle: string;
};

type Props = {
  view: ThemeIndicatorView;
  trendLabels: TrendLabels;
  labels: { fullRanking: string; top: string; bottom: string; noGains: string };
};

function Lines({ rows }: { rows: ReadonlyArray<CountryLine> }) {
  return (
    <ul className="mt-1">
      {rows.map((row) => (
        <li
          key={row.key}
          className="grid h-8 grid-cols-[1.25rem_minmax(0,1fr)_auto] items-center gap-x-2 border-t border-border text-caption first:border-t-0"
        >
          <Flag iso2={row.iso2} className="w-5" />
          <span className="truncate font-medium">{row.name}</span>
          <span className="font-mono font-semibold">{row.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function ThemeIndicatorCard({ view, trendLabels, labels }: Props) {
  const { chart } = view;

  return (
    <article className="rounded-lg border border-border bg-surface px-6 py-5">
      <div className="flex h-7 items-center justify-between gap-4">
        <h2 className="text-base font-semibold leading-6">{view.name}</h2>

        <Link href={view.href} className="whitespace-nowrap text-caption font-semibold text-accent">
          {labels.fullRanking}
        </Link>
      </div>

      <div className="mt-2 flex min-h-10 flex-wrap items-baseline gap-x-3 whitespace-nowrap">
        <span className="font-mono text-3xl font-semibold leading-10 tracking-tight">
          {view.world}
        </span>

        {view.change && <Trend change={view.change} labels={trendLabels} />}

        <span className="text-caption text-foreground-3">
          {view.facts.map((fact, index) => (
            <span key={fact}>
              {index > 0 && <Separator />}
              {fact}
            </span>
          ))}
        </span>
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-theme-chart">
        <div className="relative min-w-0">
          {chart && (
            <>
              <svg
                viewBox={`0 0 ${chart.width} ${chart.height}`}
                className="block h-auto w-full"
                role="img"
                aria-label={view.chartAlt}
              >
                <defs>
                  <linearGradient id={`area-${view.id}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="var(--accent)" stopOpacity={0.22} />
                    <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>

                {chart.ticks.map((tick) => (
                  <g key={tick.label}>
                    <line
                      x1="0"
                      x2={chart.width - 48}
                      y1={tick.y}
                      y2={tick.y}
                      className="stroke-grid"
                      strokeDasharray="3 4"
                    />

                    <text
                      x={chart.width - 40}
                      y={tick.y + 4}
                      className="fill-foreground-3 font-mono text-micro"
                    >
                      {tick.label}
                    </text>
                  </g>
                ))}

                <path d={chart.area} fill={`url(#area-${view.id})`} />
                <path
                  d={chart.line}
                  className="fill-none stroke-accent"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />

                <circle
                  cx={chart.last.x}
                  cy={chart.last.y}
                  r={4.5}
                  className="fill-accent stroke-surface"
                  strokeWidth={2}
                />

                {chart.years.map((year) => (
                  <text
                    key={year.label}
                    x={year.x}
                    y={chart.height - 6}
                    textAnchor="middle"
                    className="fill-foreground-3 font-mono text-micro"
                  >
                    {year.label}
                  </text>
                ))}
              </svg>

              <span
                className="absolute -translate-x-full -translate-y-full whitespace-nowrap rounded-md border border-accent bg-surface px-2 py-0.5 text-micro font-semibold text-foreground-2"
                style={{
                  left: `${((chart.last.x - 12) / chart.width) * 100}%`,
                  top: `${((chart.last.y - 8) / chart.height) * 100}%`,
                }}
              >
                {view.worldMark}
              </span>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-6">
          <div>
            <div className="flex h-5 items-center justify-between text-xs font-semibold text-foreground-3">
              <span>{labels.top}</span>
              <span>{view.topRanks}</span>
            </div>

            <Lines rows={view.top} />
          </div>

          <div>
            <div className="flex h-5 items-center justify-between text-xs font-semibold text-foreground-3">
              <span>{labels.bottom}</span>
              <span>{view.bottomRanks}</span>
            </div>

            <Lines rows={view.bottom} />
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-border pt-3">
        <div className="text-xs font-medium text-foreground-3">{view.gainsTitle}</div>

        <div className="flex min-h-6 flex-wrap items-center gap-x-4 whitespace-nowrap text-caption">
          {view.gains.length === 0 && <span className="text-foreground-3">{labels.noGains}</span>}

          {view.gains.map((gain) => (
            <span key={gain.key} className="inline-flex items-center gap-1.5">
              <Flag iso2={gain.iso2} className="w-5" />
              <span className="font-medium">{gain.name}</span>
              <Trend change={gain.change} labels={trendLabels} />
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
