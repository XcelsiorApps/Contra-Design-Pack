# OpenClaw Design/Creative Pack — Setup Guide

Welcome! This guide will get all 10 MCP servers running in **Claude Desktop**, **ChatGPT**, and/or **OpenClaw**.

## Prerequisites

- **Node.js 18+** installed ([download](https://nodejs.org))
- At least one of:
  - **Claude Desktop** ([download](https://claude.ai/download))
  - **ChatGPT Desktop** with Developer Mode ([download](https://openai.com/chatgpt/desktop/))
  - **OpenClaw** ([docs](https://docs.openclaw.ai))
- **Optional:** Python `uv` package manager (for BlenderMCP only) — [install uv](https://docs.astral.sh/uv/getting-started/installation/)
- **Optional:** Blender (for BlenderMCP only) — [download Blender](https://www.blender.org/download/)

## Quick Setup (Recommended)

### macOS / Linux
```bash
cd bundle/
chmod +x setup.sh
./setup.sh
```

### Windows
```powershell
cd bundle\
.\setup.ps1
```

The setup script will:
1. Ask which platform(s) you want to configure (Claude, ChatGPT, OpenClaw, or all)
2. Back up any existing config
3. Ask for your API keys interactively (only 4 keys needed — 6 servers need none!)
4. Write the config file(s) to the correct location(s)
5. Show you next steps

## Manual Setup

If you prefer to configure manually, copy the appropriate config file and replace all `${...}` placeholders with your actual API keys.

### Claude Desktop
1. Copy `claude_desktop_config.json` to:
   - **macOS**: `~/Library/Application Support/Claude/`
   - **Windows**: `%APPDATA%\Claude\`
   - **Linux**: `~/.config/Claude/`
2. Restart Claude Desktop.

### ChatGPT (Developer Mode)
1. Enable Developer Mode: Settings -> Apps & Connectors -> Advanced settings
2. Copy `chatgpt_mcp_config.json` to:
   - **macOS**: `~/Library/Application Support/com.openai.chat/mcp_config.json`
   - **Windows**: `%LOCALAPPDATA%\com.openai.chat\mcp_config.json`
   - **Linux**: `~/.config/chatgpt/mcp_config.json`
3. Restart ChatGPT.

### OpenClaw
1. Copy `openclaw_config.json` to:
   - **All platforms**: `~/.openclaw/openclaw.json`
2. Restart your OpenClaw instance.

## Getting API Keys

### No API Key Needed (6 servers — works immediately!)
- **Colors & Fonts** — Browse curated color palettes and font pairings
- **Adobe Spectrum** — Access design system tokens and typography
- **Universal Screenshot** — Capture screenshots of any webpage
- **Hugeicons** — Browse and retrieve icons
- **BlenderMCP** — Control Blender for 3D modeling (requires `uvx` + Blender)
- **Color Convert** — Convert color formats and check accessibility contrast

### Figma (Framelink Figma MCP)
1. Log in to [figma.com](https://figma.com)
2. Go to Settings -> Account -> Personal access tokens
3. Click "Generate new token"
4. Give it a descriptive name (e.g., "OpenClaw MCP")
5. Copy the token — this is your `FIGMA_API_KEY`

### Replicate (Replicate Flux MCP)
1. Sign up at [replicate.com](https://replicate.com)
2. Go to Account Settings -> API tokens
3. Create a new token
4. Copy the token — this is your `REPLICATE_API_TOKEN`
5. Note: Replicate charges per image generated (typically $0.003-0.05 per image)

### SVGMaker
1. Sign up at [svgmaker.io](https://svgmaker.io)
2. Go to your account/dashboard
3. Find or generate your API key
4. Copy the key — this is your `SVGMAKER_API_KEY`

### Unsplash (Unsplash Smart MCP)
1. Sign up at [unsplash.com/developers](https://unsplash.com/developers)
2. Click "Your apps" -> "New Application"
3. Accept the API guidelines and create the app
4. Copy the "Access Key" — this is your `UNSPLASH_ACCESS_KEY`
5. Free tier: 50 requests/hour

### BlenderMCP (Additional Requirements)
BlenderMCP requires two additional tools beyond Node.js:
1. **Blender** — Install from [blender.org](https://www.blender.org/download/)
2. **Python uv** — Install from [docs.astral.sh/uv](https://docs.astral.sh/uv/getting-started/installation/):
   - macOS/Linux: `curl -LsSf https://astral.sh/uv/install.sh | sh`
   - Windows: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`
3. No API key is needed — BlenderMCP connects directly to Blender

## Verifying the Setup

### Claude Desktop
1. Open a new conversation
2. Ask: "What MCP tools do you have available?"
3. You should see tools from the servers you configured

### ChatGPT
1. Open a new chat
2. Click the **+** button -> "More" -> select your configured servers
3. Ask ChatGPT to use one of the tools

### OpenClaw
1. Send a message to your OpenClaw agent
2. Ask it to list available tools
3. Verify the servers appear

## Troubleshooting

**Server not appearing?**
- Check that Node.js is installed: `node --version`
- Restart the app completely (quit, not just close)
- Check the app's logs for errors

**BlenderMCP not working?**
- Ensure Blender is installed and running
- Ensure `uvx` is installed: `uvx --version`
- BlenderMCP communicates with Blender via a local connection — Blender must be open

**ChatGPT Developer Mode not available?**
- Developer Mode requires ChatGPT Plus, Team, or Enterprise
- Go to Settings -> Apps & Connectors -> Advanced settings to enable it

**API key errors?**
- Double-check the key has no extra spaces
- Ensure the key has the correct permissions
- Some keys expire — regenerate if needed

**Need help?**
Contact support through your Contra purchase page.
