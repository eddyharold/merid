import { z } from "zod";

const databaseEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required to talk to the database"),
});

export function readDatabaseUrl(env: Readonly<Record<string, string | undefined>>): string {
  return databaseEnvSchema.parse(env).DATABASE_URL;
}
