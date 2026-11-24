const DEFAULT_BATCH_SIZE = 1_000;

export function toBatches<T>(items: ReadonlyArray<T>, size = DEFAULT_BATCH_SIZE): T[][] {
  const batches: T[][] = [];

  for (let start = 0; start < items.length; start += size) {
    batches.push(items.slice(start, start + size));
  }

  return batches;
}
