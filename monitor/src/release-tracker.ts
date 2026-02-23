import { logger } from "./utils/logger.js";
import type { ServerManifestEntry, ReleaseInfo } from "./types.js";
import * as fs from "node:fs";
import * as path from "node:path";

const VERSIONS_FILE = path.resolve(
  import.meta.dirname,
  "../../snapshots/releases/versions.json"
);

const BREAKING_KEYWORDS = [
  "breaking change",
  "breaking:",
  "BREAKING",
  "removed",
  "deprecated",
  "migration required",
  "incompatible",
  "major version",
];

interface GitHubRelease {
  tag_name: string;
  name: string;
  body: string;
  html_url: string;
  published_at: string;
  prerelease: boolean;
  draft: boolean;
}

type VersionsMap = Record<string, string>;

function loadVersions(): VersionsMap {
  if (!fs.existsSync(VERSIONS_FILE)) return {};
  const content = fs.readFileSync(VERSIONS_FILE, "utf-8");
  return JSON.parse(content) as VersionsMap;
}

function saveVersions(versions: VersionsMap): void {
  fs.mkdirSync(path.dirname(VERSIONS_FILE), { recursive: true });
  fs.writeFileSync(VERSIONS_FILE, JSON.stringify(versions, null, 2) + "\n");
}

function hasBreakingKeywords(text: string): boolean {
  const lower = text.toLowerCase();
  return BREAKING_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));
}

export async function checkRelease(
  server: ServerManifestEntry
): Promise<ReleaseInfo> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "openclaw-monitor/1.0",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const versions = loadVersions();
  const currentVersion = versions[server.id] || "unknown";

  try {
    const url = `https://api.github.com/repos/${server.repo}/releases?per_page=5`;
    const response = await fetch(url, { headers });

    if (!response.ok) {
      if (response.status === 404) {
        // Try tags instead (some repos don't use GitHub Releases)
        return await checkTags(server, currentVersion, headers);
      }
      throw new Error(`GitHub API ${response.status}: ${response.statusText}`);
    }

    const releases = (await response.json()) as GitHubRelease[];
    const stable = releases.filter((r) => !r.prerelease && !r.draft);

    if (stable.length === 0) {
      return await checkTags(server, currentVersion, headers);
    }

    const latest = stable[0];
    const latestVersion = latest.tag_name.replace(/^v/, "");
    const hasUpdate =
      currentVersion !== "unknown" && currentVersion !== latestVersion;
    const isBreaking = hasUpdate && hasBreakingKeywords(latest.body || "");

    if (hasUpdate) {
      logger.warn(
        `${server.name}: update available ${currentVersion} → ${latestVersion}` +
          (isBreaking ? " [BREAKING]" : "")
      );
    } else {
      logger.info(`${server.name}: up to date (${latestVersion})`);
    }

    return {
      serverId: server.id,
      serverName: server.name,
      repo: server.repo,
      currentVersion,
      latestVersion,
      hasUpdate,
      isBreaking,
      releaseNotes: latest.body || undefined,
      releaseUrl: latest.html_url,
      publishedAt: latest.published_at,
    };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    logger.error(`${server.name}: release check failed — ${error}`);

    return {
      serverId: server.id,
      serverName: server.name,
      repo: server.repo,
      currentVersion,
      latestVersion: "unknown",
      hasUpdate: false,
      isBreaking: false,
    };
  }
}

async function checkTags(
  server: ServerManifestEntry,
  currentVersion: string,
  headers: Record<string, string>
): Promise<ReleaseInfo> {
  const url = `https://api.github.com/repos/${server.repo}/tags?per_page=1`;
  const response = await fetch(url, { headers });

  if (!response.ok) {
    return {
      serverId: server.id,
      serverName: server.name,
      repo: server.repo,
      currentVersion,
      latestVersion: "unknown",
      hasUpdate: false,
      isBreaking: false,
    };
  }

  const tags = (await response.json()) as Array<{ name: string }>;
  if (tags.length === 0) {
    return {
      serverId: server.id,
      serverName: server.name,
      repo: server.repo,
      currentVersion,
      latestVersion: "unknown",
      hasUpdate: false,
      isBreaking: false,
    };
  }

  const latestVersion = tags[0].name.replace(/^v/, "");
  const hasUpdate =
    currentVersion !== "unknown" && currentVersion !== latestVersion;

  return {
    serverId: server.id,
    serverName: server.name,
    repo: server.repo,
    currentVersion,
    latestVersion,
    hasUpdate,
    isBreaking: false, // Can't determine from tags alone
  };
}

export async function checkAllReleases(
  servers: ServerManifestEntry[]
): Promise<ReleaseInfo[]> {
  const results: ReleaseInfo[] = [];

  for (const server of servers) {
    const result = await checkRelease(server);
    results.push(result);
    // Rate limit: 100ms between requests
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  return results;
}

export function updateVersionSnapshots(releases: ReleaseInfo[]): void {
  const versions = loadVersions();

  for (const release of releases) {
    if (release.latestVersion !== "unknown") {
      versions[release.serverId] = release.latestVersion;
    }
  }

  saveVersions(versions);
  logger.info("Version snapshots updated");
}
