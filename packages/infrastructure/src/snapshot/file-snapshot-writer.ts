import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import type { SnapshotFile, SnapshotWriter } from "@merid/application";

const MANAGED_ENTRIES = ["meta.json", "areas.json", "pays", "indicateurs", "actualites"] as const;

export class FileSnapshotWriter implements SnapshotWriter {
  constructor(private readonly rootDirectory: string) {}

  async write(files: ReadonlyArray<SnapshotFile>): Promise<void> {
    const root = path.resolve(this.rootDirectory);
    const targets = files.map((file) => ({ file, target: this.resolveTarget(root, file.path) }));

    await mkdir(root, { recursive: true });
    for (const entry of MANAGED_ENTRIES) {
      await rm(path.join(root, entry), { recursive: true, force: true });
    }
    for (const { file, target } of targets) {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, file.content, "utf8");
    }
  }

  private resolveTarget(root: string, relativePath: string): string {
    const target = path.resolve(root, relativePath);
    const [topLevel] = relativePath.split("/");

    if (
      !target.startsWith(root + path.sep) ||
      !MANAGED_ENTRIES.some((entry) => entry === topLevel)
    ) {
      throw new Error(`Snapshot file outside the managed area: ${relativePath}`);
    }

    return target;
  }
}
