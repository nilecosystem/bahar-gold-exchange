import { createOpenAI } from "@ai-sdk/openai";
import { APICallError, convertToModelMessages, streamText, type UIMessage } from "ai";
import { createClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/types";
import {
  createLovableAiGatewayRunIdFetch,
  getLovableAiGatewayRunId,
  withLovableAiGatewayRunIdHeader,
} from "./ai/run-id.server.ts";
import {
  ACADEMY_DAILY_QUESTION_LIMIT,
  DEFAULT_THREAD_TITLE,
  buildTutorInstructions,
  canAskAnotherQuestion,
  cleanQuestion,
  getLesson,
  threadTitleFromQuestion,
} from "./academy";

const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1";
const TUTOR_MODEL = "openai/gpt-6-astra";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function plain(status: number, message: string) {
  return new Response(message, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

/** Database client acting as the signed-in learner, so every read and write obeys their access rules. */
function learnerClient(url: string, key: string, token: string) {
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
    global: {
      headers: { Authorization: `Bearer ${token}` },
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

function friendlyError(error: unknown): string {
  console.error("[academy-tutor]", error);
  if (APICallError.isInstance(error)) {
    if (error.statusCode === 402)
      return "The tutor is out of AI credits right now. Please try again later.";
    if (error.statusCode === 429) return "The tutor is busy right now. Please wait a minute and ask again.";
    if (error.statusCode === 403) return "The tutor can't answer this request.";
  }
  return "The tutor couldn't answer just now. Please try again.";
}

type IncomingMessage = { id: string; role: string; parts: Array<{ type: string; text?: string }> };

function isIncomingMessage(v: unknown): v is IncomingMessage {
  if (!v || typeof v !== "object") return false;
  const m = v as Record<string, unknown>;
  return typeof m["id"] === "string" && (m["id"] as string).length <= 100 && Array.isArray(m["parts"]);
}

export async function handleAcademyChat(request: Request): Promise<Response> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!apiKey || !url || !key) return plain(500, "The tutor isn't set up yet.");

  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return plain(401, "Please sign in to ask the tutor.");

  const db = learnerClient(url, key, token);
  const { data: userData, error: userError } = await db.auth.getUser(token);
  if (userError || !userData.user) return plain(401, "Your session has expired. Please sign in again.");
  const userId = userData.user.id;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return plain(400, "Invalid request.");
  }
  const { threadId, message } = (body ?? {}) as { threadId?: unknown; message?: unknown };
  if (typeof threadId !== "string" || !UUID_RE.test(threadId) || !isIncomingMessage(message)) {
    return plain(400, "Invalid request.");
  }
  const question = cleanQuestion(
    message.parts
      .filter((p) => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text)
      .join("\n"),
  );
  if (!question) return plain(400, "Please write a question of up to 2,000 characters.");

  const { data: thread, error: threadError } = await db
    .from("academy_threads")
    .select("id, lesson_slug, title")
    .eq("id", threadId)
    .maybeSingle();
  if (threadError) return plain(500, "Couldn't open this chat. Please try again.");
  if (!thread) return plain(404, "This chat was not found.");
  const lesson = getLesson(thread.lesson_slug);
  if (!lesson) return plain(404, "This lesson is no longer available.");

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await db
    .from("academy_messages")
    .select("id", { count: "exact", head: true })
    .eq("role", "user")
    .gte("created_at", since);
  if (countError) return plain(500, "Couldn't check your question allowance. Please try again.");
  if (!canAskAnotherQuestion(count ?? 0)) {
    return plain(
      429,
      `You've reached today's limit of ${ACADEMY_DAILY_QUESTION_LIMIT} questions. Please come back tomorrow.`,
    );
  }

  const { data: rows, error: historyError } = await db
    .from("academy_messages")
    .select("ui_message_id, role, parts")
    .eq("thread_id", threadId)
    .order("created_at", { ascending: true });
  if (historyError) return plain(500, "Couldn't load this chat. Please try again.");

  const history: UIMessage[] = (rows ?? []).map((r) => ({
    id: r.ui_message_id,
    role: r.role as "user" | "assistant",
    parts: r.parts as unknown as UIMessage["parts"],
  }));
  const userMessage: UIMessage = { id: message.id, role: "user", parts: [{ type: "text", text: question }] };

  if (!history.some((m) => m.id === userMessage.id)) {
    const { error } = await db.from("academy_messages").insert({
      thread_id: threadId,
      user_id: userId,
      ui_message_id: userMessage.id,
      role: "user",
      parts: userMessage.parts as unknown as Json,
    });
    if (error) return plain(500, "Couldn't save your question. Please try again.");
  }
  const title = thread.title === DEFAULT_THREAD_TITLE ? threadTitleFromQuestion(question) : thread.title;
  await db.from("academy_threads").update({ title }).eq("id", threadId);

  const allMessages = [...history.filter((m) => m.id !== userMessage.id), userMessage];
  // Replay only the visible text of earlier turns; reasoning is shown to the learner but not resent.
  const modelMessages = await convertToModelMessages(
    allMessages.map((m) => ({ ...m, parts: m.parts.filter((p) => p.type === "text") })),
  );

  const runIdFetch = createLovableAiGatewayRunIdFetch(getLovableAiGatewayRunId(request));
  const provider = createOpenAI({
    baseURL: GATEWAY_URL,
    apiKey,
    headers: { "Lovable-API-Key": apiKey, "X-Lovable-AIG-SDK": "vercel-ai-sdk" },
    fetch: runIdFetch.fetch,
  });

  const result = streamText({
    model: provider.responses(TUTOR_MODEL),
    instructions: buildTutorInstructions(lesson),
    messages: modelMessages,
    abortSignal: request.signal,
    maxRetries: 0,
    providerOptions: {
      openai: {
        forceReasoning: true,
        reasoningEffort: "low",
        reasoningSummary: "auto",
        store: false,
        include: ["reasoning.encrypted_content"],
      },
    },
  });

  const response = result.toUIMessageStreamResponse({
    originalMessages: allMessages,
    sendReasoning: true,
    generateMessageId: () => crypto.randomUUID(),
    onError: friendlyError,
    onEnd: async ({ responseMessage }) => {
      if (!responseMessage || responseMessage.role !== "assistant") return;
      const parts = responseMessage.parts
        .filter((p) => (p.type === "text" || p.type === "reasoning") && p.text.trim().length > 0)
        .map((p) => ({ type: p.type, text: (p as { text: string }).text, state: "done" }));
      if (!parts.some((p) => p.type === "text")) return;
      const { error } = await db.from("academy_messages").insert({
        thread_id: threadId,
        user_id: userId,
        ui_message_id: responseMessage.id,
        role: "assistant",
        parts: parts as unknown as Json,
      });
      if (error) console.error("[academy-tutor] failed to save answer", error);
      await db.from("academy_threads").update({ title }).eq("id", threadId);
    },
  });

  return withLovableAiGatewayRunIdHeader(response, runIdFetch, { "cache-control": "no-store" });
}
