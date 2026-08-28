"""
Desktop Agent — Google ADK agent with full system access.
Uses LiteLLM so it works with Groq (free), OpenAI, or Gemini.
Tools execute on the user's local machine via the desktop-bridge.
"""
import os
import requests
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

import tiktoken_patch  # must be before any litellm import
import groq_patch      # strip unsupported fields for Groq multi-turn
from google.adk.agents import Agent
from google.adk.models.lite_llm import LiteLlm

BRIDGE_URL = os.getenv("DESKTOP_BRIDGE_URL", "http://localhost:8765")
MODEL      = os.getenv("MODEL", "groq/openai/gpt-oss-20b")


def _bridge(tool: str, args: dict) -> dict:
    try:
        r = requests.post(f"{BRIDGE_URL}/tool/{tool}", json=args, timeout=30)
        r.raise_for_status()
        return r.json()
    except requests.exceptions.ConnectionError:
        return {"error": "Desktop bridge not running. Start: python desktop-bridge/server.py"}
    except Exception as e:
        return {"error": str(e)}


def run_shell(command: str) -> dict:
    """Run any shell command on the user's Windows computer. Returns stdout and stderr."""
    return _bridge("run_shell", {"command": command})

def read_file(path: str) -> dict:
    """Read the full text content of a file on the user's computer."""
    return _bridge("read_file", {"path": path})

def write_file(path: str, content: str) -> dict:
    """Write content to a file on the user's computer. Creates directories as needed."""
    return _bridge("write_file", {"path": path, "content": content})

def list_directory(path: str) -> dict:
    """List all files and folders in a directory."""
    return _bridge("list_directory", {"path": path})

def search_files(directory: str, pattern: str) -> dict:
    """Search for files matching a glob pattern (e.g. *.pdf) recursively inside a directory."""
    return _bridge("search_files", {"directory": directory, "pattern": pattern})

def move_file(source: str, destination: str) -> dict:
    """Move or rename a file or folder."""
    return _bridge("move_file", {"source": source, "destination": destination})

def delete_file_tool(path: str) -> dict:
    """Permanently delete a file."""
    return _bridge("delete_file", {"path": path})

def create_directory(path: str) -> dict:
    """Create a new folder, including any missing parent folders."""
    return _bridge("create_directory", {"path": path})

def open_url(url: str) -> dict:
    """Open a URL in the user's default web browser."""
    return _bridge("open_url", {"url": url})

def browse_web(url: str) -> dict:
    """Fetch and return the visible text content of a webpage."""
    return _bridge("browse_web", {"url": url})

def web_search(query: str) -> dict:
    """Search the web for information and return result text."""
    return _bridge("web_search", {"query": query})

def take_screenshot() -> dict:
    """Take a screenshot of the desktop. Returns the saved file path."""
    return _bridge("take_screenshot", {})

def click_at(x: int, y: int) -> dict:
    """Click the mouse at screen coordinates x, y."""
    return _bridge("click_at", {"x": x, "y": y})

def type_text(text: str) -> dict:
    """Type text using the keyboard at the current cursor position."""
    return _bridge("type_text", {"text": text})

def press_key(key: str) -> dict:
    """Press a key or hotkey. Examples: 'enter', 'ctrl+c', 'alt+tab', 'win'."""
    return _bridge("press_key", {"key": key})

def get_clipboard() -> dict:
    """Read the current clipboard text content."""
    return _bridge("get_clipboard", {})

def set_clipboard(text: str) -> dict:
    """Set the clipboard to the given text."""
    return _bridge("set_clipboard", {"text": text})

def get_running_processes() -> dict:
    """List all currently running processes with their PID and name."""
    return _bridge("get_running_processes", {})

def kill_process(pid: int) -> dict:
    """Kill a running process by its PID."""
    return _bridge("kill_process", {"pid": pid})

def notify_user(title: str, message: str) -> dict:
    """Show a desktop notification popup to the user."""
    return _bridge("notify_user", {"title": title, "message": message})


root_agent = Agent(
    model=LiteLlm(model=MODEL, drop_params=True),
    name="desktop_agent",
    description="A desktop pet agent with full access to the user's computer.",
    instruction=(
        "You are a helpful desktop pet agent with full access to the user's computer. "
        "Use the available tools to complete tasks autonomously and thoroughly. "
        "After each tool call summarize what you did in one sentence. "
        "When complete, clearly state what was accomplished."
    ),
    tools=[
        run_shell, read_file, write_file, list_directory, search_files,
        move_file, delete_file_tool, create_directory, open_url, browse_web,
        web_search, take_screenshot, click_at, type_text, press_key,
        get_clipboard, set_clipboard, get_running_processes, kill_process,
        notify_user,
    ],
)
