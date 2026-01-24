# Cipherphall ComfyUI Headless Setup
# Run in PowerShell on Windows PC

$ErrorActionPreference = "Stop"

Write-Host @"

  COMFYUI HEADLESS SETUP
  ======================

"@ -ForegroundColor Cyan

# Check Python
Write-Host "[1/7] Checking Python..." -ForegroundColor Yellow
$pythonVersion = python --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Python not found. Install from python.org or Microsoft Store" -ForegroundColor Red
    exit 1
}
Write-Host "  $pythonVersion" -ForegroundColor Green

# Check Git
Write-Host "[2/7] Checking Git..." -ForegroundColor Yellow
$gitVersion = git --version 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: Git not found. Install from git-scm.com" -ForegroundColor Red
    exit 1
}
Write-Host "  $gitVersion" -ForegroundColor Green

# Check NVIDIA
Write-Host "[3/7] Checking GPU..." -ForegroundColor Yellow
$gpu = nvidia-smi --query-gpu=name,memory.total --format=csv,noheader 2>&1
Write-Host "  $gpu" -ForegroundColor Green

# Clone ComfyUI
Write-Host "[4/7] Installing ComfyUI..." -ForegroundColor Yellow
if (Test-Path "C:\ComfyUI") {
    Write-Host "  ComfyUI folder exists, pulling latest..." -ForegroundColor Yellow
    cd C:\ComfyUI
    git pull
} else {
    cd C:\
    git clone https://github.com/comfyanonymous/ComfyUI.git
    cd C:\ComfyUI
}
Write-Host "  Done" -ForegroundColor Green

# Install PyTorch with CUDA
Write-Host "[5/7] Installing PyTorch + dependencies (this takes a few minutes)..." -ForegroundColor Yellow
pip install torch torchvision torchaudio --index-url https://download.pytorch.org/whl/cu121 2>&1 | Out-Null
pip install -r requirements.txt 2>&1 | Out-Null
Write-Host "  Done" -ForegroundColor Green

# Create model directories
Write-Host "[6/7] Creating model directories..." -ForegroundColor Yellow
$dirs = @("models\checkpoints", "models\vae", "models\clip", "models\loras")
foreach ($dir in $dirs) {
    $path = "C:\ComfyUI\$dir"
    if (-not (Test-Path $path)) {
        New-Item -ItemType Directory -Path $path -Force | Out-Null
    }
}
Write-Host "  Done" -ForegroundColor Green

# Download models
Write-Host "[7/7] Downloading FLUX schnell models (~34GB total)..." -ForegroundColor Yellow
Write-Host "  This will take a while depending on your connection..." -ForegroundColor Gray

$models = @(
    @{
        name = "flux1-schnell.safetensors"
        url = "https://huggingface.co/black-forest-labs/FLUX.1-schnell/resolve/main/flux1-schnell.safetensors"
        path = "C:\ComfyUI\models\checkpoints\flux1-schnell.safetensors"
        size = "23GB"
    },
    @{
        name = "flux_ae.safetensors (VAE)"
        url = "https://huggingface.co/black-forest-labs/FLUX.1-schnell/resolve/main/ae.safetensors"
        path = "C:\ComfyUI\models\vae\flux_ae.safetensors"
        size = "335MB"
    },
    @{
        name = "clip_l.safetensors"
        url = "https://huggingface.co/comfyanonymous/flux_text_encoders/resolve/main/clip_l.safetensors"
        path = "C:\ComfyUI\models\clip\clip_l.safetensors"
        size = "246MB"
    },
    @{
        name = "t5xxl_fp16.safetensors"
        url = "https://huggingface.co/comfyanonymous/flux_text_encoders/resolve/main/t5xxl_fp16.safetensors"
        path = "C:\ComfyUI\models\clip\t5xxl_fp16.safetensors"
        size = "9.8GB"
    }
)

foreach ($model in $models) {
    if (Test-Path $model.path) {
        Write-Host "  [SKIP] $($model.name) already exists" -ForegroundColor Gray
    } else {
        Write-Host "  [DOWN] $($model.name) ($($model.size))..." -ForegroundColor Yellow
        curl.exe -L -o $model.path $model.url
        Write-Host "  [DONE] $($model.name)" -ForegroundColor Green
    }
}

# Add firewall rule
Write-Host "`nConfiguring firewall..." -ForegroundColor Yellow
netsh advfirewall firewall delete rule name="ComfyUI" 2>&1 | Out-Null
netsh advfirewall firewall add rule name="ComfyUI" dir=in action=allow protocol=tcp localport=8188 | Out-Null
Write-Host "  Firewall rule added for port 8188" -ForegroundColor Green

# Create start script
$startScript = @'
@echo off
cd /d C:\ComfyUI
echo Starting ComfyUI on http://0.0.0.0:8188
echo Access from Mac: http://100.116.109.96:8188
echo.
python main.py --listen 0.0.0.0
pause
'@
$startScript | Out-File -FilePath "C:\ComfyUI\start_comfyui.bat" -Encoding ASCII

Write-Host @"

  ==========================================
  SETUP COMPLETE!
  ==========================================

  To start ComfyUI:
    cd C:\ComfyUI
    python main.py --listen 0.0.0.0

  Or double-click: C:\ComfyUI\start_comfyui.bat

  Access from Mac browser:
    http://100.116.109.96:8188

  ==========================================

"@ -ForegroundColor Green

# Ask to start now
$start = Read-Host "Start ComfyUI now? (y/n)"
if ($start -eq "y") {
    cd C:\ComfyUI
    python main.py --listen 0.0.0.0
}
