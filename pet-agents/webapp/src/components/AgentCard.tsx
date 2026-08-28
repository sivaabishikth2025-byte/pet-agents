"use client";
import { useState, useRef, useEffect } from "react";
import type { AgentInstance, DeployTarget } from "@/types";

interface Props {
  agent: AgentInstance;
  deployTarget: DeployTarget;
  selected?: boolean;
  onStart: (task: string) => void;
  onRemove: () => void;
  onFocus?: () => void;
}

const STATUS_COLORS: Record<AgentInstance["status"], string> = {
  idle:    "bg-gray-500",
  working: "bg-yellow-400 animate-pulse",
  done:    "bg-green-400",
  error:   "bg-red-400",
};

const STATUS_LABELS: Record<AgentInstance["status"], string> = {
  idle:    "Idle",
  working: "Working...",
  done:    "Done",
  error:   "Error",
};

export default function AgentCard({ agent, deployTarget, selected, onStart, onRemove, onFocus }: Props) {
  const [taskInput, setTaskInput] = useState("");
  const [showLog, setShowLog] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  // Auto-scroll log
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [agent.log]);

  // Auto-show log when working
  useEffect(() => {
    if (agent.status === "working") setShowLog(true);
  }, [agent.status]);

  function handleSend() {
    const t = taskInput.trim();
    if (!t || agent.status === "working") return;
    setTaskInput("");
    onStart(t);
  }

  const petClass =
    agent.status === "working" ? "pet-working" :
    agent.status === "idle"    ? "pet-idle"    : "";

  return (
    <div
      className={`glass glass-card glass-card-3d rounded-2xl p-5 flex flex-col slide-in relative group h-full ${selected ? "glass-card-selected" : ""}`}
      onMouseEnter={onFocus}
    >

      {/* Remove button */}
      <button
        onClick={onRemove}
        className="absolute top-3 right-3 text-[var(--muted)] hover:text-red-400 transition-colors
                   opacity-0 group-hover:opacity-100 text-sm leading-none"
        title="Remove agent"
      >
        ✕
      </button>

      {/* Pet */}
      <div className="flex flex-col items-center mb-4">
        <span className={`text-6xl inline-block select-none ${petClass}`} style={{ transform: "translateZ(20px)" }}>{agent.emoji}</span>
        <h3 className="font-bold text-white mt-2">{agent.name}</h3>
        {agent.description && (
          <p className="text-xs text-[var(--muted)] mt-0.5 text-center">{agent.description}</p>
        )}
        <div className="flex items-center gap-1.5 mt-2">
          <span className={`inline-block w-2 h-2 rounded-full ${STATUS_COLORS[agent.status]}`} />
          <span className="text-xs text-[var(--muted)]">{STATUS_LABELS[agent.status]}</span>
        </div>
      </div>

      {/* Current task */}
      {agent.task && agent.status !== "idle" && (
        <div className="mb-3 px-3 py-2 bg-[#1a1a24] rounded-lg">
          <p className="text-xs text-[var(--muted)] mb-0.5">Task</p>
          <p className="text-xs text-white line-clamp-2">{agent.task}</p>
        </div>
      )}

      {/* Task input */}
      <div className="mt-auto">
        <div className="flex gap-2">
          <input
            value={taskInput}
            onChange={(e) => setTaskInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSend()}
            disabled={agent.status === "working"}
            placeholder={agent.status === "working" ? "Working..." : "Give a task..."}
            className="flex-1 bg-[#1a1a24] border border-[var(--border)] rounded-lg px-3 py-2
                       text-white text-xs placeholder-[var(--muted)]
                       focus:outline-none focus:border-[var(--accent)] transition-colors
                       disabled:opacity-50"
          />
          <button
            onClick={handleSend}
            disabled={agent.status === "working" || !taskInput.trim()}
            className="px-3 py-2 bg-[var(--accent)] text-white rounded-lg text-xs font-bold
                       hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
          >
            Go
          </button>
        </div>

        {/* Log toggle */}
        {agent.log.length > 0 && (
          <button
            onClick={() => setShowLog((v) => !v)}
            className="mt-2 text-xs text-[var(--muted)] hover:text-[var(--text)] transition-colors w-full text-left"
          >
            {showLog ? "▾ Hide log" : `▸ Show log (${agent.log.length} events)`}
          </button>
        )}

        {/* Log */}
        {showLog && agent.log.length > 0 && (
          <div
            ref={logRef}
            className="mt-2 max-h-40 overflow-y-auto rounded-lg bg-[#0f0f16] p-2 space-y-1"
          >
            {agent.log.map((entry, i) => (
              <div key={i} className="flex gap-1.5 text-xs">
                <span className="text-[var(--muted)] shrink-0">{entry.time}</span>
                <span className={
                  entry.type === "error" ? "text-red-400" :
                  entry.type === "tool"  ? "text-yellow-300" :
                  entry.type === "text"  ? "text-[var(--accent2)]" :
                  "text-[var(--muted)]"
                }>
                  {entry.content}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
