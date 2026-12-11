import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FlaskConical, Pencil, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeBlock, GlassCard, Page, PageHeader } from "@/components/kit";
import { CircuitEditor } from "@/components/quantum/CircuitEditor";
import { ResultsPanel, type Run } from "@/components/quantum/Results";
import { BACKENDS, generateCode, type BackendId } from "@/lib/quantum/codegen";
import { CORE_SAMPLE_IDS, SAMPLES, sampleById } from "@/lib/quantum/samples";
import { decodeCircuit, encodeCircuit, usedCols } from "@/lib/quantum/sim";

const SHOT_OPTIONS = [256, 1024, 4096] as const;

export const Route = createFileRoute("/simulator")({
  validateSearch: (s: Record<string, unknown>): { sample?: string; c?: string; backend?: string } => {
    const out: { sample?: string; c?: string; backend?: string } = {};
    const sample = s["sample"];
    const c = s["c"];
    const backend = s["backend"];
    if (typeof sample === "string") out.sample = sample;
    if (typeof c === "string") out.c = c;
    if (typeof backend === "string") out.backend = backend;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Quantum Circuit Simulator – QubitVerse" },
      { name: "description", content: "Run quantum circuits and see state vectors, measurement probabilities, histograms and Bloch spheres. Includes Bell, GHZ and teleportation samples." },
      { property: "og:title", content: "Quantum Circuit Simulator – QubitVerse" },
      { property: "og:description", content: "State vectors, probabilities, histograms and Bloch spheres for sample and custom circuits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Simulator,
});

function Simulator() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const custom = search.c ? decodeCircuit(search.c) : null;
  const sample = custom ? null : (sampleById(search.sample ?? "") ?? sampleById("bell")!);
  const circuit = custom ?? sample!.circuit;
  const backend: BackendId = BACKENDS.find((b) => b.id === search.backend)?.id ?? "qiskit";
  const backendName = BACKENDS.find((b) => b.id === backend)?.name ?? "";
  const [shots, setShots] = useState<number>(1024);
  const [run, setRun] = useState<{ key: string; run: Run; backendName: string } | null>(null);
  const [runs, setRuns] = useState(0);
  const key = encodeCircuit(circuit);
  const current = run && run.key === key ? run : null;

  return (
    <Page>
      <PageHeader eyebrow="Circuit Simulator" title="Run and visualise quantum circuits">
        Pick a sample or bring a circuit from the builder, choose a backend, and run it.
      </PageHeader>

      <div className="grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <aside className="flex flex-col gap-6">
          <GlassCard className="p-4">
            <h2 className="mb-3 px-2 text-sm font-semibold uppercase tracking-wider text-lavender">Sample circuits</h2>
            <ul className="flex flex-col gap-1">
              {[...SAMPLES].sort((a, b) => Number(CORE_SAMPLE_IDS.includes(b.id)) - Number(CORE_SAMPLE_IDS.includes(a.id))).map((s) => (
                <li key={s.id}>
                  <Link
                    to="/simulator"
                    search={{ sample: s.id, backend }}
                    resetScroll={false}
                    aria-current={sample?.id === s.id ? "true" : undefined}
                    className={`block rounded-lg px-3 py-2 text-sm transition-colors ${sample?.id === s.id ? "bg-cyan/15 text-cyan" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                  >
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </GlassCard>

          <GlassCard className="p-5">
            <fieldset>
              <legend className="mb-3 text-sm font-semibold uppercase tracking-wider text-lavender">Simulation backend</legend>
              <div className="flex flex-col gap-2">
                {BACKENDS.map((b) => (
                  <label key={b.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors ${backend === b.id ? "border-cyan bg-cyan/10" : "border-border hover:border-lavender/50"}`}>
                    <input
                      type="radio"
                      name="backend"
                      className="mt-1 accent-(--cyan)"
                      checked={backend === b.id}
                      onChange={() => void navigate({ to: ".", search: (prev) => ({ ...prev, backend: b.id }), replace: true, resetScroll: false })}
                    />
                    <span>
                      <span className="block font-medium">{b.name}</span>
                      <span className="block text-xs text-muted-foreground">{b.note}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-semibold uppercase tracking-wider text-lavender">Shots</legend>
              <div className="flex gap-2">
                {SHOT_OPTIONS.map((n) => (
                  <button key={n} type="button" aria-pressed={shots === n} onClick={() => setShots(n)} className={`flex-1 rounded-lg border px-2 py-1.5 font-mono text-xs transition-colors ${shots === n ? "border-cyan bg-cyan/15 text-cyan" : "border-border text-muted-foreground hover:text-foreground"}`}>
                    {n}
                  </button>
                ))}
              </div>
            </fieldset>
          </GlassCard>
        </aside>

        <div className="flex min-w-0 flex-col gap-6">
          <GlassCard className="min-w-0">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1 basis-64">
                <h2 className="text-xl font-semibold">{sample ? sample.name : "Your circuit"}</h2>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {sample ? sample.description : "Loaded from the Circuit Builder."}
                </p>
                <p className="mt-2 font-mono text-xs text-muted-foreground">
                  {circuit.n} qubit{circuit.n === 1 ? "" : "s"} · {circuit.ops.length} gates · depth {usedCols(circuit)}
                </p>
              </div>
              <Button asChild variant="glass" size="sm">
                <Link to="/builder" search={{ c: key }}>
                  <Pencil /> Edit in builder
                </Link>
              </Button>
            </div>
            <CircuitEditor circuit={circuit} />
            <Button
              variant="neon"
              size="lg"
              className="mt-5"
              onClick={() => {
                setRun({ key, run: { circuit, shots, seed: runs + 1 }, backendName });
                setRuns(runs + 1);
              }}
            >
              <Play /> Run on {backendName}
            </Button>
          </GlassCard>

          {current ? (
            <GlassCard className="min-w-0">
              <h2 className="text-xl font-semibold">Execution results</h2>
              <p role="note" className="mb-5 mt-3 flex items-start gap-3 rounded-xl border border-warning/50 bg-warning/10 p-3 text-sm">
                <FlaskConical className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                <span>
                  <strong>Demo results.</strong> This run used QubitVerse's built-in browser simulator, which gives the
                  same ideal, noise-free result every backend should. {current.backendName} itself is not connected yet;
                  the code below is what you would run there.
                </span>
              </p>
              <ResultsPanel run={current.run} />
            </GlassCard>
          ) : (
            <GlassCard className="text-center text-muted-foreground">Press Run to see the state vector, probabilities, histogram and Bloch sphere.</GlassCard>
          )}

          <GlassCard className="min-w-0">
            <h2 className="mb-4 text-lg font-semibold">{backendName} code</h2>
            <CodeBlock code={generateCode(circuit, backend, shots)} label={`${backendName} code`} />
          </GlassCard>
        </div>
      </div>
    </Page>
  );
}
