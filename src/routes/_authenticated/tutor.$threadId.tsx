import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { ErrorNote, GlassCard, Loading, Page } from "@/components/kit";
import { ChatWindow, ThreadList, type ChatMessage } from "@/components/tutor/chat";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/tutor/$threadId")({
  validateSearch: (s: Record<string, unknown>): { ask?: string } => {
    const a = s["ask"];
    return typeof a === "string" && a.trim() ? { ask: a.slice(0, 6000) } : {};
  },
  head: () => ({
    meta: [
      { title: "Conversation with Q-BOT – QubitVerse" },
      { name: "description", content: "Your conversation with Q-BOT, the QubitVerse AI tutor." },
      { property: "og:title", content: "Conversation with Q-BOT – QubitVerse" },
      { property: "og:description", content: "A saved conversation with the Q-BOT AI tutor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  // Loaded once per conversation; the chat window owns the messages afterwards.
  const loaded = useQuery({
    queryKey: ["chat-messages", threadId, "initial"],
    staleTime: Infinity,
    gcTime: 0,
    queryFn: async (): Promise<{ found: boolean; messages: ChatMessage[] }> => {
      const thread = await supabase.from("chat_threads").select("id").eq("id", threadId).maybeSingle();
      if (thread.error) throw thread.error;
      if (!thread.data) return { found: false, messages: [] };
      const { data, error } = await supabase.from("chat_messages").select("id, role, content").eq("thread_id", threadId).order("created_at");
      if (error) throw error;
      return { found: true, messages: data.map((m) => ({ id: m.id, role: m.role === "assistant" ? "assistant" : "user", content: m.content })) };
    },
  });

  return (
    <Page>
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <ThreadList activeId={threadId} />
        {loaded.isPending ? (
          <GlassCard><Loading label="Loading conversation…" /></GlassCard>
        ) : loaded.isError ? (
          <ErrorNote>This conversation couldn't be loaded. Please refresh the page.</ErrorNote>
        ) : !loaded.data.found ? (
          <GlassCard className="text-center">
            <h1 className="text-2xl font-bold">Conversation not found</h1>
            <Button asChild variant="neon" className="mt-5"><Link to="/tutor">Start a new one</Link></Button>
          </GlassCard>
        ) : (
          <ChatWindow
            key={threadId}
            threadId={threadId}
            initial={loaded.data.messages}
            {...(search.ask ? { autoAsk: search.ask } : {})}
            onAutoAskUsed={() => void navigate({ to: ".", search: {}, replace: true })}
          />
        )}
      </div>
    </Page>
  );
}
