#!/usr/bin/env bash
set -euo pipefail

# OpenClaw Design/Creative Pack — macOS/Linux Setup
# Configures MCP servers for Claude Desktop, ChatGPT, and/or OpenClaw

BOLD='\033[1m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${BOLD}========================================${NC}"
echo -e "${BOLD} OpenClaw Design/Creative Pack Setup${NC}"
echo -e "${BOLD}========================================${NC}"
echo ""

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Check Node.js
if ! command -v node &> /dev/null; then
  echo -e "${RED}Error: Node.js is required. Install from https://nodejs.org${NC}"
  exit 1
fi

echo -e "${GREEN}Node.js found:${NC} $(node --version)"

# Check for uvx (optional — needed for BlenderMCP)
if command -v uvx &> /dev/null; then
  echo -e "${GREEN}uvx found:${NC} BlenderMCP (3D modeling) will be available"
else
  echo -e "${YELLOW}uvx not found:${NC} BlenderMCP (3D modeling) requires Python's uv package manager"
  echo -e "  Install uv: ${CYAN}curl -LsSf https://astral.sh/uv/install.sh | sh${NC}"
  echo -e "  BlenderMCP also requires Blender to be installed."
  echo -e "  All other 9 servers will work without uvx."
fi
echo ""

# Platform selection
echo -e "${BOLD}Which platform(s) do you want to configure?${NC}"
echo "  1) Claude Desktop"
echo "  2) ChatGPT (Developer Mode)"
echo "  3) OpenClaw"
echo "  4) All of the above"
echo ""
read -rp "Enter your choice (1-4): " PLATFORM_CHOICE
echo ""

# Determine which configs to generate
DO_CLAUDE=false
DO_CHATGPT=false
DO_OPENCLAW=false

case "$PLATFORM_CHOICE" in
  1) DO_CLAUDE=true ;;
  2) DO_CHATGPT=true ;;
  3) DO_OPENCLAW=true ;;
  4) DO_CLAUDE=true; DO_CHATGPT=true; DO_OPENCLAW=true ;;
  *)
    echo -e "${RED}Invalid choice. Defaulting to Claude Desktop.${NC}"
    DO_CLAUDE=true
    ;;
esac

# Collect API keys interactively
echo -e "${BOLD}Enter your API keys (press Enter to skip optional ones):${NC}"
echo -e "${YELLOW}Note: 6 of 10 servers need NO API key and will work immediately.${NC}"
echo ""

read -rsp "Figma Personal Access Token: " FIGMA_API_KEY
echo ""

read -rsp "Replicate API Token: " REPLICATE_API_TOKEN
echo ""

read -rsp "SVGMaker API Key: " SVGMAKER_API_KEY
echo ""

read -rsp "Unsplash Access Key: " UNSPLASH_ACCESS_KEY
echo ""
echo ""

# Substitution helper
substitute_template() {
  local template="$1"
  local output="$2"

  sed \
    -e "s|\${FIGMA_API_KEY}|${FIGMA_API_KEY}|g" \
    -e "s|\${REPLICATE_API_TOKEN}|${REPLICATE_API_TOKEN}|g" \
    -e "s|\${SVGMAKER_API_KEY}|${SVGMAKER_API_KEY}|g" \
    -e "s|\${UNSPLASH_ACCESS_KEY}|${UNSPLASH_ACCESS_KEY}|g" \
    "$template" > "$output"
}

# === Claude Desktop ===
if [ "$DO_CLAUDE" = true ]; then
  echo -e "${CYAN}Configuring Claude Desktop...${NC}"
  TEMPLATE="$SCRIPT_DIR/claude_desktop_config.json"

  if [[ "$OSTYPE" == "darwin"* ]]; then
    CONFIG_DIR="$HOME/Library/Application Support/Claude"
  else
    CONFIG_DIR="$HOME/.config/Claude"
  fi
  CONFIG_FILE="$CONFIG_DIR/claude_desktop_config.json"

  if [ -f "$CONFIG_FILE" ]; then
    BACKUP="$CONFIG_FILE.backup.$(date +%Y%m%d%H%M%S)"
    cp "$CONFIG_FILE" "$BACKUP"
    echo -e "  ${YELLOW}Existing config backed up to:${NC} $BACKUP"
  fi

  mkdir -p "$CONFIG_DIR"
  substitute_template "$TEMPLATE" "$CONFIG_FILE"
  echo -e "  ${GREEN}Written to:${NC} $CONFIG_FILE"
  echo ""
fi

# === ChatGPT ===
if [ "$DO_CHATGPT" = true ]; then
  echo -e "${CYAN}Configuring ChatGPT...${NC}"
  TEMPLATE="$SCRIPT_DIR/chatgpt_mcp_config.json"

  if [[ "$OSTYPE" == "darwin"* ]]; then
    CONFIG_DIR="$HOME/Library/Application Support/com.openai.chat"
  else
    CONFIG_DIR="$HOME/.config/chatgpt"
  fi
  CONFIG_FILE="$CONFIG_DIR/mcp_config.json"

  if [ -f "$CONFIG_FILE" ]; then
    BACKUP="$CONFIG_FILE.backup.$(date +%Y%m%d%H%M%S)"
    cp "$CONFIG_FILE" "$BACKUP"
    echo -e "  ${YELLOW}Existing config backed up to:${NC} $BACKUP"
  fi

  mkdir -p "$CONFIG_DIR"
  substitute_template "$TEMPLATE" "$CONFIG_FILE"
  echo -e "  ${GREEN}Written to:${NC} $CONFIG_FILE"
  echo ""
  echo -e "  ${YELLOW}Note:${NC} You also need to enable Developer Mode in ChatGPT:"
  echo "    Settings -> Apps & Connectors -> Advanced settings -> Developer Mode"
  echo ""
fi

# === OpenClaw ===
if [ "$DO_OPENCLAW" = true ]; then
  echo -e "${CYAN}Configuring OpenClaw...${NC}"
  TEMPLATE="$SCRIPT_DIR/openclaw_config.json"

  if [[ "$OSTYPE" == "darwin"* ]]; then
    CONFIG_DIR="$HOME/.openclaw"
  else
    CONFIG_DIR="$HOME/.openclaw"
  fi
  CONFIG_FILE="$CONFIG_DIR/openclaw.json"

  if [ -f "$CONFIG_FILE" ]; then
    BACKUP="$CONFIG_FILE.backup.$(date +%Y%m%d%H%M%S)"
    cp "$CONFIG_FILE" "$BACKUP"
    echo -e "  ${YELLOW}Existing config backed up to:${NC} $BACKUP"
  fi

  mkdir -p "$CONFIG_DIR"
  substitute_template "$TEMPLATE" "$CONFIG_FILE"
  echo -e "  ${GREEN}Written to:${NC} $CONFIG_FILE"
  echo ""
fi

echo -e "${GREEN}${BOLD}Setup complete!${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
if [ "$DO_CLAUDE" = true ]; then
  echo "  - Restart Claude Desktop and open a new conversation"
fi
if [ "$DO_CHATGPT" = true ]; then
  echo "  - Enable Developer Mode in ChatGPT, then restart the app"
fi
if [ "$DO_OPENCLAW" = true ]; then
  echo "  - Restart your OpenClaw instance to pick up the new config"
fi
echo ""
echo "6 servers (Colors & Fonts, Adobe Spectrum, Screenshot, Hugeicons, BlenderMCP, Color Convert)"
echo "work immediately with zero API keys."
echo ""
echo "The other 4 servers (Figma, Replicate Flux, SVGMaker, Unsplash) will activate"
echo "once you add their API keys."
echo ""
echo -e "${BOLD}Need help? See SETUP_GUIDE.md in this folder.${NC}"
