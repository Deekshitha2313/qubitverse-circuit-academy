import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Zap } from "lucide-react";
import { GlassCard, LevelBadge, Page, PageHeader } from "@/components/kit";
import { ALGORITHMS } from "@/data/algorithms";

export const Route = createFileRoute("/algorithms/")({
  head: () => ({
    meta: [
      { title: "Quantum Algorithms Library – QubitVerse" },
      { name: "description", content: "Deutsch-Jozsa, Grover, Shor, teleportation, QFT, Bernstein-Vazirani, VQE and QAOA explained step by step with circuits, code and live simulation." },
      { property: "og:title", content: "Quantum Algorithms Library – QubitVerse" },
      { property: "og:description", content: "Eight landmark quantum algorithms with circuits, code and live runs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Algorithms,
});

function Algorithms() {
  return (
    <Page>
      <PageHeader eyebrow="Algorithms" title="Quantum Algorithms Library">
        Eight landmark algorithms. Each page has an overview, how it works, step-by-step explanation, a circuit, sample
        code, a live simulation and applications.
      </PageHeader>
      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {ALGORITHMS.map((a) => (
          <li key={a.id}>
            <Link to="/algorithms/$algoId" params={{ algoId: a.id }} className="block h-full rounded-2xl focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan">
              <GlassCard hover className="flex h-full flex-col gap-4">
                <LevelBadge level={a.level} />
                <h2 className="text-lg font-semibold">{a.name}</h2>
                <p className="flex-1 text-sm text-muted-foreground">{a.tagline}</p>
                <p className="inline-flex items-center gap-2 text-xs text-lavender">
                  <Zap className="size-3.5" aria-hidden="true" /> {a.speedup}
                </p>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-cyan">
                  Explore <ArrowRight className="size-4" />
                </span>
              </GlassCard>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  );
}
