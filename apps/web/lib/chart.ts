export type SeriesPoint = readonly [year: number, value: number];

export type ChartGeometry = {
  width: number;
  height: number;
  line: string;
  area: string;
  ticks: ReadonlyArray<{ y: number; label: string }>;
  years: ReadonlyArray<{ x: number; label: string }>;
  last: { x: number; y: number };
};

const WIDTH = 828;
const HEIGHT = 228;
const PADDING = { right: 48, top: 8, bottom: 24 } as const;
const TICK_COUNT = 4;
const YEAR_LABEL_COUNT = 5;

export function buildChart(
  points: ReadonlyArray<SeriesPoint>,
  locale: string,
): ChartGeometry | undefined {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return undefined;

  const values = points.map(([, value]) => value);
  const [low, high] = niceRange(Math.min(...values), Math.max(...values));
  const plotWidth = WIDTH - PADDING.right;
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const x = (index: number) => (index * plotWidth) / (points.length - 1);
  const y = (value: number) => PADDING.top + (1 - (value - low) / (high - low)) * plotHeight;
  const line = points
    .map(
      ([, value], index) =>
        `${index === 0 ? "M" : "L"}${x(index).toFixed(1)} ${y(value).toFixed(1)}`,
    )
    .join(" ");
  const baseline = HEIGHT - PADDING.bottom;
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 1, notation: "compact" });

  return {
    width: WIDTH,
    height: HEIGHT,
    line,
    area: `${line} L${x(points.length - 1).toFixed(1)} ${baseline} L0 ${baseline} Z`,
    ticks: Array.from({ length: TICK_COUNT }, (_, index) => {
      const value = low + ((high - low) * index) / (TICK_COUNT - 1);

      return { y: y(value), label: format.format(value) };
    }),
    years: pickYearLabels(points, x),
    last: { x: x(points.length - 1), y: y(last[1]) },
  };
}

function pickYearLabels(
  points: ReadonlyArray<SeriesPoint>,
  x: (index: number) => number,
): { x: number; label: string }[] {
  const count = Math.min(YEAR_LABEL_COUNT, points.length);

  return Array.from({ length: count }, (_, step) => {
    const index = Math.round((step * (points.length - 1)) / (count - 1));

    return { x: x(index), label: String(points[index]?.[0] ?? "") };
  });
}

function niceRange(minimum: number, maximum: number): [number, number] {
  const spread = maximum - minimum || Math.abs(maximum) * 0.1 || 1;
  const margin = spread * 0.12;

  return [minimum - margin, maximum + margin];
}

export type SparklineGeometry = { line: string; area: string };

export const SPARKLINE_WIDTH = 112;
export const SPARKLINE_HEIGHT = 28;

export function buildSparkline(points: ReadonlyArray<SeriesPoint>): SparklineGeometry | undefined {
  if (points.length < 2) return undefined;

  const values = points.map(([, value]) => value);
  const low = Math.min(...values);
  const spread = Math.max(...values) - low || 1;
  const pad = 3;
  const xs = points.map((_, index) => (index * (SPARKLINE_WIDTH - 4)) / (points.length - 1) + 2);
  const ys = values.map(
    (value) => pad + (1 - (value - low) / spread) * (SPARKLINE_HEIGHT - pad * 2),
  );
  const slopes = monotoneSlopes(xs, ys);
  const point = (index: number) => `${xs[index]?.toFixed(1)} ${ys[index]?.toFixed(1)}`;

  let line = `M${point(0)}`;
  for (let index = 1; index < xs.length; index += 1) {
    const x0 = xs[index - 1] ?? 0;
    const x1 = xs[index] ?? 0;
    const third = (x1 - x0) / 3;
    const c1y = (ys[index - 1] ?? 0) + (slopes[index - 1] ?? 0) * third;
    const c2y = (ys[index] ?? 0) - (slopes[index] ?? 0) * third;

    line += ` C${(x0 + third).toFixed(1)} ${c1y.toFixed(1)} ${(x1 - third).toFixed(1)} ${c2y.toFixed(1)} ${point(index)}`;
  }

  const lastX = xs.at(-1) ?? 0;

  return {
    line,
    area: `${line} L${lastX.toFixed(1)} ${SPARKLINE_HEIGHT} L${(xs[0] ?? 0).toFixed(1)} ${SPARKLINE_HEIGHT} Z`,
  };
}

// Monotone cubic tangents (Fritsch-Carlson): the curve never overshoots the data.
function monotoneSlopes(xs: number[], ys: number[]): number[] {
  const count = xs.length;
  const deltas = Array.from(
    { length: count - 1 },
    (_, i) => ((ys[i + 1] ?? 0) - (ys[i] ?? 0)) / ((xs[i + 1] ?? 0) - (xs[i] ?? 0)),
  );
  const slopes = Array.from({ length: count }, (_, i) => {
    if (i === 0) return deltas[0] ?? 0;
    if (i === count - 1) return deltas[count - 2] ?? 0;
    const before = deltas[i - 1] ?? 0;
    const after = deltas[i] ?? 0;

    return before * after <= 0 ? 0 : (before + after) / 2;
  });

  deltas.forEach((delta, i) => {
    if (delta === 0) {
      slopes[i] = 0;
      slopes[i + 1] = 0;
      return;
    }
    const a = (slopes[i] ?? 0) / delta;
    const b = (slopes[i + 1] ?? 0) / delta;
    const norm = Math.hypot(a, b);

    if (norm > 3) {
      slopes[i] = (3 * a * delta) / norm;
      slopes[i + 1] = (3 * b * delta) / norm;
    }
  });

  return slopes;
}
