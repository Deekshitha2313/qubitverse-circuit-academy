// Positions come from a seeded generator so server and browser render the same dots.
function rand(seed: number) {
  let t = seed;
  return () => {
    t = (t * 1664525 + 1013904223) % 4294967296;
    return t / 4294967296;
  };
}

export function Particles({ count = 30, seed = 1 }: { count?: number; seed?: number }) {
  const r = rand(seed);
  const dots = Array.from({ length: count }, (_, i) => ({
    i,
    left: `${(r() * 100).toFixed(2)}%`,
    top: `${(r() * 100).toFixed(2)}%`,
    size: `${(1 + r() * 2.5).toFixed(1)}px`,
    delay: `${(r() * 4).toFixed(1)}s`,
    cyan: r() > 0.5,
  }));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {dots.map((d) => (
        <span
          key={d.i}
          className={`absolute animate-twinkle rounded-full ${d.cyan ? "bg-cyan" : "bg-lavender"}`}
          style={{ left: d.left, top: d.top, width: d.size, height: d.size, animationDelay: d.delay }}
        />
      ))}
    </div>
  );
}
