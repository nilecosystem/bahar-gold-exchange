export function storePageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Nilusdt` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Nilusdt` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
