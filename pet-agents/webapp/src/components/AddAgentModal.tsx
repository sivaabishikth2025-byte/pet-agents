"use client";
import { useState } from "react";
import { EMOJI_OPTIONS } from "@/types";
import PaShell from "./PaShell";

interface Props {
  onAdd: (name: string, emoji: string, description: string) => void;
  onClose: () => void;
}

export default function AddAgentModal({ onAdd, onClose }: Props) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🐱");
  const [description, setDescription] = useState("");

  return (
    <div className="pa-modal-overlay" onClick={onClose}>
      <div className="pa-modal" onClick={(e) => e.stopPropagation()}>
        <PaShell eyebrow="Recruitment" title="New Agent">
          <div style={{ padding: "12px 20px 20px" }}>
            <p className="pa-section-label">Select Pet</p>
            <div className="pa-emoji-grid">
              {EMOJI_OPTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  className={`pa-emoji-btn ${emoji === e ? "active" : ""}`}
                  onClick={() => setEmoji(e)}
                >
                  {e}
                </button>
              ))}
            </div>

            <div style={{ textAlign: "center", fontSize: 56, margin: "8px 0" }}>{emoji}</div>

            <p className="pa-section-label">Codename</p>
            <input
              className="pa-task-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Mochi, Zephyr, Nova..."
              autoFocus
            />

            <p className="pa-section-label" style={{ marginTop: 12 }}>Specialty (optional)</p>
            <input
              className="pa-task-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Web researcher, File organizer..."
            />

            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <button className="pa-btn-ghost" style={{ flex: 1 }} onClick={onClose}>Cancel</button>
              <button
                className="pa-spin-btn"
                style={{ flex: 2 }}
                disabled={!name.trim()}
                onClick={() => onAdd(name.trim(), emoji, description.trim())}
              >
                Recruit {name || "Agent"}
              </button>
            </div>
          </div>
        </PaShell>
      </div>
    </div>
  );
}
