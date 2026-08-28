"use client";
import SlotMachine from "./SlotMachine";
import PaShell from "./PaShell";
import type { SpunAgent } from "@/lib/spinAgents";

interface Props {
  onSpinComplete: (agents: SpunAgent[]) => void;
}

export default function LandingPage({ onSpinComplete }: Props) {
  return (
    <PaShell
      eyebrow="Trailblaze"
      title="Agent Summon"
      footnote="* Pull the lever to summon your pet agent squad"
    >
      <div className="pa-landing-center">
        <p style={{ color: "#5a8ab0", fontSize: 13, maxWidth: 420, margin: "0 auto 24px", lineHeight: 1.5 }}>
          VS Code pets meet real AI agents. Pull the lever, watch the reels,
          and deploy your summoned squad on missions.
        </p>

        <SlotMachine onComplete={onSpinComplete} />

        <div style={{ display: "flex", justifyContent: "center", gap: 12, marginTop: 20, flexWrap: "wrap" }}>
          {["🔍 Web Search", "⚡ Real Tasks", "🐾 Live Arena", "☁️ Cloud AI"].map((t) => (
            <span
              key={t}
              style={{
                fontSize: 11,
                color: "#7ab0d8",
                border: "1px solid #1e4a8a",
                borderRadius: 99,
                padding: "4px 12px",
                background: "rgba(12,24,52,0.5)",
              }}
            >
              {t}
            </span>
          ))}
        </div>
      </div>
    </PaShell>
  );
}
