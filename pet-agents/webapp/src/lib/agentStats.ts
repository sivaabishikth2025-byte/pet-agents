export function getAgentStats(agent: { status: string; log: unknown[]; task: string }) {
  const toolCount = (agent.log as { type: string }[]).filter((l) => l.type === "tool").length;
  return [
    { l: "PWR", v: Math.min(95, 35 + toolCount * 10 + (agent.task ? 15 : 0)), c: "#c060ff" },
    { l: "SPD", v: agent.status === "working" ? 94 : agent.status === "idle" ? 58 : 78, c: "#4ab3e0" },
    { l: "REL", v: agent.status === "error" ? 22 : agent.status === "done" ? 90 : 60, c: "#60c0a0" },
    { l: "LOG", v: Math.min(99, 25 + agent.log.length * 8), c: "#e08040" },
  ];
}

export function statusLabel(status: string) {
  const map: Record<string, string> = {
    idle: "Standby",
    working: "On Mission",
    done: "Complete",
    error: "Failed",
  };
  return map[status] ?? status;
}

export function progressPercent(agent: { status: string; log: unknown[] }) {
  if (agent.status === "idle") return 0;
  if (agent.status === "working") return Math.min(85, 20 + agent.log.length * 12);
  if (agent.status === "done") return 100;
  return 40;
}
