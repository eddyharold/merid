import { ArrowUp } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { Flag } from "@/components/flag";
import { cn } from "@/lib/utils";

export type ShareFormat = "landscape" | "square" | "story";

export type ShareChart = {
  line: string;
  area: string;
  end: { x: number; y: number };
  targetY: number | undefined;
};

export type ShareImageData = {
  iso2: string | undefined;
  countryName: string;
  indicatorName: string;
  title: string;
  big: string;
  was: string | undefined;
  deltaText: string | undefined;
  detail: string;
  header: string;
  source: string;
  shortSource: string;
  reference: string;
  worldLabel: string | undefined;
  endLabel: string;
  startYear: string;
  endYear: string;
  charts: Record<ShareFormat, ShareChart | undefined>;
};

export const SHARE_SIZES: Record<ShareFormat, { width: number; height: number }> = {
  landscape: { width: 888, height: 466 },
  square: { width: 228, height: 228 },
  story: { width: 132, height: 236 },
};

function At({
  style,
  className,
  children,
}: {
  style: CSSProperties;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("absolute", className)} style={style}>
      {children}
    </div>
  );
}

function Mark({ size, fontSize }: { size: number; fontSize: number }) {
  return (
    <div
      className="flex items-center gap-1.5 font-bold tracking-tight whitespace-nowrap"
      style={{ fontSize }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 26 26"
        fill="none"
        strokeWidth={1.75}
        aria-hidden="true"
      >
        <circle className="stroke-foreground" cx="13" cy="13" r="11" />
        <ellipse className="stroke-accent" cx="13" cy="13" rx="4.5" ry="11" />
      </svg>
      Merid
    </div>
  );
}

function Spark({
  chart,
  width,
  height,
  stroke,
  dot,
  id,
}: {
  chart: ShareChart;
  width: number;
  height: number;
  stroke: number;
  dot: number;
  id: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
      className="block"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity={0.22} />
          <stop offset="1" stopColor="var(--accent)" stopOpacity={0} />
        </linearGradient>
      </defs>

      {chart.targetY !== undefined && (
        <line
          x1="0"
          x2={width}
          y1={chart.targetY}
          y2={chart.targetY}
          className="stroke-foreground-3"
          strokeDasharray="4 4"
        />
      )}

      <path d={chart.area} fill={`url(#${id})`} />
      <path
        d={chart.line}
        className="fill-none stroke-accent"
        strokeWidth={stroke}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {dot > 4 && (
        <circle cx={chart.end.x} cy={chart.end.y} r={9} className="fill-accent opacity-20" />
      )}
      <circle
        cx={chart.end.x}
        cy={chart.end.y}
        r={dot}
        className="fill-accent stroke-surface"
        strokeWidth={2}
      />
    </svg>
  );
}

function Rank({
  children,
  className,
  style,
}: {
  children: ReactNode;
  className?: string;
  style: CSSProperties;
}) {
  return (
    <span
      className={cn(
        "font-mono font-semibold tracking-tight whitespace-nowrap text-accent",
        className,
      )}
      style={style}
    >
      {children}
    </span>
  );
}

export function ShareImage({
  format,
  data,
  alt,
}: {
  format: ShareFormat;
  data: ShareImageData;
  alt: string;
}) {
  const size = SHARE_SIZES[format];
  const chart = data.charts[format];
  const footClass =
    "absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-border bg-subtle text-foreground-3 whitespace-nowrap";
  const up = data.deltaText && (
    <span className="inline-flex items-center gap-1 font-mono font-semibold text-fav">
      <ArrowUp className="size-4" strokeWidth={2.2} aria-hidden="true" />
      {data.deltaText}
    </span>
  );

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-border-strong bg-surface text-foreground"
      style={{ width: size.width, height: size.height }}
      role="img"
      aria-label={alt}
    >
      {format === "landscape" && (
        <>
          <At style={{ left: 28, top: 24 }}>
            <Mark size={24} fontSize={20} />
          </At>

          <At
            style={{ right: 28, top: 28 }}
            className="text-xs font-medium whitespace-nowrap text-foreground-3"
          >
            {data.header}
          </At>

          <At style={{ left: 28, top: 81 }} className="flex items-center gap-2.5">
            <Flag iso2={data.iso2} className="h-6 w-8" />
            <span className="text-base font-bold whitespace-nowrap">{data.countryName}</span>
            <span className="h-3 w-px bg-border-strong" />
            <span className="text-caption whitespace-nowrap text-foreground-3">
              {data.indicatorName}
            </span>
          </At>

          <At
            style={{ left: 28, top: 121, width: 480, fontSize: 32, lineHeight: "42px" }}
            className="font-bold tracking-tight"
          >
            {data.title}
          </At>

          <At style={{ left: 28, top: 229 }} className="flex items-baseline gap-3.5">
            {data.was && (
              <span
                className="font-mono font-semibold whitespace-nowrap text-foreground-3 line-through decoration-2"
                style={{ fontSize: 34 }}
              >
                {data.was}
              </span>
            )}

            <Rank style={{ fontSize: 112, lineHeight: "112px" }}>{data.big}</Rank>
          </At>

          <At
            style={{ left: 28, top: 365, fontSize: 16 }}
            className="flex items-center gap-3 whitespace-nowrap"
          >
            {up}
            <span className="text-caption text-foreground-2">{data.detail}</span>
          </At>

          {chart && (
            <At style={{ left: 528, top: 81, width: 332, height: 308 }}>
              <Spark
                chart={chart}
                width={332}
                height={272}
                stroke={2}
                dot={4.5}
                id="share-area-landscape"
              />

              {chart.targetY !== undefined && data.worldLabel && (
                <span
                  className="absolute start-0 inline-flex h-5 -translate-y-1/2 items-center rounded-full border border-dashed border-foreground-3 bg-surface px-2 text-micro font-semibold whitespace-nowrap text-foreground-2"
                  style={{ top: chart.targetY }}
                >
                  {data.worldLabel}
                </span>
              )}

              <span
                className="absolute font-mono text-xs font-semibold whitespace-nowrap text-accent"
                style={{ right: 14, top: Math.max(0, chart.end.y - 22) }}
              >
                {data.endLabel}
              </span>

              <span
                className="absolute start-0 font-mono text-micro text-foreground-3"
                style={{ top: 288 }}
              >
                {data.startYear}
              </span>

              <span
                className="absolute end-0 font-mono text-micro text-foreground-3"
                style={{ top: 288 }}
              >
                {data.endYear}
              </span>
            </At>
          )}

          <div className={footClass} style={{ height: 44, paddingInline: 28, fontSize: 12 }}>
            <span>{data.source}</span>
            <span className="font-mono">{data.reference}</span>
          </div>
        </>
      )}

      {format === "square" && (
        <>
          <At style={{ left: 14, top: 12 }}>
            <Mark size={13} fontSize={11} />
          </At>

          <At style={{ right: 14, top: 12 }}>
            <Flag iso2={data.iso2} className="h-3.75 w-5" />
          </At>

          <At
            style={{ left: 14, top: 38, width: 196, fontSize: 14, lineHeight: "19px" }}
            className="font-bold tracking-tight"
          >
            {data.title}
          </At>

          <At style={{ left: 14, top: 84 }} className="flex items-baseline gap-1.5">
            {data.was && (
              <span
                className="font-mono font-semibold text-foreground-3 line-through"
                style={{ fontSize: 11 }}
              >
                {data.was}
              </span>
            )}

            <Rank style={{ fontSize: 36, lineHeight: "38px" }}>{data.big}</Rank>
          </At>

          {chart && (
            <At style={{ left: 14, top: 132, width: 200, height: 52 }}>
              <Spark
                chart={chart}
                width={200}
                height={52}
                stroke={1.5}
                dot={3}
                id="share-area-square"
              />
            </At>
          )}

          <div className={footClass} style={{ height: 28, paddingInline: 14, fontSize: 8 }}>
            <span>{data.shortSource}</span>
            {data.deltaText && (
              <span className="font-mono font-semibold text-fav">{data.deltaText}</span>
            )}
          </div>
        </>
      )}

      {format === "story" && (
        <>
          <At style={{ left: 10, top: 10 }}>
            <Mark size={11} fontSize={9} />
          </At>

          <At style={{ left: 10, top: 34 }}>
            <Flag iso2={data.iso2} className="h-4.5 w-6" />
          </At>

          <At
            style={{ left: 10, top: 58, width: 112, fontSize: 11, lineHeight: "15px" }}
            className="font-bold tracking-tight"
          >
            {data.title}
          </At>

          <At style={{ left: 10, top: 118 }}>
            <Rank style={{ fontSize: 30, lineHeight: "32px" }}>{data.big}</Rank>
            <div className="whitespace-nowrap text-foreground-3" style={{ fontSize: 8 }}>
              {data.detail}
            </div>
          </At>

          {chart && (
            <At style={{ left: 10, top: 166, width: 112, height: 36 }}>
              <Spark
                chart={chart}
                width={112}
                height={36}
                stroke={1.25}
                dot={2.5}
                id="share-area-story"
              />
            </At>
          )}

          <div className={footClass} style={{ height: 22, paddingInline: 10, fontSize: 7 }}>
            <span>{data.shortSource}</span>
          </div>
        </>
      )}
    </div>
  );
}
