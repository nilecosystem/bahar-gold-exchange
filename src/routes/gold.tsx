import { createFileRoute, redirect } from "@tanstack/react-router";

/** Physical gold and coins are no longer sold here; old links go to the digital shop. */
export const Route = createFileRoute("/gold")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/shop", search: {}, statusCode: 301 });
  },
});
