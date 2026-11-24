import type { IndicatorRepository } from "@merid/application";
import { SOURCE_DATABASES, THEME_IDS } from "@merid/domain";
import type { Indicator } from "@merid/domain";
import { sql } from "drizzle-orm";

import type { Database } from "../client";
import { indicators, sourceDatabases, themes } from "../schema";

export class DrizzleIndicatorRepository implements IndicatorRepository {
  constructor(private readonly db: Database) {}

  async saveDefinitions(definitions: ReadonlyArray<Indicator>): Promise<void> {
    await this.db.transaction(async (transaction) => {
      await transaction
        .insert(sourceDatabases)
        .values(SOURCE_DATABASES.map((source) => ({ ...source })))
        .onConflictDoUpdate({
          target: sourceDatabases.id,
          set: {
            name: sql`excluded.name`,
            license: sql`excluded.license`,
            url: sql`excluded.url`,
          },
        });

      await transaction
        .insert(themes)
        .values(THEME_IDS.map((id, index) => ({ id, sortOrder: index })))
        .onConflictDoUpdate({ target: themes.id, set: { sortOrder: sql`excluded.sort_order` } });

      if (definitions.length === 0) return;

      await transaction
        .insert(indicators)
        .values(definitions.map(toRow))
        .onConflictDoUpdate({
          target: indicators.id,
          set: {
            data360Id: sql`excluded.data360_id`,
            databaseId: sql`excluded.database_id`,
            themeId: sql`excluded.theme_id`,
            direction: sql`excluded.direction`,
            unit: sql`excluded.unit`,
            decimals: sql`excluded.decimals`,
            weight: sql`excluded.weight`,
            thresholds: sql`excluded.thresholds`,
            minCoverage: sql`excluded.min_coverage`,
            rangeMin: sql`excluded.range_min`,
            rangeMax: sql`excluded.range_max`,
            ageCode: sql`excluded.age_code`,
            sexCode: sql`excluded.sex_code`,
            urbanisationCode: sql`excluded.urbanisation_code`,
            isActive: sql`excluded.is_active`,
            updatedAt: sql`now()`,
          },
        });
    });
  }
}

function toRow(indicator: Indicator) {
  return {
    id: indicator.id,
    data360Id: indicator.data360Id,
    databaseId: indicator.databaseId,
    themeId: indicator.themeId,
    direction: indicator.direction,
    unit: indicator.unit,
    decimals: indicator.decimals,
    weight: indicator.weight,
    thresholds: [...indicator.thresholds],
    minCoverage: indicator.minCoverage,
    rangeMin: indicator.range?.min ?? null,
    rangeMax: indicator.range?.max ?? null,
    ageCode: indicator.ageCode,
    sexCode: indicator.sexCode,
    urbanisationCode: indicator.urbanisationCode,
    isActive: indicator.isActive,
  };
}
