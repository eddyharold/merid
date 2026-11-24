import { isLargeRevision } from "@merid/domain";

import { BlockingRevisionError } from "../errors";
import type { IngestReport } from "./ingest-observations";

export class ValidateRun {
  execute(report: IngestReport): ReadonlyArray<string> {
    const largeRevisions = report.revisions.filter(isLargeRevision);
    if (largeRevisions.length > 0) throw new BlockingRevisionError(largeRevisions);

    return report.warnings;
  }
}
