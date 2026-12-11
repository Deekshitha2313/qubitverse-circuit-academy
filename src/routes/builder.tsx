import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot, Copy, Cpu, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CodeBlock, GlassCard, Page, PageHeader } from "@/components/kit";
import { CircuitEditor } from "@/components/quantum/CircuitEditor";
import { DEMO_NOTE, QubitStepper } from "@/components/quantum/CircuitLab";
import { ResultsPanel, type Run } from "@/components/quantum/Results";
import { BACKENDS, generateCode, type BackendId } from "@/lib/quantum/codegen";
import { decodeCircuit, emptyCircuit, encodeCircuit, usedCols } from "@/lib/quantum/sim";

export const Route = createFileRoute("/builder")({
  validateSearch: (s: Record<string, unknown>): { c?: string } => {
    const c = s["c"];
    return typeof c === "string" ? { c } : {};
  },
  head: () => ({
    meta: [
      { title: "Quantum Circuit Builder – QubitVerse" },
      { name: "description", content: "Drag and drop quantum gates onto wires, run the circuit and get the matching Qiskit, PennyLane, Cirq or qBraid code." },
      { property: "og:title", content: "Quantum Circuit Builder – QubitVerse" },
      { property: "og:description", content: "A visual drag-and-drop quantum circuit editor with live code generation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Builder,
});

function Builder() {
  const search = Route.useSearch();
  const [circuit, setCircuit] = useState(() => (search.c ? decodeCircuit(search.c) : null) ?? emptyCircuit(2));
  const [backend, setBackend] = useState<BackendId>("qiskit");
  const [run, setRun] = useState<Run | null>(null);
  const [runs, setRuns] = useState(0);
  const code = generateCode(circuit, backend);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code copied.");
    } catch {
      toast.error("Copying isn't available in this browser. Select the code and copy it by hand.");
    }
  };

  return (
    <Page>
      <PageHeader eyebrow="Circuit Builder" title="Design a quantum circuit">
        Drag gates onto the wires. Click a qubit label to start it in |1⟩, and select any gate to change its target or
        angle. The code on the right follows every change.
      </PageHeader>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <GlassCard className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <QubitStepper circuit={circuit} onChange={setCircuit} />
            <p className="text-xs text-muted-foreground">
              {circuit.ops.length} gate{circuit.ops.length === 1 ? "" : "s"} · depth {usedCols(circuit)}
            </p>
          </div>
          <CircuitEditor circuit={circuit} onChange={setCircuit} />
          <div className="mt-5 flex flex-wrap gap-3">
            <Button
              variant="neon"
              onClick={() => {
                setRun({ circuit, shots: 1024, seed: runs + 1 });
                setRuns(runs + 1);
              }}
            >
              <Play /> Run circuit
            </Button>
            <Button
              variant="glass"
              onClick={() => {
                setCircuit(emptyCircuit(circuit.n));
                setRun(null);
              }}
            >
              <RotateCcw /> Reset circuit
            </Button>
            <Button asChild variant="glass">
              <Link to="/simulator" search={{ c: encodeCircuit(circuit) }}>
                <Cpu /> Open in simulator
              </Link>
            </Button>
            <Button asChild variant="glass">
              <Link to="/tutor" search={{ ask: `Explain this quantum circuit and suggest any optimisations:\n\n\`\`\`python\n${generateCode(circuit, "qiskit")}\n\`\`\`` }}>
                <Bot /> Ask Q-BOT
              </Link>
            </Button>
          </div>
        </GlassCard>

        <GlassCard className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Generated code</h2>
            <Button variant="outline" size="sm" onClick={() => void copy()}>
              <Copy /> Copy
            </Button>
          </div>
          <div role="group" aria-label="Code framework" className="mb-4 flex flex-wrap gap-2">
            {BACKENDS.map((b) => (
              <button
                key={b.id}
                type="button"
                aria-pressed={backend === b.id}
                onClick={() => setBackend(b.id)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${backend === b.id ? "border-cyan bg-cyan/15 text-cyan" : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                {b.name}
              </button>
            ))}
          </div>
          <CodeBlock code={code} label="Generated code" />
        </GlassCard>
      </div>

      {run && (
        <GlassCard className="mt-6">
          <h2 className="text-lg font-semibold">Execution results</h2>
          <p className="mb-4 mt-1 text-xs text-muted-foreground">{DEMO_NOTE}</p>
          <ResultsPanel run={run} />
        </GlassCard>
      )}
    </Page>
  );
}
