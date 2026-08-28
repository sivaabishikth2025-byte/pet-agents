# Pet Agents — Deploy & Run

## Live demo (public URL)

While the tunnel is running, open:

**https://cam-residential-democrat-rio.trycloudflare.com**

(Public URLs auto-enable demo mode — no API keys needed. Spin the slot machine, summon agents, run tasks.)

> Tunnel URLs are temporary. Re-run `.\host.ps1` to get a fresh link.

## Local dev

```powershell
# Terminal 1 — ADK backend (optional, for real AI)
Set-Location pet-agents\adk-agents
adk api_server --port 8000

# Terminal 2 — Web app
Set-Location pet-agents\webapp
npm run dev
```

Open http://localhost:3000 (real AI if ADK is running) or http://localhost:3000?demo=1 (scripted demo).

## Fix "500 / Cannot find module" errors

Corrupted `.next` cache from running `build` + `dev` at the same time:

```powershell
# Stop anything on port 3000, then:
Remove-Item -Recurse -Force pet-agents\webapp\.next
Set-Location pet-agents\webapp
npm run dev
```

## Host publicly (quick tunnel)

```powershell
Set-Location pet-agents\webapp
.\host.ps1
```

## Permanent hosting (Vercel)

1. `vercel login`
2. `Set-Location pet-agents\webapp`
3. `npx vercel deploy --prod`

`vercel.json` sets `NEXT_PUBLIC_DEMO=1` so the hosted site works without a backend.

## Before GitHub push

- `.env` files are gitignored — never commit API keys
- Rotate keys if they were ever exposed
