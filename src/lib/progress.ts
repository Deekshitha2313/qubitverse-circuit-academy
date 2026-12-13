import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

// Saved learning data. Every read and write goes through the signed-in user's own access rules.

export function useMyProgress() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["progress", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("module_progress").select("module_id, percent, quiz_score, quiz_total, updated_at").eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
  });
}

export function useMyResults() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["results", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("challenge_results").select("challenge_id, category, score, max_score, updated_at").eq("user_id", user!.id);
      if (error) throw error;
      return data;
    },
  });
}

export function useMyActivity() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["activity", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("activity_log").select("id, kind, label, created_at").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      return data;
    },
  });
}

export function useModuleSettings() {
  return useQuery({
    queryKey: ["module-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("module_settings").select("module_id, published");
      if (error) throw error;
      return data;
    },
  });
}

export function useLeaderboard() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["leaderboard", user?.id ?? null],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_leaderboard");
      if (error) throw error;
      return data;
    },
  });
}

const refresh = (qc: ReturnType<typeof useQueryClient>, key: string) => {
  void qc.invalidateQueries({ queryKey: [key] });
  void qc.invalidateQueries({ queryKey: ["activity"] });
  void qc.invalidateQueries({ queryKey: ["leaderboard"] });
};

/** Saves module progress in one database step; progress and quiz score never go down. */
export function useSaveProgress() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { moduleId: string; title: string; percent: number; quiz?: { score: number; total: number } }) => {
      if (!user) return;
      const { error } = await supabase.rpc("save_module_progress", {
        _module_id: input.moduleId,
        _title: input.title,
        _percent: input.percent,
        ...(input.quiz ? { _quiz_score: input.quiz.score, _quiz_total: input.quiz.total } : {}),
      });
      if (error) throw error;
    },
    onSuccess: () => refresh(qc, "progress"),
  });
}

/** Saves a challenge result in one database step; the best score is kept. */
export function useSaveResult() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { challengeId: string; title: string; category: string; score: number; maxScore: number }) => {
      if (!user) return;
      const { error } = await supabase.rpc("save_challenge_result", {
        _challenge_id: input.challengeId,
        _title: input.title,
        _category: input.category,
        _score: input.score,
        _max_score: input.maxScore,
      });
      if (error) throw error;
    },
    onSuccess: () => refresh(qc, "results"),
  });
}
