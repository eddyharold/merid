import type { AreaRepository } from "@merid/application";
import { toAreaCode } from "@merid/domain";
import type { Area, AreaCode, LandBorders } from "@merid/domain";
import { sql } from "drizzle-orm";

import type { Database } from "../client";
import { areas, borders } from "../schema";
import { toBatches } from "./batches";

type AreaRow = typeof areas.$inferSelect;

export class DrizzleAreaRepository implements AreaRepository {
  constructor(private readonly db: Database) {}

  async saveAll(allAreas: ReadonlyArray<Area>, landBorders: LandBorders): Promise<void> {
    const knownCodes = new Set(allAreas.map((area) => area.code));
    const aggregates = allAreas.filter((area) => area.type !== "country");
    const countries = allAreas.filter((area) => area.type === "country");

    await this.db.transaction(async (transaction) => {
      for (const group of [aggregates, countries]) {
        for (const batch of toBatches(group)) {
          await transaction
            .insert(areas)
            .values(batch.map((area) => toRow(area, knownCodes)))
            .onConflictDoUpdate({ target: areas.code, set: updatableColumns() });
        }
      }

      await transaction.delete(borders);
      const borderRows = [...landBorders].flatMap(([areaCode, neighbors]) =>
        neighbors.map((neighborCode) => ({ areaCode, neighborCode })),
      );
      for (const batch of toBatches(borderRows)) {
        await transaction.insert(borders).values(batch);
      }
    });
  }

  async findAll(): Promise<Area[]> {
    const rows = await this.db.select().from(areas);

    return rows.map(toArea);
  }

  async findLandBorders(): Promise<LandBorders> {
    const rows = await this.db.select().from(borders);

    const bordersByCode = new Map<AreaCode, AreaCode[]>();
    for (const row of rows) {
      const code = toAreaCode(row.areaCode);
      bordersByCode.set(code, [...(bordersByCode.get(code) ?? []), toAreaCode(row.neighborCode)]);
    }

    return bordersByCode;
  }
}

function updatableColumns() {
  return {
    iso2: sql`excluded.iso2`,
    name: sql`excluded.name`,
    type: sql`excluded.type`,
    regionCode: sql`excluded.region_code`,
    incomeCode: sql`excluded.income_code`,
    capitalLat: sql`excluded.capital_lat`,
    capitalLng: sql`excluded.capital_lng`,
    updatedAt: sql`now()`,
  };
}

function toRow(area: Area, knownCodes: ReadonlySet<AreaCode>) {
  return {
    code: area.code,
    iso2: area.iso2 ?? null,
    name: area.name,
    type: area.type,
    regionCode: area.regionCode && knownCodes.has(area.regionCode) ? area.regionCode : null,
    incomeCode: area.incomeCode && knownCodes.has(area.incomeCode) ? area.incomeCode : null,
    capitalLat: area.capital?.latitude ?? null,
    capitalLng: area.capital?.longitude ?? null,
  };
}

function toArea(row: AreaRow): Area {
  return {
    code: toAreaCode(row.code),
    iso2: row.iso2 ?? undefined,
    name: row.name,
    type: row.type,
    regionCode: row.regionCode ? toAreaCode(row.regionCode) : undefined,
    incomeCode: row.incomeCode ? toAreaCode(row.incomeCode) : undefined,
    capital:
      row.capitalLat !== null && row.capitalLng !== null
        ? { latitude: row.capitalLat, longitude: row.capitalLng }
        : undefined,
  };
}
