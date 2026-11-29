import type { AreaCode, IndicatorId } from "@merid/domain";

import type { SnapshotReader } from "../ports";

const QUESTION_COUNT = 10;
const MAX_ATTEMPTS = 200;
const HASH_MULTIPLIER = 31;
const LCG_MULTIPLIER = 1664525;
const LCG_INCREMENT = 1013904223;
const LCG_MODULUS = 2 ** 32;

export type QuizChoice = {
  country: { code: AreaCode; iso2: string | undefined; name: string };
  value: number;
};

export type QuizQuestion = {
  indicatorId: IndicatorId;
  year: number;
  left: QuizChoice;
  right: QuizChoice;
};

// Merid: seeded from the run id so the questions are the same for every visitor until the next run.
function seededRandom(seed: string): () => number {
  let state = 0;
  for (const char of seed) state = (state * HASH_MULTIPLIER + char.charCodeAt(0)) % LCG_MODULUS;

  return () => {
    state = (state * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;

    return state / LCG_MODULUS;
  };
}

export class GetQuizQuestions {
  constructor(private readonly reader: SnapshotReader) {}

  async execute(): Promise<QuizQuestion[]> {
    const [meta, areas] = await Promise.all([this.reader.meta(), this.reader.areas()]);
    const countries = new Map(
      areas
        .filter((area) => area.type === "country")
        .map((area) => [area.code, { code: area.code, iso2: area.iso2, name: area.name }]),
    );
    const files = await Promise.all(
      meta.indicators.map((indicator) => this.reader.indicator(indicator.id)),
    );
    const random = seededRandom(meta.runId);
    const pool = files.flatMap((file) => {
      if (!file) return [];
      const entries = file.entries.filter(
        (entry) => !entry.isStale && countries.has(entry.areaCode),
      );

      return entries.length >= 2 ? [{ id: file.indicatorId, entries }] : [];
    });
    const questions: QuizQuestion[] = [];
    const used = new Set<string>();

    for (
      let attempt = 0;
      attempt < MAX_ATTEMPTS && questions.length < QUESTION_COUNT;
      attempt += 1
    ) {
      const source = pool[Math.floor(random() * pool.length)];
      if (!source) break;

      const first = source.entries[Math.floor(random() * source.entries.length)];
      const second = source.entries[Math.floor(random() * source.entries.length)];
      const left = first && countries.get(first.areaCode);
      const right = second && countries.get(second.areaCode);
      if (!first || !second || !left || !right) continue;
      if (first.areaCode === second.areaCode || first.value === second.value) continue;

      const key = `${source.id}:${[first.areaCode, second.areaCode].toSorted().join("-")}`;
      if (used.has(key)) continue;
      used.add(key);

      questions.push({
        indicatorId: source.id,
        year: Math.max(first.year, second.year),
        left: { country: left, value: first.value },
        right: { country: right, value: second.value },
      });
    }

    return questions;
  }
}
