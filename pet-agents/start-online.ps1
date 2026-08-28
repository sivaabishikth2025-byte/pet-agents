# start-online.ps1 — Online/Chrome mode (no desktop bridge needed)

Write-Host "🐾 Pet Agents — Online Mode" -ForegroundColor Cyan

if (-not (Test-Path "adk-agents\.env")) {
    Write-Host "⚠  Add your GOOGLE_API_KEY to adk-agents/.env first" -ForegroundColor Yellow
    exit 1
}

Write-Host "Starting ADK API Server on :8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd adk-agents; pip install -q -r requirements.txt; adk api_server" -WindowStyle Normal

Start-Sleep -Seconds 2

Write-Host "Starting Web App on :3000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd webapp; npm install --silent; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "✅ Open http://localhost:3000" -ForegroundColor Cyan
