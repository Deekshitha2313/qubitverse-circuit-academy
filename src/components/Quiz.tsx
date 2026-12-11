import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface Question {
  q: string;
  options: string[];
  answer: number;
  why: string;
  figure?: string;
}

export function ChoiceQuestion({ question, picked, onPick }: { question: Question; picked: number | null; onPick: (i: number) => void }) {
  const answered = picked !== null;
  return (
    <fieldset>
      <legend className="text-base font-medium">{question.q}</legend>
      {question.figure && (
        <pre className="mt-3 w-fit rounded-xl border border-border bg-space/80 px-5 py-3 font-mono text-sm text-cyan">{question.figure}</pre>
      )}
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {question.options.map((opt, i) => {
          const right = answered && i === question.answer;
          const wrong = answered && i === picked && i !== question.answer;
          return (
            <button
              key={opt}
              type="button"
              disabled={answered}
              aria-pressed={picked === i}
              onClick={() => onPick(i)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan",
                !answered && "border-border bg-secondary/40 hover:border-cyan/60 hover:bg-secondary",
                answered && !right && !wrong && "border-border opacity-60",
                right && "border-success bg-success/10",
                wrong && "border-destructive bg-destructive/10",
              )}
            >
              {opt}
              {right && <CheckCircle2 className="size-4 shrink-0 text-success" aria-label="Correct answer" />}
              {wrong && <XCircle className="size-4 shrink-0 text-destructive" aria-label="Your answer, incorrect" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <p role="status" className="mt-3 rounded-lg bg-secondary/50 p-3 text-sm text-muted-foreground">
          <span className={picked === question.answer ? "font-semibold text-success" : "font-semibold text-destructive"}>
            {picked === question.answer ? "Correct. " : "Not quite. "}
          </span>
          {question.why}
        </p>
      )}
    </fieldset>
  );
}

/** A multi-question quiz with instant feedback and a final score. */
export function Quiz({ questions, onFinish }: { questions: Question[]; onFinish: (score: number, total: number) => void }) {
  const [picks, setPicks] = useState<(number | null)[]>(() => questions.map(() => null));
  const done = picks.every((p) => p !== null);
  const score = picks.filter((p, i) => p === questions[i]?.answer).length;

  const pick = (qi: number, oi: number) => {
    const next = picks.map((p, i) => (i === qi ? oi : p));
    setPicks(next);
    if (next.every((p) => p !== null)) onFinish(next.filter((p, i) => p === questions[i]?.answer).length, questions.length);
  };

  return (
    <div className="flex flex-col gap-8">
      {questions.map((q, i) => (
        <ChoiceQuestion key={q.q} question={q} picked={picks[i] ?? null} onPick={(oi) => pick(i, oi)} />
      ))}
      {done && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cyan/40 bg-cyan/5 p-5">
          <p role="status" className="font-display text-lg font-semibold">
            Score: {score} / {questions.length}
          </p>
          <Button type="button" variant="glass" onClick={() => setPicks(questions.map(() => null))}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
