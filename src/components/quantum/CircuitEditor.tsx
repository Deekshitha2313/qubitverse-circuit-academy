import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  GATES,
  MAX_COLS,
  gateInfo,
  placeGate,
  removeOp,
  span,
  toggleInit,
  updateOp,
  usedCols,
  type Circuit,
  type GateId,
  type Op,
} from "@/lib/quantum/sim";

const LABEL = 68;
const CELL = 54;
const ROW = 58;
const BOX = 38;

const angleText = (t: number | undefined) => `${((t ?? Math.PI / 2) / Math.PI).toFixed(2)}π`;

function opLabel(op: Op): string {
  const info = gateInfo(op.gate);
  if (op.gate === "SWAP") return `${info.name} between qubits ${op.q} and ${op.q2}, step ${op.col + 1}`;
  if (info.twoQubit) return `${info.name} control qubit ${op.q}, target qubit ${op.q2}, step ${op.col + 1}`;
  return `${info.name} on qubit ${op.q}, step ${op.col + 1}`;
}

function GateBox({ children, round = false, selected = false }: { children: ReactNode; round?: boolean; selected?: boolean }) {
  return (
    <span
      className={cn(
        "flex flex-col items-center justify-center border bg-midnight font-mono text-sm font-semibold leading-none text-foreground",
        round ? "rounded-full border-cyan text-cyan" : "rounded-lg border-purple shadow-glow",
        selected && "border-cyan ring-2 ring-cyan",
      )}
      style={{ width: BOX, height: BOX }}
    >
      {children}
    </span>
  );
}

function OpGlyph({ op, selected }: { op: Op; selected: boolean }) {
  const info = gateInfo(op.gate);
  const [lo, hi] = span(op);
  const y = (q: number) => (q - lo) * ROW + ROW / 2;
  const angle = info.hasAngle && <span className="mt-0.5 text-[9px] font-normal text-lavender">{angleText(op.theta)}</span>;
  if (!info.twoQubit || op.q2 === undefined) {
    return (
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <GateBox selected={selected}>
          {info.symbol}
          {angle}
        </GateBox>
      </span>
    );
  }
  const isSwap = op.gate === "SWAP";
  return (
    <>
      <span className="absolute left-1/2 w-0.5 -translate-x-1/2 bg-cyan" style={{ top: y(lo), height: (hi - lo) * ROW }} />
      <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: y(op.q) }}>
        {isSwap ? (
          <GateBox round selected={selected}>×</GateBox>
        ) : (
          <span className={cn("block size-3.5 rounded-full bg-cyan", selected && "ring-2 ring-cyan ring-offset-2 ring-offset-space")} />
        )}
      </span>
      <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: y(op.q2) }}>
        <GateBox round={op.gate === "CNOT" || isSwap} selected={selected}>
          {isSwap ? "×" : info.symbol}
          {angle}
        </GateBox>
      </span>
    </>
  );
}

interface Props {
  circuit: Circuit;
  /** Leave out for a read-only diagram. */
  onChange?: (c: Circuit) => void;
}

export function CircuitEditor({ circuit, onChange }: Props) {
  const readOnly = !onChange;
  const [armed, setArmed] = useState<GateId | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const nextId = useRef(0);
  const used = usedCols(circuit);
  const cols = readOnly ? Math.max(used, 1) : Math.min(MAX_COLS, Math.max(8, used + 2));
  const selected = circuit.ops.find((o) => o.id === selectedId) ?? null;

  const place = (gate: GateId, col: number, q: number) => {
    if (!onChange) return;
    nextId.current += 1;
    const id = `g${nextId.current}-${circuit.ops.length}-${col}-${q}`;
    const next = placeGate(circuit, gate, col, q, id);
    if (!next) {
      toast.error(gateInfo(gate).twoQubit && circuit.n < 2 ? "This gate needs at least two qubits." : "That spot is already taken.");
      return;
    }
    onChange(next);
    setSelectedId(id);
  };

  const onDrop = (e: DragEvent, col: number, q: number) => {
    e.preventDefault();
    const g = e.dataTransfer.getData("text/plain");
    const info = GATES.find((x) => x.id === g);
    if (info) place(info.id, col, q);
  };

  const patch = (p: { q2?: number; theta?: number }) => {
    if (!onChange || !selected) return;
    const next = updateOp(circuit, selected.id, p);
    if (!next) toast.error("That change collides with another gate.");
    else onChange(next);
  };

  return (
    <div className="flex flex-col gap-4">
      {!readOnly && (
        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            Gate library — drag a gate onto a wire, or tap a gate and then tap a spot on the circuit.
          </p>
          <div role="group" aria-label="Gate library" className="flex flex-wrap gap-2">
            {GATES.map((g) => (
              <button
                key={g.id}
                type="button"
                draggable
                aria-pressed={armed === g.id}
                aria-label={`${g.name} gate`}
                title={`${g.name}: ${g.description}`}
                onDragStart={(e) => {
                  e.dataTransfer.setData("text/plain", g.id);
                  e.dataTransfer.effectAllowed = "copy";
                }}
                onClick={() => setArmed(armed === g.id ? null : g.id)}
                className={cn(
                  "flex h-11 min-w-11 cursor-grab items-center justify-center rounded-lg border bg-midnight px-2.5 font-mono text-sm font-semibold transition-all hover:border-cyan hover:shadow-glow-cyan focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan active:cursor-grabbing",
                  armed === g.id ? "border-cyan text-cyan shadow-glow-cyan" : "border-purple/70 text-foreground",
                )}
              >
                {g.id}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-border bg-space/70 p-3">
        <div role="group" aria-label="Circuit" className="relative" style={{ width: LABEL + cols * CELL, height: circuit.n * ROW }}>
          {circuit.init.map((v, q) => (
            <div key={`w${q}`}>
              <span className="absolute h-px bg-lavender/40" style={{ left: LABEL - 6, right: 0, top: q * ROW + ROW / 2 }} />
              {readOnly ? (
                <span className="absolute flex items-center font-mono text-xs text-lavender" style={{ left: 0, top: q * ROW, height: ROW, width: LABEL - 8 }}>
                  q{q} |{v}⟩
                </span>
              ) : (
                <button
                  type="button"
                  aria-label={`Qubit ${q} starts in ${v}. Toggle start state`}
                  title="Toggle the starting state"
                  onClick={() => onChange(toggleInit(circuit, q))}
                  className="absolute flex items-center rounded-md px-1 font-mono text-xs text-lavender hover:bg-cyan/10 hover:text-cyan focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan"
                  style={{ left: 0, top: q * ROW + (ROW - 30) / 2, height: 30, width: LABEL - 10 }}
                >
                  q{q} |{v}⟩
                </button>
              )}
            </div>
          ))}

          {!readOnly &&
            circuit.init.map((_, q) =>
              Array.from({ length: cols }, (_, col) => (
                <button
                  key={`c${q}-${col}`}
                  type="button"
                  aria-label={`Qubit ${q}, step ${col + 1}`}
                  onClick={() => (armed ? place(armed, col, q) : setSelectedId(null))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => onDrop(e, col, q)}
                  className={cn(
                    "absolute rounded-md transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan",
                    armed ? "cursor-copy hover:bg-cyan/15" : "hover:bg-lavender/5",
                  )}
                  style={{ left: LABEL + col * CELL, top: q * ROW, width: CELL, height: ROW }}
                />
              )),
            )}

          {circuit.ops.map((op) => {
            const [lo, hi] = span(op);
            const style = { left: LABEL + op.col * CELL, top: lo * ROW, width: CELL, height: (hi - lo + 1) * ROW };
            return readOnly ? (
              <div key={op.id} role="img" aria-label={opLabel(op)} className="absolute" style={style}>
                <OpGlyph op={op} selected={false} />
              </div>
            ) : (
              <button
                key={op.id}
                type="button"
                aria-label={opLabel(op)}
                aria-pressed={selectedId === op.id}
                onClick={() => setSelectedId(selectedId === op.id ? null : op.id)}
                className="absolute rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan"
                style={style}
              >
                <OpGlyph op={op} selected={selectedId === op.id} />
              </button>
            );
          })}
        </div>
      </div>

      {!readOnly && selected && (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-cyan/40 bg-midnight/70 p-4 text-sm">
          <div className="min-w-0 flex-1 basis-48">
            <p className="font-semibold">{gateInfo(selected.gate).name}</p>
            <p className="text-xs text-muted-foreground">{gateInfo(selected.gate).description}</p>
          </div>
          {selected.q2 !== undefined && (
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              {selected.gate === "SWAP" ? "Second qubit" : "Target qubit"}
              <select
                value={selected.q2}
                onChange={(e) => patch({ q2: Number(e.target.value) })}
                className="rounded-md border border-input bg-space px-2 py-1.5 font-mono text-sm text-foreground"
              >
                {circuit.init
                  .map((_, q) => q)
                  .filter((q) => q !== selected.q)
                  .map((q) => (
                    <option key={q} value={q}>
                      q{q}
                    </option>
                  ))}
              </select>
            </label>
          )}
          {gateInfo(selected.gate).hasAngle && (
            <label className="flex items-center gap-3 text-xs text-muted-foreground">
              Angle
              <input
                type="range"
                min={-Math.PI}
                max={Math.PI}
                step={Math.PI / 32}
                value={selected.theta ?? Math.PI / 2}
                onChange={(e) => patch({ theta: Number(e.target.value) })}
                className="w-36 accent-(--cyan)"
              />
              <span className="w-12 font-mono text-foreground">{angleText(selected.theta)}</span>
            </label>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onChange(removeOp(circuit, selected.id));
              setSelectedId(null);
            }}
          >
            <Trash2 /> Remove gate
          </Button>
        </div>
      )}
    </div>
  );
}
