import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, CheckCircle2, Lock, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CodeBlock, ErrorNote, GlassCard, LevelBadge, Loading, Page, PageHeader, Pill, type Difficulty } from "@/components/kit";
import { ChoiceQuestion } from "@/components/Quiz";
import { CircuitEditor } from "@/components/quantum/CircuitEditor";
import { CATEGORY_LABEL, CHALLENGES, type Challenge, type ChallengeCategory } from "@/data/challenges";
import { MODULES } from "@/data/modules";
import { useAuth } from "@/lib/auth";
import { useLeaderboard, useMyActivity, useMyProgress, useMyResults, useSaveResult } from "@/lib/progress";
import { emptyCircuit, sameState, simulate } from "@/lib/quantum/sim";
import { codeMatches, computeBadges, currentStreak, POINTS } from "@/lib/scoring";

const CATEGORIES: readonly ChallengeCategory[] = ["quiz", "gate", "circuit", "code"];
const LEVELS: readonly (Difficulty | "All")[] = ["All", "Beginner", "Intermediate", "Advanced"];

export const Route = createFileRoute("/challenges")({
  validateSearch: (s: Record<string, unknown>): { type?: string; level?: string } => {
    const out: { type?: string; level?: string } = {};
    const t = s["type"];
    const l = s["level"];
    if (typeof t === "string") out.type = t;
    if (typeof l === "string") out.level = l;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Assessments and Coding Challenges – QubitVerse" },
      { name: "description", content: "Quantum quizzes, gate identification, circuit-building puzzles and code challenges with instant feedback, scores, badges and a leaderboard." },
      { property: "og:title", content: "Assessments and Coding Challenges – QubitVerse" },
      { property: "og:description", content: "Test your quantum skills and earn badges." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Challenges,
});

type Outcome = "correct" | "wrong";

function ChallengeCard({ ch, solved, onResult }: { ch: Challenge; solved: boolean; onResult: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const [circuit, setCircuit] = useState(() => emptyCircuit(ch.category === "circuit" ? ch.qubits : 1));
  const [code, setCode] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const report = (ok: boolean) => {
    setOutcome(ok ? "correct" : "wrong");
    onResult(ok);
  };

  return (
    <GlassCard className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Pill>{CATEGORY_LABEL[ch.category]}</Pill>
        <LevelBadge level={ch.level} />
        <Pill className="border-cyan/40 text-cyan">{POINTS[ch.level]} pts</Pill>
        {solved && (
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-success">
            <CheckCircle2 className="size-4" /> Solved
          </span>
        )}
      </div>
      <h3 className="mb-3 text-lg font-semibold">{ch.title}</h3>

      {(ch.category === "quiz" || ch.category === "gate") && (
        <ChoiceQuestion
          question={{ q: ch.prompt, options: ch.options, answer: ch.answer, why: ch.explain, ...(ch.figure ? { figure: ch.figure } : {}) }}
          picked={picked}
          onPick={(i) => {
            setPicked(i);
            report(i === ch.answer);
          }}
        />
      )}

      {ch.category === "circuit" && (
        <>
          <p className="mb-4 text-muted-foreground">{ch.prompt}</p>
          <CircuitEditor circuit={circuit} onChange={setCircuit} />
          <Button variant="neon" className="mt-4" onClick={() => report(sameState(simulate(circuit), simulate(ch.target)))}>
            Check circuit
          </Button>
        </>
      )}

      {ch.category === "code" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            report(codeMatches(code, ch.accepted));
          }}
        >
          <p className="mb-4 text-muted-foreground">{ch.prompt}</p>
          <CodeBlock code={ch.before} />
          <Input
            aria-label="Your line of code"
            placeholder="Type the missing line…"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            className="my-2 border-cyan/50 bg-space font-mono"
          />
          <CodeBlock code={ch.after} />
          <Button type="submit" variant="neon" className="mt-4" disabled={!code.trim()}>
            Check answer
          </Button>
        </form>
      )}

      {outcome && ch.category !== "quiz" && ch.category !== "gate" && (
        <p role="status" className="mt-4 rounded-lg bg-secondary/50 p-3 text-sm text-muted-foreground">
          <span className={outcome === "correct" ? "font-semibold text-success" : "font-semibold text-destructive"}>
            {outcome === "correct" ? `Correct! +${POINTS[ch.level]} points. ` : "Not yet — adjust it and check again. "}
          </span>
          {outcome === "correct" && ch.explain}
        </p>
      )}
    </GlassCard>
  );
}

function Challenges() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();
  const results = useMyResults();
  const progress = useMyProgress();
  const activity = useMyActivity();
  const board = useLeaderboard();
  const save = useSaveResult();
  const [session, setSession] = useState<Record<string, boolean>>({});

  const type = CATEGORIES.find((c) => c === search.type) ?? "quiz";
  const level = LEVELS.find((l) => l === search.level) ?? "All";
  const list = CHALLENGES.filter((c) => c.category === type && (level === "All" || c.level === level));
  const savedSolved = new Set((results.data ?? []).filter((r) => r.score > 0).map((r) => r.challenge_id));
  const isSolved = (id: string) => savedSolved.has(id) || session[id] === true;
  const score = CHALLENGES.filter((c) => isSolved(c.id)).reduce((s, c) => s + POINTS[c.level], 0);
  const maxScore = CHALLENGES.reduce((s, c) => s + POINTS[c.level], 0);

  const onResult = (ch: Challenge, ok: boolean) => {
    if (ok) setSession((s) => ({ ...s, [ch.id]: true }));
    if (user) {
      save.mutate(
        { challengeId: ch.id, title: ch.title, category: ch.category, score: ok ? POINTS[ch.level] : 0, maxScore: POINTS[ch.level] },
        { onError: () => toast.error("Your result couldn't be saved. Check your connection and try again.") },
      );
    }
  };

  const streak = currentStreak((activity.data ?? []).map((a) => a.created_at), new Date());
  const sessionResults = CHALLENGES.filter((c) => session[c.id]).map((c) => ({ challenge_id: c.id, category: c.category, score: POINTS[c.level], max_score: POINTS[c.level] }));
  const badges = computeBadges(progress.data ?? [], [...(results.data ?? []), ...sessionResults], streak, MODULES.length);
  const chip = (active: boolean) => `rounded-full border px-3.5 py-1.5 text-sm transition-colors ${active ? "border-cyan bg-cyan/15 text-cyan" : "border-border text-muted-foreground hover:text-foreground"}`;

  return (
    <Page>
      <PageHeader eyebrow="Assessment" title="Challenges and quizzes">
        Instant feedback on every answer. Solve challenges to score points, earn badges and climb the leaderboard.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex min-w-0 flex-col gap-5">
          <div role="group" aria-label="Challenge type" className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} type="button" aria-pressed={type === c} className={chip(type === c)} onClick={() => void navigate({ to: ".", search: (p) => ({ ...p, type: c }), replace: true, resetScroll: false })}>
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Difficulty" className="flex flex-wrap gap-2">
            {LEVELS.map((l) => (
              <button key={l} type="button" aria-pressed={level === l} className={chip(level === l)} onClick={() => void navigate({ to: ".", search: (p) => ({ ...p, level: l }), replace: true, resetScroll: false })}>
                {l}
              </button>
            ))}
          </div>
          {list.length === 0 && <GlassCard className="text-center text-muted-foreground">No challenges at this level yet. Try another difficulty.</GlassCard>}
          {list.map((ch) => (
            <ChallengeCard key={ch.id} ch={ch} solved={isSolved(ch.id)} onResult={(ok) => onResult(ch, ok)} />
          ))}
        </div>

        <aside className="flex flex-col gap-6">
          <GlassCard>
            <h2 className="text-sm font-semibold uppercase tracking-wider text-lavender">Your score</h2>
            <p role="status" className="mt-2 font-display text-4xl font-bold text-gradient">
              {score} <span className="text-base text-muted-foreground">/ {maxScore} pts</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {CHALLENGES.filter((c) => isSolved(c.id)).length} of {CHALLENGES.length} challenges solved
            </p>
            {!user && (
              <p className="mt-3 text-sm text-muted-foreground">
                <Link to="/auth" className="text-cyan hover:underline">Sign in</Link> to save your score.
              </p>
            )}
          </GlassCard>

          <GlassCard>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-lavender">
              <Award className="size-4" /> Badges
            </h2>
            <ul className="flex flex-col gap-3">
              {badges.map((b) => (
                <li key={b.id} className={`flex items-start gap-3 ${b.earned ? "" : "opacity-50"}`}>
                  <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${b.earned ? "bg-gradient-primary shadow-glow" : "bg-secondary"}`}>
                    {b.earned ? <Award className="size-4" /> : <Lock className="size-4" />}
                  </span>
                  <span>
                    <span className="block text-sm font-medium">{b.name}<span className="sr-only">{b.earned ? " (earned)" : " (locked)"}</span></span>
                    <span className="block text-xs text-muted-foreground">{b.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard>
            <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-lavender">
              <Trophy className="size-4" /> Leaderboard
            </h2>
            {!user ? (
              <p className="text-sm text-muted-foreground">
                <Link to="/auth" className="text-cyan hover:underline">Sign in</Link> to see the leaderboard.
              </p>
            ) : board.isPending ? (
              <Loading />
            ) : board.isError ? (
              <ErrorNote>The leaderboard couldn't be loaded.</ErrorNote>
            ) : board.data.length === 0 ? (
              <p className="text-sm text-muted-foreground">No scores yet. Be the first on the board.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {board.data.map((r, i) => (
                  <li key={`${r.display_name}-${i}`} className={`grid grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${r.is_me ? "bg-cyan/15 text-cyan" : ""}`}>
                    <span className="font-mono text-xs text-muted-foreground">{i + 1}</span>
                    <span className="truncate">{r.display_name}{r.is_me && " (you)"}</span>
                    <span className="font-mono">{r.score}</span>
                  </li>
                ))}
              </ol>
            )}
            <p className="mt-3 text-xs text-muted-foreground">Challenge points plus 10 per correct module-quiz answer.</p>
          </GlassCard>
        </aside>
      </div>
    </Page>
  );
}
