$root = "C:\Users\ayuva\OneDrive\Desktop\Production\Delivary_Challan\Delivary_Challan"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Building Electron EXE Only" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "[1/2] Installing electron-app dependencies..." -ForegroundColor Yellow
Set-Location "$root\electron-app"
npm install
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: npm install failed" -ForegroundColor Red; exit 1 }
Write-Host "      Dependencies installed." -ForegroundColor Green

Write-Host ""
Write-Host "[2/2] Building EXE..." -ForegroundColor Yellow
$env:ELECTRON_BUILDER_CACHE = "C:\temp\electron-cache"
if (-not (Test-Path $env:ELECTRON_BUILDER_CACHE)) { New-Item -ItemType Directory -Path $env:ELECTRON_BUILDER_CACHE -Force | Out-Null }
npm run dist
if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: Build failed" -ForegroundColor Red; exit 1 }
Write-Host "      EXE packaged." -ForegroundColor Green

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  BUILD COMPLETE!" -ForegroundColor Green
Write-Host "  Output: $root\dist\" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

Set-Location $root
