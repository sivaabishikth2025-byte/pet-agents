"""
Desktop tools for pet agents.
Google ADK uses plain Python functions with docstrings directly as tools.
AWS Bedrock uses the BEDROCK_TOOL_SPECS list + execute_tool().
"""
import os
import asyncio
import subprocess
import shutil
import json
import glob
from pathlib import Path


# ═══════════════════════════════════════════════════════════════════════════════
#  SHELL & SYSTEM
# ═══════════════════════════════════════════════════════════════════════════════

def run_shell(command: str) -> str:
    """Run any shell/PowerShell command on the user's Windows computer. Returns stdout+stderr."""
    try:
        result = subprocess.run(
            command, shell=True, capture_output=True, text=True, timeout=30
        )
        return (result.stdout + result.stderr)[:5000] or "(no output)"
    except subprocess.TimeoutExpired:
        return "Command timed out after 30s"
    except Exception as e:
        return f"Error: {e}"


def get_running_processes() -> str:
    """List all running processes on the computer with their PID and name."""
    import psutil
    procs = []
    for p in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_info']):
        try:
            procs.append(f"PID {p.info['pid']:6} | {p.info['name'][:40]}")
        except Exception:
            pass
    return "\n".join(procs[:80])


def kill_process(pid: int) -> str:
    """Kill a running process by its PID."""
    import psutil
    try:
        psutil.Process(pid).terminate()
        return f"Process {pid} terminated."
    except Exception as e:
        return f"Error: {e}"


def get_screen_size() -> str:
    """Get the screen resolution width and height."""
    import pyautogui
    w, h = pyautogui.size()
    return f"Screen size: {w}x{h}"


def notify_user(title: str, message: str) -> str:
    """Show a Windows desktop notification/toast to the user."""
    try:
        script = f'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show("{message}", "{title}")'
        subprocess.Popen(["powershell", "-WindowStyle", "Hidden", "-Command", script])
        return f"Notification sent: {title}"
    except Exception as e:
        return f"Error: {e}"


# ═══════════════════════════════════════════════════════════════════════════════
#  FILE SYSTEM
# ═══════════════════════════════════════════════════════════════════════════════

def read_file(path: str) -> str:
    """Read the full text content of any file. Supports text files, code, configs, etc."""
    try:
        return Path(path).read_text(encoding="utf-8", errors="replace")[:8000]
    except Exception as e:
        return f"Error reading {path}: {e}"


def write_file(path: str, content: str) -> str:
    """Write or overwrite a file with given content. Creates parent directories if needed."""
    try:
        p = Path(path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        return f"Written {len(content)} chars to {path}"
    except Exception as e:
        return f"Error: {e}"


def list_directory(path: str) -> str:
    """List all files and folders inside a directory path."""
    try:
        entries = os.listdir(path)
        lines = []
        for e in sorted(entries):
            full = os.path.join(path, e)
            size = os.path.getsize(full) if os.path.isfile(full) else ""
            kind = "📁" if os.path.isdir(full) else "📄"
            lines.append(f"{kind} {e}  {size}")
        return "\n".join(lines) or "(empty directory)"
    except Exception as e:
        return f"Error: {e}"


def search_files(directory: str, pattern: str) -> str:
    """Search recursively for files matching a glob pattern (e.g. *.pdf, report*.docx)."""
    try:
        matches = glob.glob(os.path.join(directory, "**", pattern), recursive=True)
        return "\n".join(matches[:60]) or "No matches found."
    except Exception as e:
        return f"Error: {e}"


def move_file(source: str, destination: str) -> str:
    """Move or rename a file or folder from source path to destination path."""
    try:
        shutil.move(source, destination)
        return f"Moved {source} → {destination}"
    except Exception as e:
        return f"Error: {e}"


def delete_file(path: str) -> str:
    """Delete a file. Use with caution — this is permanent."""
    try:
        os.remove(path)
        return f"Deleted {path}"
    except Exception as e:
        return f"Error: {e}"


def create_directory(path: str) -> str:
    """Create a new directory (and any missing parent directories)."""
    try:
        Path(path).mkdir(parents=True, exist_ok=True)
        return f"Directory created: {path}"
    except Exception as e:
        return f"Error: {e}"


# ═══════════════════════════════════════════════════════════════════════════════
#  BROWSER & WEB
# ═══════════════════════════════════════════════════════════════════════════════

def open_url(url: str) -> str:
    """Open a URL in the user's default web browser."""
    import webbrowser
    webbrowser.open(url)
    return f"Opened {url} in browser."


def browse_web(url: str) -> str:
    """Fetch the text content of a webpage using a headless browser. Useful for reading web pages."""
    import asyncio
    async def _fetch():
        from playwright.async_api import async_playwright
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page()
            await page.goto(url, timeout=30000)
            text = await page.inner_text("body")
            await browser.close()
            return text[:6000]
    try:
        loop = asyncio.new_event_loop()
        return loop.run_until_complete(_fetch())
    except Exception as e:
        return f"Error fetching {url}: {e}"


def web_search(query: str) -> str:
    """Search the web for information and return the top results as text."""
    return browse_web(f"https://www.google.com/search?q={query.replace(' ', '+')}")


# ═══════════════════════════════════════════════════════════════════════════════
#  SCREEN & INPUT CONTROL
# ═══════════════════════════════════════════════════════════════════════════════

def take_screenshot() -> str:
    """Take a screenshot of the entire desktop and save it. Returns the file path."""
    import pyautogui
    import tempfile
    path = os.path.join(tempfile.gettempdir(), "pet_screenshot.png")
    pyautogui.screenshot(path)
    return f"Screenshot saved: {path}"


def click_at(x: int, y: int) -> str:
    """Move the mouse to screen coordinates (x, y) and click."""
    import pyautogui
    pyautogui.click(x, y)
    return f"Clicked at ({x}, {y})"


def type_text(text: str) -> str:
    """Type a string of text using the keyboard at the current cursor position."""
    import pyautogui
    pyautogui.write(text, interval=0.02)
    return f"Typed: {text[:80]}"


def press_key(key: str) -> str:
    """Press a keyboard key by name (e.g. 'enter', 'ctrl+c', 'alt+tab', 'win')."""
    import pyautogui
    if '+' in key:
        parts = key.split('+')
        pyautogui.hotkey(*parts)
    else:
        pyautogui.press(key)
    return f"Pressed: {key}"


def get_clipboard() -> str:
    """Read the current text content of the clipboard."""
    result = subprocess.run(
        ["powershell", "-command", "Get-Clipboard"],
        capture_output=True, text=True
    )
    return result.stdout.strip() or "(clipboard empty)"


def set_clipboard(text: str) -> str:
    """Set the clipboard to the given text."""
    subprocess.run(
        ["powershell", "-command", f"Set-Clipboard -Value @'\n{text}\n'@"],
        capture_output=True
    )
    return "Clipboard updated."


# ═══════════════════════════════════════════════════════════════════════════════
#  MULTI-AGENT
# ═══════════════════════════════════════════════════════════════════════════════

def spawn_sub_agents(tasks: list) -> str:
    """
    Spawn multiple parallel AI agents to work on sub-tasks simultaneously.
    Pass a list of task description strings. Returns combined results.
    Use this when a task can be broken into independent parallel parts.
    """
    from agent_runner import run_agent
    import asyncio

    async def _run_all():
        return await asyncio.gather(*[run_agent(t, f"sub-agent-{i}") for i, t in enumerate(tasks)])

    loop = asyncio.new_event_loop()
    results = loop.run_until_complete(_run_all())
    return "\n\n".join(f"Sub-task: {t}\nResult: {r}" for t, r in zip(tasks, results))


# ═══════════════════════════════════════════════════════════════════════════════
#  AWS Bedrock tool specs (only used when BACKEND=aws)
# ═══════════════════════════════════════════════════════════════════════════════

def _s(desc): return {"type": "string", "description": desc}
def _i(desc): return {"type": "integer", "description": desc}

BEDROCK_TOOL_SPECS = [
    {"toolSpec": {"name": "run_shell",          "description": "Run any shell command.",    "inputSchema": {"json": {"type": "object", "properties": {"command": _s("shell command")}, "required": ["command"]}}}},
    {"toolSpec": {"name": "read_file",           "description": "Read a file.",              "inputSchema": {"json": {"type": "object", "properties": {"path": _s("file path")}, "required": ["path"]}}}},
    {"toolSpec": {"name": "write_file",          "description": "Write a file.",             "inputSchema": {"json": {"type": "object", "properties": {"path": _s("file path"), "content": _s("content")}, "required": ["path", "content"]}}}},
    {"toolSpec": {"name": "list_directory",      "description": "List a directory.",         "inputSchema": {"json": {"type": "object", "properties": {"path": _s("dir path")}, "required": ["path"]}}}},
    {"toolSpec": {"name": "search_files",        "description": "Search files by glob.",     "inputSchema": {"json": {"type": "object", "properties": {"directory": _s("dir"), "pattern": _s("glob pattern")}, "required": ["directory", "pattern"]}}}},
    {"toolSpec": {"name": "move_file",           "description": "Move/rename a file.",       "inputSchema": {"json": {"type": "object", "properties": {"source": _s("source"), "destination": _s("dest")}, "required": ["source", "destination"]}}}},
    {"toolSpec": {"name": "delete_file",         "description": "Delete a file.",            "inputSchema": {"json": {"type": "object", "properties": {"path": _s("path")}, "required": ["path"]}}}},
    {"toolSpec": {"name": "create_directory",    "description": "Create a directory.",       "inputSchema": {"json": {"type": "object", "properties": {"path": _s("path")}, "required": ["path"]}}}},
    {"toolSpec": {"name": "open_url",            "description": "Open URL in browser.",      "inputSchema": {"json": {"type": "object", "properties": {"url": _s("url")}, "required": ["url"]}}}},
    {"toolSpec": {"name": "browse_web",          "description": "Fetch webpage text.",       "inputSchema": {"json": {"type": "object", "properties": {"url": _s("url")}, "required": ["url"]}}}},
    {"toolSpec": {"name": "web_search",          "description": "Search the web.",           "inputSchema": {"json": {"type": "object", "properties": {"query": _s("search query")}, "required": ["query"]}}}},
    {"toolSpec": {"name": "take_screenshot",     "description": "Take screenshot.",          "inputSchema": {"json": {"type": "object", "properties": {}}}}},
    {"toolSpec": {"name": "click_at",            "description": "Click at x,y.",             "inputSchema": {"json": {"type": "object", "properties": {"x": _i("x"), "y": _i("y")}, "required": ["x", "y"]}}}},
    {"toolSpec": {"name": "type_text",           "description": "Type keyboard text.",       "inputSchema": {"json": {"type": "object", "properties": {"text": _s("text to type")}, "required": ["text"]}}}},
    {"toolSpec": {"name": "press_key",           "description": "Press a key/hotkey.",       "inputSchema": {"json": {"type": "object", "properties": {"key": _s("key name")}, "required": ["key"]}}}},
    {"toolSpec": {"name": "get_clipboard",       "description": "Read clipboard.",           "inputSchema": {"json": {"type": "object", "properties": {}}}}},
    {"toolSpec": {"name": "set_clipboard",       "description": "Set clipboard.",            "inputSchema": {"json": {"type": "object", "properties": {"text": _s("text")}, "required": ["text"]}}}},
    {"toolSpec": {"name": "get_running_processes","description": "List running processes.",  "inputSchema": {"json": {"type": "object", "properties": {}}}}},
    {"toolSpec": {"name": "kill_process",        "description": "Kill process by PID.",      "inputSchema": {"json": {"type": "object", "properties": {"pid": _i("pid")}, "required": ["pid"]}}}},
    {"toolSpec": {"name": "notify_user",         "description": "Show desktop notification.","inputSchema": {"json": {"type": "object", "properties": {"title": _s("title"), "message": _s("message")}, "required": ["title", "message"]}}}},
    {"toolSpec": {"name": "spawn_sub_agents",    "description": "Run parallel sub-agents.", "inputSchema": {"json": {"type": "object", "properties": {"tasks": {"type": "array", "items": {"type": "string"}}}, "required": ["tasks"]}}}},
]

# Tool dispatch for AWS backend
_TOOL_MAP = {
    "run_shell": run_shell, "read_file": read_file, "write_file": write_file,
    "list_directory": list_directory, "search_files": search_files,
    "move_file": move_file, "delete_file": delete_file, "create_directory": create_directory,
    "open_url": open_url, "browse_web": browse_web, "web_search": web_search,
    "take_screenshot": take_screenshot, "click_at": click_at, "type_text": type_text,
    "press_key": press_key, "get_clipboard": get_clipboard, "set_clipboard": set_clipboard,
    "get_running_processes": get_running_processes, "kill_process": kill_process,
    "notify_user": notify_user, "spawn_sub_agents": spawn_sub_agents,
}

async def execute_tool(name: str, args: dict) -> str:
    fn = _TOOL_MAP.get(name)
    if not fn:
        return f"Unknown tool: {name}"
    try:
        loop = asyncio.get_event_loop()
        return await loop.run_in_executor(None, lambda: fn(**args))
    except Exception as e:
        return f"Tool error in {name}: {e}"
