"""
Desktop Bridge — runs locally on the user's machine.
Exposes a tiny HTTP API that the ADK desktop_agent calls for each tool.
Start this before running tasks in Desktop mode.

Usage:  python server.py
"""
import os
import sys
import glob
import shutil
import subprocess
from pathlib import Path
from http.server import BaseHTTPRequestHandler, HTTPServer
import json

PORT = int(os.getenv("BRIDGE_PORT", "8765"))


# ── Tool implementations ───────────────────────────────────────────────────────

def run_shell(command):
    try:
        result = subprocess.run(command, shell=True, capture_output=True, text=True, timeout=30)
        return {"stdout": result.stdout[:4000], "stderr": result.stderr[:1000], "returncode": result.returncode}
    except subprocess.TimeoutExpired:
        return {"error": "Command timed out"}
    except Exception as e:
        return {"error": str(e)}


def read_file(path):
    try:
        return {"content": Path(path).read_text(encoding="utf-8", errors="replace")[:8000]}
    except Exception as e:
        return {"error": str(e)}


def write_file(path, content):
    try:
        p = Path(path)
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(content, encoding="utf-8")
        return {"success": True, "bytes_written": len(content)}
    except Exception as e:
        return {"error": str(e)}


def list_directory(path):
    try:
        entries = []
        for e in sorted(os.listdir(path)):
            full = os.path.join(path, e)
            entries.append({
                "name": e,
                "type": "directory" if os.path.isdir(full) else "file",
                "size": os.path.getsize(full) if os.path.isfile(full) else None
            })
        return {"entries": entries}
    except Exception as e:
        return {"error": str(e)}


def search_files(directory, pattern):
    try:
        matches = glob.glob(os.path.join(directory, "**", pattern), recursive=True)
        return {"matches": matches[:60]}
    except Exception as e:
        return {"error": str(e)}


def move_file(source, destination):
    try:
        shutil.move(source, destination)
        return {"success": True, "from": source, "to": destination}
    except Exception as e:
        return {"error": str(e)}


def delete_file(path):
    try:
        os.remove(path)
        return {"success": True, "deleted": path}
    except Exception as e:
        return {"error": str(e)}


def create_directory(path):
    try:
        Path(path).mkdir(parents=True, exist_ok=True)
        return {"success": True, "path": path}
    except Exception as e:
        return {"error": str(e)}


def open_url(url):
    import webbrowser
    webbrowser.open(url)
    return {"success": True, "url": url}


def browse_web(url):
    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page()
            page.goto(url, timeout=30000)
            text = page.inner_text("body")
            browser.close()
            return {"content": text[:6000]}
    except Exception as e:
        # Fallback to requests
        try:
            import requests
            from html.parser import HTMLParser
            class TE(HTMLParser):
                def __init__(self):
                    super().__init__(); self.t=[]; self.s=False
                def handle_starttag(self,t,a):
                    if t in('script','style'): self.s=True
                def handle_endtag(self,t):
                    if t in('script','style'): self.s=False
                def handle_data(self,d):
                    if not self.s and d.strip(): self.t.append(d.strip())
            r = requests.get(url, headers={"User-Agent":"Mozilla/5.0"}, timeout=15)
            p2 = TE(); p2.feed(r.text)
            return {"content": " ".join(p2.t)[:5000]}
        except Exception as e2:
            return {"error": str(e2)}


def web_search(query):
    return browse_web(f"https://www.google.com/search?q={query.replace(' ','+')}")


def take_screenshot():
    try:
        import pyautogui, tempfile
        path = os.path.join(tempfile.gettempdir(), "pet_screenshot.png")
        pyautogui.screenshot(path)
        return {"success": True, "path": path}
    except Exception as e:
        return {"error": str(e)}


def click_at(x, y):
    try:
        import pyautogui
        pyautogui.click(x, y)
        return {"success": True, "x": x, "y": y}
    except Exception as e:
        return {"error": str(e)}


def type_text(text):
    try:
        import pyautogui
        pyautogui.write(text, interval=0.02)
        return {"success": True, "typed": text[:80]}
    except Exception as e:
        return {"error": str(e)}


def press_key(key):
    try:
        import pyautogui
        if '+' in key:
            pyautogui.hotkey(*key.split('+'))
        else:
            pyautogui.press(key)
        return {"success": True, "key": key}
    except Exception as e:
        return {"error": str(e)}


def get_clipboard():
    try:
        result = subprocess.run(
            ["powershell", "-command", "Get-Clipboard"],
            capture_output=True, text=True, timeout=5
        )
        return {"content": result.stdout.strip()}
    except Exception as e:
        return {"error": str(e)}


def set_clipboard(text):
    try:
        subprocess.run(
            ["powershell", "-command", f"Set-Clipboard -Value '{text}'"],
            capture_output=True, timeout=5
        )
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}


def get_running_processes():
    try:
        import psutil
        procs = []
        for p in psutil.process_iter(['pid', 'name', 'cpu_percent']):
            try:
                procs.append({"pid": p.info['pid'], "name": p.info['name']})
            except Exception:
                pass
        return {"processes": procs[:100]}
    except Exception as e:
        return {"error": str(e)}


def kill_process(pid):
    try:
        import psutil
        psutil.Process(pid).terminate()
        return {"success": True, "pid": pid}
    except Exception as e:
        return {"error": str(e)}


def notify_user(title, message):
    try:
        script = f'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.MessageBox]::Show("{message}", "{title}")'
        subprocess.Popen(["powershell", "-WindowStyle", "Hidden", "-Command", script])
        return {"success": True}
    except Exception as e:
        return {"error": str(e)}


# ── Tool registry ──────────────────────────────────────────────────────────────

TOOLS = {
    "run_shell": run_shell,
    "read_file": read_file,
    "write_file": write_file,
    "list_directory": list_directory,
    "search_files": search_files,
    "move_file": move_file,
    "delete_file": delete_file,
    "create_directory": create_directory,
    "open_url": open_url,
    "browse_web": browse_web,
    "web_search": web_search,
    "take_screenshot": take_screenshot,
    "click_at": click_at,
    "type_text": type_text,
    "press_key": press_key,
    "get_clipboard": get_clipboard,
    "set_clipboard": set_clipboard,
    "get_running_processes": get_running_processes,
    "kill_process": kill_process,
    "notify_user": notify_user,
}


# ── HTTP Server ────────────────────────────────────────────────────────────────

class BridgeHandler(BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        print(f"[bridge] {fmt % args}")

    def do_GET(self):
        if self.path == "/health":
            self._respond(200, {"status": "ok", "tools": list(TOOLS.keys())})
        else:
            self._respond(404, {"error": "not found"})

    def do_POST(self):
        # Path: /tool/<tool_name>
        parts = self.path.strip("/").split("/")
        if len(parts) != 2 or parts[0] != "tool":
            self._respond(404, {"error": "Use /tool/<name>"})
            return

        tool_name = parts[1]
        if tool_name not in TOOLS:
            self._respond(404, {"error": f"Unknown tool: {tool_name}. Available: {list(TOOLS.keys())}"})
            return

        length = int(self.headers.get("Content-Length", 0))
        body = self.rfile.read(length) if length else b"{}"
        try:
            args = json.loads(body)
        except Exception:
            self._respond(400, {"error": "Invalid JSON body"})
            return

        try:
            result = TOOLS[tool_name](**args)
            self._respond(200, result)
        except TypeError as e:
            self._respond(400, {"error": f"Bad args for {tool_name}: {e}"})
        except Exception as e:
            self._respond(500, {"error": str(e)})

    def do_OPTIONS(self):
        self.send_response(200)
        self._cors_headers()
        self.end_headers()

    def _cors_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")

    def _respond(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", len(body))
        self._cors_headers()
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    print(f"[bridge] Desktop Bridge running on http://localhost:{PORT}")
    print(f"[bridge] Tools available: {', '.join(TOOLS.keys())}")
    print(f"[bridge] Health check: http://localhost:{PORT}/health")
    server = HTTPServer(("localhost", PORT), BridgeHandler)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[bridge] Stopped.")
