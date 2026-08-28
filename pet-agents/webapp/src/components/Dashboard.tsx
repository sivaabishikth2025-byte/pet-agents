"use client";
import { useState, useEffect } from "react";
import { v4 as uuid } from "uuid";
import type { AppConfig, AgentInstance, LogEntry } from "@/types";
import { DEPLOY_TARGETS } from "@/types";
import AddAgentModal from "./AddAgentModal";
import PetArena from "./PetArena";
import PaLogo from "./PaLogo";
import { runAgentTask, checkAdkHealth } from "@/lib/adkClient";
import { isDemoMode, showDemoBadge, isHostedDemo } from "@/lib/demoMode";
import { getAgentStats, statusLabel, progressPercent } from "@/lib/agentStats";

type FilterTab = "all" | "idle" | "working" | "done" | "error";

interface Props {
  config: AppConfig;
  initialAgents?: AgentInstance[];
  onReset: () => void;
}

export default function Dashboard({ config, initialAgents = [], onReset }: Props) {
  const [agents, setAgents] = useState<AgentInstance[]>(initialAgents);
  const [selectedId, setSelectedId] = useState<string | null>(initialAgents[0]?.id ?? null);
  const [filter, setFilter] = useState<FilterTab>("all");
  const [showModal, setShowModal] = useState(false);
  const [adkStatus, setAdkStatus] = useState<"checking" | "ok" | "error">("checking");
  const [taskInput, setTaskInput] = useState("");
  const demo = isDemoMode();

  useEffect(() => {
    checkAdkHealth().then((r) => setAdkStatus(r.ok ? "ok" : "error"));
  }, []);

  const filtered = agents.filter((a) => filter === "all" || a.status === filter);
  const selected = agents.find((a) => a.id === selectedId) ?? filtered[0] ?? null;

  useEffect(() => {
    if (selected && selectedId !== selected.id) setSelectedId(selected.id);
  }, [filtered, selected, selectedId]);

  function addAgent(name: string, emoji: string, description: string) {
    const agent: AgentInstance = {
      id: uuid(), name, emoji, description, task: "", status: "idle",
      log: [], sessionId: `s-${uuid()}`, userId: `u-${uuid()}`,
    };
    setAgents((p) => [...p, agent]);
    setSelectedId(agent.id);
    setShowModal(false);
  }

  function appendLog(id: string, entry: LogEntry) {
    setAgents((p) => p.map((a) => a.id === id ? { ...a, log: [...a.log, entry] } : a));
  }

  async function runTask() {
    if (!selected || !taskInput.trim() || selected.status === "working") return;
    const task = taskInput.trim();
    const agentId = selected.id;
    setTaskInput("");

    setAgents((p) => p.map((a) =>
      a.id === agentId
        ? { ...a, task, status: "working", log: [{ time: now(), type: "info", content: `▶ ${task}` }] }
        : a
    ));

    const appName = config.deployTarget === "desktop" ? "desktop_agent" : "online_agent";
    try {
      await runAgentTask({
        appName, userId: selected.userId, sessionId: selected.sessionId, task,
        onEvent: (ev) => {
          if (!ev.content?.parts) return;
          for (const part of ev.content.parts) {
            if (part.functionCall)
              appendLog(agentId, { time: now(), type: "tool", content: `🔧 ${part.functionCall.name}` });
            if (part.functionResponse)
              appendLog(agentId, { time: now(), type: "tool", content: `↩ ${part.functionResponse.name}` });
            if (part.text)
              appendLog(agentId, { time: now(), type: "text", content: part.text });
          }
        },
      });
      setAgents((p) => p.map((a) => a.id === agentId ? { ...a, status: "done" } : a));
    } catch (err) {
      appendLog(agentId, { time: now(), type: "error", content: err instanceof Error ? err.message : String(err) });
      setAgents((p) => p.map((a) => a.id === agentId ? { ...a, status: "error" } : a));
    }
  }

  const deployLabel = DEPLOY_TARGETS.find((t) => t.id === config.deployTarget)?.label ?? "Online";

  return (
    <div className="pa-page">
      <div className="pa-wrap">
        <div className="pa-header">
          <div className="pa-logo-box"><PaLogo /></div>
          <div>
            <p className="pa-eyebrow">Command Center</p>
            <h1 className="pa-main-title">Agent Roster</h1>
          </div>
          <div className="pa-header-actions">
            {(showDemoBadge() || isHostedDemo()) && <span className="pa-badge">Demo</span>}
            <span className={`pa-badge ${adkStatus === "ok" ? "ok" : adkStatus === "error" ? "err" : ""}`}>
              {adkStatus === "ok" ? "ADK Online" : adkStatus === "error" ? "ADK Offline" : "..."}
            </span>
            <span className="pa-badge">{deployLabel}</span>
            <button className="pa-btn-ghost" onClick={() => setShowModal(true)}>+ Recruit</button>
            <button className="pa-btn-ghost" onClick={onReset}>← Exit</button>
          </div>
        </div>

        {agents.length > 0 && (
          <PetArena agents={agents} selectedId={selectedId} onSelect={setSelectedId} />
        )}

        <div className="pa-body-inner">
          <div className="pa-sidebar">
            <div className="pa-sidebar-header">
              <span>Pet Squad</span>
              <span className="pa-sidebar-arrows">{">>>"}</span>
            </div>
            {filtered.length === 0 && (
              <p style={{ fontSize: 11, color: "#3a6aaa", padding: 8 }}>No agents</p>
            )}
            {filtered.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`pa-agent-item ${selectedId === a.id ? "active" : ""} ${a.status === "working" ? "working" : ""}`}
                onClick={() => setSelectedId(a.id)}
              >
                <div className="pa-agent-dot">{a.emoji}</div>
                <span>{a.name}</span>
              </button>
            ))}
          </div>

          <div className="pa-right">
            <div className="pa-tabs-row">
              {(["all", "idle", "working", "done", "error"] as FilterTab[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`pa-tab ${filter === t ? "active" : ""}`}
                  onClick={() => setFilter(t)}
                >
                  {t === "all" ? "All" : statusLabel(t)}
                </button>
              ))}
            </div>

            {!selected ? (
              <div className="pa-events">
                <div className="pa-event-card" style={{ padding: 24, justifyContent: "center" }}>
                  <p style={{ color: "#5a8ab0", fontSize: 13, textAlign: "center" }}>
                    No agents yet — click <strong style={{ color: "#4ab3e0" }}>+ Recruit</strong> or spin on the home screen.
                  </p>
                </div>
              </div>
            ) : (
              <div className="pa-events">
                {/* Bio card */}
                <div className="pa-event-card">
                  <div className="pa-event-num">
                    <span>NO.</span>
                    {String(agents.indexOf(selected) + 1).padStart(2, "0")}
                  </div>
                  <div className="pa-event-img">{selected.emoji}</div>
                  <div className="pa-event-info">
                    <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 2 }}>
                      <p className="pa-char-name">{selected.name}</p>
                      <span className="pa-char-title">{statusLabel(selected.status)}</span>
                    </div>
                    <div className="pa-char-tags">
                      <span className="pa-char-tag pa-tag-path">{selected.description || "General Agent"}</span>
                      <span className="pa-char-tag" style={{ color: "#4ab3e0", border: "1px solid #4ab3e044", background: "#4ab3e018" }}>
                        {deployLabel}
                      </span>
                    </div>
                    <div className="pa-char-stats">
                      {getAgentStats(selected).map((s) => (
                        <div key={s.l} className="pa-stat-item">
                          <span className="pa-stat-label">{s.l}</span>
                          <div className="pa-stat-bar-wrap">
                            <div className="pa-stat-bar">
                              <div className="pa-stat-bar-fill" style={{ width: `${s.v}%`, background: s.c }} />
                            </div>
                            <span className="pa-stat-val">{s.v}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="pa-char-desc">
                      {selected.task
                        ? `Current mission: ${selected.task}`
                        : `${selected.name} is on standby. Assign a task below to deploy.`}
                    </p>
                  </div>
                  <button
                    className="pa-event-btn"
                    onClick={() => setAgents((p) => p.filter((a) => a.id !== selected.id))}
                  >
                    Dismiss
                  </button>
                </div>

                {/* Task card */}
                <div className="pa-event-card">
                  <div className="pa-event-num" style={{ fontSize: 11 }}>
                    <span>OPS</span>
                  </div>
                  <div className="pa-dev-body">
                    <div>
                      <p className="pa-section-label">Deploy Task</p>
                      <div style={{ display: "flex", gap: 8 }}>
                        <input
                          className="pa-task-input"
                          value={taskInput}
                          onChange={(e) => setTaskInput(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && runTask()}
                          disabled={selected.status === "working"}
                          placeholder={selected.status === "working" ? "Agent working..." : "Enter mission objective..."}
                        />
                        <button
                          className="pa-event-btn green"
                          style={{ margin: 0, alignSelf: "stretch" }}
                          onClick={runTask}
                          disabled={selected.status === "working" || !taskInput.trim()}
                        >
                          Go
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="pa-section-label">Activity Traces ({selected.log.length})</p>
                      <div className="pa-trace-pips" style={{ marginBottom: 6 }}>
                        {Array.from({ length: 10 }, (_, i) => (
                          <div key={i} className={`pa-trace-pip ${i < Math.min(10, selected.log.length) ? "on" : "off"}`} />
                        ))}
                        <span style={{ fontSize: 10, color: "#4ab3e0", fontWeight: 700, marginLeft: 4 }}>
                          {selected.log.length}/10
                        </span>
                      </div>
                      {selected.log.length > 0 && (
                        <div className="pa-log-box">
                          {selected.log.map((l, i) => (
                            <div key={i} className={`pa-log-line ${l.type}`}>
                              [{l.time}] {l.content.slice(0, 200)}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <p className="pa-section-label">Mission Progress</p>
                      <div className="pa-prog-track">
                        <div className="pa-prog-fill" style={{ width: `${progressPercent(selected)}%` }} />
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
                        <span style={{ fontSize: 9, color: "#3a6aaa" }}>0%</span>
                        <span style={{ fontSize: 9, color: "#4ab3e0", fontWeight: 700 }}>
                          {progressPercent(selected)}% Complete
                        </span>
                        <span style={{ fontSize: 9, color: "#3a6aaa" }}>100%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <p className="pa-footnote">
          * Agent data reflects live ADK session{demo ? " (demo mode)" : ""}
        </p>
      </div>

      {showModal && <AddAgentModal onAdd={addAgent} onClose={() => setShowModal(false)} />}
    </div>
  );
}

function now() {
  return new Date().toLocaleTimeString();
}
