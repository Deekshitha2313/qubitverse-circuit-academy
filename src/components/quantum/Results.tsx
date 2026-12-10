import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMounted } from "@/components/kit";
import { blochVector, formatAmplitude, ket, probabilities, sampleCounts, simulate, type Circuit } from "@/lib/quantum/sim";
import { BlochSphere } from "./BlochSphere";

export interface Run {
  circuit: Circuit;
  shots: number;
  seed: number;
}

export function useRunResult(run: Run | null) {
  return useMemo(() => {
    if (!run) return null;
    const sv = simulate(run.circuit);
    const probs = probabilities(sv);
    const counts = sampleCounts(probs, run.shots, run.seed);
    const rows = probs.map((p, i) => ({
      state: ket(i, sv.n),
      probability: +(p * 100).toFixed(2),
      count: counts[i] ?? 0,
      amplitude: formatAmplitude(sv.re[i] ?? 0, sv.im[i] ?? 0),
    }));
    return { sv, rows };
  }, [run]);
}

export const chartTooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  color: "var(--foreground)",
  fontSize: 12,
};

export function StateBarChart({ rows, dataKey, unit, color, name }: { rows: { state: string }[]; dataKey: string; unit: string; color: string; name: string }) {
  const mounted = useMounted();
  if (!mounted) return <div className="h-64" />;
  const many = rows.length > 8;
  return (
    <div className="h-64 w-full" role="img" aria-label={`${name} per basis state`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke="var(--border)" vertical={false} />
          <XAxis dataKey="state" tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} stroke="var(--border)" interval={0} angle={many ? -60 : 0} height={many ? 46 : 28} textAnchor={many ? "end" : "middle"} />
          <YAxis tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} stroke="var(--border)" unit={unit} />
          <Tooltip cursor={{ fill: "var(--accent)", fillOpacity: 0.4 }} contentStyle={chartTooltipStyle} formatter={(v) => [`${String(v)}${unit}`, name]} labelFormatter={(l) => `|${String(l)}⟩`} />
          <Bar dataKey={dataKey} fill={color} radius={[6, 6, 0, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Full visualisation set: probabilities, shot histogram, state vector and Bloch sphere. */
export function ResultsPanel({ run }: { run: Run }) {
  const result = useRunResult(run);
  const [qubit, setQubit] = useState(0);
  if (!result) return null;
  const { sv, rows } = result;
  const q = Math.min(qubit, sv.n - 1);
  const b = blochVector(sv, q);
  return (
    <Tabs defaultValue="probabilities">
      <TabsList className="flex h-auto flex-wrap justify-start gap-1 bg-secondary/60">
        <TabsTrigger value="probabilities">Probabilities</TabsTrigger>
        <TabsTrigger value="histogram">Histogram</TabsTrigger>
        <TabsTrigger value="statevector">State vector</TabsTrigger>
        <TabsTrigger value="bloch">Bloch sphere</TabsTrigger>
      </TabsList>
      <TabsContent value="probabilities" className="pt-4">
        <p className="mb-3 text-sm text-muted-foreground">Exact probability of each measurement outcome.</p>
        <StateBarChart rows={rows} dataKey="probability" unit="%" color="var(--cyan)" name="Probability" />
      </TabsContent>
      <TabsContent value="histogram" className="pt-4">
        <p className="mb-3 text-sm text-muted-foreground">Simulated counts from {run.shots.toLocaleString("en-US")} measurement shots.</p>
        <StateBarChart rows={rows} dataKey="count" unit="" color="var(--purple)" name="Counts" />
      </TabsContent>
      <TabsContent value="statevector" className="pt-4">
        <div className="max-h-72 overflow-auto rounded-xl border border-border">
          <table className="w-full text-left font-mono text-sm">
            <thead className="sticky top-0 bg-midnight text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-2 font-medium">State</th>
                <th scope="col" className="px-4 py-2 font-medium">Amplitude</th>
                <th scope="col" className="px-4 py-2 font-medium">Probability</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.state} className={r.probability > 0.005 ? "border-t border-border" : "border-t border-border text-muted-foreground/60"}>
                  <td className="px-4 py-1.5 text-cyan">|{r.state}⟩</td>
                  <td className="px-4 py-1.5">{r.amplitude}</td>
                  <td className="px-4 py-1.5">{r.probability.toFixed(2)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TabsContent>
      <TabsContent value="bloch" className="pt-4">
        {sv.n > 1 && (
          <div role="group" aria-label="Choose qubit" className="mb-3 flex flex-wrap gap-2">
            {Array.from({ length: sv.n }, (_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === q}
                onClick={() => setQubit(i)}
                className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${i === q ? "border-cyan bg-cyan/15 text-cyan" : "border-border text-muted-foreground hover:text-foreground"}`}
              >
                q{i}
              </button>
            ))}
          </div>
        )}
        <BlochSphere x={b.x} y={b.y} z={b.z} label={`Qubit ${q}`} />
      </TabsContent>
    </Tabs>
  );
}

/** Compact probability list used inside lessons and challenges. */
export function ProbabilityList({ run }: { run: Run }) {
  const result = useRunResult(run);
  if (!result) return null;
  const shown = result.rows.filter((r) => r.probability > 0.005);
  return (
    <ul aria-label="Measurement probabilities" className="flex flex-col gap-2">
      {shown.map((r) => (
        <li key={r.state} className="grid grid-cols-[4.5rem_minmax(0,1fr)_7.5rem] items-center gap-3 font-mono text-sm">
          <span className="text-cyan">|{r.state}⟩</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-secondary">
            <span className="block h-full rounded-full bg-gradient-primary" style={{ width: `${r.probability}%` }} />
          </span>
          <span className="text-right text-xs text-muted-foreground">
            {r.probability.toFixed(1)}% · {r.count}
          </span>
        </li>
      ))}
    </ul>
  );
}
