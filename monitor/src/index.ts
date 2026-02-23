import { logger } from "./utils/logger.js";
import { checkAllServers, saveSnapshot } from "./health-check.js";
import { diffAllSchemas } from "./schema-diff.js";
import { checkAllReleases, updateVersionSnapshots } from "./release-tracker.js";
import { checkAllReadmes } from "./readme-parser.js";
import { sendAlerts } from "./notifier.js";
import type {
  Manifest,
  MonitorMode,
  AlertPayload,
  AlertSeverity,
  HealthCheckResult,
  SchemaDiffResult,
  ReleaseInfo,
  ReadmeCheckResult,
} from "./types.js";
import * as fs from "node:fs";
import * as path from "node:path";

const MANIFEST_PATH = path.resolve(
  import.meta.dirname,
  "../../bundle/servers/manifest.json"
);

function loadManifest(): Manifest {
  const content = fs.readFileSync(MANIFEST_PATH, "utf-8");
  return JSON.parse(content) as Manifest;
}

function parseMode(): MonitorMode {
  const args = process.argv.slice(2);
  const modeIdx = args.indexOf("--mode");
  if (modeIdx !== -1 && args[modeIdx + 1]) {
    const mode = args[modeIdx + 1] as MonitorMode;
    if (["health", "releases", "full", "snapshot"].includes(mode)) {
      return mode;
    }
  }
  return "full";
}

function determineSeverity(
  health?: HealthCheckResult[],
  diffs?: SchemaDiffResult[],
  releases?: ReleaseInfo[],
  readmes?: ReadmeCheckResult[]
): AlertSeverity {
  // Critical: any server broken or breaking release detected
  if (health?.some((h) => h.status === "broken")) return "critical";
  if (releases?.some((r) => r.isBreaking)) return "critical";

  // Warning: schema changes, new releases, or README changes
  if (diffs?.some((d) => d.hasChanges)) return "warning";
  if (releases?.some((r) => r.hasUpdate)) return "warning";
  if (readmes?.some((r) => r.hasChanges)) return "warning";

  return "info";
}

function buildSummary(
  health?: HealthCheckResult[],
  diffs?: SchemaDiffResult[],
  releases?: ReleaseInfo[],
  readmes?: ReadmeCheckResult[]
): string {
  const parts: string[] = [];

  if (health) {
    const healthy = health.filter((h) => h.status === "healthy").length;
    const degraded = health.filter((h) => h.status === "degraded").length;
    const broken = health.filter((h) => h.status === "broken").length;
    parts.push(
      `Health: ${healthy} healthy, ${degraded} degraded, ${broken} broken`
    );
  }

  if (diffs) {
    const changed = diffs.filter((d) => d.hasChanges).length;
    parts.push(`Schema: ${changed} server(s) with changes`);
  }

  if (releases) {
    const updates = releases.filter((r) => r.hasUpdate).length;
    const breaking = releases.filter((r) => r.isBreaking).length;
    parts.push(
      `Releases: ${updates} update(s)${breaking > 0 ? `, ${breaking} breaking` : ""}`
    );
  }

  if (readmes) {
    const changed = readmes.filter((r) => r.hasChanges).length;
    parts.push(`READMEs: ${changed} with changes`);
  }

  return parts.join(" | ");
}

async function runHealthMode(manifest: Manifest) {
  logger.info("Running health check mode...");
  const results = await checkAllServers(manifest.servers);
  const diffs = diffAllSchemas(results);

  const severity = determineSeverity(results, diffs);
  if (severity !== "info") {
    const payload: AlertPayload = {
      title: "Health Check Alert",
      severity,
      summary: buildSummary(results, diffs),
      details: "",
      timestamp: new Date().toISOString(),
      results: { health: results, schemaDiffs: diffs },
    };
    await sendAlerts(payload);
  }

  printHealthSummary(results, diffs);
  return results.some((r) => r.status === "broken") ? 1 : 0;
}

async function runReleasesMode(manifest: Manifest) {
  logger.info("Running release check mode...");
  const releases = await checkAllReleases(manifest.servers);
  const readmes = await checkAllReadmes(manifest.servers);

  const severity = determineSeverity(undefined, undefined, releases, readmes);
  if (severity !== "info") {
    const payload: AlertPayload = {
      title: "Release Monitor Alert",
      severity,
      summary: buildSummary(undefined, undefined, releases, readmes),
      details: "",
      timestamp: new Date().toISOString(),
      results: { releases, readmeChanges: readmes },
    };
    await sendAlerts(payload);
  }

  // Update version snapshots after checking
  updateVersionSnapshots(releases);

  printReleaseSummary(releases, readmes);
  return releases.some((r) => r.isBreaking) ? 1 : 0;
}

async function runSnapshotMode(manifest: Manifest) {
  logger.info("Running snapshot mode — updating baselines...");
  const results = await checkAllServers(manifest.servers);

  for (const result of results) {
    if (result.status === "healthy") {
      saveSnapshot(result);
    }
  }

  const releases = await checkAllReleases(manifest.servers);
  updateVersionSnapshots(releases);

  logger.info("Snapshots updated successfully");
  return 0;
}

async function runFullMode(manifest: Manifest) {
  logger.info("Running full compliance check...");

  const healthResults = await checkAllServers(manifest.servers);
  const diffs = diffAllSchemas(healthResults);
  const releases = await checkAllReleases(manifest.servers);
  const readmes = await checkAllReadmes(manifest.servers);

  const severity = determineSeverity(healthResults, diffs, releases, readmes);
  if (severity !== "info") {
    const payload: AlertPayload = {
      title: "Full Compliance Check Alert",
      severity,
      summary: buildSummary(healthResults, diffs, releases, readmes),
      details: "",
      timestamp: new Date().toISOString(),
      results: {
        health: healthResults,
        schemaDiffs: diffs,
        releases,
        readmeChanges: readmes,
      },
    };
    await sendAlerts(payload);
  }

  printHealthSummary(healthResults, diffs);
  printReleaseSummary(releases, readmes);

  const hasCritical =
    healthResults.some((r) => r.status === "broken") ||
    releases.some((r) => r.isBreaking);
  return hasCritical ? 1 : 0;
}

function printHealthSummary(
  results: HealthCheckResult[],
  diffs: SchemaDiffResult[]
) {
  console.log("\n=== Health Check Summary ===");
  for (const r of results) {
    const icon =
      r.status === "healthy"
        ? "[OK]"
        : r.status === "degraded"
          ? "[DEGRADED]"
          : "[BROKEN]";
    console.log(
      `  ${icon} ${r.serverName} — ${r.toolCount} tools (${r.duration}ms)${r.error ? ` — ${r.error}` : ""}`
    );
  }

  const changedDiffs = diffs.filter((d) => d.hasChanges);
  if (changedDiffs.length > 0) {
    console.log("\n=== Schema Changes ===");
    for (const d of changedDiffs) {
      console.log(
        `  ${d.serverName}: +${d.added.length} -${d.removed.length} ~${d.modified.length}`
      );
    }
  }
  console.log("");
}

function printReleaseSummary(
  releases: ReleaseInfo[],
  readmes: ReadmeCheckResult[]
) {
  console.log("\n=== Release Summary ===");
  for (const r of releases) {
    const status = r.hasUpdate
      ? r.isBreaking
        ? "[BREAKING]"
        : "[UPDATE]"
      : "[CURRENT]";
    console.log(
      `  ${status} ${r.serverName}: ${r.currentVersion} -> ${r.latestVersion}`
    );
  }

  const readmeChanges = readmes.filter((r) => r.hasChanges);
  if (readmeChanges.length > 0) {
    console.log("\n=== README Changes ===");
    for (const r of readmeChanges) {
      if (r.newEnvVars.length > 0) {
        console.log(`  ${r.serverName}: new env vars: ${r.newEnvVars.join(", ")}`);
      }
      if (r.deprecatedFeatures.length > 0) {
        console.log(
          `  ${r.serverName}: ${r.deprecatedFeatures.length} deprecation(s)`
        );
      }
    }
  }
  console.log("");
}

async function main() {
  const mode = parseMode();
  logger.info(`OpenClaw Compliance Monitor — mode: ${mode}`);

  const manifest = loadManifest();
  logger.info(`Loaded ${manifest.servers.length} servers from manifest`);

  let exitCode: number;

  switch (mode) {
    case "health":
      exitCode = await runHealthMode(manifest);
      break;
    case "releases":
      exitCode = await runReleasesMode(manifest);
      break;
    case "snapshot":
      exitCode = await runSnapshotMode(manifest);
      break;
    case "full":
      exitCode = await runFullMode(manifest);
      break;
  }

  process.exit(exitCode);
}

main().catch((err) => {
  logger.error(`Fatal error: ${err}`);
  process.exit(2);
});
