# OpenClaw Design/Creative Pack — Windows PowerShell Setup
# Configures MCP servers for Claude Desktop, ChatGPT, and/or OpenClaw

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " OpenClaw Design/Creative Pack Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "Error: Node.js is required. Install from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Check for uvx (optional — needed for BlenderMCP)
try {
    $null = Get-Command uvx -ErrorAction Stop
    Write-Host "uvx found: BlenderMCP (3D modeling) will be available" -ForegroundColor Green
} catch {
    Write-Host "uvx not found: BlenderMCP (3D modeling) requires Python's uv package manager" -ForegroundColor Yellow
    Write-Host "  Install uv: https://docs.astral.sh/uv/getting-started/installation/"
    Write-Host "  BlenderMCP also requires Blender to be installed."
    Write-Host "  All other 9 servers will work without uvx."
}
Write-Host ""

# Platform selection
Write-Host "Which platform(s) do you want to configure?" -ForegroundColor Cyan
Write-Host "  1) Claude Desktop"
Write-Host "  2) ChatGPT (Developer Mode)"
Write-Host "  3) OpenClaw"
Write-Host "  4) All of the above"
Write-Host ""
$choice = Read-Host "Enter your choice (1-4)"
Write-Host ""

$DoClaude = $false
$DoChatGPT = $false
$DoOpenClaw = $false

switch ($choice) {
    "1" { $DoClaude = $true }
    "2" { $DoChatGPT = $true }
    "3" { $DoOpenClaw = $true }
    "4" { $DoClaude = $true; $DoChatGPT = $true; $DoOpenClaw = $true }
    default {
        Write-Host "Invalid choice. Defaulting to Claude Desktop." -ForegroundColor Yellow
        $DoClaude = $true
    }
}

# Collect API keys
Write-Host "Enter your API keys (press Enter to skip optional ones):" -ForegroundColor Cyan
Write-Host "Note: 6 of 10 servers need NO API key and will work immediately." -ForegroundColor Yellow
Write-Host ""

$FIGMA_API_KEY = Read-Host "Figma Personal Access Token" -AsSecureString
$FIGMA_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($FIGMA_API_KEY))

$REPLICATE_API_TOKEN = Read-Host "Replicate API Token" -AsSecureString
$REPLICATE_API_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($REPLICATE_API_TOKEN))

$SVGMAKER_API_KEY = Read-Host "SVGMaker API Key" -AsSecureString
$SVGMAKER_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($SVGMAKER_API_KEY))

$UNSPLASH_ACCESS_KEY = Read-Host "Unsplash Access Key" -AsSecureString
$UNSPLASH_ACCESS_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($UNSPLASH_ACCESS_KEY))

Write-Host ""

# Substitution helper
function Apply-Template {
    param([string]$TemplatePath, [string]$OutputPath)

    $config = Get-Content $TemplatePath -Raw
    $config = $config -replace '\$\{FIGMA_API_KEY\}', $FIGMA_API_KEY
    $config = $config -replace '\$\{REPLICATE_API_TOKEN\}', $REPLICATE_API_TOKEN
    $config = $config -replace '\$\{SVGMAKER_API_KEY\}', $SVGMAKER_API_KEY
    $config = $config -replace '\$\{UNSPLASH_ACCESS_KEY\}', $UNSPLASH_ACCESS_KEY
    $config | Out-File -FilePath $OutputPath -Encoding UTF8
}

# === Claude Desktop ===
if ($DoClaude) {
    Write-Host "Configuring Claude Desktop..." -ForegroundColor Cyan
    $ConfigDir = Join-Path $env:APPDATA "Claude"
    $ConfigFile = Join-Path $ConfigDir "claude_desktop_config.json"
    $Template = Join-Path $ScriptDir "claude_desktop_config.json"

    if (Test-Path $ConfigFile) {
        $timestamp = Get-Date -Format "yyyyMMddHHmmss"
        Copy-Item $ConfigFile "$ConfigFile.backup.$timestamp"
        Write-Host "  Existing config backed up" -ForegroundColor Yellow
    }

    if (-not (Test-Path $ConfigDir)) { New-Item -ItemType Directory -Path $ConfigDir -Force | Out-Null }
    Apply-Template -TemplatePath $Template -OutputPath $ConfigFile
    Write-Host "  Written to: $ConfigFile" -ForegroundColor Green
    Write-Host ""
}

# === ChatGPT ===
if ($DoChatGPT) {
    Write-Host "Configuring ChatGPT..." -ForegroundColor Cyan
    $ConfigDir = Join-Path $env:LOCALAPPDATA "com.openai.chat"
    $ConfigFile = Join-Path $ConfigDir "mcp_config.json"
    $Template = Join-Path $ScriptDir "chatgpt_mcp_config.json"

    if (Test-Path $ConfigFile) {
        $timestamp = Get-Date -Format "yyyyMMddHHmmss"
        Copy-Item $ConfigFile "$ConfigFile.backup.$timestamp"
        Write-Host "  Existing config backed up" -ForegroundColor Yellow
    }

    if (-not (Test-Path $ConfigDir)) { New-Item -ItemType Directory -Path $ConfigDir -Force | Out-Null }
    Apply-Template -TemplatePath $Template -OutputPath $ConfigFile
    Write-Host "  Written to: $ConfigFile" -ForegroundColor Green
    Write-Host ""
    Write-Host "  Note: You also need to enable Developer Mode in ChatGPT:" -ForegroundColor Yellow
    Write-Host "    Settings -> Apps & Connectors -> Advanced settings -> Developer Mode"
    Write-Host ""
}

# === OpenClaw ===
if ($DoOpenClaw) {
    Write-Host "Configuring OpenClaw..." -ForegroundColor Cyan
    $ConfigDir = Join-Path $env:USERPROFILE ".openclaw"
    $ConfigFile = Join-Path $ConfigDir "openclaw.json"
    $Template = Join-Path $ScriptDir "openclaw_config.json"

    if (Test-Path $ConfigFile) {
        $timestamp = Get-Date -Format "yyyyMMddHHmmss"
        Copy-Item $ConfigFile "$ConfigFile.backup.$timestamp"
        Write-Host "  Existing config backed up" -ForegroundColor Yellow
    }

    if (-not (Test-Path $ConfigDir)) { New-Item -ItemType Directory -Path $ConfigDir -Force | Out-Null }
    Apply-Template -TemplatePath $Template -OutputPath $ConfigFile
    Write-Host "  Written to: $ConfigFile" -ForegroundColor Green
    Write-Host ""
}

Write-Host "Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
if ($DoClaude) { Write-Host "  - Restart Claude Desktop and open a new conversation" }
if ($DoChatGPT) { Write-Host "  - Enable Developer Mode in ChatGPT, then restart the app" }
if ($DoOpenClaw) { Write-Host "  - Restart your OpenClaw instance to pick up the new config" }
Write-Host ""
Write-Host "6 servers (Colors & Fonts, Adobe Spectrum, Screenshot, Hugeicons, BlenderMCP, Color Convert)"
Write-Host "work immediately with zero API keys."
Write-Host ""
Write-Host "The other 4 servers (Figma, Replicate Flux, SVGMaker, Unsplash) will activate"
Write-Host "once you add their API keys."
Write-Host ""
Write-Host "Need help? See SETUP_GUIDE.md in this folder." -ForegroundColor Cyan
