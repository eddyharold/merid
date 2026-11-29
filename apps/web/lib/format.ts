import type { Change } from "@merid/application";
import type { Direction, IndicatorId, Unit } from "@merid/domain";

export type Tone = "fav" | "unfav" | "flat";
export type TrendDirection = "up" | "down" | "flat";

export type FormattedValue = { text: string; unit: string };

export type FormattedChange = {
  tone: Tone;
  direction: TrendDirection;
  text: string;
};

type UnitLabels = Readonly<Record<Unit, string>>;

const PERCENT_SIGN_UNITS: ReadonlyArray<Unit> = ["percent"];

export function toMessageKey(id: IndicatorId | string): string {
  return id.replaceAll(".", "_");
}

export function formatValue(
  value: number,
  unit: Unit,
  decimals: number,
  locale: string,
  unitLabels: UnitLabels,
): FormattedValue {
  if (unit === "count") {
    const compact = new Intl.NumberFormat(locale, {
      notation: "compact",
      maximumFractionDigits: 1,
    });

    return { text: compact.format(value), unit: "" };
  }

  const text = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);

  return { text, unit: unitLabels[unit] };
}

export function joinValue(formatted: FormattedValue): string {
  return formatted.unit ? `${formatted.text} ${formatted.unit}` : formatted.text;
}

export function toneOf(direction: Direction, change: number): Tone {
  if (direction === "neutral" || change === 0) return "flat";

  return (direction === "higher_better") === change > 0 ? "fav" : "unfav";
}

export function formatChange(
  change: Change,
  direction: Direction,
  unit: Unit,
  locale: string,
  pointsLabel: string,
): FormattedChange {
  const sign = Math.sign(change.value);
  const magnitude = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.abs(change.value));
  const prefix = sign > 0 ? "+" : sign < 0 ? "−" : "";
  const suffix =
    change.kind === "points" || PERCENT_SIGN_UNITS.includes(unit) ? ` ${pointsLabel}` : " %";

  return {
    tone: toneOf(direction, change.value),
    direction: sign > 0 ? "up" : sign < 0 ? "down" : "flat",
    text: `${prefix}${magnitude}${suffix}`,
  };
}
