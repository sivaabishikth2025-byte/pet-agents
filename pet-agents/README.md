# Pet Agents

A shareable web app where anyone can spin up emoji pet AI agents powered by real Google ADK.

## Structure

```
pet-agents/
  webapp/          ← Next.js shareable web UI (port 3000)
  adk-agents/      ← Real Google ADK agent definitions (adk api_server, port 8000)
  desktop-bridge/  ← Local Python companion for Desktop mode (port 8765)
```

## How it works

1. User opens the web app (share the URL with anyone)
2. They enter their Google API key
3. They pick a deployment: Desktop System / Chrome Extension / Online
4. They click "Add Agent", pick an emoji pet, name it, give it a task
5. The agent runs via real Google ADK

## Run

See each subfolder for setup instructions.
