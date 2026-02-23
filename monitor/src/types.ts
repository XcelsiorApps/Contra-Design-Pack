export interface EnvVar {
  name: string;
  required: boolean;
  description: string;
}

export interface ServerManifestEntry {
  id: string;
  name: string;
  category: string;
  description: string;
  repo: string;
  package: string;
  command: string;
  args: string[];
  license: string;
  envVars: EnvVar[];
  tier: 1 | 2; // 1 = no API key, 2 = requires API key
  docsUrl: string;
}

export interface Manifest {
  servers: ServerManifestEntry[];
}

export interface ToolSchema {
  name: string;
  description?: string;
  inputSchema?: Record<string, unknown>;
}

export interface ServerSnapshot {
  serverId: string;
  timestamp: string;
  tools: ToolSchema[];
}

export interface HealthCheckResult {
  serverId: string;
  serverName: string;
  status: "healthy" | "degraded" | "broken";
  toolCount: number;
  tools: ToolSchema[];
  error?: string;
  duration: number;
}

export interface SchemaDiffResult {
  serverId: string;
  serverName: string;
  hasChanges: boolean;
  added: string[];
  removed: string[];
  modified: string[];
  details: SchemaDiffDetail[];
}

export interface SchemaDiffDetail {
  kind: "N" | "D" | "E" | "A"; // New, Deleted, Edited, Array
  path: string[];
  lhs?: unknown;
  rhs?: unknown;
}

export interface ReleaseInfo {
  serverId: string;
  serverName: string;
  repo: string;
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  isBreaking: boolean;
  releaseNotes?: string;
  releaseUrl?: string;
  publishedAt?: string;
}

export interface ReadmeCheckResult {
  serverId: string;
  serverName: string;
  repo: string;
  newEnvVars: string[];
  deprecatedFeatures: string[];
  hasChanges: boolean;
  rawContent?: string;
}

export type AlertSeverity = "info" | "warning" | "critical";

export interface AlertPayload {
  title: string;
  severity: AlertSeverity;
  summary: string;
  details: string;
  timestamp: string;
  results: {
    health?: HealthCheckResult[];
    schemaDiffs?: SchemaDiffResult[];
    releases?: ReleaseInfo[];
    readmeChanges?: ReadmeCheckResult[];
  };
}

export interface AlertChannelConfig {
  type: "slack" | "discord" | "email" | "github-issues";
  enabled: boolean;
  config: Record<string, string>;
}

export interface AlertsConfig {
  channels: AlertChannelConfig[];
}

export type MonitorMode = "health" | "releases" | "full" | "snapshot";
