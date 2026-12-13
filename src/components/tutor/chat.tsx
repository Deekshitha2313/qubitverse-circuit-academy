import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { PromptInput, PromptInputFooter, PromptInputSubmit, PromptInputTextarea } from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion";
import { Button } from "@/components/ui/button";
import { ErrorNote } from "@/components/kit";
import { QBotAvatar } from "@/components/site/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export const SUGGESTED = [
  "Explain quantum superposition in simple terms.",
  "What is the difference between X and Hadamard gates?",
  "Explain this quantum circuit.",
  "Generate a Bell state circuit.",
  "Help me debug my quantum code.",
];

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

type Status = "ready" | "submitted" | "streaming" | "error";

export function useThreads() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["chat-threads", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("chat_threads").select("id, title, updated_at").order("updated_at", { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateThread() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not signed in");
      const { data, error } = await supabase.from("chat_threads").insert({ user_id: user.id }).select("id").single();
      if (error) throw error;
      return data.id;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["chat-threads"] }),
  });
}

export function ThreadList({ activeId }: { activeId?: string }) {
  const threads = useThreads();
  const create = useCreateThread();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("chat_threads").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: (id) => {
      void qc.invalidateQueries({ queryKey: ["chat-threads"] });
      if (id === activeId) void navigate({ to: "/tutor" });
    },
    onError: () => toast.error("That conversation couldn't be deleted."),
  });

  return (
    <aside className="glass flex max-h-56 flex-col rounded-2xl p-3 lg:max-h-none">
      <Button
        variant="neon"
        className="w-full"
        disabled={create.isPending}
        onClick={() =>
          create.mutate(undefined, {
            onSuccess: (id) => void navigate({ to: "/tutor/$threadId", params: { threadId: id } }),
            onError: () => toast.error("A new conversation couldn't be started."),
          })
        }
      >
        <MessageSquarePlus /> New conversation
      </Button>
      <h2 className="mb-2 mt-4 px-2 text-xs font-semibold uppercase tracking-wider text-lavender">Conversations</h2>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {threads.isPending && <p role="status" className="px-2 text-sm text-muted-foreground">Loading…</p>}
        {threads.isError && <ErrorNote>Conversations couldn't be loaded.</ErrorNote>}
        {threads.data?.length === 0 && <p className="px-2 text-sm text-muted-foreground">No conversations yet.</p>}
        <ul className="flex flex-col gap-1">
          {threads.data?.map((t) => (
            <li key={t.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-lg ${t.id === activeId ? "bg-cyan/15" : "hover:bg-secondary"}`}>
              <Link
                to="/tutor/$threadId"
                params={{ threadId: t.id }}
                aria-current={t.id === activeId ? "page" : undefined}
                className={`truncate px-3 py-2 text-sm ${t.id === activeId ? "text-cyan" : "text-muted-foreground hover:text-foreground"}`}
              >
                {t.title}
              </Link>
              <button
                type="button"
                aria-label={`Delete conversation ${t.title}`}
                onClick={() => remove.mutate(t.id)}
                className="mr-1 rounded-md p-1.5 text-muted-foreground hover:bg-destructive/20 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-cyan"
              >
                <Trash2 className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

const INPUT_ID = "qbot-input";
const focusInput = () => document.getElementById(INPUT_ID)?.focus();

export function Composer({ value, onChange, onSend, status, onStop }: { value: string; onChange: (v: string) => void; onSend: (text: string) => void; status: Status; onStop?: () => void }) {
  const busy = status === "submitted" || status === "streaming";
  return (
    <PromptInput
      className="rounded-2xl"
      onSubmit={(m) => {
        const text = m.text.trim();
        if (text && !busy) onSend(text);
      }}
    >
      <PromptInputTextarea
        id={INPUT_ID}
        autoFocus
        aria-label="Message Q-BOT"
        placeholder="Ask Q-BOT about quantum computing, or paste your code…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <PromptInputFooter className="justify-end">
        <PromptInputSubmit status={status} disabled={!busy && !value.trim()} {...(onStop ? { onStop } : {})} />
      </PromptInputFooter>
    </PromptInput>
  );
}

export function QBotIntro({ onPick }: { onPick: (s: string) => void }) {
  return (
    <div className="flex flex-col items-center gap-5 px-2 py-8 text-center">
      <QBotAvatar glow className="size-20" />
      <div>
        <h2 className="text-2xl font-bold">Hi, I'm Q-BOT</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Your quantum tutor. I explain concepts and code, generate circuits, help you debug, suggest optimisations and
          recommend what to learn next.
        </p>
      </div>
      <Suggestions className="justify-center">
        {SUGGESTED.map((s) => (
          <Suggestion key={s} suggestion={s} onClick={onPick} className="border-cyan/40 bg-midnight/60 hover:border-cyan hover:bg-cyan/10" />
        ))}
      </Suggestions>
    </div>
  );
}

export function ChatWindow({ threadId, initial, autoAsk, onAutoAskUsed }: { threadId: string; initial: ChatMessage[]; autoAsk?: string; onAutoAskUsed: () => void }) {
  const qc = useQueryClient();
  const [messages, setMessages] = useState(initial);
  const [status, setStatus] = useState<Status>("ready");
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const abort = useRef<AbortController | null>(null);
  const autoSent = useRef(false);
  const counter = useRef(0);

  const send = async (text: string) => {
    setError(null);
    setDraft("");
    counter.current += 1;
    const n = counter.current;
    setMessages((m) => [...m, { id: `u${n}`, role: "user", content: text }, { id: `a${n}`, role: "assistant", content: "" }]);
    setStatus("submitted");
    const append = (v: string) => setMessages((m) => m.map((x) => (x.id === `a${n}` ? { ...x, content: x.content + v } : x)));
    const controller = new AbortController();
    abort.current = controller;
    let failed: string | null = null;
    try {
      const { data } = await supabase.auth.getSession();
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${data.session?.access_token ?? ""}` },
        body: JSON.stringify({ threadId, message: text }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const body: unknown = await res.json().catch(() => null);
        const msg = body && typeof body === "object" && "error" in body && typeof body.error === "string" ? body.error : null;
        throw new Error(msg ?? "Q-BOT couldn't be reached. Please try again.");
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const l of lines) {
          if (!l.trim()) continue;
          const ev = JSON.parse(l) as { t: string; v?: string; message?: string };
          if (ev.t === "delta" && ev.v) {
            setStatus("streaming");
            append(ev.v);
          } else if (ev.t === "error") failed = ev.message ?? "Q-BOT couldn't finish this answer.";
        }
      }
    } catch (e) {
      if (!controller.signal.aborted) failed = e instanceof Error ? e.message : "Q-BOT couldn't be reached. Please try again.";
    }
    abort.current = null;
    setMessages((m) => m.filter((x) => !(x.id === `a${n}` && x.content === "")));
    setError(failed);
    setStatus(failed ? "error" : "ready");
    void qc.invalidateQueries({ queryKey: ["chat-threads"] });
    void qc.invalidateQueries({ queryKey: ["chat-messages", threadId] });
    focusInput();
  };

  // A question handed over from another page (e.g. "Ask Q-BOT" in the builder) is sent once.
  useEffect(() => {
    if (!autoAsk || autoSent.current) return;
    autoSent.current = true;
    onAutoAskUsed();
    void send(autoAsk);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAsk]);

  const busy = status === "submitted" || status === "streaming";
  return (
    <section aria-label="Chat with Q-BOT" className="glass flex h-[72vh] min-h-[28rem] min-w-0 flex-col rounded-2xl">
      <header className="flex items-center gap-3 border-b border-border px-5 py-3">
        <QBotAvatar glow={busy} />
        <div>
          <p className="font-display font-semibold">Q-BOT</p>
          <p className="text-xs text-muted-foreground">{busy ? "Thinking…" : "AI quantum tutor"}</p>
        </div>
      </header>
      <Conversation className="min-h-0 flex-1">
        <ConversationContent className="gap-6 p-5">
          {messages.length === 0 && <QBotIntro onPick={(s) => void send(s)} />}
          {messages.map((m) =>
            m.role === "user" ? (
              <Message key={m.id} from="user">
                <MessageContent className="whitespace-pre-wrap group-[.is-user]:bg-chat-user group-[.is-user]:text-chat-user-foreground">{m.content}</MessageContent>
              </Message>
            ) : (
              <Message key={m.id} from="assistant">
                <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <QBotAvatar className="size-8" />
                  <MessageContent className="w-full overflow-visible [&_.katex-display]:overflow-x-auto [&_.katex-display]:py-2">
                    {m.content ? <MessageResponse>{m.content}</MessageResponse> : <Shimmer>Q-BOT is thinking…</Shimmer>}
                  </MessageContent>
                </div>
              </Message>
            ),
          )}
          {error && <ErrorNote>{error}</ErrorNote>}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="border-t border-border p-3">
        <Composer value={draft} onChange={setDraft} onSend={(t) => void send(t)} status={status} onStop={() => abort.current?.abort()} />
      </div>
    </section>
  );
}
