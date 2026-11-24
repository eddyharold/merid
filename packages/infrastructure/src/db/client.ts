import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

import * as schema from "./schema";

export type Database = ReturnType<typeof createDrizzle>;

export type DatabaseConnection = {
  db: Database;
  close: () => Promise<void>;
};

const MIGRATIONS_FOLDER = new URL("../../drizzle", import.meta.url);

function createDrizzle(pool: Pool) {
  return drizzle(pool, { schema });
}

export function createDatabase(connectionString: string): DatabaseConnection {
  const pool = new Pool({ connectionString });

  return { db: createDrizzle(pool), close: () => pool.end() };
}

export async function runMigrations(db: Database): Promise<void> {
  await migrate(db, {
    migrationsFolder: MIGRATIONS_FOLDER.pathname.replace(/^\/([A-Za-z]:)/, "$1"),
  });
}
