import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { ArrowLeft, BookOpen, ChevronDown, MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/design-system/nile-ecosystem-hub-4e3982/integrations/supabase/client";
import { SiteLayout } from "@/design-system/nile-ecosystem-hub-4e3982/components/site/SiteLayout";
import { Badge } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/badge";
import { Button } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/collapsible";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/design-system/nile-ecosystem-hub-4e3982/components/ui/alert-dialog";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/design-system/nile-ecosystem-hub-4e3982/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/design-system/nile-ecosystem-hub-4e3982/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/design-system/nile-ecosystem-hub-4e3982/components/ai-elements/prompt-input";
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/design-system/nile-ecosystem-hub-4e3982/components/ai-elements/reasoning";
import { Shimmer } from "@/design-system/nile-ecosystem-hub-4e3982/components/ai-elements/shimmer";
import type { Article } from "@/design-system/nile-ecosystem-hub-4e3982/lib/education";
import {
  ACADEMY_DAILY_QUESTION_LIMIT,
  ACADEMY_MAX_QUESTION_CHARS,
  ACADEMY_TUTOR_NAME,
  DEFAULT_THREAD_TITLE,
  suggestedQuestions,
} from "@/design-system/nile-ecosystem-hub-4e3982/lib/academy";
import {
  academyThreadsQuery,
  createAcademyThread,
  deleteAcademyThread,
  setPendingQuestion,
  takePendingQuestion,
} from "@/design-system/nile-ecosystem-hub-4e3982/lib/academy-data";
import tutorAvatar from "@/design-system/nile-ecosystem-hub-4e3982/assets/nile-token-logo-sm.png";
import { cn } from "@/design-system/nile-ecosystem-hub-4e3982/lib/utils";

function TutorAvatar({ className }: { className?: string }) {
  return <img src={tutorAvatar} alt="" width={128} height={128} className={cn("size-8 shrink-0", className)} />;
}

function LessonPanel({ lesson, defaultOpen }: { lesson: Article; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="card-panel p-5 lg:sticky lg:top-24">
      <CollapsibleTrigger className="flex w-full items-center justify-between gap-3 text-left">
        <span className="flex items-center gap-2 text-sm font-medium text-primary">
          <BookOpen className="size-4" /> The lesson
        </span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-4 space-y-3 text-[15px] leading-relaxed text-muted-foreground">
        <p className="font-medium text-foreground">{lesson.summary}</p>
        {lesson.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}

function ThreadList({ slug, activeThreadId }: { slug: string; activeThreadId?: string | undefined }) {
  const { data: allThreads = [] } = useQuery(academyThreadsQuery(slug));
  // Chats that were opened but never used are hidden, except the one on screen.
  const threads = allThreads.filter((t) => t.title !== DEFAULT_THREAD_TITLE || t.id === activeThreadId);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  async function startNew() {
    setCreating(true);
    try {
      const id = await createAcademyThread(slug);
      await qc.invalidateQueries({ queryKey: ["academy-threads", slug] });
      await navigate({ to: "/academy/$slug/chat/$threadId", params: { slug, threadId: id } });
    } catch {
      toast.error("Couldn't start a new chat. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function confirmDelete() {
    const id = pendingDelete;
    setPendingDelete(null);
    if (!id) return;
    try {
      await deleteAcademyThread(id);
      await qc.invalidateQueries({ queryKey: ["academy-threads", slug] });
      toast.success("Chat deleted");
      if (id === activeThreadId) await navigate({ to: "/academy/$slug", params: { slug } });
    } catch {
      toast.error("Couldn't delete this chat.");
    }
  }

  return (
    <div className="card-panel p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Your chats</p>
        <Button size="sm" variant="glass" onClick={startNew} disabled={creating}>
          <MessageSquarePlus /> New chat
        </Button>
      </div>
      {threads.length === 0 ? (
        <p className="text-sm text-muted-foreground">No chats yet for this lesson.</p>
      ) : (
        <ul className="max-h-64 space-y-1 overflow-y-auto">
          {threads.map((t) => (
            <li
              key={t.id}
              className={cn(
                "flex items-center gap-1 rounded-md",
                t.id === activeThreadId ? "bg-foreground/10" : "hover:bg-foreground/5",
              )}
            >
              <Link
                to="/academy/$slug/chat/$threadId"
                params={{ slug, threadId: t.id }}
                className="min-w-0 flex-1 truncate px-3 py-2 text-sm"
                aria-current={t.id === activeThreadId ? "page" : undefined}
              >
                {t.title}
              </Link>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={`Delete chat "${t.title}"`}
                onClick={() => setPendingDelete(t.id)}
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog open={pendingDelete !== null} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>Its questions and answers will be removed for good.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function AcademyLessonShell({
  lesson,
  activeThreadId,
  children,
}: {
  lesson: Article;
  activeThreadId?: string | undefined;
  children: ReactNode;
}) {
  return (
    <SiteLayout>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link to="/education" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Education Center
        </Link>
        <div className="mt-4 flex items-start gap-3">
          <TutorAvatar className="mt-1 size-10" />
          <div className="min-w-0">
            <Badge variant="electric">{lesson.category}</Badge>
            <h1 className="mt-2 font-display text-2xl font-semibold sm:text-3xl">{lesson.title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Ask the {ACADEMY_TUTOR_NAME} anything about this lesson. Answers are for learning only, not financial advice.
            </p>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            <LessonPanel lesson={lesson} defaultOpen={!activeThreadId} />
            <ThreadList slug={lesson.slug} activeThreadId={activeThreadId} />
          </div>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </SiteLayout>
  );
}

function Composer({
  onSubmit,
  status,
  onStop,
  disabled,
}: {
  onSubmit: (text: string) => void;
  status: "ready" | "submitted" | "streaming" | "error";
  onStop?: (() => void) | undefined;
  disabled?: boolean | undefined;
}) {
  const busy = status === "submitted" || status === "streaming";
  return (
    <PromptInput
      onSubmit={(m: PromptInputMessage) => {
        const text = m.text.trim();
        if (!text || busy || disabled) return;
        onSubmit(text);
      }}
      className="bg-card"
    >
      <PromptInputTextarea
        placeholder="Ask a question about this lesson…"
        maxLength={ACADEMY_MAX_QUESTION_CHARS}
        autoFocus
        disabled={Boolean(disabled)}
      />
      <PromptInputFooter className="justify-end">
        <PromptInputSubmit status={status} {...(onStop ? { onStop } : {})} disabled={Boolean(disabled) && !busy} />
      </PromptInputFooter>
    </PromptInput>
  );
}

function Suggestions({ lesson, onPick, disabled }: { lesson: Article; onPick: (q: string) => void; disabled?: boolean }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {suggestedQuestions(lesson).map((q) => (
        <Button key={q} size="sm" variant="glass" className="h-auto whitespace-normal py-2 text-left" disabled={disabled} onClick={() => onPick(q)}>
          {q}
        </Button>
      ))}
    </div>
  );
}

function EmptyTutor({ lesson, children }: { lesson: Article; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-4 py-10 text-center">
      <TutorAvatar className="size-16" />
      <div>
        <p className="font-display text-lg font-semibold">Ask about “{lesson.title}”</p>
        <p className="mt-1 text-sm text-muted-foreground">
          The tutor explains ideas using this lesson. You can ask up to {ACADEMY_DAILY_QUESTION_LIMIT} questions a day.
        </p>
      </div>
      {children}
    </div>
  );
}

/** Lesson page without an open chat: the first question creates a new chat. */
export function StartLessonChat({ lesson }: { lesson: Article }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [starting, setStarting] = useState(false);

  async function start(question: string) {
    setStarting(true);
    try {
      const id = await createAcademyThread(lesson.slug);
      setPendingQuestion(id, question);
      await qc.invalidateQueries({ queryKey: ["academy-threads", lesson.slug] });
      await navigate({ to: "/academy/$slug/chat/$threadId", params: { slug: lesson.slug, threadId: id } });
    } catch {
      toast.error("Couldn't start a new chat. Please try again.");
      setStarting(false);
    }
  }

  return (
    <div className="card-panel flex min-h-[28rem] flex-col p-3 sm:p-4">
      <div className="flex flex-1 items-center justify-center">
        <EmptyTutor lesson={lesson}>
          <Suggestions lesson={lesson} onPick={start} disabled={starting} />
        </EmptyTutor>
      </div>
      <Composer onSubmit={start} status={starting ? "submitted" : "ready"} disabled={starting} />
    </div>
  );
}

function textOf(m: UIMessage) {
  return m.parts.map((p) => (p.type === "text" ? p.text : "")).join("").trim();
}

/** An open chat about a lesson, restored from the learner's account. */
export function LessonChat({
  lesson,
  threadId,
  initialMessages,
}: {
  lesson: Article;
  threadId: string;
  initialMessages: UIMessage[];
}) {
  const qc = useQueryClient();
  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/academy-chat",
        prepareSendMessagesRequest: async ({ messages, id }) => {
          const { data } = await supabase.auth.getSession();
          return {
            body: { threadId: id, message: messages[messages.length - 1] },
            headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` },
          };
        },
      }),
    [],
  );
  const { messages, sendMessage, status, stop } = useChat({
    id: threadId,
    messages: initialMessages,
    transport,
    onError: (e) => toast.error(e.message || "The tutor couldn't answer just now. Please try again."),
    onFinish: () => {
      void qc.invalidateQueries({ queryKey: ["academy-threads", lesson.slug] });
      void qc.invalidateQueries({ queryKey: ["academy-messages", threadId] });
    },
  });

  // Send a question handed over from the lesson page. Deferred one tick so a
  // development double-mount (which stops the first chat instance) can't cancel it.
  useEffect(() => {
    const timer = setTimeout(() => {
      const q = takePendingQuestion(threadId);
      if (q) void sendMessage({ text: q });
    }, 0);
    return () => clearTimeout(timer);
  }, [threadId, sendMessage]);

  const busy = status === "submitted" || status === "streaming";
  const ask = (text: string) => void sendMessage({ text });
  const last = messages[messages.length - 1];
  const emptyAnswer = status === "ready" && last?.role === "assistant" && !textOf(last);

  return (
    <div className="card-panel flex h-[70vh] min-h-[28rem] flex-col p-3 sm:p-4">
      <Conversation className="min-h-0">
        <ConversationContent className="gap-6 px-1 sm:px-3">
          {messages.length === 0 ? (
            <EmptyTutor lesson={lesson}>
              <Suggestions lesson={lesson} onPick={ask} disabled={busy} />
            </EmptyTutor>
          ) : (
            messages.map((m, mi) => {
              const isLast = mi === messages.length - 1;
              return (
                <Message from={m.role} key={m.id}>
                  {m.role === "assistant" && (
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <TutorAvatar className="size-6" /> {ACADEMY_TUTOR_NAME}
                    </div>
                  )}
                  <MessageContent className="group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground text-[15px] leading-relaxed">
                    {m.parts.map((p, i) => {
                      if (p.type === "text") {
                        return m.role === "assistant" ? (
                          <MessageResponse key={i} isAnimating={isLast && status === "streaming"}>
                            {p.text}
                          </MessageResponse>
                        ) : (
                          <p key={i} className="whitespace-pre-wrap">{p.text}</p>
                        );
                      }
                      if (p.type === "reasoning" && p.text.trim()) {
                        return (
                          <Reasoning key={i} isStreaming={isLast && status === "streaming" && p.state === "streaming"} defaultOpen={false}>
                            <ReasoningTrigger />
                            <ReasoningContent>{p.text}</ReasoningContent>
                          </Reasoning>
                        );
                      }
                      return null;
                    })}
                  </MessageContent>
                </Message>
              );
            })
          )}
          {status === "submitted" && (
            <div className="flex items-center gap-2">
              <TutorAvatar className="size-6" />
              <Shimmer className="text-sm">Thinking…</Shimmer>
            </div>
          )}
          {emptyAnswer && (
            <p className="text-sm text-muted-foreground">The tutor couldn't answer that question. Try asking it another way.</p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>
      <div className="pt-3">
        <Composer onSubmit={ask} status={status} onStop={stop} />
      </div>
    </div>
  );
}
