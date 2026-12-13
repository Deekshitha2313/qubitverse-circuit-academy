import { createFileRoute, Link } from "@tanstack/react-router";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, Award, BookOpenCheck, Flame, GraduationCap, Lock, Target, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorNote, GlassCard, LevelBadge, Loading, Page, ProgressBar, useMounted } from "@/components/kit";
import { chartTooltipStyle } from "@/components/quantum/Results";
import { CHALLENGES } from "@/data/challenges";
import { MODULES } from "@/data/modules";
import { displayNameOf, useAuth, useIsInstructor } from "@/lib/auth";
import { useModuleSettings, useMyActivity, useMyProgress, useMyResults } from "@/lib/progress";
import { activityByDay, computeBadges, currentStreak } from "@/lib/scoring";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Student Dashboard – QubitVerse" },
      { name: "description", content: "Your learning progress, streak, quiz scores, badges and recommended lessons." },
      { property: "og:title", content: "Student Dashboard – QubitVerse" },
      { property: "og:description", content: "Personalised quantum learning progress and analytics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const axis = { fill: "var(--muted-foreground)", fontSize: 11 };

function Dashboard() {
  const { user } = useAuth();
  const instructor = useIsInstructor();
  const progress = useMyProgress();
  const results = useMyResults();
  const activity = useMyActivity();
  const settings = useModuleSettings();
  const mounted = useMounted();

  if (progress.isPending || results.isPending || activity.isPending) return <Page><Loading label="Loading your dashboard…" /></Page>;
  if (progress.isError || results.isError || activity.isError) return <Page><ErrorNote>Your dashboard couldn't be loaded. Please refresh the page.</ErrorNote></Page>;

  const hidden = new Set((settings.data ?? []).filter((s) => !s.published).map((s) => s.module_id));
  const modules = MODULES.filter((m) => !hidden.has(m.id));
  const pct = (id: string) => progress.data.find((p) => p.module_id === id)?.percent ?? 0;
  const overall = modules.length ? Math.round(modules.reduce((s, m) => s + pct(m.id), 0) / modules.length) : 0;
  const completed = modules.filter((m) => pct(m.id) >= 100);
  const now = new Date();
  const stamps = activity.data.map((a) => a.created_at);
  const streak = currentStreak(stamps, now);
  const points = results.data.reduce((s, r) => s + r.score, 0);
  const quizRows = MODULES.map((m) => {
    const p = progress.data.find((x) => x.module_id === m.id);
    return p && p.quiz_score !== null && p.quiz_total ? { name: m.title, score: Math.round((100 * p.quiz_score) / p.quiz_total) } : null;
  }).filter((r) => r !== null);
  const badges = computeBadges(progress.data, results.data, streak, MODULES.length);
  const recommended = modules.filter((m) => pct(m.id) < 100).slice(0, 3);
  const solved = results.data.filter((r) => r.score > 0).length;

  const stats = [
    { icon: Target, label: "Overall progress", value: `${overall}%` },
    { icon: BookOpenCheck, label: "Completed modules", value: `${completed.length} / ${modules.length}` },
    { icon: Flame, label: "Current streak", value: `${streak} day${streak === 1 ? "" : "s"}` },
    { icon: Trophy, label: "Challenge points", value: `${points}` },
  ];

  return (
    <Page>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan">Student dashboard</p>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
            Welcome back, <span className="text-gradient">{displayNameOf(user)}</span>
          </h1>
          <p className="mt-2 text-muted-foreground">
            {overall === 0 ? "Start your first module to begin tracking progress." : `You're ${overall}% of the way through the course.`}
          </p>
        </div>
        {instructor.data && (
          <Button asChild variant="glass">
            <Link to="/instructor"><GraduationCap /> Instructor dashboard</Link>
          </Button>
        )}
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="rounded-2xl bg-gradient-primary p-px shadow-glow">
            <div className="flex h-full items-center gap-4 rounded-[calc(var(--radius)+7px)] bg-midnight p-5">
              <s.icon className="size-7 shrink-0 text-cyan" aria-hidden="true" />
              <div>
                <p className="text-xs text-muted-foreground">{s.label}</p>
                <p className="font-display text-2xl font-bold">{s.value}</p>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <GlassCard className="lg:col-span-2">
          <h2 className="mb-5 text-lg font-semibold">Learning progress</h2>
          <ul className="flex flex-col gap-4">
            {modules.map((m) => (
              <li key={m.id}>
                <div className="mb-1.5 grid grid-cols-[minmax(0,1fr)_auto] gap-3 text-sm">
                  <Link to="/learn/$moduleId" params={{ moduleId: m.id }} className="truncate hover:text-cyan">{m.title}</Link>
                  <span className="font-mono text-xs text-muted-foreground">{pct(m.id)}%</span>
                </div>
                <ProgressBar value={pct(m.id)} label={`${m.title} progress`} />
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard>
          <h2 className="mb-4 text-lg font-semibold">Recommended lessons</h2>
          {recommended.length === 0 ? (
            <p className="text-sm text-muted-foreground">You've completed every module. Try the challenges next.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {recommended.map((m) => (
                <li key={m.id}>
                  <Link to="/learn/$moduleId" params={{ moduleId: m.id }} className="block rounded-xl border border-border bg-secondary/40 p-4 transition-colors hover:border-cyan/60">
                    <span className="mb-2 flex items-center justify-between gap-2">
                      <LevelBadge level={m.level} />
                      <ArrowRight className="size-4 text-cyan" />
                    </span>
                    <span className="block text-sm font-medium">{m.title}</span>
                    <span className="block text-xs text-muted-foreground">{pct(m.id) > 0 ? `Continue from ${pct(m.id)}%` : `${m.minutes} min`}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <GlassCard className="min-w-0 lg:col-span-2">
          <h2 className="text-lg font-semibold">Learning analytics</h2>
          <p className="mb-4 text-sm text-muted-foreground">Your activity over the last 14 days.</p>
          <div className="h-56" role="img" aria-label="Activity per day, last 14 days">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={activityByDay(stamps, now, 14)} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
                  <defs>
                    <linearGradient id="act" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--cyan)" stopOpacity={0.6} />
                      <stop offset="100%" stopColor="var(--cyan)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="day" tick={axis} stroke="var(--border)" />
                  <YAxis tick={axis} stroke="var(--border)" allowDecimals={false} />
                  <Tooltip contentStyle={chartTooltipStyle} formatter={(v) => [String(v), "Activities"]} />
                  <Area type="monotone" dataKey="count" stroke="var(--cyan)" strokeWidth={2} fill="url(#act)" isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>

        <GlassCard className="min-w-0">
          <h2 className="text-lg font-semibold">Quiz scores</h2>
          <p className="mb-4 text-sm text-muted-foreground">{solved} of {CHALLENGES.length} challenges solved.</p>
          {quizRows.length === 0 ? (
            <p className="text-sm text-muted-foreground">Take a module quiz to see your scores here.</p>
          ) : (
            <div className="h-56" role="img" aria-label="Quiz score per module">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={quizRows} layout="vertical" margin={{ top: 0, right: 12, bottom: 0, left: 0 }}>
                    <XAxis type="number" domain={[0, 100]} tick={axis} stroke="var(--border)" unit="%" />
                    <YAxis type="category" dataKey="name" width={110} tick={{ ...axis, fontSize: 10 }} stroke="var(--border)" />
                    <Tooltip cursor={{ fill: "var(--accent)", fillOpacity: 0.4 }} contentStyle={chartTooltipStyle} formatter={(v) => [`${String(v)}%`, "Score"]} />
                    <Bar dataKey="score" fill="var(--purple)" radius={[0, 6, 6, 0]} maxBarSize={18} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </GlassCard>

        <GlassCard className="lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">Earned badges</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {badges.map((b) => (
              <li key={b.id} className={`flex items-start gap-3 rounded-xl border border-border p-3 ${b.earned ? "bg-secondary/40" : "opacity-50"}`}>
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
          <h2 className="mb-4 text-lg font-semibold">Recent activities</h2>
          {activity.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing yet. Open a module or solve a challenge.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {activity.data.slice(0, 7).map((a) => (
                <li key={a.id} className="border-l-2 border-cyan/50 pl-3 text-sm">
                  <span className="block">{a.label}</span>
                  <time dateTime={a.created_at} className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</time>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>
      </div>
    </Page>
  );
}
