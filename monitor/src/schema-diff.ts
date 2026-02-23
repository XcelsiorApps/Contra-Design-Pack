import { diff } from "deep-diff";
import { logger } from "./utils/logger.js";
import { loadSnapshot } from "./health-check.js";
import type {
  HealthCheckResult,
  SchemaDiffResult,
  SchemaDiffDetail,
  ToolSchema,
} from "./types.js";

export function diffServerSchema(
  result: HealthCheckResult
): SchemaDiffResult {
  const snapshot = loadSnapshot(result.serverId);

  if (!snapshot) {
    logger.info(
      `${result.serverName}: no baseline snapshot — skipping diff`
    );
    return {
      serverId: result.serverId,
      serverName: result.serverName,
      hasChanges: false,
      added: [],
      removed: [],
      modified: [],
      details: [],
    };
  }

  const oldTools = snapshot.tools;
  const newTools = result.tools;

  const oldNames = new Set(oldTools.map((t) => t.name));
  const newNames = new Set(newTools.map((t) => t.name));

  const added = [...newNames].filter((n) => !oldNames.has(n));
  const removed = [...oldNames].filter((n) => !newNames.has(n));

  // Find modified tools (present in both, but changed)
  const modified: string[] = [];
  const details: SchemaDiffDetail[] = [];

  const commonNames = [...newNames].filter((n) => oldNames.has(n));
  for (const name of commonNames) {
    const oldTool = oldTools.find((t) => t.name === name)!;
    const newTool = newTools.find((t) => t.name === name)!;

    const differences = diff(oldTool, newTool);
    if (differences && differences.length > 0) {
      modified.push(name);
      for (const d of differences) {
        details.push({
          kind: d.kind,
          path: [name, ...(d.path || []).map(String)],
          lhs: "lhs" in d ? d.lhs : undefined,
          rhs: "rhs" in d ? d.rhs : undefined,
        });
      }
    }
  }

  const hasChanges =
    added.length > 0 || removed.length > 0 || modified.length > 0;

  if (hasChanges) {
    logger.warn(
      `${result.serverName}: schema changes detected — ` +
        `added: [${added.join(", ")}], ` +
        `removed: [${removed.join(", ")}], ` +
        `modified: [${modified.join(", ")}]`
    );
  } else {
    logger.info(`${result.serverName}: schema unchanged`);
  }

  return {
    serverId: result.serverId,
    serverName: result.serverName,
    hasChanges,
    added,
    removed,
    modified,
    details,
  };
}

export function diffAllSchemas(
  results: HealthCheckResult[]
): SchemaDiffResult[] {
  return results
    .filter((r) => r.status === "healthy")
    .map((r) => diffServerSchema(r));
}
