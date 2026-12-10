import { build, type Circuit } from "./sim";

export interface Sample {
  id: string;
  name: string;
  description: string;
  circuit: Circuit;
}

const PI = Math.PI;

export const SAMPLES: readonly Sample[] = [
  {
    id: "hadamard",
    name: "Hadamard Circuit",
    description: "One Hadamard gate puts a qubit into an equal superposition: 50% |0⟩, 50% |1⟩.",
    circuit: build(1, [["H", 0, 0]]),
  },
  {
    id: "bell",
    name: "Bell State Circuit",
    description: "Hadamard then CNOT entangles two qubits: you only ever measure 00 or 11.",
    circuit: build(2, [["H", 0, 0], ["CNOT", 1, 0, 1]]),
  },
  {
    id: "teleportation",
    name: "Quantum Teleportation",
    description:
      "Qubit 0 is prepared with RY(1.2) and its state is moved onto qubit 2 through a shared Bell pair. Corrections use controlled gates instead of mid-circuit measurement.",
    circuit: build(3, [
      ["RY", 0, 0, null, 1.2],
      ["H", 0, 1],
      ["CNOT", 1, 1, 2],
      ["CNOT", 2, 0, 1],
      ["H", 3, 0],
      ["CNOT", 4, 1, 2],
      ["CZ", 5, 0, 2],
    ]),
  },
  {
    id: "ghz",
    name: "GHZ State Circuit",
    description: "Three qubits entangled together: the outcomes are 000 or 111, never a mix.",
    circuit: build(3, [["H", 0, 0], ["CNOT", 1, 0, 1], ["CNOT", 2, 1, 2]]),
  },
  {
    id: "deutsch-jozsa",
    name: "Deutsch-Jozsa (balanced oracle)",
    description: "The first two qubits read 11, which tells you the oracle f(x) = x₀ ⊕ x₁ is balanced in one query.",
    circuit: build(3, [
      ["X", 0, 2], ["H", 1, 0], ["H", 1, 1], ["H", 1, 2],
      ["CNOT", 2, 0, 2], ["CNOT", 3, 1, 2],
      ["H", 4, 0], ["H", 4, 1],
    ]),
  },
  {
    id: "grover",
    name: "Grover's Search (marks 11)",
    description: "One Grover iteration on two qubits finds the marked item 11 with certainty.",
    circuit: build(2, [
      ["H", 0, 0], ["H", 0, 1],
      ["CZ", 1, 0, 1],
      ["H", 2, 0], ["H", 2, 1], ["X", 3, 0], ["X", 3, 1],
      ["CZ", 4, 0, 1],
      ["X", 5, 0], ["X", 5, 1], ["H", 6, 0], ["H", 6, 1],
    ]),
  },
  {
    id: "qft",
    name: "Quantum Fourier Transform (3 qubits)",
    description: "The QFT applied to the basis state |100⟩: every outcome is equally likely, with the input encoded in the phases.",
    circuit: build(
      3,
      [
        ["H", 0, 0], ["CP", 1, 1, 0, PI / 2], ["CP", 2, 2, 0, PI / 4],
        ["H", 3, 1], ["CP", 4, 2, 1, PI / 2],
        ["H", 5, 2], ["SWAP", 6, 0, 2],
      ],
      [1, 0, 0],
    ),
  },
  {
    id: "shor",
    name: "Shor's Algorithm (period-finding core)",
    description:
      "Demo skeleton only: counting qubits in superposition followed by an inverse QFT. The modular-exponentiation block of the full algorithm is left out, so the register returns to 000.",
    circuit: build(3, [
      ["H", 0, 0], ["H", 0, 1], ["H", 0, 2],
      ["SWAP", 1, 0, 2],
      ["H", 2, 2], ["CP", 3, 2, 1, -PI / 2], ["H", 4, 1],
      ["CP", 5, 2, 0, -PI / 4], ["CP", 6, 1, 0, -PI / 2], ["H", 7, 0],
    ]),
  },
  {
    id: "bernstein-vazirani",
    name: "Bernstein-Vazirani (secret 101)",
    description: "The first three qubits read the hidden string 101 after a single oracle query.",
    circuit: build(4, [
      ["X", 0, 3], ["H", 1, 0], ["H", 1, 1], ["H", 1, 2], ["H", 1, 3],
      ["CNOT", 2, 0, 3], ["CNOT", 3, 2, 3],
      ["H", 4, 0], ["H", 4, 1], ["H", 4, 2],
    ]),
  },
  {
    id: "vqe",
    name: "VQE ansatz (example angles)",
    description: "A two-qubit hardware-efficient ansatz. In VQE a classical optimiser tunes these rotation angles to minimise energy.",
    circuit: build(2, [
      ["RY", 0, 0, null, 0.8], ["RY", 0, 1, null, 1.9],
      ["CNOT", 1, 0, 1],
      ["RY", 2, 0, null, 0.4], ["RY", 2, 1, null, -0.6],
    ]),
  },
  {
    id: "qaoa",
    name: "QAOA for MaxCut (one edge)",
    description: "One QAOA layer for a two-node graph with tuned angles: only the cut solutions 01 and 10 remain.",
    circuit: build(2, [
      ["H", 0, 0], ["H", 0, 1],
      ["CNOT", 1, 0, 1], ["RZ", 2, 1, null, -PI / 2], ["CNOT", 3, 0, 1],
      ["RX", 4, 0, null, (-3 * PI) / 4], ["RX", 4, 1, null, (-3 * PI) / 4],
    ]),
  },
];

export const CORE_SAMPLE_IDS: readonly string[] = ["hadamard", "bell", "teleportation", "ghz"];

export function sampleById(id: string): Sample | undefined {
  return SAMPLES.find((s) => s.id === id);
}
