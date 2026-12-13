import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const QBOT_INSTRUCTIONS = `You are Q-BOT, the AI tutor of QubitVerse, a platform for learning quantum computing.
Help students with: explaining quantum concepts in plain language, explaining and generating quantum circuits and code (Qiskit by default; PennyLane or Cirq on request), debugging quantum code, suggesting circuit optimisations (fewer gates, lower depth), and recommending what to study next.
QubitVerse modules, in order: Introduction to Quantum Computing, Qubits and Quantum States, Superposition, Quantum Entanglement, Quantum Gates, Quantum Circuits, Quantum Measurement, Quantum Algorithms. The platform also has a Circuit Builder, a Simulator, an Algorithms library and Challenges; point students to them when useful.
Style: clear and encouraging, short paragraphs, start simple and add depth when asked. Use Markdown, fenced code blocks with a language tag, and write every formula, even a short one, in LaTeX between double dollar signs ($$...$$); never use single dollar signs or \\( \\). If a question is outside quantum computing, physics, maths or programming, briefly steer back. Never invent experimental results; say when something is a simplification.`;

/** A database client that acts as the caller, or null when the request carries no valid session. */
export async function clientForRequest(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!token || token.split(".").length !== 3 || !url || !key) return null;
  const supabase = createClient<Database>(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims.sub) return null;
  return { supabase, userId: data.claims.sub };
}
