# 🐾 Desktop Pet Agents

Emoji pets live on your desktop and run real AI agent tasks — powered by **Google ADK** (real `google-adk` package) or AWS Bedrock.

## What they do
- Wander smoothly around your screen with walking animations
- When two pets get close, they stop and have a short AI-generated chat, then move on
- Double-click any pet → type a task → pet works on it with full computer access
- Show speech bubbles and a progress bar while working
- Can spawn parallel sub-agents for multi-step tasks

## Tool access
`run_shell` · `read_file` · `write_file` · `list_directory` · `search_files` · `move_file` · `delete_file` · `create_directory` · `open_url` · `browse_web` · `web_search` · `take_screenshot` · `click_at` · `type_text` · `press_key` · `get_clipboard` · `set_clipboard` · `get_running_processes` · `kill_process` · `notify_user` · `spawn_sub_agents`

## Setup

### 1. Python backend
```bash
cd agent
pip install -r requirements.txt
playwright install chromium
```

### 2. Electron
```bash
cd desktop-pets
npm install
```

### 3. Credentials
```bash
cp .env.example .env
# Fill in GOOGLE_API_KEY (easiest) or AWS credentials
```

## Run

```bash
cd desktop-pets
npm start
```

Two pets spawn automatically. Use the tray icon 🐾 to spawn more.

## Example tasks

- `Find all PDF files on my Desktop and list them`
- `Open YouTube and search for lo-fi music`
- `Read C:/Users/me/TODO.txt and summarize it`
- `Take a screenshot and save it to Desktop`
- `What are my top 5 CPU-consuming processes right now?`
- `Create a folder called Projects on my Desktop`
- `Search the web for the latest Python release version`
- `Open Notepad and type Hello World`

## ADK used
**Google ADK** (`google-adk` pip package) — uses `google.adk.agents.llm_agent.Agent` with real tool functions. Plain Python functions with docstrings become agent tools automatically. The `Runner` + `InMemorySessionService` drives the ReAct loop.
