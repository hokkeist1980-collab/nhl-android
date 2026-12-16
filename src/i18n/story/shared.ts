import type { SkaterLine } from "../../lib/nhl";

export function topSkater(lines: SkaterLine[]): SkaterLine | undefined {
  return [...lines].sort((a, b) => b.points - a.points || b.goals - a.goals || b.sog - a.sog)[0];
}

export function sum(lines: SkaterLine[], key: keyof SkaterLine): number {
  return lines.reduce((s, p) => s + (Number(p[key]) || 0), 0);
}
