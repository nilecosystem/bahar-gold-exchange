import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { AssistantChat } from "@/components/AssistantChat";
export const Route = createFileRoute("/assistant/$threadId")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Chat with the Platform Assistant | NileEcosystem.com" },
      { name: "description", content: "Get answers about NILE gift cards, digital products, orders, verification and support from the platform assistant." },
      { property: "og:title", content: "Chat with the Platform Assistant | NileEcosystem.com" },
      { property: "og:description", content: "Get answers about NILE gift cards, digital products, orders, verification and support from the platform assistant." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ThreadPage,
});
function ThreadPage() {
  const { threadId } = Route.useParams();
  return (
    <ClientOnly>
      <AssistantChat key={threadId} threadId={threadId} />
    </ClientOnly>
  );
}
