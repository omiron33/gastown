#Requires -RunAsAdministrator
<#
.SYNOPSIS
    Cipherphall ComfyUI Desktop Setup Script
    Installs ComfyUI Desktop + FLUX.1 models for local image generation

.DESCRIPTION
    Run this script as Administrator on your Windows PC (omipc)
    It will:
    1. Install ComfyUI Desktop
    2. Download FLUX.1 schnell model (fast, fits in 12GB VRAM)
    3. Download required VAE and CLIP models
    4. Configure for remote access via Tailscale
    5. Verify GPU detection and functionality

.USAGE
    Right-click PowerShell -> Run as Administrator
    cd C:\cipherphall\scripts
    .\setup_comfyui.ps1
#>

$ErrorActionPreference = "Stop"

# ============================================
# Configuration
# ============================================
$COMFYUI_VERSION = "0.3.30"  # Check https://github.com/Comfy-Org/desktop/releases for latest
$INSTALL_DIR = "C:\ComfyUI"
$MODELS_DIR = "$INSTALL_DIR\ComfyUI\models"
$DOWNLOAD_DIR = "C:\cipherphall\downloads"

# Model URLs (Hugging Face)
$MODELS = @{
    # FLUX.1 schnell - fast model, great quality, fits 12GB VRAM
    "flux_schnell" = @{
        "url" = "https://huggingface.co/black-forest-labs/FLUX.1-schnell/resolve/main/flux1-schnell.safetensors"
        "path" = "checkpoints\flux1-schnell.safetensors"
        "size" = "23GB"
    }
    # FLUX VAE
    "flux_vae" = @{
        "url" = "https://huggingface.co/black-forest-labs/FLUX.1-schnell/resolve/main/ae.safetensors"
        "path" = "vae\flux_ae.safetensors"
        "size" = "335MB"
    }
    # CLIP models for FLUX
    "clip_l" = @{
        "url" = "https://huggingface.co/comfyanonymous/flux_text_encoders/resolve/main/clip_l.safetensors"
        "path" = "clip\clip_l.safetensors"
        "size" = "246MB"
    }
    "t5xxl" = @{
        "url" = "https://huggingface.co/comfyanonymous/flux_text_encoders/resolve/main/t5xxl_fp16.safetensors"
        "path" = "clip\t5xxl_fp16.safetensors"
        "size" = "9.8GB"
    }
}

# Alternative: SDXL (smaller, faster, still great for stylized art)
$MODELS_SDXL = @{
    "sdxl_base" = @{
        "url" = "https://huggingface.co/stabilityai/stable-diffusion-xl-base-1.0/resolve/main/sd_xl_base_1.0.safetensors"
        "path" = "checkpoints\sd_xl_base_1.0.safetensors"
        "size" = "6.9GB"
    }
    "sdxl_vae" = @{
        "url" = "https://huggingface.co/stabilityai/sdxl-vae/resolve/main/sdxl_vae.safetensors"
        "path" = "vae\sdxl_vae.safetensors"
        "size" = "335MB"
    }
}

# ============================================
# Helper Functions
# ============================================

function Write-Header {
    param([string]$text)
    Write-Host "`n========================================" -ForegroundColor Cyan
    Write-Host " $text" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
}

function Write-Step {
    param([string]$text)
    Write-Host "[*] $text" -ForegroundColor Yellow
}

function Write-Success {
    param([string]$text)
    Write-Host "[OK] $text" -ForegroundColor Green
}

function Write-Error {
    param([string]$text)
    Write-Host "[ERROR] $text" -ForegroundColor Red
}

function Test-Command {
    param([string]$command)
    try {
        Get-Command $command -ErrorAction Stop | Out-Null
        return $true
    } catch {
        return $false
    }
}

function Download-File {
    param(
        [string]$url,
        [string]$output,
        [string]$description
    )

    if (Test-Path $output) {
        Write-Success "$description already exists, skipping"
        return
    }

    $dir = Split-Path $output -Parent
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
    }

    Write-Step "Downloading $description..."
    Write-Host "       URL: $url"
    Write-Host "       To: $output"

    try {
        # Use BITS for large files (resume support)
        $fileSize = (Invoke-WebRequest -Uri $url -Method Head -UseBasicParsing).Headers.'Content-Length'
        if ([long]$fileSize -gt 100MB) {
            Start-BitsTransfer -Source $url -Destination $output -DisplayName $description
        } else {
            Invoke-WebRequest -Uri $url -OutFile $output -UseBasicParsing
        }
        Write-Success "Downloaded $description"
    } catch {
        Write-Error "Failed to download $description : $_"
        throw
    }
}

function Install-ComfyUIDesktop {
    Write-Header "Installing ComfyUI Desktop"

    $installerUrl = "https://github.com/Comfy-Org/desktop/releases/download/v$COMFYUI_VERSION/ComfyUI-Windows-x64-$COMFYUI_VERSION.exe"
    $installerPath = "$DOWNLOAD_DIR\ComfyUI-Setup.exe"

    # Create download directory
    if (-not (Test-Path $DOWNLOAD_DIR)) {
        New-Item -ItemType Directory -Path $DOWNLOAD_DIR -Force | Out-Null
    }

    # Check if already installed
    $comfyExe = "C:\Program Files\ComfyUI\ComfyUI.exe"
    if (Test-Path $comfyExe) {
        Write-Success "ComfyUI Desktop already installed"
        return $true
    }

    # Download installer
    Write-Step "Downloading ComfyUI Desktop v$COMFYUI_VERSION..."
    try {
        Invoke-WebRequest -Uri $installerUrl -OutFile $installerPath -UseBasicParsing
        Write-Success "Downloaded installer"
    } catch {
        Write-Error "Failed to download ComfyUI Desktop"
        Write-Host "Please download manually from: https://github.com/Comfy-Org/desktop/releases"
        return $false
    }

    # Run installer silently
    Write-Step "Running installer (this may take a few minutes)..."
    Start-Process -FilePath $installerPath -ArgumentList "/S" -Wait

    if (Test-Path $comfyExe) {
        Write-Success "ComfyUI Desktop installed successfully"
        return $true
    } else {
        Write-Error "Installation may have failed. Please install manually."
        return $false
    }
}

function Setup-Models {
    param([string]$modelSet = "flux")

    Write-Header "Downloading AI Models ($modelSet)"

    # Determine model directory
    $possiblePaths = @(
        "C:\Program Files\ComfyUI\resources\ComfyUI\models",
        "$env:USERPROFILE\.comfyui\models",
        "C:\ComfyUI\ComfyUI\models"
    )

    $modelsPath = $null
    foreach ($path in $possiblePaths) {
        if (Test-Path (Split-Path $path -Parent)) {
            $modelsPath = $path
            break
        }
    }

    if (-not $modelsPath) {
        $modelsPath = "$env:USERPROFILE\.comfyui\models"
    }

    Write-Step "Models directory: $modelsPath"

    # Create directories
    $dirs = @("checkpoints", "vae", "clip", "loras", "controlnet")
    foreach ($dir in $dirs) {
        $fullPath = Join-Path $modelsPath $dir
        if (-not (Test-Path $fullPath)) {
            New-Item -ItemType Directory -Path $fullPath -Force | Out-Null
        }
    }

    # Select model set
    $selectedModels = if ($modelSet -eq "sdxl") { $MODELS_SDXL } else { $MODELS }

    # Download models
    foreach ($key in $selectedModels.Keys) {
        $model = $selectedModels[$key]
        $fullPath = Join-Path $modelsPath $model.path

        Write-Host "`n--- $key ($($model.size)) ---"
        Download-File -url $model.url -output $fullPath -description $key
    }

    Write-Success "All models downloaded"
    return $modelsPath
}

function Configure-RemoteAccess {
    Write-Header "Configuring Remote Access"

    # Allow through firewall
    Write-Step "Adding firewall rule for ComfyUI (port 8188)..."

    try {
        Remove-NetFirewallRule -DisplayName "ComfyUI" -ErrorAction SilentlyContinue
        New-NetFirewallRule -DisplayName "ComfyUI" `
            -Direction Inbound `
            -Protocol TCP `
            -LocalPort 8188 `
            -Action Allow `
            -Profile Any | Out-Null
        Write-Success "Firewall rule added"
    } catch {
        Write-Error "Failed to add firewall rule: $_"
    }

    # Create startup shortcut with --listen flag
    Write-Step "Creating startup configuration..."

    $configDir = "$env:USERPROFILE\.comfyui"
    if (-not (Test-Path $configDir)) {
        New-Item -ItemType Directory -Path $configDir -Force | Out-Null
    }

    # Create a batch launcher that enables remote access
    $launcherContent = @"
@echo off
echo Starting ComfyUI with remote access enabled...
echo Access from your Mac at: http://100.116.109.96:8188
echo.
cd /d "C:\Program Files\ComfyUI"
start "" "ComfyUI.exe" --listen 0.0.0.0
"@

    $launcherPath = "C:\cipherphall\scripts\start_comfyui.bat"
    $launcherContent | Out-File -FilePath $launcherPath -Encoding ASCII
    Write-Success "Created launcher: $launcherPath"

    # Create desktop shortcut
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut("$env:USERPROFILE\Desktop\ComfyUI (Remote).lnk")
    $shortcut.TargetPath = $launcherPath
    $shortcut.Description = "ComfyUI with remote access"
    $shortcut.Save()
    Write-Success "Created desktop shortcut"
}

function Test-GPU {
    Write-Header "Verifying GPU"

    Write-Step "Checking NVIDIA GPU..."

    try {
        $gpu = & nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader 2>$null
        if ($gpu) {
            Write-Success "GPU detected:"
            Write-Host "       $gpu" -ForegroundColor White
        } else {
            Write-Error "nvidia-smi not found or no GPU detected"
        }
    } catch {
        Write-Error "Failed to query GPU: $_"
    }

    # Check CUDA
    Write-Step "Checking CUDA..."
    $cudaPath = "C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA"
    if (Test-Path $cudaPath) {
        $cudaVersions = Get-ChildItem $cudaPath -Directory | Select-Object -ExpandProperty Name
        Write-Success "CUDA installed: $($cudaVersions -join ', ')"
    } else {
        Write-Host "[WARN] CUDA toolkit not found in standard location (may still work)" -ForegroundColor Yellow
    }
}

function Test-ComfyUI {
    Write-Header "Testing ComfyUI"

    Write-Step "Starting ComfyUI for verification..."

    $comfyExe = "C:\Program Files\ComfyUI\ComfyUI.exe"
    if (-not (Test-Path $comfyExe)) {
        Write-Error "ComfyUI executable not found"
        return $false
    }

    # Start ComfyUI
    Start-Process -FilePath $comfyExe -ArgumentList "--listen", "0.0.0.0"

    Write-Step "Waiting for ComfyUI to start (30 seconds)..."
    Start-Sleep -Seconds 30

    # Test API
    Write-Step "Testing API endpoint..."
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8188/system_stats" -UseBasicParsing -TimeoutSec 10
        if ($response.StatusCode -eq 200) {
            Write-Success "ComfyUI API responding!"
            $stats = $response.Content | ConvertFrom-Json
            Write-Host "       VRAM: $([math]::Round($stats.devices[0].vram_total / 1GB, 1)) GB" -ForegroundColor White
            return $true
        }
    } catch {
        Write-Error "API test failed: $_"
        Write-Host "       ComfyUI may still be starting. Check http://localhost:8188 manually."
    }

    return $false
}

function Show-Summary {
    Write-Header "Setup Complete!"

    Write-Host @"

COMFYUI IS READY FOR IMAGE GENERATION

Local Access:
  http://localhost:8188

Remote Access (from Mac via Tailscale):
  http://100.116.109.96:8188

Quick Start:
  1. Double-click 'ComfyUI (Remote)' on your desktop
  2. Open http://100.116.109.96:8188 in your Mac browser
  3. Load a FLUX or SDXL workflow and generate!

Models Installed:
  - FLUX.1 schnell (fast, high quality)
  - Required VAE and CLIP encoders

For Cipherphall standees/stickers:
  - Use FLUX schnell with your existing prompts
  - Enable transparency in output settings
  - Typical generation: 3-8 seconds per image

Troubleshooting:
  - If remote access fails, run: start_comfyui.bat
  - Check firewall allows port 8188
  - Verify Tailscale is connected

"@ -ForegroundColor White
}

# ============================================
# Main Execution
# ============================================

Write-Host @"

  ╔═══════════════════════════════════════════════════════╗
  ║     CIPHERPHALL COMFYUI SETUP                         ║
  ║     Local AI Image Generation for Your 3080 Ti       ║
  ╚═══════════════════════════════════════════════════════╝

"@ -ForegroundColor Magenta

# Check admin
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Error "Please run this script as Administrator!"
    Write-Host "Right-click PowerShell -> Run as Administrator"
    exit 1
}

# Create base directories
if (-not (Test-Path "C:\cipherphall\scripts")) {
    New-Item -ItemType Directory -Path "C:\cipherphall\scripts" -Force | Out-Null
}

# Run setup steps
Test-GPU

$installed = Install-ComfyUIDesktop
if (-not $installed) {
    Write-Host "`nPlease install ComfyUI Desktop manually, then re-run this script." -ForegroundColor Yellow
    Write-Host "Download: https://github.com/Comfy-Org/desktop/releases" -ForegroundColor Cyan
    exit 1
}

# Ask which models to install
Write-Host "`nWhich model set would you like to install?" -ForegroundColor Cyan
Write-Host "  1. FLUX.1 schnell (~34GB) - Best quality, fits 12GB VRAM"
Write-Host "  2. SDXL (~7GB) - Smaller, faster, great for stylized art"
Write-Host "  3. Both (~41GB)"
Write-Host ""
$choice = Read-Host "Enter choice (1/2/3, default=1)"

switch ($choice) {
    "2" { Setup-Models -modelSet "sdxl" }
    "3" {
        Setup-Models -modelSet "flux"
        Setup-Models -modelSet "sdxl"
    }
    default { Setup-Models -modelSet "flux" }
}

Configure-RemoteAccess

$working = Test-ComfyUI

Show-Summary

if ($working) {
    Write-Host "Setup completed successfully!" -ForegroundColor Green
} else {
    Write-Host "Setup completed. Please verify ComfyUI manually." -ForegroundColor Yellow
}
