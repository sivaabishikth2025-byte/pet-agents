export type DeployTarget = "desktop" | "chrome" | "online";

export interface AppConfig {
  googleApiKey: string;
  deployTarget: DeployTarget;
  adkUrl: string;       // e.g. http://localhost:8000 for desktop, cloud URL for online
  bridgeUrl: string;    // desktop bridge URL (only used in desktop mode)
}

export type AgentStatus = "idle" | "working" | "done" | "error";

export interface AgentInstance {
  id: string;
  name: string;
  emoji: string;
  description: string;
  task: string;
  status: AgentStatus;
  log: LogEntry[];
  sessionId: string;
  userId: string;
}

export interface LogEntry {
  time: string;
  type: "tool" | "text" | "error" | "info";
  content: string;
}

export const EMOJI_OPTIONS = [
  "🐱","🐶","🦊","🤖","🐙","🐸","🦄","🐼","🐯","🦁",
  "🐧","🦋","🐝","🦖","🐉","👾","🧸","🦅","🐬","🦔",
];

export const DEPLOY_TARGETS: { id: DeployTarget; label: string; icon: string; desc: string }[] = [
  {
    id: "desktop",
    label: "Desktop System",
    icon: "🖥️",
    desc: "Full access to your computer: files, shell, browser, screen control. Requires local bridge.",
  },
  {
    id: "chrome",
    label: "Chrome / Browser",
    icon: "🌐",
    desc: "Web automation and browsing tasks. No local install needed.",
  },
  {
    id: "online",
    label: "Online Only",
    icon: "☁️",
    desc: "Web search, API calls, and online tasks. Fully cloud-based.",
  },
];
