export function storePageHead(title: string, description: string) {
  return {
    meta: [
      { title: `${title} | Nili` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} | Nili` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  };
}
