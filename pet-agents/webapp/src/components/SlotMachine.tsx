"use client";
import { useState, useCallback } from "react";
import { spinAgents, type SpunAgent } from "@/lib/spinAgents";
import { EMOJI_OPTIONS } from "@/types";

const SYMBOL_H = 88;
const VISIBLE = 1;
const STRIP_LEN = 18;

interface Props {
  onComplete: (agents: SpunAgent[]) => void;
}

function buildStrip(finalEmoji: string): string[] {
  const strip: string[] = [];
  for (let i = 0; i < STRIP_LEN - 1; i++) {
    strip.push(EMOJI_OPTIONS[Math.floor(Math.random() * EMOJI_OPTIONS.length)]);
  }
  strip.push(finalEmoji);
  return strip;
}

export default function SlotMachine({ onComplete }: Props) {
  const [spinning, setSpinning] = useState(false);
  const [leverPulled, setLeverPulled] = useState(false);
  const [strips, setStrips] = useState<string[][]>([
    ["❓"], ["❓"], ["❓"],
  ]);
  const [agents, setAgents] = useState<SpunAgent[] | null>(null);
  const [won, setWon] = useState(false);
  const [spinKey, setSpinKey] = useState(0);

  const spin = useCallback(() => {
    if (spinning) return;

    const result = spinAgents(3);
    const newStrips = result.map((a) => buildStrip(a.emoji));

    setSpinning(true);
    setWon(false);
    setAgents(null);
    setLeverPulled(true);
    setStrips(newStrips);
    setSpinKey((k) => k + 1);

    setTimeout(() => setLeverPulled(false), 600);

    const maxDelay = 3200;
    setTimeout(() => {
      setSpinning(false);
      setAgents(result);
      setWon(true);
      setTimeout(() => onComplete(result), 1800);
    }, maxDelay);
  }, [spinning, onComplete]);

  const durations = [2.0, 2.45, 2.9];

  return (
    <div className={`slot-machine ${won ? "slot-machine-win" : ""} ${spinning ? "slot-machine-active" : ""}`}>
      {/* Marquee */}
      <div className="slot-marquee">
        <div className="slot-marquee-lights" aria-hidden>
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i} className="slot-bulb" style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
        <span className="slot-marquee-text">★ AGENT JACKPOT ★</span>
      </div>

      {/* Cabinet body */}
      <div className="slot-cabinet">
        <div className="slot-display">
          {/* Payline arrows */}
          <div className="slot-payline-arrow slot-payline-left">▶</div>
          <div className="slot-payline-arrow slot-payline-right">◀</div>

          {/* Reels window */}
          <div className="slot-window">
            <div className="slot-payline" />
            <div className="slot-reels">
              {[0, 1, 2].map((i) => (
                <div key={`${spinKey}-${i}`} className="slot-reel-col">
                  <div className="slot-reel-mask">
                    <div
                      className={spinning ? "slot-reel-strip slot-reel-spinning" : "slot-reel-strip"}
                      style={{
                        ["--reel-end" as string]: `-${(strips[i].length - VISIBLE) * SYMBOL_H}px`,
                        ["--reel-duration" as string]: `${durations[i]}s`,
                        ["--reel-delay" as string]: `${i * 0.08}s`,
                      }}
                    >
                      {(spinning || strips[i].length > 1 ? strips[i] : ["❓"]).map((sym, j) => (
                        <div key={j} className="slot-symbol">
                          <span>{sym}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="slot-glass" aria-hidden />
          </div>

          {/* Result names */}
          {agents && !spinning && (
            <div className="slot-names slide-in">
              {agents.map((a) => (
                <span key={a.name} className="slot-name-tag">{a.emoji} {a.name}</span>
              ))}
            </div>
          )}
        </div>

        {/* Lever */}
        <button
          type="button"
          className={`slot-lever ${leverPulled ? "slot-lever-pulled" : ""}`}
          onClick={spin}
          disabled={spinning}
          aria-label="Pull lever to spin"
        >
          <div className="slot-lever-arm" />
          <div className="slot-lever-knob" />
        </button>
      </div>

      {/* Spin button (for mobile / accessibility) */}
      <button
        type="button"
        className="slot-spin-btn"
        onClick={spin}
        disabled={spinning}
      >
        {spinning ? (
          <span className="slot-spin-btn-inner">
            <span className="slot-spinner" />
            Spinning...
          </span>
        ) : won ? (
          "🎉 Squad Ready!"
        ) : (
          "🎰 SPIN"
        )}
      </button>

      <p className="slot-hint">Pull the lever or hit SPIN to summon agents</p>
    </div>
  );
}
