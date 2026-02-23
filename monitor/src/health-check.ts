import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { logger } from "./utils/logger.js";
import type {
  ServerManifestEntry,
  HealthCheckResult,
  ToolSchema,
  ServerSnapshot,
} from "./types.js";
import * as fs from "node:fs";
import * as path from "node:path";

const SNAPSHOT_DIR = path.resolve(
  import.meta.dirname,
  "../../snapshots/tools"
);
const CONNECT_TIMEOUT = 30_000;

export async function checkServer(
  server: ServerManifestEntry
): Promise<HealthCheckResult> {
  const start = Date.now();

  // For tier 2 servers, check if required env vars are set
  if (server.tier === 2) {
    const missingVars = server.envVars
      .filter((v) => v.required && !process.env[v.name])
      .map((v) => v.name);

    if (missingVars.length > 0) {
      logger.info(
        `Skipping ${server.name} (tier 2) — missing env vars: ${missingVars.join(", ")}`
      );
      return {
        serverId: server.id,
        serverName: server.name,
        status: "degraded",
        toolCount: 0,
        tools: [],
        error: `Missing required env vars: ${missingVars.join(", ")}`,
        duration: Date.now() - start,
      };
    }
  }

  try {
    const env: Record<string, string> = { ...process.env as Record<string, string> };
    for (const v of server.envVars) {
      if (process.env[v.name]) {
        env[v.name] = process.env[v.name]!;
      }
    }

    const transport = new StdioClientTransport({
      command: server.command,
      args: server.args,
      env,
    });

    const client = new Client(
      { name: "openclaw-monitor", version: "1.0.0" },
      { capabilities: {} }
    );

    // Connect with timeout
    await Promise.race([
      client.connect(transport),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("Connection timeout")), CONNECT_TIMEOUT)
      ),
    ]);

    // List tools
    const toolsResponse = await client.listTools();
    const tools: ToolSchema[] = (toolsResponse.tools || []).map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema as Record<string, unknown> | undefined,
    }));

    // Clean up
    await client.close();

    logger.info(
      `${server.name}: healthy (${tools.length} tools, ${Date.now() - start}ms)`
    );

    return {
      serverId: server.id,
      serverName: server.name,
      status: "healthy",
      toolCount: tools.length,
      tools,
      duration: Date.now() - start,
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error(`${server.name}: broken — ${error}`);

    return {
      serverId: server.id,
      serverName: server.name,
      status: "broken",
      toolCount: 0,
      tools: [],
      error,
      duration: Date.now() - start,
    };
  }
}

export async function checkAllServers(
  servers: ServerManifestEntry[]
): Promise<HealthCheckResult[]> {
  const results: HealthCheckResult[] = [];

  // Sequential to avoid resource contention
  for (const server of servers) {
    const result = await checkServer(server);
    results.push(result);
  }

  return results;
}

export function saveSnapshot(result: HealthCheckResult): void {
  if (result.tools.length === 0) return;

  const snapshot: ServerSnapshot = {
    serverId: result.serverId,
    timestamp: new Date().toISOString(),
    tools: result.tools,
  };

  fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
  const filePath = path.join(SNAPSHOT_DIR, `${result.serverId}.json`);
  fs.writeFileSync(filePath, JSON.stringify(snapshot, null, 2) + "\n");
  logger.info(`Snapshot saved: ${filePath}`);
}

export function loadSnapshot(serverId: string): ServerSnapshot | null {
  const filePath = path.join(SNAPSHOT_DIR, `${serverId}.json`);
  if (!fs.existsSync(filePath)) return null;

  const content = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(content) as ServerSnapshot;
}
