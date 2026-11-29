import { readFile } from "node:fs/promises";
import path from "node:path";

import { toFileName } from "@merid/application";
import type {
  AreasFile,
  CountryFile,
  IndicatorFile,
  MetaFile,
  NewsIndexFile,
  SnapshotReader,
} from "@merid/application";
import type { AreaCode, IndicatorId } from "@merid/domain";

export class FileSnapshotReader implements SnapshotReader {
  constructor(private readonly rootDirectory: string) {}

  meta(): Promise<MetaFile> {
    return this.readRequired<MetaFile>("meta.json");
  }

  areas(): Promise<AreasFile> {
    return this.readRequired<AreasFile>("areas.json");
  }

  country(areaCode: AreaCode): Promise<CountryFile | undefined> {
    return this.readOptional<CountryFile>(path.join("pays", `${areaCode}.json`));
  }

  indicator(indicatorId: IndicatorId): Promise<IndicatorFile | undefined> {
    return this.readOptional<IndicatorFile>(
      path.join("indicateurs", `${toFileName(indicatorId)}.json`),
    );
  }

  async news(): Promise<NewsIndexFile> {
    return (await this.readOptional<NewsIndexFile>(path.join("actualites", "index.json"))) ?? [];
  }

  private async readRequired<T>(relativePath: string): Promise<T> {
    return JSON.parse(await readFile(path.join(this.rootDirectory, relativePath), "utf8")) as T;
  }

  private async readOptional<T>(relativePath: string): Promise<T | undefined> {
    try {
      return await this.readRequired<T>(relativePath);
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
      throw error;
    }
  }
}
