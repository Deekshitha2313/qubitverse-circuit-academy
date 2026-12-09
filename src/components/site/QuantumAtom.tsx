import { Particles } from "./Particles";

const RINGS = [
  { tilt: "rotateX(72deg) rotateY(0deg)", color: "border-cyan/70", dot: "bg-cyan", dur: "7s" },
  { tilt: "rotateX(72deg) rotateY(60deg)", color: "border-purple/80", dot: "bg-purple", dur: "10s" },
  { tilt: "rotateX(72deg) rotateY(-60deg)", color: "border-quantum/80", dot: "bg-quantum", dur: "13s" },
];

/** Decorative 3D-style atom built from CSS transforms. */
export function QuantumAtom() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[30rem]" aria-hidden="true">
      <Particles count={26} seed={7} />
      <div className="absolute inset-[6%] animate-float" style={{ perspective: "900px" }}>
        {RINGS.map((r) => (
          <div key={r.tilt} className="absolute inset-0" style={{ transform: r.tilt, transformStyle: "preserve-3d" }}>
            <div
              className={`absolute inset-0 animate-orbit rounded-full border-2 ${r.color}`}
              style={{ animationDuration: r.dur, boxShadow: "0 0 24px -4px currentColor inset" }}
            >
              <span className={`absolute -top-2 left-1/2 size-4 -translate-x-1/2 rounded-full ${r.dot} shadow-glow-cyan`} />
              <span className={`absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rounded-full ${r.dot} opacity-70`} />
            </div>
          </div>
        ))}
        <div className="absolute inset-[38%] rounded-full bg-gradient-primary animate-pulse-glow" />
        <div className="absolute inset-[44%] rounded-full bg-foreground/90 blur-[2px]" />
      </div>
      {[
        { t: "|0⟩", c: "left-[4%] top-[18%]", d: "0s" },
        { t: "|1⟩", c: "right-[6%] top-[26%]", d: "1.5s" },
        { t: "|ψ⟩", c: "left-[12%] bottom-[14%]", d: "3s" },
        { t: "H", c: "right-[12%] bottom-[18%]", d: "2.2s" },
      ].map((q) => (
        <span
          key={q.t}
          className={`glass absolute ${q.c} animate-float rounded-xl px-3 py-1.5 font-mono text-sm text-cyan`}
          style={{ animationDelay: q.d }}
        >
          {q.t}
        </span>
      ))}
    </div>
  );
}
