import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

type AuthState = { user: User | null; ready: boolean; signOut: () => Promise<void> };

const AuthContext = createContext<AuthState>({ user: null, ready: false, signOut: async () => {} });

/** The single auth-state subscriber for the app: keeps the user in context and refreshes router and cache. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      setReady(true);
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await router.navigate({ to: "/auth", replace: true });
  };

  return <AuthContext.Provider value={{ user, ready, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function displayNameOf(user: User | null) {
  if (!user) return "Learner";
  const meta = user.user_metadata as Record<string, unknown>;
  const n = meta["full_name"] ?? meta["name"];
  if (typeof n === "string" && n.trim()) return n.trim();
  return user.email?.split("@")[0] ?? "Learner";
}

/** Whether the signed-in user is an instructor; the database enforces the same rule on every read. */
export function useIsInstructor() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["role", "instructor", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "instructor" });
      if (error) throw error;
      return data === true;
    },
  });
}
