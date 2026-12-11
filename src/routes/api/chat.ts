import { createFileRoute } from "@tanstack/react-router";
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { clientForRequest, QBOT_INSTRUCTIONS } from "@/lib/chat.server";

const Body = z.object({ threadId: z.string().uuid(), message: z.string().trim().min(1).max(6000) });

const json = (status: number, error: string) => Response.json({ error }, { status });

// Q-BOT replies. Called by the tutor page with the student's session; answers stream back as
// one JSON object per line: {t:"delta",v}, then {t:"done"} or {t:"error",message}.
export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const caller = await clientForRequest(request);
        if (!caller) return json(401, "Please sign in to chat with Q-BOT.");
        const { supabase, userId } = caller;

        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return json(400, "That message could not be sent.");
        const { threadId, message } = parsed.data;

        const { data: thread, error: threadError } = await supabase.from("chat_threads").select("id, title").eq("id", threadId).eq("user_id", userId).maybeSingle();
        if (threadError) return json(500, "The conversation could not be loaded.");
        if (!thread) return json(404, "Conversation not found.");

        const { data: history, error: historyError } = await supabase.from("chat_messages").select("role, content").eq("thread_id", threadId).order("created_at", { ascending: false }).limit(30);
        if (historyError) return json(500, "The conversation could not be loaded.");

        const { error: insertError } = await supabase.from("chat_messages").insert({ thread_id: threadId, user_id: userId, role: "user", content: message });
        if (insertError) return json(500, "Your message could not be saved.");

        const title = thread.title === "New conversation" ? message.replace(/\s+/g, " ").slice(0, 60) : thread.title;
        const { error: touchError } = await supabase.from("chat_threads").update({ title, updated_at: new Date().toISOString() }).eq("id", threadId);
        if (touchError) console.error("chat thread update failed", touchError.message);

        const input = [
          ...history.reverse().map((m) =>
            m.role === "assistant"
              ? { role: "assistant" as const, content: [{ type: "output_text" as const, text: m.content }] }
              : { role: "user" as const, content: m.content },
          ),
          { role: "user" as const, content: message },
        ];

        const encoder = new TextEncoder();
        const line = (o: Record<string, string>) => encoder.encode(`${JSON.stringify(o)}\n`);
        let text = "";

        const saveReply = async () => {
          if (!text.trim()) return;
          const { error } = await supabase.from("chat_messages").insert({ thread_id: threadId, user_id: userId, role: "assistant", content: text });
          if (error) console.error("chat reply save failed", error.message);
        };

        const body = new ReadableStream<Uint8Array>({
          async start(controller) {
            let failure: string | null = null;
            try {
              // request.signal aborts only when the student presses Stop or leaves the page.
              const stream = await streamResponse(
                { model: "openai/gpt-6-astra", instructions: QBOT_INSTRUCTIONS, input, reasoning: { effort: "low" } },
                { signal: request.signal },
              );
              for await (const event of stream) {
                if (event.type === "response.output_text.delta") {
                  text += event.delta;
                  controller.enqueue(line({ t: "delta", v: event.delta }));
                }
              }
            } catch (error) {
              if (!request.signal.aborted) {
                failure = "Q-BOT couldn't finish this answer. Please try again.";
                if (error instanceof GatewayError) {
                  console.error("gateway error", error.code, error.httpStatus);
                  if (error.httpStatus === 402) failure = "Q-BOT is unavailable because the workspace is out of AI credits.";
                  if (error.httpStatus === 429) failure = "Q-BOT is busy right now. Please try again in a moment.";
                } else console.error(error);
              }
            }
            await saveReply();
            try {
              controller.enqueue(line(failure ? { t: "error", message: failure } : { t: "done" }));
              controller.close();
            } catch {
              // The reader already went away (Stop pressed).
            }
          },
        });

        return new Response(body, { headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store" } });
      },
    },
  },
});
