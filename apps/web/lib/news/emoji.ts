// Emojis live here only (ADR-0006): off by default, never in the RSS feed or the official accounts.
const REGIONAL_INDICATOR_BASE = 0x1f1e6 - "A".charCodeAt(0);

export const BOLT_EMOJI = "⚡";
export const CHART_EMOJI = "📈";

const NEWS_TYPE_EMOJIS: Readonly<Record<string, string>> = {
  new_data: "🆕",
  rank_change: CHART_EMOJI,
  revision: "🔄",
  milestone: "🎯",
  record: "🏆",
  neighbor_overtake: "🚀",
  regional_lead: "🥇",
};

export function emojiFor(type: string): string {
  return NEWS_TYPE_EMOJIS[type] ?? CHART_EMOJI;
}

export function flagEmoji(iso2: string | undefined): string {
  if (iso2?.length !== 2) return "";

  return [...iso2.toUpperCase()]
    .map((letter) => String.fromCodePoint(REGIONAL_INDICATOR_BASE + letter.charCodeAt(0)))
    .join("");
}
