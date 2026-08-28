"""
Online Agent — Google ADK agent for web/cloud tasks.
Uses LiteLLM so it works with Groq (free), OpenAI, or Gemini.
"""
import os
import requests
from dotenv import load_dotenv
load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

import tiktoken_patch  # must be before any litellm import
import groq_patch      # strip unsupported fields for Groq multi-turn
from google.adk.agents import Agent
from google.adk.models.lite_llm import LiteLlm

MODEL = os.getenv("MODEL", "groq/openai/gpt-oss-20b")


def web_search(query: str) -> dict:
    """Search the web for information and return the top result text."""
    return fetch_webpage(f"https://www.google.com/search?q={query.replace(' ', '+')}")


def fetch_webpage(url: str) -> dict:
    """Fetch the visible text content of any URL."""
    try:
        headers = {"User-Agent": "Mozilla/5.0"}
        r = requests.get(url, headers=headers, timeout=15)
        from html.parser import HTMLParser
        class TE(HTMLParser):
            def __init__(self):
                super().__init__(); self.t = []; self.s = False
            def handle_starttag(self, tag, attrs):
                if tag in ('script', 'style'): self.s = True
            def handle_endtag(self, tag):
                if tag in ('script', 'style'): self.s = False
            def handle_data(self, d):
                if not self.s and d.strip(): self.t.append(d.strip())
        p = TE(); p.feed(r.text)
        return {"content": " ".join(p.t)[:5000]}
    except Exception as e:
        return {"error": str(e)}


def send_http_request(method: str, url: str, body: str = "") -> dict:
    """Make an HTTP request. method = GET/POST/PUT/DELETE. Returns status and response body."""
    try:
        r = requests.request(method.upper(), url, data=body, timeout=15)
        return {"status_code": r.status_code, "body": r.text[:3000]}
    except Exception as e:
        return {"error": str(e)}


root_agent = Agent(
    model=LiteLlm(model=MODEL, drop_params=True),
    name="online_agent",
    description="An online pet agent that searches the web, fetches pages, and makes HTTP requests.",
    instruction=(
        "You are a helpful online pet agent. Search the web, fetch pages, and make HTTP requests "
        "to complete tasks. Summarize results clearly."
    ),
    tools=[web_search, fetch_webpage, send_http_request],
)
