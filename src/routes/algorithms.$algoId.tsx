import { useState } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Bot, Cpu, Play, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeBlock, GlassCard, LevelBadge, Page } from "@/components/kit";
import { CircuitEditor } from "@/components/quantum/CircuitEditor";
import { DEMO_NOTE } from "@/components/quantum/CircuitLab";
import { ResultsPanel, type Run } from "@/components/quantum/Results";
import { algorithmById } from "@/data/algorithms";
import { sampleById } from "@/lib/quantum/samples";

const Fallback = ({ title }: { title: string }) => (
  <Page className="text-center">
    <h1 className="text-3xl font-bold">{title}</h1>
    <Button asChild variant="neon" className="mt-6">
      <Link to="/algorithms">Back to the library</Link>
    </Button>
  </Page>
);

export const Route = createFileRoute("/algorithms/$algoId")({
  loader: ({ params }) => {
    const a = algorithmById(params.algoId);
    if (!a) throw notFound();
    return { name: a.name, tagline: a.tagline };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.name} – QubitVerse` },
          { name: "description", content: `${loaderData.tagline} Overview, steps, circuit, code and live simulation.` },
          { property: "og:title", content: `${loaderData.name} – QubitVerse` },
          { property: "og:description", content: loaderData.tagline },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary" },
        ]
      : [{ title: "Algorithm – QubitVerse" }, { name: "robots", content: "noindex" }],
  }),
  notFoundComponent: () => <Fallback title="Algorithm not found" />,
  errorComponent: () => <Fallback title="This algorithm didn't load" />,
  component: AlgorithmPage,
});

function AlgorithmPage() {
  const { algoId } = Route.useParams();
  const a = algorithmById(algoId);
  const sample = a ? sampleById(a.sampleId) : undefined;
  const [run, setRun] = useState<{ id: string; run: Run } | null>(null);
  const [runs, setRuns] = useState(0);
  if (!a || !sample) return null;
  const current = run?.id === a.id ? run.run : null;

  return (
    <Page className="max-w-5xl">
      <Link to="/algorithms" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-cyan">
        <ArrowLeft className="size-4" /> All algorithms
      </Link>
      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <LevelBadge level={a.level} />
          <span className="inline-flex items-center gap-1.5 text-xs text-lavender">
            <Zap className="size-3.5" aria-hidden="true" /> {a.speedup}
          </span>
        </div>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{a.name}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{a.tagline}</p>
      </header>

      <div className="flex flex-col gap-6">
        <div className="grid gap-6 md:grid-cols-2">
          <GlassCard>
            <h2 className="text-xl font-semibold">Overview</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{a.overview}</p>
          </GlassCard>
          <GlassCard>
            <h2 className="text-xl font-semibold">Working principle</h2>
            <p className="mt-3 leading-relaxed text-muted-foreground">{a.principle}</p>
          </GlassCard>
        </div>

        <GlassCard>
          <h2 className="text-xl font-semibold">Step by step</h2>
          <ol className="mt-4 flex flex-col gap-3">
            {a.steps.map((s, i) => (
              <li key={s} className="flex items-start gap-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-primary font-mono text-xs font-bold">{i + 1}</span>
                <span className="pt-0.5 text-muted-foreground">{s}</span>
              </li>
            ))}
          </ol>
        </GlassCard>

        <GlassCard className="min-w-0">
          <h2 className="text-xl font-semibold">Circuit diagram</h2>
          <p className="mb-4 mt-2 text-sm text-muted-foreground">{sample.description}</p>
          <CircuitEditor circuit={sample.circuit} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="neon"
              onClick={() => {
                setRun({ id: a.id, run: { circuit: sample.circuit, shots: 1024, seed: runs + 1 } });
                setRuns(runs + 1);
              }}
            >
              <Play /> Run simulation
            </Button>
            <Button asChild variant="glass">
              <Link to="/simulator" search={{ sample: sample.id }}>
                <Cpu /> Open in simulator
              </Link>
            </Button>
            <Button asChild variant="glass">
              <Link to="/tutor" search={{ ask: `Explain ${a.name} in simple terms, then walk me through its circuit.` }}>
                <Bot /> Ask Q-BOT
              </Link>
            </Button>
          </div>
          {current && (
            <div className="mt-6 border-t border-border pt-5">
              <p className="mb-4 text-xs text-muted-foreground">{DEMO_NOTE}</p>
              <ResultsPanel run={current} />
            </div>
          )}
        </GlassCard>

        <GlassCard className="min-w-0">
          <h2 className="mb-4 text-xl font-semibold">Sample code (Qiskit)</h2>
          <CodeBlock code={a.code} label="Sample code" />
        </GlassCard>

        <GlassCard>
          <h2 className="text-xl font-semibold">Applications</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-3">
            {a.applications.map((x) => (
              <li key={x} className="rounded-xl border border-border bg-secondary/40 p-4 text-sm text-muted-foreground">{x}</li>
            ))}
          </ul>
        </GlassCard>
      </div>
    </Page>
  );
}
