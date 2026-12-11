import { DELIVERABLES } from "@/data/deliverables";

export function DeliverablesTable() {
  return (
    <div className="glass overflow-x-auto rounded-2xl shadow-glow">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead>
          <tr className="border-b border-cyan/30 font-display text-xs uppercase tracking-wider text-cyan">
            <th scope="col" className="px-5 py-4">S.No</th>
            <th scope="col" className="px-5 py-4">Expected Deliverable</th>
            <th scope="col" className="px-5 py-4">Description</th>
          </tr>
        </thead>
        <tbody>
          {DELIVERABLES.map((d, i) => (
            <tr key={d.name} className="border-b border-border transition-colors last:border-0 hover:bg-purple/10">
              <td className="px-5 py-3.5 font-mono text-lavender">{String(i + 1).padStart(2, "0")}</td>
              <th scope="row" className="px-5 py-3.5 font-medium text-foreground">{d.name}</th>
              <td className="px-5 py-3.5 text-muted-foreground">{d.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const ABOUT_TEXT =
  "QubitVerse aims to make quantum computing accessible through interactive education, hands-on circuit development, real-time simulation, and intelligent AI-powered guidance. The platform bridges the gap between theoretical understanding and practical quantum programming.";
