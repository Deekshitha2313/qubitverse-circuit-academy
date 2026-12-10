import { useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setQubits, MAX_QUBITS, type Circuit } from "@/lib/quantum/sim";
import { CircuitEditor } from "./CircuitEditor";
import { ProbabilityList, type Run } from "./Results";

export const DEMO_NOTE = "Results are computed by QubitVerse's built-in simulator, right in your browser.";

export function QubitStepper({ circuit, onChange }: { circuit: Circuit; onChange: (c: Circuit) => void }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Qubits</span>
      <Button type="button" variant="outline" size="icon" className="size-8" aria-label="Remove a qubit" disabled={circuit.n <= 1} onClick={() => onChange(setQubits(circuit, circuit.n - 1))}>−</Button>
      <span aria-live="polite" className="w-5 text-center font-mono">{circuit.n}</span>
      <Button type="button" variant="outline" size="icon" className="size-8" aria-label="Add a qubit" disabled={circuit.n >= MAX_QUBITS} onClick={() => onChange(setQubits(circuit, circuit.n + 1))}>+</Button>
    </div>
  );
}

/** A small editable circuit with Run and Reset, used in lessons. */
export function CircuitLab({ initial }: { initial: Circuit }) {
  const [circuit, setCircuit] = useState(initial);
  const [run, setRun] = useState<Run | null>(null);
  const [runs, setRuns] = useState(0);
  return (
    <div className="flex flex-col gap-4">
      <CircuitEditor circuit={circuit} onChange={setCircuit} />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="neon"
          onClick={() => {
            setRun({ circuit, shots: 1024, seed: runs + 1 });
            setRuns(runs + 1);
          }}
        >
          <Play /> Run circuit
        </Button>
        <Button
          type="button"
          variant="glass"
          onClick={() => {
            setCircuit(initial);
            setRun(null);
          }}
        >
          <RotateCcw /> Reset
        </Button>
      </div>
      {run && (
        <div className="rounded-xl border border-border bg-space/60 p-4">
          <p className="mb-3 text-xs text-muted-foreground">Probability · counts from 1,024 shots. {DEMO_NOTE}</p>
          <ProbabilityList run={run} />
        </div>
      )}
    </div>
  );
}
