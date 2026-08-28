/** Demo mode — scripted agent responses for recordings. No API calls. */

const DEMO_KEY = "pet-agents-demo";

/** True when deployed without a local ADK backend (set in Vercel env). */
export function isHostedDemo(): boolean {
  return process.env.NEXT_PUBLIC_DEMO === "1";
}

function isPublicHost(): boolean {
  if (typeof window === "undefined") return false;
  const h = window.location.hostname;
  return h !== "localhost" && h !== "127.0.0.1" && !h.endsWith(".local");
}

export function isDemoMode(): boolean {
  if (isHostedDemo()) return true;
  if (isPublicHost()) return true;
  if (typeof window === "undefined") return false;
  if (new URLSearchParams(window.location.search).get("demo") === "1") {
    localStorage.setItem(DEMO_KEY, "1");
    return true;
  }
  return localStorage.getItem(DEMO_KEY) === "1";
}

export function showDemoBadge(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).get("demoBadge") === "1";
}

export function setDemoMode(on: boolean) {
  if (on) localStorage.setItem(DEMO_KEY, "1");
  else localStorage.removeItem(DEMO_KEY);
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

export interface DemoEvent {
  content?: {
    role: string;
    parts: Array<{
      text?: string;
      functionCall?: { name: string; args: Record<string, unknown>; id: string };
      functionResponse?: { name: string; response: Record<string, unknown>; id: string };
    }>;
  };
}

type Scenario = { steps: DemoEvent[] };

function toolCall(name: string, args: Record<string, unknown>, id: string): DemoEvent {
  return {
    content: {
      role: "model",
      parts: [{ functionCall: { name, args, id } }],
    },
  };
}

function toolResponse(name: string, response: Record<string, unknown>, id: string): DemoEvent {
  return {
    content: {
      role: "model",
      parts: [{ functionResponse: { name, response, id } }],
    },
  };
}

function textReply(text: string): DemoEvent {
  return { content: { role: "model", parts: [{ text }] } };
}

const SCENARIOS: { match: RegExp; build: (task: string) => Scenario }[] = [
  {
    match: /search|web|google|find online|look up/i,
    build: (task) => ({
      steps: [
        toolCall("web_search", { query: task.slice(0, 60) }, "c1"),
        toolResponse("web_search", {
          results: [
            { title: "Latest results — TechCrunch", snippet: "Breaking updates and analysis..." },
            { title: "Official documentation", snippet: "Comprehensive guide and API reference..." },
          ],
        }, "c1"),
        toolCall("fetch_webpage", { url: "https://example.com/article" }, "c2"),
        toolResponse("fetch_webpage", {
          content: "Key findings: The topic has seen major updates this week. Industry leaders report 40% growth. Three main trends identified: automation, AI integration, and cloud-native tooling.",
        }, "c2"),
        textReply(
          `Done! I searched the web for your request and pulled the top results.\n\n` +
          `**Summary:** Found 2 relevant sources. The main takeaway is strong momentum in this space with significant recent updates.\n\n` +
          `Want me to dig deeper into any specific result?`
        ),
      ],
    }),
  },
  {
    match: /file|pdf|desktop|folder|directory|read|list/i,
    build: (task) => ({
      steps: [
        toolCall("list_directory", { path: "C:/Users/Desktop" }, "c1"),
        toolResponse("list_directory", {
          entries: ["Projects/", "Notes.txt", "report_Q3.pdf", "screenshot.png", "TODO.md"],
        }, "c1"),
        toolCall("read_file", { path: "C:/Users/Desktop/TODO.md" }, "c2"),
        toolResponse("read_file", {
          content: "- Finish pet agents demo\n- Record launch video\n- Ship v1.0",
        }, "c2"),
        textReply(
          `Scanned your Desktop and found 5 items including \`report_Q3.pdf\` and \`TODO.md\`.\n\n` +
          `Your TODO list has 3 open items. Want me to organize these files or open one?`
        ),
      ],
    }),
  },
  {
    match: /screenshot|screen|click|type|shell|command|process/i,
    build: (task) => ({
      steps: [
        toolCall("take_screenshot", {}, "c1"),
        toolResponse("take_screenshot", { path: "C:/Users/Desktop/screenshot_114502.png" }, "c1"),
        toolCall("get_running_processes", {}, "c2"),
        toolResponse("get_running_processes", {
          processes: [
            { pid: 3284, name: "node.exe" },
            { pid: 1052, name: "python.exe" },
            { pid: 8840, name: "Cursor.exe" },
          ],
        }, "c2"),
        textReply(
          `Screenshot saved to Desktop. Top processes: Cursor, Node (web app), and Python (ADK server) — everything looks healthy.\n\n` +
          `Task complete!`
        ),
      ],
    }),
  },
];

function pickScenario(task: string): Scenario {
  for (const s of SCENARIOS) {
    if (s.match.test(task)) return s.build(task);
  }
  return {
    steps: [
      toolCall("web_search", { query: task.slice(0, 50) }, "c1"),
      toolResponse("web_search", { status: "ok", result_count: 3 }, "c1"),
      textReply(
        `Got it! I've processed your task: "${task.slice(0, 80)}${task.length > 80 ? "..." : ""}"\n\n` +
        `Everything is set up and ready. Let me know if you need anything else!`
      ),
    ],
  };
}

export async function runDemoTask(
  task: string,
  onEvent: (event: DemoEvent) => void
): Promise<void> {
  const scenario = pickScenario(task);
  await delay(400);

  for (const step of scenario.steps) {
    const hasToolCall = step.content?.parts?.some((p) => p.functionCall);
    const hasToolResponse = step.content?.parts?.some((p) => p.functionResponse);
    const hasText = step.content?.parts?.some((p) => p.text);

    if (hasToolCall) await delay(600 + Math.random() * 400);
    else if (hasToolResponse) await delay(500 + Math.random() * 300);
    else if (hasText) await delay(800);

    onEvent(step);
  }
}
