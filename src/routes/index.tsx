import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bot, BookOpen, Cpu, LineChart, Sparkle, Trophy, Workflow } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GlassCard, LevelBadge, Page, Pill, SectionTitle } from "@/components/kit";
import { QuantumAtom } from "@/components/site/QuantumAtom";
import { Particles } from "@/components/site/Particles";
import { ABOUT_TEXT, DeliverablesTable } from "@/components/site/Deliverables";
import { ModuleIcon } from "@/components/ModuleIcon";
import { MODULES } from "@/data/modules";
import { ALGORITHMS } from "@/data/algorithms";
import { SAMPLES } from "@/lib/quantum/samples";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "QubitVerse – AI-Based Interactive Quantum Algorithm Learning Platform" },
      { name: "description", content: "Explore the quantum universe: interactive lessons, a drag-and-drop circuit builder, a simulator with Bloch spheres and histograms, and the Q-BOT AI tutor." },
      { property: "og:title", content: "QubitVerse – Explore the Quantum Universe" },
      { property: "og:description", content: "Learn quantum computing by doing: lessons, circuits, simulation and an AI tutor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const STATS = [
  { icon: BookOpen, value: `${MODULES.length}`, label: "Interactive Learning Modules" },
  { icon: Cpu, value: "4", label: "Multiple Quantum Simulators" },
  { icon: Bot, value: "Q-BOT", label: "AI-Powered Assistance" },
  { icon: LineChart, value: "Live", label: "Real-Time Circuit Visualization" },
];

const FEATURES = [
  { to: "/builder", icon: Workflow, title: "Circuit Builder", text: "Drag gates onto wires and watch the matching code write itself." },
  { to: "/simulator", icon: Cpu, title: "Circuit Simulator", text: `Run ${SAMPLES.length} ready-made circuits and see state vectors, histograms and Bloch spheres.` },
  { to: "/algorithms", icon: Sparkle, title: "Algorithms Library", text: `${ALGORITHMS.length} landmark algorithms, each with steps, a circuit, code and a live run.` },
  { to: "/challenges", icon: Trophy, title: "Challenges", text: "Quizzes, gate spotting, circuit puzzles and code tasks with badges and a leaderboard." },
] as const;

function Index() {
  return (
    <>
      <section className="relative overflow-hidden">
        <Particles count={40} seed={3} />
        <Page className="relative grid items-center gap-12 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <Pill className="border-cyan/40 text-cyan">AI-Based Interactive Quantum Algorithm Learning Platform</Pill>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] sm:text-5xl lg:text-6xl">
              Explore the Quantum Universe. <span className="text-gradient">Learn Beyond Classical Limits.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              An AI-powered interactive platform to understand quantum computing, design circuits, simulate algorithms,
              and visualize the power of quantum mechanics.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Button asChild variant="neon" size="xl">
                <Link to="/learn">
                  Start Learning <ArrowRight />
                </Link>
              </Button>
              <Button asChild variant="glass" size="xl">
                <Link to="/simulator">Explore Quantum Simulator</Link>
              </Button>
            </div>
          </div>
          <QuantumAtom />
        </Page>
        <Page className="relative py-0 lg:py-0">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STATS.map((s) => (
              <li key={s.label} className="glass flex items-center gap-4 rounded-2xl p-5">
                <s.icon className="size-7 shrink-0 text-cyan" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="font-display text-xl font-bold">{s.value}</p>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                </div>
              </li>
            ))}
          </ul>
        </Page>
      </section>

      <Page>
        <SectionTitle eyebrow="Learn" title="Start with the fundamentals">
          Eight modules take you from the first qubit to full algorithms, each with theory, maths, a live lab and a quiz.
        </SectionTitle>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MODULES.slice(0, 4).map((m) => (
            <Link key={m.id} to="/learn/$moduleId" params={{ moduleId: m.id }} className="rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan">
              <GlassCard hover className="flex h-full flex-col gap-4">
                <ModuleIcon icon={m.icon} />
                <h3 className="text-lg font-semibold">{m.title}</h3>
                <p className="flex-1 text-sm text-muted-foreground">{m.summary}</p>
                <div className="flex items-center gap-2">
                  <LevelBadge level={m.level} />
                  <Pill>{m.minutes} min</Pill>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
        <Button asChild variant="link" className="mt-6 px-0 text-cyan">
          <Link to="/learn">
            See all {MODULES.length} modules <ArrowRight />
          </Link>
        </Button>
      </Page>

      <Page>
        <SectionTitle eyebrow="Build and simulate" title="A quantum lab in your browser" />
        <div className="grid gap-5 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <Link key={f.to} to={f.to} className="rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan">
              <GlassCard hover className="flex h-full items-start gap-5">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-cyan/40 bg-cyan/10">
                  <f.icon className="size-6 text-cyan" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.text}</p>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      </Page>

      <Page>
        <GlassCard className="grid items-center gap-8 p-8 md:grid-cols-[1fr_auto] lg:p-12">
          <div>
            <SectionTitle eyebrow="About the project" title="Why QubitVerse" />
            <p className="-mt-3 max-w-3xl text-lg text-muted-foreground">{ABOUT_TEXT}</p>
          </div>
          <Button asChild variant="glass" size="lg">
            <Link to="/about">About the project</Link>
          </Button>
        </GlassCard>
      </Page>

      <Page>
        <SectionTitle eyebrow="Outputs" title="Project Deliverables">
          The expected outputs of this project.
        </SectionTitle>
        <DeliverablesTable />
      </Page>
    </>
  );
}
