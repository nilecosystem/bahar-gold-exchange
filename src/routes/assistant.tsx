import { createFileRoute, useNavigate, useLocation, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { createThread, readThreads, writeThreads } from "@/lib/chat-history";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/assistant")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Platform & Support Assistant | NileEcosystem.com" },
      { name: "description", content: "Ask the NILE Ecosystem assistant about gift card regions, prices, orders, account verification, tokens and support." },
      { property: "og:title", content: "Platform & Support Assistant | NileEcosystem.com" },
      { property: "og:description", content: "Ask the NILE Ecosystem assistant about gift card regions, prices, orders, account verification, tokens and support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AssistantEntry,
});
function AssistantEntry() {
  const navigate = useNavigate();
  const pathname = useLocation({ select: (location) => location.pathname });
  const { t } = useI18n();
  useEffect(() => {
    if (pathname !== "/assistant") return;
    const all = readThreads();
    const thread = all[0] ?? createThread();
    if (!all.length) {
      try {
        writeThreads([thread]);
      } catch {
        /* Page will surface storage errors. */
      }
    }
    void navigate({ to: "/assistant/$threadId", params: { threadId: thread.id }, replace: true });
  }, [navigate, pathname]);
  if (pathname !== "/assistant") return <Outlet />;
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-xl font-bold">{t("assistant")}</h1>
    </main>
  );
}
