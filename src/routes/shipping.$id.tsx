import { createFileRoute, redirect } from "@tanstack/react-router";

/** International shipping was for physical products, which are no longer sold here. */
export const Route = createFileRoute("/shipping/$id")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/shop", search: {}, statusCode: 301 });
  },
});
