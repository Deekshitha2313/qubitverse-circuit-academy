import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";
import { AtomIcon } from "@/components/site/Logo";
import { ErrorNote, GlassCard } from "@/components/kit";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in – QubitVerse" },
      { name: "description", content: "Sign in to QubitVerse to save your progress, scores and Q-BOT conversations." },
      { property: "og:title", content: "Sign in – QubitVerse" },
      { property: "og:description", content: "Sign in to save your quantum learning progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});

const providerButton =
  "h-11 w-full justify-center gap-2.5 rounded-lg border border-[#8E918F] bg-[#131314] px-3 text-sm font-medium text-[#E3E3E3] shadow-none hover:bg-[#1f1f21] hover:text-[#E3E3E3]";

function GoogleG() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" style={{ width: 18, height: 18 }}>
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<"google" | "lovable" | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Once a session exists (fresh sign-in or returning visitor), continue to the dashboard.
  useEffect(() => {
    if (ready && user) void navigate({ to: "/dashboard", replace: true });
  }, [ready, user, navigate]);

  const signIn = async (provider: "google" | "lovable") => {
    setError(null);
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` });
    if (result.error) {
      setError("Sign-in didn't complete. Please try again.");
      setBusy(null);
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <GlassCard className="w-full p-8 text-center">
        <AtomIcon className="mx-auto size-14" />
        <h1 className="mt-5 text-2xl font-bold">Welcome to QubitVerse</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in or create your account to save progress, quiz scores and Q-BOT conversations.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Button type="button" className={providerButton} disabled={busy !== null} onClick={() => void signIn("google")}>
            <GoogleG />
            Continue with Google
          </Button>
          <Button type="button" className={providerButton} disabled={busy !== null} onClick={() => void signIn("lovable")}>
            <LovableMark className="size-[18px]" />
            Continue with Lovable
          </Button>
        </div>
        {busy && <p role="status" className="mt-4 text-sm text-muted-foreground">Opening sign-in…</p>}
        {error && <div className="mt-4 text-left"><ErrorNote>{error}</ErrorNote></div>}
        <p className="mt-8 text-xs text-muted-foreground">
          Just exploring? <Link to="/learn" className="text-cyan hover:underline">Browse the lessons</Link> without an account.
        </p>
      </GlassCard>
    </div>
  );
}
