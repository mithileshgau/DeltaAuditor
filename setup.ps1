Write-Host "🎯 Price Auditor Setup Script (Windows)" -ForegroundColor Cyan
Write-Host "=======================================" -ForegroundColor Cyan
Write-Host ""

# Check prerequisites
Write-Host "Checking prerequisites..." -ForegroundColor Yellow

$pythonCheck = python --version 2>$null
if (-not $pythonCheck) {
    Write-Host "❌ Python is not installed. Please install Python 3.8+" -ForegroundColor Red
    exit 1
}

$nodeCheck = node --version 2>$null
if (-not $nodeCheck) {
    Write-Host "❌ Node.js is not installed. Please install Node.js 16+" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Python found: $pythonCheck" -ForegroundColor Green
Write-Host "✓ Node.js found: $nodeCheck" -ForegroundColor Green
Write-Host ""

# Backend setup
Write-Host "Setting up Backend..." -ForegroundColor Yellow
Set-Location backend

# Create and activate virtual environment
if (-not (Test-Path venv)) {
    python -m venv venv
}

# Activate virtual environment
& ".\venv\Scripts\Activate.ps1"

# Install dependencies
pip install -r requirements.txt
Write-Host "✓ Backend dependencies installed" -ForegroundColor Green

Set-Location ..
Write-Host ""

# Extension setup
Write-Host "Setting up Extension..." -ForegroundColor Yellow
Set-Location extension

npm install
Write-Host "✓ Extension dependencies installed" -ForegroundColor Green

Set-Location ..
Write-Host ""

# Configure environment
if (-not (Test-Path .env)) {
    if (Test-Path .env.example) {
        Copy-Item .env.example .env
    } else {
        @"
APIFY_TOKEN=your_apify_token_here
BACKEND_HOST=127.0.0.1
BACKEND_PORT=8000
"@ | Set-Content .env
    }
    Write-Host "⚠️  .env file created. Please update with your APIFY_TOKEN" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Update .env with your APIFY_TOKEN"
Write-Host "2. Start backend: cd backend && python main.py"
Write-Host "3. Build extension: cd extension && npm run build"
Write-Host "4. Load extension in Chrome (chrome://extensions/)"
Write-Host ""
