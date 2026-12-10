import type { Difficulty } from "@/components/kit";
import { build, type Circuit } from "@/lib/quantum/sim";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface LearningModule {
  id: string;
  title: string;
  icon: "atom" | "circle-dot" | "waves" | "link" | "square-function" | "workflow" | "gauge" | "binary";
  summary: string;
  level: Difficulty;
  minutes: number;
  theory: { heading: string; body: string }[];
  math: { label: string; formula: string; note: string }[];
  lab: { prompt: string; circuit: Circuit };
  quiz: QuizQuestion[];
}

export const MODULES: readonly LearningModule[] = [
  {
    id: "intro",
    title: "Introduction to Quantum Computing",
    icon: "atom",
    summary: "What quantum computers are, why they matter, and how they differ from classical machines.",
    level: "Beginner",
    minutes: 15,
    theory: [
      { heading: "A different kind of computer", body: "Classical computers store information in bits that are either 0 or 1. Quantum computers store information in qubits, which follow the rules of quantum mechanics. Those rules allow states that have no classical counterpart, and algorithms built on them can solve certain problems with far fewer steps." },
      { heading: "Three ideas to hold onto", body: "Superposition lets a qubit carry a blend of 0 and 1. Entanglement links qubits so their outcomes are correlated more strongly than any classical system allows. Interference lets an algorithm cancel wrong answers and reinforce right ones. Every quantum algorithm is a careful choreography of these three effects." },
      { heading: "What quantum computers are good at", body: "They are not faster at everything. The known advantages are for specific problems: factoring large numbers (Shor), searching unstructured data (Grover), simulating molecules and materials, and some optimisation and machine-learning tasks. Email and spreadsheets will stay classical." },
      { heading: "Where the field is today", body: "Current devices have tens to a few thousand noisy qubits. Errors limit how long a computation can run, so much research goes into error correction and into algorithms that tolerate noise. Simulators, like the one in this platform, let you learn the ideas exactly, without noise." },
    ],
    math: [
      { label: "Classical bit", formula: "b ∈ {0, 1}", note: "One of two definite values." },
      { label: "Qubit", formula: "|ψ⟩ = α|0⟩ + β|1⟩,  |α|² + |β|² = 1", note: "Two complex amplitudes whose squared sizes are probabilities." },
      { label: "State space of n qubits", formula: "dimension = 2ⁿ", note: "Ten qubits need 1,024 amplitudes; fifty need about 10¹⁵." },
    ],
    lab: { prompt: "This qubit starts in |0⟩. Run it, then drag an X gate onto the wire and run again to see it flip to |1⟩.", circuit: build(1, []) },
    quiz: [
      { q: "What is the basic unit of quantum information?", options: ["Bit", "Qubit", "Byte", "Photon"], answer: 1, why: "A qubit is the quantum counterpart of the classical bit." },
      { q: "How many amplitudes describe a 3-qubit state?", options: ["3", "6", "8", "9"], answer: 2, why: "n qubits need 2ⁿ amplitudes, and 2³ = 8." },
      { q: "Which is a known strength of quantum computers?", options: ["Faster web browsing", "Factoring large numbers", "Larger hard drives", "Better screen resolution"], answer: 1, why: "Shor's algorithm factors integers exponentially faster than the best known classical methods." },
    ],
  },
  {
    id: "qubits",
    title: "Qubits and Quantum States",
    icon: "circle-dot",
    summary: "State vectors, amplitudes, the Bloch sphere and how a single qubit is described.",
    level: "Beginner",
    minutes: 20,
    theory: [
      { heading: "The state vector", body: "A qubit's state is a vector with two complex entries, written α|0⟩ + β|1⟩. The basis states |0⟩ and |1⟩ play the role of the classical 0 and 1. The numbers α and β are called amplitudes." },
      { heading: "Amplitudes and probability", body: "You never observe an amplitude directly. When you measure, you get 0 with probability |α|² and 1 with probability |β|². Because the two must add to one, the state vector always has length one." },
      { heading: "The Bloch sphere", body: "Every single-qubit state can be drawn as a point on a sphere. The north pole is |0⟩, the south pole is |1⟩, and points on the equator are equal superpositions that differ only in phase. Gates are rotations of this sphere." },
      { heading: "Phase", body: "Two states can have the same measurement probabilities yet behave differently because their amplitudes have different relative phase. Phase is invisible to a single measurement but decisive for interference." },
    ],
    math: [
      { label: "Basis states", formula: "|0⟩ = (1, 0)ᵀ,  |1⟩ = (0, 1)ᵀ", note: "Column vectors." },
      { label: "Bloch parametrisation", formula: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩", note: "θ is the polar angle, φ the azimuth." },
      { label: "Born rule", formula: "P(0) = |α|²,  P(1) = |β|²", note: "Probabilities from amplitudes." },
    ],
    lab: { prompt: "RY rotates the qubit from the north pole towards the equator. Select the gate and change its angle to see the probabilities shift.", circuit: build(1, [["RY", 0, 0, null, Math.PI / 3]]) },
    quiz: [
      { q: "If α = 1/√2, what is the probability of measuring 0?", options: ["1/√2", "1/2", "1/4", "1"], answer: 1, why: "The probability is |α|² = 1/2." },
      { q: "Where is |1⟩ on the Bloch sphere?", options: ["North pole", "South pole", "Equator", "Centre"], answer: 1, why: "|0⟩ is the north pole and |1⟩ is the south pole." },
      { q: "What must always be true of α and β?", options: ["α = β", "α + β = 1", "|α|² + |β|² = 1", "α·β = 0"], answer: 2, why: "The probabilities of all outcomes add to one." },
    ],
  },
  {
    id: "superposition",
    title: "Superposition",
    icon: "waves",
    summary: "How a qubit can be in a blend of 0 and 1, and how the Hadamard gate creates it.",
    level: "Beginner",
    minutes: 20,
    theory: [
      { heading: "More than 'both at once'", body: "A qubit in superposition is not secretly 0 or 1. It is in a single definite quantum state that gives random outcomes when measured in the 0/1 basis. Measured in a different basis, the same state can give a certain result." },
      { heading: "The Hadamard gate", body: "Applying H to |0⟩ gives the state |+⟩ = (|0⟩ + |1⟩)/√2, an equal superposition. Applying H to |1⟩ gives |−⟩ = (|0⟩ − |1⟩)/√2. Both look like a fair coin when measured, but they differ in phase." },
      { heading: "Interference", body: "Apply H twice and you return to where you started. The two paths leading to |1⟩ carry opposite signs and cancel. This cancellation is interference, and it is how quantum algorithms remove wrong answers." },
      { heading: "Many qubits", body: "Hadamards on n qubits create an equal superposition of all 2ⁿ bit strings. Algorithms such as Grover and Deutsch-Jozsa start exactly this way." },
    ],
    math: [
      { label: "Hadamard matrix", formula: "H = (1/√2) [[1, 1], [1, −1]]", note: "Its own inverse: H·H = I." },
      { label: "Plus state", formula: "H|0⟩ = (|0⟩ + |1⟩)/√2 = |+⟩", note: "50/50 outcome." },
      { label: "Uniform superposition", formula: "H^{⊗n}|0…0⟩ = (1/√2ⁿ) Σₓ |x⟩", note: "Every bit string with equal weight." },
    ],
    lab: { prompt: "One H gives 50/50. Add a second H right after it and run again: interference brings the qubit back to |0⟩.", circuit: build(1, [["H", 0, 0]]) },
    quiz: [
      { q: "What does H do to |0⟩?", options: ["Leaves it unchanged", "Flips it to |1⟩", "Creates an equal superposition", "Measures it"], answer: 2, why: "H|0⟩ = (|0⟩ + |1⟩)/√2." },
      { q: "What is the result of applying H twice to |0⟩?", options: ["|0⟩", "|1⟩", "|+⟩", "A random state"], answer: 0, why: "H is its own inverse, so the amplitudes for |1⟩ cancel." },
      { q: "How do |+⟩ and |−⟩ differ?", options: ["Their probabilities", "Their relative phase", "Their number of qubits", "They are identical"], answer: 1, why: "Both give 50/50 outcomes; the sign of the |1⟩ amplitude differs." },
    ],
  },
  {
    id: "entanglement",
    title: "Quantum Entanglement",
    icon: "link",
    summary: "Correlations with no classical explanation: Bell states, GHZ states and what they enable.",
    level: "Intermediate",
    minutes: 25,
    theory: [
      { heading: "States that cannot be split", body: "Two qubits are entangled when their joint state cannot be written as one state for the first qubit times one state for the second. The pair has a definite description; the individual qubits do not." },
      { heading: "The Bell state", body: "A Hadamard followed by a CNOT turns |00⟩ into (|00⟩ + |11⟩)/√2. Each qubit alone looks like a fair coin, yet the two results always agree, however far apart the qubits are." },
      { heading: "No faster-than-light messages", body: "The correlation shows up only when the two parties compare results over a classical channel. Entanglement by itself cannot send information." },
      { heading: "A resource", body: "Entanglement powers teleportation, superdense coding, quantum key distribution and error correction. On the Bloch sphere, an entangled qubit's arrow shrinks toward the centre: its state alone is uncertain." },
    ],
    math: [
      { label: "Bell state", formula: "|Φ⁺⟩ = (|00⟩ + |11⟩)/√2", note: "Maximally entangled pair." },
      { label: "CNOT", formula: "CNOT|a, b⟩ = |a, a ⊕ b⟩", note: "Flips the target when the control is 1." },
      { label: "GHZ state", formula: "|GHZ⟩ = (|000⟩ + |111⟩)/√2", note: "Three-qubit entanglement." },
    ],
    lab: { prompt: "Run the Bell circuit: only 00 and 11 appear. Then remove the CNOT and compare.", circuit: build(2, [["H", 0, 0], ["CNOT", 1, 0, 1]]) },
    quiz: [
      { q: "Which gates create a Bell state from |00⟩?", options: ["X then X", "H then CNOT", "Z then SWAP", "T then S"], answer: 1, why: "H creates superposition on the control and CNOT copies the correlation to the target." },
      { q: "In |Φ⁺⟩, if the first qubit is measured as 1, the second is:", options: ["0", "1", "Random", "Destroyed"], answer: 1, why: "The only outcomes are 00 and 11." },
      { q: "Can entanglement alone send a message instantly?", options: ["Yes", "No", "Only over short distances", "Only with three qubits"], answer: 1, why: "A classical channel is still needed to make use of the correlation." },
    ],
  },
  {
    id: "gates",
    title: "Quantum Gates",
    icon: "square-function",
    summary: "The Pauli gates, Hadamard, phase gates, rotations and two-qubit gates as reversible operations.",
    level: "Intermediate",
    minutes: 30,
    theory: [
      { heading: "Gates are rotations", body: "A quantum gate is a unitary matrix: it preserves the length of the state vector and can always be undone. For a single qubit, every gate is a rotation of the Bloch sphere." },
      { heading: "The Pauli gates", body: "X flips |0⟩ and |1⟩, like a classical NOT. Z leaves |0⟩ alone and negates |1⟩, a phase flip. Y does both. Each is a half-turn about its axis." },
      { heading: "Phase and rotation gates", body: "S and T are quarter and eighth turns about the Z axis. RX, RY and RZ rotate by any angle you choose, which is what variational algorithms tune." },
      { heading: "Two-qubit gates", body: "CNOT flips a target when the control is 1 and is the standard way to create entanglement. SWAP exchanges two qubits. Together with single-qubit gates, CNOT is enough to build any quantum computation." },
    ],
    math: [
      { label: "Pauli-X", formula: "X = [[0, 1], [1, 0]]", note: "Bit flip." },
      { label: "Pauli-Z", formula: "Z = [[1, 0], [0, −1]]", note: "Phase flip." },
      { label: "Rotation about Y", formula: "RY(θ) = [[cos θ/2, −sin θ/2], [sin θ/2, cos θ/2]]", note: "Moves between |0⟩ and |1⟩." },
      { label: "Unitary condition", formula: "U†U = I", note: "Every gate is reversible." },
    ],
    lab: { prompt: "H·Z·H behaves exactly like X. Run it to see |0⟩ become |1⟩, then try replacing gates.", circuit: build(1, [["H", 0, 0], ["Z", 1, 0], ["H", 2, 0]]) },
    quiz: [
      { q: "Which gate is the quantum NOT?", options: ["H", "Z", "X", "T"], answer: 2, why: "X swaps |0⟩ and |1⟩." },
      { q: "What does Z do to |1⟩?", options: ["Turns it into |0⟩", "Multiplies it by −1", "Nothing", "Measures it"], answer: 1, why: "Z is a phase flip: Z|1⟩ = −|1⟩." },
      { q: "Why can every quantum gate be undone?", options: ["Gates are unitary", "Gates are slow", "Qubits are noisy", "Measurement resets them"], answer: 0, why: "Unitary matrices always have an inverse, their conjugate transpose." },
    ],
  },
  {
    id: "circuits",
    title: "Quantum Circuits",
    icon: "workflow",
    summary: "Reading and building circuit diagrams: wires, time order, depth and composition.",
    level: "Intermediate",
    minutes: 25,
    theory: [
      { heading: "Reading a circuit", body: "Each horizontal wire is a qubit and time runs left to right. Boxes on a wire are single-qubit gates; vertical lines join the qubits of a multi-qubit gate. The dot on a CNOT marks the control and ⊕ marks the target." },
      { heading: "Order matters", body: "Gates generally do not commute: H then X is not the same as X then H. As matrices, the leftmost gate in the diagram is applied first, so it is written rightmost in a product." },
      { heading: "Width and depth", body: "Width is the number of qubits. Depth is the number of time steps when gates on different qubits run in parallel. On noisy hardware, shallow circuits are more reliable." },
      { heading: "From diagram to code", body: "Every diagram corresponds line by line to a program. The Circuit Builder on this platform shows that code as you edit." },
    ],
    math: [
      { label: "Sequential gates", formula: "|ψ_out⟩ = Uₙ ⋯ U₂ U₁ |ψ_in⟩", note: "First gate acts first." },
      { label: "Parallel gates", formula: "(A ⊗ B)|a⟩|b⟩ = A|a⟩ ⊗ B|b⟩", note: "Tensor product for separate wires." },
      { label: "Circuit identity", formula: "H X H = Z", note: "Circuits can be simplified like algebra." },
    ],
    lab: { prompt: "This circuit builds a GHZ state step by step. Try moving the second CNOT earlier and see what changes.", circuit: build(3, [["H", 0, 0], ["CNOT", 1, 0, 1], ["CNOT", 2, 1, 2]]) },
    quiz: [
      { q: "In a circuit diagram, time flows:", options: ["Top to bottom", "Right to left", "Left to right", "Bottom to top"], answer: 2, why: "Gates on the left are applied first." },
      { q: "What does the filled dot on a CNOT mark?", options: ["The target", "The control", "A measurement", "A reset"], answer: 1, why: "The dot is the control; ⊕ is the target." },
      { q: "Circuit depth counts:", options: ["Qubits", "Total gates", "Time steps", "Measurements"], answer: 2, why: "Depth is the number of layers of gates that run one after another." },
    ],
  },
  {
    id: "measurement",
    title: "Quantum Measurement",
    icon: "gauge",
    summary: "The Born rule, collapse, repeated shots and why results come as histograms.",
    level: "Intermediate",
    minutes: 20,
    theory: [
      { heading: "Measurement gives classical bits", body: "Measuring a qubit returns 0 or 1. The probabilities come from the squared sizes of the amplitudes, a rule named after Max Born." },
      { heading: "Collapse", body: "After measurement the qubit is left in the state you observed. The superposition is gone, so measuring again gives the same answer." },
      { heading: "Shots", body: "Because single outcomes are random, a circuit is run many times. Each run is a shot, and the tally of outcomes is the histogram you see in the simulator. More shots give a closer match to the true probabilities." },
      { heading: "Partial measurement", body: "Measuring one qubit of an entangled pair also fixes the other. This is the mechanism behind teleportation and many error-correction schemes." },
    ],
    math: [
      { label: "Born rule", formula: "P(x) = |⟨x|ψ⟩|²", note: "Probability of outcome x." },
      { label: "Collapse", formula: "|ψ⟩ → |x⟩ after observing x", note: "The state updates to the result." },
      { label: "Sampling error", formula: "error ≈ 1/√shots", note: "Why 1,024 shots is a common default." },
    ],
    lab: { prompt: "RY(π/3) gives a 75/25 split. Run it and compare the exact probabilities with the 1,024-shot counts.", circuit: build(1, [["RY", 0, 0, null, Math.PI / 3]]) },
    quiz: [
      { q: "A qubit is in (√3/2)|0⟩ + (1/2)|1⟩. What is P(1)?", options: ["1/2", "1/4", "3/4", "√3/2"], answer: 1, why: "P(1) = (1/2)² = 1/4." },
      { q: "After measuring 1, an immediate second measurement gives:", options: ["0", "1", "Either, at random", "An error"], answer: 1, why: "The state collapsed to |1⟩." },
      { q: "Why do we run many shots?", options: ["To cool the qubits", "To estimate probabilities", "To add qubits", "To remove gates"], answer: 1, why: "Each shot is one random sample; many shots reveal the distribution." },
    ],
  },
  {
    id: "algorithms",
    title: "Quantum Algorithms",
    icon: "binary",
    summary: "How superposition, oracles and interference combine into Deutsch-Jozsa, Grover and beyond.",
    level: "Advanced",
    minutes: 35,
    theory: [
      { heading: "The common recipe", body: "Most quantum algorithms follow three steps: spread into a superposition of all inputs, apply an operation that marks the answer in the phases, then interfere so the answer becomes likely when measured." },
      { heading: "Oracles", body: "An oracle is a black-box circuit for a function f. Quantum algorithms are often measured by how many times they must call it. Deutsch-Jozsa needs one call where a classical method may need many." },
      { heading: "Amplitude amplification", body: "Grover's algorithm repeatedly flips the phase of the marked item and reflects all amplitudes about their average. Each round moves probability toward the answer, giving a quadratic speed-up for search." },
      { heading: "Fourier-based algorithms", body: "The quantum Fourier transform finds hidden periodicity. Shor's algorithm uses it to find the period of modular exponentiation, which leads directly to the factors of a number." },
    ],
    math: [
      { label: "Phase oracle", formula: "O_f |x⟩ = (−1)^{f(x)} |x⟩", note: "Marks solutions with a sign." },
      { label: "Grover iterations", formula: "k ≈ (π/4)·√N", note: "For one marked item among N." },
      { label: "QFT", formula: "|x⟩ → (1/√N) Σ_k e^{2πi·xk/N} |k⟩", note: "Quantum version of the discrete Fourier transform." },
    ],
    lab: { prompt: "This is one round of Grover's search on two qubits. Run it: the marked item 11 comes out every time.", circuit: build(2, [["H", 0, 0], ["H", 0, 1], ["CZ", 1, 0, 1], ["H", 2, 0], ["H", 2, 1], ["X", 3, 0], ["X", 3, 1], ["CZ", 4, 0, 1], ["X", 5, 0], ["X", 5, 1], ["H", 6, 0], ["H", 6, 1]]) },
    quiz: [
      { q: "Grover's algorithm gives what kind of speed-up?", options: ["None", "Quadratic", "Exponential", "Logarithmic"], answer: 1, why: "It needs about √N oracle calls instead of N." },
      { q: "What does a phase oracle do to a solution x?", options: ["Deletes it", "Multiplies its amplitude by −1", "Measures it", "Copies it"], answer: 1, why: "The sign flip is later turned into probability by interference." },
      { q: "Which subroutine is at the heart of Shor's algorithm?", options: ["Quantum Fourier transform", "SWAP test", "Teleportation", "Bell measurement"], answer: 0, why: "The QFT extracts the period of modular exponentiation." },
    ],
  },
];

export function moduleById(id: string): LearningModule | undefined {
  return MODULES.find((m) => m.id === id);
}

export const SECTION_IDS = ["theory", "math", "lab"] as const;
export type SectionId = (typeof SECTION_IDS)[number];
