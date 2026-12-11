import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard, LevelBadge, Page, PageHeader, Pill, ProgressBar } from "@/components/kit";
import { ModuleIcon } from "@/components/ModuleIcon";
import { MODULES } from "@/data/modules";
import { useAuth } from "@/lib/auth";
import { useModuleSettings, useMyProgress } from "@/lib/progress";

export const Route = createFileRoute("/learn/")({
  head: () => ({
    meta: [
      { title: "Learn Quantum Computing – QubitVerse" },
      { name: "description", content: "Eight interactive modules from qubits and superposition to quantum algorithms, each with theory, maths, a live lab and a quiz." },
      { property: "og:title", content: "Learn Quantum Computing – QubitVerse" },
      { property: "og:description", content: "Interactive quantum computing modules with labs and quizzes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Learn,
});

function Learn() {
  const { user } = useAuth();
  const progress = useMyProgress();
  const settings = useModuleSettings();
  const hidden = new Set((settings.data ?? []).filter((s) => !s.published).map((s) => s.module_id));
  const percentOf = (id: string) => progress.data?.find((p) => p.module_id === id)?.percent ?? 0;
  const modules = MODULES.filter((m) => !hidden.has(m.id));

  return (
    <Page>
      <PageHeader eyebrow="Learn Quantum" title="Learning Modules">
        Work through the modules in order or jump to what you need. Each one has theory, the maths behind it, a live
        circuit lab and a quiz.
        {!user && (
          <span className="mt-2 block text-sm">
            <Link to="/auth" className="text-cyan hover:underline">Sign in</Link> to save your progress.
          </span>
        )}
      </PageHeader>
      <ol className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {modules.map((m) => {
          const pct = percentOf(m.id);
          return (
            <li key={m.id}>
              <GlassCard hover className="flex h-full flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <ModuleIcon icon={m.icon} />
                  <span className="font-mono text-xs text-muted-foreground">{String(MODULES.indexOf(m) + 1).padStart(2, "0")}</span>
                </div>
                <h2 className="text-lg font-semibold">{m.title}</h2>
                <p className="flex-1 text-sm text-muted-foreground">{m.summary}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <LevelBadge level={m.level} />
                  <Pill className="inline-flex items-center gap-1">
                    <Clock className="size-3" aria-hidden="true" /> {m.minutes} min
                  </Pill>
                </div>
                <div>
                  <div className="mb-1.5 flex justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span>{pct}%</span>
                  </div>
                  <ProgressBar value={pct} label={`${m.title} progress`} />
                </div>
                <Button asChild variant={pct > 0 && pct < 100 ? "neon" : "glass"} className="w-full">
                  <Link to="/learn/$moduleId" params={{ moduleId: m.id }}>
                    {pct >= 100 ? "Review" : pct > 0 ? "Continue" : "Start Learning"} <ArrowRight />
                  </Link>
                </Button>
              </GlassCard>
            </li>
          );
        })}
      </ol>
    </Page>
  );
}
