import { cn } from "@/lib/utils";

export function AtomIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn("size-8", className)} aria-hidden="true">
      <g fill="none" strokeWidth="3">
        <ellipse cx="32" cy="32" rx="26" ry="10" className="stroke-cyan" />
        <ellipse cx="32" cy="32" rx="26" ry="10" className="stroke-purple" transform="rotate(60 32 32)" />
        <ellipse cx="32" cy="32" rx="26" ry="10" className="stroke-quantum" transform="rotate(120 32 32)" />
      </g>
      <circle cx="32" cy="32" r="5.5" className="fill-foreground" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <AtomIcon />
      <span className="font-display text-lg font-bold tracking-[0.18em] text-gradient">QUBITVERSE</span>
    </span>
  );
}

/** Q-BOT's own mark: a visor-faced bot inside an orbit ring. */
export function QBotAvatar({ className, glow = false }: { className?: string; glow?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-midnight ring-1 ring-cyan/50",
        glow && "animate-pulse-glow",
        className,
      )}
    >
      <svg viewBox="0 0 48 48" className="size-[72%]" aria-hidden="true">
        <ellipse cx="24" cy="24" rx="22" ry="8" fill="none" strokeWidth="1.5" className="stroke-purple" transform="rotate(-25 24 24)" />
        <rect x="11" y="14" width="26" height="21" rx="8" className="fill-quantum" />
        <rect x="15" y="20" width="18" height="8" rx="4" className="fill-space" />
        <circle cx="20" cy="24" r="2" className="fill-cyan" />
        <circle cx="28" cy="24" r="2" className="fill-cyan" />
        <path d="M24 14V9" strokeWidth="2" strokeLinecap="round" className="stroke-lavender" />
        <circle cx="24" cy="8" r="2.2" className="fill-cyan" />
      </svg>
    </span>
  );
}
