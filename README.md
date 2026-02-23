# OpenClaw Design/Creative Pack

> 10 pre-configured MCP servers for **Claude Desktop, ChatGPT, and OpenClaw** — built for UI/UX designers, graphic designers, web designers, and 3D artists.

## What's Included

This bundle gives you instant access to 10 curated MCP (Model Context Protocol) servers that supercharge your AI assistant for design and creative workflows. Works with all major MCP-compatible platforms.

**6 of 10 servers need NO API key** — immediate value out of the box.

### Supported Platforms

| Platform | Config File | Setup |
|----------|------------|-------|
| **Claude Desktop** | `claude_desktop_config.json` | Automatic via setup script |
| **ChatGPT** (Developer Mode) | `chatgpt_mcp_config.json` | Automatic via setup script |
| **OpenClaw** | `openclaw_config.json` | Automatic via setup script |

### Figma & Design
| Server | What It Does | API Key? |
|--------|-------------|----------|
| **Framelink Figma** | Read and inspect Figma designs, translate to code | Yes |
| **Adobe Spectrum** | Access design system tokens, colors, and typography | No |

### Image & Vector
| Server | What It Does | API Key? |
|--------|-------------|----------|
| **Replicate Flux** | Generate images and SVGs with Flux AI models | Yes |
| **SVGMaker** | Generate and edit SVG vector graphics | Yes |
| **Unsplash Smart** | Search and retrieve high-quality stock photos | Yes |

### Color & Icons
| Server | What It Does | API Key? |
|--------|-------------|----------|
| **Colors & Fonts** | Browse curated color palettes and font pairings | No |
| **Hugeicons** | Browse and retrieve icons from the Hugeicons library | No |
| **Color Convert** | Convert color formats and check accessibility contrast | No |

### Screenshots & 3D
| Server | What It Does | API Key? |
|--------|-------------|----------|
| **Universal Screenshot** | Capture screenshots of any webpage for reference | No |
| **BlenderMCP** | Control Blender for 3D modeling and rendering | No |

## Quick Start

1. **Unzip** the bundle
2. **Run the setup script:**
   - macOS/Linux: `cd bundle && ./setup.sh`
   - Windows: `cd bundle && .\setup.ps1`
3. **Choose your platform(s)** — Claude Desktop, ChatGPT, OpenClaw, or all three
4. **Enter your API keys** when prompted (only 4 needed — 6 servers work instantly!)
5. **Restart your app** and start designing!

Six servers (Colors & Fonts, Adobe Spectrum, Universal Screenshot, Hugeicons, BlenderMCP, Color Convert) work immediately with zero setup. The rest activate as you add API keys.

See `bundle/SETUP_GUIDE.md` for detailed API key instructions.

## What You Can Do

Once set up, just ask your AI assistant naturally:

- *"Pull my Figma design and convert it to a React component"*
- *"Generate a hero image for my landing page with a purple gradient background"*
- *"Find me a color palette that's accessible for colorblind users"*
- *"Take a screenshot of competitor.com and suggest UI improvements"*
- *"Create an SVG icon set for my navigation menu"*
- *"Find me a stock photo of a modern workspace and check its license"*

## Compliance Monitor

This bundle includes an automated compliance monitoring system that tracks all 10 MCP servers for:

- **Breaking changes** in upstream releases
- **API requirement changes** (new env vars, deprecated features)
- **Tool schema drift** (added, removed, or modified tools)

The monitor runs automatically via GitHub Actions and alerts you via GitHub Issues (with optional Slack, Discord, and email).

### Running Locally

```bash
npm install
npm run build

# Health check all servers
npm run health-check

# Check for new releases
npm run release-check

# Full compliance check
npm run full-check

# Update baseline snapshots
npm run update-snapshots
```

## Support

Questions? Contact support through your Contra purchase page.

---

Built by [OpenClaw](https://contra.com) with care for designers and creative professionals.
