import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BookOpenCheck, ShieldAlert, Target, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ErrorNote, GlassCard, LevelBadge, Loading, Page, ProgressBar, useMounted } from "@/components/kit";
import { chartTooltipStyle } from "@/components/quantum/Results";
import { CATEGORY_LABEL, type ChallengeCategory } from "@/data/challenges";
import { MODULES } from "@/data/modules";
import { supabase } from "@/integrations/supabase/client";
import { useIsInstructor } from "@/lib/auth";
import { useModuleSettings } from "@/lib/progress";

export const Route = createFileRoute("/_authenticated/instructor")({
  head: () => ({
    meta: [
      { title: "Instructor Dashboard – QubitVerse" },
      { name: "description", content: "Student progress, module completion, assessment performance and module management." },
      { property: "og:title", content: "Instructor Dashboard – QubitVerse" },
      { property: "og:description", content: "Monitor students and manage modules." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: InstructorGate,
});

function InstructorGate() {
  const role = useIsInstructor();
  if (role.isPending) return <Page><Loading /></Page>;
  if (role.isError) return <Page><ErrorNote>Your access couldn't be checked. Please refresh the page.</ErrorNote></Page>;
  if (!role.data) {
    return (
      <Page className="max-w-xl text-center">
        <ShieldAlert className="mx-auto size-12 text-lavender" aria-hidden="true" />
        <h1 className="mt-4 text-3xl font-bold">Instructors only</h1>
        <p className="mt-3 text-muted-foreground">This area is for instructor accounts. Your account is a student account.</p>
        <Button asChild variant="neon" className="mt-6"><Link to="/dashboard">Go to my dashboard</Link></Button>
      </Page>
    );
  }
  return <Instructor />;
}

const axis = { fill: "var(--muted-foreground)", fontSize: 11 };
const CATS: readonly ChallengeCategory[] = ["quiz", "gate", "circuit", "code"];

// The database only returns other people's rows to instructor accounts.
function useClassData() {
  return useQuery({
    queryKey: ["instructor", "class"],
    queryFn: async () => {
      const [profiles, progress, results, activity] = await Promise.all([
        supabase.from("profiles").select("id, display_name, created_at").order("created_at").limit(1000),
        supabase.from("module_progress").select("user_id, module_id, percent, quiz_score, quiz_total").limit(10000),
        supabase.from("challenge_results").select("user_id, category, score, max_score").limit(10000),
        supabase.from("activity_log").select("id, user_id, label, created_at").order("created_at", { ascending: false }).limit(1000),
      ]);
      const err = profiles.error ?? progress.error ?? results.error ?? activity.error;
      if (err) throw err;
      return { profiles: profiles.data ?? [], progress: progress.data ?? [], results: results.data ?? [], activity: activity.data ?? [] };
    },
  });
}

function Instructor() {
  const cls = useClassData();
  const settings = useModuleSettings();
  const qc = useQueryClient();
  const mounted = useMounted();
  const toggle = useMutation({
    mutationFn: async (input: { moduleId: string; published: boolean }) => {
      const { error } = await supabase.from("module_settings").upsert({ module_id: input.moduleId, published: input.published, updated_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["module-settings"] }),
    onError: () => toast.error("The module setting couldn't be saved."),
  });

  if (cls.isPending) return <Page><Loading label="Loading class data…" /></Page>;
  if (cls.isError) return <Page><ErrorNote>Class data couldn't be loaded. Please refresh the page.</ErrorNote></Page>;
  const { profiles, progress, results, activity } = cls.data;
  const nameOf = (id: string) => profiles.find((p) => p.id === id)?.display_name ?? "Learner";
  const n = profiles.length;
  const avgCompletion = n ? Math.round(progress.reduce((s, p) => s + p.percent, 0) / (n * MODULES.length)) : 0;
  const weekAgo = Date.now() - 7 * 86400000;
  const activeWeek = new Set(activity.filter((a) => new Date(a.created_at).getTime() >= weekAgo).map((a) => a.user_id)).size;
  const quizzes = progress.filter((p) => p.quiz_score !== null && p.quiz_total);
  const avgQuiz = quizzes.length ? Math.round(quizzes.reduce((s, p) => s + (100 * (p.quiz_score ?? 0)) / (p.quiz_total ?? 1), 0) / quizzes.length) : null;

  const moduleRows = MODULES.map((m, i) => {
    const rows = progress.filter((p) => p.module_id === m.id);
    return { name: `M${i + 1}`, title: m.title, started: rows.length, completed: rows.filter((p) => p.percent >= 100).length };
  });
  const catRows = CATS.map((c) => {
    const rows = results.filter((r) => r.category === c);
    return { name: CATEGORY_LABEL[c], attempts: rows.length, rate: rows.length ? Math.round((100 * rows.filter((r) => r.score > 0).length) / rows.length) : 0 };
  });
  const students = profiles.map((p) => {
    const mine = progress.filter((x) => x.user_id === p.id);
    const last = activity.find((a) => a.user_id === p.id);
    return {
      id: p.id,
      name: p.display_name,
      avg: Math.round(mine.reduce((s, x) => s + x.percent, 0) / MODULES.length),
      completed: mine.filter((x) => x.percent >= 100).length,
      points: results.filter((r) => r.user_id === p.id).reduce((s, r) => s + r.score, 0),
      last: last ? new Date(last.created_at).toLocaleDateString() : "—",
    };
  });
  const published = (id: string) => settings.data?.find((s) => s.module_id === id)?.published ?? true;

  const stats = [
    { icon: Users, label: "Students", value: `${n}` },
    { icon: Target, label: "Average completion", value: `${avgCompletion}%` },
    { icon: Activity, label: "Active this week", value: `${activeWeek}` },
    { icon: BookOpenCheck, label: "Average quiz score", value: avgQuiz === null ? "—" : `${avgQuiz}%` },
  ];

  return (
    <Page>
      <header className="mb-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan">Instructor dashboard</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Class overview</h1>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="glass flex items-center gap-4 rounded-2xl p-5">
            <s.icon className="size-7 shrink-0 text-cyan" aria-hidden="true" />
            <div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="font-display text-2xl font-bold">{s.value}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <GlassCard className="min-w-0">
          <h2 className="text-lg font-semibold">Module completion statistics</h2>
          <p className="mb-4 text-sm text-muted-foreground">Students who started and completed each module.</p>
          <div className="h-60" role="img" aria-label="Started and completed students per module">
            {mounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={moduleRows} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" tick={axis} stroke="var(--border)" />
                  <YAxis tick={axis} stroke="var(--border)" allowDecimals={false} />
                  <Tooltip cursor={{ fill: "var(--accent)", fillOpacity: 0.4 }} contentStyle={chartTooltipStyle} labelFormatter={(l) => moduleRows.find((r) => r.name === l)?.title ?? String(l)} />
                  <Bar dataKey="started" name="Started" fill="var(--quantum)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="completed" name="Completed" fill="var(--cyan)" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </GlassCard>

        <GlassCard className="min-w-0">
          <h2 className="text-lg font-semibold">Assessment performance</h2>
          <p className="mb-4 text-sm text-muted-foreground">Share of attempted challenges solved, by type.</p>
          <ul className="flex flex-col gap-4">
            {catRows.map((c) => (
              <li key={c.name}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span>{c.name}</span>
                  <span className="font-mono text-xs text-muted-foreground">{c.attempts ? `${c.rate}% of ${c.attempts}` : "No attempts"}</span>
                </div>
                <ProgressBar value={c.rate} label={`${c.name} success rate`} />
              </li>
            ))}
          </ul>
        </GlassCard>

        <GlassCard className="min-w-0 lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold">Student progress overview</h2>
          {students.length === 0 ? (
            <p className="text-sm text-muted-foreground">No students have signed up yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[38rem] text-left text-sm">
                <thead className="text-xs uppercase tracking-wider text-lavender">
                  <tr className="border-b border-border">
                    <th scope="col" className="px-3 py-2.5">Student</th>
                    <th scope="col" className="px-3 py-2.5">Course progress</th>
                    <th scope="col" className="px-3 py-2.5">Modules done</th>
                    <th scope="col" className="px-3 py-2.5">Challenge points</th>
                    <th scope="col" className="px-3 py-2.5">Last active</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-b border-border last:border-0 hover:bg-purple/10">
                      <th scope="row" className="px-3 py-2.5 font-medium">{s.name}</th>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-3">
                          <div className="w-28"><ProgressBar value={s.avg} label={`${s.name} course progress`} /></div>
                          <span className="font-mono text-xs text-muted-foreground">{s.avg}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono">{s.completed} / {MODULES.length}</td>
                      <td className="px-3 py-2.5 font-mono">{s.points}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">{s.last}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="mb-4 text-lg font-semibold">Student activity</h2>
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <ul className="flex max-h-96 flex-col gap-3 overflow-y-auto pr-1">
              {activity.slice(0, 25).map((a) => (
                <li key={a.id} className="border-l-2 border-cyan/50 pl-3 text-sm">
                  <span className="block"><span className="font-medium text-cyan">{nameOf(a.user_id)}</span> · {a.label}</span>
                  <time dateTime={a.created_at} className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()}</time>
                </li>
              ))}
            </ul>
          )}
        </GlassCard>

        <GlassCard>
          <h2 className="text-lg font-semibold">Course and module management</h2>
          <p className="mb-4 text-sm text-muted-foreground">Unpublished modules are hidden from the students' module list.</p>
          <ul className="flex flex-col gap-3">
            {MODULES.map((m) => (
              <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border border-border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{m.title}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <LevelBadge level={m.level} /> {m.minutes} min · {m.quiz.length} quiz questions
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  {published(m.id) ? "Published" : "Hidden"}
                  <Switch
                    aria-label={`Publish ${m.title}`}
                    checked={published(m.id)}
                    disabled={toggle.isPending}
                    onCheckedChange={(v) => toggle.mutate({ moduleId: m.id, published: v })}
                  />
                </label>
              </li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </Page>
  );
}
