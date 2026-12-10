import type { Difficulty } from "@/components/kit";

export interface Algorithm {
  id: string;
  /** Matching sample circuit in the simulator. */
  sampleId: string;
  name: string;
  tagline: string;
  level: Difficulty;
  speedup: string;
  overview: string;
  principle: string;
  steps: string[];
  code: string;
  applications: string[];
}

export const ALGORITHMS: readonly Algorithm[] = [
  {
    id: "deutsch-jozsa",
    sampleId: "deutsch-jozsa",
    name: "Deutsch-Jozsa Algorithm",
    tagline: "Decide if a function is constant or balanced with one query.",
    level: "Beginner",
    speedup: "Exponential (query count)",
    overview: "Given a black-box function on n bits that is promised to be either constant or balanced, Deutsch-Jozsa tells which with a single evaluation. A deterministic classical method may need 2ⁿ⁻¹ + 1 evaluations.",
    principle: "Phase kickback writes f(x) into the sign of each input's amplitude. A final layer of Hadamards makes those signs interfere: for a constant function everything returns to |0…0⟩, for a balanced one that outcome cancels completely.",
    steps: ["Put the ancilla in |1⟩ and apply H to every qubit.", "Apply the oracle once; it flips the sign of inputs where f(x) = 1.", "Apply H to the input qubits again.", "Measure the inputs: all zeros means constant, anything else means balanced."],
    code: `from qiskit import QuantumCircuit

qc = QuantumCircuit(3, 2)
qc.x(2)
qc.h([0, 1, 2])
# balanced oracle: f(x) = x0 XOR x1
qc.cx(0, 2)
qc.cx(1, 2)
qc.h([0, 1])
qc.measure([0, 1], [0, 1])`,
    applications: ["Teaching example of quantum advantage", "Blueprint for oracle-based algorithms", "Benchmarking small devices"],
  },
  {
    id: "grover",
    sampleId: "grover",
    name: "Grover's Search Algorithm",
    tagline: "Find a marked item among N in about √N steps.",
    level: "Intermediate",
    speedup: "Quadratic",
    overview: "Grover's algorithm searches an unstructured list. Where a classical search checks N/2 items on average, Grover needs roughly (π/4)√N oracle calls.",
    principle: "Each iteration has two reflections. The oracle flips the sign of the marked state; the diffusion operator reflects every amplitude about the average. Together they rotate the state toward the answer.",
    steps: ["Create a uniform superposition with Hadamards.", "Oracle: flip the phase of the marked item.", "Diffusion: H on all, flip the phase of |0…0⟩, H on all.", "Repeat about (π/4)√N times, then measure."],
    code: `from qiskit import QuantumCircuit

qc = QuantumCircuit(2)
qc.h([0, 1])
qc.cz(0, 1)          # oracle marks |11>
qc.h([0, 1])         # diffusion
qc.x([0, 1])
qc.cz(0, 1)
qc.x([0, 1])
qc.h([0, 1])
qc.measure_all()`,
    applications: ["Database and constraint search", "Speeding up brute-force key search", "Subroutine in optimisation algorithms"],
  },
  {
    id: "shor",
    sampleId: "shor",
    name: "Shor's Algorithm",
    tagline: "Factor integers in polynomial time.",
    level: "Advanced",
    speedup: "Exponential",
    overview: "Shor's algorithm finds the prime factors of an integer N exponentially faster than the best known classical algorithms, which is why it threatens RSA encryption.",
    principle: "Factoring reduces to finding the period r of f(x) = aˣ mod N. A counting register in superposition controls modular exponentiation, and an inverse quantum Fourier transform turns the hidden period into a measurable peak.",
    steps: ["Pick a random a coprime to N.", "Put the counting register in superposition.", "Apply controlled modular exponentiation aˣ mod N.", "Apply the inverse QFT to the counting register and measure.", "Use continued fractions to get r, then gcd(a^{r/2} ± 1, N) gives factors."],
    code: `from qiskit import QuantumCircuit
from qiskit.circuit.library import QFT

n_count = 3
qc = QuantumCircuit(n_count + 4, n_count)
qc.h(range(n_count))
qc.x(n_count)
# controlled-U^(2^k) blocks for a^x mod N go here
qc.append(QFT(n_count, inverse=True), range(n_count))
qc.measure(range(n_count), range(n_count))`,
    applications: ["Breaking RSA and elliptic-curve cryptography", "Motivation for post-quantum cryptography", "Period finding and discrete logarithms"],
  },
  {
    id: "teleportation",
    sampleId: "teleportation",
    name: "Quantum Teleportation",
    tagline: "Move a qubit's state using entanglement and two classical bits.",
    level: "Intermediate",
    speedup: "Communication protocol",
    overview: "Teleportation transfers an unknown quantum state from one party to another without sending the qubit itself. It uses one shared Bell pair and two classical bits.",
    principle: "The sender performs a Bell measurement on the message qubit and their half of the pair. That measurement projects the receiver's qubit onto the message state up to a known correction, which the two classical bits identify.",
    steps: ["Share a Bell pair between sender and receiver.", "Sender applies CNOT then H to the message and their half.", "Sender measures both qubits and sends the two bits.", "Receiver applies X and/or Z according to the bits."],
    code: `from qiskit import QuantumCircuit

qc = QuantumCircuit(3)
qc.ry(1.2, 0)        # message state
qc.h(1)
qc.cx(1, 2)          # Bell pair
qc.cx(0, 1)
qc.h(0)
qc.cx(1, 2)          # X correction
qc.cz(0, 2)          # Z correction`,
    applications: ["Quantum networks and repeaters", "Moving states between processor modules", "Gate teleportation in fault-tolerant computing"],
  },
  {
    id: "qft",
    sampleId: "qft",
    name: "Quantum Fourier Transform (QFT)",
    tagline: "The Fourier transform on amplitudes, in O(n²) gates.",
    level: "Advanced",
    speedup: "Exponential (as a subroutine)",
    overview: "The QFT maps basis states to states whose phases encode a Fourier series. It uses about n² gates on n qubits, while the classical fast Fourier transform on 2ⁿ numbers needs n·2ⁿ operations.",
    principle: "Each qubit receives a Hadamard followed by controlled phase rotations from the qubits below it, with angles halving each time. A final set of swaps reverses the qubit order.",
    steps: ["Apply H to the first qubit.", "Apply controlled phase rotations of π/2, π/4, … from the following qubits.", "Repeat for each remaining qubit.", "Swap qubits to reverse their order."],
    code: `from math import pi
from qiskit import QuantumCircuit

qc = QuantumCircuit(3)
qc.h(0)
qc.cp(pi / 2, 1, 0)
qc.cp(pi / 4, 2, 0)
qc.h(1)
qc.cp(pi / 2, 2, 1)
qc.h(2)
qc.swap(0, 2)`,
    applications: ["Phase estimation", "Shor's algorithm", "Quantum arithmetic and simulation"],
  },
  {
    id: "bernstein-vazirani",
    sampleId: "bernstein-vazirani",
    name: "Bernstein-Vazirani Algorithm",
    tagline: "Learn a hidden bit string in a single query.",
    level: "Beginner",
    speedup: "Linear to constant (queries)",
    overview: "A function computes f(x) = s·x mod 2 for a secret string s. Classically you need one query per bit of s. Bernstein-Vazirani recovers all of s with one query.",
    principle: "With the ancilla in |−⟩, the oracle kicks back a sign (−1)^{s·x}. That is exactly the Hadamard transform of |s⟩, so applying Hadamards again reveals s directly.",
    steps: ["Prepare the ancilla in |1⟩ and apply H to all qubits.", "Apply the oracle: a CNOT from each input where s has a 1.", "Apply H to the input qubits.", "Measure the inputs to read s."],
    code: `from qiskit import QuantumCircuit

secret = "101"
n = len(secret)
qc = QuantumCircuit(n + 1, n)
qc.x(n)
qc.h(range(n + 1))
for i, bit in enumerate(secret):
    if bit == "1":
        qc.cx(i, n)
qc.h(range(n))
qc.measure(range(n), range(n))`,
    applications: ["Demonstrating phase kickback", "Testing hardware fidelity", "Foundation for Simon's algorithm"],
  },
  {
    id: "vqe",
    sampleId: "vqe",
    name: "Variational Quantum Eigensolver (VQE)",
    tagline: "A hybrid loop that finds ground-state energies.",
    level: "Advanced",
    speedup: "Heuristic, hardware-friendly",
    overview: "VQE estimates the lowest energy of a Hamiltonian, such as a molecule's. A short parameterised circuit prepares a trial state, and a classical optimiser adjusts the parameters to lower the measured energy.",
    principle: "The variational principle guarantees that the measured energy of any trial state is at least the true ground energy. Minimising it over the circuit's parameters therefore approaches the ground state from above.",
    steps: ["Choose an ansatz circuit with adjustable rotation angles.", "Prepare the state and measure the Hamiltonian's terms.", "Feed the energy to a classical optimiser.", "Update the angles and repeat until the energy converges."],
    code: `from qiskit import QuantumCircuit
from qiskit.circuit import ParameterVector

theta = ParameterVector("θ", 4)
ansatz = QuantumCircuit(2)
ansatz.ry(theta[0], 0)
ansatz.ry(theta[1], 1)
ansatz.cx(0, 1)
ansatz.ry(theta[2], 0)
ansatz.ry(theta[3], 1)
# a classical optimiser tunes θ to minimise <H>`,
    applications: ["Quantum chemistry and drug discovery", "Materials science", "Near-term noisy devices"],
  },
  {
    id: "qaoa",
    sampleId: "qaoa",
    name: "Quantum Approximate Optimization Algorithm (QAOA)",
    tagline: "Approximate answers to combinatorial optimisation problems.",
    level: "Advanced",
    speedup: "Heuristic",
    overview: "QAOA tackles problems such as MaxCut by alternating two kinds of layers: one that encodes the cost function in phases, and one that mixes amplitudes between candidate solutions.",
    principle: "Starting from a uniform superposition, cost layers with angle γ and mixer layers with angle β steer probability toward low-cost bit strings. A classical optimiser tunes the angles; more layers give better approximations.",
    steps: ["Start in a uniform superposition.", "Apply the cost layer: a ZZ rotation for each edge of the graph.", "Apply the mixer layer: RX on every qubit.", "Measure, evaluate the cost, tune γ and β, and repeat."],
    code: `from math import pi
from qiskit import QuantumCircuit

gamma, beta = -pi / 2, -3 * pi / 4
qc = QuantumCircuit(2)
qc.h([0, 1])
qc.cx(0, 1)          # cost layer for edge (0, 1)
qc.rz(gamma, 1)
qc.cx(0, 1)
qc.rx(beta, [0, 1])  # mixer layer
qc.measure_all()`,
    applications: ["MaxCut and graph partitioning", "Scheduling and routing", "Portfolio optimisation"],
  },
];

export function algorithmById(id: string): Algorithm | undefined {
  return ALGORITHMS.find((a) => a.id === id);
}
