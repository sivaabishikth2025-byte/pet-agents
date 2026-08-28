"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import type { AgentInstance } from "@/types";

interface Props {
  agents: AgentInstance[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

interface Body { id: string; x: number; y: number; vx: number; vy: number; }

export default function PetArena({ agents, selectedId, onSelect }: Props) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const bodiesRef = useRef<Map<string, Body>>(new Map());
  const [, tick] = useState(0);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const sync = useCallback(() => {
    const map = bodiesRef.current;
    const el = arenaRef.current;
    const w = el?.clientWidth ?? 600;
    const h = el?.clientHeight ?? 200;
    for (const a of agents) {
      if (!map.has(a.id)) {
        map.set(a.id, {
          id: a.id,
          x: 40 + Math.random() * (w - 80),
          y: 40 + Math.random() * (h - 80),
          vx: (Math.random() > 0.5 ? 1 : -1) * (0.5 + Math.random()),
          vy: (Math.random() > 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.8),
        });
      }
    }
    for (const id of Array.from(map.keys())) {
      if (!agents.find((a) => a.id === id)) map.delete(id);
    }
  }, [agents]);

  useEffect(() => { sync(); }, [sync]);

  useEffect(() => {
    let raf = 0;
    const step = () => {
      const el = arenaRef.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      const pad = 28;
      for (const b of Array.from(bodiesRef.current.values())) {
        const ag = agents.find((a) => a.id === b.id);
        const spd = ag?.status === "working" ? 0.4 : 1;
        b.x += b.vx * spd;
        b.y += b.vy * spd;
        if (b.x < pad) { b.x = pad; b.vx = Math.abs(b.vx); }
        if (b.x > w - pad) { b.x = w - pad; b.vx = -Math.abs(b.vx); }
        if (b.y < pad) { b.y = pad; b.vy = Math.abs(b.vy); }
        if (b.y > h - pad) { b.y = h - pad; b.vy = -Math.abs(b.vy); }
      }
      tick((n) => n + 1);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [agents]);

  if (!agents.length) return null;

  return (
    <div className="pa-arena" ref={arenaRef}>
      <span className="pa-arena-label">Live Arena — hover for task</span>
      {agents.map((agent) => {
        const b = bodiesRef.current.get(agent.id);
        if (!b) return null;
        const hovered = hoveredId === agent.id;
        return (
          <button
            key={agent.id}
            type="button"
            className="pa-sprite"
            style={{
              left: b.x,
              top: b.y,
              transform: "translate(-50%, -50%)",
              outline: selectedId === agent.id ? "2px solid #00d4a0" : undefined,
              outlineOffset: 4,
              borderRadius: "50%",
            }}
            onMouseEnter={() => setHoveredId(agent.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => onSelect(agent.id)}
          >
            <span className="pa-sprite-emoji" style={agent.status === "working" ? { animation: "pet-working 0.5s infinite" } : undefined}>
              {agent.emoji}
            </span>
            {hovered && (
              <div className="pa-sprite-tip">
                <strong style={{ color: "#e8f4ff" }}>{agent.name}</strong>
                <br />
                {agent.task || "No task assigned"}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
