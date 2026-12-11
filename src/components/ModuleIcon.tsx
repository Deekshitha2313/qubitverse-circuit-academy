import { Atom, Binary, CircleDot, Gauge, Link2, SquareFunction, Waves, Workflow } from "lucide-react";
import type { LearningModule } from "@/data/modules";

const ICONS = { atom: Atom, "circle-dot": CircleDot, waves: Waves, link: Link2, "square-function": SquareFunction, workflow: Workflow, gauge: Gauge, binary: Binary };

export function ModuleIcon({ icon }: { icon: LearningModule["icon"] }) {
  const Icon = ICONS[icon];
  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
      <Icon className="size-6 text-primary-foreground" aria-hidden="true" />
    </span>
  );
}
