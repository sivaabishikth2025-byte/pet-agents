# Quick public host via Cloudflare tunnel
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

# Ensure dev server is up
try {
  $r = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 3
  if ($r.StatusCode -ne 200) { throw "bad status" }
  Write-Host "Dev server already running on :3000"
} catch {
  Write-Host "Starting dev server..."
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root'; npm run dev"
  $deadline = (Get-Date).AddSeconds(30)
  while ((Get-Date) -lt $deadline) {
    Start-Sleep -Seconds 2
    try {
      $r = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 3
      if ($r.StatusCode -eq 200) { break }
    } catch { }
  }
}

Write-Host ""
Write-Host "Starting public tunnel (Ctrl+C to stop)..."
Write-Host "Your app will be at the trycloudflare.com URL below:"
Write-Host ""
npx --yes cloudflared tunnel --url http://localhost:3000
