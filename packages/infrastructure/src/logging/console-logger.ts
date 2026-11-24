import type { Logger } from "@merid/application";

export function createConsoleLogger(): Logger {
  return {
    info: (message, context) => console.info(message, context ?? ""),
    warn: (message, context) => console.warn(message, context ?? ""),
    error: (message, context) => console.error(message, context ?? ""),
  };
}
