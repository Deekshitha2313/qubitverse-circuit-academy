import { useEffect, useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GlassCard, LevelBadge, Page, Pill, ProgressBar } from "@/components/kit";
import { ModuleIcon } from "@/components/ModuleIcon";
import { Quiz } from "@/components/Quiz";
import { CircuitLab } from "@/components/quantum/CircuitLab";
import { MODULES, moduleById, SECTION_IDS, type SectionId } from "@/data/modules";
import { useAuth } from "@/lib/auth";
import { useMyProgress, useSaveProgress } from "@/lib/progress";
import { modulePercent } from "@/lib/scoring";

const TABS = ["theory", "math", "lab", "quiz"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/learn/$moduleId")({
  validateSearch: (s: Record<string, unknown>): { tab?: string } => {
    const t = s["tab"];
    return typeof t === "string" ? { tab: t } : {};
  },
  loader: ({ params }) => {
    const m = moduleById(params.moduleId);
    if (!m) throw notFound();
    return { title: m.title, summary: m.summary };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} – QubitVerse` },
          { name: "description", content: loaderData.summary },
          { property: "og:title", content: `${loaderData.title} – QubitVerse` },
          { property: "og:description", content: loaderData.summary },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: "Module – QubitVerse" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => (
    <Page className="text-center">
      <h1 className="text-3xl font-bold">Module not found</h1>
      <Button asChild variant="neon" className="mt-6">
        <Link to="/learn">Back to modules</Link>
      </Button>
    </Page>
  ),
  errorComponent: () => (
    <Page className="text-center">
      <h1 className="text-3xl font-bold">This module didn't load</h1>
      <Button asChild variant="neon" className="mt-6">
        <Link to="/learn">Back to modules</Link>
      </Button>
    </Page>
  ),
  component: ModulePage,
});

const isSection = (t: string): t is SectionId => (SECTION_IDS as readonly string[]).includes(t);

// Keyed by module so section and quiz state start fresh on "Next module".
function ModulePage() {
  const { moduleId } = Route.useParams();
  return <ModuleContent key={moduleId} moduleId={moduleId} />;
}

function ModuleContent({ moduleId }: { moduleId: string }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { user } = useAuth();
  const saved = useMyProgress();
  const save = useSaveProgress();
  const m = moduleById(moduleId);
  const tab: Tab = TABS.find((t) => t === search.tab) ?? "theory";
  const [opened, setOpened] = useState<Set<SectionId>>(new Set());
  const [quiz, setQuiz] = useState<{ score: number; total: number } | null>(null);

  // Opening a lesson section counts toward progress.
  useEffect(() => {
    if (isSection(tab)) setOpened((prev) => (prev.has(tab) ? prev : new Set(prev).add(tab)));
  }, [tab, moduleId]);

  const total = m?.quiz.length ?? 0;
  const local = modulePercent(opened.size, quiz?.score ?? null, total);
  const percent = Math.max(local, saved.data?.find((p) => p.module_id === moduleId)?.percent ?? 0);
  const title = m?.title ?? "";
  const mutate = save.mutate;

  const quizScore = quiz?.score ?? null;
  const quizTotal = quiz?.total ?? null;

  // Every change in progress is saved; the database keeps the highest values.
  useEffect(() => {
    if (!user || local === 0) return;
    mutate(
      { moduleId, title, percent: local, ...(quizScore !== null && quizTotal !== null ? { quiz: { score: quizScore, total: quizTotal } } : {}) },
      { onError: () => toast.error("Your progress couldn't be saved. Check your connection and try again.") },
    );
  }, [user, local, quizScore, quizTotal, moduleId, title, mutate]);

  if (!m) return null;
  const index = MODULES.indexOf(m);
  const next = MODULES[index + 1];

  const finishQuiz = (score: number, totalQ: number) => setQuiz({ score, total: totalQ });

  return (
    <Page className="max-w-5xl">
      <Link to="/learn" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-cyan">
        <ArrowLeft className="size-4" /> All modules
      </Link>
      <header className="mb-8 flex flex-wrap items-start gap-5">
        <ModuleIcon icon={m.icon} />
        <div className="min-w-0 flex-1 basis-72">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-cyan">Module {index + 1}</p>
          <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{m.title}</h1>
          <p className="mt-3 text-muted-foreground">{m.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <LevelBadge level={m.level} />
            <Pill className="inline-flex items-center gap-1">
              <Clock className="size-3" aria-hidden="true" /> {m.minutes} min
            </Pill>
          </div>
        </div>
        <div className="w-full sm:w-56">
          <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
            <span>Progress</span>
            <span>{percent}%</span>
          </div>
          <ProgressBar value={percent} label="Module progress" />
          {!user && (
            <p className="mt-2 text-xs text-muted-foreground">
              <Link to="/auth" className="text-cyan hover:underline">Sign in</Link> to save it.
            </p>
          )}
        </div>
      </header>

      <Tabs value={tab} onValueChange={(v) => void navigate({ to: ".", search: { tab: v }, replace: true, resetScroll: false })}>
        <TabsList className="flex h-auto flex-wrap justify-start gap-1 bg-secondary/60">
          <TabsTrigger value="theory">Theory</TabsTrigger>
          <TabsTrigger value="math">Mathematics</TabsTrigger>
          <TabsTrigger value="lab">Interactive example</TabsTrigger>
          <TabsTrigger value="quiz">Quiz</TabsTrigger>
        </TabsList>

        <TabsContent value="theory" className="pt-6">
          <div className="flex flex-col gap-5">
            {m.theory.map((t) => (
              <GlassCard key={t.heading}>
                <h2 className="text-xl font-semibold">{t.heading}</h2>
                <p className="mt-3 leading-relaxed text-muted-foreground">{t.body}</p>
              </GlassCard>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="math" className="pt-6">
          <div className="grid gap-5 md:grid-cols-2">
            {m.math.map((f) => (
              <GlassCard key={f.label}>
                <h2 className="text-sm font-semibold uppercase tracking-wider text-lavender">{f.label}</h2>
                <p className="mt-3 overflow-x-auto rounded-xl border border-border bg-space/80 px-4 py-4 text-center font-mono text-base text-cyan">
                  {f.formula}
                </p>
                <p className="mt-3 text-sm text-muted-foreground">{f.note}</p>
              </GlassCard>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="lab" className="pt-6">
          <GlassCard>
            <h2 className="text-xl font-semibold">Try it yourself</h2>
            <p className="mb-5 mt-2 text-muted-foreground">{m.lab.prompt}</p>
            <CircuitLab key={m.id} initial={m.lab.circuit} />
          </GlassCard>
        </TabsContent>

        <TabsContent value="quiz" className="pt-6">
          <GlassCard>
            <h2 className="mb-6 text-xl font-semibold">Check your understanding</h2>
            <Quiz key={m.id} questions={m.quiz} onFinish={finishQuiz} />
          </GlassCard>
        </TabsContent>
      </Tabs>

      <div className="mt-10 flex flex-wrap justify-between gap-3">
        {tab !== "quiz" ? (
          <Button
            variant="neon"
            onClick={() => void navigate({ to: ".", search: { tab: TABS[TABS.indexOf(tab) + 1] ?? "quiz" }, replace: true })}
          >
            Next section <ArrowRight />
          </Button>
        ) : (
          <span />
        )}
        {next && (
          <Button asChild variant="glass">
            <Link to="/learn/$moduleId" params={{ moduleId: next.id }}>
              Next module: {next.title} <ArrowRight />
            </Link>
          </Button>
        )}
      </div>
    </Page>
  );
}
