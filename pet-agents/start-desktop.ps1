# start-desktop.ps1
# Starts all three services needed for Desktop mode:
#   1. ADK API Server (port 8000)
#   2. Desktop Bridge (port 8765)
#   3. Web App (port 3000)

$ErrorActionPreference = "Stop"

Write-Host "🐾 Pet Agents — Desktop Mode" -ForegroundColor Cyan
Write-Host ""

# Check .env in adk-agents
if (-not (Test-Path "adk-agents\.env")) {
    Copy-Item "adk-agents\.env.example" "adk-agents\.env" -ErrorAction SilentlyContinue
    Write-Host "⚠  Created adk-agents/.env — add your GOOGLE_API_KEY before continuing" -ForegroundColor Yellow
    exit 1
}

Write-Host "Starting ADK API Server on :8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd adk-agents; pip install -q -r requirements.txt; adk api_server" -WindowStyle Normal

Start-Sleep -Seconds 2

Write-Host "Starting Desktop Bridge on :8765 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd desktop-bridge; pip install -q -r requirements.txt; python server.py" -WindowStyle Normal

Start-Sleep -Seconds 1

Write-Host "Starting Web App on :3000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd webapp; npm install --silent; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "✅ All services starting. Open http://localhost:3000 in your browser." -ForegroundColor Cyan
Write-Host "   Share http://<your-ip>:3000 with anyone — they bring their own API key." -ForegroundColor Cyan
