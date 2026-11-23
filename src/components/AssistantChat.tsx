import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { Plus, Trash2, MessageCircle, ArrowUp, Square, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Reasoning, ReasoningTrigger, ReasoningContent } from "@/components/ai-elements/reasoning";
import { useI18n } from "@/lib/i18n";
import { useUser } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import {
  createThread,
  ensureThread,
  readThreads,
  writeThreads,
  type CoinThread,
} from "@/lib/chat-history";
import emblem from "@/assets/nile-logo.jpg.asset.json";

export function AssistantChat({ threadId }: { threadId: string }) {
  const { t, lang } = useI18n();
  const { user } = useUser();
  const navigate = useNavigate();
  const input = useRef<HTMLTextAreaElement>(null);
  const [storageError, setStorageError] = useState(false);
  const [initial] = useState<CoinThread>(() => {
    try {
      return ensureThread(threadId);
    } catch {
      return { ...createThread(), id: threadId };
    }
  });
  const [threads, setThreads] = useState(readThreads);
  const [draft, setDraft] = useState("");
  const [stopped, setStopped] = useState(false);
  const [failure, setFailure] = useState("");
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/assistant-chat",
        body: { conversationId: threadId, lang },
        fetch: async (url, options) => {
          const { data } = await supabase.auth.getSession();
          const headers = new Headers(options?.headers);
          headers.set("Accept-Language", lang);
          if (data.session) headers.set("Authorization", `Bearer ${data.session.access_token}`);
          const response = await fetch(url, { ...options, headers });
          if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            throw new Error(body.error ?? t("chatUnavailable"));
          }
          return response;
        },
      }),
    [threadId, lang, t],
  );
  const { messages, sendMessage, status, stop, clearError } = useChat({
    id: threadId,
    messages: initial.messages,
    transport,
    onError: (error) => setFailure(error.message),
    onFinish: () => input.current?.focus(),
  });
  const busy = status === "submitted" || status === "streaming";
  useEffect(() => {
    input.current?.focus();
  }, [threadId]);
  useEffect(() => {
    if (!busy) input.current?.focus();
  }, [busy]);
  useEffect(() => {
    const first = messages.find((m) => m.role === "user")?.parts.find((p) => p.type === "text");
    const title = first?.type === "text" ? first.text.slice(0, 65) : "";
    const all = readThreads();
    const updated = { id: threadId, title, messages, updatedAt: new Date().toISOString() };
    const next = all.some((c) => c.id === threadId)
      ? all.map((c) => (c.id === threadId ? updated : c))
      : [updated, ...all];
    try {
      writeThreads(next);
      setThreads(next);
    } catch {
      setStorageError(true);
    }
  }, [messages, threadId]);
  const newConversation = () => {
    if (busy) stop();
    const thread = createThread();
    try {
      writeThreads([thread, ...readThreads()]);
    } catch {
      setStorageError(true);
    }
    void navigate({ to: "/assistant/$threadId", params: { threadId: thread.id } });
  };
  const deleteConversation = (id: string) => {
    const all = readThreads().filter((c) => c.id !== id);
    try {
      writeThreads(all);
    } catch {
      setStorageError(true);
      return;
    }
    setThreads(all);
    if (id === threadId) {
      stop();
      const next = all[0];
      if (next) void navigate({ to: "/assistant/$threadId", params: { threadId: next.id } });
      else newConversation();
    }
  };
  const submit = async (text: string) => {
    if (!text.trim() || busy || !user) return;
    setStopped(false);
    setFailure("");
    clearError();
    setDraft("");
    input.current?.focus();
    await sendMessage({ text: text.trim() });
  };
  const last = messages.at(-1);
  const hasAnswer =
    last?.role === "assistant" && last.parts.some((p) => p.type === "text" && p.text.length > 0);
  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 py-6 md:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="min-w-0 border-b border-border pb-4 md:border-b-0 md:border-e md:pe-5">
        <Button variant="outline" className="w-full" onClick={newConversation}>
          <Plus />
          {t("newChat")}
        </Button>
        <nav
          className="mt-3 flex max-h-48 gap-1 overflow-auto md:max-h-[60dvh] md:flex-col"
          aria-label={t("assistant")}
        >
          {threads.map((thread) => (
            <div
              key={thread.id}
              className={`flex min-w-0 shrink-0 items-center rounded-md md:shrink ${thread.id === threadId ? "bg-accent" : ""}`}
            >
              <Link
                to="/assistant/$threadId"
                params={{ threadId: thread.id }}
                onClick={() => {
                  if (busy) stop();
                }}
                className="flex min-w-0 flex-1 items-center gap-2 p-2 text-sm"
              >
                <MessageCircle className="size-4 shrink-0" />
                <span className="max-w-40 truncate">{thread.title || t("newChat")}</span>
              </Link>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={t("deleteChat")}
                title={t("deleteChat")}
                onClick={() => deleteConversation(thread.id)}
              >
                <Trash2 className="size-3" />
              </Button>
            </div>
          ))}
        </nav>
      </aside>
      <section className="flex min-w-0 flex-col">
        <header className="flex items-center gap-3 border-b border-border pb-4">
          <img
            src={emblem.url}
            width={48}
            height={48}
            loading="lazy"
            alt=""
            className="size-12 rounded-full object-cover"
          />
          <div>
            <h1 className="text-xl font-bold">{t("assistant")}</h1>
            <p className="mt-1 text-xs text-muted-foreground">{t("chatDisclaimer")}</p>
          </div>
        </header>
        <Conversation className="h-[42dvh] min-h-64 md:h-[52dvh]" aria-label={t("assistant")}>
          <ConversationContent className="gap-6 px-0 py-5">
            {!messages.length && (
              <ConversationEmptyState
                title={t("chatEmpty")}
                description=""
                icon={
                  <img
                    src={emblem.url}
                    width={80}
                    height={80}
                    loading="lazy"
                    alt=""
                    className="size-20 rounded-full"
                  />
                }
              >
                <h2 className="text-lg font-semibold">{t("chatEmpty")}</h2>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {(["chatDelivery", "chatDifference", "chatPayment"] as const).map((key) => (
                    <Button
                      key={key}
                      variant="outline"
                      size="sm"
                      className="h-auto whitespace-normal py-2"
                      onClick={() => {
                        setDraft(t(key));
                        input.current?.focus();
                      }}
                    >
                      {t(key)}
                    </Button>
                  ))}
                </div>
              </ConversationEmptyState>
            )}
            {messages.map((message: UIMessage) => (
              <Message key={message.id} from={message.role} className="max-w-full">
                <MessageContent
                  className={
                    message.role === "user"
                      ? "group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground"
                      : "w-full"
                  }
                >
                  {message.parts.map((part, index) =>
                    part.type === "text" ? (
                      <MessageResponse key={index} isAnimating={busy && message.id === last?.id}>
                        {part.text}
                      </MessageResponse>
                    ) : part.type === "reasoning" && part.text ? (
                      <Reasoning key={index} defaultOpen={false}>
                        <ReasoningTrigger>
                          <ChevronDown className="size-4" />
                          {t("chatReasoning")}
                        </ReasoningTrigger>
                        <ReasoningContent>{part.text}</ReasoningContent>
                      </Reasoning>
                    ) : null,
                  )}
                </MessageContent>
              </Message>
            ))}
            {busy && !hasAnswer && <Shimmer>{t("chatThinking")}</Shimmer>}
          </ConversationContent>
          <ConversationScrollButton aria-label={t("chatQuestion")} />
        </Conversation>
        {failure && (
          <p role="alert" className="mb-3 break-words text-sm text-destructive">
            {failure}
          </p>
        )}
        {stopped && (
          <p role="status" className="mb-2 text-sm text-muted-foreground">
            {t("chatStopped")}
          </p>
        )}
        {storageError && (
          <p role="alert" className="mb-2 text-sm text-destructive">
            {t("chatStorageError")}
          </p>
        )}
        {!user && (
          <p className="mb-3 text-sm">
            <Link to="/auth" className="text-primary underline">
              {t("chatSignIn")}
            </Link>
          </p>
        )}
        <PromptInput onSubmit={({ text }) => submit(text)}>
          <PromptInputTextarea
            ref={input}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={4000}
            aria-label={t("chatQuestion")}
            placeholder={t("chatPlaceholder")}
            className="min-h-20"
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit
              status={status}
              disabled={!busy && (!draft.trim() || !user)}
              onStop={() => {
                stop();
                setStopped(true);
              }}
              aria-label={busy ? t("chatStop") : t("send")}
              title={busy ? t("chatStop") : t("send")}
              className="size-9"
            >
              {busy ? <Square /> : <ArrowUp />}
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t("chatPrivacy")}</p>
      </section>
    </main>
  );
}
