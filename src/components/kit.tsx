import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export type Difficulty = "Beginner" | "Intermediate" | "Advanced";

export function GlassCard({ className, children, hover = false }: { className?: string; children: ReactNode; hover?: boolean }) {
  return <div className={cn("glass rounded-2xl p-6", hover && "glow-hover", className)}>{children}</div>;
}

export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:py-14", className)}>{children}</div>;
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-10 max-w-3xl">
      {eyebrow && <p className="mb-3 font-mono text-xs uppercase tracking-[0.25em] text-cyan">{eyebrow}</p>}
      <h1 className="text-3xl font-bold sm:text-4xl lg:text-5xl">{title}</h1>
      {children && <div className="mt-4 text-base text-muted-foreground sm:text-lg">{children}</div>}
    </header>
  );
}

export function SectionTitle({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-8 max-w-2xl">
      {eyebrow && <p className="mb-2 font-mono text-xs uppercase tracking-[0.25em] text-cyan">{eyebrow}</p>}
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      {children && <p className="mt-3 text-muted-foreground">{children}</p>}
    </div>
  );
}

const LEVEL_STYLE: Record<Difficulty, string> = {
  Beginner: "border-success/40 text-success",
  Intermediate: "border-cyan/40 text-cyan",
  Advanced: "border-lavender/50 text-lavender",
};

export function LevelBadge({ level }: { level: Difficulty }) {
  return (
    <span className={cn("rounded-full border px-2.5 py-0.5 text-xs font-medium", LEVEL_STYLE[level])}>{level}</span>
  );
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cn("rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 text-xs text-muted-foreground", className)}>
      {children}
    </span>
  );
}

export function ProgressBar({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      className="h-2 w-full overflow-hidden rounded-full bg-secondary"
    >
      <div className="h-full rounded-full bg-gradient-primary transition-all duration-500" style={{ width: `${v}%` }} />
    </div>
  );
}

export function CodeBlock({ code, label }: { code: string; label?: string }) {
  return (
    <pre
      aria-label={label}
      className="max-h-[28rem] overflow-auto rounded-xl border border-border bg-space/80 p-4 font-mono text-[13px] leading-relaxed text-lavender"
    >
      <code>{code}</code>
    </pre>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-muted-foreground">
      <span className="size-4 animate-spin rounded-full border-2 border-cyan border-t-transparent" />
      {label}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm text-foreground">
      {children}
    </p>
  );
}

/** True once the component has mounted in the browser (charts need a real width). */
export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
