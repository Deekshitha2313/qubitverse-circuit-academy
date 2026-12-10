// In-browser state-vector simulator. Qubit 0 is the leftmost bit of every basis label.

export type GateId = "H" | "X" | "Y" | "Z" | "S" | "T" | "RX" | "RY" | "RZ" | "CNOT" | "CZ" | "CP" | "SWAP";

export interface Op {
  id: string;
  gate: GateId;
  col: number;
  q: number;
  /** Second qubit: the target of a controlled gate, or the partner of a SWAP. */
  q2?: number;
  /** Angle in radians for rotation and phase gates. */
  theta?: number;
}

export interface Circuit {
  n: number;
  init: (0 | 1)[];
  ops: Op[];
}

export interface GateInfo {
  id: GateId;
  name: string;
  symbol: string;
  description: string;
  twoQubit: boolean;
  hasAngle: boolean;
}

export const GATES: readonly GateInfo[] = [
  { id: "H", name: "Hadamard", symbol: "H", description: "Creates an equal superposition of |0⟩ and |1⟩.", twoQubit: false, hasAngle: false },
  { id: "X", name: "Pauli-X", symbol: "X", description: "Bit flip: swaps |0⟩ and |1⟩.", twoQubit: false, hasAngle: false },
  { id: "Y", name: "Pauli-Y", symbol: "Y", description: "Bit flip and phase flip together.", twoQubit: false, hasAngle: false },
  { id: "Z", name: "Pauli-Z", symbol: "Z", description: "Phase flip: negates the |1⟩ amplitude.", twoQubit: false, hasAngle: false },
  { id: "S", name: "S Gate", symbol: "S", description: "Quarter-turn phase: multiplies |1⟩ by i.", twoQubit: false, hasAngle: false },
  { id: "T", name: "T Gate", symbol: "T", description: "Eighth-turn phase: multiplies |1⟩ by e^(iπ/4).", twoQubit: false, hasAngle: false },
  { id: "RX", name: "Rotation X", symbol: "RX", description: "Rotates the state around the X axis by an angle.", twoQubit: false, hasAngle: true },
  { id: "RY", name: "Rotation Y", symbol: "RY", description: "Rotates the state around the Y axis by an angle.", twoQubit: false, hasAngle: true },
  { id: "RZ", name: "Rotation Z", symbol: "RZ", description: "Rotates the state around the Z axis by an angle.", twoQubit: false, hasAngle: true },
  { id: "CNOT", name: "CNOT", symbol: "⊕", description: "Flips the target qubit when the control is |1⟩.", twoQubit: true, hasAngle: false },
  { id: "CZ", name: "Controlled-Z", symbol: "Z", description: "Negates the amplitude when both qubits are |1⟩.", twoQubit: true, hasAngle: false },
  { id: "CP", name: "Controlled Phase", symbol: "P", description: "Adds a phase when both qubits are |1⟩.", twoQubit: true, hasAngle: true },
  { id: "SWAP", name: "SWAP", symbol: "×", description: "Exchanges the states of two qubits.", twoQubit: true, hasAngle: false },
];

export function gateInfo(id: GateId): GateInfo {
  const g = GATES.find((x) => x.id === id);
  if (!g) throw new Error(`Unknown gate ${id}`);
  return g;
}

export const MAX_QUBITS = 5;
export const MAX_COLS = 20;

export interface StateVector {
  n: number;
  re: Float64Array;
  im: Float64Array;
}

type C = readonly [number, number];
type M2 = readonly [C, C, C, C];

const R = Math.SQRT1_2;

function matrixFor(gate: GateId, theta: number): M2 {
  const c = Math.cos(theta / 2);
  const s = Math.sin(theta / 2);
  switch (gate) {
    case "H":
      return [[R, 0], [R, 0], [R, 0], [-R, 0]];
    case "X":
    case "CNOT":
      return [[0, 0], [1, 0], [1, 0], [0, 0]];
    case "Y":
      return [[0, 0], [0, -1], [0, 1], [0, 0]];
    case "Z":
    case "CZ":
      return [[1, 0], [0, 0], [0, 0], [-1, 0]];
    case "S":
      return [[1, 0], [0, 0], [0, 0], [0, 1]];
    case "T":
      return [[1, 0], [0, 0], [0, 0], [R, R]];
    case "RX":
      return [[c, 0], [0, -s], [0, -s], [c, 0]];
    case "RY":
      return [[c, 0], [-s, 0], [s, 0], [c, 0]];
    case "RZ":
      return [[c, -s], [0, 0], [0, 0], [c, s]];
    case "CP":
      return [[1, 0], [0, 0], [0, 0], [Math.cos(theta), Math.sin(theta)]];
    case "SWAP":
      return [[1, 0], [0, 0], [0, 0], [1, 0]];
  }
}

function applyMatrix(sv: StateVector, target: number, m: M2, control: number | null) {
  const { n, re, im } = sv;
  const tMask = 1 << (n - 1 - target);
  const cMask = control === null ? 0 : 1 << (n - 1 - control);
  const [a, b, c, d] = m;
  for (let i = 0; i < re.length; i++) {
    if (i & tMask) continue;
    if (cMask && !(i & cMask)) continue;
    const j = i | tMask;
    const r0 = re[i] ?? 0;
    const i0 = im[i] ?? 0;
    const r1 = re[j] ?? 0;
    const i1 = im[j] ?? 0;
    re[i] = a[0] * r0 - a[1] * i0 + b[0] * r1 - b[1] * i1;
    im[i] = a[0] * i0 + a[1] * r0 + b[0] * i1 + b[1] * r1;
    re[j] = c[0] * r0 - c[1] * i0 + d[0] * r1 - d[1] * i1;
    im[j] = c[0] * i0 + c[1] * r0 + d[0] * i1 + d[1] * r1;
  }
}

function applySwap(sv: StateVector, q1: number, q2: number) {
  const { n, re, im } = sv;
  const m1 = 1 << (n - 1 - q1);
  const m2 = 1 << (n - 1 - q2);
  for (let i = 0; i < re.length; i++) {
    if (i & m1 && !(i & m2)) {
      const j = (i & ~m1) | m2;
      const tr = re[i] ?? 0;
      const ti = im[i] ?? 0;
      re[i] = re[j] ?? 0;
      im[i] = im[j] ?? 0;
      re[j] = tr;
      im[j] = ti;
    }
  }
}

export function sortedOps(c: Circuit): Op[] {
  return [...c.ops].sort((a, b) => a.col - b.col || a.q - b.q);
}

export function simulate(c: Circuit): StateVector {
  const size = 1 << c.n;
  const sv: StateVector = { n: c.n, re: new Float64Array(size), im: new Float64Array(size) };
  let start = 0;
  for (let q = 0; q < c.n; q++) if (c.init[q] === 1) start |= 1 << (c.n - 1 - q);
  sv.re[start] = 1;
  for (const op of sortedOps(c)) {
    const info = gateInfo(op.gate);
    const theta = op.theta ?? Math.PI / 2;
    if (op.gate === "SWAP") {
      if (op.q2 !== undefined) applySwap(sv, op.q, op.q2);
    } else if (info.twoQubit) {
      if (op.q2 !== undefined) applyMatrix(sv, op.q2, matrixFor(op.gate, theta), op.q);
    } else {
      applyMatrix(sv, op.q, matrixFor(op.gate, theta), null);
    }
  }
  return sv;
}

export function probabilities(sv: StateVector): number[] {
  return Array.from(sv.re, (r, i) => r * r + (sv.im[i] ?? 0) ** 2);
}

export function ket(i: number, n: number): string {
  return i.toString(2).padStart(n, "0");
}

/** Bloch vector of one qubit (its reduced state); length < 1 means the qubit is entangled. */
export function blochVector(sv: StateVector, q: number): { x: number; y: number; z: number } {
  const mask = 1 << (sv.n - 1 - q);
  let p0 = 0;
  let p1 = 0;
  let cr = 0;
  let ci = 0;
  for (let i = 0; i < sv.re.length; i++) {
    if (i & mask) continue;
    const j = i | mask;
    const r0 = sv.re[i] ?? 0;
    const i0 = sv.im[i] ?? 0;
    const r1 = sv.re[j] ?? 0;
    const i1 = sv.im[j] ?? 0;
    p0 += r0 * r0 + i0 * i0;
    p1 += r1 * r1 + i1 * i1;
    cr += r0 * r1 + i0 * i1;
    ci += i0 * r1 - r0 * i1;
  }
  return { x: 2 * cr, y: -2 * ci, z: p0 - p1 };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Simulated measurement: sample `shots` outcomes from the probabilities. */
export function sampleCounts(probs: number[], shots: number, seed: number): number[] {
  const rnd = mulberry32(seed);
  const counts = new Array<number>(probs.length).fill(0);
  for (let s = 0; s < shots; s++) {
    let r = rnd();
    let k = probs.length - 1;
    for (let i = 0; i < probs.length; i++) {
      r -= probs[i] ?? 0;
      if (r < 0) {
        k = i;
        break;
      }
    }
    counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts;
}

/** True when two states describe the same physics (equal up to a global phase). */
export function sameState(a: StateVector, b: StateVector, tol = 1e-6): boolean {
  if (a.n !== b.n) return false;
  let r = 0;
  let i = 0;
  for (let k = 0; k < a.re.length; k++) {
    const ar = a.re[k] ?? 0;
    const ai = a.im[k] ?? 0;
    const br = b.re[k] ?? 0;
    const bi = b.im[k] ?? 0;
    r += ar * br + ai * bi;
    i += ar * bi - ai * br;
  }
  return Math.abs(r * r + i * i - 1) < tol;
}

export function formatAmplitude(re: number, im: number): string {
  const f = (v: number) => (Math.abs(v) < 5e-4 ? 0 : v).toFixed(3);
  if (Math.abs(im) < 5e-4) return f(re);
  if (Math.abs(re) < 5e-4) return `${f(im)}i`;
  return `${f(re)} ${im < 0 ? "−" : "+"} ${f(Math.abs(im))}i`;
}

// ---------- Editing ----------

export function emptyCircuit(n: number): Circuit {
  return { n, init: new Array<0 | 1>(n).fill(0), ops: [] };
}

/** Rows an op occupies in its column (two-qubit gates block the wires between their ends). */
export function span(op: Pick<Op, "q" | "q2">): [number, number] {
  const b = op.q2 ?? op.q;
  return [Math.min(op.q, b), Math.max(op.q, b)];
}

function overlaps(c: Circuit, col: number, lo: number, hi: number, ignoreId?: string) {
  return c.ops.some((o) => {
    if (o.col !== col || o.id === ignoreId) return false;
    const [a, b] = span(o);
    return a <= hi && b >= lo;
  });
}

export function usedCols(c: Circuit): number {
  return c.ops.reduce((m, o) => Math.max(m, o.col + 1), 0);
}

/** Returns the circuit with the gate added, or null when it does not fit there. */
export function placeGate(c: Circuit, gate: GateId, col: number, q: number, id: string): Circuit | null {
  const info = gateInfo(gate);
  if (!Number.isInteger(col) || !Number.isInteger(q) || col < 0 || col >= MAX_COLS || q < 0 || q >= c.n) return null;
  let op: Op = { id, gate, col, q };
  if (info.twoQubit) {
    if (c.n < 2) return null;
    op = { ...op, q2: q < c.n - 1 ? q + 1 : q - 1 };
  }
  if (info.hasAngle) op = { ...op, theta: Math.PI / 2 };
  const [lo, hi] = span(op);
  if (overlaps(c, col, lo, hi)) return null;
  return { ...c, ops: [...c.ops, op] };
}

/** Returns the circuit with the op changed, or null when the change collides or is invalid. */
export function updateOp(c: Circuit, id: string, patch: { q2?: number; theta?: number }): Circuit | null {
  const cur = c.ops.find((o) => o.id === id);
  if (!cur) return null;
  const next: Op = { ...cur, ...patch };
  if (next.q2 !== undefined && (!Number.isInteger(next.q2) || next.q2 === next.q || next.q2 < 0 || next.q2 >= c.n)) return null;
  const [lo, hi] = span(next);
  if (overlaps(c, next.col, lo, hi, id)) return null;
  return { ...c, ops: c.ops.map((o) => (o.id === id ? next : o)) };
}

export function removeOp(c: Circuit, id: string): Circuit {
  return { ...c, ops: c.ops.filter((o) => o.id !== id) };
}

export function setQubits(c: Circuit, n: number): Circuit {
  const m = Math.max(1, Math.min(MAX_QUBITS, n));
  const init = Array.from({ length: m }, (_, i): 0 | 1 => c.init[i] ?? 0);
  const ops = c.ops.filter((o) => o.q < m && (o.q2 === undefined || o.q2 < m));
  return { n: m, init, ops };
}

export function toggleInit(c: Circuit, q: number): Circuit {
  return { ...c, init: c.init.map((v, i): 0 | 1 => (i === q ? (v === 1 ? 0 : 1) : v)) };
}

type Step = [gate: GateId, col: number, q: number, q2?: number | null, theta?: number];

/** Builds a circuit from a compact step list. */
export function build(n: number, steps: Step[], init?: (0 | 1)[]): Circuit {
  const ops = steps.map(([gate, col, q, q2, theta], i): Op => {
    let op: Op = { id: `s${i}`, gate, col, q };
    if (q2 !== undefined && q2 !== null) op = { ...op, q2 };
    if (theta !== undefined) op = { ...op, theta };
    return op;
  });
  return { n, init: init ?? new Array<0 | 1>(n).fill(0), ops };
}

// ---------- Sharing a circuit through the URL ----------

export function encodeCircuit(c: Circuit): string {
  const ops = sortedOps(c).map((o) =>
    [o.gate, o.col, o.q, o.q2 ?? "", o.theta === undefined ? "" : +o.theta.toFixed(5)].join(","),
  );
  return `${c.n}|${c.init.join("")}|${ops.join(";")}`;
}

export function decodeCircuit(text: string): Circuit | null {
  const [nRaw, initRaw, opsRaw] = text.split("|");
  const n = Number(nRaw);
  if (!Number.isInteger(n) || n < 1 || n > MAX_QUBITS || initRaw === undefined || initRaw.length !== n) return null;
  let c: Circuit = { n, init: Array.from(initRaw, (ch): 0 | 1 => (ch === "1" ? 1 : 0)), ops: [] };
  const parts = opsRaw ? opsRaw.split(";") : [];
  for (const [i, part] of parts.entries()) {
    const [g, colS, qS, q2S, thS] = part.split(",");
    const info = GATES.find((x) => x.id === g);
    if (!info) return null;
    const q = Number(qS);
    const col = Number(colS);
    if (!Number.isInteger(q) || !Number.isInteger(col) || q < 0 || q >= n || col < 0 || col >= MAX_COLS) return null;
    let op: Op = { id: `u${i}`, gate: info.id, col, q };
    if (info.twoQubit) {
      const q2 = Number(q2S);
      if (q2S === undefined || q2S === "" || !Number.isInteger(q2) || q2 < 0 || q2 >= n || q2 === q) return null;
      op = { ...op, q2 };
    }
    if (info.hasAngle) {
      const th = Number(thS);
      op = { ...op, theta: thS !== undefined && thS !== "" && Number.isFinite(th) ? th : Math.PI / 2 };
    }
    const [lo, hi] = span(op);
    if (overlaps(c, col, lo, hi)) return null;
    c = { ...c, ops: [...c.ops, op] };
  }
  return c;
}
