# ============================================================
# Delivery Challan ERP – Full Production Build Script
# Run this from the project root folder
# Prerequisites: Node.js installed, MongoDB running
# ============================================================

$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
$root = $PSScriptRoot

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Delivery Challan ERP – Production Build  " -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# ── Step 1: Install backend dependencies ─────────────────────────────────────
Write-Host "[1/4] Installing backend dependencies..." -ForegroundColor Yellow
Set-Location "$root\backend"
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: Backend npm install failed" -ForegroundColor Red; exit 1 }
Write-Host "      Backend dependencies installed." -ForegroundColor Green

# ── Step 2: Install frontend dependencies ────────────────────────────────────
Write-Host ""
Write-Host "[2/4] Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location "$root\frontend"
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: Frontend npm install failed" -ForegroundColor Red; exit 1 }
Write-Host "      Frontend dependencies installed." -ForegroundColor Green

# ── Step 3: Build React frontend ─────────────────────────────────────────────
Write-Host ""
Write-Host "[3/4] Building React frontend (production)..." -ForegroundColor Yellow
$env:GENERATE_SOURCEMAP = "false"
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: React build failed" -ForegroundColor Red; exit 1 }
Write-Host "      React build complete." -ForegroundColor Green

# ── Step 4: Package Electron EXE ─────────────────────────────────────────────
Write-Host ""
Write-Host "[4/4] Packaging Electron EXE (Windows x64)..." -ForegroundColor Yellow
Set-Location "$root\electron-app"
$env:ELECTRON_BUILDER_CACHE = "C:\temp\electron-cache"
if (-not (Test-Path $env:ELECTRON_BUILDER_CACHE)) { New-Item -ItemType Directory -Path $env:ELECTRON_BUILDER_CACHE -Force | Out-Null }
npm install
npm run dist
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: Electron build failed" -ForegroundColor Red; exit 1 }
Write-Host "      Electron EXE packaged." -ForegroundColor Green

# ── Done ──────────────────────────────────────────────────────────────────────
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  BUILD COMPLETE!" -ForegroundColor Green
Write-Host "  Output: $root\dist\" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "IMPORTANT - Before distributing the EXE:" -ForegroundColor Yellow
Write-Host "  1. Edit backend\.env with your real SMTP, MongoDB URI, and secrets" -ForegroundColor White
Write-Host "  2. The user machine MUST have MongoDB Community installed" -ForegroundColor White
Write-Host "  3. Set PLATFORM_OWNER_MOBILE, PLATFORM_OWNER_PASSWORD in .env" -ForegroundColor White
Write-Host ""

Set-Location $root
