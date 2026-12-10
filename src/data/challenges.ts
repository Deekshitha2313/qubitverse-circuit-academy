import type { Difficulty } from "@/components/kit";
import { build, type Circuit } from "@/lib/quantum/sim";

export type ChallengeCategory = "quiz" | "gate" | "circuit" | "code";

interface Base {
  id: string;
  category: ChallengeCategory;
  title: string;
  level: Difficulty;
  prompt: string;
  explain: string;
}

export interface ChoiceChallenge extends Base {
  category: "quiz" | "gate";
  /** Matrix or symbol shown for gate identification. */
  figure?: string;
  options: string[];
  answer: number;
}

export interface CircuitChallenge extends Base {
  category: "circuit";
  qubits: number;
  /** Any circuit producing the same state as this one counts as correct. */
  target: Circuit;
}

export interface CodeChallenge extends Base {
  category: "code";
  before: string;
  after: string;
  /** Accepted lines, compared without spaces. */
  accepted: string[];
}

export type Challenge = ChoiceChallenge | CircuitChallenge | CodeChallenge;

export const CATEGORY_LABEL: Record<ChallengeCategory, string> = {
  quiz: "Quiz",
  gate: "Gate identification",
  circuit: "Circuit building",
  code: "Code challenge",
};

export const CHALLENGES: readonly Challenge[] = [
  { id: "quiz-superposition", category: "quiz", title: "Superposition check", level: "Beginner", prompt: "A qubit is in the state (|0⟩ + |1⟩)/√2. What is the probability of measuring 1?", options: ["0", "1/4", "1/2", "1"], answer: 2, explain: "Each amplitude is 1/√2, and its square is 1/2." },
  { id: "quiz-entangle", category: "quiz", title: "Spot the entangled state", level: "Intermediate", prompt: "Which of these two-qubit states is entangled?", options: ["|00⟩", "(|00⟩ + |01⟩)/√2", "(|00⟩ + |11⟩)/√2", "|11⟩"], answer: 2, explain: "(|00⟩ + |11⟩)/√2 cannot be written as a product of single-qubit states. Option two factors as |0⟩ ⊗ |+⟩." },
  { id: "quiz-grover", category: "quiz", title: "Grover's scaling", level: "Advanced", prompt: "Searching 1,000,000 items for one marked entry, about how many Grover iterations are needed?", options: ["About 20", "About 785", "About 500,000", "About 1,000,000"], answer: 1, explain: "(π/4)·√1,000,000 ≈ 785." },
  { id: "gate-x", category: "gate", title: "Name this matrix", level: "Beginner", prompt: "Which gate has this matrix?", figure: "[ 0  1 ]\n[ 1  0 ]", options: ["Hadamard", "Pauli-X", "Pauli-Z", "S Gate"], answer: 1, explain: "It swaps the two basis states: the Pauli-X, or NOT, gate." },
  { id: "gate-h", category: "gate", title: "Name this matrix", level: "Beginner", prompt: "Which gate has this matrix?", figure: "1/√2 · [ 1   1 ]\n       [ 1  −1 ]", options: ["Hadamard", "Pauli-Y", "T Gate", "SWAP"], answer: 0, explain: "The Hadamard gate maps |0⟩ to |+⟩ and |1⟩ to |−⟩." },
  { id: "gate-s", category: "gate", title: "Name this matrix", level: "Intermediate", prompt: "Which gate has this matrix?", figure: "[ 1  0 ]\n[ 0  i ]", options: ["Pauli-Z", "T Gate", "S Gate", "RX(π)"], answer: 2, explain: "S multiplies |1⟩ by i, a quarter turn about Z. Z would give −1 and T would give e^{iπ/4}." },
  { id: "gate-cnot", category: "gate", title: "Name this action", level: "Intermediate", prompt: "Which gate performs this mapping?", figure: "|00⟩ → |00⟩\n|01⟩ → |01⟩\n|10⟩ → |11⟩\n|11⟩ → |10⟩", options: ["SWAP", "CNOT", "Controlled-Z", "Hadamard"], answer: 1, explain: "The second qubit flips only when the first is 1: a CNOT with qubit 0 as control." },
  { id: "circuit-one", category: "circuit", title: "Flip it", level: "Beginner", prompt: "Build a one-qubit circuit that turns |0⟩ into |1⟩.", qubits: 1, target: build(1, [["X", 0, 0]]), explain: "A single X gate does it. Y, or H·Z·H, also reach |1⟩ up to a global phase." },
  { id: "circuit-bell", category: "circuit", title: "Make a Bell pair", level: "Intermediate", prompt: "Build a two-qubit circuit that produces (|00⟩ + |11⟩)/√2.", qubits: 2, target: build(2, [["H", 0, 0], ["CNOT", 1, 0, 1]]), explain: "H on one qubit, then a CNOT controlled by it." },
  { id: "circuit-ghz", category: "circuit", title: "Three-way entanglement", level: "Advanced", prompt: "Build a three-qubit circuit that produces the GHZ state (|000⟩ + |111⟩)/√2.", qubits: 3, target: build(3, [["H", 0, 0], ["CNOT", 1, 0, 1], ["CNOT", 2, 1, 2]]), explain: "H on one qubit, then CNOTs that spread the correlation to the other two." },
  { id: "code-h", category: "code", title: "Complete the superposition", level: "Beginner", prompt: "Fill in the missing Qiskit line so qubit 0 ends in an equal superposition.", before: "qc = QuantumCircuit(1)", after: "qc.measure_all()", accepted: ["qc.h(0)"], explain: "qc.h(0) applies a Hadamard to qubit 0." },
  { id: "code-bell", category: "code", title: "Finish the Bell state", level: "Intermediate", prompt: "Fill in the missing Qiskit line that entangles qubit 1 with qubit 0.", before: "qc = QuantumCircuit(2)\nqc.h(0)", after: "qc.measure_all()", accepted: ["qc.cx(0,1)", "qc.cnot(0,1)"], explain: "qc.cx(0, 1) is a CNOT with qubit 0 as control and qubit 1 as target." },
  { id: "code-ry", category: "code", title: "Rotate by π", level: "Advanced", prompt: "Fill in the missing Qiskit line that rotates qubit 0 about the Y axis by pi (the variable pi is already imported).", before: "from math import pi\nqc = QuantumCircuit(1)", after: "qc.measure_all()", accepted: ["qc.ry(pi,0)"], explain: "qc.ry(pi, 0): the angle comes first, then the qubit." },
];
