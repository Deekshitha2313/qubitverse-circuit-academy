/** A 2D drawing of the Bloch sphere with the qubit's state arrow. */
export function BlochSphere({ x, y, z, label }: { x: number; y: number; z: number; label: string }) {
  const R = 92;
  const cx = 120;
  const cy = 120;
  const px = cx + R * (0.94 * y - 0.36 * x);
  const py = cy + R * (-z + 0.26 * x);
  const len = Math.hypot(x, y, z);
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 240 240" className="w-full max-w-64" role="img" aria-label={`${label}: x ${x.toFixed(2)}, y ${y.toFixed(2)}, z ${z.toFixed(2)}`}>
        <defs>
          <radialGradient id="bloch-fill" cx="38%" cy="32%">
            <stop offset="0%" stopColor="var(--purple)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--midnight)" stopOpacity="0.25" />
          </radialGradient>
        </defs>
        <circle cx={cx} cy={cy} r={R} fill="url(#bloch-fill)" stroke="var(--lavender)" strokeOpacity="0.6" />
        <ellipse cx={cx} cy={cy} rx={R} ry={R * 0.28} fill="none" stroke="var(--lavender)" strokeOpacity="0.35" strokeDasharray="4 4" />
        <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="var(--lavender)" strokeOpacity="0.35" />
        <line x1={cx - R * 0.94} y1={cy} x2={cx + R * 0.94} y2={cy} stroke="var(--lavender)" strokeOpacity="0.35" />
        <line x1={cx + R * 0.36} y1={cy - R * 0.26} x2={cx - R * 0.36} y2={cy + R * 0.26} stroke="var(--lavender)" strokeOpacity="0.35" />
        <g fill="var(--lavender)" fontSize="11" fontFamily="var(--font-mono)">
          <text x={cx - 8} y={cy - R - 7}>|0⟩</text>
          <text x={cx - 8} y={cy + R + 16}>|1⟩</text>
          <text x={cx + R * 0.94 + 4} y={cy + 4}>y</text>
          <text x={cx - R * 0.36 - 12} y={cy + R * 0.26 + 12}>x</text>
        </g>
        <line x1={cx} y1={cy} x2={px} y2={py} stroke="var(--cyan)" strokeWidth="3" strokeLinecap="round" />
        <circle cx={px} cy={py} r="6" fill="var(--cyan)" />
        <circle cx={px} cy={py} r="11" fill="var(--cyan)" fillOpacity="0.25" />
      </svg>
      <figcaption className="mt-2 text-center font-mono text-xs text-muted-foreground">
        {label} · x {x.toFixed(2)} · y {y.toFixed(2)} · z {z.toFixed(2)}
        {len < 0.98 && <span className="block font-sans text-cyan">Arrow shorter than the sphere: this qubit is entangled.</span>}
      </figcaption>
    </figure>
  );
}
