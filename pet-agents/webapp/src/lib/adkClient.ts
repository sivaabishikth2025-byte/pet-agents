/**
 * ADK client — talks to the Next.js proxy at /api/adk/...
 * which forwards server-side to the real ADK server at localhost:8000.
 * No CORS issues, works from any browser.
 *
 * Add ?demo=1 to the URL for scripted demo mode (no API calls).
 *
 * ADK REST API docs: https://google.github.io/adk-docs/runtime/api-server/
 */

import { isDemoMode, runDemoTask } from "./demoMode";

export interface RunAgentOptions {
  appName: string;   // "desktop_agent" | "online_agent"
  userId: string;
  sessionId: string;
  task: string;
  onEvent: (event: ADKEvent) => void;
}

export interface ADKEvent {
  content?: {
    role: string;
    parts: ADKPart[];
  };
  author?: string;
  invocationId?: string;
}

interface ADKPart {
  text?: string;
  functionCall?: { name: string; args: Record<string, unknown>; id: string };
  functionResponse?: { name: string; response: Record<string, unknown>; id: string };
}

// All requests go through the Next.js server-side proxy
const PROXY = "/api/adk";

export async function checkAdkHealth(): Promise<{ ok: boolean; apps?: string[]; error?: string }> {
  if (isDemoMode()) {
    return { ok: true, apps: ["desktop_agent", "online_agent"] };
  }
  try {
    const res = await fetch(`${PROXY}/list-apps`, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const apps: string[] = await res.json();
    return { ok: true, apps };
  } catch (e: unknown) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

export async function runAgentTask(opts: RunAgentOptions): Promise<void> {
  const { appName, userId, sessionId, task, onEvent } = opts;

  if (isDemoMode()) {
    await runDemoTask(task, onEvent);
    return;
  }

  // 1. Create session (ignore "already exists")
  const sessRes = await fetch(
    `${PROXY}/apps/${appName}/users/${userId}/sessions/${sessionId}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    }
  );
  if (!sessRes.ok) {
    const txt = await sessRes.text();
    if (!txt.includes("already exists") && sessRes.status !== 409) {
      throw new Error(`Session error ${sessRes.status}: ${txt}`);
    }
  }

  // 2. Run via SSE stream
  const runRes = await fetch(`${PROXY}/run_sse`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      appName,
      userId,
      sessionId,
      newMessage: {
        role: "user",
        parts: [{ text: task }],
      },
      streaming: false,
    }),
  });

  if (!runRes.ok) {
    const txt = await runRes.text();
    // Surface ADK proxy error clearly
    try {
      const parsed = JSON.parse(txt);
      if (parsed.error) throw new Error(parsed.error);
    } catch { /* not json */ }
    throw new Error(`ADK run failed (${runRes.status}): ${txt.slice(0, 300)}`);
  }

  if (!runRes.body) throw new Error("No response body");

  // 3. Parse SSE stream
  const reader = runRes.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (!jsonStr || jsonStr === "[DONE]") continue;
      try {
        const event: ADKEvent = JSON.parse(jsonStr);
        onEvent(event);
      } catch { /* skip malformed frames */ }
    }
  }
}
