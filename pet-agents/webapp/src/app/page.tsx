"use client";
import { useState, useEffect } from "react";
import { v4 as uuid } from "uuid";
import LandingPage from "@/components/LandingPage";
import SetupScreen from "@/components/SetupScreen";
import Dashboard from "@/components/Dashboard";
import type { AppConfig, AgentInstance } from "@/types";
import type { SpunAgent } from "@/lib/spinAgents";
import { isDemoMode } from "@/lib/demoMode";

type Phase = "landing" | "setup" | "dashboard";

export default function Home() {
  const [phase, setPhase] = useState<Phase>("landing");
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [initialAgents, setInitialAgents] = useState<AgentInstance[]>([]);

  async function handleSpinComplete(agents: SpunAgent[]) {
    const spawned: AgentInstance[] = agents.map((a) => ({
      id: uuid(),
      name: a.name,
      emoji: a.emoji,
      description: a.description,
      task: "",
      status: "idle" as const,
      log: [],
      sessionId: `s-${uuid()}`,
      userId: `u-${uuid()}`,
    }));
    setInitialAgents(spawned);

    if (isDemoMode()) {
      setConfig({
        googleApiKey: "",
        deployTarget: "online",
        adkUrl: "/api/adk",
        bridgeUrl: "http://localhost:8765",
      });
      setPhase("dashboard");
      return;
    }

    // Skip setup if backend is already configured
    try {
      const res = await fetch("/api/config-status");
      const { configured } = await res.json();
      if (configured) {
        setConfig({
          googleApiKey: "",
          deployTarget: "online",
          adkUrl: "/api/adk",
          bridgeUrl: "http://localhost:8765",
        });
        setPhase("dashboard");
        return;
      }
    } catch { /* fall through to setup */ }

    setPhase("setup");
  }

  function handleSetupComplete(cfg: AppConfig) {
    setConfig(cfg);
    setPhase("dashboard");
  }

  function handleReset() {
    setConfig(null);
    setInitialAgents([]);
    setPhase("landing");
  }

  if (phase === "landing") {
    return <LandingPage onSpinComplete={handleSpinComplete} />;
  }

  if (phase === "setup") {
    return <SetupScreen onComplete={handleSetupComplete} />;
  }

  return (
    <Dashboard
      config={config!}
      initialAgents={initialAgents}
      onReset={handleReset}
    />
  );
}
