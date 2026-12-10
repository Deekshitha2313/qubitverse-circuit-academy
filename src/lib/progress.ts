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

async function logActivity(userId: string, kind: string, label: string) {
  const { error } = await supabase.from("activity_log").insert({ user_id: userId, kind, label });
  if (error) throw error;
}

/** Saves module progress; progress and quiz score never go down. */
export function useSaveProgress() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { moduleId: string; title: string; percent: number; quiz?: { score: number; total: number } }) => {
      if (!user) return;
      const { data: existing, error: readError } = await supabase.from("module_progress").select("percent, quiz_score, quiz_total").eq("user_id", user.id).eq("module_id", input.moduleId).maybeSingle();
      if (readError) throw readError;
      const prevQuiz = existing?.quiz_score ?? null;
      const betterQuiz = input.quiz && (prevQuiz === null || input.quiz.score > prevQuiz);
      const percent = Math.max(existing?.percent ?? 0, input.percent);
      if (existing && percent === existing.percent && !betterQuiz) return;
      const { error } = await supabase.from("module_progress").upsert({
        user_id: user.id,
        module_id: input.moduleId,
        percent,
        quiz_score: betterQuiz ? input.quiz!.score : prevQuiz,
        quiz_total: betterQuiz ? input.quiz!.total : (existing?.quiz_total ?? null),
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      if (input.quiz) await logActivity(user.id, "quiz", `Scored ${input.quiz.score}/${input.quiz.total} on the ${input.title} quiz`);
      else if (!existing) await logActivity(user.id, "module", `Started ${input.title}`);
      if (percent >= 100 && (existing?.percent ?? 0) < 100) await logActivity(user.id, "module", `Completed ${input.title}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["progress"] });
      void qc.invalidateQueries({ queryKey: ["activity"] });
      void qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
  });
}

/** Saves a challenge result; only a better score replaces the saved one. */
export function useSaveResult() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: { challengeId: string; title: string; category: string; score: number; maxScore: number }) => {
      if (!user) return;
      const { data: existing, error: readError } = await supabase.from("challenge_results").select("score").eq("user_id", user.id).eq("challenge_id", input.challengeId).maybeSingle();
      if (readError) throw readError;
      if (existing && existing.score >= input.score) return;
      const { error } = await supabase.from("challenge_results").upsert({
        user_id: user.id,
        challenge_id: input.challengeId,
        category: input.category,
        score: input.score,
        max_score: input.maxScore,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      if (input.score > 0) await logActivity(user.id, "challenge", `Solved the challenge “${input.title}”`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["results"] });
      void qc.invalidateQueries({ queryKey: ["activity"] });
      void qc.invalidateQueries({ queryKey: ["leaderboard"] });
    },
  });
}
