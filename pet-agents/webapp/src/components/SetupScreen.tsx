"use client";
import { useState, useEffect } from "react";
import type { AppConfig, DeployTarget } from "@/types";
import { DEPLOY_TARGETS } from "@/types";
import PaShell from "./PaShell";

interface Props {
  onComplete: (config: AppConfig) => void;
}

export default function SetupScreen({ onComplete }: Props) {
  const [apiKey, setApiKey] = useState("");
  const [target, setTarget] = useState<DeployTarget>("online");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendReady, setBackendReady] = useState(false);
  const [backendName, setBackendName] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/config-status")
      .then((r) => r.json())
      .then(({ configured, backend }) => {
        if (configured) { setBackendReady(true); setBackendName(backend); }
      })
      .catch(() => {});
  }, []);

  async function handleStart() {
    if (!backendReady && !apiKey.trim()) {
      setError("Enter API key or configure adk-agents/.env");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await fetch("/api/save-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: apiKey.trim() }),
      });
    } catch { /* ok */ }
    setSaving(false);
    onComplete({ googleApiKey: apiKey.trim(), deployTarget: target, adkUrl: "/api/adk", bridgeUrl: "http://localhost:8765" });
  }

  return (
    <PaShell eyebrow="Initialize" title="System Config" footnote="* Configure deployment zone before launch">
      <div style={{ padding: "16px 20px 20px" }}>
        {backendReady ? (
          <div style={{ padding: 12, borderRadius: 8, border: "1px solid #00d4a0", background: "rgba(0,180,130,0.1)", marginBottom: 16, fontSize: 12, color: "#00d4a0" }}>
            ✓ Backend ready ({backendName})
          </div>
        ) : (
          <div style={{ marginBottom: 16 }}>
            <p className="pa-section-label">API Key</p>
            <input
              className="pa-task-input"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy... or gsk_..."
            />
          </div>
        )}

        <p className="pa-section-label">Deployment Zone</p>
        <div className="pa-tabs-row" style={{ marginBottom: 16 }}>
          {DEPLOY_TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`pa-tab ${target === t.id ? "active" : ""}`}
              onClick={() => setTarget(t.id)}
            >
              {t.icon} {t.label.split(" ")[0]}
            </button>
          ))}
        </div>
        <p style={{ fontSize: 11, color: "#5a8ab0", marginBottom: 16 }}>
          {DEPLOY_TARGETS.find((t) => t.id === target)?.desc}
        </p>

        {error && <p style={{ color: "#ff7070", fontSize: 12, marginBottom: 12 }}>{error}</p>}

        <button
          className="pa-spin-btn"
          onClick={backendReady ? () => onComplete({ googleApiKey: "", deployTarget: target, adkUrl: "/api/adk", bridgeUrl: "http://localhost:8765" }) : handleStart}
          disabled={saving}
        >
          {saving ? "Launching..." : "Launch Pet Agents →"}
        </button>
      </div>
    </PaShell>
  );
}
