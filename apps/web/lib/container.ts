import "server-only";

import path from "node:path";

import { GetHomeOverview } from "@merid/application";
import type { HomeOverview } from "@merid/application";
import { FileSnapshotReader } from "@merid/infrastructure/snapshot";

const snapshotDirectory = process.env.SNAPSHOT_DIR ?? path.join(process.cwd(), "public", "data");
const reader = new FileSnapshotReader(snapshotDirectory);
const getHomeOverview = new GetHomeOverview(reader);

export async function loadHomeOverview(): Promise<HomeOverview | undefined> {
  try {
    return await getHomeOverview.execute();
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}
