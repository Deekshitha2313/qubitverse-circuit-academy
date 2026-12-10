import type { Difficulty } from "@/components/kit";

export const POINTS: Record<Difficulty, number> = { Beginner: 10, Intermediate: 20, Advanced: 30 };

/** Module progress: 20% for each of the three lesson sections opened, 40% scaled by the quiz score. */
export function modulePercent(sectionsOpened: number, quizScore: number | null, quizTotal: number): number {
  const sections = Math.max(0, Math.min(3, sectionsOpened)) * 20;
  const quiz = quizScore === null || quizTotal <= 0 ? 0 : (40 * Math.max(0, Math.min(quizTotal, quizScore))) / quizTotal;
  return Math.round(sections + quiz);
}

/** Code answers are compared ignoring spaces, case and a trailing semicolon. */
export function codeMatches(input: string, accepted: readonly string[]): boolean {
  const norm = (s: string) => s.replace(/\s+/g, "").replace(/;$/, "").toLowerCase();
  const v = norm(input);
  return v.length > 0 && accepted.some((a) => norm(a) === v);
}

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Consecutive days with activity, counting back from today (or yesterday if today has none yet). */
export function currentStreak(timestamps: readonly string[], now: Date): number {
  const days = new Set(timestamps.map((t) => dayKey(new Date(t))));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Activity counts for the last `n` days, oldest first. */
export function activityByDay(timestamps: readonly string[], now: Date, n: number): { day: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const t of timestamps) {
    const k = dayKey(new Date(t));
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (n - 1 - i));
    return { day: `${d.getDate()}/${d.getMonth() + 1}`, count: counts.get(dayKey(d)) ?? 0 };
  });
}

export interface ProgressRow {
  module_id: string;
  percent: number;
  quiz_score: number | null;
  quiz_total: number | null;
}
export interface ResultRow {
  challenge_id: string;
  category: string;
  score: number;
  max_score: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  earned: boolean;
}

export function computeBadges(progress: readonly ProgressRow[], results: readonly ResultRow[], streak: number, moduleCount: number): Badge[] {
  const completed = progress.filter((p) => p.percent >= 100).length;
  const solved = (cat: string) => results.some((r) => r.category === cat && r.score > 0);
  return [
    { id: "first-steps", name: "First Steps", description: "Complete your first module.", earned: completed >= 1 },
    { id: "quiz-ace", name: "Quiz Ace", description: "Score 100% on a module quiz.", earned: progress.some((p) => p.quiz_total !== null && p.quiz_total > 0 && p.quiz_score === p.quiz_total) },
    { id: "gate-spotter", name: "Gate Spotter", description: "Solve a gate identification challenge.", earned: solved("gate") },
    { id: "circuit-architect", name: "Circuit Architect", description: "Solve a circuit-building challenge.", earned: solved("circuit") },
    { id: "code-whisperer", name: "Code Whisperer", description: "Solve a code challenge.", earned: solved("code") },
    { id: "on-a-roll", name: "On a Roll", description: "Learn three days in a row.", earned: streak >= 3 },
    { id: "quantum-scholar", name: "Quantum Scholar", description: "Complete every learning module.", earned: moduleCount > 0 && completed >= moduleCount },
  ];
}
