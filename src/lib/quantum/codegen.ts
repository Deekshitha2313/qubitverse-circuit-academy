import { type Circuit, sortedOps } from "./sim";

export type BackendId = "qiskit" | "pennylane" | "cirq" | "qbraid";

export const BACKENDS: readonly { id: BackendId; name: string; note: string }[] = [
  { id: "qiskit", name: "Qiskit Aer", note: "IBM's high-performance simulator" },
  { id: "pennylane", name: "PennyLane", note: "Differentiable quantum programming" },
  { id: "cirq", name: "Cirq", note: "Google's circuit framework" },
  { id: "qbraid", name: "qBraid", note: "Cross-framework runtime" },
];

const a = (t: number | undefined) => (t ?? Math.PI / 2).toFixed(4);

function qiskitBody(c: Circuit): string[] {
  const out = [`qc = QuantumCircuit(${c.n})`];
  c.init.forEach((v, q) => v === 1 && out.push(`qc.x(${q})  # start qubit ${q} in |1>`));
  for (const o of sortedOps(c)) {
    switch (o.gate) {
      case "CNOT": out.push(`qc.cx(${o.q}, ${o.q2})`); break;
      case "CZ": out.push(`qc.cz(${o.q}, ${o.q2})`); break;
      case "CP": out.push(`qc.cp(${a(o.theta)}, ${o.q}, ${o.q2})`); break;
      case "SWAP": out.push(`qc.swap(${o.q}, ${o.q2})`); break;
      case "RX": case "RY": case "RZ": out.push(`qc.${o.gate.toLowerCase()}(${a(o.theta)}, ${o.q})`); break;
      default: out.push(`qc.${o.gate.toLowerCase()}(${o.q})`);
    }
  }
  return out;
}

function qiskit(c: Circuit, shots: number): string {
  return [
    "from qiskit import QuantumCircuit",
    "from qiskit_aer import AerSimulator",
    "",
    ...qiskitBody(c),
    "qc.measure_all()",
    "",
    `result = AerSimulator().run(qc, shots=${shots}).result()`,
    "print(result.get_counts())",
  ].join("\n");
}

function pennylane(c: Circuit, shots: number): string {
  const body: string[] = [];
  c.init.forEach((v, q) => v === 1 && body.push(`qml.PauliX(wires=${q})  # start qubit ${q} in |1>`));
  for (const o of sortedOps(c)) {
    switch (o.gate) {
      case "H": body.push(`qml.Hadamard(wires=${o.q})`); break;
      case "X": case "Y": case "Z": body.push(`qml.Pauli${o.gate}(wires=${o.q})`); break;
      case "S": case "T": body.push(`qml.${o.gate}(wires=${o.q})`); break;
      case "RX": case "RY": case "RZ": body.push(`qml.${o.gate}(${a(o.theta)}, wires=${o.q})`); break;
      case "CNOT": case "CZ": case "SWAP": body.push(`qml.${o.gate}(wires=[${o.q}, ${o.q2}])`); break;
      case "CP": body.push(`qml.ControlledPhaseShift(${a(o.theta)}, wires=[${o.q}, ${o.q2}])`); break;
    }
  }
  return [
    "import pennylane as qml",
    "",
    `dev = qml.device("default.qubit", wires=${c.n}, shots=${shots})`,
    "",
    "@qml.qnode(dev)",
    "def circuit():",
    ...body.map((l) => `    ${l}`),
    "    return qml.counts()",
    "",
    "print(circuit())",
  ].join("\n");
}

function cirq(c: Circuit, shots: number): string {
  const body: string[] = [];
  c.init.forEach((v, q) => v === 1 && body.push(`cirq.X(q[${q}]),  # start qubit ${q} in |1>`));
  for (const o of sortedOps(c)) {
    switch (o.gate) {
      case "RX": case "RY": case "RZ": body.push(`cirq.${o.gate.toLowerCase()}(${a(o.theta)})(q[${o.q}]),`); break;
      case "CNOT": case "CZ": case "SWAP": body.push(`cirq.${o.gate}(q[${o.q}], q[${o.q2}]),`); break;
      case "CP": body.push(`cirq.CZPowGate(exponent=${a(o.theta)} / 3.141592653589793)(q[${o.q}], q[${o.q2}]),`); break;
      default: body.push(`cirq.${o.gate}(q[${o.q}]),`);
    }
  }
  return [
    "import cirq",
    "",
    `q = cirq.LineQubit.range(${c.n})`,
    "circuit = cirq.Circuit(",
    ...body.map((l) => `    ${l}`),
    '    cirq.measure(*q, key="m"),',
    ")",
    "",
    `result = cirq.Simulator().run(circuit, repetitions=${shots})`,
    'print(result.histogram(key="m"))',
  ].join("\n");
}

function qbraid(c: Circuit, shots: number): string {
  return [
    "from qiskit import QuantumCircuit",
    "from qbraid.runtime import QbraidProvider",
    "",
    ...qiskitBody(c),
    "qc.measure_all()",
    "",
    "provider = QbraidProvider()",
    'device = provider.get_device("qbraid_qir_simulator")',
    `job = device.run(qc, shots=${shots})`,
    "print(job.result().data.get_counts())",
  ].join("\n");
}

export function generateCode(c: Circuit, backend: BackendId, shots = 1024): string {
  switch (backend) {
    case "qiskit": return qiskit(c, shots);
    case "pennylane": return pennylane(c, shots);
    case "cirq": return cirq(c, shots);
    case "qbraid": return qbraid(c, shots);
  }
}
