import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { FileSnapshotWriter } from "./file-snapshot-writer";

describe("FileSnapshotWriter", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), "merid-snapshot-"));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  it("écrit les fichiers dans leurs sous-dossiers", async () => {
    await new FileSnapshotWriter(directory).write([
      { path: "meta.json", content: "{}\n" },
      { path: "pays/AAA.json", content: '{"a":1}\n' },
    ]);

    expect(await readFile(path.join(directory, "pays", "AAA.json"), "utf8")).toBe('{"a":1}\n');
  });

  it("remplace l'instantané précédent sans toucher aux autres fichiers", async () => {
    await mkdir(path.join(directory, "pays"));
    await writeFile(path.join(directory, "pays", "OLD.json"), "{}");
    await writeFile(path.join(directory, "README.md"), "keep");

    await new FileSnapshotWriter(directory).write([{ path: "pays/NEW.json", content: "{}" }]);

    expect(await readdir(path.join(directory, "pays"))).toEqual(["NEW.json"]);
    expect(await readFile(path.join(directory, "README.md"), "utf8")).toBe("keep");
  });

  it("refuse un chemin hors de la zone gérée avant d'effacer quoi que ce soit", async () => {
    await writeFile(path.join(directory, "meta.json"), "previous");
    const writer = new FileSnapshotWriter(directory);

    await expect(
      writer.write([
        { path: "meta.json", content: "{}" },
        { path: "../escape.json", content: "{}" },
      ]),
    ).rejects.toThrow("outside the managed area");
    expect(await readFile(path.join(directory, "meta.json"), "utf8")).toBe("previous");
  });
});
