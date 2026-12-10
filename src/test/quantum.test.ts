import { describe, expect, it } from "vitest";
import { blochVector, build, decodeCircuit, emptyCircuit, encodeCircuit, placeGate, probabilities, sameState, simulate } from "@/lib/quantum/sim";
import { sampleById, SAMPLES } from "@/lib/quantum/samples";
import { CHALLENGES } from "@/data/challenges";
import { codeMatches, computeBadges, currentStreak, modulePercent } from "@/lib/scoring";

const probsOf = (id: string) => probabilities(simulate(sampleById(id)!.circuit));

describe("simulator", () => {
  it("Hadamard gives 50/50", () => {
    const p = probsOf("hadamard");
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[1]).toBeCloseTo(0.5);
  });
  it("Bell state measures only 00 and 11", () => {
    const p = probsOf("bell");
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[3]).toBeCloseTo(0.5);
    expect((p[1] ?? 0) + (p[2] ?? 0)).toBeCloseTo(0);
  });
  it("GHZ state measures only 000 and 111", () => {
    const p = probsOf("ghz");
    expect(p[0]).toBeCloseTo(0.5);
    expect(p[7]).toBeCloseTo(0.5);
  });
  it("teleportation moves the RY(1.2) state onto qubit 2", () => {
    const b = blochVector(simulate(sampleById("teleportation")!.circuit), 2);
    expect(b.x).toBeCloseTo(Math.sin(1.2));
    expect(b.z).toBeCloseTo(Math.cos(1.2));
  });
  it("Grover finds the marked item 11", () => {
    expect(probsOf("grover")[3]).toBeCloseTo(1);
  });
  it("H Z H equals X up to phase", () => {
    expect(sameState(simulate(build(1, [["H", 0, 0], ["Z", 1, 0], ["H", 2, 0]])), simulate(build(1, [["X", 0, 0]])))).toBe(true);
  });
  it("an entangled qubit has a zero-length Bloch vector", () => {
    const b = blochVector(simulate(sampleById("bell")!.circuit), 0);
    expect(Math.hypot(b.x, b.y, b.z)).toBeCloseTo(0);
  });
  it("rejects a gate on an occupied cell and two-qubit gates on one qubit", () => {
    const c = placeGate(emptyCircuit(2), "H", 0, 0, "a")!;
    expect(placeGate(c, "X", 0, 0, "b")).toBeNull();
    expect(placeGate(emptyCircuit(1), "CNOT", 0, 0, "c")).toBeNull();
  });
  it("round-trips every sample through the URL format", () => {
    for (const s of SAMPLES) {
      const back = decodeCircuit(encodeCircuit(s.circuit));
      expect(back).not.toBeNull();
      expect(sameState(simulate(back!), simulate(s.circuit))).toBe(true);
    }
    expect(decodeCircuit("9|000|")).toBeNull();
    expect(decodeCircuit("2|00|CNOT,0,0,0,")).toBeNull();
  });
});

describe("scoring", () => {
  it("module progress is 20% per section plus 40% for the quiz", () => {
    expect(modulePercent(0, null, 3)).toBe(0);
    expect(modulePercent(3, null, 3)).toBe(60);
    expect(modulePercent(3, 3, 3)).toBe(100);
    expect(modulePercent(1, 1, 2)).toBe(40);
  });
  it("accepts code answers regardless of spacing", () => {
    expect(codeMatches(" qc.cx( 0 , 1 ) ", ["qc.cx(0,1)"])).toBe(true);
    expect(codeMatches("qc.cx(1,0)", ["qc.cx(0,1)"])).toBe(false);
    expect(codeMatches("", ["qc.h(0)"])).toBe(false);
  });
  it("counts consecutive active days", () => {
    const now = new Date(2026, 11, 9, 12);
    const at = (d: number) => new Date(2026, 11, d, 10).toISOString();
    expect(currentStreak([at(9), at(8), at(7), at(5)], now)).toBe(3);
    expect(currentStreak([at(8), at(7)], now)).toBe(2);
    expect(currentStreak([at(6)], now)).toBe(0);
  });
  it("awards badges from saved results", () => {
    const b = computeBadges(
      [{ module_id: "intro", percent: 100, quiz_score: 3, quiz_total: 3 }],
      [{ challenge_id: "circuit-bell", category: "circuit", score: 20, max_score: 20 }],
      1,
      8,
    );
    const earned = b.filter((x) => x.earned).map((x) => x.id);
    expect(earned).toEqual(["first-steps", "quiz-ace", "circuit-architect"]);
  });
  it("every circuit challenge target is reachable and distinct from the empty circuit", () => {
    for (const ch of CHALLENGES) {
      if (ch.category !== "circuit") continue;
      expect(ch.target.n).toBe(ch.qubits);
      expect(sameState(simulate(ch.target), simulate(emptyCircuit(ch.qubits)))).toBe(false);
    }
  });
});
