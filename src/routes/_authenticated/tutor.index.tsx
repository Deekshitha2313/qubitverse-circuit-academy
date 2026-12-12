import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Page, PageHeader } from "@/components/kit";
import { Composer, QBotIntro, ThreadList, useCreateThread } from "@/components/tutor/chat";

export const Route = createFileRoute("/_authenticated/tutor/")({
  validateSearch: (s: Record<string, unknown>): { ask?: string } => {
    const a = s["ask"];
    return typeof a === "string" && a.trim() ? { ask: a.slice(0, 6000) } : {};
  },
  head: () => ({
    meta: [
      { title: "Q-BOT AI Tutor – QubitVerse" },
      { name: "description", content: "Chat with Q-BOT, the AI quantum tutor: concept explanations, code help, debugging and learning recommendations." },
      { property: "og:title", content: "Q-BOT AI Tutor – QubitVerse" },
      { property: "og:description", content: "An AI tutor for quantum computing." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TutorHome,
});

function TutorHome() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const create = useCreateThread();
  const [draft, setDraft] = useState(search.ask ?? "");

  const start = (text: string) => {
    if (create.isPending) return;
    create.mutate(undefined, {
      onSuccess: (id) => void navigate({ to: "/tutor/$threadId", params: { threadId: id }, search: { ask: text } }),
      onError: () => toast.error("A new conversation couldn't be started. Please try again."),
    });
  };

  return (
    <Page>
      <PageHeader eyebrow="AI Tutor" title="Ask Q-BOT anything quantum" />
      <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <ThreadList />
        <section aria-label="Start a conversation" className="glass flex min-w-0 flex-col gap-4 rounded-2xl p-5">
          <QBotIntro onPick={start} />
          <Composer value={draft} onChange={setDraft} onSend={start} status={create.isPending ? "submitted" : "ready"} />
        </section>
      </div>
    </Page>
  );
}
