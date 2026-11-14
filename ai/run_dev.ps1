# Nebula HUB AI Service - Local Development Launcher
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host " Nebula HUB - Python AI Microservice " -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Check Python installation
$pythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCmd) {
    Write-Error "Python 3.11+ is required but not found in PATH."
    exit 1
}

$venvPath = Join-Path $scriptDir ".venv"
$venvActivate = Join-Path $venvPath "Scripts\Activate.ps1"

if (-not (Test-Path $venvActivate)) {
    Write-Host "[1/4] Creating virtual environment at .venv..." -ForegroundColor Yellow
    python -m venv .venv
}

Write-Host "[2/4] Activating virtual environment..." -ForegroundColor Yellow
& $venvActivate

Write-Host "[3/4] Ensuring dependencies are up-to-date..." -ForegroundColor Yellow
python -m pip install --upgrade pip --quiet
python -m pip install -r requirements.txt -r requirements-dev.txt --quiet

# Check if .env exists
$envFile = Join-Path $scriptDir ".env"
if (-not (Test-Path $envFile)) {
    Write-Host "Creating .env from .env.example..." -ForegroundColor Yellow
    Copy-Item (Join-Path $scriptDir ".env.example") $envFile
}

Write-Host "[4/4] Starting FastAPI Uvicorn server on http://127.0.0.1:8001..." -ForegroundColor Green
uvicorn app.main:app --host 127.0.0.1 --port 8001 --reload

