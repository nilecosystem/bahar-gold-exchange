import { queryOptions } from "@tanstack/react-query";
import type { UIMessage } from "ai";
import { supabase } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/client";

export const academyThreadsQuery = (slug: string) =>
  queryOptions({
    queryKey: ["academy-threads", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("academy_threads")
        .select("id, title, updated_at")
        .eq("lesson_slug", slug)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const academyMessagesQuery = (threadId: string) =>
  queryOptions({
    queryKey: ["academy-messages", threadId],
    staleTime: Infinity,
    queryFn: async (): Promise<{ exists: boolean; messages: UIMessage[] }> => {
      const { data: thread, error: threadError } = await supabase
        .from("academy_threads")
        .select("id")
        .eq("id", threadId)
        .maybeSingle();
      if (threadError) throw threadError;
      if (!thread) return { exists: false, messages: [] };
      const { data, error } = await supabase
        .from("academy_messages")
        .select("ui_message_id, role, parts")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return {
        exists: true,
        messages: data.map((r) => ({
          id: r.ui_message_id,
          role: r.role as "user" | "assistant",
          parts: r.parts as unknown as UIMessage["parts"],
        })),
      };
    },
  });

export async function createAcademyThread(slug: string): Promise<string> {
  const { data, error } = await supabase
    .from("academy_threads")
    .insert({ lesson_slug: slug })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function deleteAcademyThread(id: string): Promise<void> {
  const { error } = await supabase.from("academy_threads").delete().eq("id", id);
  if (error) throw error;
}

const pendingKey = (threadId: string) => `academy:pending:${threadId}`;

/** Hands a first question from the lesson page to the new chat page. */
export function setPendingQuestion(threadId: string, question: string) {
  sessionStorage.setItem(pendingKey(threadId), question);
}

/** Reads and clears the handed-over question, so it is only sent once. */
export function takePendingQuestion(threadId: string): string | null {
  const q = sessionStorage.getItem(pendingKey(threadId));
  if (q !== null) sessionStorage.removeItem(pendingKey(threadId));
  return q;
}
