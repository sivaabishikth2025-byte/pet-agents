import { EMOJI_OPTIONS } from "@/types";

const NAMES = [
  "Mochi", "Zephyr", "Pixel", "Nova", "Bolt", "Maple", "Cosmo", "Tiki",
  "Rusty", "Luna", "Blitz", "Poppy", "Nimbus", "Sage", "Fizz", "Echo",
  "Jinx", "Orbit", "Pebble", "Wisp",
];

const ROLES = [
  "Web researcher", "File organizer", "Code helper", "Task runner",
  "Data fetcher", "Browser bot", "Shell wizard", "API caller",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickUniqueEmojis(count: number): string[] {
  const pool = [...EMOJI_OPTIONS];
  const result: string[] = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    result.push(pool.splice(idx, 1)[0]);
  }
  return result;
}

export interface SpunAgent {
  name: string;
  emoji: string;
  description: string;
}

export function spinAgents(count = 3): SpunAgent[] {
  const emojis = pickUniqueEmojis(count);
  const usedNames = new Set<string>();

  return emojis.map((emoji) => {
    let name = pick(NAMES);
    while (usedNames.has(name)) name = pick(NAMES);
    usedNames.add(name);
    return { name, emoji, description: pick(ROLES) };
  });
}
