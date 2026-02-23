import { logger } from "./utils/logger.js";
import type { ServerManifestEntry, ReadmeCheckResult } from "./types.js";

// Patterns that indicate env var requirements
const ENV_VAR_PATTERNS = [
  /\b([A-Z][A-Z0-9_]{2,})\b/g, // UPPER_SNAKE_CASE identifiers
];

const DEPRECATION_PATTERNS = [
  /deprecated/gi,
  /no longer supported/gi,
  /will be removed/gi,
  /end[- ]of[- ]life/gi,
  /sunset/gi,
  /migration required/gi,
];

export async function checkReadme(
  server: ServerManifestEntry
): Promise<ReadmeCheckResult> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.raw+json",
    "User-Agent": "openclaw-monitor/1.0",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const url = `https://api.github.com/repos/${server.repo}/readme`;
    const response = await fetch(url, { headers });

    if (!response.ok) {
      logger.warn(
        `${server.name}: could not fetch README (${response.status})`
      );
      return {
        serverId: server.id,
        serverName: server.name,
        repo: server.repo,
        newEnvVars: [],
        deprecatedFeatures: [],
        hasChanges: false,
      };
    }

    const content = await response.text();
    const knownVarNames = new Set(server.envVars.map((v) => v.name));

    // Find env vars mentioned in README that aren't in our manifest
    const foundVars = new Set<string>();
    for (const pattern of ENV_VAR_PATTERNS) {
      const matches = content.matchAll(pattern);
      for (const match of matches) {
        const varName = match[1];
        // Filter to likely env vars (at least 2 underscores or known prefixes)
        if (
          varName.includes("_") &&
          varName.length >= 5 &&
          !knownVarNames.has(varName) &&
          !isCommonFalsePositive(varName)
        ) {
          foundVars.add(varName);
        }
      }
    }

    // Check for deprecation language
    const deprecatedFeatures: string[] = [];
    for (const pattern of DEPRECATION_PATTERNS) {
      const matches = content.matchAll(pattern);
      for (const match of matches) {
        // Get surrounding context (30 chars before/after)
        const start = Math.max(0, match.index! - 30);
        const end = Math.min(content.length, match.index! + match[0].length + 30);
        const context = content.slice(start, end).replace(/\n/g, " ").trim();
        deprecatedFeatures.push(context);
      }
    }

    const newEnvVars = [...foundVars];
    const hasChanges =
      newEnvVars.length > 0 || deprecatedFeatures.length > 0;

    if (hasChanges) {
      logger.warn(
        `${server.name}: README changes detected — ` +
          `new env vars: [${newEnvVars.join(", ")}], ` +
          `deprecations: ${deprecatedFeatures.length}`
      );
    } else {
      logger.info(`${server.name}: README looks stable`);
    }

    return {
      serverId: server.id,
      serverName: server.name,
      repo: server.repo,
      newEnvVars,
      deprecatedFeatures,
      hasChanges,
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error(`${server.name}: README check failed — ${error}`);

    return {
      serverId: server.id,
      serverName: server.name,
      repo: server.repo,
      newEnvVars: [],
      deprecatedFeatures: [],
      hasChanges: false,
    };
  }
}

function isCommonFalsePositive(varName: string): boolean {
  const falsePositives = new Set([
    "README",
    "LICENSE",
    "CONTRIBUTING",
    "CHANGELOG",
    "TODO",
    "NOTE",
    "WARNING",
    "IMPORTANT",
    "EXAMPLE",
    "DEFAULT",
    "USAGE",
    "INSTALL",
    "BUILD",
    "TRUE",
    "FALSE",
    "NULL",
    "UNDEFINED",
    "NODE_ENV",
    "PATH",
    "HOME",
    "USER",
    "SHELL",
    "HTTP_PROXY",
    "HTTPS_PROXY",
    "NO_PROXY",
  ]);
  return falsePositives.has(varName);
}

export async function checkAllReadmes(
  servers: ServerManifestEntry[]
): Promise<ReadmeCheckResult[]> {
  const results: ReadmeCheckResult[] = [];

  for (const server of servers) {
    const result = await checkReadme(server);
    results.push(result);
    // Rate limit
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return results;
}
