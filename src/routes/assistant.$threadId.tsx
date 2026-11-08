import { createFileRoute } from "@tanstack/react-router";
import { ClientOnly } from "@tanstack/react-router";
import { CoinChat } from "@/components/CoinChat";
export const Route = createFileRoute("/assistant/$threadId")({
  head: () => ({
    meta: [
      { title: "گفت‌وگو با دستیار سکه | NilUSDT(NUshop)" },
      {
        name: "description",
        content: "پاسخ روشن به پرسش‌های خرید سکه و روش تحویل فروشگاه NilUSDT(NUshop).",
      },
      { property: "og:title", content: "گفت‌وگو با دستیار NilUSDT(NUshop)" },
      {
        property: "og:description",
        content: "پرسش درباره سکه‌ها و تحویل حضوری با دستیار فروشگاه.",
      },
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
      <CoinChat key={threadId} threadId={threadId} />
    </ClientOnly>
  );
}
