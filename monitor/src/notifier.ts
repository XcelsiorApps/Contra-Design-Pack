import nodemailer from "nodemailer";
import { logger } from "./utils/logger.js";
import type { AlertPayload, AlertChannelConfig, AlertsConfig } from "./types.js";
import * as fs from "node:fs";
import * as path from "node:path";

const ALERTS_CONFIG_PATH = path.resolve(
  import.meta.dirname,
  "../config/alerts.json"
);

function loadAlertsConfig(): AlertsConfig {
  if (!fs.existsSync(ALERTS_CONFIG_PATH)) {
    logger.warn("No alerts.json found — notifications disabled");
    return { channels: [] };
  }
  const content = fs.readFileSync(ALERTS_CONFIG_PATH, "utf-8");
  return JSON.parse(content) as AlertsConfig;
}

function formatMarkdown(payload: AlertPayload): string {
  const lines: string[] = [];
  const icon =
    payload.severity === "critical"
      ? "[CRITICAL]"
      : payload.severity === "warning"
        ? "[WARNING]"
        : "[INFO]";

  lines.push(`${icon} ${payload.title}`);
  lines.push("");
  lines.push(payload.summary);
  lines.push("");

  if (payload.results.health) {
    const broken = payload.results.health.filter((h) => h.status === "broken");
    const degraded = payload.results.health.filter(
      (h) => h.status === "degraded"
    );
    if (broken.length > 0) {
      lines.push("**Broken Servers:**");
      for (const h of broken) {
        lines.push(`- ${h.serverName}: ${h.error}`);
      }
      lines.push("");
    }
    if (degraded.length > 0) {
      lines.push("**Degraded Servers (missing API keys):**");
      for (const h of degraded) {
        lines.push(`- ${h.serverName}: ${h.error}`);
      }
      lines.push("");
    }
  }

  if (payload.results.schemaDiffs) {
    const changed = payload.results.schemaDiffs.filter((d) => d.hasChanges);
    if (changed.length > 0) {
      lines.push("**Schema Changes:**");
      for (const d of changed) {
        lines.push(
          `- ${d.serverName}: +${d.added.length} added, -${d.removed.length} removed, ~${d.modified.length} modified`
        );
      }
      lines.push("");
    }
  }

  if (payload.results.releases) {
    const updates = payload.results.releases.filter((r) => r.hasUpdate);
    if (updates.length > 0) {
      lines.push("**New Releases:**");
      for (const r of updates) {
        const breaking = r.isBreaking ? " [BREAKING]" : "";
        lines.push(
          `- ${r.serverName}: ${r.currentVersion} -> ${r.latestVersion}${breaking}`
        );
        if (r.releaseUrl) {
          lines.push(`  ${r.releaseUrl}`);
        }
      }
      lines.push("");
    }
  }

  if (payload.results.readmeChanges) {
    const changed = payload.results.readmeChanges.filter((r) => r.hasChanges);
    if (changed.length > 0) {
      lines.push("**README Changes:**");
      for (const r of changed) {
        if (r.newEnvVars.length > 0) {
          lines.push(
            `- ${r.serverName}: new env vars: ${r.newEnvVars.join(", ")}`
          );
        }
        if (r.deprecatedFeatures.length > 0) {
          lines.push(
            `- ${r.serverName}: ${r.deprecatedFeatures.length} deprecation notice(s)`
          );
        }
      }
      lines.push("");
    }
  }

  lines.push(`_Timestamp: ${payload.timestamp}_`);
  return lines.join("\n");
}

async function sendSlack(
  config: Record<string, string>,
  payload: AlertPayload
): Promise<void> {
  const webhookUrl = config.webhook_url || process.env.SLACK_WEBHOOK_URL;
  if (!webhookUrl) {
    logger.warn("Slack webhook URL not configured — skipping");
    return;
  }

  const text = formatMarkdown(payload);
  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    throw new Error(`Slack webhook failed: ${response.status}`);
  }
  logger.info("Slack notification sent");
}

async function sendDiscord(
  config: Record<string, string>,
  payload: AlertPayload
): Promise<void> {
  const webhookUrl = config.webhook_url || process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    logger.warn("Discord webhook URL not configured — skipping");
    return;
  }

  const content = formatMarkdown(payload);
  // Discord has a 2000 char limit
  const truncated =
    content.length > 1900
      ? content.slice(0, 1900) + "\n\n_...truncated_"
      : content;

  const response = await fetch(webhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: truncated }),
  });

  if (!response.ok) {
    throw new Error(`Discord webhook failed: ${response.status}`);
  }
  logger.info("Discord notification sent");
}

async function sendEmail(
  config: Record<string, string>,
  payload: AlertPayload
): Promise<void> {
  const host = config.smtp_host || process.env.SMTP_HOST;
  const port = parseInt(config.smtp_port || process.env.SMTP_PORT || "587");
  const user = config.smtp_user || process.env.SMTP_USER;
  const pass = config.smtp_pass || process.env.SMTP_PASS;
  const to = config.to || process.env.ALERT_EMAIL_TO;
  const from = config.from || process.env.ALERT_EMAIL_FROM || "openclaw-monitor@localhost";

  if (!host || !to) {
    logger.warn("Email not fully configured — skipping");
    return;
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: user && pass ? { user, pass } : undefined,
  });

  await transporter.sendMail({
    from,
    to,
    subject: `${payload.severity.toUpperCase()}: ${payload.title}`,
    text: formatMarkdown(payload),
  });

  logger.info(`Email notification sent to ${to}`);
}

async function createGitHubIssue(
  config: Record<string, string>,
  payload: AlertPayload
): Promise<void> {
  const token = process.env.GITHUB_TOKEN;
  const repo = config.repo;
  if (!token || !repo) {
    logger.warn("GitHub Issues not configured — skipping");
    return;
  }

  const body = formatMarkdown(payload);
  const labels = ["compliance-monitor"];
  if (payload.severity === "critical") labels.push("critical");

  const response = await fetch(
    `https://api.github.com/repos/${repo}/issues`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "openclaw-monitor/1.0",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        title: `[Monitor] ${payload.title}`,
        body,
        labels,
      }),
    }
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `GitHub Issues API ${response.status}: ${errorBody}`
    );
  }

  const issue = (await response.json()) as { html_url: string };
  logger.info(`GitHub Issue created: ${issue.html_url}`);
}

const SENDERS: Record<
  string,
  (config: Record<string, string>, payload: AlertPayload) => Promise<void>
> = {
  slack: sendSlack,
  discord: sendDiscord,
  email: sendEmail,
  "github-issues": createGitHubIssue,
};

export async function sendAlerts(payload: AlertPayload): Promise<void> {
  const alertsConfig = loadAlertsConfig();
  const enabledChannels = alertsConfig.channels.filter((c) => c.enabled);

  if (enabledChannels.length === 0) {
    logger.warn("No alert channels enabled — printing to console only");
    console.log("\n" + formatMarkdown(payload) + "\n");
    return;
  }

  // Send all alerts in parallel
  const promises = enabledChannels.map(async (channel) => {
    const sender = SENDERS[channel.type];
    if (!sender) {
      logger.warn(`Unknown alert channel type: ${channel.type}`);
      return;
    }

    try {
      await sender(channel.config, payload);
    } catch (err) {
      const error = err instanceof Error ? err.message : String(err);
      logger.error(`Failed to send ${channel.type} alert: ${error}`);
    }
  });

  await Promise.all(promises);
}
